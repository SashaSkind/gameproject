import Phaser from 'phaser';

/**
 * Hold-to-throw helpers shared by the yard and Boise: the longer E is held, the further it flies.
 */
export const THROW_CHARGE_MS = 1100;

export function throwDistance(power: number): number {
  return 40 + power * 300;
}

/** Unit vector for a facing direction. */
export function facingVector(f: 'down' | 'up' | 'left' | 'right'): { x: number; y: number } {
  return f === 'left' ? { x: -1, y: 0 } : f === 'right' ? { x: 1, y: 0 } : f === 'up' ? { x: 0, y: -1 } : { x: 0, y: 1 };
}

/** Walk out along the throw and stop before walls, the pool or the edge of the world. */
export function landingSpot(scene: Phaser.Scene, from: { x: number; y: number }, dir: { x: number; y: number }, dist: number): { x: number; y: number } {
  const b = scene.physics.world.bounds;
  let last = { x: from.x, y: from.y };
  for (let d = 8; d <= dist; d += 6) {
    const x = from.x + dir.x * d;
    const y = from.y + dir.y * d;
    if (!b.contains(x, y) || x < b.x + 6 || x > b.right - 6 || y < b.y + 6 || y > b.bottom - 6) break;
    const hits = scene.physics.overlapRect(x - 3, y - 3, 6, 6, false, true);
    if (hits.length) break;
    last = { x, y };
  }
  return last;
}

/** Fly an image along an arc with a shadow underneath, then a little bounce. */
export function flyArc(scene: Phaser.Scene, img: Phaser.GameObjects.Image, to: { x: number; y: number }, power: number, onLand: () => void): void {
  const from = { x: img.x, y: img.y };
  const height = 16 + power * 46;
  const ms = 280 + power * 520;
  const shadow = scene.add.ellipse(from.x, from.y, 8, 3, 0x000000, 0.25).setDepth(img.depth - 1);
  const p = { t: 0 };
  img.setDepth(9000);
  scene.tweens.add({
    targets: p,
    t: 1,
    duration: ms,
    ease: 'Sine.easeOut',
    onUpdate: () => {
      const gx = Phaser.Math.Linear(from.x, to.x, p.t);
      const gy = Phaser.Math.Linear(from.y, to.y, p.t);
      shadow.setPosition(gx, gy);
      img.setPosition(gx, gy - Math.sin(p.t * Math.PI) * height);
      img.setAngle(p.t * 540);
    },
    onComplete: () => {
      shadow.destroy();
      img.setAngle(0).setDepth(to.y);
      scene.tweens.add({ targets: img, y: to.y - 5, duration: 110, yoyo: true, ease: 'Quad.easeOut', onComplete: () => onLand() });
    },
  });
}

/**
 * Hold-to-throw for something in hand. Picking up and throwing are separate presses:
 * after a pickup the E key has to come up first, so she can walk somewhere else, then hold E to throw.
 */
export class ThrowControl {
  charge = -1;
  private armed = false;

  /** Call when something is picked up. */
  reset(): void {
    this.charge = -1;
    this.armed = false;
  }

  /**
   * Call every frame while holding something. Returns the throw power (0.12..1) on release, else null.
   * `down` is whether E (or the touch E button) is held right now.
   */
  update(dt: number, down: boolean, onMeter: (p: number | null) => void): number | null {
    if (!this.armed) {
      if (!down) this.armed = true;
      return null;
    }
    if (down) {
      this.charge = this.charge < 0 ? 0 : Math.min(1, this.charge + dt / THROW_CHARGE_MS);
      onMeter(this.charge);
      return null;
    }
    if (this.charge >= 0) {
      const power = Math.max(0.12, this.charge);
      this.charge = -1;
      onMeter(null);
      return power;
    }
    return null;
  }

  /** Stop charging (e.g. the toy was put down). */
  cancel(onMeter: (p: number | null) => void): void {
    if (this.charge >= 0) onMeter(null);
    this.charge = -1;
  }
}
