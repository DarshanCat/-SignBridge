import { percent, type GlossChip } from "@/lib/conversation";

/**
 * A gloss sequence as chips. The chip of the sign now playing is highlighted (activeIndex). A percentage appears only on a chip whose sign the
 * model recognized, and it is the number the model reported; a gloss the avatar cannot sign is marked "no clip".
 */
export function GlossChips({ chips, activeIndex = -1, label = "Gloss sequence" }: { chips: GlossChip[]; activeIndex?: number; label?: string }) {
  if (chips.length === 0) return <p className="text-sm text-ink2">No glosses.</p>;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {chips.map((c, i) => {
        const active = i === activeIndex;
        return (
          <li
            key={`${c.gloss}-${i}`}
            data-chip
            data-active={active ? "true" : undefined}
            aria-current={active ? "step" : undefined}
            className={`tag !px-3 !py-1 !text-sm ${c.noClip ? "tag-warn" : "tag-info"} ${active ? "ring-2 ring-accent ring-offset-1" : ""}`}
          >
            {c.gloss}
            {c.confidence !== null && <span className="ml-1.5 font-normal opacity-80">{percent(c.confidence)}</span>}
            {c.noClip && <span className="ml-1.5 font-normal">no clip</span>}
          </li>
        );
      })}
    </ul>
  );
}
