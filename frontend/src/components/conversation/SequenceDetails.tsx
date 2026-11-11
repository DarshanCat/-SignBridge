import type { GlossChip } from "@/lib/conversation";
import { GlossChips } from "./GlossChips";

/** Sequence details for the sentence the avatar is signing: its glosses with the current sign highlighted and the glosses that have no clip marked. */
export function SequenceDetails({ chips, activeIndex, sentence }: { chips: GlossChip[]; activeIndex: number; sentence?: string }) {
  return (
    <div className="space-y-2" aria-label="Sequence details">
      <h3 className="eyebrow">Sequence details</h3>
      {sentence && <p className="text-sm text-ink2">&ldquo;{sentence}&rdquo;</p>}
      {chips.length === 0 ? <p className="text-sm text-ink2">Nothing signed yet.</p> : <GlossChips chips={chips} activeIndex={activeIndex} label="Glosses being signed" />}
      <p className="text-sm text-ink2">Glosses marked &ldquo;no clip&rdquo; are skipped, never faked. Clips are not signer-reviewed.</p>
    </div>
  );
}
