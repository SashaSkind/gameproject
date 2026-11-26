import Phaser from 'phaser';
import { ITEMS, LETTERS, OBJECTS, STAR_LETTER, type ObjDef } from '../config/objects';
import type { Interactable } from '../entities/Interactable';
import { InventoryManager } from './InventoryManager';
import { SaveManager } from './SaveManager';
import { Sfx } from './Sfx';
import { Overlay } from '../ui/Overlay';

/** Every object asset in public/assets/obj; loaded once by the boot scene. */
export const OBJECT_SPRITES = [
  'bottle', 'chest', 'chest-open', 'crate', 'dig', 'door', 'door-open', 'envelope', 'hole', 'key', 'key-silver', 'leaves',
  'lever-off', 'lever-on', 'lockbox', 'lockbox-open', 'mailbox', 'mailbox-open', 'mat', 'note', 'photo', 'plate', 'plate-down',
  'pot', 'rock', 'shovel', 'sign', 'sparkle', 'star', 'treat',
  'toy-rope', 'toy-duck', 'toy-chicken', 'sweater', 'sweater-dirty', 'ball', 'poop', 'stink', 'sink', 'treatbox', 'treats', 'bridge', 'dogbed', 'suds',
];

const DEFAULT_SPRITE: Record<string, string> = {
  read: 'sign', photo: 'photo', pickup: 'note', lift: 'rock', search: 'leaves', dig: 'dig', chest: 'chest', lockbox: 'lockbox',
  mailbox: 'mailbox', door: 'door', lever: 'lever-off', crate: 'crate', plate: 'plate',
};
const DONE_SPRITE: Record<string, string> = {
  dig: 'hole', chest: 'chest-open', lockbox: 'lockbox-open', mailbox: 'mailbox-open', door: 'door-open', lever: 'lever-on', plate: 'plate-down',
};
const DEFAULT_LABEL: Record<string, string> = {
  read: 'Read', photo: 'Look', pickup: 'Pick it up', lift: 'Lift it', search: 'Search', dig: 'Dig', chest: 'Open the chest',
  lockbox: 'Try the lock', mailbox: 'Open the mailbox', door: 'Open the door', lever: 'Pull the lever',
};

export const STAR_TOTAL = OBJECTS.reduce((n, o) => n + (o.gives?.filter((g) => g === 'star').length ?? 0), 0);

interface Live {
  def: ObjDef;
  img: Phaser.GameObjects.Image;
  zone?: Phaser.GameObjects.Zone;
  x: number;
  y: number;
}

/**
 * Places the scene's objects from the config, shows/hides hidden ones, runs their interactions,
 * handles crate pushing and pressure plates, and saves every state change.
 */
export class ObjectManager {
  private live: Live[] = [];
  private pushCooldown = 0;

  constructor(
    private scene: Phaser.Scene,
    sceneKey: ObjDef['scene'],
    private player: Phaser.Physics.Arcade.Sprite,
    solids: Phaser.Physics.Arcade.StaticGroup | null,
    anchors: Record<string, { x: number; y: number }> = {},
  ) {
    for (const def of OBJECTS.filter((o) => o.scene === sceneKey)) {
      const base = def.at ? anchors[def.at] : { x: 0, y: 0 };
      if (!base) continue;
      let x = base.x + (def.x ?? 0);
      let y = base.y + (def.y ?? 0);
      const saved = SaveManager.get().crates[def.id];
      if (def.kind === 'crate' && saved) [x, y] = saved;
      const key = this.spriteFor(def);
      const img = scene.add.image(x, y, `obj-${key}`).setOrigin(0.5, 0.85).setDepth(def.kind === 'plate' || def.kind === 'dig' ? y - 40 : y);
      const l: Live = { def, img, x, y };
      if (def.kind === 'crate' && solids) {
        const z = scene.add.zone(x, y - 4, 14, 10);
        scene.physics.add.existing(z, true);
        solids.add(z);
        l.zone = z;
      }
      this.live.push(l);
      // done lift/search objects stay moved aside
      if (this.isDone(def) && (def.kind === 'lift' || def.kind === 'search')) this.setAside(l, false);
      if (def.kind === 'pickup' && this.isDone(def)) img.setVisible(false);
    }
    this.refreshVisibility(false);
    Overlay.refreshStars();
  }

  private state(id: string): string | undefined {
    return SaveManager.get().objects[id];
  }

  private isDone(def: ObjDef): boolean {
    return this.state(def.id) === 'done';
  }

  private setState(def: ObjDef, s: string): void {
    SaveManager.get().objects[def.id] = s;
    SaveManager.save();
  }

  private spriteFor(def: ObjDef): string {
    if (this.isDone(def) && DONE_SPRITE[def.kind]) return DONE_SPRITE[def.kind];
    return def.sprite ?? DEFAULT_SPRITE[def.kind] ?? 'note';
  }

  private visible(l: Live): boolean {
    if (l.def.kind === 'pickup' && this.isDone(l.def)) return false;
    if (!l.def.hiddenUnder) return true;
    return this.state(l.def.hiddenUnder) === 'done';
  }

