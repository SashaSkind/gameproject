import Phaser from 'phaser';

export interface Light {
  x: number;
  y: number;
  r: number;
}

/**
 * Black overlay with soft circular holes around lights (world coordinates).
 * Works with camera zoom: the render texture covers exactly the camera's world view.
 */
export class DarkOverlay {
  private rt: Phaser.GameObjects.RenderTexture;
  private brush: Phaser.GameObjects.Image;
  private warm: Phaser.GameObjects.Image;
  alpha = 1;
  color = 0x03050b;

  constructor(private scene: Phaser.Scene, depth = 5000) {
    const cam = scene.cameras.main;
    this.rt = scene.add.renderTexture(0, 0, Math.ceil(cam.width / cam.zoom) + 4, Math.ceil(cam.height / cam.zoom) + 4);
    this.rt.setOrigin(0.5).setScrollFactor(0).setDepth(depth);
    this.brush = scene.make.image({ key: 'light', add: false });
    this.warm = scene.add.image(0, 0, 'warm').setDepth(depth - 1).setBlendMode(Phaser.BlendModes.ADD);
    this.layout();
    scene.scale.on('resize', this.layout, this);
    scene.events.once('shutdown', () => scene.scale.off('resize', this.layout, this));
  }

  private layout(): void {
    const cam = this.scene.cameras.main;
    const w = Math.ceil(cam.width / cam.zoom) + 4;
    const h = Math.ceil(cam.height / cam.zoom) + 4;
    if (this.rt.width !== w || this.rt.height !== h) this.rt.resize(w, h);
    this.rt.setPosition(cam.width / 2, cam.height / 2);
  }

  setVisible(v: boolean): void {
    this.rt.setVisible(v);
    this.warm.setVisible(v);
  }

  update(lights: Light[]): void {
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const ox = view.x - 2;
    const oy = view.y - 2;
    this.rt.clear();
    this.rt.fill(this.color, this.alpha);
    for (const l of lights) {
      if (l.r <= 0) continue;
      this.brush.setScale((l.r * 2) / 256);
      this.rt.erase(this.brush, l.x - ox, l.y - oy);
    }
    const main = lights[0];
    if (main) {
      this.warm.setPosition(main.x, main.y).setScale((main.r * 2.2) / 256);
    }
  }

  destroy(): void {
    this.rt.destroy();
    this.brush.destroy();
    this.warm.destroy();
  }
}
