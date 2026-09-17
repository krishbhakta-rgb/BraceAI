import type { SVGProps } from "react";

/** One icon set: 1.5–2 px stroke, monochrome, 20–24 px (prompt §2.1). No emoji. */
type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size: number | undefined, props: P) => ({
  width: size ?? 22,
  height: size ?? 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...props,
});

export const IconBack = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IconMore = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none" />
  </svg>
);
export const IconClose = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const IconFlash = ({ size, mode = "auto", ...p }: P & { mode?: "off" | "on" | "auto" }) => (
  <svg {...base(size, p)}>
    <path d="M13 2L5 13h6l-1 9 8-12h-6l1-8z" fill={mode === "on" ? "currentColor" : "none"} />
    {mode === "off" && <path d="M4 4l16 16" />}
    {mode === "auto" && <text x="15" y="9" fontSize="7" fontWeight="600" fill="currentColor" stroke="none">A</text>}
  </svg>
);
export const IconPlate = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);
export const IconBarcode = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M4 6v12M8 6v12M11 6v12M14 6v12M17 6v12M20 6v12" />
  </svg>
);
export const IconImage = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <rect x="4" y="5" width="16" height="14" rx="2.5" />
    <circle cx="9" cy="10" r="1.5" />
    <path d="M20 16l-5-5-7 8" />
  </svg>
);
export const IconBookmark = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M7 4h10v16l-5-3.5L7 20V4z" />
  </svg>
);
export const IconPen = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M4 20h4l10-10-4-4L4 16v4z" />
    <path d="M12.5 7.5l4 4" />
  </svg>
);
export const IconShield = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
export const IconDroplet = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />
  </svg>
);
export const IconCitrus = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </svg>
);
export const IconDiamond = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3l8 8-8 10-8-10 8-8z" />
    <path d="M4 11h16M12 3l-3 8 3 10M12 3l3 8-3 10" />
  </svg>
);
export const IconHeart = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
  </svg>
);
export const IconPlus = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconMinus = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M5 12h14" />
  </svg>
);
export const IconChevron = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);
export const IconGear = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
  </svg>
);
export const IconCamera = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4V8z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const IconFlip = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M4 12a8 8 0 0 1 13.5-5.8M20 12a8 8 0 0 1-13.5 5.8" />
    <path d="M17 3v4h-4M7 21v-4h4" />
  </svg>
);
export const IconSearch = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-4.5-4.5" />
  </svg>
);
export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M5 12l5 5 9-10" />
  </svg>
);
/** The one sparkle allowed: lifted from Cal AI's Fix Results button (prompt §2.2). */
export const IconSparkle = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z" fill="currentColor" stroke="none" />
  </svg>
);
export const IconShare = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M12 3v12M8 7l4-4 4 4M5 13v6h14v-6" />
  </svg>
);
export const IconTrash = ({ size, ...p }: P) => (
  <svg {...base(size, p)}>
    <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />
  </svg>
);
