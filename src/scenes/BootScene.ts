import Phaser from 'phaser';
import { makeTextures } from '../art/textures';
import { Overlay } from '../ui/Overlay';
import { SaveManager } from '../systems/SaveManager';
import { Sfx } from '../systems/Sfx';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  async create(): Promise<void> {
    makeTextures(this);
    const sprite = (key: string) => {
      const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
      return src.toDataURL ? src.toDataURL() : '';
    };
    Overlay.titleSprites = ['elsie-down-0', 'dog-Marchello-wag', 'dog-Sonny-wag', 'dog-Nola-wag', 'dog-June-wag'].map(sprite).filter(Boolean);
    // Wait for fonts so text renders in the right face.
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    } catch {
      /* ignore */
    }
    const loading = document.getElementById('loading');
    loading?.classList.add('gone');
    setTimeout(() => loading?.remove(), 600);
    // Show the backyard behind the title screen.
    this.scene.start('Backyard', { title: true, hasProgress: SaveManager.hasProgress() });
  }
}

export async function showTitle(hasProgress: boolean): Promise<void> {
  await Overlay.title(hasProgress);
  Sfx.unlock();
}
