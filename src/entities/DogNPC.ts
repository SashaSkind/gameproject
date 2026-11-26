import Phaser from 'phaser';
import type { DogName } from '../config/content';

type Mode = 'wander' | 'idle' | 'sit' | 'follow' | 'stay';

/** A dog that wanders inside an area, idles, sits, and can follow a target. */
export class DogNPC extends Phaser.Physics.Arcade.Sprite {
  private mode: Mode = 'idle';
  private modeTimer = 0;
  private target = new Phaser.Math.Vector2();
  private stepTimer = 0;
  private step: 0 | 1 = 0;
  private hopTween: Phaser.Tweens.Tween | null = null;
  speed = 38;
  followTarget: { x: number; y: number } | null = null;
  followOffset = new Phaser.Math.Vector2(0, 18);
  /** Name tag above the dog. */
  label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly dogName: DogName, private area: Phaser.Geom.Rectangle) {
    super(scene, x, y, `dog-${dogName}-0`);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 0.9);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 6).setOffset(8, 14);
    body.setCollideWorldBounds(true);
    this.label = scene.add
      .text(x, y - 24, dogName, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setScale(0.4)
      .setAlpha(0);
    this.modeTimer = Phaser.Math.Between(400, 2000);
  }

  showLabel(v: boolean): void {
    this.label.setAlpha(Phaser.Math.Linear(this.label.alpha, v ? 1 : 0, 0.2));
  }

  /** Small happy hop, e.g. when talked to. */
  hop(): void {
    if (this.hopTween?.isPlaying()) return;
    this.hopTween = this.scene.tweens.add({ targets: this, y: this.y - 5, duration: 120, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
  }

  startFollowing(target: { x: number; y: number }, offset: Phaser.Math.Vector2): void {
    this.followTarget = target;
    this.followOffset = offset;
    this.mode = 'follow';
  }

  sitStay(): void {
    this.mode = 'stay';
    this.setVelocity(0, 0);
    this.setTexture(`dog-${this.dogName}-sit`);
  }

  setArea(r: Phaser.Geom.Rectangle): void {
    this.area = r;
  }

  faceToward(x: number): void {
    this.setFlipX(x < this.x);
  }

  update(dtMs: number, freeze = false): void {
    this.label.setPosition(this.x, this.y - 22);
    this.label.setDepth(this.y + 1000);
    this.setDepth(this.y);
    if (freeze || this.mode === 'stay') {
      this.setVelocity(0, 0);
      if (this.mode === 'stay') this.setTexture(`dog-${this.dogName}-sit`);
      else this.setTexture(`dog-${this.dogName}-0`);
      return;
    }

    let vx = 0;
    let vy = 0;
    if (this.mode === 'follow' && this.followTarget) {
      const gx = this.followTarget.x + this.followOffset.x;
      const gy = this.followTarget.y + this.followOffset.y;
      const dx = gx - this.x;
      const dy = gy - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const sp = Math.min(this.speed * 2.6, 40 + d * 2.2);
        vx = (dx / d) * sp;
        vy = (dy / d) * sp;
      }
    } else {
      this.modeTimer -= dtMs;
      if (this.modeTimer <= 0) this.pickMode();
      if (this.mode === 'wander') {
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) this.pickMode('idle');
        else {
          vx = (dx / d) * this.speed;
          vy = (dy / d) * this.speed;
        }
      }
    }

    this.setVelocity(vx, vy);
    const moving = Math.abs(vx) + Math.abs(vy) > 1;
    if (moving) {
      if (Math.abs(vx) > 2) this.setFlipX(vx < 0);
      this.stepTimer += dtMs;
      if (this.stepTimer > 110) {
        this.stepTimer = 0;
        this.step = this.step ? 0 : 1;
      }
      this.setTexture(`dog-${this.dogName}-${this.step}`);
    } else if (this.mode === 'sit') {
      this.setTexture(`dog-${this.dogName}-sit`);
    } else {
      this.setTexture(`dog-${this.dogName}-0`);
    }
  }

  private pickMode(force?: Mode): void {
    const r = Math.random();
    this.mode = force ?? (r < 0.5 ? 'wander' : r < 0.8 ? 'idle' : 'sit');
    if (this.mode === 'wander') {
      const p = this.area.getRandomPoint();
      this.target.set(p.x, p.y);
      this.modeTimer = 6000;
    } else if (this.mode === 'idle') {
      this.modeTimer = Phaser.Math.Between(900, 2600);
      if (Math.random() < 0.4) this.hop();
    } else {
      this.modeTimer = Phaser.Math.Between(2000, 4500);
    }
  }
}
