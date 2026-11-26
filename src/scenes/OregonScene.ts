import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { OREGON_MAP, MAP_PROJ } from '../data/oregonMap';
import { InputManager } from '../systems/InputManager';
import { InventoryManager } from '../systems/InventoryManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos } from '../systems/Photos';
import { Overlay } from '../ui/Overlay';
import { bakeLayers } from '../systems/bake';
import { pointInPoly } from '../systems/geom';
import { MomentRunner } from './oregon/moments';

/**
 * Bonus chapter: the Oregon road trip, Aug 2 to 9, 2024. Drive the white F-150 with the black camper shell around a
 * real map of Oregon and Northern California, stop by stop in trip order (only the next stop is on the map), with a
 * little adventure at every stop. After Santa Rosa: hurry home for March's birthday.
 *
 * The truck only drives on Oregon and California inside the visible map and slides along coasts and state lines.
 * (It used to be able to drive north onto Washington, off the top of the map where the camera can't follow, and
 * disappear.) If it ever gets stuck or ends up somewhere it shouldn't, it hops back on the road.
 */

const project = (lat: number, lon: number) => ({
  x: (lon - MAP_PROJ.lon0) * MAP_PROJ.c * MAP_PROJ.k,
  y: (MAP_PROJ.lat0 - lat) * MAP_PROJ.k,
});

type Stop = (typeof CONTENT.oregon.stops)[number];

/** The truck may only drive here: Oregon and California, inside the visible map. */
const DRIVE_STATES = ['Oregon', 'California'];
const EDGE = 14;
const STOP_RADIUS = 30;
const STUCK_MS = 1600;
/** "Home" is just a point near the bottom of the map in open country (the drive back), not a real place. */
const HOME = { lat: 38.25, lon: -121.9 };
const HURRY_MS = 45000;

export class OregonScene extends Phaser.Scene {
  private truck!: Phaser.GameObjects.Image;
  private heading = -Math.PI / 2;
  private speed = 0;
  private next = 0;
  private stops: Array<{ stop: Stop; x: number; y: number; img: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }> = [];
  private ready = false;
  private done = false;
  private busy = false;
  private hurry = false;
  private hurryMs = HURRY_MS;
  private home!: { x: number; y: number; img: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text };
  private land: Array<Array<[number, number]>> = [];
  private dust = 0;
  private trace!: Phaser.GameObjects.Graphics;
  private route!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Image;
  private lastDot = new Phaser.Math.Vector2();
  private start = { x: 0, y: 0 };
  private stuckMs = 0;
  private moments!: MomentRunner;

  constructor() {
    super('Oregon');
  }

