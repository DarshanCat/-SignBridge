import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { unrecognizedText, type SignLogEntry } from "@/components/useContinuousSigning";
import { describeTokens } from "@/lib/avatar/sentence";
import { signedMessage, typedMessage, type ChatMessage } from "@/lib/conversation";
import { GlossChips } from "./GlossChips";
import { MessageBubbles } from "./MessageBubbles";
import { OverlayToggle, overlayCanvasClass } from "./OverlayToggle";
import { PlaybackControls } from "./PlaybackControls";
import { SequenceDetails } from "./SequenceDetails";
import { SignToTextDetails } from "./SignToTextDetails";

const html = (n: React.ReactElement) => renderToStaticMarkup(n);

const typed = typedMessage(
  1,
  "Where is the hospital?",
  ["HOSPITAL", "WHERE"],
  describeTokens([{ gloss: "HOSPITAL", kind: "sign" }, { gloss: "WHERE", kind: "sign" }], new Set(["HOSPITAL"])),
  1,
  0,
) as ChatMessage;
const signed = signedMessage(2, "Hello doctor.", ["HELLO", "DOCTOR"], 0, [0.91, null]) as ChatMessage;

describe("conversation bubbles", () => {
  it("labels both bubbles You and System (Gloss) in both directions", () => {
    const out = html(<MessageBubbles messages={[typed, signed]} />);
    expect(out.match(/data-bubble="you"/g)).toHaveLength(2);
    expect(out.match(/data-bubble="system"/g)).toHaveLength(2);
    expect(out.match(/System \(Gloss\)/g)).toHaveLength(2);
    expect(out).toContain("You");
    expect(out).toContain("(typed)");
    expect(out).toContain("(signed)");
    expect(out).toContain("Where is the hospital?");
    expect(out).toContain("Hello doctor.");
  });

  it("shows a percentage only on a recognized sign and marks the typed gloss that has no clip", () => {
    const out = html(<MessageBubbles messages={[typed, signed]} />);
    expect(out).toContain("91%");
    expect(out.match(/>\d+%</g)).toHaveLength(1); // HELLO only: DOCTOR had no matched confidence, typed glosses never get one
    expect(out).toContain("no clip");
    expect(out).toContain("Signed 1 of 2. No clip for: WHERE.");
  });

  it("highlights the chip of the sign now playing in the active message only", () => {
    const out = html(<MessageBubbles messages={[typed, signed]} active={{ id: 1, token: 0 }} />);
    expect(out.match(/data-active="true"/g)).toHaveLength(1);
    expect(out).toMatch(/data-active="true"[^>]*>HOSPITAL/);
    expect(html(<MessageBubbles messages={[typed]} active={null} />)).not.toContain("data-active");
  });

  it("says so when there are no messages", () => {
    expect(html(<MessageBubbles messages={[]} />)).toContain("No messages yet");
  });
});

describe("gloss chips and sequence details", () => {
  it("highlights exactly the active chip and never invents a confidence", () => {
    const out = html(
      <GlossChips
        chips={[
          { gloss: "A", confidence: null, noClip: false },
          { gloss: "B", confidence: 0.5, noClip: false },
        ]}
        activeIndex={1}
      />,
    );
    expect(out.match(/aria-current="step"/g)).toHaveLength(1);
    expect(out).toMatch(/aria-current="step"[^>]*>B/);
    expect(out.match(/%/g)).toHaveLength(1);
    expect(out).toContain("50%");
  });

  it("lists the sentence being signed with the current sign highlighted", () => {
    const out = html(<SequenceDetails sentence="Hello" chips={[{ gloss: "HELLO", confidence: null, noClip: false }, { gloss: "X", confidence: null, noClip: true }]} activeIndex={0} />);
    expect(out).toContain("Sequence details");
    expect(out).toContain("HELLO");
    expect(out).toContain("no clip");
    expect(out.match(/data-active="true"/g)).toHaveLength(1);
    expect(html(<SequenceDetails chips={[]} activeIndex={-1} />)).toContain("Nothing signed yet");
  });
});

describe("avatar playback panel", () => {
  const base = { playing: false, index: 1, total: 4, progress: 0.375, rate: 1, canPlay: true, canReplay: true, onPlayPause: () => {}, onReplay: () => {}, onRate: () => {} };
  it("has play, replay, the three speeds the diagram names and a progress bar with its value", () => {
    const out = html(<PlaybackControls {...base} />);
    expect(out).toContain("Play");
    expect(out).toContain("Replay");
    for (const r of ["0.5x", "1x", "1.5x"]) expect(out).toContain(r);
    expect(out).toMatch(/role="progressbar"[^>]*aria-valuenow="38"/);
    expect(out).toContain("Sign 2 of 4");
    expect(out).toMatch(/aria-checked="true"[^>]*>1x/);
  });
  it("shows Pause while playing and disables play and replay when nothing is loaded", () => {
    expect(html(<PlaybackControls {...base} playing />)).toContain("Pause");
    const empty = html(<PlaybackControls {...base} total={0} progress={0} canPlay={false} canReplay={false} />);
    expect(empty).toContain("Nothing loaded");
    expect(empty.match(/disabled=""/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("camera landmark overlay toggle", () => {
  it("reports its state and hides the overlay canvas when off", () => {
    expect(html(<OverlayToggle on onChange={() => {}} />)).toMatch(/aria-pressed="true"[^>]*>.*Landmark overlay \(hands and pose\): on/);
    expect(html(<OverlayToggle on={false} onChange={() => {}} />)).toContain("Landmark overlay (hands and pose): off");
    expect(overlayCanvasClass(true)).not.toContain("hidden");
    expect(overlayCanvasClass(false)).toContain("hidden");
  });
});

describe("sign to text side", () => {
  const log: SignLogEntry[] = [
    { id: 1, accepted: true, gloss: "HELLO", confidence: 0.91, text: "HELLO (91%)" },
    { id: 2, accepted: false, gloss: null, confidence: 0.42, text: unrecognizedText(0.42, 0.7) },
  ];
  it("shows accepted signs with real confidence, the gloss so far, the English sentence and UNRECOGNIZED for a low confidence sign", () => {
    const out = html(<SignToTextDetails signing={false} chips={[{ gloss: "HELLO", confidence: 0.91, noClip: false }]} english="Hello." log={log} />);
    expect(out).toContain("Accepted signs");
    expect(out).toContain("91%");
    expect(out).toContain("Gloss so far: HELLO");
    expect(out).toContain("Hello.");
    expect(out).toContain("UNRECOGNIZED (best guess 42%, below the 70% threshold)");
  });
  it("says there are no signs yet and shows no confidence when nothing was recognized", () => {
    const out = html(<SignToTextDetails signing chips={[]} english="" log={[]} />);
    expect(out).toContain("No signs yet");
    expect(out).toContain("Gloss so far: none");
    expect(out).not.toContain("%");
    expect(out).toContain("Signing…");
  });
});

describe("interface text", () => {
  it("no longer claims the last ~2 seconds of landmarks (the buffer is 60 frames, about 9 s at the measured rate)", () => {
    const src = readFileSync(join(__dirname, "..", "PredictionPanel.tsx"), "utf8");
    expect(src).not.toMatch(/~\s?2 seconds/);
    expect(src).toContain("BUFFER_FRAMES");
    expect(src).toContain("MEASURED_FPS");
  });
});
