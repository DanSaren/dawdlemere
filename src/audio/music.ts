import type { Settings } from '../platform/settings.ts';
import type { Sound } from './sound.ts';

/** Melodies as semitones above the key, one bar per entry; `null` lets the last note ring. */
interface Tune {
  readonly beats: number;
  readonly tempo: number;
  readonly key: number;
  readonly bars: readonly { readonly melody: readonly (number | null)[]; readonly chord: readonly [number, number, number] }[];
  readonly major?: boolean;
}

const _ = null;
const [I, IV, V, VI] = [
  [0, 4, 7],
  [5, 9, 12],
  [7, 11, 14],
  [9, 12, 16],
] as const;
const [i, III, VII] = [
  [0, 3, 7],
  [3, 7, 10],
  [-2, 2, 5],
] as const;

const VILLAGE: Tune = {
  beats: 3,
  tempo: 112,
  key: -2,
  bars: [
    { melody: [4, 5, 7], chord: I },
    { melody: [12, _, 7], chord: I },
    { melody: [9, _, 5], chord: IV },
    { melody: [7, _, _], chord: I },
    { melody: [4, 5, 7], chord: I },
    { melody: [9, _, 7], chord: VI },
    { melody: [5, 4, 2], chord: V },
    { melody: [0, _, _], chord: I },
    { melody: [12, 11, 9], chord: VI },
    { melody: [7, _, 4], chord: I },
    { melody: [5, _, 9], chord: IV },
    { melody: [7, _, _], chord: I },
    { melody: [12, 11, 9], chord: VI },
    { melody: [7, _, 4], chord: I },
    { melody: [2, 5, 2], chord: V },
    { melody: [0, _, _], chord: I },
  ],
};
const ROAD: Tune = {
  beats: 4,
  tempo: 84,
  key: 0,
  bars: [
    { melody: [0, _, 3, 5], chord: i },
    { melody: [7, _, _, 5], chord: i },
    { melody: [3, _, 2, 3], chord: VII },
    { melody: [0, _, _, _], chord: i },
    { melody: [10, _, 7, 5], chord: III },
    { melody: [7, _, _, _], chord: i },
    { melody: [5, 3, 2, 3], chord: VII },
    { melody: [0, _, _, _], chord: i },
    { melody: [_, _, _, _], chord: i },
    { melody: [_, _, _, _], chord: VII },
  ],
};
const BELOW: Tune = {
  beats: 4,
  tempo: 56,
  key: -7,
  bars: [
    { melody: [0, _, _, 7], chord: i },
    { melody: [_, _, 3, _], chord: i },
    { melody: [2, _, _, _], chord: VII },
    { melody: [_, _, _, _], chord: VII },
    { melody: [7, _, _, 5], chord: III },
    { melody: [_, _, 3, _], chord: III },
    { melody: [0, _, _, _], chord: i },
    { melody: [_, _, _, _], chord: i },
  ],
};
const PLACES: Record<string, Tune> = {
  village: VILLAGE,
  workshop: { ...VILLAGE, key: -7, tempo: 96 },
  meadow: { ...ROAD, major: true, key: 2 },
  forest: { ...ROAD, key: -3 },
  hills: { ...ROAD, key: 0, tempo: 92 },
  marsh: { ...ROAD, key: -5, tempo: 70 },
  snow: { ...ROAD, key: 4, tempo: 66 },
};
const brighten: Record<number, number> = { 3: 4, 10: 9, [-2]: -3 };

/** Plays quietly under everything else, one bar at a time, and only when asked to. */
export class Music {
  private readonly sound: Sound;
  private readonly settings: Settings;
  private place = '';
  private bar = 0;
  private next = 0;

  constructor(sound: Sound, settings: Settings) {
    this.sound = sound;
    this.settings = settings;
    setInterval(() => this.ahead(), 400);
  }

  enter(place: string): void {
    if (place === this.place) return;
    if (PLACES[place] !== PLACES[this.place]) this.bar = 0;
    this.place = place;
  }

  private ahead(): void {
    const context = this.sound.running;
    if (!context || !this.settings.music || !this.place) return;
    if (context.state === 'suspended') void context.resume();
    if (this.next < context.currentTime) this.next = context.currentTime + 0.1;
    while (this.next < context.currentTime + 2.5) {
      const tune = PLACES[this.place] ?? BELOW;
      const beat = 60 / tune.tempo;
      this.play(context, tune, tune.bars[this.bar % tune.bars.length] as Tune['bars'][number], beat);
      this.next += beat * tune.beats;
      this.bar++;
    }
  }

  private play(context: AudioContext, tune: Tune, { melody, chord }: Tune['bars'][number], beat: number): void {
    const pitch = (p: number): number => tune.key + (tune.major ? (brighten[p] ?? p) : p);
    melody.forEach((p, n) => {
      if (p === null) return;
      let held = 1;
      while (melody[n + held] === null) held++;
      this.voice(context, this.next + n * beat, pitch(p), beat * held * 1.15, 0.5, 'triangle');
    });
    this.voice(context, this.next, pitch(chord[0]) - 24, beat * tune.beats, 0.55, 'sine');
    for (let n = 1; n < tune.beats; n++)
      this.voice(context, this.next + n * beat, pitch(chord[n % 3] as number) - 12, beat * 1.4, 0.2, 'triangle');
  }

  private voice(context: AudioContext, at: number, pitch: number, length: number, loud: number, wave: OscillatorType): void {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = wave;
    osc.frequency.value = 440 * 2 ** (pitch / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud * this.settings.music * 0.12, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(context.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}
