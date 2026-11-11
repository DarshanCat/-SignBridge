import type { TokenView } from "./avatar/sentence";

export type Speaker = "signer" | "typist";

export interface ChatMessage {
  id: number;
  from: Speaker;
  text: string;
  /** Glosses: recognized from the signing (signer) or produced by text to gloss (typist). */
  gloss: string[];
  /** Typist messages only: glosses that have no clip and were therefore not signed. */
  notSigned: string[];
  /** Typist messages only: how many clips the avatar plays for this message. */
  clipCount: number;
  at: number;
  /** Signer messages only: the model's confidence (0 to 1) for each gloss, null when it could not be matched to a recognized sign. Never filled in otherwise. */
  confidences: (number | null)[];
  /** Typist messages only: how many clips each gloss plays (0 means no clip), so the sign now playing can be highlighted. */
  plays: number[];
}

/** The two bubble labels of the conversation view, the same for both directions. */
export const YOU_LABEL = "You";
export const SYSTEM_LABEL = "System (Gloss)";

/** A recognized sign with the confidence the model reported for it. */
export interface AcceptedSign {
  gloss: string;
  confidence: number;
}

/** One chip of a gloss sequence. confidence is only set for signs the model recognized; noClip marks a gloss the avatar cannot sign. */
export interface GlossChip {
  gloss: string;
  confidence: number | null;
  noClip: boolean;
}

/**
 * Confidence for each gloss of the running sequence, from the signs the model accepted (newest last). The sequence is matched from its end;
 * a gloss that does not match the recognized sign at that place gets null, so a number is never shown for a sign it does not belong to.
 */
export function alignConfidences(sequence: readonly string[], accepted: readonly AcceptedSign[]): (number | null)[] {
  const offset = accepted.length - sequence.length;
  return sequence.map((g, i) => {
    const a = accepted[offset + i];
    return a && a.gloss === g ? a.confidence : null;
  });
}

/** Index of the gloss whose clip is playing, from the number of clips each gloss plays and the index of the playing clip; -1 when none. */
export function activeToken(plays: readonly number[], clipIndex: number): number {
  let n = 0;
  for (let i = 0; i < plays.length; i++) {
    if (clipIndex >= n && clipIndex < n + plays[i]) return i;
    n += plays[i];
  }
  return -1;
}

/** Chips for a message's glosses: confidences for signed messages, "no clip" for typed glosses the avatar cannot sign. */
export function messageChips(m: ChatMessage): GlossChip[] {
  return m.gloss.map((gloss, i) => ({
    gloss,
    confidence: m.from === "signer" ? (m.confidences[i] ?? null) : null,
    noClip: m.from === "typist" && (m.plays.length === m.gloss.length ? m.plays[i] === 0 : m.notSigned.includes(gloss)),
  }));
}

export const percent = (c: number): string => `${Math.round(c * 100)}%`;

export const MAX_MESSAGES = 200;
export const MAX_TYPED_LENGTH = 500; // the text to gloss endpoint accepts 1 to 500 characters

export function appendMessage(log: ChatMessage[], m: ChatMessage): ChatMessage[] {
  const next = [...log, m];
  return next.length > MAX_MESSAGES ? next.slice(next.length - MAX_MESSAGES) : next;
}

/** A message from the deaf user: the sentence built from the recognized signs. Empty sentences cannot be sent. */
export function signedMessage(id: number, english: string, gloss: string[], at: number, confidences: (number | null)[] = []): ChatMessage | null {
  const text = english.trim();
  if (!text || gloss.length === 0) return null;
  return { id, from: "signer", text, gloss: [...gloss], notSigned: [], clipCount: 0, at, confidences: gloss.map((_, i) => confidences[i] ?? null), plays: [] };
}

/** A message from the hearing user. `views` says which glosses the avatar can sign; the others are listed, never faked. */
export function typedMessage(id: number, text: string, gloss: string[], views: TokenView[], clipCount: number, at: number): ChatMessage | null {
  const t = text.trim();
  if (!t) return null;
  const plays = views.length === gloss.length ? views.map((v) => v.play.length) : [];
  return { id, from: "typist", text: t, gloss: [...gloss], notSigned: views.filter((v) => v.status === "no_clip").map((v) => v.gloss), clipCount, at, confidences: [], plays };
}

/** One line under a typed message that says how much of it the avatar could sign. */
export function signingSummary(m: ChatMessage): string {
  if (m.from !== "typist") return "";
  if (m.gloss.length === 0) return "No signable words found.";
  const total = m.gloss.length;
  if (m.notSigned.length === 0) return `Signed all ${total} sign${total === 1 ? "" : "s"}.`;
  return `Signed ${total - m.notSigned.length} of ${total}. No clip for: ${m.notSigned.join(", ")}.`;
}
