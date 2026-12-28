import type { Report } from './game/catchup.ts';
import { catchUp } from './game/catchup.ts';
import { type Game, TICK } from './game/game.ts';

/** From this long an absence on, the player gets a report. */
const AWAY = 300;
const LIVE = 20;

/**
 * Keeps the game in step with the real clock. A window in the background gets
 * its timers slowed down by the browser, and a laptop sleeps: whatever time is
 * missing is simply played afterwards, by the same rules.
 */
export class Clock {
  private last = Date.now();
  private debt = 0;
  private timer = 0;
  private readonly game: Game;
  private readonly report: (r: Report) => void;

  constructor(game: Game, report: (r: Report) => void) {
    this.game = game;
    this.report = report;
  }

  start(): void {
    const { saved } = this.game.state;
    if (saved > 0) this.make(Math.max(0, (Date.now() - saved) / 1000));
    this.last = Date.now();
    this.timer = window.setInterval(() => this.beat(), TICK * 1000);
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private beat(): void {
    const now = Date.now();
    // A clock that was set back counts as no time at all.
    const passed = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    if (passed > LIVE) return this.make(passed);
    this.debt += passed;
    while (this.debt >= TICK) {
      this.game.tick();
      this.debt -= TICK;
    }
  }

  private make(seconds: number): void {
    if (seconds < 1) return;
    const report = catchUp(this.game, seconds);
    if (seconds >= AWAY) this.report(report);
  }
}
