import { describe, expect, it } from "vitest";
import type { SignClip } from "./clip";
import { CROSSFADE_RANGE_S, FS_TRANSITION_S, SequencePlayer, TRANSITION_S, crossfadeFromSearch, isFingerspellClip } from "./player";

/** A clip that holds one pose of one bone for its whole duration (the start and the end are its rest ramps in a real clip). */
const clip = (gloss: string, x: number, duration = 1): SignClip => ({
  gloss,
  duration,
  source: { author: "t", license: "t", description: "t" },
  tracks: [{ bone: "upperArm_r", keyframes: [{ t: 0, rot: [x, 0, 0] }, { t: duration, rot: [x, 0, 0] }] }],
});
const arm = (p: SequencePlayer): number => p.pose().upperArm_r?.[0] ?? 0;
/** Advance in small steps and return the arm value after `seconds` of the blend that starts at the clip boundary. */
function intoBlend(p: SequencePlayer, seconds: number): number {
  p.load([clip("A", -1), clip("B", -2)]);
  p.play();
  for (let i = 0; i < 100; i++) p.tick(0.01); // exactly to the end of A
  p.tick(0.0005); // just inside B
  const steps = Math.round(seconds / 0.005);
  for (let i = 0; i < steps; i++) p.tick(0.005);
  return arm(p);
}

describe("blend between consecutive signs", () => {
  it("is a smoothstep over 0.25 s by default: half way at half the time, finished at the end", () => {
    const p = new SequencePlayer();
    expect(p.getCrossfade()).toBe(TRANSITION_S);
    expect(intoBlend(p, 0.125)).toBeCloseTo(-1.5, 1); // the pose of A and of B average at the middle of a smoothstep
    expect(intoBlend(new SequencePlayer(), 0.3)).toBeCloseTo(-2, 5); // done: exactly B
  });

  it("is configurable inside 0.15 to 0.3 s", () => {
    const p = new SequencePlayer();
    p.setCrossfade(0.15);
    expect(p.getCrossfade()).toBe(0.15);
    expect(intoBlend(p, 0.075)).toBeCloseTo(-1.5, 1);
    const q = new SequencePlayer();
    q.setCrossfade(0.9);
    expect(q.getCrossfade()).toBe(CROSSFADE_RANGE_S[1]);
    q.setCrossfade(0.01);
    expect(q.getCrossfade()).toBe(CROSSFADE_RANGE_S[0]);
  });

  it("reads ?crossfade= from the address, clamped, and ignores nonsense", () => {
    expect(crossfadeFromSearch("?crossfade=0.2")).toBe(0.2);
    expect(crossfadeFromSearch("?debug-player&crossfade=5")).toBe(0.3);
    expect(crossfadeFromSearch("?crossfade=0.01")).toBe(0.15);
    expect(crossfadeFromSearch("")).toBeNull();
    expect(crossfadeFromSearch("?crossfade=abc")).toBeNull();
    expect(crossfadeFromSearch("?crossfade=-1")).toBeNull();
  });
});

describe("rest pose at the start and the end", () => {
  it("shows no pose (the relaxed rest) before play and after the last sign, and starts a sign from its first keyframe", () => {
    const p = new SequencePlayer();
    expect(p.pose()).toEqual({});
    p.load([clip("A", -1, 0.5)]);
    expect(p.pose()).toEqual({}); // loaded but not playing
    p.play();
    expect(arm(p)).toBe(-1);
    for (let i = 0; i < 60; i++) p.tick(0.01);
    expect(p.snapshot().status).toBe("finished");
    expect(p.pose()).toEqual({});
  });
});

describe("fingerspelling", () => {
  const letters = ["R", "A", "J"].map((c, i) => clip(`FS-${c}`, -0.5 * (i + 1)));
  it("plays the letters in the order of the word, one clip each", () => {
    const p = new SequencePlayer();
    p.load(letters);
    p.play();
    const seen: string[] = [p.snapshot().gloss ?? ""];
    p.subscribe(() => {
      const g = p.snapshot().gloss ?? "";
      if (g !== seen[seen.length - 1]) seen.push(g);
    });
    for (let i = 0; i < 400; i++) p.tick(0.01);
    expect(seen).toEqual(["FS-R", "FS-A", "FS-J"]);
    expect(p.snapshot().status).toBe("finished");
  });
  it("blends in 0.1 s between two letters but in the normal time between a letter and a sign", () => {
    expect(FS_TRANSITION_S).toBeLessThan(TRANSITION_S);
    expect(isFingerspellClip(clip("fs-a", 0))).toBe(true);
    expect(isFingerspellClip(clip("HELLO", 0))).toBe(false);
    const run = (second: SignClip, at: number): number => {
      const p = new SequencePlayer();
      p.load([clip("FS-A", -1), second]);
      p.play();
      for (let i = 0; i < 100; i++) p.tick(0.01);
      p.tick(0.0005);
      for (let i = 0; i < Math.round(at / 0.005); i++) p.tick(0.005);
      return arm(p);
    };
    expect(run(clip("FS-B", -2), 0.11)).toBeCloseTo(-2, 5); // letter to letter: finished after 0.1 s
    expect(run(clip("HELLO", -2), 0.11)).toBeGreaterThan(-1.95); // letter to a sign: still blending at 0.11 s
  });
  it("reports a word as missing when a letter has no clip, instead of faking it", async () => {
    const { describeTokens } = await import("./sentence");
    const tokens = [{ gloss: "FS:RAJ", kind: "fingerspell", letters: ["R", "A", "J"] }];
    expect(describeTokens(tokens, new Set(["FS-R", "FS-A"]))[0].status).toBe("no_clip");
    expect(describeTokens(tokens, new Set(["FS-R", "FS-A", "FS-J"]))[0].play).toEqual(["FS-R", "FS-A", "FS-J"]);
  });
});
