/**
 * The colours of the frozen arena, from the darkest shadow to the lamps. Everything the renderer draws is turned
 * into these by how light it is (`frozen.tsx`). The words use the same ones (`projects.css`), so change both.
 */
export const LOOK = {
  shadow: "#260a2e",
  body: "#c63a58",
  light: "#ffbd8f",
  lamp: "#fff4e4",
  /** The air itself, and whatever fades into it. */
  air: "#2f0f36",
  /** The only colours that are not part of it. */
  confetti: ["#ffd76a", "#ffd76a", "#fff4e4", "#ff7d6b"],
} as const;
