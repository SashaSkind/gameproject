import Phaser from 'phaser';
import { Walker } from './Player';

/**
 * Walks arm in arm beside the player. When he falls behind (e.g. stopping to look at the stars)
 * he catches up along her breadcrumb trail so he never cuts through the trees.
 */
export class Companion extends Walker {
  private trail: Phaser.Math.Vector2[] = [];
  /** How far along her trail he has got. It only moves forward, so a path that doubles back can't loop him. */
  private cursor = 0;
  private dir = new Phaser.Math.Vector2(1, 0);
  private lastTarget = new Phaser.Math.Vector2();
  speed = 86;
  /** Which side of her he walks on (1 = her left). */
  side = 1;
  /** Standing still, looking up. */
  stargazing = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'him');
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  /** Teleport (e.g. after a cutscene) and forget the old trail. */
  warp(x: number, y: number): void {
    this.setPosition(x, y);
    this.trail = [];
    this.cursor = 0;
  }

  follow(target: { x: number; y: number }, dtMs: number): void {
    const last = this.trail[this.trail.length - 1];
    if (!last || Phaser.Math.Distance.Between(last.x, last.y, target.x, target.y) > 3) {
      this.trail.push(new Phaser.Math.Vector2(target.x, target.y));
      if (this.trail.length > 600) {
        this.trail.shift();
        this.cursor = Math.max(0, this.cursor - 1);
      }
    }
    const mdx = target.x - this.lastTarget.x;
    const mdy = target.y - this.lastTarget.y;
    const md = Math.hypot(mdx, mdy);
    if (md > 0.3 && md < 20) {
      this.dir.lerp(new Phaser.Math.Vector2(mdx / md, mdy / md), 0.08).normalize();
    }
    this.lastTarget.set(target.x, target.y);

    if (this.stargazing) {
      this.animate(0, 0, dtMs);
      this.setTexture('him-up-0');
      this.setFlipX(false);
      return;
    }

    const far = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y) > 30;
    let gx: number;
    let gy: number;
    if (far) {
      // Catch up along her trail.
      gx = target.x;
      gy = target.y;
      const nearest = this.nearestTrailIndex();
      if (nearest >= 0 && nearest < this.trail.length - 1) {
        const p = this.trail[Math.min(this.trail.length - 1, nearest + 3)];
        gx = p.x;
        gy = p.y;
      }
    } else {
      // Beside her, arm in arm.
      gx = target.x + this.dir.y * 11 * this.side - this.dir.x * 2;
      gy = target.y - this.dir.x * 11 * this.side - this.dir.y * 2 + 1;
    }
    const dx = gx - this.x;
    const dy = gy - this.y;
    const d = Math.hypot(dx, dy);
    if (d > 1.2) {
      const sp = Math.min(this.speed, 20 + d * 6);
      const step = Math.min(d, (sp * dtMs) / 1000);
      this.x += (dx / d) * step;
      this.y += (dy / d) * step;
      if (d > 3) this.animate(dx, dy, dtMs);
      else this.animate(this.dir.x * 0.01, this.dir.y * 0.01, dtMs);
    } else {
      this.animate(0, 0, dtMs);
    }
  }

  private nearestTrailIndex(): number {
    let best = -1;
    let bd = Infinity;
    // only look at the part of her trail he hasn't walked yet (plus a little slack)
    for (let i = Math.max(0, this.cursor - 3); i < this.trail.length; i++) {
      const d = Phaser.Math.Distance.Between(this.x, this.y, this.trail[i].x, this.trail[i].y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best > this.cursor) this.cursor = best;
    return best;
  }

  distanceTo(t: { x: number; y: number }): number {
    return Phaser.Math.Distance.Between(this.x, this.y, t.x, t.y);
  }
}
