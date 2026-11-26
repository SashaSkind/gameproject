import Phaser from 'phaser';

/** One pair of glowing eyes in the dark. Purely visual: nothing ever attacks. */
export class EyePair extends Phaser.GameObjects.Container {
  home: Phaser.Math.Vector2;
  private l: Phaser.GameObjects.Image;
  private r: Phaser.GameObjects.Image;
  private blinkTimer = Phaser.Math.Between(800, 4000);
  private wantAlpha = 0;
  /** Each pair shows up only part of the time. */
  private awakeTimer = Phaser.Math.Between(0, 5000);
  awake = Math.random() < 0.6;

  constructor(scene: Phaser.Scene, x: number, y: number, tint = 0xffe27a, spacing = 3.2) {
    super(scene, x, y);
    this.home = new Phaser.Math.Vector2(x, y);
    this.l = scene.add.image(-spacing, 0, 'glow').setScale(0.32).setTint(tint);
    this.r = scene.add.image(spacing, 0, 'glow').setScale(0.32).setTint(tint);
    this.add([this.l, this.r]);
    this.setAlpha(0).setDepth(6000);
    scene.add.existing(this);
  }

  setWantAlpha(a: number): void {
    this.wantAlpha = a;
  }

  tick(dtMs: number): void {
    this.awakeTimer -= dtMs;
    if (this.awakeTimer <= 0) {
      this.awake = !this.awake;
      this.awakeTimer = this.awake ? Phaser.Math.Between(3000, 9000) : Phaser.Math.Between(1500, 6000);
    }
    const target = this.awake ? this.wantAlpha : 0;
    this.setAlpha(Phaser.Math.Linear(this.alpha, target, Math.min(1, dtMs / 400)));
    this.blinkTimer -= dtMs;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = Phaser.Math.Between(1500, 5000);
      this.scene.tweens.add({ targets: [this.l, this.r], scaleY: 0.02, duration: 70, yoyo: true });
    }
  }
}

export interface EyeContext {
  player: { x: number; y: number };
  lightRadius: number;
  /** Seconds the player has been standing still. */
  idleSec: number;
  /** True when the companion is close (eyes back off). */
  together: boolean;
  /** 0..1, how bold the eyes are (way back is bolder). */
  boldness: number;
}

/** A field of eye pairs placed among the trees. */
export class EyeField {
  pairs: EyePair[] = [];

  constructor(scene: Phaser.Scene, positions: Array<{ x: number; y: number }>) {
    for (const p of positions) this.pairs.push(new EyePair(scene, p.x, p.y));
  }

  /** Returns how many pairs are currently visible (for triggering thoughts). */
  update(ctx: EyeContext, dtMs: number): number {
    let visible = 0;
    const dt = dtMs / 1000;
    for (const e of this.pairs) {
      const dx = ctx.player.x - e.x;
      const dy = ctx.player.y - e.y;
      const d = Math.hypot(dx, dy);
      const near = ctx.lightRadius + 14;
      const far = 260 + ctx.boldness * 80;
      // Drift closer when she stops, back off when walking together.
      let mvx = 0;
      let mvy = 0;
      if (ctx.idleSec > 1.2 && d > near + 6) {
        const sp = 10 + ctx.boldness * 12;
        mvx = (dx / d) * sp;
        mvy = (dy / d) * sp;
      } else if (ctx.together && d < near + 70) {
        mvx = (-dx / d) * 22;
        mvy = (-dy / d) * 22;
      } else {
        const hx = e.home.x - e.x;
        const hy = e.home.y - e.y;
        const hd = Math.hypot(hx, hy);
        if (hd > 2) {
          mvx = (hx / hd) * 8;
          mvy = (hy / hd) * 8;
        }
      }
      e.x += mvx * dt;
      e.y += mvy * dt;
      // Never inside the light: they duck away.
      let want = 0;
      if (d > near && d < far) want = 1 - Phaser.Math.Clamp((d - far * 0.7) / (far * 0.3), 0, 1);
      if (d < near) want = 0;
      e.setWantAlpha(want * (ctx.together ? 0.75 : 1));
      e.tick(dtMs);
      if (e.alpha > 0.4) visible++;
    }
    return visible;
  }

  destroy(): void {
    this.pairs.forEach((p) => p.destroy());
    this.pairs = [];
  }
}
