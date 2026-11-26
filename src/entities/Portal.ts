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

  constructor(scene: Phaser.Scene, x: number, y: number, readonly chapterId: string, title: string) {
    super(scene, x, y);
    const ring = scene.add.image(0, 0, 'portal-ring').setOrigin(0.5, 0.65);
    this.glow = scene.add.image(0, -6, 'glow').setScale(3.2, 2).setAlpha(0.5);
    this.swirl = scene.add.image(0, -7, 'portal-swirl').setScale(0.55, 0.32);
    this.lock = scene.add.image(0, -24, 'lock').setScale(0.9);
    this.nameText = scene.add
      .text(0, 16, title, { fontFamily: 'Baloo 2', fontSize: '26px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 6, align: 'center' })
      .setOrigin(0.5, 0)
      .setScale(0.5);
    this.add([this.glow, ring, this.swirl, this.lock, this.nameText]);
    if (scene.textures.exists(`emblem-${chapterId}`)) {
      this.emblem = scene.add.image(0, -24, `emblem-${chapterId}`).setScale(0.9);
      this.add(this.emblem);
      scene.tweens.add({ targets: this.emblem, y: -28, duration: 1300 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    scene.add.existing(this);
    this.addToUpdateList();
    this.setDepth(y);
    scene.tweens.add({ targets: this.lock, y: -27, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  setState(s: PortalState): this {
    this.state = s;
    const c = COLORS[s];
    this.swirl.setTint(c);
    this.glow.setTint(c);
    this.glow.setAlpha(s === 'open' ? 0.85 : s === 'locked' ? 0.55 : 0.22);
    this.swirl.setAlpha(s === 'soon' ? 0.35 : 1);
    this.lock.setVisible(s === 'locked');
    this.emblem?.setVisible(s !== 'locked').setAlpha(s === 'soon' ? 0.85 : 1);
    this.nameText.setAlpha(s === 'soon' ? 0.75 : 1);
    return this;
  }

  preUpdate(_t: number, dt: number): void {
    const speed = this.state === 'open' ? 0.006 : this.state === 'locked' ? 0.002 : 0.0006;
    this.swirl.rotation += dt * speed;
    if (this.state === 'open') this.glow.setScale(3.2 + Math.sin(this.scene.time.now / 300) * 0.25, 2);
  }
}
