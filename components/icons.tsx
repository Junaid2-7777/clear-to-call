/**
 * Small line icons on a 16-unit grid. Drawn as SVG (not text glyphs like "→") so they sit exactly in
 * the centre of round buttons and badges at any font size. They inherit currentColor.
 */
import { cx } from "@/lib/cx";

type P = { className?: string; size?: number };

function Svg({ className, size = 16, children }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cx("shrink-0", className)}
    >
      {children}
    </svg>
  );
}

export const ArrowRight = (p: P) => (
  <Svg {...p}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </Svg>
);
export const ArrowUp = (p: P) => (
  <Svg {...p}>
    <path d="M8 13V3M4 7l4-4 4 4" />
  </Svg>
);
export const ArrowUpRight = (p: P) => (
  <Svg {...p}>
    <path d="M5 11l6-6M6 5h5v5" />
  </Svg>
);
export const Check = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 8.5l3 3 6-7" />
  </Svg>
);
export const Cross = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </Svg>
);
/** Hidden gem: a cut stone. */
export const Gem = (p: P) => (
  <Svg {...p}>
    <path d="M4 3h8l2.5 3.5L8 13.5 1.5 6.5z" />
    <path d="M1.5 6.5h13M6 3l-1 3.5 3 7 3-7L10 3" />
  </Svg>
);
/** Warning triangle. */
export const Alert = (p: P) => (
  <Svg {...p}>
    <path d="M8 2.5l6 10.5H2z" />
    <path d="M8 6.5v3M8 11.3v.01" />
  </Svg>
);
/** Shield, for hidden-text / injection catches. */
export const Shield = (p: P) => (
  <Svg {...p}>
    <path d="M8 1.8l5 2v3.6c0 3.1-2.1 5.6-5 6.8-2.9-1.2-5-3.7-5-6.8V3.8z" />
    <path d="M5.8 8l1.6 1.6L10.4 6.4" />
  </Svg>
);
export const Upload = (p: P) => (
  <Svg {...p}>
    <path d="M8 10.5V2.5M4.8 5.5L8 2.5l3.2 3M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
  </Svg>
);
export const Plus = (p: P) => (
  <Svg {...p}>
    <path d="M8 3v10M3 8h10" />
  </Svg>
);
export const Spark = (p: P) => (
  <Svg {...p}>
    <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M3.4 12.6l2.1-2.1M10.5 5.5l2.1-2.1" />
  </Svg>
);
export const Pen = (p: P) => (
  <Svg {...p}>
    <path d="M10.5 2.5l3 3L6 13H3v-3z" />
  </Svg>
);
