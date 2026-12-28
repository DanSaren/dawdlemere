/**
 * Just enough to build pages that stay up to date. A `Live` keeps a list of
 * small jobs; `update` runs them, and each touches the page only when its
 * value has really changed. Nothing is compared, nothing is re-created.
 */
type Value = string | number;
type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (name) node.className = name;
  for (const child of children) if (child) node.append(child);
  return node;
}

export function button(name: string, press: (event: MouseEvent) => void, ...children: Child[]): HTMLButtonElement {
  const node = el('button', name, ...children);
  node.type = 'button';
  node.addEventListener('click', press);
  return node;
}

export class Live {
  private readonly jobs: (() => void)[] = [];

  update(): void {
    for (const job of this.jobs) job();
  }

  /** Runs `use` now, and again whenever `read` gives something new. */
  watch<T extends Value | boolean>(read: () => T, use: (value: T) => void): void {
    let last = read();
    use(last);
    this.jobs.push(() => {
      const value = read();
      if (value === last) return;
      last = value;
      use(value);
    });
  }

  text(read: () => Value, name = ''): HTMLSpanElement {
    const node = el('span', name);
    this.watch(read, (v) => (node.textContent = String(v)));
    return node;
  }

  toggle(node: Element, name: string, read: () => boolean): void {
    this.watch(read, (on) => node.classList.toggle(name, on));
  }

  show<T extends HTMLElement>(node: T, read: () => boolean): T {
    this.watch(read, (on) => (node.hidden = !on));
    return node;
  }

  enable(node: HTMLButtonElement, read: () => boolean): HTMLButtonElement {
    this.watch(read, (on) => (node.disabled = !on));
    return node;
  }

  /** A filled bar, from 0 to 1, in whole pixels of a hundred steps. */
  bar(name: string, read: () => number, label?: () => Value): HTMLDivElement {
    const fill = el('i');
    const node = el('div', `bar ${name}`, fill);
    this.watch(
      () => Math.round(Math.max(0, Math.min(1, read())) * 200) / 2,
      (v) => (fill.style.width = `${v}%`),
    );
    if (label) node.append(this.text(label));
    return node;
  }

  /** A part of the page that is built anew when its key changes. */
  part(key: () => Value, build: (live: Live) => Child | Child[], name = 'part'): HTMLDivElement {
    const node = el('div', name);
    let inner = new Live();
    this.watch(key, () => {
      inner = new Live();
      const made = build(inner);
      node.replaceChildren(...((Array.isArray(made) ? made : [made]).filter(Boolean) as (Node | string)[]));
    });
    this.jobs.push(() => inner.update());
    return node;
  }
}
