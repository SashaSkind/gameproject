import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { showPhotos, showPhotoWall } from '../systems/Photos';
import { MomentRunner } from './oregon/moments';
import { Overlay } from '../ui/Overlay';

/**
 * Florida, part 2: kayaking with manatees (confirmed: the same trip had kayaking with manatees).
 * Paddle a two-person kayak around calm water; get close to the gray shapes under the surface and a manatee
 * comes up for air. Say hi to three, then back to the yard. Everything else here is game-written.
 */

const W = 640;
const H = 520;
const GOAL = 3;

interface Manatee {
  body: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  turn: number;
  met: boolean;
}

export class ManateeScene extends Phaser.Scene {
  private kayak!: Phaser.GameObjects.Container;
  private heading = -Math.PI / 2;
  private speed = 0;
  private manatees: Manatee[] = [];
  private met = 0;
  private ready = false;
  private done = false;
  private rippleT = 0;

  constructor() {
    super('Manatees');
  }

  create(): void {
    this.manatees = [];
    this.met = 0;
    this.ready = false;
    this.done = false;
    this.speed = 0;
    this.heading = -Math.PI / 2;
    this.cameras.main.setBackgroundColor('#2f7f86');
    this.cameras.main.setBounds(0, 0, W, H);
    const fit = () => this.cameras.main.setZoom(Math.max(WorldManager.zoomFor(this, 300), this.scale.width / W, this.scale.height / H));
    fit();
    this.scale.on('resize', fit);
    this.events.once('shutdown', () => this.scale.off('resize', fit));

    this.drawWater();
    for (let i = 0; i < 4; i++) this.manatees.push(this.makeManatee(Phaser.Math.Between(90, W - 90), Phaser.Math.Between(80, H - 160)));
    this.kayak = this.makeKayak(W / 2, H - 70);
    this.cameras.main.startFollow(this.kayak, true, 0.1, 0.1);
    this.cameras.main.fadeIn(800, 0, 0, 0);
    Sfx.loop('creek', 0.3);
    Sfx.music('day');
    void this.intro();
  }

  private async intro(): Promise<void> {
    const m = CONTENT.florida.manatees;
    await Overlay.card({ title: m.title, text: m.intro, button: 'Paddle out' });
    this.ready = true;
  }

  private drawWater(): void {
    const g = this.add.graphics().setDepth(-100);
    g.fillStyle(0x2f7f86).fillRect(0, 0, W, H);
    const rnd = new Phaser.Math.RandomDataGenerator(['manatee']);
    g.fillStyle(0x3a9096, 0.8);
    for (let i = 0; i < 90; i++) g.fillEllipse(rnd.between(0, W), rnd.between(0, H), rnd.between(20, 60), rnd.between(6, 14));
    g.fillStyle(0xbfe6e0, 0.35);
    for (let i = 0; i < 70; i++) g.fillRect(rnd.between(0, W), rnd.between(0, H), rnd.between(6, 16), 1);
    // mangroves along the edges, a sandy launch at the bottom
    g.fillStyle(0xd8c690).fillRect(W / 2 - 70, H - 26, 140, 26);
    for (let x = 0; x < W; x += 26) {
      for (const y of [0, H - 6]) {
        if (y > 0 && Math.abs(x - W / 2) < 90) continue;
        g.fillStyle(0x24452a).fillCircle(x + rnd.between(-6, 6), y + rnd.between(-4, 8), rnd.between(16, 24));
        g.fillStyle(0x3c6a3a).fillCircle(x + rnd.between(-4, 4), y + rnd.between(-2, 6), rnd.between(9, 14));
      }
    }
    for (let y = 30; y < H - 20; y += 26) {
      for (const x of [0, W]) {
        g.fillStyle(0x24452a).fillCircle(x + rnd.between(-6, 6), y, rnd.between(16, 24));
        g.fillStyle(0x3c6a3a).fillCircle(x + rnd.between(-4, 4), y, rnd.between(9, 14));
      }
    }
  }

