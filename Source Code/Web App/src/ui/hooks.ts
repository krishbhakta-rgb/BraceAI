import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../app/store.js";

/** Counts 0 → value over `duration` ms with ease-out (prompt §5.5). Instant under reduced motion. */
export function useCountUp(value: number, duration = 600, delay = 0): number {
  const [n, setN] = useState(reducedMotion() ? value : 0);
  const fromRef = useRef(0);
  useEffect(() => {
    if (reducedMotion()) {
      setN(value);
      return;
    }
    const from = fromRef.current;
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / duration));
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(from + (value - from) * eased);
      setN(v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    // rAF is paused in hidden tabs; the number must land regardless (the count-up never blocks).
    const settle = window.setTimeout(() => {
      cancelAnimationFrame(raf);
      fromRef.current = value;
      setN(value);
    }, delay + duration + 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
    };
  }, [value, duration, delay]);
  return n;
}

/** Object URL for a blob, revoked on change/unmount. */
export function useObjectUrl(blob: Blob | null | undefined): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) {
      setUrl("");
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
