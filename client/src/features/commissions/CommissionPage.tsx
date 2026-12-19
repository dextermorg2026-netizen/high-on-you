import React from "react";
import { Sparkles } from "lucide-react";

export const CommissionPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink/30 text-text text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5 text-pink-deep" />
          <span>Bespoke Artwork</span>
        </div>
        <h1 className="text-3xl font-serif text-text">Request a Custom Commission</h1>
        <p className="text-muted text-sm">
          Share your reference photos, select your preferred dimensions and medium, and receive a personal quote from Vybhavi.
        </p>
      </div>

      <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-muted text-sm">
        Custom commission stepper form with direct Cloudinary uploads is scheduled for Phase 4.
      </div>
    </div>
  );
};
