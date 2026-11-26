import Phaser from 'phaser';
import { makeTextures, PIXEL_PEOPLE } from '../art/textures';
import { Overlay } from '../ui/Overlay';
import { SaveManager } from '../systems/SaveManager';
import { Sfx } from '../systems/Sfx';
import { OBJECT_SPRITES } from '../systems/ObjectManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const name of OBJECT_SPRITES) this.load.image(`obj-${name}`, `assets/obj/${name}.png`);
    for (const p of PIXEL_PEOPLE) this.load.image(`sheet-${p}`, `assets/sprites/sheet_${p}.png`);
    this.load.image('sheet-dogs', 'assets/sprites/sheet_dogs.png');
    for (const name of ['ground', 'tree-big', 'tree-mid', 'bush', 'umbrella', 'lounger', 'patio-set', 'car', 'shed', 'gate', 'gate-open', 'bowl', 'ball', 'shrine-open', 'shrine-locked', 'shrine-soon', 'garage-floor', 'garage-roof', 'kia', 'clue-stone', 'hint-note']) {
      this.load.image(`yard-${name}`, `assets/yard/${name}.png`);
    }
    this.load.image('finale-ground', 'assets/finale/ground.png');
    this.load.image('river-ground', 'assets/river/ground.png');
    this.load.image('river-boat', 'assets/river/boat.png');
    for (const n of ['ground', 'goat', 'summit-box']) this.load.image(`mne-${n}`, `assets/montenegro/${n}.png`);
    for (const n of ['ground', 'eyes', 'tail', 'gator', 'heron', 'turtle']) this.load.image(`fl-${n}`, `assets/florida/${n}.png`);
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
