import { Euler, Quaternion } from "three";
import type { Euler3, Pose } from "./clip";

/**
 * Presentation layer that sits between the sequence player and the skeleton. It never edits a clip: it only
 *  - adds a very small breathing, weight shift and head drift to the torso (always),
 *  - relaxes an arm that is hanging at rest (slight outward angle and elbow bend, softly curled and slightly fanned fingers) and fades that
 *    out completely as soon as the arm is lifted, so a sign is played exactly as it was retargeted,
 *  - smooths the final pose so nothing snaps (start of a sentence, between clips, end of a sentence).
 */

export const IDLE = {
  breathHz: 0.22,
  breathChest: 0.014, // rad
  breathSpine: 0.008,
  swayHz: 0.065,
  swaySpine: 0.022,
  driftHz: 0.045,
  driftHead: 0.035,
  armOut: 0.07, // upper arm angled away from the body
  elbowBend: 0.2, // fore arm bent forward
  restFades: [0.1, 0.45] as const, // arm lift (rad, upper arm plus fore arm) over which the relaxed offsets fade out
} as const;

/** Total finger curl (rad, negative closes the hand) of a relaxed hand; thumb is straighter than the little finger. */
const REST_CURL: Record<string, number> = { thumb: -0.1, index: -0.25, middle: -0.32, ring: -0.4, pinky: -0.48 };
/** Sideways fan of the finger at its first joint for the left hand (right hand mirrored). The thumb is not fanned. */
const REST_FAN: Record<string, number> = { index: 0.08, middle: 0.0, ring: -0.06, pinky: -0.12 };

export type Spread = Record<string, number>;

export const smoothstep = (x: number): number => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

const norm = (e: Euler3 | undefined): number => (e ? Math.hypot(e[0], e[1], e[2]) : 0);

/** 1 while the arm hangs at rest, 0 once it is lifted for a sign. */
export function restWeight(pose: Pose, side: "l" | "r"): number {
  const lift = norm(pose[`upperArm_${side}`]) + norm(pose[`foreArm_${side}`]);
  return 1 - smoothstep((lift - IDLE.restFades[0]) / (IDLE.restFades[1] - IDLE.restFades[0]));
}

/**
 * Pose plus the relaxed rest layer at time t (seconds). Always returns all 20 bones.
 * calm: the visitor asked for reduced motion, so the decorative idle movement (breathing, weight shift, head drift) is switched off; the
 * relaxed hands stay, because they are a pose and not a movement.
 */
export function withRelaxedRest(pose: Pose, t: number, calm = false): { pose: Pose; spread: Spread } {
  const out: Pose = {};
  const spread: Spread = {};
  const get = (b: string): Euler3 => pose[b] ?? [0, 0, 0];
  const add = (b: string, dx: number, dy = 0, dz = 0) => {
    const e = out[b] ?? get(b);
    out[b] = [e[0] + dx, e[1] + dy, e[2] + dz];
  };
  const k = calm ? 0 : 1;
  const breath = k * Math.sin(2 * Math.PI * IDLE.breathHz * t);
  const sway = k * Math.sin(2 * Math.PI * IDLE.swayHz * t);
  const drift = k * Math.sin(2 * Math.PI * IDLE.driftHz * t + 1.3);
  const nod = k * Math.sin(2 * Math.PI * IDLE.driftHz * 0.7 * t);
  add("spine", IDLE.breathSpine * breath, 0, IDLE.swaySpine * sway);
  add("chest", IDLE.breathChest * breath, 0, -IDLE.swaySpine * 0.5 * sway);
  add("neck", -IDLE.breathSpine * 0.5 * breath, 0, IDLE.swaySpine * 0.25 * sway);
  add("head", IDLE.driftHead * 0.3 * nod, IDLE.driftHead * drift, -IDLE.swaySpine * 0.4 * sway);

  for (const side of ["l", "r"] as const) {
    const w = restWeight(pose, side);
    const sign = side === "l" ? 1 : -1;
    add(`upperArm_${side}`, 0, 0, sign * IDLE.armOut * w);
    add(`foreArm_${side}`, -IDLE.elbowBend * w);
    add(`hand_${side}`, 0, 0, 0);
    for (const [finger, curl] of Object.entries(REST_CURL)) {
      add(`hand_${side}.${finger}`, curl * w);
      if (finger in REST_FAN) spread[`hand_${side}.${finger}`] = sign * REST_FAN[finger] * w;
    }
  }
  return { pose: out, spread };
}

const tmpE = new Euler();
export const toQuat = (e: Euler3) => new Quaternion().setFromEuler(tmpE.set(e[0], e[1], e[2], "XYZ"));
const toEuler = (q: Quaternion): Euler3 => {
  tmpE.setFromQuaternion(q, "XYZ");
  return [tmpE.x, tmpE.y, tmpE.z];
};

