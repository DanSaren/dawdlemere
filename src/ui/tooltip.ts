import { el } from '../core/dom.ts';

const box = el('div', 'tooltip');
box.setAttribute('role', 'tooltip');
box.hidden = true;
let owner: Element | null = null;

function place(node: Element): void {
  const at = node.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = box;
  const left = Math.max(6, Math.min(innerWidth - w - 6, at.left + at.width / 2 - w / 2));
  const top = at.top - h - 8 > 6 ? at.top - h - 8 : Math.min(innerHeight - h - 6, at.bottom + 8);
  box.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

const hide = (): void => {
  owner = null;
  box.hidden = true;
};

/** Shows a card while the mouse or the keyboard rests on something. Built only when needed. */
export function tip<T extends HTMLElement>(node: T, build: () => (Node | string)[] | null): T {
  const show = (): void => {
    const lines = build();
    if (!lines) return;
    if (!box.isConnected) document.body.append(box);
    owner = node;
    box.replaceChildren(...lines);
    box.hidden = false;
    place(node);
  };
  node.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show());
  node.addEventListener('pointerleave', hide);
  node.addEventListener('pointerdown', hide);
  node.addEventListener('focus', () => node.matches(':focus-visible') && show());
  node.addEventListener('blur', hide);
  return node;
}

/** A tooltip must not outlive what it belongs to. */
export function sweepTooltip(): void {
  if (owner && !owner.isConnected) hide();
}
