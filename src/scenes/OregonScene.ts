import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { OREGON_MAP, MAP_PROJ } from '../data/oregonMap';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { InventoryManager } from '../systems/InventoryManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { pointInPoly } from '../systems/geom';

/**
 * Bonus chapter: the Oregon road trip. Drive the F-150 with the camper around a real map of Oregon and
 * Northern California and stop at every photo pin. The stop order isn't set yet, so pins can be visited in any order.
 */

const project = (lat: number, lon: number) => ({
  x: (lon - MAP_PROJ.lon0) * MAP_PROJ.c * MAP_PROJ.k,
  y: (MAP_PROJ.lat0 - lat) * MAP_PROJ.k,
});

export class OregonScene extends Phaser.Scene {
  private truck!: Phaser.GameObjects.Image;
  private heading = -Math.PI / 2;
  private speed = 0;
  private visited = new Set<string>();
  private pins: Array<{ id: string; img: Phaser.GameObjects.Image }> = [];
  private interactables: Interactable[] = [];
  private ready = false;
  private done = false;
  private land: Array<Array<[number, number]>> = [];
  private dust = 0;
  private trace!: Phaser.GameObjects.Graphics;
  private lastDot = new Phaser.Math.Vector2();

  constructor() {
    super('Oregon');
  }

  create(): void {
    this.visited.clear();
    this.pins = [];
    this.interactables = [];
    this.ready = false;
    this.done = false;
    this.speed = 0;
    this.heading = -Math.PI / 2;
    this.land = Object.values(OREGON_MAP.states).flat();
    this.cameras.main.setBackgroundColor('#4d86a8');
    this.cameras.main.setBounds(0, 0, OREGON_MAP.width, OREGON_MAP.height);
    WorldManager.bindZoom(this, 360);

    this.drawMap();
    const start = project(39.2, -122.2);
    this.trace = this.add.graphics().setDepth(2);
    this.lastDot.set(start.x, start.y);
    this.truck = this.add.image(start.x, start.y, 'truck').setDepth(1000).setScale(0.8);

    for (const p of CONTENT.oregon.pins) {
      const pos = project(p.lat, p.lon);
      const img = this.add.image(pos.x, pos.y, 'pin').setOrigin(0.5, 1).setDepth(pos.y).setScale(1.2);
      this.tweens.add({ targets: img, y: pos.y - 3, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add
        .text(pos.x + 10, pos.y - 10, p.name, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
        .setOrigin(0, 1)
        .setScale(0.42)
        .setDepth(pos.y + 1);
      this.pins.push({ id: p.id, img });
      this.interactables.push({
        x: pos.x,
        y: pos.y,
        radius: 26,
        label: () => (this.visited.has(p.id) ? null : `Stop at ${p.name}`),
        action: () => this.visit(p.id),
      });
    }

    this.cameras.main.startFollow(this.truck, true, 0.1, 0.1);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: CONTENT.oregon.introCard.title, text: CONTENT.oregon.introCard.text, button: 'Next' });
    await Overlay.card({ title: 'Road trip', text: CONTENT.oregon.howTo, button: 'Drive' });
    this.ready = true;
  }

  private drawMap(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4d86a8).fillRect(0, 0, OREGON_MAP.width, OREGON_MAP.height);
    const colors: Record<string, number> = { Oregon: 0x8fbf6a, California: 0xd8c690, Washington: 0x7aa86a, Nevada: 0xcab48a, Idaho: 0x9ab07a };
    for (const [name, rings] of Object.entries(OREGON_MAP.states)) {
      for (const r of rings) {
        const pts = r.map(([x, y]) => new Phaser.Math.Vector2(x, y));
        g.fillStyle(colors[name] ?? 0xaaaaaa).fillPoints(pts, true);
        g.lineStyle(2, 0xffffff, 0.7).strokePoints(pts, true);
      }
    }
    // a few soft texture dots (forests in Oregon)
    const rnd = new Phaser.Math.RandomDataGenerator(['oregon']);
    for (let i = 0; i < 900; i++) {
      const x = rnd.between(0, OREGON_MAP.width);
      const y = rnd.between(0, OREGON_MAP.height);
      if (!this.onLand(x, y)) continue;
      g.fillStyle(rnd.frac() < 0.5 ? 0x5f9a50 : 0x6aa85a, 0.5).fillCircle(x, y, rnd.between(2, 5));
    }
    bakeLayers(this, [g], OREGON_MAP.width, OREGON_MAP.height, -100);
    const label = (t: string, lat: number, lon: number) => {
      const p = project(lat, lon);
      this.add.text(p.x, p.y, t, { fontFamily: 'Baloo 2', fontSize: '40px', color: '#ffffff' }).setOrigin(0.5).setAlpha(0.45).setScale(0.6).setDepth(5);
    };
    label('OREGON', 43.9, -120.9);
    label('CALIFORNIA', 40.2, -121.0);
    label('WASHINGTON', 46.45, -121.0);
    label('Pacific Ocean', 43.5, -124.8);
  }