  /** Show hidden objects whose parent is now done, with a little pop and sparkle. */
  private refreshVisibility(animate: boolean): void {
    for (const l of this.live) {
      const v = this.visible(l);
      if (v && !l.img.visible && animate) {
        l.img.setVisible(true).setScale(0.2);
        this.scene.tweens.add({ targets: l.img, scale: 1, duration: 320, ease: 'Back.easeOut' });
        this.sparkle(l.x, l.y - 6);
      } else l.img.setVisible(v);
    }
  }

  private sparkle(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const s = this.scene.add.image(x, y, 'obj-sparkle').setDepth(9000).setScale(0.8);
      const a = (i / 6) * Math.PI * 2;
      this.scene.tweens.add({ targets: s, x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 12, alpha: 0, scale: 0.3, duration: 600, onComplete: () => s.destroy() });
    }
  }

  private setAside(l: Live, animate: boolean): void {
    const dx = l.def.kind === 'lift' ? 14 : 0;
    const dy = l.def.kind === 'lift' ? -4 : 0;
    if (animate) {
      this.scene.tweens.add({ targets: l.img, y: l.y - 14, duration: 180, ease: 'Quad.easeOut', yoyo: false, onComplete: () => {
        this.scene.tweens.add({ targets: l.img, x: l.x + dx, y: l.y + dy, angle: l.def.kind === 'lift' ? 18 : 0, duration: 220, ease: 'Quad.easeIn' });
      } });
    } else l.img.setPosition(l.x + dx, l.y + dy).setAngle(l.def.kind === 'lift' ? 18 : 0);
    l.img.setDepth(l.y + 2);
    if (l.def.kind === 'search') l.img.setAlpha(0.55);
  }

  interactables(): Interactable[] {
    return this.live
      .filter((l) => l.def.kind !== 'crate')
      .map((l) => ({
        get x() {
          return l.x;
        },
        get y() {
          return l.y;
        },
        radius: l.def.kind === 'door' || l.def.kind === 'chest' || l.def.kind === 'mailbox' ? 32 : 26,
        label: () => this.labelFor(l),
        action: () => this.use(l),
      }));
  }

  private labelFor(l: Live): string | null {
    const d = l.def;
    if (!this.visible(l)) return null;
    const done = this.isDone(d);
    if (d.kind === 'plate') return done ? null : d.label ?? 'A stone plate';
    if (done) {
      if (d.kind === 'read' || d.kind === 'photo') return d.label ?? DEFAULT_LABEL[d.kind];
      if ((d.kind === 'chest' || d.kind === 'lockbox' || d.kind === 'mailbox') && d.letter) return 'Read it again';
      return null;
    }
    if (d.requires && !InventoryManager.has(d.requires)) return d.label ?? DEFAULT_LABEL[d.kind];
    if (d.requires && ITEMS[d.requires]) return `Use the ${ITEMS[d.requires].name.toLowerCase()}`;
    return d.label ?? DEFAULT_LABEL[d.kind] ?? 'Look';
  }

  private async use(l: Live): Promise<void> {
    const d = l.def;
    const done = this.isDone(d);
    this.player.setVelocity(0, 0);

    if (d.kind === 'plate') {
      Overlay.toast(d.label ?? 'A stone plate. Something heavy could press it.', 2500);
      return;
    }
    if (done) {
      if (d.letter) await this.showLetter(d.letter);
      return;
    }
    if (d.requires && !InventoryManager.has(d.requires)) {
      Sfx.knock();
      this.scene.tweens.add({ targets: l.img, x: l.x + 2, duration: 50, yoyo: true, repeat: 2 });
      await Overlay.dialogue([d.lockedText ?? `It's locked. Maybe something nearby helps.`]);
      return;
    }

    switch (d.kind) {
      case 'read':
      case 'photo':
        this.setState(d, 'done');
        if (d.letter) await this.showLetter(d.letter);
        break;
      case 'pickup':
        this.setState(d, 'done');
        Sfx.chime();
        this.scene.tweens.add({ targets: l.img, y: l.y - 16, alpha: 0, duration: 300, onComplete: () => l.img.setVisible(false).setAlpha(1).setPosition(l.x, l.y) });
        await this.give(d);
        if (d.letter) await this.showLetter(d.letter);
        break;
      case 'lift':
      case 'search':
        this.setState(d, 'done');
        Sfx.rustle(0, 0.4);
        if (d.kind === 'search') this.scene.tweens.add({ targets: l.img, x: l.x + 2, duration: 60, yoyo: true, repeat: 3 });
        this.setAside(l, true);
        this.scene.time.delayedCall(420, () => this.refreshVisibility(true));
        if (!this.live.some((c) => c.def.hiddenUnder === d.id)) this.scene.time.delayedCall(500, () => Overlay.toast('Nothing under there.', 1800));
        break;
      case 'dig':
        this.setState(d, 'done');
        Sfx.rustle(0, 0.6);
        this.scene.cameras.main.shake(140, 0.003);
        l.img.setTexture('obj-hole');
        this.scene.time.delayedCall(300, () => this.refreshVisibility(true));
        break;
      case 'door':
      case 'chest':
      case 'mailbox':
        if (d.requires && d.consume) InventoryManager.remove(d.requires);
        this.setState(d, 'done');
        Sfx.chime();
        l.img.setTexture(`obj-${DONE_SPRITE[d.kind]}`);
        this.scene.tweens.add({ targets: l.img, scaleY: 1.1, duration: 90, yoyo: true });
        this.scene.time.delayedCall(300, () => this.refreshVisibility(true));
        await this.give(d);
        if (d.letter) await this.showLetter(d.letter);
        break;
      case 'lockbox': {
        const ok = await Overlay.combo('Lock box', (d.code ?? '0000').length, (c) => c === d.code);
        if (!ok) return;
        this.setState(d, 'done');
        l.img.setTexture('obj-lockbox-open');
        Sfx.chime();
        this.scene.time.delayedCall(300, () => this.refreshVisibility(true));
        await this.give(d);
        if (d.letter) await this.showLetter(d.letter);
        break;
      }
      case 'lever':
        this.setState(d, 'done');
        Sfx.knock();
        l.img.setTexture('obj-lever-on');
        this.scene.time.delayedCall(250, () => this.refreshVisibility(true));
        break;
    }
  }

  private async give(d: ObjDef): Promise<void> {
    for (const g of d.gives ?? []) {
      const it = ITEMS[g];
      if (!it) continue;
      if (it.collectible) {
        InventoryManager.addCount(g);
        // stars: the balance can be spent in the star shop; `starFound` counts the hidden ones found
        const n = g === 'star' ? InventoryManager.addCount('starFound') : InventoryManager.count(g);
        Overlay.refreshStars();
        await Overlay.itemGet(g, n);
        if (g === 'star' && n === STAR_TOTAL && LETTERS[STAR_LETTER]) {
          Overlay.confetti(90);
          await this.showLetter(STAR_LETTER);
        }
      } else {
        InventoryManager.add(g);
        await Overlay.itemGet(g);
      }
    }
  }

  private async showLetter(id: string): Promise<void> {
    const def = LETTERS[id];
    if (!def) return;
    InventoryManager.addLetter(id);
    await Overlay.reader(def);
  }

  /** Crate pushing and pressure plates. Call every frame. */
  update(dt: number): void {
    this.pushCooldown -= dt;
    const p = this.player;
    const body = p.body as Phaser.Physics.Arcade.Body;
    for (const l of this.live) {
      if (l.def.kind !== 'crate' || !l.zone) continue;
      // a crate resting on a pressed plate stays put
      if (this.live.some((p2) => p2.def.kind === 'plate' && this.isDone(p2.def) && Math.abs(p2.x - l.x) < 9 && Math.abs(p2.y - l.y) < 9)) continue;
      const vx = body.velocity.x;
      const vy = body.velocity.y;
      if (this.pushCooldown > 0 || (Math.abs(vx) < 1 && Math.abs(vy) < 1)) continue;
      const dx = l.x - p.x;
      const dy = l.y - 4 - (p.y - 3);
      const horizontal = Math.abs(vx) > Math.abs(vy);
      const touching = horizontal ? Math.abs(dy) < 8 && Math.abs(dx) < 15 && Math.sign(dx) === Math.sign(vx) : Math.abs(dx) < 9 && Math.abs(dy) < 12 && Math.sign(dy) === Math.sign(vy);
      if (!touching) continue;
      const step = 16;
      const nx = l.x + (horizontal ? Math.sign(vx) * step : 0);
      const ny = l.y + (horizontal ? 0 : Math.sign(vy) * step);
      // blocked by walls, other solids or the world edge?
      const hits = this.scene.physics.overlapRect(nx - 7, ny - 9, 14, 10, false, true) as Phaser.Physics.Arcade.StaticBody[];
      const bounds = this.scene.physics.world.bounds;
      if (hits.some((b) => b.gameObject !== l.zone) || !bounds.contains(nx, ny - 4)) {
        this.pushCooldown = 300;
        continue;
      }
      this.pushCooldown = 260;
      l.x = nx;
      l.y = ny;
      Sfx.step(0.08);
      this.scene.tweens.add({ targets: l.img, x: nx, y: ny, duration: 200, ease: 'Quad.easeOut', onUpdate: () => l.img.setDepth(l.img.y) });
      l.zone.setPosition(nx, ny - 4);
      (l.zone.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
      SaveManager.get().crates[l.def.id] = [nx, ny];
      SaveManager.save();
      this.checkPlates();
    }
  }

  private checkPlates(): void {
    const crates = this.live.filter((l) => l.def.kind === 'crate');
    for (const pl of this.live.filter((l) => l.def.kind === 'plate' && !this.isDone(l.def))) {
      if (crates.some((c) => Math.abs(c.x - pl.x) < 9 && Math.abs(c.y - pl.y) < 9)) {
        this.setState(pl.def, 'done');
        pl.img.setTexture('obj-plate-down');
        Sfx.chime();
        this.scene.cameras.main.shake(120, 0.002);
        this.scene.time.delayedCall(250, () => this.refreshVisibility(true));
      }
    }
  }
}
