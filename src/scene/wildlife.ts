/** Small lives that have nothing to do with anyone: butterflies, birds, falling leaves, fish, steam. */
import { snap } from './atlas.ts';
import { ROOM_H, ROOM_W, type Room } from './rooms.ts';

interface Flier {
  x: number;
  y: number;
  t: number;
  toX: number;
  toY: number;
  rest: number;
  readonly colour: string;
  readonly kind: 'butterfly' | 'dragonfly' | 'firefly';
}
interface Bird {
  x: number;
  y: number;
  readonly speed: number;
  t: number;
}
interface Leaf {
  x: number;
  y: number;
  t: number;
  readonly end: number;
  readonly colour: string;
}
interface Puff {
  x: number;
  y: number;
  t: number;
  readonly life: number;
  readonly size: number;
  readonly drift: number;
}
const random = (low: number, high: number): number => low + Math.random() * (high - low);

const FLIERS: Readonly<Record<string, readonly [Flier['kind'], number, readonly string[]]>> = {
  meadow: ['butterfly', 2, ['#fdf2a6', '#f0a0a8', '#b3e5f0']],
  forest: ['firefly', 4, ['#e6f58a', '#fdf2a6']],
  hills: ['butterfly', 1, ['#f8d36f']],
  marsh: ['dragonfly', 2, ['#62aee0', '#a8e2c0']],
  oak: ['firefly', 3, ['#c2dc6e']],
};
const LEAVES: Readonly<Record<string, readonly [number, readonly string[]]>> = {
  meadow: [0.16, ['#7fb850', '#c2dc6e', '#f0a0a8']],
  forest: [0.35, ['#c0622f', '#e59a42', '#4f9268']],
  hills: [0.5, ['#e59a42', '#c0703a', '#f3cd4c']],
  marsh: [0.12, ['#9ba850']],
};
const BIRDS = new Set(['meadow', 'hills', 'marsh', 'snow']);

export class Wildlife {
  private fliers: Flier[] = [];
  private birds: Bird[] = [];
  private leaves: Leaf[] = [];
  private puffs: Puff[] = [];
  private room: Room | null = null;
  private nextBirds = 6;
  private nextFish = 5;
  private fish: { x: number; y: number; t: number; way: number } | null = null;
  private time = 0;
  /** Chimneys that smoke, given by whoever knows about houses. */
  smoke: readonly (readonly [number, number])[] = [];

  enter(room: Room): void {
    this.room = room;
    const [kind, count, colours] = FLIERS[room.look] ?? ['butterfly', 0, []];
    this.fliers = Array.from({ length: count }, (_, i) => {
      const [x, y] = [random(20, ROOM_W - 20), random(20, ROOM_H - 20)];
      return { x, y, t: random(0, 9), toX: x, toY: y, rest: random(0, 3), colour: colours[i % colours.length] as string, kind };
    });
    this.leaves = [];
    this.puffs = [];
    this.birds = [];
    this.fish = null;
    this.smoke = [];
    this.nextBirds = random(4, 14);
  }

  /** Leaves out of a tree that has been hit. */
  shake(x: number, y: number, count: number): void {
    const [, colours] = LEAVES[this.room?.look ?? ''] ?? [0, ['#fffdf0', '#cdeaf0']];
    for (let i = 0; i < count; i++)
      this.leaves.push({
        x: x + random(-12, 12),
        y: y + random(-8, 8),
        t: random(0, 6),
        end: y + random(22, 40),
        colour: colours[i % colours.length] as string,
      });
  }
  /** Dust under quick feet, or the breath of something hot. */
  puff(x: number, y: number, size = 1.5, drift = 0, life = 0.5): void {
    if (this.puffs.length < 40) this.puffs.push({ x, y, t: 0, life, size, drift });
  }

