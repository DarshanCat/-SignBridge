import { Pause, Play, RotateCcw } from "lucide-react";
import { SpeedControl } from "@/components/ui/SpeedControl";

/** Avatar playback: play or pause, replay, speed (0.5x, 0.75x, 1x, 1.5x) and a progress bar over the signs of the sentence. */
export function PlaybackControls({
  playing,
  index,
  total,
  progress,
  rate,
  canPlay,
  canReplay,
  onPlayPause,
  onReplay,
  onRate,
}: {
  playing: boolean;
  index: number;
  total: number;
  progress: number;
  rate: number;
  canPlay: boolean;
  canReplay: boolean;
  onPlayPause: () => void;
  onReplay: () => void;
  onRate: (r: number) => void;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div className="space-y-3" role="group" aria-label="Playback">
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={onPlayPause} disabled={!canPlay}>
          {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />} {playing ? "Pause" : "Play"}
        </button>
        <button className="btn" onClick={onReplay} disabled={!canReplay}>
          <RotateCcw size={18} aria-hidden /> Replay
        </button>
        <SpeedControl rate={rate} onChange={onRate} />
      </div>
      <div>
        <div className="flex justify-between text-sm text-ink2">
          <span>Progress</span>
          <span>{total ? `Sign ${Math.min(total, index + 1)} of ${total}` : "Nothing loaded"}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-soft" role="progressbar" aria-label="Playback progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
