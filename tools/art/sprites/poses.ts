/** How the hero moves: every frame of every pose as the places of head, hands and feet. What is worn is painted on afterwards. */
export type Side = 'down' | 'up' | 'side';
export type Spot = readonly [x: number, y: number];
/** One moment of a movement, in units, with the feet standing at (0, 0) and the hero looking to the right. */
export interface Moment {
  /** How far the head and the chest are ahead of the hips, and how far everything has sunk. */
  readonly lean?: number;
  readonly sink?: number;
  /** Turns the head down or up a little. */
  readonly nod?: number;
  readonly feet: readonly [near: Spot, far: Spot];
  readonly near?: Spot;
  readonly far?: Spot;
  /** How far loose cloth trails behind. */
  readonly flow?: number;
}
// ---- Walking

const swing = (n: number, of: number): number => Math.sin((n / of) * Math.PI * 2);
const lift = (n: number, of: number): number => Math.max(0, Math.cos((n / of) * Math.PI * 2));
const STEPS = 8;
const walkSide = Array.from({ length: STEPS }, (_, n): Moment => {
  const a = swing(n, STEPS);
  return {
    lean: 0.8,
    flow: 2.4 + swing(n * 2 + 1, STEPS) * 0.9,
    sink: Math.abs(a) > 0.8 ? 0.5 : -0.3,
    feet: [
      [a * 4, -lift(n, STEPS) * 1.8],
      [-a * 4, -lift(n + STEPS / 2, STEPS) * 1.8],
    ],
    near: [-a * 4 + 0.5, -4.6 - Math.abs(a) * 0.8],
    far: [a * 4 + 1.5, -4.6 - Math.abs(a) * 0.8],
  };
});
const walkFront = Array.from({ length: STEPS }, (_, n): Moment => {
  const a = swing(n, STEPS);
  return {
    flow: a * 0.9,
    sink: Math.abs(a) > 0.8 ? 0.4 : -0.2,
    feet: [
      [2.2, Math.min(0, -Math.max(0, a) * 2.4)],
      [-2.2, Math.min(0, -Math.max(0, -a) * 2.4)],
    ],
    near: [5.8, -4.4 - Math.max(0, -a) * 2],
    far: [-5.8, -4.4 - Math.max(0, a) * 2],
  };
});
/** Standing, for once: the first frame of every walk, and a slow breath. */
const STAND = {
  side: {
    feet: [
      [1.6, 0],
      [-1.6, 0],
    ],
    near: [0.4, -4.4],
    far: [2.2, -4.6],
  },
  down: {
    feet: [
      [2.2, 0],
      [-2.2, 0],
    ],
    near: [5.6, -4.2],
    far: [-5.6, -4.2],
  },
  up: {
    feet: [
      [2.2, 0],
      [-2.2, 0],
    ],
    near: [5.6, -4.2],
    far: [-5.6, -4.2],
  },
} as const satisfies Record<Side, Moment>;

// ---- Work and fighting. Each frame also says where the hand is and how the tool lies in it.

