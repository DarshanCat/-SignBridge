import { ScanFace } from "lucide-react";

/** Hides or shows the landmark overlay (pose skeleton and both hands) drawn over the camera picture. Display only; landmarks are still extracted. */
export function OverlayToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="btn btn-sm" aria-pressed={on} onClick={() => onChange(!on)}>
      <ScanFace size={16} aria-hidden /> Landmark overlay (hands and pose): {on ? "on" : "off"}
    </button>
  );
}

/** Class for the overlay canvas: hidden when the overlay is off. */
export const overlayCanvasClass = (on: boolean): string => `pointer-events-none absolute inset-0 h-full w-full${on ? "" : " hidden"}`;
