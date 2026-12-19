/** Join class names, skipping falsy values. Plain module so server and client components can share it. */
export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
