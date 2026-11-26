import Phaser from 'phaser';
import type { DogName } from '../config/content';

type Mode = 'wander' | 'idle' | 'sit' | 'sniff' | 'lie' | 'greet' | 'zoom' | 'follow' | 'stay' | 'scripted';
export type DogPose = 'stand' | 'sit' | 'lie' | 'wag' | 'sniff';

/** A move-then-pose order from a behavior system (fetch, treats, play...). */
export interface DogScript {
  x?: number;
  y?: number;
  speed?: number;
  /** How close counts as arrived. */
  near?: number;
  pose?: DogPose;
  /** Face this point once arrived. */
  face?: { x: number; y: number };
  done?: () => void;
  arrived?: boolean;
}

/** A dog that wanders inside an area with little idle behaviors, and can follow a target. */
export class DogNPC extends Phaser.Physics.Arcade.Sprite {
  private mode: Mode = 'idle';
  private modeTimer = 0;
  private target = new Phaser.Math.Vector2();
  private stepTimer = 0;
  private step: 0 | 1 = 0;
  private trot = 0;
  private wagTimer = 0;
  private wagOn = false;
  private hopTween: Phaser.Tweens.Tween | null = null;
  private greetCooldown = 0;
  private zoomLeft = 0;
  speed = 38;
  scripted: DogScript | null = null;
  carried = false;
  dirty = false;
  followTarget: { x: number; y: number } | null = null;
  followOffset = new Phaser.Math.Vector2(0, 18);
  /** Name tag above the dog. */
  label: Phaser.GameObjects.Text;
  readonly puppy: boolean;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly dogName: DogName, private area: Phaser.Geom.Rectangle) {
    super(scene, x, y, `dog-${dogName}-0`);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 0.9);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.width === 24) {
      this.setScale(1.25);
      body.setSize(12, 5).setOffset(6, 12);
    } else {
      body.setSize(14, 6).setOffset(8, 14);
    }
    body.setCollideWorldBounds(true);
    this.puppy = dogName === 'Sonny';
    this.label = scene.add
      .text(x, y - 24, dogName, { fontFamily: 'Baloo 2', fontSize: '22px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setScale(0.45)
      .setAlpha(0);
    this.modeTimer = Phaser.Math.Between(400, 2000);
    this.greetCooldown = Phaser.Math.Between(2000, 8000);
  }

  showLabel(v: boolean): void {
    this.label.setAlpha(Phaser.Math.Linear(this.label.alpha, v ? 1 : 0, 0.2));
  }

  /** Small happy hop, e.g. when talked to. */
  hop(): void {
    if (this.hopTween?.isPlaying()) return;
    this.hopTween = this.scene.tweens.add({ targets: this, y: this.y - 5, duration: 120, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
  }

  /** A few hearts float up. */
  hearts(n = 3): void {
    for (let i = 0; i < n; i++) {
      const h = this.scene.add.image(this.x + Phaser.Math.Between(-6, 6), this.y - 18, 'heart').setDepth(this.y + 2000).setScale(0.8).setAlpha(0);
      this.scene.tweens.add({
        targets: h,
        y: h.y - Phaser.Math.Between(14, 24),
        x: h.x + Phaser.Math.Between(-6, 6),
        alpha: { from: 1, to: 0 },
        scale: 1.1,
        delay: i * 160,
        duration: 1000,
        onComplete: () => h.destroy(),
      });
    }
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

  /** @param player when given, the dog sometimes trots over to say hi. */
  /** Hand control to a behavior system: walk somewhere, then hold a pose. */
  command(s: DogScript): void {
    this.scripted = { ...s, arrived: false };
    this.mode = 'scripted';
    this.stuckMs = 0;
    this.lastDist = Infinity;
  }

  // steering around the pool, umbrellas, furniture: if a dog stops getting closer, it sidesteps for a moment
  private stuckMs = 0;
  private lastDist = Infinity;
  private detour: { x: number; y: number; ms: number } | null = null;

  /** Is there a wall/prop at this point? */
  private blockedAt(x: number, y: number): boolean {
    const b = this.scene.physics.world.bounds;
    if (!b.contains(x, y)) return true;
    return this.scene.physics.overlapRect(x - 3, y - 3, 6, 6, false, true).length > 0;
  }

  /** Velocity toward (dx, dy) at speed sp, with a sidestep when blocked. */
  private steer(dx: number, dy: number, d: number, sp: number, dtMs: number): { vx: number; vy: number } {
    if (this.detour) {
      this.detour.ms -= dtMs;
      const dt = this.detour;
      if (dt.ms <= 0) this.detour = null;
      return { vx: dt.x * sp, vy: dt.y * sp };
    }
    if (d < this.lastDist - 0.25) this.stuckMs = 0;
    else this.stuckMs += dtMs;
    this.lastDist = d;
    if (this.stuckMs > 90) {
      this.stuckMs = 0;
      this.lastDist = Infinity;
      const ux = dx / d;
      const uy = dy / d;
      // try the two sideways directions (slightly forward), pick the one that is open
      const opts = [
        { x: -uy * 0.9 + ux * 0.3, y: ux * 0.9 + uy * 0.3 },
        { x: uy * 0.9 + ux * 0.3, y: -ux * 0.9 + uy * 0.3 },
      ];
      if (Math.random() < 0.5) opts.reverse();
      const open = opts.find((o) => !this.blockedAt(this.x + o.x * 14, this.y + o.y * 14)) ?? { x: -ux, y: -uy };
      const len = Math.hypot(open.x, open.y) || 1;
      this.detour = { x: open.x / len, y: open.y / len, ms: 460 };
      return { vx: this.detour.x * sp, vy: this.detour.y * sp };
    }
    return { vx: (dx / d) * sp, vy: (dy / d) * sp };
  }

  /** Back to wandering on its own. */
  release(): void {
    this.scripted = null;
    this.carried = false;
    this.mode = 'idle';
    this.modeTimer = Phaser.Math.Between(400, 1500);
  }

  isFree(): boolean {
    return !this.scripted && !this.carried && this.mode !== 'follow' && this.mode !== 'stay';
  }

  private runScript(dtMs: number): void {
    const sc = this.scripted!;
    const key = this.dogName;
    if (sc.x !== undefined && sc.y !== undefined && !sc.arrived) {
      const dx = sc.x - this.x;
      const dy = sc.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > (sc.near ?? 4)) {
        const sp = sc.speed ?? 80;
        const v = this.steer(dx, dy, d, sp, dtMs);
        this.setVelocity(v.vx, v.vy);
        if (Math.abs(v.vx) > 2) this.setFlipX(v.vx < 0);
        this.stepTimer += dtMs;
        if (this.stepTimer > (sp > 100 ? 55 : 95)) {
          this.stepTimer = 0;
          this.trot = (this.trot + 1) % 4;
        }
        this.setTexture(`dog-${key}-w${this.trot}`);
        return;
      }
      sc.arrived = true;
      this.setVelocity(0, 0);
      if (sc.face) this.faceToward(sc.face.x);
      const done = sc.done;
      sc.done = undefined;
      done?.();
      if (this.scripted !== sc) return;
    }
    this.setVelocity(0, 0);
    const pose = sc.pose ?? 'stand';
    if (pose === 'wag') this.setTexture(`dog-${key}-${this.wagOn ? 'wag' : 'stand'}`);
    else this.setTexture(`dog-${key}-${pose}`);
  }

  update(dtMs: number, freeze = false, player?: { x: number; y: number; moving?: boolean }): void {
    this.label.setPosition(this.x, this.y - 22);
    this.label.setDepth(this.y + 1000);
    this.setDepth(this.y);
    this.wagTimer -= dtMs;
    if (this.wagTimer <= 0) {
      this.wagTimer = 130;
      this.wagOn = !this.wagOn;
    }
    if (this.carried) {
      this.setVelocity(0, 0);
      this.setTexture(`dog-${this.dogName}-stand`);
      return;
    }
    if (this.scripted && !freeze) {
      this.runScript(dtMs);
      return;
    }
    if (freeze || this.mode === 'stay') {
      this.setVelocity(0, 0);
      if (this.mode === 'stay') this.setTexture(`dog-${this.dogName}-${this.wagOn && freeze ? 'wag' : 'sit'}`);
      else this.setTexture(`dog-${this.dogName}-${this.wagOn ? 'wag' : '0'}`);
      return;
    }

    if (player && this.mode !== 'follow' && this.mode !== 'scripted') {
      this.greetCooldown -= dtMs;
      const d = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
      if (this.greetCooldown <= 0 && d < 90 && d > 20 && this.mode !== 'greet') {
        this.mode = 'greet';
        this.modeTimer = 3500;
        this.greetCooldown = Phaser.Math.Between(14000, 26000);
      }
      if (this.mode === 'greet') {
        this.target.set(player.x + (this.x < player.x ? -28 : 28), player.y + 6);
      }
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
      if (this.mode === 'wander' || this.mode === 'greet' || this.mode === 'zoom') {
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const d = Math.hypot(dx, dy);
        const sp = this.mode === 'zoom' ? 120 : this.mode === 'greet' ? 60 : this.speed;
        if (d < 4) {
          if (this.mode === 'zoom' && --this.zoomLeft > 0) {
            const p = this.area.getRandomPoint();
            this.target.set(p.x, p.y);
          } else if (this.mode === 'greet') {
            // arrived: wag at her for a moment
            if (player) this.faceToward(player.x);
          } else this.pickMode('idle');
        } else {
          const v = this.steer(dx, dy, d, sp, dtMs);
          vx = v.vx;
          vy = v.vy;
        }
      }
    }

    this.setVelocity(vx, vy);
    const moving = Math.abs(vx) + Math.abs(vy) > 1;
    const key = this.dogName;
    if (moving) {
      if (Math.abs(vx) > 2) this.setFlipX(vx < 0);
      this.stepTimer += dtMs;
      if (this.stepTimer > (this.mode === 'zoom' ? 55 : 95)) {
        this.stepTimer = 0;
        this.step = this.step ? 0 : 1;
        this.trot = (this.trot + 1) % 4;
      }
      const tk = `dog-${key}-w${this.trot}`;
      this.setTexture(this.scene.textures.exists(tk) ? tk : `dog-${key}-${this.step}`);
    } else if (this.mode === 'sit') {
      this.setTexture(`dog-${key}-sit`);
    } else if (this.mode === 'sniff') {
      this.setTexture(`dog-${key}-sniff`);
    } else if (this.mode === 'lie') {
      this.setTexture(`dog-${key}-lie`);
    } else if (this.mode === 'greet' || (this.mode === 'idle' && this.modeTimer % 2000 < 900)) {
      this.setTexture(`dog-${key}-${this.wagOn ? 'wag' : '0'}`);
    } else {
      this.setTexture(`dog-${key}-0`);
    }
  }

  private pickMode(force?: Mode): void {
    const r = Math.random();
    let m: Mode;
    if (force) m = force;
    else if (this.puppy && r < 0.18) m = 'zoom';
    else if (r < 0.45) m = 'wander';
    else if (r < 0.62) m = 'idle';
    else if (r < 0.75) m = 'sniff';
    else if (r < 0.88) m = 'sit';
    else m = 'lie';
    this.mode = m;
    if (m === 'wander' || m === 'zoom') {
      const p = this.area.getRandomPoint();
      this.target.set(p.x, p.y);
      this.modeTimer = m === 'zoom' ? 7000 : 6000;
      this.zoomLeft = 4;
    } else if (m === 'idle') {
      this.modeTimer = Phaser.Math.Between(900, 2600);
      if (Math.random() < 0.4) this.hop();
    } else if (m === 'sniff') {
      this.modeTimer = Phaser.Math.Between(1200, 2600);
    } else if (m === 'lie') {
      this.modeTimer = Phaser.Math.Between(5000, 9000);
    } else {
      this.modeTimer = Phaser.Math.Between(2000, 4500);
    }
  }
}
