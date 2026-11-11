import { describe, expect, it } from "vitest";
import type { SignClip } from "./clip";
import { Blinker, FACE } from "./face";
import { SequencePlayer } from "./player";

const run = (seed: number, seconds: number, dt = 1 / 60) => {
  const b = new Blinker(seed);
  const w: number[] = [];
  for (let t = 0; t < seconds; t += dt) w.push(b.step(dt));
  return w;
};

/** Blink starts: the weight rises from 0. */
const blinkStarts = (w: number[], dt = 1 / 60): number[] => {
  const out: number[] = [];
  for (let i = 1; i < w.length; i++) if (w[i - 1] === 0 && w[i] > 0) out.push(i * dt);
  return out;
};

describe("blinking", () => {
  it("is deterministic for a seed and different for another", () => {
    expect(run(7, 20)).toEqual(run(7, 20));
    expect(run(7, 20)).not.toEqual(run(8, 20));
  });

  it("stays within 0..1, closes fully and opens again", () => {
    const w = run(1, 30);
    expect(Math.min(...w)).toBe(0);
    expect(Math.max(...w)).toBe(1);
    expect(w.every((x) => x >= 0 && x <= 1)).toBe(true);
    expect(w[w.length - 1]).toBeGreaterThanOrEqual(0);
  });

  it("blinks at a natural rate: one blink every 2.6 to 6 s, with an occasional quick second blink", () => {
    const starts = blinkStarts(run(3, 300));
    const gaps = starts.slice(1).map((s, i) => s - starts[i]);
    expect(starts.length).toBeGreaterThan(40); // about 300 s / 4.3 s, plus double blinks
    expect(starts.length).toBeLessThan(120);
    const long = gaps.filter((g) => g > 1);
    expect(Math.min(...long)).toBeGreaterThanOrEqual(FACE.blinkGapS[0] - 0.05);
    expect(Math.max(...long)).toBeLessThanOrEqual(FACE.blinkGapS[1] + 0.9); // a double blink adds up to one blink length plus its gap
    expect(gaps.some((g) => g < 1)).toBe(true); // double blinks happen
  });

  it("one blink lasts about a quarter of a second", () => {
    const w = run(5, 12);
    const i = w.findIndex((x) => x > 0);
    let j = i;
    while (w[j] > 0) j++;
    const dur = (j - i) / 60;
    expect(dur).toBeGreaterThan(0.15);
    expect(dur).toBeLessThan(0.4);
  });
});

describe("non-manual markers and the face", () => {
  it("the face has no emotional or grammatical expression: only blink constants exist", () => {
    expect(Object.keys(FACE).sort()).toEqual(["blinkCloseS", "blinkGapS", "blinkHoldS", "blinkOpenS", "doubleBlinkChance"]);
  });

  it("the player reports the marker state only while a sentence plays", () => {
    const clip: SignClip = { gloss: "A", duration: 2, source: { author: "t", license: "t", description: "t" }, tracks: [] };
    const p = new SequencePlayer();
    p.load([clip]);
    p.setNmm(["negation"]);
    expect(p.nmmState()).toBeNull(); // idle
    p.play();
    p.tick(0.5);
    expect(p.nmmState()).toEqual({ tags: ["negation"], t: 0.5, total: 2 });
    p.tick(5);
    expect(p.nmmState()).toBeNull(); // finished
  });
});
