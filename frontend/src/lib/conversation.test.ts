import { describe, expect, it } from "vitest";
import { describeTokens } from "./avatar/sentence";
import { activeToken, alignConfidences, appendMessage, MAX_MESSAGES, messageChips, signedMessage, signingSummary, typedMessage, type ChatMessage } from "./conversation";

describe("conversation messages", () => {
  it("makes a signer message only from a non-empty sentence with glosses", () => {
    expect(signedMessage(1, "  ", ["HELLO"], 0)).toBeNull();
    expect(signedMessage(1, "Hello.", [], 0)).toBeNull();
    expect(signedMessage(1, " Hello. ", ["HELLO"], 5)).toMatchObject({ from: "signer", text: "Hello.", gloss: ["HELLO"], at: 5 });
  });

  it("lists the glosses with no clip on a typed message and summarizes honestly", () => {
    const tokens = [{ gloss: "HOSPITAL", kind: "sign" }, { gloss: "WHERE", kind: "sign" }];
    const views = describeTokens(tokens, new Set(["HOSPITAL"]));
    const m = typedMessage(2, "Where is the hospital?", ["HOSPITAL", "WHERE"], views, 1, 0) as ChatMessage;
    expect(m.notSigned).toEqual(["WHERE"]);
    expect(signingSummary(m)).toBe("Signed 1 of 2. No clip for: WHERE.");
    const all = typedMessage(3, "Hello", ["HELLO"], describeTokens([{ gloss: "HELLO", kind: "sign" }], new Set(["HELLO"])), 1, 0) as ChatMessage;
    expect(signingSummary(all)).toBe("Signed all 1 sign.");
    expect(signingSummary(typedMessage(4, "xyz", [], [], 0, 0) as ChatMessage)).toBe("No signable words found.");
    expect(typedMessage(5, "   ", [], [], 0, 0)).toBeNull();
  });

  it("keeps the log bounded", () => {
    let log: ChatMessage[] = [];
    for (let i = 0; i < MAX_MESSAGES + 10; i++) log = appendMessage(log, signedMessage(i, "Hi.", ["HI"], i) as ChatMessage);
    expect(log).toHaveLength(MAX_MESSAGES);
    expect(log[0].id).toBe(10);
  });
});

describe("confidences and the playing sign", () => {
  it("matches confidences from the end of the sequence and gives null when a gloss does not match", () => {
    const acc = [{ gloss: "HELLO", confidence: 0.9 }, { gloss: "DOCTOR", confidence: 0.8 }];
    expect(alignConfidences(["HELLO", "DOCTOR"], acc)).toEqual([0.9, 0.8]);
    expect(alignConfidences(["DOCTOR"], acc)).toEqual([0.8]); // the first sign was undone
    expect(alignConfidences(["HELLO", "BED"], acc)).toEqual([0.9, null]); // BED was not a recognized sign here
    expect(alignConfidences(["A", "B", "C"], acc)).toEqual([null, null, null]);
    expect(alignConfidences([], acc)).toEqual([]);
  });

  it("finds the gloss of the playing clip, counting fingerspelled words as several clips and skipped glosses as none", () => {
    expect(activeToken([1, 0, 3, 1], 0)).toBe(0);
    expect(activeToken([1, 0, 3, 1], 1)).toBe(2);
    expect(activeToken([1, 0, 3, 1], 3)).toBe(2);
    expect(activeToken([1, 0, 3, 1], 4)).toBe(3);
    expect(activeToken([1, 0, 3, 1], 5)).toBe(-1);
    expect(activeToken([], 0)).toBe(-1);
  });

  it("builds chips: confidence only on signed messages, no clip only on typed ones", () => {
    const s = signedMessage(1, "Hello.", ["HELLO"], 0, [0.9]) as ChatMessage;
    expect(messageChips(s)).toEqual([{ gloss: "HELLO", confidence: 0.9, noClip: false }]);
    const views = describeTokens([{ gloss: "HOSPITAL", kind: "sign" }, { gloss: "WHERE", kind: "sign" }], new Set(["HOSPITAL"]));
    const t = typedMessage(2, "Where is the hospital?", ["HOSPITAL", "WHERE"], views, 1, 0) as ChatMessage;
    expect(messageChips(t)).toEqual([{ gloss: "HOSPITAL", confidence: null, noClip: false }, { gloss: "WHERE", confidence: null, noClip: true }]);
  });
});
