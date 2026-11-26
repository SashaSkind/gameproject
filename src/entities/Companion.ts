import Phaser from 'phaser';
import { Walker } from './Player';

/**
 * Walks beside the player by following her breadcrumb trail.
 * Slightly slower than the player, so running ahead opens a gap.
 */
export class Companion extends Walker {
  private trail: Phaser.Math.Vector2[] = [];
  speed = 84;
  /** How far behind (along the trail) he tries to stay. */
  followGap = 16;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'him');
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }

  /** Teleport (e.g. after a cutscene) and forget the old trail. */
  warp(x: number, y: number): void {
    this.setPosition(x, y);
    this.trail = [];
  }

  follow(target: Phaser.GameObjects.Components.Transform, dtMs: number): void {
    const last = this.trail[this.trail.length - 1];
    if (!last || Phaser.Math.Distance.Between(last.x, last.y, target.x, target.y) > 3) {
      this.trail.push(new Phaser.Math.Vector2(target.x, target.y));
      if (this.trail.length > 400) this.trail.shift();
    }
    // Pick the trail point roughly followGap behind the player.
    let goal: Phaser.Math.Vector2 | null = null;
    let acc = 0;
    for (let i = this.trail.length - 1; i > 0; i--) {
      acc += Phaser.Math.Distance.BetweenPoints(this.trail[i], this.trail[i - 1]);
      if (acc >= this.followGap) {
        goal = this.trail[i - 1];
        break;
      }
    }
    // Side-by-side offset, so they walk arm in arm rather than single file.
    const dx = goal ? goal.x - this.x : 0;
    const dy = goal ? goal.y - this.y : 0;
    const d = Math.hypot(dx, dy);
    if (goal && d > 2) {
      const step = Math.min(d, (this.speed * dtMs) / 1000);
      this.x += (dx / d) * step;
      this.y += (dy / d) * step;
      this.animate(dx, dy, dtMs);
      // Drop trail points he has passed.
      const idx = this.trail.indexOf(goal);
      if (idx > 2) this.trail.splice(0, idx - 2);
    } else {
      this.animate(0, 0, dtMs);
      this.facing = target.x < this.x ? 'left' : 'right';
      this.setFlipX(this.facing === 'left');
      this.setTexture('him-side-0');
    }
  }

  distanceTo(t: { x: number; y: number }): number {
    return Phaser.Math.Distance.Between(this.x, this.y, t.x, t.y);
  }
}
