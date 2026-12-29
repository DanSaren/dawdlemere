import { type Game, TICK } from './game/game.ts';

/** A longer gap than this means that the machine slept or the window was frozen. That time did not happen. */
const GAP = 90;

/**
 * Keeps the game in step with the real clock, for as long as it is running.
 * Browsers slow down the timers of a window in the background, sometimes to
 * one beat a minute; what is missing after such a gap is played at once. Time
 * during which the game was closed is not made up for: the world waits.
 */
export class Clock {
  private last = Date.now();
  private debt = 0;
  private timer = 0;
  private pulse: Worker | null = null;
  private readonly game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  start(): void {
    this.last = Date.now();
    this.timer = window.setInterval(this.beat, TICK * 1000);
    try {
      // Timers of a worker are not slowed down, so one of them keeps time while nobody is looking.
      const code = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)'], { type: 'text/javascript' }));
      this.pulse = new Worker(code);
      this.pulse.onmessage = this.beat;
      URL.revokeObjectURL(code);
    } catch {
      // Not allowed here: the gap above still covers ordinary slowing down.
    }
  }

  stop(): void {
    clearInterval(this.timer);
    this.pulse?.terminate();
  }

  private readonly beat = (): void => {
    const now = Date.now();
    // A clock that was set back counts as no time at all.
    const passed = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    if (passed > GAP) return;
    this.debt += passed;
    while (this.debt >= TICK) {
      this.game.tick();
      this.debt -= TICK;
    }
  };
}
