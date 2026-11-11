/**
 * Face of the avatar: a neutral face with natural blinking, nothing else. No emotional or grammatical expression (raised brows, frown, surprise,
 * sadness) is drawn, because none comes from signer-validated data or from the clips (they carry no face data). The non-manual markers of a
 * sentence (negation, questions) are shown only as the small rule-based head movements of nmm.ts, and the interface says so.
 */
export const FACE = {
  blinkGapS: [2.6, 6.0] as const, // seconds between blinks (random in this range, seeded)
  blinkCloseS: 0.07,
  blinkHoldS: 0.04,
  blinkOpenS: 0.12,
  doubleBlinkChance: 0.12,
} as const;

export interface NmmState {
  tags: readonly string[];
  t: number; // playing time since the sentence started
  total: number; // sentence duration
}

const smooth01 = (x: number): number => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** Blink weight (0 open, 1 closed) over time; deterministic for a given seed. Call step(dt) once per frame. */
export class Blinker {
  private rng: number;
  private untilNext: number;
  private phase = -1; // seconds since this blink started, -1 when not blinking
  private pending = false; // a second blink of a double blink follows

  constructor(seed = 12345) {
    this.rng = seed >>> 0 || 1;
    this.untilNext = this.gap();
  }

  private rand(): number {
    // xorshift32: small, deterministic, good enough for timing
    let x = this.rng;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    this.rng = x || 1;
    return this.rng / 4294967296;
  }

  private gap(): number {
    const [lo, hi] = FACE.blinkGapS;
    return lo + (hi - lo) * this.rand();
  }

  step(dt: number): number {
    if (this.phase < 0) {
      this.untilNext -= dt;
      if (this.untilNext > 0) return 0;
      this.phase = 0;
      this.pending = this.rand() < FACE.doubleBlinkChance;
    } else {
      this.phase += dt;
    }
    const { blinkCloseS: c, blinkHoldS: h, blinkOpenS: o } = FACE;
    const p = this.phase;
    if (p < c) return smooth01(p / c);
    if (p < c + h) return 1;
    if (p < c + h + o) return 1 - smooth01((p - c - h) / o);
    this.phase = -1;
    this.untilNext = this.pending ? 0.14 : this.gap();
    this.pending = false;
    return 0;
  }
}
