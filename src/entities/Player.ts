import Phaser from 'phaser';

export type Facing = 'down' | 'up' | 'left' | 'right';

/** How much the 16x24 pixel sprites are scaled in the world. */
export const PIXEL_SCALE = 1.25;

/** Walking character drawn from the elsie-/him- frame sets. Used for the player and the companion. */
export class Walker extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 'down';
  private stepTimer = 0;
  private stepIdx: 0 | 1 | 2 = 0;
  private walkFrame = 0;
  moving = false;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly prefix: string) {
    super(scene, x, y, `${prefix}-down-0`);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 0.94);
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.width === 16) {
      // pixel-art sprite (16x24): shown a little larger, with a body at the feet
      this.setScale(PIXEL_SCALE);
      body.setSize(8, 5).setOffset(4, 18);
    } else {
      body.setSize(10, 6).setOffset(5, 24);
    }
  }

  /** Update frame from a movement vector (not necessarily normalized). */
  animate(dx: number, dy: number, dtMs: number): void {
    this.moving = Math.abs(dx) + Math.abs(dy) > 0.01;
    if (this.moving) {
      if (Math.abs(dx) > Math.abs(dy) * 1.1) this.facing = dx < 0 ? 'left' : 'right';
      else this.facing = dy < 0 ? 'up' : 'down';
      this.stepTimer += dtMs;
      if (this.stepTimer > 130) {
        this.stepTimer = 0;
        this.stepIdx = this.stepIdx === 1 ? 2 : 1;
        this.walkFrame = (this.walkFrame + 1) % 4;
      }
    } else {
      this.stepIdx = 0;
      this.stepTimer = 0;
      this.walkFrame = 0;
    }
    const dir = this.facing === 'left' || this.facing === 'right' ? 'side' : this.facing;
    const walkKey = `${this.prefix}-${dir}-w${this.walkFrame}`;
    // pixel sheets have a 4-frame cycle (head bob + little legs); drawn sprites fall back to 3 frames
    if (this.moving && this.scene.textures.exists(walkKey)) this.setTexture(walkKey);
    else this.setTexture(`${this.prefix}-${dir}-${this.stepIdx}`);
    this.setFlipX(this.facing === 'left');
    this.setDepth(this.y);
  }
}

export class Player extends Walker {
  speed = 92;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'elsie');
    (this.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
  }

  drive(move: { x: number; y: number }, dtMs: number): void {
    this.setVelocity(move.x * this.speed, move.y * this.speed);
    this.animate(move.x, move.y, dtMs);
  }
}
