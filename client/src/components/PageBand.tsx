import React from "react";
import { PaintDrip } from "./PaintDrip";

const TONES = {
  blue: { band: "bg-blue-deep text-white", drip: "text-blue-deep" },
  sun: { band: "bg-sun text-text", drip: "text-sun" },
};

interface PageBandProps {
  title: string;
  text: string;
  tone: keyof typeof TONES;
  children?: React.ReactNode;
}

/** Full-width coloured heading for a main page. */
export const PageBand: React.FC<PageBandProps> = ({ title, text, tone, children }) => (
  <div className={`relative mb-24 ${TONES[tone].band}`}>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 sm:pt-14 sm:pb-8 space-y-4">
      <h1 className="text-4xl sm:text-6xl font-display font-extrabold text-current">{title}</h1>
      <p className="text-base sm:text-lg max-w-xl">{text}</p>
      {children}
    </div>
    <PaintDrip className={TONES[tone].drip} />
  </div>
);
