import React from "react";

// Each drip: left edge, width, length, in a 1440 x 100 drawing.
const DRIPS = [
  [40, 34, 38],
  [150, 22, 16],
  [262, 44, 66],
  [400, 26, 24],
  [505, 36, 52],
  [610, 22, 14],
  [700, 46, 76],
  [826, 26, 30],
  [915, 32, 46],
  [1040, 24, 18],
  [1130, 42, 62],
  [1265, 26, 26],
  [1360, 32, 44],
];
const BASE = 8;
const CURVE = 12;

const PATH = `M0 0V${BASE}${DRIPS.map(([x, w, length]) => {
  const r = w / 2;
  const end = Math.max(BASE + length - r, BASE + CURVE);
  return `H${x - CURVE}Q${x} ${BASE} ${x} ${BASE + CURVE}V${end}A${r} ${r} 0 0 0 ${x + w} ${end}V${BASE + CURVE}Q${x + w} ${BASE} ${x + w + CURVE} ${BASE}`;
}).join("")}H1440V0Z`;

/** Wet paint running off the bottom of a coloured band. The parent must be `relative`. */
export const PaintDrip: React.FC<{ className: string }> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 1440 100"
    preserveAspectRatio="xMidYMin slice"
    className={`paint-drip pointer-events-none absolute left-0 top-full -mt-px w-full h-[max(72px,6.95vw)] fill-current ${className}`}
  >
    <path d={PATH} />
  </svg>
);
