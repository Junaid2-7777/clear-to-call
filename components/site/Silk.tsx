"use client";

import { useEffect, useRef } from "react";
import { cx } from "@/lib/cx";

/**
 * Draped silk, drawn by a small WebGL fragment shader: a slowly moving height field of soft folds,
 * lit with a diffuse term and a tight specular highlight so it reads as satin rather than a gradient.
 * Renders at reduced resolution (it's soft, so nobody can tell) and pauses when off-screen. With
 * reduced motion it paints one still frame; without WebGL the CSS fallback underneath shows instead.
 */

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uDeep;
uniform vec3 uHi;
uniform float uScale;
uniform float uAngle;

float folds(vec2 p, float t) {
  vec2 q = p;
  q.x += 0.42 * sin(q.y * 1.15 + t * 0.55);
  q.y += 0.30 * sin(q.x * 1.45 - t * 0.35);
  float v = 0.58 * sin(q.x * 1.55 + q.y * 0.85 + t * 0.45);
  v += 0.32 * sin(q.x * 0.65 - q.y * 1.85 - t * 0.28);
  v += 0.10 * sin((q.x + q.y) * 2.9 + t * 0.7);
  return v;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float c = cos(uAngle), s = sin(uAngle);
  vec2 p = mat2(c, -s, s, c) * uv * uScale;
  float t = uTime;

  float e = 0.004;
  float h = folds(p, t);
  float dx = (folds(p + vec2(e, 0.0), t) - h) / e;
  float dy = (folds(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-dx * 0.55, -dy * 0.55, 1.0));

  vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(n, H), 0.0, 1.0), 26.0);
  float rim = pow(1.0 - n.z, 1.4);

  vec3 col = mix(uDeep, uBase, smoothstep(0.05, 0.95, diff));
  col += uHi * spec * 0.7;
  col += uBase * rim * 0.25;
  col += (hash(gl_FragCoord.xy + t) - 0.5) * 0.025;
  gl_FragColor = vec4(col, 1.0);
}
`;

const TONES = {
  burgundy: { base: [0.47, 0.02, 0.1], deep: [0.035, 0.0, 0.01], hi: [1.0, 0.62, 0.7] },
  white: { base: [0.97, 0.965, 0.96], deep: [0.62, 0.6, 0.59], hi: [1.0, 1.0, 1.0] },
} as const;

export default function Silk({
  tone = "burgundy",
  className,
  scale = 1.6,
  angle = -0.5,
  speed = 0.18,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  scale?: number;
  angle?: number;
  speed?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    let cleanup = () => {};

    // Start after the page is interactive: shader compilation is the heaviest thing on the page,
    // so it waits for an idle moment and (where supported) compiles off the main thread.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const idleId = idle(() => {
      if (cancelled) return;
      cleanup = init(canvas) ?? (() => {});
    }, { timeout: 1500 } as IdleRequestOptions);

    function init(canvas: HTMLCanvasElement) {
      const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, powerPreference: "low-power" });
      if (!gl) return;
      const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;

      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);

      const buf = gl.createBuffer();
      let raf = 0;
      let io: IntersectionObserver | null = null;
      let ro: ResizeObserver | null = null;

      const setup = () => {
        if (cancelled || !gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const u = (n: string) => gl.getUniformLocation(prog, n);
        const t = TONES[tone];
        gl.uniform3fv(u("uBase"), t.base as unknown as number[]);
        gl.uniform3fv(u("uDeep"), t.deep as unknown as number[]);
        gl.uniform3fv(u("uHi"), t.hi as unknown as number[]);
        gl.uniform1f(u("uScale"), scale);
        gl.uniform1f(u("uAngle"), angle);
        const uRes = u("uRes");
        const uTime = u("uTime");

        // Soft image: render below CSS resolution and let the browser scale it up (lower still on phones).
        const RES = window.innerWidth < 768 ? 0.4 : 0.6;
        const resize = () => {
          const w = Math.max(1, Math.round(canvas.clientWidth * RES));
          const h = Math.max(1, Math.round(canvas.clientHeight * RES));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            gl.viewport(0, 0, w, h);
            gl.uniform2f(uRes, w, h);
          }
        };

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let visible = true;
        const start = performance.now() - 8000; // start mid-drift, not at t=0
        const draw = (now: number) => {
          resize();
          gl.uniform1f(uTime, ((now - start) / 1000) * speed);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          canvas.style.opacity = "1";
          if (!still && visible) raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);

        io = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          cancelAnimationFrame(raf);
          if (visible) raf = requestAnimationFrame(draw);
        });
        io.observe(canvas);
        ro = new ResizeObserver(() => {
          if (still) requestAnimationFrame(draw);
        });
        ro.observe(canvas);
      };

      // With the extension, poll for completion instead of blocking on the link.
      const waitForLink = () => {
        if (cancelled) return;
        if (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
          raf = requestAnimationFrame(waitForLink);
          return;
        }
        setup();
      };
      waitForLink();

      return () => {
        cancelAnimationFrame(raf);
        io?.disconnect();
        ro?.disconnect();
        // Free GPU objects but keep the context alive: React may mount this effect again on the same canvas.
        gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
      };
    }

    return () => {
      cancelled = true;
      cancelIdle(idleId as number);
      cleanup();
    };
  }, [tone, scale, angle, speed]);

  return (
    <div aria-hidden className={cx("pointer-events-none overflow-hidden", tone === "white" ? "silk-fallback-light" : "silk-fallback", className)}>
      <canvas ref={ref} className="h-full w-full opacity-0 transition-opacity duration-700" />
    </div>
  );
}
