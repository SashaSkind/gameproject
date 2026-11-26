import Phaser from 'phaser';
import { Overlay } from '../ui/Overlay';
import { Sfx } from './Sfx';

export type SceneKey = 'Backyard' | 'Pogonip' | 'CreekFinale' | 'Ucsc' | 'River' | 'SugarBowl' | 'Yosemite' | 'Boise' | 'Range' | 'Oregon' | 'Montenegro' | 'Florida' | 'Manatees';

/** Scene transitions with a fade, and shared camera setup. */
export const WorldManager = {
  busy: false,

  go(from: Phaser.Scene, to: SceneKey, data: object = {}, ms = 700): void {
    if (this.busy) return;
    this.busy = true;
    Overlay.setPrompt(null);
    Overlay.clearBubbles();
    Overlay.setObjective(null);
    from.cameras.main.fadeOut(ms, 0, 0, 0);
    from.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      Sfx.stopAll();
      this.busy = false;
      Overlay.setObjective(null);
      Overlay.setPrompt(null);
      from.scene.start(to, data);
    });
  },

  /** Zoom so roughly `worldRows` world pixels fit vertically. */
  zoomFor(scene: Phaser.Scene, worldRows = 300): number {
    const h = scene.scale.height;
    const w = scene.scale.width;
    const z = Math.min(h / worldRows, w / (worldRows * 1.2));
    return Phaser.Math.Clamp(Math.round(z * 4) / 4, 1.5, 4);
  },

  /** Keep the camera zoom sensible on window resize. */
  bindZoom(scene: Phaser.Scene, worldRows = 300): void {
    const apply = () => scene.cameras.main.setZoom(this.zoomFor(scene, worldRows));
    apply();
    scene.scale.on('resize', apply);
    scene.events.once('shutdown', () => scene.scale.off('resize', apply));
  },

  /** World point to CSS pixel position (for HTML bubbles). */
  toScreen(scene: Phaser.Scene, x: number, y: number): { x: number; y: number } {
    const cam = scene.cameras.main;
    const v = cam.worldView;
    const canvas = scene.game.canvas.getBoundingClientRect();
    const sx = canvas.width / scene.scale.width;
    return { x: canvas.left + (x - v.x) * cam.zoom * sx, y: canvas.top + (y - v.y) * cam.zoom * sx };
  },
};