  update(dt: number): void {
    const { room } = this;
    if (!room) return;
    this.time += dt;
    for (const f of this.fliers) {
      f.t += dt;
      if (f.rest > 0) {
        f.rest -= dt;
        continue;
      }
      const [dx, dy] = [f.toX - f.x, f.toY - f.y];
      const far = Math.hypot(dx, dy);
      const pace = f.kind === 'dragonfly' ? 46 : f.kind === 'firefly' ? 7 : 15;
      if (far < 2) {
        f.toX = Math.max(8, Math.min(ROOM_W - 8, f.x + random(-50, 50)));
        f.toY = Math.max(16, Math.min(ROOM_H - 8, f.y + random(-34, 34)));
        // Flowers are for sitting on.
        f.rest = Math.random() < 0.45 ? random(0.6, 3.4) : 0;
      } else {
        f.x += (dx / far) * pace * dt + Math.sin(f.t * 5) * dt * 8;
        f.y += (dy / far) * pace * dt + Math.cos(f.t * 7) * dt * 10;
      }
    }
    if (BIRDS.has(room.look)) {
      this.nextBirds -= dt;
      if (this.nextBirds <= 0) {
        this.nextBirds = random(16, 40);
        const [y, n] = [random(14, 70), 2 + Math.floor(Math.random() * 4)];
        for (let i = 0; i < n; i++) this.birds.push({ x: -10 - i * 9, y: y + (i % 2 ? i * 4 : -i * 4), speed: 36, t: random(0, 3) });
      }
    }
    for (const b of this.birds) {
      b.x += b.speed * dt;
      b.y += Math.sin(b.t * 1.3) * dt * 4;
      b.t += dt;
    }
    this.birds = this.birds.filter((b) => b.x < ROOM_W + 20);

    const [often, colours] = LEAVES[room.look] ?? [0, []];
    if (Math.random() < often * dt)
      this.leaves.push({
        x: random(-10, ROOM_W - 30),
        y: random(-4, 60),
        t: random(0, 5),
        end: random(70, 150),
        colour: colours[Math.floor(Math.random() * colours.length)] as string,
      });
    for (const l of this.leaves) {
      l.t += dt;
      if (l.y < l.end) {
        l.y += dt * (11 + Math.sin(l.t * 3) * 7);
        l.x += Math.cos(l.t * 3) * dt * 15 + dt * 3;
      } else l.t += dt * 2;
    }
    this.leaves = this.leaves.filter((l) => l.y < l.end || l.t < 14);

    for (const [x, y] of room.steam) if (Math.random() < dt * 3) this.puff(x + random(-2, 2), y, 2.2, random(1, 5), random(1.2, 2));
    for (const [x, y] of this.smoke) if (Math.random() < dt * 2.2) this.puff(x + random(-1, 1), y, 2.4, random(2, 6), random(1.6, 2.6));
    for (const p of this.puffs) p.t += dt;
    this.puffs = this.puffs.filter((p) => p.t < p.life);

    this.nextFish -= dt;
    if (this.nextFish <= 0 && room.ripples.length > 6) {
      this.nextFish = random(7, 20);
      const [x, y] = room.ripples[Math.floor(Math.random() * room.ripples.length)] as [number, number, number];
      this.fish = { x, y, t: 0, way: Math.random() < 0.5 ? -1 : 1 };
    }
    if (this.fish) {
      this.fish.t += dt * 1.5;
      if (this.fish.t > 1.8) this.fish = null;
    }
  }

