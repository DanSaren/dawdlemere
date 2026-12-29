/** How things move: springs, easing, and the way each creature carries itself. */

/** Pulls back to where it belongs, a little too far, and settles. */
export class Spring {
  x = 0;
  private v = 0;
  private readonly stiff: number;
  private readonly damp: number;
  constructor(stiff = 260, damp = 15) {
    this.stiff = stiff;
    this.damp = damp;
  }
  push(speed: number): void {
    this.v += speed;
  }
  update(dt: number): void {
    // Small steps, so that a slow frame cannot throw it off.
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < steps; i++) {
      this.v += (-this.stiff * this.x - this.damp * this.v) * (dt / steps);
      this.x += this.v * (dt / steps);
    }
  }
}

export const clamp = (v: number, low = 0, high = 1): number => Math.max(low, Math.min(high, v));
export const easeOut = (t: number): number => 1 - (1 - clamp(t)) ** 3;
export const easeInOut = (t: number): number => {
  const v = clamp(t);
  return v * v * (3 - 2 * v);
};
/** Shoots past and comes back. */
export const overshoot = (t: number): number => 1 + 2.7 * (clamp(t) - 1) ** 3 + 1.7 * (clamp(t) - 1) ** 2;

/** One moment of a body: moved, squeezed, and bent from the foot up. */
export interface Body {
  dx: number;
  dy: number;
  wide: number;
  tall: number;
  sway?: ((h: number) => number) | undefined;
}
export interface Mood {
  /** Seconds this one has been about. */
  readonly t: number;
  /** Going somewhere, and how fast, from 0 to 1. */
  readonly going: number;
  /** In a fight, and so a little quicker in everything. */
  readonly awake: boolean;
}
type Gait = (m: Mood) => Body;
const { sin, cos, abs } = Math;
const still = (): Body => ({ dx: 0, dy: 0, wide: 1, tall: 1 });
/** Squeezing one way bulges the other. */
const squeeze = (by: number): Pick<Body, 'wide' | 'tall'> => ({ wide: 1 - by * 0.8, tall: 1 + by });

/** Hopping along: down, up, stretch, land. */
const hop = (t: number, high: number, soft: number): Body => {
  const p = t % 1;
  const air = clamp((p - 0.22) / 0.56);
  const up = sin(air * Math.PI);
  const by =
    p < 0.22
      ? -soft * sin((p / 0.22) * (Math.PI / 2))
      : p < 0.78
        ? soft * 0.8 * cos(air * Math.PI)
        : -soft * sin(((1 - p) / 0.22) * Math.PI);
  return { dx: 0, dy: -up * high, ...squeeze(by) };
};

