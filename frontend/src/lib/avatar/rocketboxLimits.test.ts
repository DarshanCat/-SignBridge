import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Quaternion } from "three";
import { toQuat } from "./idle";
import { LIMITS, SignRetargeter } from "./retarget";
import { frameCount, sourceFrame } from "./sourceLandmarks";
import { hasRocketbox, loadAvatar, loadClip, ROCKETBOX_PATH } from "./testSupport";

/**
 * The retargeter on the realistic avatar, over all clips and all source frames: every rotation is finite, the elbow never bends further than a human elbow (or backwards past its rest),
 * and no finger joint other than the thumb is outside its range (a finger never bends backwards). Skipped when the git-ignored model or clips are absent.
 */
const dir = join(process.cwd(), "public", "animations");
let names: string[] = [];
try {
  names = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json").map((f) => f.slice(0, -5));
} catch {
  names = [];
}

describe.skipIf(!hasRocketbox || names.length < 50)("joint limits hold on the realistic avatar", () => {
  it("finite rotations, elbow flexion and finger ranges for every clip frame", async () => {
    const { rig, anatomy } = await loadAvatar(ROCKETBOX_PATH);
    const rt = new SignRetargeter(rig, anatomy);
    const bad: string[] = [];
    let frames = 0;
    let fingerJoints = 0;
    let maxElbow = 0;
    for (const name of names) {
      const clip = loadClip(name);
      const lm = clip.landmarks;
      if (!lm) continue;
      for (let i = 0; i < frameCount(lm); i++) {
        const pose = rt.solve(sourceFrame(lm, i)).pose; // what the solver set; the clip's own pose elsewhere is not the solver's to limit
        frames++;
        for (const [bone, e] of Object.entries(pose)) {
          if (!e.every(Number.isFinite)) bad.push(`${name} ${i} ${bone} not finite`);
          const m = /^hand_[lr]\.(index|middle|ring|pinky)#([123])$/.exec(bone);
          if (m) {
            fingerJoints++;
            const [lo, hi] = m[2] === "1" ? LIMITS.fingerBase.flex : m[2] === "2" ? LIMITS.fingerMid : LIMITS.fingerTip;
            const curl = -e[0]; // the solver builds a finger joint as a rotation by -curl about x (positive curl = toward the palm) and a spread about z
            if (curl < lo - 1e-6 || curl > hi + 1e-6) bad.push(`${name} ${i} ${bone} curl ${curl.toFixed(2)} outside [${lo}, ${hi}]`);
          }
          if (/^foreArm_[lr]$/.test(bone) && pose[bone]) {
            const q = toQuat(e as [number, number, number]);
            const a = 2 * Math.acos(Math.min(1, Math.abs(q.dot(new Quaternion()))));
            maxElbow = Math.max(maxElbow, a);
          }
        }
      }
    }
    console.warn(JSON.stringify({ frames, fingerJoints, maxElbowRad: +maxElbow.toFixed(2), elbowMax: LIMITS.elbowMax }));
    expect(frames).toBeGreaterThan(5000);
    expect(fingerJoints).toBeGreaterThan(20000);
    console.warn(JSON.stringify({ badCount: bad.length, examples: bad.slice(0, 6) }));
    expect(bad.slice(0, 5)).toEqual([]);
    expect(maxElbow).toBeLessThanOrEqual(LIMITS.elbowMax + 0.5); // the limit plus the rest bend that is undone
  });
});