  private makeKayak(x: number, y: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.2).fillEllipse(2, 3, 16, 50);
    g.fillStyle(0xf2a03a).fillEllipse(0, 0, 14, 48);
    g.fillStyle(0xffc060).fillEllipse(-2, -2, 6, 40);
    g.fillStyle(0x2b2118).fillEllipse(0, -9, 8, 10).fillEllipse(0, 10, 8, 10);
    // her (front: brown hair) and him (back: dark hair), seen from above
    g.fillStyle(0x5e3a26).fillCircle(0, -9, 3.6);
    g.fillStyle(0xa8744a).fillRect(-3, -7, 6, 2);
    g.fillStyle(0x3b2a20).fillCircle(0, 10, 3.6);
    const paddle = this.add.graphics();
    paddle.fillStyle(0x2b2118).fillRect(-14, -1, 28, 2);
    paddle.fillStyle(0xe0e0e0).fillEllipse(-15, 0, 5, 8).fillEllipse(15, 0, 5, 8);
    paddle.setPosition(0, -6);
    const c = this.add.container(x, y, [g, paddle]).setDepth(10);
    c.setData('paddle', paddle);
    return c;
  }

  private makeManatee(x: number, y: number): Manatee {
    const g = this.add.graphics();
    g.fillStyle(0x6e7a80).fillEllipse(0, 0, 18, 44);
    g.fillStyle(0x7e8a90).fillEllipse(-2, -4, 10, 30);
    g.fillStyle(0x6e7a80).fillEllipse(0, 24, 22, 12); // paddle tail
    g.fillStyle(0x5e6a70).fillEllipse(-9, -10, 6, 10).fillEllipse(9, -10, 6, 10); // flippers
    g.fillStyle(0x8a969c).fillEllipse(0, -20, 12, 10); // snout
    g.fillStyle(0x2b2118).fillCircle(-3, -18, 0.9).fillCircle(3, -18, 0.9);
    const body = this.add.container(x, y, [g]).setDepth(2).setAlpha(0.45).setRotation(Phaser.Math.FloatBetween(0, Math.PI * 2));
    return { body, vx: 0, vy: 0, turn: Phaser.Math.FloatBetween(-0.3, 0.3), met: false };
  }

  private async surface(m: Manatee): Promise<void> {
    m.met = true;
    this.met++;
    const f = CONTENT.florida.manatees;
    this.tweens.add({ targets: m.body, alpha: 1, scale: 1.08, duration: 700, yoyo: true, hold: 1600, onComplete: () => m.body.setAlpha(0.55) });
    // a breath: bubbles and a ring
    for (let i = 0; i < 8; i++) {
      const b = this.add.circle(m.body.x + Phaser.Math.Between(-6, 6), m.body.y - 16, Phaser.Math.Between(1, 3), 0xe8fbff).setDepth(12);
      this.tweens.add({ targets: b, y: b.y - Phaser.Math.Between(8, 20), alpha: 0, duration: 900, delay: i * 60, onComplete: () => b.destroy() });
    }
    const ring = this.add.ellipse(m.body.x, m.body.y, 30, 14).setStrokeStyle(1.5, 0xffffff, 0.8).setDepth(3);
    this.tweens.add({ targets: ring, scaleX: 2.4, scaleY: 2.4, alpha: 0, duration: 1300, onComplete: () => ring.destroy() });
    Sfx.twinkle(1 + this.met * 0.15);
    Overlay.toast(`${f.surfaced} (${this.met} / ${GOAL})`, 2600);
    if (this.met >= GOAL && !this.done) {
      this.done = true;
      await new Promise((r) => this.time.delayedCall(2200, r));
      await this.finish();
    }
  }

  private async finish(): Promise<void> {
    this.ready = false;
    Sfx.chime();
    Overlay.confetti(40);
    await showPhotos('florida:manatee');
    await Overlay.card({ title: CONTENT.florida.manatees.title, text: CONTENT.florida.manatees.endCard, button: CONTENT.florida.tripTitle });
    // more from the trip, then all the photos on one wall
    this.moments = new MomentRunner(this);
    for (const m of CONTENT.florida.trip) {
      await this.moments.run({ title: m.title, caption: m.caption, spec: m.spec, labels: { skip: 'skip', done: 'Next', next: 'Next' } });
      await showPhotos(m.photos);
    }
    this.moments = null;
    await showPhotoWall('florida');
    WorldManager.go(this, 'Backyard', { from: 'florida' }, 900);
  }

  /** TEMP QA skip: meet the next manatee. */
  private moments: MomentRunner | null = null;

  qaSkip(): void {
    if (this.moments?.open) {
      this.moments.finish();
      return;
    }
    if (!this.ready || WorldManager.busy) return;
    const m = this.manatees.find((x) => !x.met);
    if (m) void this.surface(m);
  }

  update(_t: number, dt: number): void {
    if (!this.kayak) return;
    const sec = dt / 1000;
    const mv = this.ready && !Overlay.isOpen() ? InputManager.move() : { x: 0, y: 0 };
    const mag = Math.hypot(mv.x, mv.y);
    if (mag > 0.1) {
      const want = Math.atan2(mv.y, mv.x);
      let d = want - this.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.heading += Phaser.Math.Clamp(d, -2.4 * sec, 2.4 * sec);
      this.speed = Math.min(62, this.speed + 70 * sec);
    } else this.speed = Math.max(0, this.speed - 40 * sec);
    this.kayak.x = Phaser.Math.Clamp(this.kayak.x + Math.cos(this.heading) * this.speed * sec, 30, W - 30);
    this.kayak.y = Phaser.Math.Clamp(this.kayak.y + Math.sin(this.heading) * this.speed * sec, 30, H - 40);
    this.kayak.setRotation(this.heading + Math.PI / 2);
    const paddle = this.kayak.getData('paddle') as Phaser.GameObjects.Graphics;
    paddle.setRotation(this.speed > 5 ? Math.sin(this.time.now / 160) * 0.5 : 0);
    // wake ripples
    this.rippleT -= dt;
    if (this.speed > 10 && this.rippleT <= 0) {
      this.rippleT = 220;
      const r = this.add.ellipse(this.kayak.x, this.kayak.y, 10, 4).setStrokeStyle(1, 0xdff6f6, 0.6).setDepth(1).setRotation(this.heading + Math.PI / 2);
      this.tweens.add({ targets: r, scaleX: 3, scaleY: 3, alpha: 0, duration: 1200, onComplete: () => r.destroy() });
    }
    // the manatees drift slowly; get close and one comes up for air
    for (const m of this.manatees) {
      const b = m.body;
      b.rotation += m.turn * sec * 0.3;
      if (Math.random() < 0.004) m.turn = Phaser.Math.FloatBetween(-0.4, 0.4);
      const dir = b.rotation - Math.PI / 2;
      b.x = Phaser.Math.Wrap(b.x + Math.cos(dir) * 8 * sec, 40, W - 40);
      b.y = Phaser.Math.Wrap(b.y + Math.sin(dir) * 8 * sec, 40, H - 80);
      if (!m.met && this.ready && Math.hypot(b.x - this.kayak.x, b.y - this.kayak.y) < 46) void this.surface(m);
    }
    Overlay.setObjective(this.done ? null : `Paddle close to the gray shapes under the water. Manatees: ${this.met} / ${GOAL}`);
  }
}