export const GAITS: Readonly<Record<string, Gait>> = {
  // Jelly: everything it does arrives at the top a moment later.
  puddling: ({ t, going, awake }) => {
    const pace = awake ? 3.6 : 2.2;
    if (going > 0.15) return hop(t * 1.7, 5, 0.17);
    return { dx: 0, dy: 0, ...squeeze(sin(t * pace) * 0.055), sway: (h) => sin(t * pace - 1.3) * 1.3 * h * h };
  },
  thornhog: ({ t, going, awake }) => {
    const w = sin(t * (going > 0.15 ? 13 : awake ? 7 : 3));
    return {
      dx: 0,
      dy: going > 0.15 ? -abs(w) * 1 : 0,
      ...squeeze(sin(t * (awake ? 5 : 2.2)) * 0.022),
      sway: (h) => w * (going > 0.15 ? 1.1 : 0.4) * h,
    };
  },
  // Struts, and the greenery nods after it.
  gadabout: ({ t, going, awake }) => {
    const w = t * (going > 0.15 ? 9 : awake ? 5.5 : 2.6);
    return {
      dx: 0,
      dy: -abs(sin(w)) * (going > 0.15 ? 1.8 : 0.6),
      ...squeeze(sin(w * 2) * 0.02),
      sway: (h) => sin(w) * 1.3 * h + sin(w - 1.2) * 1.4 * Math.max(0, h - 0.62) * 2,
    };
  },
  capling: ({ t, going, awake }) =>
    going > 0.15
      ? hop(t * 2.1, 4, 0.13)
      : { dx: 0, dy: 0, ...squeeze(sin(t * (awake ? 5 : 2.4)) * 0.04), sway: (h) => sin(t * 1.7) * 0.8 * h },
  // Never quite where it was, and wings that really beat.
  mothlamp: ({ t }) => ({
    dx: sin(t * 1.3) * 1.6,
    dy: -4 + sin(t * 2.7) * 2,
    wide: 0.86 + abs(sin(t * 10)) * 0.16,
    tall: 1 + sin(t * 20) * 0.02,
  }),
  barkling: ({ t, going, awake }) => {
    const w = sin(t * (going > 0.15 ? 4 : awake ? 2.4 : 1));
    return {
      dx: 0,
      dy: 0,
      ...squeeze(0),
      sway: (h) => w * (going > 0.15 ? 2.2 : 1.1) * h + sin(t * 2.3 + 1) * 1.1 * Math.max(0, h - 0.75) * 4,
    };
  },
  // Nothing at all, and then, briefly, a great deal.
  cobble: ({ t, going, awake }) => {
    if (going > 0.15) return hop(t * 1.5, 2.6, 0.06);
    const p = (t * (awake ? 0.8 : 0.3)) % 1;
    const shrug = p > 0.86 ? sin(((p - 0.86) / 0.14) * Math.PI) : 0;
    return { dx: 0, dy: -shrug, ...squeeze(shrug * 0.05), sway: (h) => (p > 0.86 ? sin(t * 40) * 0.5 * h : 0) };
  },
  sootling: ({ t, going }) => ({
    dx: 0,
    dy: -abs(sin(t * 3)) * (going > 0.15 ? 3 : 1),
    ...squeeze(sin(t * 11) * 0.035 + sin(t * 3.1) * 0.03),
    sway: (h) => sin(t * 8 - h * 5) * 1.7 * h ** 1.6,
  }),
  kettlebat: ({ t }) => ({
    dx: sin(t * 1.9) * 1.8,
    dy: -6 + sin(t * 3.4) * 2.4 - sin(t * 13) * 0.7,
    wide: 0.88 + abs(sin(t * 13)) * 0.15,
    tall: 1 - abs(sin(t * 13)) * 0.05,
  }),
  squelch: ({ t, going, awake }) => {
    const w = t * (awake ? 4 : 2);
    return {
      dx: 0,
      dy: going > 0.15 ? -abs(sin(t * 5)) * 1.6 : 0,
      ...squeeze(sin(w) * 0.05),
      sway: (h) => sin(w * 0.7) * h * 1.2 + sin(w * 1.6 + h * 9) * 0.7 * Math.max(0, 0.3 - h) * 3,
    };
  },
  // Out of its element, and furious about it.
  snapjaw: ({ t, going, awake }) => {
    if (going > 0.15 || awake)
      return { ...hop(t * (going > 0.15 ? 2 : 1.3), going > 0.15 ? 6 : 2.4, 0.1), sway: (h) => sin(t * 9) * 1.2 * (h - 0.5) };
    return { dx: 0, dy: 0, ...squeeze(sin(t * 2.4) * 0.03) };
  },
  drowner: ({ t, going, awake }) => {
    const w = t * (going > 0.15 ? 6 : awake ? 2.6 : 1.5);
    return {
      dx: 0,
      dy: going > 0.15 ? -abs(sin(w)) * 1.2 : 0,
      ...squeeze(sin(w) * 0.018),
      sway: (h) => sin(w) * (going > 0.15 ? 1.7 : 0.7) * h,
    };
  },
  flurry: ({ t }) => ({
    dx: sin(t * 1.1) * 2.6,
    dy: -4 + cos(t * 2.2) * 1.8,
    wide: 0.93 + cos(t * 1.6) * 0.07,
    tall: 1,
    sway: (h) => sin(t * 1.6) * 2 * (h - 0.5),
  }),
  rimeguard: ({ t, going, awake }) => {
    const w = t * (going > 0.15 ? 5 : awake ? 2.4 : 1.3);
    return { dx: 0, dy: going > 0.15 ? -abs(sin(w)) * 1.4 : 0, ...squeeze(sin(w) * 0.022), sway: (h) => sin(w * 0.5) * 0.9 * h };
  },
  // Hangs from its own shoulders; the hem follows.
  tollwraith: ({ t }) => ({
    dx: 0,
    dy: -3 + sin(t * 1.7) * 1.8,
    ...squeeze(sin(t * 1.7 + 1) * 0.03),
    sway: (h) => sin(t * 2.6 + h * 5) * 2.1 * (1 - h) ** 1.4,
  }),
  // ---- Guardians
  rutabaga: ({ t, awake }) => ({
    dx: 0,
    dy: 0,
    ...squeeze(sin(t * (awake ? 3.4 : 1.8)) * 0.03),
    sway: (h) => sin(t * 1.7) * 1.4 * h + sin(t * 3.4 - 1) * 1.6 * Math.max(0, h - 0.7) * 3,
  }),
  longlegs: ({ t }) => ({
    dx: sin(t * 0.9) * 1.4,
    dy: 0,
    wide: 1 + sin(t * 2.4) * 0.012,
    tall: 1 + sin(t * 2.4) * 0.03,
    sway: (h) => sin(t * 1.2) * 1.3 * h,
  }),
  boilerback: ({ t }) => ({
    dx: 0,
    dy: 0,
    ...squeeze(sin(t * 1.4) * 0.02),
    sway: (h) => sin(t * 26) * 0.3 * (sin(t * 0.8) > 0.6 ? 1 : 0) * h,
  }),
  lampjaw: ({ t }) => ({
    dx: sin(t * 0.8) * 2,
    dy: -3 + sin(t * 1.5) * 2.6,
    ...squeeze(sin(t * 1.5 + 0.8) * 0.02),
    sway: (h) => sin(t * 1.5 - h * 2) * 1.4 * h,
  }),
  hush: ({ t }) => ({
    dx: 0,
    dy: -4 + sin(t * 1.1) * 2.4,
    ...squeeze(sin(t * 1.1 + 1) * 0.02),
    sway: (h) => sin(t * 1.9 + h * 4) * 3 * (1 - h) ** 1.5,
  }),
};
export const gait = (id: string, mood: Mood): Body => (GAITS[id] ?? still)(mood);