export interface Held extends Moment {
  /** Degrees: 0 points ahead, -90 straight up. */
  readonly tool: number;
  /** The tool is seen behind the body. */
  readonly behind?: boolean;
}
const WIDE_STANCE = [
  [3.6, 0],
  [-3, 0],
] as const;
const LUNGE = [
  [5, 0],
  [-3.6, 0],
] as const;
export const ACTS: Record<string, readonly Held[]> = {
  // Weight goes back with the axe, then all of it goes into the tree. It sticks, and has to be wrenched out.
  chop: [
    { lean: 0, feet: WIDE_STANCE, near: [5, -7], far: [6.6, -8.4], tool: -58 },
    { lean: -1.2, sink: -0.2, feet: WIDE_STANCE, near: [0.6, -11], far: [2, -12], tool: -112 },
    { lean: -2.2, sink: 0.2, nod: -0.4, feet: WIDE_STANCE, near: [-3.4, -12.4], far: [-1.8, -13], tool: -158, behind: true },
    { lean: -2.6, sink: 0.6, nod: -0.4, feet: WIDE_STANCE, near: [-4.4, -11.8], far: [-2.8, -12.8], tool: -176, behind: true },
    { lean: 1.8, sink: 0.2, feet: LUNGE, near: [5.6, -10], far: [7, -10.4], tool: -30 },
    { lean: 3, sink: 1.2, nod: 0.5, feet: LUNGE, near: [6.8, -6.6], far: [8.2, -6.4], tool: 8 },
    { lean: 2.6, sink: 1, nod: 0.4, feet: LUNGE, near: [6.4, -6.8], far: [7.8, -6.6], tool: 4 },
    { lean: 0.6, sink: 0.4, feet: LUNGE, near: [4.6, -6.4], far: [6, -7], tool: -20 },
  ],
  // Straight over the head and down, up on the toes at the top.
  mine: [
    { lean: 0.4, feet: WIDE_STANCE, near: [5, -7], far: [6, -8], tool: -50 },
    { lean: -0.8, sink: -0.6, nod: -0.6, feet: WIDE_STANCE, near: [2, -14], far: [3.4, -15], tool: -104 },
    {
      lean: -2,
      sink: -1,
      nod: -1,
      feet: [
        [3.2, -0.4],
        [-2.6, -0.4],
      ],
      near: [-1, -17],
      far: [0.6, -17.4],
      tool: -150,
      behind: true,
    },
    { lean: 1.6, sink: 0.4, feet: WIDE_STANCE, near: [6, -12.6], far: [7, -13], tool: -40 },
    { lean: 3.4, sink: 1.8, nod: 0.8, feet: LUNGE, near: [7.2, -6], far: [8.2, -6.4], tool: 34 },
    { lean: 2.6, sink: 1.2, nod: 0.4, feet: LUNGE, near: [6.6, -8], far: [7.6, -8.4], tool: 6 },
    { lean: 1.2, sink: 0.4, feet: WIDE_STANCE, near: [5.6, -7.4], far: [6.6, -8], tool: -28 },
  ],
  // One hand holds the work, the other the hammer: a big blow and two small ones.
  hammer: [
    { lean: 0.6, feet: WIDE_STANCE, near: [3.6, -11], far: [8, -6.2], tool: -78 },
    { lean: -0.4, sink: -0.4, feet: WIDE_STANCE, near: [-0.6, -14.6], far: [8, -6.2], tool: -128 },
    { lean: 1.8, sink: 0.4, nod: 0.3, feet: WIDE_STANCE, near: [7, -10], far: [8, -6.2], tool: -18 },
    { lean: 2.4, sink: 0.9, nod: 0.6, feet: WIDE_STANCE, near: [7.6, -7.4], far: [8, -6.2], tool: 12 },
    { lean: 1.8, sink: 0.5, nod: 0.4, feet: WIDE_STANCE, near: [6.6, -9.6], far: [8, -6.2], tool: -26 },
  ],
  // Casting, waiting, and the fish having other plans.
  fish: [
    { lean: 0, feet: WIDE_STANCE, near: [5, -6.6], far: [6.6, -7.4], tool: -34 },
    { lean: 0.2, sink: 0.3, feet: WIDE_STANCE, near: [5, -6.3], far: [6.6, -7.1], tool: -31 },
    { lean: -1.6, sink: -0.2, nod: -0.4, feet: WIDE_STANCE, near: [-1, -11], far: [0.6, -11.8], tool: -140, behind: true },
    { lean: 2, sink: 0.4, feet: LUNGE, near: [7, -8.6], far: [8.4, -9.2], tool: -8 },
    {
      lean: -1.4,
      sink: 0.8,
      feet: [
        [4.4, 0],
        [-3.6, 0],
      ],
      near: [3.6, -8.4],
      far: [5, -9.4],
      tool: -62,
    },
    {
      lean: -2.4,
      sink: 1.2,
      nod: -0.3,
      feet: [
        [4.8, 0],
        [-3.6, 0],
      ],
      near: [2.6, -9.4],
      far: [4, -10.4],
      tool: -76,
    },
    {
      lean: -3,
      sink: 0.4,
      nod: -0.8,
      feet: [
        [4.8, 0],
        [-3.6, 0],
      ],
      near: [0.6, -12.4],
      far: [2, -13.2],
      tool: -102,
    },
    {
      lean: 0.2,
      feet: [
        [3.6, -1],
        [-3, 0],
      ],
      near: [5, -6.6],
      far: [6.6, -7.4],
      tool: -34,
    },
  ],
  // A ladle as long as the hero, round and round.
  stir: Array.from({ length: 8 }, (_, n): Held => {
    const a = (n / 8) * Math.PI * 2;
    return {
      lean: 1.2 + Math.cos(a) * 0.9,
      sink: 0.3 + Math.sin(a) * 0.3,
      nod: 0.3,
      feet: WIDE_STANCE,
      near: [8.4 + Math.cos(a) * 1.4, -15.4 + Math.sin(a) * 0.9],
      far: [7.6 + Math.cos(a) * 1.4, -17.4 + Math.sin(a) * 0.9],
      tool: 64 + Math.cos(a) * -12,
    };
  }),
  // A pan, a flick of the wrist, and looking up to see whether it comes down again.
  pan: [
    { lean: 1, feet: WIDE_STANCE, near: [6.4, -7], far: [1, -5], tool: 0 },
    { lean: 1.2, sink: 0.3, nod: 0.3, feet: WIDE_STANCE, near: [6.6, -6.4], far: [1, -5], tool: 4 },
    { lean: 0.8, sink: 0.8, nod: 0.4, feet: WIDE_STANCE, near: [6, -5.4], far: [0.6, -5], tool: 12 },
    { lean: -0.6, sink: -0.5, nod: -0.8, feet: WIDE_STANCE, near: [5.6, -10], far: [0, -6], tool: -18 },
    { lean: -0.8, sink: -0.2, nod: -1.2, feet: WIDE_STANCE, near: [6, -8.6], far: [-0.4, -6.4], tool: -4 },
    { lean: 0.6, sink: 0.6, nod: 0.2, feet: WIDE_STANCE, near: [6.4, -6], far: [0.6, -5], tool: 6 },
  ],
  // Low, with a long sweep close to the ground.
  reap: [
    { lean: 1.8, sink: 1.4, nod: 0.5, feet: LUNGE, near: [0.6, -5], far: [6.6, -4.4], tool: 170 },
    { lean: 1.4, sink: 1.2, nod: 0.4, feet: LUNGE, near: [-1.4, -5.6], far: [6.6, -4.6], tool: 200 },
    { lean: 2.8, sink: 1.8, nod: 0.7, feet: LUNGE, near: [5, -3.4], far: [7.4, -5], tool: 74 },
    { lean: 3.4, sink: 1.8, nod: 0.7, feet: LUNGE, near: [8, -4], far: [6, -6], tool: 14 },
    { lean: 1.2, sink: 0.6, nod: -0.2, feet: LUNGE, near: [5.6, -8.6], far: [5, -9.6], tool: -50 },
  ],
  // Three ways to use a blade, so that no two blows look alike.
  slash: [
    { lean: -1.4, sink: 0.2, feet: WIDE_STANCE, near: [-2.4, -13], far: [3.4, -7], tool: -150, behind: true },
    { lean: -2, sink: 0.6, feet: WIDE_STANCE, near: [-3.6, -12], far: [3.6, -7], tool: -172, behind: true },
    { lean: 2, sink: 0.4, feet: LUNGE, near: [7, -10.6], far: [-2, -7], tool: -34 },
    { lean: 3.2, sink: 1.2, nod: 0.4, feet: LUNGE, near: [7, -5], far: [-3, -7.4], tool: 52 },
    { lean: 1.6, sink: 0.5, feet: WIDE_STANCE, near: [5, -5.6], far: [0, -6], tool: 10 },
  ],
  upcut: [
    { lean: 1, sink: 1, feet: WIDE_STANCE, near: [-1.6, -4.4], far: [4, -7], tool: 140 },
    { lean: 0.4, sink: 1.4, feet: WIDE_STANCE, near: [-3, -4.6], far: [4, -7], tool: 158 },
    { lean: 2, sink: 0.2, feet: LUNGE, near: [7.4, -6.4], far: [-2, -7], tool: 6 },
    { lean: 0.8, sink: -0.6, nod: -0.6, feet: LUNGE, near: [5.4, -14.6], far: [-3, -8], tool: -76 },
    { lean: 0.4, sink: 0, feet: WIDE_STANCE, near: [4.6, -9], far: [0, -6], tool: -44 },
  ],
  thrust: [
    { lean: -1.2, sink: 0.4, feet: WIDE_STANCE, near: [-2.6, -7.4], far: [3, -8], tool: -4 },
    { lean: -1.8, sink: 0.8, feet: WIDE_STANCE, near: [-3.8, -7.2], far: [3, -8], tool: -4 },
    {
      lean: 3.4,
      sink: 0.8,
      feet: [
        [6, 0],
        [-4, 0],
      ],
      near: [8.6, -8],
      far: [-2.6, -8],
      tool: 0,
    },
    {
      lean: 3.8,
      sink: 1,
      feet: [
        [6, 0],
        [-4, 0],
      ],
      near: [9, -7.8],
      far: [-3, -8],
      tool: 2,
    },
    { lean: 1, sink: 0.3, feet: WIDE_STANCE, near: [4, -7], far: [1, -7], tool: -8 },
  ],
  // The staff goes back and up, gathers itself, and is thrown forward without ever leaving the hand.
  cast: [
    { lean: 0.3, feet: WIDE_STANCE, near: [5.4, -7], far: [2.4, -5], tool: -82 },
    { lean: 0.3, sink: 0.3, feet: WIDE_STANCE, near: [5.4, -6.7], far: [2.4, -4.8], tool: -81 },
    { lean: -0.8, sink: -0.1, feet: WIDE_STANCE, near: [3, -10], far: [6.2, -9], tool: -98 },
    { lean: -1.7, sink: -0.5, nod: -0.6, feet: WIDE_STANCE, near: [1.2, -13.4], far: [7, -11.4], tool: -112 },
    { lean: 2.4, sink: 0.4, feet: LUNGE, near: [7.4, -9.8], far: [-2, -8], tool: -40 },
    { lean: 3, sink: 0.8, nod: 0.3, feet: LUNGE, near: [7.8, -8.4], far: [-3, -7.6], tool: -26 },
    { lean: 1, sink: 0.3, feet: WIDE_STANCE, near: [6, -7.4], far: [1, -6], tool: -62 },
  ],
  ready: [
    { lean: 0.6, sink: 0.3, feet: WIDE_STANCE, near: [4.6, -7], far: [5, -9], tool: -46 },
    { lean: 0.6, sink: 0.6, feet: WIDE_STANCE, near: [4.6, -6.6], far: [5, -8.6], tool: -44 },
  ],
};
/** Seen from behind, arms up: asking an old stone for something. */
const CALL: readonly Moment[] = [
  { feet: STAND.up.feet, near: [5.4, -11], far: [-5.4, -11] },
  { sink: -0.3, nod: -0.3, feet: STAND.up.feet, near: [5.8, -14], far: [-5.8, -14] },
  { sink: -0.6, nod: -0.6, feet: STAND.up.feet, near: [5, -17], far: [-5, -17] },
  { sink: -0.3, nod: -0.4, feet: STAND.up.feet, near: [5.8, -15], far: [-5.8, -13] },
];

