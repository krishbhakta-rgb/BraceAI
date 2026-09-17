import type { CSSProperties } from "react";

export type ViewfinderState = "idle" | "tracking" | "locked" | "capturing" | "analyzing" | "low-light" | "no-subject";

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const COPY: Partial<Record<ViewfinderState, string>> = {
  "low-light": "Low light — try moving closer to a window",
  "no-subject": "Center the food in the frame",
};

/**
 * Prompt §3.2: four L-shaped corner brackets and nothing else. The state drives the animation
 * (idle breath, tracking glide, locked tighten, capture converge, analysis opacity breath).
 * Every transition is a transform/opacity change so it stays on the compositor thread.
 */
export function Viewfinder({ state, rect, sweep }: { state: ViewfinderState; rect: ScreenRect; sweep: boolean }) {
  const style: CSSProperties = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  const cls = ["vf", `vf--${state}`].join(" ");
  const caption = COPY[state];
  return (
    <div className={cls} style={style} aria-hidden="true">
      <div className="vf__inner" />
      <div className="vf__corner vf__corner--tl" />
      <div className="vf__corner vf__corner--tr" />
      <div className="vf__corner vf__corner--bl" />
      <div className="vf__corner vf__corner--br" />
      {sweep && <div className="scanline" style={{ top: 0, ["--sweep" as string]: `${rect.height - 2}px` }} />}
      {caption && <div className="vf__caption">{caption}</div>}
    </div>
  );
}
