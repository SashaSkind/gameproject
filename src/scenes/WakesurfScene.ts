import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';

/**
 * Wake surf mini-game, seen from the side at golden hour.
 * Keep your balance on the wake behind the Malibu. Everyone wipes out at least once (on purpose),
 * then it's his turn, and he falls too.
 */

const GOAL = 14; // seconds on the wave to finish

type Mode = 'intro' | 'ride' | 'fallen' | 'himRide' | 'done';

export class WakesurfScene extends Phaser.Scene {
  private mode: Mode = 'intro';
  private lean = 0;
  private leanVel = 0;
  private gust = 0;
  private gustTimer = 0;
  private time0 = 0;
  private onWave = 0;
  private attempts = 0;
  private surfer!: Phaser.GameObjects.Container;
  private rider!: Phaser.GameObjects.Image;
  private boat!: Phaser.GameObjects.Image;
  private wave!: Phaser.GameObjects.Graphics;
  private lines!: Phaser.GameObjects.Graphics;
  private meter!: Phaser.GameObjects.Graphics;
  private progress!: Phaser.GameObjects.Graphics;
  private tapDir = 0;
  private scroll = 0;
  private bgBits: Phaser.GameObjects.GameObject[] = [];
  /** Where on the wake she is: 0 = right behind the boat, 1 = far back. The pocket is around 0.3 to 0.55. */
  private pos = 0.42;
  private sprayT = 0;
  private pocketHint = false;

  constructor() {
    super('Wakesurf');
  }

