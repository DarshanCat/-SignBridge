import type { SignLogEntry } from "@/components/useContinuousSigning";
import type { GlossChip } from "@/lib/conversation";
import { GlossChips } from "./GlossChips";

/**
 * The Sign to Text side: each sign the model accepted (with the confidence it reported), the gloss accumulated so far, the English sentence built
 * from it and the signs it rejected, shown as UNRECOGNIZED with the real best-guess confidence. Nothing here is a sentence level score.
 */
export function SignToTextDetails({ signing, chips, english, log }: { signing: boolean; chips: GlossChip[]; english: string; log: SignLogEntry[] }) {
  return (
    <div className="space-y-2" aria-live="polite" aria-label="Sign to text">
      <p className={`text-sm ${signing ? "text-goodfg" : "text-ink2"}`}>{signing ? "Signing…" : "Resting. Sign now, then lower your hands between signs."}</p>
      <div>
        <p className="text-sm font-semibold text-ink2">Accepted signs</p>
        {chips.length ? <GlossChips chips={chips} label="Accepted signs" /> : <p className="text-sm text-ink2">No signs yet.</p>}
      </div>
      <p className="text-sm text-ink2">Gloss so far: {chips.length ? chips.map((c) => c.gloss).join(" ") : "none"}</p>
      {english && (
        <p className="text-base font-medium">
          <span className="text-sm font-semibold text-ink2">English: </span>
          {english}
        </p>
      )}
      {log.length > 0 && (
        <ul className="text-sm" aria-label="Recent signs">
          {log.map((e) => (
            <li key={e.id} className={e.accepted ? "text-ink2" : "font-semibold text-warnfg"}>
              {e.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
