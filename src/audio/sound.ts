import { TALENT_IDS, TALENTS } from '../game/content/talents.ts';
import type { GameEvent } from '../game/events.ts';
import type { Settings } from '../platform/settings.ts';

type Wave = OscillatorType;
/** [start, pitch in semitones from A4, length, loudness] */
type Note = readonly [at: number, pitch: number, length: number, loud: number];

const hertz = (semitones: number): number => 440 * 2 ** (semitones / 12);

/** Small sounds made on the spot. Nothing is loaded, and nothing runs while it is quiet. */
export class Sound {
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private readonly settings: Settings;
  private last = new Map<string, number>();
  private sleeper = 0;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  /** Browsers allow sound only after the first click or key. */
  unlock(): void {
    if (this.context || (!this.settings.effects && !this.settings.music)) return;
    try {
      this.context = new AudioContext({ latencyHint: 'interactive' });
      const { sampleRate } = this.context;
      this.noise = this.context.createBuffer(1, sampleRate / 4, sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      this.context = null;
    }
  }

  get running(): AudioContext | null {
    return this.context;
  }

  private awake(): AudioContext | null {
    const { context } = this;
    if (!context) return null;
    if (context.state === 'suspended') void context.resume();
    // An open audio device costs power, so it is closed again after a quiet while.
    clearTimeout(this.sleeper);
    if (!this.settings.music) this.sleeper = window.setTimeout(() => void context.suspend(), 8000);
    return context;
  }

  tune(notes: readonly Note[], wave: Wave = 'triangle', volume = 1): void {
    const context = this.awake();
    if (!context || !this.settings.effects) return;
    for (const [at, pitch, length, loud] of notes) {
      const start = context.currentTime + 0.01 + at;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = wave;
      osc.frequency.value = hertz(pitch);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(loud * volume * this.settings.effects * 0.2, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(start + length + 0.02);
    }
  }

  private thud(tone: number, length: number, loud: number): void {
    const context = this.awake();
    if (!context || !this.noise || !this.settings.effects) return;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = tone;
    filter.Q.value = 0.8;
    const now = context.currentTime;
    gain.gain.setValueAtTime(loud * this.settings.effects * 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(now);
    source.stop(now + length);
  }

  /** Keeps a frequent sound from becoming a machine gun. */
  private rarely(key: string, gap: number): boolean {
    const now = performance.now();
    if (now - (this.last.get(key) ?? -1e9) < gap) return false;
    this.last.set(key, now);
    return true;
  }

  /** Every spell has a sound of its own: airy seeds, water, wood, steam, fire, ice, and at last a bell. */
  private incant(spell: number): void {
    if (spell === 9) {
      this.tune(
        [
          [0.1, 3, 1.4, 0.5],
          [0.1, 10, 1.1, 0.25],
          [0.12, 27, 0.8, 0.12],
        ],
        'sine',
      );
      return;
    }
    const base = [22, 12, 17, 0, 7, 5, 2, 10, 24][spell] ?? 19;
    this.tune(
      [
        [0, base - 5, 0.07, 0.3],
        [0.05, base, 0.07, 0.35],
        [0.1, base + 7, 0.2, 0.35],
      ],
      spell === 8 || spell === 1 ? 'sine' : 'triangle',
    );
    const breath = [3200, 1400, 2600, 220, 2000, 420, 700, 1100, 3600][spell];
    if (breath) this.thud(breath, spell === 4 || spell === 6 ? 0.45 : 0.2, spell === 3 || spell === 5 ? 1 : 0.6);
  }

  click(): void {
    this.tune([[0, 7, 0.05, 0.35]], 'square');
  }

  /** A note of the reed pipe, from 1 to 5. */
  note(n: number): void {
    const pitch = [0, 3, 5, 8, 10, 15][n] as number;
    this.tune([[0, pitch, 0.55, 0.9]], 'sine');
    this.tune([[0, pitch + 12, 0.3, 0.15]], 'triangle');
  }

  hear(e: GameEvent, focused: boolean): void {
    if (!this.settings.effects) return;
    const grand =
      ['treasure', 'region', 'key', 'pet', 'heartpiece', 'curio', 'down', 'ranout', 'map', 'deed', 'dug', 'bag'].includes(e.type) ||
      (e.type === 'level' && (e.level % 5 === 0 || TALENT_IDS.some((t) => TALENTS[t].skill === e.skill && TALENTS[t].level === e.level))) ||
      (e.type === 'met' && e.elite) ||
      (e.type === 'item' && e.item.rarity >= 3 && !e.melted) ||
      (e.type === 'wisp' && e.shown);
    if (!focused && !(grand && this.settings.background)) return;
    switch (e.type) {
      case 'hit':
        if (e.by === 'click') this.thud(1800, 0.05, 0.5);
        else if (e.by === 'bomb') this.thud(140, 0.35, 1.6);
        else if (e.by !== 'burn' && this.rarely('hit', 250)) this.thud(e.lucky ? 1500 : 900, 0.07, e.lucky ? 0.6 : 0.3);
        break;
      case 'cast':
        if (this.rarely('cast', 300)) this.incant(e.spell);
        break;
      case 'hurt':
        if (this.rarely('hurt', 400)) this.thud(e.heavy ? 180 : 300, e.heavy ? 0.3 : 0.1, e.heavy ? 1.4 : 0.4);
        break;
      case 'blocked':
        this.tune(
          [
            [0, 19, 0.12, 0.5],
            [0.02, 26, 0.2, 0.3],
          ],
          'square',
          0.6,
        );
        break;
      case 'windup':
        this.tune(
          [
            [0, -14, 0.25, 0.9],
            [0.22, -8, 0.5, 0.9],
          ],
          'sawtooth',
          0.5,
        );
        break;
      case 'weak':
        this.tune(
          [
            [0, 3, 0.1, 0.8],
            [0.08, 10, 0.1, 0.8],
            [0.16, 15, 0.3, 0.9],
          ],
          'square',
          0.6,
        );
        break;
      case 'made':
        if (this.rarely('made', 1500))
          this.tune([
            [0, -5, 0.07, 0.35],
            [0.06, 2, 0.09, 0.3],
          ]);
        break;
      case 'cut':
        this.thud(2600, 0.09, 0.7);
        if (e.gold)
          this.tune(
            [
              [0.05, 22, 0.06, 0.4],
              [0.11, 27, 0.14, 0.4],
            ],
            'square',
            0.6,
          );
        break;
      case 'item':
        if (!e.melted)
          this.tune(
            (
              [
                [0, 7, 0.1, 0.4],
                [0.08, 14, 0.12, 0.4],
                [0.16, 19, 0.14, 0.5],
                [0.24, 26, 0.35, 0.6],
              ] as Note[]
            ).slice(0, Math.max(1, e.item.rarity + 1)),
          );
        break;
      case 'level':
        this.tune([
          [0, 3, 0.16, 0.8],
          [0.12, 7, 0.16, 0.8],
          [0.24, 10, 0.16, 0.8],
          [0.36, 15, 0.5, 0.9],
          [0.36, 10, 0.5, 0.5],
        ]);
        break;
      case 'curio':
        if (e.more)
          this.tune([
            [0, 12, 0.12, 0.5],
            [0.1, 16, 0.12, 0.5],
            [0.2, 23, 0.4, 0.5],
          ]);
        break;
      case 'met':
        if (e.elite)
          this.tune(
            [
              [0, -9, 0.3, 0.9],
              [0.28, -9, 0.12, 0.8],
              [0.4, -4, 0.6, 1],
              [0.4, 3, 0.6, 0.6],
            ],
            'sawtooth',
            0.5,
          );
        break;
      case 'harvest':
        if (e.byHand)
          this.tune([
            [0, 0, 0.07, 0.5],
            [0.06, 7, 0.07, 0.5],
            [0.12, e.giant ? 19 : 12, 0.2, 0.5],
          ]);
        break;
      case 'built':
      case 'tool':
        this.thud(700, 0.08, 0.9);
        this.tune([
          [0.12, 0, 0.1, 0.6],
          [0.22, 4, 0.1, 0.6],
          [0.32, 7, 0.4, 0.7],
        ]);
        break;
      case 'enchanted':
      case 'drunk':
        this.tune(
          [
            [0, 12, 0.3, 0.4],
            [0.08, 15, 0.3, 0.4],
            [0.16, 19, 0.3, 0.4],
            [0.24, 24, 0.6, 0.4],
          ],
          'sine',
        );
        break;
      case 'boon':
        this.tune([
          [0, 10, 0.1, 0.4],
          [0.09, 15, 0.1, 0.4],
          [0.18, 19, 0.3, 0.5],
        ]);
        break;
      case 'trinket':
        if (e.first)
          this.tune([
            [0, 15, 0.08, 0.4],
            [0.08, 20, 0.2, 0.4],
          ]);
        break;
      case 'song':
        if (!e.learnt)
          this.tune(
            Array.from({ length: 6 }, (_, i) => [0.3 + i * 0.09, [0, 3, 7, 12, 15, 19][i] as number, 0.6, 0.35] as Note),
            'sine',
          );
        break;
      case 'dug':
      case 'deed':
      case 'map':
      case 'spot':
        // A falling and rising run: something has given way.
        [14, 13, 10, 4, 3, 11, 15, 19].forEach((p, i) => this.tune([[i * 0.13, p, 0.2, 0.5]], 'triangle'));
        break;
      case 'treasure':
      case 'heartpiece':
      case 'bag':
      case 'region':
        this.tune(
          [
            [0, -2, 0.14, 0.7],
            [0.13, 0, 0.14, 0.7],
            [0.26, 3, 0.14, 0.7],
            [0.39, 5, 0.14, 0.8],
            [0.52, 10, 0.9, 1],
            [0.52, 5, 0.9, 0.6],
            [0.52, 2, 0.9, 0.5],
          ],
          'square',
          0.6,
        );
        break;
      case 'key':
      case 'opened':
      case 'pet':
      case 'quest':
      case 'bounty':
        this.tune([
          [0, 5, 0.12, 0.6],
          [0.1, 9, 0.12, 0.6],
          [0.2, 12, 0.4, 0.7],
        ]);
        break;
      case 'wisp':
        if (e.shown)
          this.tune(
            [
              [0, 24, 0.3, 0.3],
              [0.15, 31, 0.5, 0.25],
            ],
            'sine',
          );
        break;
      case 'caught':
        this.tune(
          [
            [0, 12, 0.1, 0.5],
            [0.07, 19, 0.1, 0.5],
            [0.14, 24, 0.1, 0.5],
            [0.21, 31, 0.4, 0.5],
          ],
          'sine',
        );
        break;
      case 'festival':
        [0, 4, 7, 12, 16, 19, 24].forEach((p, i) => this.tune([[i * 0.14, p, 0.9, 0.5]], 'sine'));
        break;
      case 'down':
        this.tune([
          [0, 3, 0.2, 0.6],
          [0.18, -1, 0.2, 0.6],
          [0.36, -5, 0.6, 0.6],
        ]);
        break;
      case 'ranout':
        this.tune([
          [0, 3, 0.12, 0.5],
          [0.12, -2, 0.25, 0.5],
        ]);
        break;
    }
  }
}