  create(): void {
    this.mode = 'intro';
    this.lean = 0;
    this.leanVel = 0;
    this.attempts = 0;
    this.onWave = 0;
    this.tapDir = 0;
    this.bgBits = [];
    InputManager.touchSuppressed = true;
    InputManager.setTouchVisible(false);
    Overlay.setObjective(null);
    this.events.once('shutdown', () => {
      InputManager.touchSuppressed = false;
      InputManager.setTouchVisible(true);
    });
    this.build();
    this.scale.on('resize', this.build, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.build, this));

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => (this.tapDir = p.x < this.scale.width / 2 ? -1 : 1));
    this.input.on('pointerup', () => (this.tapDir = 0));
    this.cameras.main.fadeIn(600, 0, 0, 0);
    void this.intro();
  }

  private build(): void {
    this.bgBits.forEach((b) => b.destroy());
    this.bgBits = [];
    const w = this.scale.width;
    const h = this.scale.height;
    const horizon = h * 0.45;
    const sky = this.add.graphics().setDepth(0);
    const bands = [0xffd59a, 0xffc485, 0xf7ad78, 0xe89a7a];
    bands.forEach((c, i) => sky.fillStyle(c).fillRect(0, (horizon * i) / bands.length, w, horizon / bands.length + 1));
    sky.fillStyle(0xfff0c0, 0.9).fillCircle(w * 0.78, horizon - 30, 26);
    // far bank: reeds and trees in silhouette
    sky.fillStyle(0x4f5a3a);
    for (let x = 0; x < w; x += 22) sky.fillCircle(x, horizon - 6 - ((x * 7) % 13), 16 + ((x * 3) % 9));
    sky.fillRect(0, horizon - 8, w, 10);
    // water
    sky.fillStyle(0x3d6f8a).fillRect(0, horizon, w, h - horizon);
    sky.fillStyle(0xffc070, 0.35).fillRect(w * 0.7, horizon + 4, w * 0.16, 3).fillRect(w * 0.72, horizon + 12, w * 0.1, 2);
    this.bgBits.push(sky);

    this.lines?.destroy();
    this.lines = this.add.graphics().setDepth(1);
    this.wave?.destroy();
    this.wave = this.add.graphics().setDepth(2);
    this.boat?.destroy();
    const s = Math.max(2, Math.round(h / 260));
    this.boat = this.add.image(w * 0.3, horizon + 16 * s, 'boat-side').setScale(s).setDepth(3).setFlipX(true);
    this.surfer?.destroy();
    this.rider = this.add.image(0, -6 * s, this.mode === 'himRide' ? 'him-side-0' : 'elsie-side-0').setScale(s).setOrigin(0.5, 1).setFlipX(true);
    const board = this.add.rectangle(0, -4 * s, 22 * s, 3 * s, 0x2f6fd8).setStrokeStyle(1, 0xffffff);
    this.surfer = this.add.container(w * 0.62, horizon + 26 * s, [board, this.rider]).setDepth(4);
    this.meter?.destroy();
    this.meter = this.add.graphics().setDepth(10);
    this.progress?.destroy();
    this.progress = this.add.graphics().setDepth(10);
  }

  private async intro(): Promise<void> {
    await Overlay.card({ title: 'Wake surfing', text: CONTENT.river.surfIntro, button: 'Drop in' });
    this.startRide();
  }

  private startRide(): void {
    this.mode = 'ride';
    this.attempts++;
    this.lean = 0;
    this.leanVel = 0;
    this.time0 = this.time.now;
    this.pos = 0.42;
    this.surfer.setAlpha(1).setAngle(0);
    this.rider.setTexture('elsie-side-0').setFlipX(true);
    if (this.attempts === 2 && !InputManager.touch && !this.pocketHint) {
      this.pocketHint = true;
      Overlay.toast(CONTENT.river.pocketHint, 4000);
    }
  }

  private fall(): void {
    this.mode = 'fallen';
    const sx = this.surfer.x;
    const sy = this.surfer.y;
    this.tweens.add({ targets: this.surfer, angle: this.lean > 0 ? 120 : -120, y: sy + 40, alpha: 0, duration: 600, ease: 'Quad.easeIn' });
    this.time.delayedCall(450, () => this.splash(sx, sy + 30));
  }

  private splash(x: number, y: number): void {
    Sfx.rustle(0, 0.6);
    for (let i = 0; i < 26; i++) {
      const d = this.add.circle(x, y, Phaser.Math.Between(2, 5), 0xe8f8ff).setDepth(6);
      this.tweens.add({
        targets: d,
        x: x + Phaser.Math.Between(-60, 60),
        y: y - Phaser.Math.Between(20, 80),
        alpha: 0,
        duration: Phaser.Math.Between(500, 900),
        ease: 'Quad.easeOut',
        onComplete: () => d.destroy(),
      });
    }
  }

  private async afterFall(who: 'elsie' | 'him'): Promise<void> {
    await new Promise((r) => this.time.delayedCall(1100, r));
    if (who === 'elsie') {
      await Overlay.card({ title: 'Splash!', text: CONTENT.river.elsieFall, button: CONTENT.river.tryAgain });
      this.startRide();
    } else {
      await Overlay.card({ title: 'Splash!', text: CONTENT.river.himFall, button: 'Back to the deck' });
      this.mode = 'done';
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.events.emit('surfDone'));
    }
  }

  /** TEMP QA skip: her ride succeeds, then his ride ends. */
  qaSkip(): void {
    if (this.mode === 'ride') void this.success();
    else if (this.mode === 'himRide') {
      this.fall();
      void this.afterFall('him');
    }
  }

  private async success(): Promise<void> {
    this.mode = 'intro';
    Sfx.chime();
    Overlay.confetti(50);
    Overlay.toast(CONTENT.river.surfGood, 2500);
    await new Promise((r) => this.time.delayedCall(1600, r));
    Overlay.toast(CONTENT.river.himTurn, 2500);
    this.tweens.add({ targets: this.surfer, alpha: 0, duration: 300 });
    await new Promise((r) => this.time.delayedCall(700, r));
    this.rider.setTexture('him-side-0').setFlipX(true);
    this.surfer.setAlpha(1).setAngle(0);
    this.lean = 0;
    this.leanVel = 0;
    this.time0 = this.time.now;
    this.mode = 'himRide';
  }

  update(_t: number, dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const horizon = h * 0.45;
    const sec = dt / 1000;
    this.scroll += dt * 0.12;

    // water lines rushing past, and the wake behind the boat
    this.lines.clear();
    this.lines.fillStyle(0x6a9ab0, 0.7);
    for (let i = 0; i < 26; i++) {
      const y = horizon + 10 + ((i * 37) % (h - horizon - 10));
      const x = (((i * 173 + this.scroll * (1 + (y - horizon) / 200)) % (w + 80)) + w + 80) % (w + 80) - 40;
      this.lines.fillRect(x, y, 26 + (i % 3) * 10, 2);
    }
    const s = Math.max(2, Math.round(h / 260));
    const bx = this.boat.x + 60 * s;
    const by = horizon + 30 * s;
    this.wave.clear();
    this.wave.fillStyle(0x5f9bb8);
    this.wave.beginPath();
    this.wave.moveTo(bx, by);
    for (let x = 0; x <= w - bx; x += 6) {
      const k = x / (w - bx);
      const hump = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 22 * s * (1 - k * 0.4);
      this.wave.lineTo(bx + x, by - hump + Math.sin((x + this.scroll) / 18) * 1.5);
    }
    this.wave.lineTo(w, by + 12 * s);
    this.wave.lineTo(bx, by + 12 * s);
    this.wave.closePath();
    this.wave.fillPath();
    this.wave.lineStyle(2, 0xffffff, 0.8);
    this.wave.beginPath();
    for (let x = 0; x <= w - bx; x += 6) {
      const k = x / (w - bx);
      const hump = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 22 * s * (1 - k * 0.4);
      const y = by - hump + Math.sin((x + this.scroll) / 18) * 1.5;
      if (x === 0) this.wave.moveTo(bx + x, y);
      else this.wave.lineTo(bx + x, y);
    }
    this.wave.strokePath();
    this.boat.y = horizon + 16 * s + Math.sin(this.time.now / 300) * 1.2;

    if (this.mode === 'ride' || this.mode === 'himRide') {
      const elapsed = (this.time.now - this.time0) / 1000;
      // wobble: random gusts plus the wave's pull
      this.gustTimer -= dt;
      if (this.gustTimer <= 0) {
        this.gustTimer = Phaser.Math.Between(500, 1300);
        const easier = this.attempts >= 3 ? 0.6 : 1;
        this.gust = Phaser.Math.FloatBetween(-1, 1) * 1.4 * easier;
      }
      let input = 0;
      if (this.mode === 'ride') {
        if (InputManager.isDown('KeyA') || InputManager.isDown('ArrowLeft')) input -= 1;
        if (InputManager.isDown('KeyD') || InputManager.isDown('ArrowRight')) input += 1;
        if (input === 0) input = this.tapDir;
      } else {
        // he does okay for a few seconds, then over-corrects
        input = elapsed < 3.2 ? -Math.sign(this.lean) * 0.9 : Math.sign(this.lean) * 1.2;
      }
      // first attempt: the wave gets wild after a few seconds and she wipes out (everyone falls once)
      let forced = 0;
      if (this.mode === 'ride' && this.attempts === 1 && elapsed > 5) forced = Math.sign(this.lean || 1) * 3.2;
      this.leanVel += (this.gust + forced + this.lean * 1.1 + input * 3.2) * sec;
      this.leanVel *= 1 - 1.6 * sec;
      this.lean += this.leanVel * sec;
      this.surfer.setAngle(this.lean * 38);
      // stay in the pocket: the wave slowly pushes her back; W / up pumps forward (phones: no drift)
      if (this.mode === 'ride') {
        const drift = InputManager.touch ? 0 : 0.05 + 0.03 * Math.sin(this.time.now / 900);
        const pump = InputManager.isDown('KeyW') || InputManager.isDown('ArrowUp') ? 0.17 : 0;
        this.pos = Math.max(0.14, this.pos + (drift - pump) * sec);
      } else this.pos += (0.4 - this.pos) * sec;
      const k = this.pos;
      const hump = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 22 * s * (1 - k * 0.4);
      this.surfer.x = bx + k * (w - bx);
      this.surfer.y = by - hump - 2 * s - Math.abs(Math.sin(this.time.now / 400)) * 2 * s;
      // spray off the board
      this.sprayT -= dt;
      if (this.sprayT <= 0) {
        this.sprayT = 70;
        const d = this.add.circle(this.surfer.x - 10 * s, this.surfer.y - 2 * s, Phaser.Math.Between(1, 3), 0xffffff, 0.9).setDepth(5);
        this.tweens.add({ targets: d, x: d.x + Phaser.Math.Between(8, 30), y: d.y - Phaser.Math.Between(4, 16), alpha: 0, duration: 500, onComplete: () => d.destroy() });
      }

      if (this.mode === 'ride') this.onWave = elapsed;
      if (this.mode === 'ride' && this.pos > 0.8) {
        // slid off the back of the wave
        Overlay.toast(CONTENT.river.offTheBack, 2200);
        this.fall();
        void this.afterFall('elsie');
      } else if (Math.abs(this.lean) > 1) {
        const who = this.mode === 'ride' ? 'elsie' : 'him';
        this.fall();
        void this.afterFall(who);
      } else if (this.mode === 'ride' && elapsed >= GOAL) {
        void this.success();
      }
    }

    // balance meter and progress
    this.meter.clear();
    const mw = Math.min(360, w * 0.7);
    const mx = (w - mw) / 2;
    const my = h - 40;
    this.meter.fillStyle(0x000000, 0.35).fillRoundedRect(mx - 6, my - 10, mw + 12, 28, 12);
    this.meter.fillStyle(0xe86a5a).fillRoundedRect(mx, my, mw, 8, 4);
    this.meter.fillStyle(0xffd34d).fillRect(mx + mw * 0.25, my, mw * 0.5, 8);
    this.meter.fillStyle(0x5aa66b).fillRect(mx + mw * 0.38, my, mw * 0.24, 8);
    const px = mx + mw / 2 + Phaser.Math.Clamp(this.lean, -1, 1) * (mw / 2);
    this.meter.fillStyle(0xffffff).fillTriangle(px - 7, my - 8, px + 7, my - 8, px, my + 2);
    this.progress.clear();
    if (this.mode === 'ride' || this.mode === 'fallen') {
      const pw = Math.min(260, w * 0.5);
      const ppx = (w - pw) / 2;
      this.progress.fillStyle(0x000000, 0.35).fillRoundedRect(ppx - 4, 14, pw + 8, 16, 8);
      this.progress.fillStyle(0x8fd3ff).fillRoundedRect(ppx, 18, pw * Math.min(1, this.onWave / GOAL), 8, 4);
      if (this.mode === 'ride' && !InputManager.touch) {
        // where she is on the wake: green = the pocket
        const qy = 36;
        this.progress.fillStyle(0x000000, 0.35).fillRoundedRect(ppx - 4, qy - 4, pw + 8, 14, 7);
        this.progress.fillStyle(0xe86a5a).fillRect(ppx, qy, pw, 6);
        this.progress.fillStyle(0x5aa66b).fillRect(ppx + pw * (0.25 / 0.8), qy, pw * (0.35 / 0.8), 6);
        this.progress.fillStyle(0xffffff).fillCircle(ppx + pw * Math.min(1, this.pos / 0.8), qy + 3, 5);
      }
    }
  }
}
