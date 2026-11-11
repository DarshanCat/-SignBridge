import { messageChips, signingSummary, SYSTEM_LABEL, YOU_LABEL, type ChatMessage } from "@/lib/conversation";
import { GlossChips } from "./GlossChips";

/**
 * The conversation as pairs of bubbles, the same in both directions: "You" holds what the user said (typed text, or the English sentence the
 * model built from the signs) and "System (Gloss)" holds the gloss sequence the system worked with. Confidence is shown only on recognized signs.
 * `active` highlights the chip of the sign the avatar is playing for one typed message.
 */
export function MessageBubbles({ messages, active }: { messages: ChatMessage[]; active?: { id: number; token: number } | null }) {
  if (messages.length === 0) return <p className="text-sm text-ink2">No messages yet. Sign to the camera, or type a message below.</p>;
  return (
    <>
      {messages.map((m) => (
        <div key={m.id} className="space-y-1.5" data-message={m.from}>
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl bg-goodbg px-3 py-2 text-sm text-goodfg" data-bubble="you">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink2">
                {YOU_LABEL} <span className="font-normal normal-case">{m.from === "signer" ? "(signed)" : "(typed)"}</span>
              </p>
              <p className="mt-0.5 break-words text-base">{m.text}</p>
            </div>
          </div>
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl bg-infobg px-3 py-2 text-sm text-infofg" data-bubble="system">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ink2">{SYSTEM_LABEL}</p>
              <div className="mt-1">
                <GlossChips chips={messageChips(m)} activeIndex={active && active.id === m.id ? active.token : -1} />
              </div>
              {m.from === "typist" && <p className={`mt-1 text-sm ${m.notSigned.length ? "text-warnfg" : "text-ink2"}`}>{signingSummary(m)}</p>}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
