import Phaser from 'phaser';
import { CONTENT } from '../config/content';
import { Portal } from '../entities/Portal';
import type { Interactable } from '../entities/Interactable';
import { QuestManager } from './QuestManager';
import { Overlay } from '../ui/Overlay';
import { Sfx } from './Sfx';
import { WorldManager, type SceneKey } from './WorldManager';

/** Builds the chapter portals in the hub and handles using them. */
export class PortalManager {
  portals: Portal[] = [];

  constructor(
    private scene: Phaser.Scene,
    positions: Record<string, { x: number; y: number }>,
    private getPlayer: () => Phaser.Physics.Arcade.Sprite,
  ) {
    for (const ch of CONTENT.chapters) {
      const p = positions[ch.id];
      if (!p) continue;
      const portal = new Portal(scene, p.x, p.y, ch.id, ch.title, ch.when);
      this.portals.push(portal);
    }
    this.refresh();
  }

  get(id: string): Portal | undefined {
    return this.portals.find((p) => p.chapterId === id);
  }

  /** A portal is on the map only once its code has been entered. */
  refresh(): void {
    for (const p of this.portals) {
      const open = QuestManager.isOpen(p.chapterId);
      p.setState(open ? 'open' : 'soon');
      p.setVisible(open);
    }
  }

  interactables(): Interactable[] {
    return this.portals.map((p) => ({
      x: p.x,
      y: p.y,
      radius: 26,
      label: () => {
        if (!p.visible) return null;
        const ch = CONTENT.chapters.find((c) => c.id === p.chapterId)!;
        return p.state === 'open' ? `Enter ${ch.title}` : null;
      },
      action: () => this.use(p),
    }));
  }

  async use(p: Portal): Promise<void> {
    if (p.state !== 'open' || !p.visible) return;
    // after Boise is won, its portal can also take you straight to the range to compete for the high score
    let data: object = {};
    let target: SceneKey | null = null;
    if (p.chapterId === 'boise' && QuestManager.isDone('boise')) {
      const pick = await Overlay.choice('Boise', ['Play Boise again', 'The shooting range: beat the high score', 'Not now']);
      if (pick === 2) return;
      if (pick === 1) {
        target = 'Range';
        data = { mode: 'compete' };
      }
    }
    // Elsie spins down into the swirl.
    const pl = this.getPlayer();
    pl.setVelocity(0, 0);
    (pl.body as Phaser.Physics.Arcade.Body).enable = false;
    Sfx.chime();
    this.scene.tweens.add({ targets: pl, x: p.x, y: p.y - 4, duration: 350, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: pl, angle: 720, scale: 0.1, alpha: 0.2, delay: 300, duration: 900, ease: 'Quad.easeIn' });
    this.scene.time.delayedCall(700, () => this.scene.cameras.main.flash(500, 200, 240, 255));
    const targets: Record<string, SceneKey> = { ucsc: 'Ucsc', river: 'River', sugarbowl: 'SugarBowl', yosemite: 'Yosemite', boise: 'Boise', oregon: 'Oregon', montenegro: 'Montenegro', florida: 'Florida', pogonip: 'Pogonip' };
    const to = target ?? targets[p.chapterId] ?? 'Pogonip';
    this.scene.time.delayedCall(900, () => WorldManager.go(this.scene, to, data, 700));
  }
}