  create(): void {
    this.stops = [];
    this.next = 0;
    this.ready = false;
    this.done = false;
    this.busy = false;
    this.hurry = false;
    this.hurryMs = HURRY_MS;
    this.speed = 0;
    this.stuckMs = 0;
    this.heading = -Math.PI / 2;
    this.moments = new MomentRunner(this);
    this.land = DRIVE_STATES.flatMap((n) => OREGON_MAP.states[n] ?? []);
    this.cameras.main.setBackgroundColor('#4d86a8');
    this.cameras.main.setBounds(0, 0, OREGON_MAP.width, OREGON_MAP.height);
    WorldManager.bindZoom(this, 360);

    this.drawMap();
    this.start = project(39.2, -122.2);
    this.route = this.add.graphics().setDepth(2);
    this.trace = this.add.graphics().setDepth(3);
    this.lastDot.set(this.start.x, this.start.y);

    const pin = (lat: number, lon: number, text: string) => {
      // keep every pin on drivable land (coastal places can sit just offshore on the simplified map)
      let pos = project(lat, lon);
      for (let k = 0; k < 60 && !this.drivable(pos.x, pos.y); k++) pos = { x: pos.x + 2, y: pos.y };
      for (let k = 0; k < 60 && !this.drivable(pos.x, pos.y); k++) pos = { x: pos.x, y: pos.y - 2 };
      const img = this.add.image(pos.x, pos.y, 'pin').setOrigin(0.5, 1).setDepth(pos.y).setScale(1.1);
      const label = this.add
        .text(pos.x + 10, pos.y - 10, text, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
        .setOrigin(0, 1)
        .setScale(0.42)
        .setDepth(pos.y + 1);
      return { x: pos.x, y: pos.y, img, label };
    };
    CONTENT.oregon.stops.forEach((s, i) => this.stops.push({ stop: s, ...pin(s.lat, s.lon, `${i + 1}. ${s.name}`) }));
    this.home = pin(HOME.lat, HOME.lon, CONTENT.oregon.birthday.home);
    this.ring = this.add.image(0, 0, 'glow').setTint(0xffe27a).setDepth(4).setScale(1.6);
    this.tweens.add({ targets: this.ring, scale: 2.3, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    this.arrow = this.add.graphics().setDepth(1001);
    this.truck = this.add.image(this.start.x, this.start.y, 'truck').setDepth(1000).setScale(0.8);
    this.refreshStops();

    this.cameras.main.startFollow(this.truck, true, 0.1, 0.1);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    Sfx.music('day');
    this.events.once('shutdown', () => this.moments.finish());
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
        g.fillStyle(colors[name] ?? 0xaaaaaa, DRIVE_STATES.includes(name) ? 1 : 0.55).fillPoints(pts, true);
        g.lineStyle(2, 0xffffff, 0.7).strokePoints(pts, true);
      }
    }
    // a few soft texture dots (forests)
    const rnd = new Phaser.Math.RandomDataGenerator(['oregon']);
    for (let i = 0; i < 900; i++) {
      const x = rnd.between(0, OREGON_MAP.width);
      const y = rnd.between(0, OREGON_MAP.height);
      if (!this.land.some((r) => pointInPoly(x, y, r))) continue;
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

  /** Where the truck may be: on Oregon or California land and inside the visible map. */
  private drivable(x: number, y: number): boolean {
    if (x < EDGE || y < EDGE || x > OREGON_MAP.width - EDGE || y > OREGON_MAP.height - EDGE) return false;
    return this.land.some((r) => pointInPoly(x, y, r));
  }

  /** The next stop on the map, or home during the hurry. */
  private target(): { x: number; y: number } | null {
    if (this.done) return null;
    if (this.hurry) return this.home;
    return this.stops[this.next] ?? null;
  }

  /** Only the stops already visited (done pins) and the next one are on the map. */
  private refreshStops(): void {
    this.stops.forEach((s, i) => {
      const visited = i < this.next;
      const isNext = i === this.next && !this.hurry;
      s.img.setVisible(visited || isNext).setTexture(visited ? 'pin-done' : 'pin').setScale(isNext ? 1.4 : 1.1);
      s.label.setVisible(visited || isNext).setColor(isNext ? '#fff3c4' : '#ffffff');
    });
    this.home.img.setVisible(this.hurry).setScale(1.5);
    this.home.label.setVisible(this.hurry).setColor('#fff3c4');
    const t = this.target();
    this.ring.setVisible(!!t);
    if (t) this.ring.setPosition(t.x, t.y - 6);
    this.route.clear();
    if (this.next > 0) {
      const pts = [new Phaser.Math.Vector2(this.start.x, this.start.y), ...this.stops.slice(0, this.next).map((s) => new Phaser.Math.Vector2(s.x, s.y))];
      this.route.lineStyle(3, 0xffffff, 0.55).strokePoints(pts, false);
      this.route.lineStyle(1.5, 0xe0503a, 0.9).strokePoints(pts, false);
    }
  }

  /** True when there's nowhere to drive to: no open road in any direction close by. */
  private trapped(): boolean {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      if (this.drivable(this.truck.x + Math.cos(ang) * 5, this.truck.y + Math.sin(ang) * 5)) return false;
    }
    return true;
  }

  /** Put the truck back on the road: the nearest open spot (or, if not `nearest`, the last stop or the start), facing where it's going. */
  private backOnRoad(nearest: boolean): void {
    const from = this.next > 0 ? this.stops[this.next - 1] : null;
    let p = from ? { x: from.x, y: from.y } : this.start;
    if (nearest) search: for (let r = 6; r <= 120; r += 6) {
      for (let a = 0; a < 16; a++) {
        const x = this.truck.x + Math.cos((a / 16) * Math.PI * 2) * r;
        const y = this.truck.y + Math.sin((a / 16) * Math.PI * 2) * r;
        if (this.drivable(x, y)) {
          p = { x, y };
          break search;
        }
      }
    }
    this.truck.setPosition(p.x, p.y);
    const t = this.target();
    if (t) this.heading = Math.atan2(t.y - p.y, t.x - p.x);
    this.speed = 0;
    this.stuckMs = 0;
    this.cameras.main.flash(250, 255, 255, 255);
    Overlay.toast(CONTENT.oregon.backOnRoad, 2000);
  }

  /** TEMP QA skip: finish the open adventure, or go to and visit the next stop, or get home. */
  qaSkip(): void {
    if (this.moments.open) {
      this.moments.finish();
      return;
    }
    if (this.done || this.busy || !this.ready || Overlay.isOpen()) return;
    const t = this.target();
    if (!t) return;
    this.truck.setPosition(t.x, t.y);
    if (this.hurry) void this.arriveHome();
    else void this.visit();
  }

  private async visit(): Promise<void> {
    const s = this.stops[this.next];
    if (!s || this.busy) return;
    this.busy = true;
    this.speed = 0;
    Sfx.chime();
    const st = s.stop;
    await this.moments.run({
      title: `Day ${st.day} · ${st.date} · ${st.name}`,
      caption: st.text,
      spec: st.m,
      special: !!st.special,
      labels: CONTENT.oregon.moment,
    });
    if (!this.sys.isActive()) return;
    // the real photos from this stop
    await showPhotos(`oregon:${st.id}`);
    if (!this.sys.isActive()) return;
    this.next++;
    if (this.next >= this.stops.length) {
      // the last stop: now hurry home for March's birthday
      const b = CONTENT.oregon.birthday;
      await Overlay.card({ title: b.title, text: b.text, button: 'Go!' });
      this.hurry = true;
      this.hurryMs = HURRY_MS;
      Sfx.bark();
    }
    this.refreshStops();
    this.busy = false;
  }

  private async arriveHome(): Promise<void> {
    if (this.done) return;
    this.done = true;
    this.busy = true;
    this.speed = 0;
    this.refreshStops();
    const o = CONTENT.oregon;
    Overlay.confetti(90);
    Sfx.chime();
    Sfx.bark();
    InventoryManager.add('oregon-pin');
    await Overlay.card({ title: o.birthday.title, text: o.birthday.made, button: 'Next' });
    await Overlay.card({ title: 'Road trip complete', text: o.allDone, button: 'Next' });
    await Overlay.card({ title: 'Oregon', text: o.endCard, button: 'Back to the yard' });
    WorldManager.go(this, 'Backyard', { from: 'oregon' }, 900);
  }

  update(_t: number, dt: number): void {
    if (!this.truck) return;
    const sec = dt / 1000;
    const canDrive = this.ready && !this.busy && !this.moments.open && !Overlay.isOpen() && !this.done;
    const m = canDrive ? InputManager.move() : { x: 0, y: 0 };
    const len = Math.hypot(m.x, m.y);
    const top = this.hurry ? 210 : 150;
    if (len > 0.1) {
      const want = Math.atan2(m.y, m.x);
      let diff = Phaser.Math.Angle.Wrap(want - this.heading);
      diff = Phaser.Math.Clamp(diff, -4 * sec, 4 * sec);
      this.heading += diff;
      this.speed = Math.min(top, this.speed + 260 * sec);
    } else {
      this.speed = Math.max(0, this.speed - 300 * sec);
    }
    const ox = this.truck.x;
    const oy = this.truck.y;
    const dx = Math.cos(this.heading) * this.speed * sec;
    const dy = Math.sin(this.heading) * this.speed * sec;
    // drive, or slide along the coast / state line instead of stopping dead
    if (this.drivable(ox + dx, oy + dy)) this.truck.setPosition(ox + dx, oy + dy);
    else if (this.drivable(ox + dx, oy)) this.truck.setPosition(ox + dx, oy);
    else if (this.drivable(ox, oy + dy)) this.truck.setPosition(ox, oy + dy);
    else this.speed *= 0.6;
    // safety net: somewhere it shouldn't be, or pushing and not moving for a while
    const moved = Math.hypot(this.truck.x - ox, this.truck.y - oy);
    if (!this.drivable(this.truck.x, this.truck.y)) this.backOnRoad(true);
    else if (canDrive && len > 0.1 && moved < 0.2) {
      // boxed in on every side: hop to the nearest open road; just pushing into the water a while: back to the last stop
      this.stuckMs += dt;
      if (this.trapped() && this.stuckMs > STUCK_MS) this.backOnRoad(true);
      else if (this.stuckMs > STUCK_MS + 900) this.backOnRoad(false);
    } else this.stuckMs = 0;
    this.truck.setRotation(this.heading + Math.PI / 2);

    // dotted line of the trip so far
    if (Phaser.Math.Distance.Between(this.truck.x, this.truck.y, this.lastDot.x, this.lastDot.y) > 10) {
      this.trace.fillStyle(0xe0503a, 0.7).fillCircle(this.truck.x, this.truck.y, 1.6);
      this.lastDot.set(this.truck.x, this.truck.y);
    }
    if (this.speed > 60) {
      this.dust -= dt;
      if (this.dust <= 0) {
        this.dust = this.hurry ? 50 : 90;
        const d = this.add.circle(this.truck.x - Math.cos(this.heading) * 18, this.truck.y - Math.sin(this.heading) * 18, 3, 0xd8c8a0, 0.6).setDepth(999);
        this.tweens.add({ targets: d, alpha: 0, scale: 2.5, duration: 600, onComplete: () => d.destroy() });
      }
    }

    // arrow toward the next stop (or home)
    const t = this.target();
    this.arrow.clear();
    if (t) {
      const dist = Phaser.Math.Distance.Between(this.truck.x, this.truck.y, t.x, t.y);
      if (dist > 90) {
        const a = Math.atan2(t.y - this.truck.y, t.x - this.truck.x);
        const cx = this.truck.x + Math.cos(a) * 30;
        const cy = this.truck.y + Math.sin(a) * 30;
        const pts = [
          new Phaser.Math.Vector2(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8),
          new Phaser.Math.Vector2(cx + Math.cos(a + 2.4) * 6, cy + Math.sin(a + 2.4) * 6),
          new Phaser.Math.Vector2(cx + Math.cos(a - 2.4) * 6, cy + Math.sin(a - 2.4) * 6),
        ];
        this.arrow.fillStyle(this.hurry ? 0xffb0a0 : 0xfff3c4, 0.95).lineStyle(1.5, 0x2b2118, 1);
        this.arrow.fillPoints(pts, true).strokePoints(pts, true);
      }
    }

    // the hurried drive home: a countdown that can't run out (it just says hurry)
    if (this.hurry && !this.done && canDrive) this.hurryMs = Math.max(1000, this.hurryMs - dt);
    const n = this.stops[this.next];
    if (this.done) Overlay.setObjective(null);
    else if (this.hurry) {
      const secs = Math.ceil(this.hurryMs / 1000);
      Overlay.setObjective(`${CONTENT.oregon.birthday.objective} ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
    } else if (n) Overlay.setObjective(`Day ${n.stop.day} · ${n.stop.date} · Next: ${n.stop.name} (${this.next + 1} / ${this.stops.length})`);

    if (!canDrive || WorldManager.busy || !t) {
      Overlay.setPrompt(null);
      return;
    }
    const near = Phaser.Math.Distance.Between(this.truck.x, this.truck.y, t.x, t.y) < STOP_RADIUS;
    if (this.hurry) {
      // home: no need to press anything
      if (near) void this.arriveHome();
      Overlay.setPrompt(null);
      return;
    }
    Overlay.setPrompt(near && n ? `Stop at ${n.stop.name}` : null);
    if (near && InputManager.consumeInteract()) void this.visit();
  }
}