/** Rotations of one bone interpolated as quaternions (shortest path, constant speed); f in 0..1. */
export function slerpEuler(a: Euler3, b: Euler3, f: number): Euler3 {
  return toEuler(toQuat(a).slerp(toQuat(b), f));
}

/**
 * One Euro filter settings (Casiez et al. 2012) as an adaptive first order smoother: the cutoff frequency is minCutoff plus beta times the filtered speed of the
 * target, so a still hand is smoothed hard (landmark jitter disappears) and a fast one hardly at all (the stroke is not delayed). Speeds are angles in radians per second.
 */
export interface OneEuro {
  minCutoff: number;
  beta: number;
  dCutoff: number;
}

/**
 * Used inside a sign on the realistic avatar. Chosen on the 10 measurement clips at 60 Hz (smoothingEval.test.ts): jitter 51 percent below the raw retargeted motion, median delay 0.6 of a 60 Hz frame
 * (10 ms), 97.6 percent of the largest stroke kept. The fixed 0.025 s filter it replaces is on the same trade-off curve (61 percent less jitter, 1 frame of delay, 97.2 percent of the stroke): no setting beats it on both counts.
 */
export const ONE_EURO_SIGN: OneEuro = { minCutoff: 6, beta: 0.3, dCutoff: 0.5 };

const alphaFor = (dt: number, cutoffHz: number): number => (dt <= 0 ? 1 : 1 - Math.exp(-dt * 2 * Math.PI * cutoffHz));

/**
 * Frame-rate independent smoothing of the rendered pose toward the target pose. Bones are slerped as quaternions; finger joints
 * (names with a dot) only curl about x, so they are smoothed as plain numbers.
 */
export class PoseSmoother {
  private q = new Map<string, Quaternion>();
  private f = new Map<string, Euler3>();
  private prevTargetQ = new Map<string, Quaternion>();
  private prevTargetF = new Map<string, Euler3>();
  private speed = new Map<string, number>(); // filtered speed of the target per bone (One Euro)
  private spread: Spread = {};

  /** tau: time constant in seconds (the pose covers 63 percent of the remaining distance in tau). */
  constructor(private tau = 0.07) {}

  reset(): void {
    this.q.clear();
    this.f.clear();
    this.prevTargetQ.clear();
    this.prevTargetF.clear();
    this.speed.clear();
    this.spread = {};
  }

  /** The smoothing factor of one bone for this step: fixed (time constant tau) or adaptive (One Euro, from the speed of its target). */
  private alpha(bone: string, speedNow: number, dt: number, tau: number, oneEuro?: OneEuro): number {
    if (!oneEuro) return dt <= 0 ? 1 : 1 - Math.exp(-dt / tau);
    const d = this.speed.get(bone);
    const filtered = d === undefined ? speedNow : d + (speedNow - d) * alphaFor(dt, oneEuro.dCutoff);
    this.speed.set(bone, filtered);
    return alphaFor(dt, oneEuro.minCutoff + oneEuro.beta * filtered);
  }

  /** Pass oneEuro to smooth adaptively (inside a sign); otherwise tau is the time constant: longer between signs, shorter keeps a handshape crisp. */
  step(target: Pose, spread: Spread, dt: number, tau: number = this.tau, oneEuro?: OneEuro): { pose: Pose; spread: Spread } {
    const a = dt <= 0 ? 1 : 1 - Math.exp(-dt / tau);
    const pose: Pose = {};
    for (const [bone, e] of Object.entries(target)) {
      if (bone.includes(".")) {
        const prevT = this.prevTargetF.get(bone);
        const speedNow = prevT && dt > 0 ? Math.hypot(e[0] - prevT[0], e[1] - prevT[1], e[2] - prevT[2]) / dt : 0;
        this.prevTargetF.set(bone, e);
        const k = this.alpha(bone, speedNow, dt, tau, oneEuro);
        const prev = this.f.get(bone) ?? e;
        const next: Euler3 = [prev[0] + (e[0] - prev[0]) * k, prev[1] + (e[1] - prev[1]) * k, prev[2] + (e[2] - prev[2]) * k];
        this.f.set(bone, next);
        pose[bone] = next;
      } else {
        const tq = toQuat(e);
        const prevT = this.prevTargetQ.get(bone);
        const speedNow = prevT && dt > 0 ? (2 * Math.acos(Math.min(1, Math.abs(prevT.dot(tq))))) / dt : 0;
        this.prevTargetQ.set(bone, tq.clone());
        const k = this.alpha(bone, speedNow, dt, tau, oneEuro);
        const cur = this.q.get(bone);
        const next = cur ? cur.slerp(tq, k) : tq;
        this.q.set(bone, next);
        pose[bone] = toEuler(next);
      }
    }
    for (const [k, v] of Object.entries(spread)) {
      const prev = this.spread[k] ?? v;
      this.spread[k] = prev + (v - prev) * a;
    }
    return { pose, spread: { ...this.spread } };
  }
}
