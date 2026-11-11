import { describe, expect, it } from "vitest";
import { sampleClip, type SignClip } from "./clip";
import { applyMixamoPose } from "./mixamo";
import { mergePose, SignRetargeter } from "./retarget";
import { Accumulator, handPenetrates, measureFrame } from "./retargetError";
import { frameCount, SOURCE_ARM_SW, sourceFrame } from "./sourceLandmarks";
import { hasClip, hasRocketbox, hasVrm, loadAvatar, loadClip, MEASURE_CLIPS, ROCKETBOX_PATH } from "./testSupport";
import { missingVrmBones } from "./vrmRig";

/**
 * The realistic avatar (Rocketbox Female_Adult_03, converted VRM): the same forward kinematics measurement as retargetMeasure.test.ts, for the 10 measurement
 * clips, legacy clip tracks against the retargeter. Skipped when the git-ignored model or the clips are absent.
 */
const clips = MEASURE_CLIPS.filter(hasClip);
const enough = hasRocketbox && clips.length >= 8;

async function run(mode: "legacy" | "solver") {
  const { rig, anatomy, vrm } = await loadAvatar(ROCKETBOX_PATH);
  const rt = new SignRetargeter(rig, anatomy);
  const acc = new Accumulator();
  for (const name of clips) {
    const clip: SignClip = loadClip(name);
    const lm = clip.landmarks!;
    for (let i = 0; i < frameCount(lm); i++) {
      const t = lm.t[i];
      applyMixamoPose(rig, mode === "legacy" ? sampleClip(clip, t) : mergePose(sampleClip(clip, t), rt.solve(sourceFrame(lm, i))));
      for (const { side, m } of measureFrame(anatomy, vrm.humanoid, sourceFrame(lm, i))) {
        acc.add(m);
        acc.addPenetration(handPenetrates(anatomy, vrm.humanoid, side));
      }
    }
  }
  return acc.result();
}

describe.skipIf(!hasRocketbox || !hasVrm)("signs are scaled to the avatar's arms when they are short", () => {
  it("uses the shoulder width for the anime model and the arm length for the realistic one, whose arms are short for its shoulders", async () => {
    const anime = (await loadAvatar()).anatomy;
    const real = (await loadAvatar(ROCKETBOX_PATH)).anatomy;
    expect(anime.unit).toBeCloseTo(anime.sw, 9); // arms of 2.0 shoulder widths: longer than a signer's 1.8, nothing changes
    const arm = (a: typeof real) => (a.armLen.l[0] + a.armLen.l[1] + a.armLen.r[0] + a.armLen.r[1]) / 2;
    expect(arm(real) / real.sw).toBeLessThan(SOURCE_ARM_SW); // 1.43 shoulder widths
    expect(real.unit).toBeCloseTo(arm(real) / SOURCE_ARM_SW, 9);
    expect(real.unit).toBeLessThan(real.sw);
  });
});

describe.skipIf(!hasRocketbox)("the realistic avatar file", () => {
  it("has every humanoid bone the rig drives, three joints per finger, and only blink and viseme expressions (no emotional faces)", async () => {
    const { vrm, rig, anatomy } = await loadAvatar(ROCKETBOX_PATH);
    expect(missingVrmBones(vrm.humanoid)).toEqual([]);
    expect(rig.joints.length).toBe(40);
    const names = vrm.expressionManager!.expressions.map((e) => e.expressionName).sort();
    expect(names).toEqual(["aa", "blink", "blinkLeft", "blinkRight", "ee", "ih", "oh", "ou"]);
    for (const emotional of ["happy", "sad", "angry", "surprised", "relaxed"]) expect(names).not.toContain(emotional);
    expect(anatomy.eyes.y - anatomy.mouth.y).toBeGreaterThan(0.01);
    expect(anatomy.head.center.y).toBeGreaterThan(anatomy.shoulderMid.y);
    expect(vrm.meta.metaVersion).toBe("1");
  });
});

describe.skipIf(!enough)("retarget accuracy on the realistic avatar", () => {
  it("is measurable and the retargeter is better than the legacy tracks", async () => {
    const L = await run("legacy");
    const S = await run("solver");
    const pick = (r: ReturnType<Accumulator["result"]>) => ({ wrist2d: +r.position2d.wrist.mean.toFixed(3), tip2d: +r.position2d["index.tip"].mean.toFixed(3), fore: +r.direction.foreArm.mean.toFixed(1), hand: +r.direction.hand.mean.toFixed(1), idxMCP: +r.direction["index.MCP-PIP"].mean.toFixed(1), thumb: +r.direction["thumb.CMC-MCP"].mean.toFixed(1), pen: +r.penetration.any.mean.toFixed(3) });
    console.warn(JSON.stringify({ legacy: pick(L), solver: pick(S), n: S.position.wrist.n }));
    expect(S.position.wrist.n).toBeGreaterThan(100);
    expect(S.position2d.wrist.mean).toBeLessThan(0.02); // legacy 0.39 source shoulder widths: the arms reach where the signer's reached (the forearm's rest bend is undone)
    expect(S.position2d["index.tip"].mean).toBeLessThan(0.25); // legacy 0.31
    expect(S.direction.hand.mean).toBeLessThan(3); // legacy 26 degrees
    expect(S.direction["index.MCP-PIP"].mean).toBeLessThan(10); // legacy 34
    expect(S.direction["thumb.CMC-MCP"].mean).toBeLessThan(L.direction["thumb.CMC-MCP"].mean / 2);
    expect(S.penetration.any.mean).toBeLessThan(0.05);
  });
});