/** The poses were drawn for a shorter body. This is how much was added at the waist, so that armour has room to be seen. */
export const TALLER = 2.4;
const raised = ([x, y]: Spot): Spot => [x, y - TALLER];
const grown = <M extends Moment>(m: M): M => ({
  ...m,
  ...(m.near ? { near: raised(m.near) } : {}),
  ...(m.far ? { far: raised(m.far) } : {}),
});

/** Loose cloth stays behind when the body goes ahead, and catches up when it stops. */
const flowing = (moments: readonly Held[]): Moment[] =>
  moments.map((m, i) => {
    const before = moments[(i + moments.length - 1) % moments.length]?.lean ?? 0;
    return { ...m, flow: Math.max(-1.6, Math.min(4, 0.5 + ((m.lean ?? 0) - before) * 1.1)) };
  });
export interface Pose {
  readonly side: Side;
  readonly moments: readonly Moment[];
  /** With both hands busy the shield hangs on the back. */
  readonly shield: 'arm' | 'back';
}
const FENCING = new Set(['slash', 'upcut', 'thrust', 'ready']);
const DRAWN: Record<string, Pose> = {
  'hero-down': { side: 'down', moments: [STAND.down, ...walkFront], shield: 'arm' },
  'hero-up': { side: 'up', moments: [STAND.up, ...walkFront], shield: 'back' },
  'hero-side': { side: 'side', moments: [STAND.side, ...walkSide], shield: 'back' },
  'hero-lift': {
    side: 'down',
    moments: [{ sink: -0.4, nod: -0.4, feet: STAND.down.feet, near: [4.4, -21], far: [-4.4, -21] }],
    shield: 'back',
  },
  'hero-call': { side: 'up', moments: CALL, shield: 'back' },
  ...Object.fromEntries(
    Object.entries(ACTS).map(([name, moments]): [string, Pose] => [
      `hero-${name}`,
      { side: 'side', moments: flowing(moments), shield: FENCING.has(name) ? 'arm' : 'back' },
    ]),
  ),
};

export const POSES: Readonly<Record<string, Pose>> = Object.fromEntries(
  Object.entries(DRAWN).map(([name, pose]) => [name, { ...pose, moments: pose.moments.map(grown) }]),
);

/** For the game: where the near hand is in each frame, and how the tool lies in it. Measured from the feet. */
export const HANDS = Object.fromEntries(
  Object.entries(ACTS).map(([name, moments]) => [name, moments.map((m) => [...(grown(m).near ?? [0, 0]), m.tool, m.behind ? 1 : 0])]),
);