// ---- Work, as a list of frames and how long each is held

export type Cue = 'hit' | 'tap' | 'cast' | 'toss' | 'catch' | 'pull' | 'glow' | 'step';
export type Score = readonly (readonly [frame: number, seconds: number, cue?: Cue])[];
export const SCORES: Readonly<Record<string, Score>> = {
  chop: [
    [0, 0.1],
    [1, 0.08],
    [2, 0.09],
    [3, 0.2],
    [4, 0.04],
    [5, 0.12, 'hit'],
    [6, 0.05],
    [5, 0.05],
    [6, 0.12],
    [7, 0.13],
  ],
  mine: [
    [0, 0.1],
    [1, 0.09],
    [2, 0.22],
    [3, 0.04],
    [4, 0.1, 'hit'],
    [5, 0.1],
    [6, 0.16],
  ],
  // One for the iron, two for the rhythm.
  hammer: [
    [0, 0.12],
    [1, 0.22],
    [2, 0.04],
    [3, 0.1, 'hit'],
    [4, 0.13],
    [3, 0.07, 'tap'],
    [4, 0.11],
    [3, 0.07, 'tap'],
    [4, 0.1],
    [0, 0.16],
  ],
  stir: [
    [0, 0.1],
    [1, 0.1],
    [2, 0.09],
    [3, 0.09],
    [4, 0.1],
    [5, 0.11],
    [6, 0.12],
    [7, 0.11],
  ],
  pan: [
    [0, 0.3],
    [1, 0.28],
    [0, 0.2],
    [2, 0.18],
    [3, 0.12, 'toss'],
    [4, 0.4],
    [5, 0.16, 'catch'],
    [1, 0.2],
  ],
  reap: [
    [0, 0.12],
    [1, 0.2],
    [2, 0.05],
    [3, 0.16, 'hit'],
    [4, 0.18, 'toss'],
  ],
  call: [
    [0, 0.3],
    [1, 0.22],
    [2, 0.34, 'glow'],
    [3, 0.24],
    [1, 0.2],
  ],
  wait: [
    [0, 0.7],
    [1, 0.7],
    [0, 0.7],
    [1, 0.7],
    [0, 0.4],
    [7, 0.14, 'step'],
    [0, 0.16],
    [7, 0.14, 'step'],
    [0, 0.5],
  ],
  cast: [
    [2, 0.26],
    [3, 0.12, 'cast'],
    [0, 0.3],
  ],
  fight: [
    [4, 0.16, 'pull'],
    [5, 0.2],
    [4, 0.13, 'pull'],
    [5, 0.24],
  ],
  land: [
    [6, 0.34],
    [0, 0.12],
  ],
};

/** Plays a score and says when something happens. */
export class Player {
  private at = 0;
  private left = 0;
  name = '';
  frame = 0;
  /** Seconds in the frame that is showing. */
  since = 0;

  play(name: string, restart = false): void {
    if (this.name === name && !restart) return;
    this.name = name;
    this.at = -1;
    this.left = 0;
  }
  /** Runs on by `dt`; true once at the end of every round. */
  update(dt: number, cue: (c: Cue) => void): boolean {
    const score = SCORES[this.name];
    if (!score) return false;
    this.left -= dt;
    this.since += dt;
    let round = false;
    while (this.left <= 0) {
      this.at++;
      if (this.at >= score.length) {
        this.at = 0;
        round = true;
      }
      const [frame, seconds, sound] = score[this.at] as Score[number];
      this.frame = frame;
      this.left += seconds;
      this.since = 0;
      if (sound) cue(sound);
    }
    return round;
  }
}
