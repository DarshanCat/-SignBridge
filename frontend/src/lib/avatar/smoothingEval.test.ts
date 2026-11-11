import { describe, expect, it } from "vitest";
import { Quaternion } from "three";
import { PoseSmoother, ONE_EURO_SIGN, toQuat, type OneEuro } from "./idle";
import { SignRetargeter } from "./retarget";
import { makeSampler } from "./solverSampler";
import { hasClip, hasRocketbox, loadAvatar, loadClip, MEASURE_CLIPS, ROCKETBOX_PATH } from "./testSupport";
import type { Pose } from "./clip";

/**
 * Jitter against delay of the pose smoothing, on the real clips played at 60 frames per second on the realistic avatar. The target is the retargeted pose (what the player gives the smoother);
 * jitter is the RMS angular acceleration of the smoothed bones, delay the time shift (in 60 Hz frames) at which the smoothed motion best matches the raw target, and peak
 * is how much of the largest excursion from rest survives. Skipped when the git-ignored model or clips are absent.
 */
const HZ = 60;
const clips = MEASURE_CLIPS.filter(hasClip);

type Track = Record<string, Quaternion[]>;

function record(poses: Pose[]): Track {
  const t: Track = {};
  for (const p of poses)
    for (const [b, e] of Object.entries(p)) {
      if (b.includes(".")) continue; // finger joints are plain angles: judged through the hand bones
      (t[b] ??= []).push(toQuat(e));
    }
  return t;
}
const ang = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))));
function jitter(tr: Track): number {
  let s = 0;
  let n = 0;
  for (const q of Object.values(tr)) {
    const w = q.slice(1).map((x, i) => ang(x, q[i]) * HZ);
    for (let i = 1; i < w.length; i++) {
      const acc = (w[i] - w[i - 1]) * HZ;
      s += acc * acc;
      n++;
    }
  }
  return Math.sqrt(s / n);
}
function delayFrames(raw: Track, out: Track): number {
  const shifts: number[] = [];
  for (const b of Object.keys(raw)) {
    let best = 0;
    let bestErr = Infinity;
    for (let s = -2; s <= 8; s++) {
      let e = 0;
      let n = 0;
      for (let i = 8; i < raw[b].length - 8; i++) {
        e += ang(out[b][i], raw[b][i - s]) ** 2;
        n++;
      }
      if (e / n < bestErr) {
        bestErr = e / n;
        best = s;
      }
    }
    shifts.push(best);
  }
  return shifts.sort((a, b) => a - b)[Math.floor(shifts.length / 2)];
}
function peak(raw: Track, out: Track): number {
  const rest = new Quaternion();
  const r: number[] = [];
  for (const b of Object.keys(raw)) {
    const pr = Math.max(...raw[b].map((q) => ang(q, rest)));
    const po = Math.max(...out[b].map((q) => ang(q, rest)));
    if (pr > 0.3) r.push(po / pr);
  }
  return r.reduce((a, b) => a + b, 0) / r.length;
}

async function run(mode: "tau" | OneEuro) {
  const { rig, anatomy } = await loadAvatar(ROCKETBOX_PATH);
  const sampler = makeSampler(new SignRetargeter(rig, anatomy));
  const rawAll: Track[] = [];
  const outAll: Track[] = [];
  for (const name of clips) {
    const clip = loadClip(name);
    const lm = clip.landmarks!;
    const raw: Pose[] = [];
    for (let t = lm.t[0]; t <= lm.t[lm.t.length - 1]; t += 1 / HZ) raw.push(sampler(clip, t));
    const sm = new PoseSmoother();
    const out = raw.map((p) => sm.step(p, {}, 1 / HZ, 0.025, mode === "tau" ? undefined : mode).pose);
    rawAll.push(record(raw));
    outAll.push(record(out));
  }
  const avg = (f: (r: Track, o: Track) => number) => rawAll.reduce((s, r, i) => s + f(r, outAll[i]), 0) / rawAll.length;
  return { jitter: avg((_, o) => jitter(o)), rawJitter: avg((r) => jitter(r)), delay: avg(delayFrames), peak: avg(peak) };
}

describe.skipIf(!hasRocketbox || clips.length < 8)("smoothing: jitter against delay on real clips", () => {
  it("compares the fixed time constant with One Euro settings and holds the chosen one to its promise", async () => {
    const rows: Record<string, unknown> = { tau025: await run("tau") };
    const chosen = await run(ONE_EURO_SIGN);
    rows.chosen = chosen;
    console.warn(JSON.stringify(rows));
    expect(chosen.jitter).toBeLessThan(0.55 * chosen.rawJitter); // at least 45 percent of the raw jitter is gone
    expect(chosen.delay).toBeLessThanOrEqual(1); // no more than one 60 Hz frame (17 ms) of delay, median over the bones
    expect(chosen.peak).toBeGreaterThan(0.97); // the strokes keep their size
  });
});