  /** On the water. */
  water(pen: CanvasRenderingContext2D): void {
    const { room, time, fish } = this;
    if (!room) return;
    const hot = room.look === 'mine' || room.look === 'cellar';
    pen.fillStyle = hot ? '#ffe28c' : '#e2faff';
    room.ripples.forEach(([x, y, long], i) => {
      // Each streak is born thin, slides, and thins out again.
      const p = (time * 0.32 + i * 0.37) % 1;
      const w = Math.sin(p * Math.PI) * long;
      if (w < 0.8) return;
      pen.globalAlpha = 0.52 * Math.sin(p * Math.PI);
      pen.fillRect(snap(x + long / 2 - w / 2 + p * 3), snap(y), snap(w), 0.5);
    });
    pen.globalAlpha = 1;
    if (!fish || hot) return;
    const { x, y, t, way } = fish;
    if (t < 1) {
      const [fx, fy] = [x + way * (t - 0.5) * 13, y - Math.sin(t * Math.PI) * 11];
      pen.fillStyle = '#b3c0cc';
      pen.fillRect(snap(fx - 1.5), snap(fy), 3, 1);
      pen.fillStyle = '#eef4f2';
      pen.fillRect(snap(fx - 0.5), snap(fy - 0.5), 1.5, 0.5);
      pen.fillStyle = '#7d8aa3';
      pen.fillRect(snap(fx - way * 2.5), snap(fy - 0.5), 1, 2);
    }
    const splash = t < 1 ? t : t - 1;
    pen.strokeStyle = `rgba(226,250,255,${0.6 * (1 - splash)})`;
    pen.lineWidth = 0.5;
    pen.beginPath();
    pen.ellipse(snap(x + (t < 1 ? -way * 6.5 : way * 6.5)), snap(y + 1), 2 + splash * 7, 1 + splash * 2.6, 0, 0, Math.PI * 2);
    pen.stroke();
    pen.lineWidth = 1;
  }

  /** In the air, over everybody. */
  air(pen: CanvasRenderingContext2D): void {
    for (const p of this.puffs) {
      const t = p.t / p.life;
      const r = p.size * (0.6 + t * 1.5);
      pen.fillStyle = `rgba(255,250,236,${0.42 * (1 - t)})`;
      pen.beginPath();
      pen.arc(snap(p.x + p.drift * t * 1.6), snap(p.y - t * (p.drift ? 17 : 3)), r, 0, Math.PI * 2);
      pen.fill();
    }
    for (const l of this.leaves) {
      const lying = l.y >= l.end;
      pen.globalAlpha = lying ? Math.max(0, Math.min(1, (14 - l.t) / 4)) : 1;
      pen.fillStyle = l.colour;
      const turn = Math.sin(l.t * 4);
      if (lying || Math.abs(turn) > 0.45) pen.fillRect(snap(l.x), snap(l.y), 2, 1);
      else pen.fillRect(snap(l.x + 0.5), snap(l.y - 0.5), 1, 1.5);
    }
    pen.globalAlpha = 1;
    for (const f of this.fliers) {
      const [x, y] = [snap(f.x), snap(f.y)];
      if (f.kind === 'firefly') {
        const glow = Math.max(0, Math.sin(f.t * 1.4));
        pen.fillStyle = `rgba(230,245,138,${glow * 0.25})`;
        pen.fillRect(x - 1, y - 1, 2.5, 2.5);
        pen.fillStyle = `rgba(253,255,210,${glow})`;
        pen.fillRect(x, y, 0.5, 0.5);
        continue;
      }
      const flap = f.rest > 0 ? Math.abs(Math.sin(f.t * 2)) : Math.abs(Math.sin(f.t * (f.kind === 'dragonfly' ? 40 : 13)));
      const wing = snap(0.5 + flap * 1.5);
      if (f.rest <= 0) {
        pen.fillStyle = 'rgba(20,30,50,.18)';
        pen.fillRect(x + 3, y + 7, 2, 0.5);
      }
      pen.fillStyle = f.colour;
      pen.fillRect(x - wing, y - 1, wing, 1.5);
      pen.fillRect(x + 0.5, y - 1, wing, 1.5);
      pen.fillStyle = '#2a1c45';
      pen.fillRect(x, y - 1, 0.5, f.kind === 'dragonfly' ? 3 : 2);
    }
    for (const b of this.birds) {
      const up = Math.sin(b.t * 9);
      // The shadow comes along on the ground, a good way off.
      pen.fillStyle = 'rgba(20,30,50,.2)';
      pen.fillRect(snap(b.x + 16), snap(b.y + 36), 4, 1);
      pen.fillStyle = '#2c2c52';
      pen.fillRect(snap(b.x), snap(b.y), 2, 1);
      pen.fillRect(snap(b.x - 2), snap(b.y - up * 1.5), 2, 0.5);
      pen.fillRect(snap(b.x + 2), snap(b.y - up * 1.5), 2, 0.5);
    }
  }
}
