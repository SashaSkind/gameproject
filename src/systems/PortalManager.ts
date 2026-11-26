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

  refresh(): void {
    for (const p of this.portals) {
      if (p.chapterId === 'pogonip') p.setState(QuestManager.has('code1') ? 'open' : 'locked');
      else if (p.chapterId === 'ucsc' || p.chapterId === 'river' || p.chapterId === 'sugarbowl' || p.chapterId === 'yosemite' || p.chapterId === 'boise' || p.chapterId === 'oregon' || p.chapterId === 'montenegro' || p.chapterId === 'florida') {
        const mode = CONTENT.bonus[p.chapterId];
        p.setState(mode === 'open' || (mode === 'afterFinale' && QuestManager.has('finished')) ? 'open' : 'soon');
      } else p.setState('soon');
    }
  }

  interactables(): Interactable[] {
    return this.portals.map((p) => ({
      x: p.x,
      y: p.y,
      radius: 26,
      label: () => {
        const ch = CONTENT.chapters.find((c) => c.id === p.chapterId)!;
        if (p.state === 'open') return `Enter ${ch.title}`;
        if (p.state === 'locked') return `${ch.title} portal (locked)`;
        return `${ch.title}: coming soon`;
      },
      action: () => this.use(p),
    }));
  }

  async use(p: Portal): Promise<void> {
    const ch = CONTENT.chapters.find((c) => c.id === p.chapterId)!;
    if (p.state === 'soon') {
      Overlay.toast(`${ch.title} · ${ch.subtitle} · coming soon`);
      return;
    }
    if (p.state === 'locked') {
      const ok = await Overlay.codeEntry({
        title: CONTENT.code1Screen.title,
        prompt: CONTENT.code1Screen.prompt,
        clue: CONTENT.marchello.first[2],
        check: (c) => QuestManager.checkCode('code1', c),
      });
      if (!ok) return;
      QuestManager.set('code1');
      Sfx.chime();
      this.refresh();
      this.scene.cameras.main.flash(400, 180, 240, 255);
      Overlay.toast('The Pogonip portal is open!');
      return;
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
    const target = targets[p.chapterId] ?? 'Pogonip';
    this.scene.time.delayedCall(900, () => WorldManager.go(this.scene, target, {}, 700));
  }
}
