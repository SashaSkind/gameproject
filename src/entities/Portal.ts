import Phaser from 'phaser';

export type PortalState = 'open' | 'locked' | 'soon';

const COLORS: Record<PortalState, number> = {
  open: 0x8fe3ff,
  locked: 0xc9a6ff,
  soon: 0xb7b0c8,
};

/** A chapter portal: stone ring, swirling center, name plate. */
export class Portal extends Phaser.GameObjects.Container {
  private swirl: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private lock: Phaser.GameObjects.Image;
  private nameText: Phaser.GameObjects.Text;
  private emblem: Phaser.GameObjects.Image | null = null;
  state: PortalState = 'soon';

  private shrine: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly chapterId: string, title: string, when = '') {
    super(scene, x, y);
    // A small stone shrine: mossy when coming soon, a purple glow with a padlock when locked, glowing blue when open.
    this.glow = scene.add.image(0, -16, 'glow').setScale(2.6, 3.2).setAlpha(0.5);
    this.shrine = scene.add.image(0, 6, 'yard-shrine-soon').setOrigin(0.5, 1);
    this.swirl = scene.add.image(0, -14, 'glow').setScale(0.7, 1.1).setAlpha(0);
    this.lock = scene.add.image(0, -50, 'lock').setScale(0.8).setVisible(false);
    this.nameText = scene.add
      .text(0, 8, title, { fontFamily: 'Baloo 2', fontSize: '26px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 6, align: 'center' })
      .setOrigin(0.5, 0)
      .setScale(0.5);
    this.add([this.glow, this.shrine, this.swirl, this.lock, this.nameText]);
    if (when) {
      this.add(
        scene.add
          .text(0, 22, when, { fontFamily: 'Baloo 2', fontSize: '20px', color: '#fff3c4', stroke: '#2b2118', strokeThickness: 5 })
          .setOrigin(0.5, 0)
          .setScale(0.45),
      );
    }
    if (scene.textures.exists(`emblem-${chapterId}`)) {
      this.emblem = scene.add.image(0, -50, `emblem-${chapterId}`).setScale(0.85);
      this.add(this.emblem);
      scene.tweens.add({ targets: this.emblem, y: -53, duration: 1300 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    scene.add.existing(this);
    this.addToUpdateList();
    this.setDepth(y);
  }

  setState(s: PortalState): this {
    this.state = s;
    this.shrine.setTexture(`yard-shrine-${s}`);
    const c = COLORS[s];
    this.glow.setTint(c).setAlpha(s === 'open' ? 0.7 : s === 'locked' ? 0.35 : 0);
    this.swirl.setTint(0xffffff).setAlpha(s === 'open' ? 0.5 : 0);
    this.emblem?.setVisible(true).setAlpha(s === 'soon' ? 0.8 : 1);
    this.nameText.setAlpha(s === 'soon' ? 0.8 : 1);
    return this;
  }

  /** Rise out of the ground with a flash (when its code is entered). */
  appear(): void {
    this.setVisible(true).setScale(0.2).setAlpha(0);
    this.scene.tweens.add({ targets: this, scale: 1, alpha: 1, duration: 900, ease: 'Back.easeOut' });
    const ring = this.scene.add.image(this.x, this.y - 16, 'glow').setTint(0x8fe3ff).setScale(1).setDepth(this.depth + 1);
    this.scene.tweens.add({ targets: ring, scale: 7, alpha: 0, duration: 1100, onComplete: () => ring.destroy() });
  }

  preUpdate(): void {
    if (this.state === 'open') {
      const t = this.scene.time.now;
      this.glow.setScale(2.6 + Math.sin(t / 300) * 0.25, 3.2 + Math.sin(t / 300) * 0.25);
      this.swirl.setAlpha(0.35 + Math.sin(t / 220) * 0.2);
    }
  }
}