  private onLand(x: number, y: number): boolean {
    return this.land.some((r) => pointInPoly(x, y, r));
  }

  /** TEMP QA skip: visit the next pin. */
  qaSkip(): void {
    if (this.done || Overlay.isOpen()) return;
    const next = CONTENT.oregon.pins.find((p) => !this.visited.has(p.id));
    if (next) void this.visit(next.id);
  }

  private async visit(id: string): Promise<void> {
    const p = CONTENT.oregon.pins.find((q) => q.id === id)!;
    this.visited.add(id);
    this.pins.find((q) => q.id === id)?.img.setTexture('pin-done');
    this.speed = 0;
    Sfx.chime();
    await Overlay.card({ title: p.name, text: p.text, button: 'Back on the road' });
    if (this.visited.size === CONTENT.oregon.pins.length && !this.done) {
      this.done = true;
      Overlay.confetti(80);
      InventoryManager.add('oregon-pin');
      await Overlay.card({ title: 'Road trip complete', text: CONTENT.oregon.allDone, button: 'Next' });
      await Overlay.card({ title: 'Oregon', text: CONTENT.oregon.endCard, button: 'Back to the yard' });
      WorldManager.go(this, 'Backyard', { from: 'oregon' }, 900);
    }
  }

  update(_t: number, dt: number): void {
    if (!this.truck) return;
    const sec = dt / 1000;
    const m = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    const len = Math.hypot(m.x, m.y);
    if (len > 0.1) {
      const want = Math.atan2(m.y, m.x);
      let diff = Phaser.Math.Angle.Wrap(want - this.heading);
      diff = Phaser.Math.Clamp(diff, -4 * sec, 4 * sec);
      this.heading += diff;
      this.speed = Math.min(150, this.speed + 260 * sec);
    } else {
      this.speed = Math.max(0, this.speed - 300 * sec);
    }
    const nx = this.truck.x + Math.cos(this.heading) * this.speed * sec;
    const ny = this.truck.y + Math.sin(this.heading) * this.speed * sec;
    if (this.onLand(nx, ny)) this.truck.setPosition(nx, ny);
    else this.speed *= 0.5;
    this.truck.setRotation(this.heading + Math.PI / 2);
    // dotted line of the trip so far
    if (Phaser.Math.Distance.Between(this.truck.x, this.truck.y, this.lastDot.x, this.lastDot.y) > 10) {
      this.trace.fillStyle(0xe0503a, 0.7).fillCircle(this.truck.x, this.truck.y, 1.6);
      this.lastDot.set(this.truck.x, this.truck.y);
    }
    if (this.speed > 60) {
      this.dust -= dt;
      if (this.dust <= 0) {
        this.dust = 90;
        const d = this.add.circle(this.truck.x - Math.cos(this.heading) * 18, this.truck.y - Math.sin(this.heading) * 18, 3, 0xd8c8a0, 0.6).setDepth(999);
        this.tweens.add({ targets: d, alpha: 0, scale: 2.5, duration: 600, onComplete: () => d.destroy() });
      }
    }

    Overlay.setObjective(this.done ? null : `Stop at every pin: ${this.visited.size} / ${CONTENT.oregon.pins.length}`);
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const it = nearestInteractable(this.interactables, this.truck.x, this.truck.y);
    Overlay.setPrompt(it ? it.label() : null);
    if (it && InputManager.consumeInteract()) void it.action();
  }
}
