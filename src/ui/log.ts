import { el } from '../core/dom.ts';
import { icon } from './icon.ts';
import type { Line } from './words.ts';

const KEEP = 60;

/** The last things that happened, newest at the bottom. */
export class Log {
  readonly node = el('section', 'log');

  constructor() {
    this.node.setAttribute('role', 'log');
    this.node.setAttribute('aria-label', 'What happened');
    this.node.tabIndex = 0;
  }

  add({ text, icon: face, tone }: Line, count = 1): void {
    const { node } = this;
    const last = node.lastElementChild as HTMLElement | null;
    if (last?.dataset.text === text) {
      const times = Number(last.dataset.times ?? 1) + count;
      last.dataset.times = String(times);
      (last.querySelector('.times') ?? last.appendChild(el('span', 'times'))).textContent = ` x${times}`;
      return;
    }
    const below = node.scrollHeight - node.scrollTop - node.clientHeight < 30;
    const line = el('p', tone ?? '', face ? icon(face, 1) : null, el('span', '', text));
    line.dataset.text = text;
    if (count > 1) {
      line.dataset.times = String(count);
      line.append(el('span', 'times', ` x${count}`));
    }
    node.append(line);
    while (node.childElementCount > KEEP) node.firstElementChild?.remove();
    if (below) node.scrollTop = node.scrollHeight;
  }
}
