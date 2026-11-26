import Phaser from 'phaser';
import { CONTENT, type DogName } from '../config/content';
import { Player } from '../entities/Player';
import { DogNPC } from '../entities/DogNPC';
import { type Interactable, nearestInteractable } from '../entities/Interactable';
import { InputManager } from '../systems/InputManager';
import { QuestManager, type HuntStep } from '../systems/QuestManager';
import { PortalManager } from '../systems/PortalManager';
import { WorldManager } from '../systems/WorldManager';
import { Sfx } from '../systems/Sfx';
import { Overlay } from '../ui/Overlay';
import { showTitle } from './BootScene';
import { ObjectManager } from '../systems/ObjectManager';
import { DOG_TREAT_LINES } from '../config/objects';
import { InventoryManager } from '../systems/InventoryManager';
import { YardDogs } from '../systems/YardDogs';

/**
 * The hub: a corner lot drawn from the layout in the brief (north is up).
 * North and east edges are streets, the house fills the west and center,
 * patio east of the house, pool south-east, low wall and steps down to the creek in the south.
 */

const WORLD_W = 960;
const WORLD_H = 820;

const HOUSE = { x: 60, y: 170, w: 580, h: 260, wall: 32 };
const PATIO = { x: 640, y: 300, w: 240, h: 170 };
const DRIVE = { x: 700, y: 170, w: 214, h: 92 };
const POOL = { x: 650, y: 500, w: 180, h: 110 };
const WALL_Y = 650;
const GATE_X = 762;
/** The little bridge crosses the pool's west end. */
const BRIDGE_X = 666;
/** The house's wing that runs south along the west side, next to the pool. */
const WING = { x: 60, y: 430, w: 130, h: 196 };
/** The garage on the east end of the house: side door on the south wall, big door open onto the driveway. */
const GARAGE = { x: 640, y: 166, w: 84, h: 128 };
/** The sink is right inside the side door; the washing machine is in the far corner. */
const GARAGE_SINK = { x: 676, y: 280 };
/** Where every envelope code goes in, and where the next hint shows up after each chapter. */
const CLUE_STONE = { x: 770, y: 328 };
const HINT_NOTE = { x: 742, y: 344 };
const TREAT_BOX = { x: 612, y: 476 };
/** The lounge chair closest to the house: the dogs nap on it as the hint for the MANATEE note. */
const LOUNGER_L = { x: 650 + 90, y: 500 - 14 };
const NAP_DOGS = ['Marchello', 'June', 'Sonny', 'Nola'];
/** Where the dogs pile up their toys (the hint for the REAL dog toy box). */
const TOY_PILE = { x: 405, y: 568 };
/** How long the broken sunbed stays a mystery (time in the yard) before the workbench starts to glow. */
const BENCH_GLOW_MS = 150000;
/** The other lounge chair: Nola breaks it as the hint for the workbench. */
const LOUNGER_R = { x: 650 + 118, y: 500 - 14 };
/** The pool bridge: Sonny and June race back and forth across it as the hint for the ATV note. */
const BRIDGE_ROUTE: Array<[number, number]> = [[666, 482], [666, 630]];
const BRIDGE_MID = { x: 666, y: 556 };
const NAP_SPOTS = [{ x: 740, y: 466 }, { x: 736, y: 456 }, { x: 744, y: 476 }, { x: 740, y: 446 }];
/** How long before one more dog piles onto the lounger. */
const NAP_EVERY_MS = 40000;

/** Portals in date order: the main story on the patio, the bonus chapters on the lawn left to right, top row then bottom. */
const PORTALS: Record<string, { x: number; y: number }> = {
  ucsc: { x: 690, y: 330 },
  pogonip: { x: 850, y: 340 },
  oregon: { x: 240, y: 520 },
  river: { x: 350, y: 520 },
  boise: { x: 460, y: 520 },
  montenegro: { x: 240, y: 612 },
  florida: { x: 350, y: 612 },
  yosemite: { x: 460, y: 612 },
  sugarbowl: { x: 570, y: 612 },
};

const SPAWNS: Record<string, { x: number; y: number }> = {
  start: { x: 700, y: 446 },
  pogonip: { x: 832, y: 372 },
  finale: { x: GATE_X, y: 626 },
  ucsc: { x: 690, y: 362 },
  ...Object.fromEntries(['river', 'oregon', 'boise', 'yosemite', 'sugarbowl', 'montenegro', 'florida'].map((id) => [id, { x: PORTALS[id].x + 34, y: PORTALS[id].y + 4 }])),
};

export class BackyardScene extends Phaser.Scene {
  private player!: Player;
  private dogs: DogNPC[] = [];
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private interactables: Interactable[] = [];
  private portals!: PortalManager;
  private gate!: Phaser.GameObjects.Image;
  private gateBody!: Phaser.GameObjects.Zone;
  private envelope!: Phaser.GameObjects.Image;
  private talkingTo: DogNPC | null = null;
  private ready = false;
  private bigTree!: Phaser.GameObjects.Image;
  private garageRoof!: Phaser.GameObjects.Image;
  private hintNote!: Phaser.GameObjects.Image;
  private treatGlow!: Phaser.GameObjects.Image;
  private sinkGlow!: Phaser.GameObjects.Image;
  private loungerR!: Phaser.GameObjects.Image;
  /** Marchello's sweater (a hint for the REAL washing machine): dirty -> carried -> washed -> dirty again. */
  private sweater!: Phaser.GameObjects.Image;
  private sweaterState: 'dirty' | 'carried' | 'clean' = 'dirty';
  private sweaterTimer = 0;
  /** Little papers falling out of Elsie's pockets (a hint for her REAL pockets). */
  private papers: Phaser.GameObjects.Image[] = [];
  private paperTimer = 1800;
  private paperToast = false;
  private napTimer = NAP_EVERY_MS;
  private benchGlow!: Phaser.GameObjects.Image;
  private brokenMs = 0;
  private garageSign!: Phaser.GameObjects.Text;
  private objects!: ObjectManager;
  private yardDogs!: YardDogs;
  private returning = false;
  private birds: Array<{ img: Phaser.GameObjects.Image; flying: boolean }> = [];

  constructor() {
    super('Backyard');
  }

  create(data: { title?: boolean; hasProgress?: boolean; from?: string }): void {
    this.ready = false;
    this.returning = !!data.from;
    this.dogs = [];
    this.interactables = [];
    this.physics.world.setBounds(28, 60, 870, WALL_Y - 60 + 4);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    WorldManager.bindZoom(this, 340);

    this.solids = this.physics.add.staticGroup();
    this.drawGround();
    this.drawHouse();
    this.drawPool();
    this.placeProps();
    this.drawSlope();

    this.portals = new PortalManager(this, PORTALS, () => this.player);
    this.interactables.push(...this.portals.interactables());

    const spawn = SPAWNS[data.from ?? 'start'] ?? SPAWNS.start;
    this.player = new Player(this, spawn.x, spawn.y);
    this.physics.add.collider(this.player, this.solids);

    this.spawnDogs();
    this.addFlavor();
    this.yardDogs = new YardDogs(this, this.dogs, this.player, {
      playPoints: [
        [230, 500], [300, 640], [420, 510], [560, 628], [640, 640], [700, 634], [790, 634], [858, 600], [858, 520],
        [790, 488], [BRIDGE_X, 488], [BRIDGE_X, 628], [BRIDGE_X, 556], [620, 490], [500, 570],
      ],
      lawn: new Phaser.Geom.Rectangle(210, 480, 380, 150),
      treatBox: TREAT_BOX,
      sink: GARAGE_SINK,
      toys: [
        { kind: 'ball', x: 300, y: 610 },
        { kind: 'ball', x: 760, y: 352 },
        { kind: 'toy-rope', x: 202, y: 640 },
        { kind: 'toy-duck', x: 415, y: 632 },
      ],
      returning: this.returning,
    });
    this.interactables.push(...this.yardDogs.interactables());
    this.yardDogs.onTreat = (name) => this.treatForHunt(name);
    this.yardDogs.onWash = (name) => this.washForHunt(name);
    this.sweater = this.add.image(0, 0, 'obj-sweater-dirty').setVisible(false);
    this.papers = [];
    this.objects = new ObjectManager(this, 'Backyard', this.player, this.solids);
    this.interactables.push(...this.objects.interactables());
    this.addAmbientLife();

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(600, 0, 0, 0);
    this.refreshHunt();

    void this.start(data);
  }

  private async start(data: { title?: boolean; hasProgress?: boolean; from?: string }): Promise<void> {
    if (data.title) await showTitle(!!data.hasProgress);
    const qr = QuestManager.applyPendingCode();
    if (qr) {
      Sfx.chime();
      Overlay.confetti();
      Overlay.toast(qr, 4500);
      this.refreshHunt();
    }
    Sfx.loop('day', 0.6);
    Sfx.music('day');
    if (!QuestManager.has('introSeen')) {
      await Overlay.dialogue(CONTENT.intro.flatMap((l) => (l === '__RULES__' ? CONTENT.rules : [l])));
      QuestManager.set('introSeen');
    } else if (QuestManager.has('finished')) {
      Overlay.toast(CONTENT.finale.finalCall, 5000);
    } else if (data.title) {
      const o = QuestManager.objective();
      if (o) Overlay.toast(o, 5000);
    }
    // a golden star for every chapter won
    for (const st of CONTENT.hunt) {
      if (st.id === 'gate' || !QuestManager.isDone(st.id) || QuestManager.has(`starWon-${st.id}`)) continue;
      QuestManager.set(`starWon-${st.id}`);
      InventoryManager.addCount('star');
      InventoryManager.addCount('starEarned');
      Overlay.refreshStars();
      Sfx.twinkle(1.3);
      Overlay.toast(CONTENT.starShop.reward(QuestManager.chapterTitle(st.id)), 4200);
      await new Promise((r) => this.time.delayedCall(1400, r));
    }
    // a chapter that needs no envelope opens the next portal by itself
    for (const step of QuestManager.autoOpen()) await this.showUnlock(step);
    // just won a chapter: the next hint is waiting by the clue stone
    const cur = QuestManager.currentStep();
    if (data.from && cur && cur.ready && cur.index > 0 && (cur.step.code || cur.step.task) && !QuestManager.has(`hintSeen-${cur.step.id}`)) {
      const kind = cur.step.task ? 'task' : cur.step.at === 'gate' ? 'gate' : cur.step.hint?.kind ?? 'note';
      if (kind !== 'note') QuestManager.set(`hintSeen-${cur.step.id}`);
      if (kind === 'broken') this.time.delayedCall(900, () => void this.nolaBreaksIt(cur.step));
      else {
        const m = this.dogs.find((d) => d.dogName === 'Marchello');
        const at: { x: number; y: number } | null =
          kind === 'task' ? TREAT_BOX
          : kind === 'lounger' ? LOUNGER_L
          : kind === 'bridge' ? BRIDGE_MID
          : kind === 'dirty' ? GARAGE_SINK
          : kind === 'toys' ? TOY_PILE
          : kind === 'gate' ? { x: GATE_X, y: WALL_Y }
          : kind === 'sweater' ? (m ? { x: m.x, y: m.y } : null)
          : kind === 'papers' ? null
          : HINT_NOTE;
        const msg = kind === 'task' ? CONTENT.clueStone.glowing : kind === 'gate' ? CONTENT.clueStone.gateAsks : kind === 'note' ? CONTENT.clueStone.newHint : cur.step.clue;
        this.time.delayedCall(900, () => {
          Overlay.toast(msg, 4000);
          if (!at) return;
          this.cameras.main.pan(at.x, at.y, 900, 'Sine.easeInOut');
          this.time.delayedCall(1900, () => this.cameras.main.pan(this.player.x, this.player.y, 700, 'Sine.easeInOut', false, (_c, t) => {
            if (t === 1) this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
          }));
        });
      }
    }
    this.ready = true;
  }

  /** Portals, the gate and the hint note follow the hunt progress. */
  private refreshHunt(): void {
    this.portals.refresh();
    const gateOpen = QuestManager.has('code2');
    this.gate.setTexture(gateOpen ? 'yard-gate-open' : 'yard-gate');
    (this.gateBody.body as Phaser.Physics.Arcade.StaticBody).enable = !gateOpen;
    const cur = QuestManager.currentStep();
    this.hintNote?.setVisible(!!cur && cur.ready && cur.index > 0 && !!cur.step.code && !cur.step.hint && !cur.step.at);
    if (this.yardDogs) {
      if (cur && cur.ready && cur.step.hint?.kind === 'lounger') {
        const n = Math.max(1, Math.min(NAP_DOGS.length, InventoryManager.count(`nap-${cur.step.id}`)));
        for (let i = 0; i < n; i++) this.yardDogs.nap(NAP_DOGS[i], NAP_SPOTS[i].x, NAP_SPOTS[i].y);
      } else this.yardDogs.endNaps();
      this.yardDogs.setChaseRoute(cur && cur.ready && cur.step.hint?.kind === 'bridge' ? BRIDGE_ROUTE : null);
      this.yardDogs.setToyPile(cur && cur.ready && cur.step.hint?.kind === 'toys' ? TOY_PILE : null);
      const dirty = cur && cur.ready && cur.step.hint?.kind === 'dirty' ? QuestManager.dirtyLeft(cur.step) : [];
      dirty.forEach((d) => this.yardDogs.makeDirty(d));
      this.sinkGlow?.setVisible(!!cur && cur.ready && cur.step.hint?.kind === 'dirty' && dirty.length === 0);
      const broken = !!cur && cur.ready && cur.step.hint?.kind === 'broken' && QuestManager.has(`broke-${cur.step.id}`);
      this.setLoungerBroken(broken);
      this.benchGlow?.setVisible(broken && !!cur && QuestManager.has(`benchGlow-${cur.step.id}`));
    }
    this.treatGlow?.setVisible(!!cur && cur.ready && cur.step.task?.glow === 'treatBox');
    this.envelope?.setVisible(!QuestManager.has('code1'));
  }

  private setLoungerBroken(broken: boolean): void {
    if (!this.loungerR) return;
    this.loungerR.setAngle(broken ? 16 : 0).setScale(1, broken ? 0.78 : 1).setY(POOL.y - 14 + (broken ? 3 : 0)).setTint(broken ? 0xd8d0c0 : 0xffffff);
  }

  /** The workbench hint: Nola jumps on the sunbed and it breaks. */
  private async nolaBreaksIt(step: HuntStep): Promise<void> {
    this.ready = false;
    this.cameras.main.stopFollow();
    this.cameras.main.pan(LOUNGER_R.x, LOUNGER_R.y - 10, 900, 'Sine.easeInOut');
    await new Promise((r) => this.time.delayedCall(950, r));
    const nola = this.dogs.find((d) => d.dogName === 'Nola');
    if (nola) {
      this.yardDogs.nap('Nola', LOUNGER_R.x - 40, LOUNGER_R.y - 62);
      await new Promise((r) => this.time.delayedCall(500, r));
      this.yardDogs.endNaps();
      nola.command({ pose: 'stand' });
      (nola.body as Phaser.Physics.Arcade.Body).enable = false;
      await new Promise<void>((resolve) =>
        this.tweens.add({ targets: nola, x: LOUNGER_R.x, y: LOUNGER_R.y - 24, duration: 420, ease: 'Quad.easeOut', onComplete: () => resolve() }),
      );
      this.tweens.add({ targets: nola, y: nola.y - 10, duration: 120, yoyo: true, repeat: 1 });
      await new Promise((r) => this.time.delayedCall(500, r));
    }
    QuestManager.set(`broke-${step.id}`);
    this.setLoungerBroken(true);
    Sfx.knock();
    this.cameras.main.shake(250, 0.004);
    for (let i = 0; i < 8; i++) {
      const c = this.add.circle(LOUNGER_R.x + Phaser.Math.Between(-10, 10), LOUNGER_R.y - 10, 1.6, 0xc8c0b0).setDepth(6000);
      this.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-20, 20), y: c.y - Phaser.Math.Between(4, 16), alpha: 0, duration: 600, onComplete: () => c.destroy() });
    }
    if (nola) {
      this.tweens.add({ targets: nola, x: LOUNGER_R.x - 30, y: LOUNGER_R.y - 66, duration: 400, ease: 'Quad.easeOut', onComplete: () => {
        (nola.body as Phaser.Physics.Arcade.Body).enable = true;
        nola.release();
      } });
    }
    Overlay.toast(CONTENT.clueStone.brokenToast, 4500);
    await new Promise((r) => this.time.delayedCall(1600, r));
    this.cameras.main.pan(this.player.x, this.player.y, 700, 'Sine.easeInOut');
    await new Promise((r) => this.time.delayedCall(720, r));
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.ready = true;
  }

  /** A little paper flutters out of her pocket and lands behind her. */
  private dropPaper(): void {
    const pl = this.player;
    const side = pl.flipX ? 1 : -1;
    const tx = pl.x + side * Phaser.Math.Between(14, 22);
    const ty = pl.y + Phaser.Math.Between(2, 8);
    const p = this.add.image(pl.x + side * 6, pl.y - 14, 'yard-hint-note').setScale(1.15).setDepth(9000);
    this.tweens.add({ targets: p, x: tx, duration: 650, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: p, y: pl.y - 26, duration: 220, ease: 'Quad.easeOut', yoyo: false, onComplete: () => {
      this.tweens.add({ targets: p, y: ty, angle: Phaser.Math.Between(-40, 40), duration: 430, ease: 'Bounce.easeOut', onComplete: () => p.setDepth(ty) });
    } });
    const glint = this.add.image(tx, ty - 2, 'glow').setTint(0xfff0a0).setScale(0.8).setDepth(ty - 1).setAlpha(0);
    this.tweens.add({ targets: glint, alpha: 0.9, scale: 1.6, duration: 500, delay: 600, yoyo: true, onComplete: () => glint.destroy() });
    Sfx.rustle(0, 0.25);
    this.papers.push(p);
    if (!this.paperToast) {
      this.paperToast = true;
      Overlay.bubble('elsie', '*hm?*', 'thought', 1800);
      Overlay.toast(CONTENT.clueStone.paperDrop, 3000);
    }
  }

  /** The dirty-dogs hint: once every listed dog is washed, the sink glows. */
  private washForHunt(dogName: string): void {
    const cur = QuestManager.currentStep();
    if (!cur || !cur.ready || cur.step.hint?.kind !== 'dirty') return;
    if (!(cur.step.hint.dogs ?? []).includes(dogName) || QuestManager.has(`washed-${cur.step.id}-${dogName}`)) return;
    QuestManager.set(`washed-${cur.step.id}-${dogName}`);
    const left = QuestManager.dirtyLeft(cur.step).length;
    this.time.delayedCall(2100, () => {
      Overlay.toast(CONTENT.clueStone.washed(dogName, left), left ? 2600 : 5000);
      if (left === 0) {
        Sfx.twinkle(1.3);
        this.refreshHunt();
      }
    });
  }

  /** A treat task in the hunt ("make fluffy friend happy"): each listed dog needs a treat. */
  private treatForHunt(dogName: string): void {
    const cur = QuestManager.currentStep();
    if (!cur || !cur.ready || cur.step.task?.kind !== 'treat') return;
    if (!cur.step.task.dogs.includes(dogName) || QuestManager.has(`fed-${cur.step.id}-${dogName}`)) return;
    QuestManager.set(`fed-${cur.step.id}-${dogName}`);
    const left = QuestManager.dogsLeft(cur.step).length;
    Overlay.toast(CONTENT.clueStone.treatGiven(dogName, left), 2600);
    if (left === 0) {
      QuestManager.openStep(cur.step);
      Sfx.chime();
      this.time.delayedCall(1600, () => void this.showUnlock(cur.step));
    }
  }

  /** The clue stone: enter the code for the current step. */
  private async useClueStone(): Promise<void> {
    const cur = QuestManager.currentStep();
    if (!cur) {
      await Overlay.dialogue(CONTENT.clueStone.allDone);
      return;
    }
    if (!cur.ready) {
      await Overlay.dialogue(CONTENT.clueStone.notReady);
      return;
    }
    if (cur.step.at === 'gate') {
      await Overlay.dialogue(CONTENT.clueStone.gateNotHere);
      return;
    }
    if (cur.step.task || !cur.step.code) {
      await Overlay.dialogue(CONTENT.clueStone.notACode);
      return;
    }
    const ok = await Overlay.codeEntry({
      title: CONTENT.clueStone.title,
      prompt: CONTENT.clueStone.prompt,
      clue: cur.index === 0 && !QuestManager.has('talkedMarchello') ? undefined : cur.step.clue,
      check: (c) => QuestManager.checkHunt(cur.step, c),
      letters: cur.step.letterBoxes ? cur.step.code.replace(/[\s-]/g, '').length : undefined,
      groups: cur.step.boxGroups,
      sep: cur.step.boxSep,
    });
    if (!ok) return;
    QuestManager.openStep(cur.step);
    Sfx.chime();
    await this.showUnlock(cur.step);
  }

  /** The new portal rises out of the lawn (or the gate swings open), and the camera goes to look. */
  private async showUnlock(step: HuntStep): Promise<void> {
    this.ready = false;
    this.refreshHunt();
    const portal = this.portals.get(step.id);
    const at = step.id === 'gate' ? { x: GATE_X, y: WALL_Y } : portal ? { x: portal.x, y: portal.y } : null;
    if (at) {
      this.cameras.main.stopFollow();
      this.cameras.main.pan(at.x, at.y - 20, 900, 'Sine.easeInOut');
      await new Promise((r) => this.time.delayedCall(950, r));
      if (portal) portal.appear();
      this.cameras.main.flash(400, 200, 240, 255);
      Sfx.twinkle(1.3);
      Overlay.toast(step.id === 'gate' ? 'The gate down to the creek is open!' : CONTENT.clueStone.portalAppears(QuestManager.chapterTitle(step.id)), 3500);
      await new Promise((r) => this.time.delayedCall(1600, r));
      this.cameras.main.pan(this.player.x, this.player.y, 700, 'Sine.easeInOut');
      await new Promise((r) => this.time.delayedCall(720, r));
      this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    }
    this.ready = true;
  }

  private async readHint(): Promise<void> {
    const cur = QuestManager.currentStep();
    if (!cur) return;
    QuestManager.set(`hintSeen-${cur.step.id}`);
    Sfx.twinkle(1.1);
    await Overlay.card({ title: CONTENT.clueStone.hintTitle, riddle: cur.step.clue, after: CONTENT.clueStone.hintAfter, button: 'OK' });
  }

  // ---------- world building ----------

  private solid(x: number, y: number, w: number, h: number): Phaser.GameObjects.Zone {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.solids.add(z);
    return z;
  }

  /** The pixel-art ground (house, patio, pool, streets, slope) is one image drawn to this layout. */
  private drawGround(): void {
    this.add.image(0, 0, 'yard-ground').setOrigin(0, 0).setDepth(-100);
  }

  private drawHouse(): void {
    const { x, y, w, h, wall } = HOUSE;
    this.solid(x, y, w, h + wall - 4);
    this.solid(WING.x, WING.y, WING.w, WING.h - 4);
  }

  /** The pool, with a little wooden bridge across the middle that the dogs love to run over. */
  private drawPool(): void {
    const { x, y, w, h } = POOL;
    this.add.image(BRIDGE_X, y + h / 2, 'obj-bridge').setDepth(-40);
    this.solid(x - 2, y - 2, BRIDGE_X - 14 - (x - 2), h + 4);
    this.solid(BRIDGE_X + 14, y - 2, x + w + 2 - (BRIDGE_X + 14), h + 4);
  }

  private placeProps(): void {
    // big tree between the house and the pool
    this.bigTree = this.add.image(604, 548, 'yard-tree-big').setOrigin(0.5, 0.93).setDepth(548);
    this.solid(596, 538, 16, 10);

    // two white umbrellas at the pool's north-west corner
    this.add.image(POOL.x - 4, POOL.y + 6, 'yard-umbrella').setOrigin(0.5, 0.85).setDepth(POOL.y - 2);
    this.add.image(POOL.x + 46, POOL.y - 2, 'yard-umbrella').setOrigin(0.5, 0.85).setDepth(POOL.y - 10);
    this.solid(POOL.x - 7, POOL.y - 8, 6, 6);
    this.solid(POOL.x + 43, POOL.y - 16, 6, 6);

    // white lounge cushions by the edge
    // two lounge chairs (the left one, closest to the house, matters for the hunt) and a little sunshade
    [LOUNGER_L.x, LOUNGER_R.x].forEach((lx) => {
      const img = this.add.image(lx, POOL.y - 14, 'yard-lounger').setOrigin(0.5, 1).setDepth(POOL.y - 14);
      if (lx === LOUNGER_R.x) this.loungerR = img;
      this.solid(lx - 9, POOL.y - 54, 18, 38);
    });
    this.add.image(POOL.x + 150, POOL.y - 10, 'yard-umbrella').setOrigin(0.5, 0.85).setScale(0.6).setDepth(POOL.y - 12);
    this.solid(POOL.x + 148, POOL.y - 14, 4, 4);

    // patio furniture, the shed in the south-east corner
    this.add.image(770, 400, 'yard-patio-set').setOrigin(0.5, 0.75).setDepth(400);
    this.solid(752, 380, 36, 28);
    // the blue Kia is parked on the street in front of the house (the driveway is empty)
    this.add.image(330, 33, 'yard-kia').setDepth(40);
    this.add.image(870, 636, 'yard-shed').setOrigin(0.5, 1).setDepth(636);
    this.solid(850, 604, 40, 30);

    // potted plants on the patio, a water bowl and a ball for the dogs
    [[PATIO.x + 8, PATIO.y + 10], [PATIO.x + PATIO.w - 10, PATIO.y + 12], [PATIO.x + 8, PATIO.y + 150]].forEach(([px, py]) => {
      this.add.image(px, py, 'obj-pot').setOrigin(0.5, 0.9).setDepth(py);
    });
    this.add.image(PATIO.x + 28, PATIO.y + 160, 'yard-bowl').setDepth(PATIO.y + 160);

    // front yard bushes and trees
    [[690, 90], [760, 96], [830, 120], [870, 150], [140, 100], [600, 120]].forEach(([bx, by]) => {
      this.add.image(bx, by, 'yard-bush').setOrigin(0.5, 0.85).setDepth(by);
    });
    this.add.image(250, 110, 'yard-tree-mid').setOrigin(0.5, 0.93).setDepth(110);
    this.solid(244, 102, 12, 8);
    this.add.image(800, 130, 'yard-tree-mid').setOrigin(0.5, 0.93).setDepth(130);
    this.solid(794, 122, 12, 8);

    this.buildGarage();

    // the clue stone on the patio, and the hint note that shows up next to it after each chapter
    this.add.image(CLUE_STONE.x, CLUE_STONE.y, 'yard-clue-stone').setOrigin(0.5, 0.9).setDepth(CLUE_STONE.y);
    this.solid(CLUE_STONE.x - 8, CLUE_STONE.y - 8, 16, 8);
    this.hintNote = this.add.image(HINT_NOTE.x, HINT_NOTE.y, 'yard-hint-note').setDepth(HINT_NOTE.y).setVisible(false);
    this.tweens.add({ targets: this.hintNote, y: HINT_NOTE.y - 3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const noteGlow = this.add.image(HINT_NOTE.x, HINT_NOTE.y, 'glow').setTint(0xfff0a0).setScale(1.6).setDepth(HINT_NOTE.y - 1);
    this.tweens.add({ targets: noteGlow, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    this.events.on('update', () => noteGlow.setVisible(this.hintNote.visible));
    // the treat box glows when the hunt points at the REAL treat box
    this.treatGlow = this.add.image(TREAT_BOX.x, TREAT_BOX.y - 8, 'glow').setTint(0xffd34d).setScale(2.4).setDepth(TREAT_BOX.y + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.tweens.add({ targets: this.treatGlow, alpha: 0.35, scale: 3, duration: 700, yoyo: true, repeat: -1 });
    // the workbench glows too (above the roof) if the broken sunbed has been a mystery for a while
    this.benchGlow = this.add.image(GARAGE.x + 54, GARAGE.y + 14, 'glow').setTint(0xffd34d).setScale(2.2).setDepth(7002).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.tweens.add({ targets: this.benchGlow, alpha: 0.35, scale: 2.8, duration: 800, yoyo: true, repeat: -1 });
    // the garage sink glows (above the roof, so it shows from outside) once the dirty dogs are all washed
    this.sinkGlow = this.add.image(GARAGE_SINK.x, GARAGE_SINK.y - 10, 'glow').setTint(0x8fe3ff).setScale(2.4).setDepth(7002).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.tweens.add({ targets: this.sinkGlow, alpha: 0.35, scale: 3, duration: 700, yoyo: true, repeat: -1 });

    // west hedge and east fence (drawn in the ground image)
    this.solid(0, 58, 28, WORLD_H);
    this.solid(896, 58, 8, DRIVE.y - 58);
    this.solid(896, DRIVE.y + DRIVE.h, 8, WORLD_H);
  }

  /** Inside: floor, washing machine, shelves, workbench, the sink by the door. On top: a roof that fades when Elsie walks in. */
  private buildGarage(): void {
    const { x, y, w, h } = GARAGE;
    this.add.image(x, y, 'yard-garage-floor').setOrigin(0).setDepth(-60);
    this.garageRoof = this.add.image(x - 3, y - 3, 'yard-garage-roof').setOrigin(0).setDepth(7000);
    this.garageSign = this.add
      .text(x + w / 2, y + 40, 'Garage', { fontFamily: 'Pixelify Sans', fontSize: '20px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
      .setOrigin(0.5)
      .setScale(0.4)
      .setDepth(7001);
    // walls (side door gap x 694..717 on the south wall, big door gap y 186..254 on the east wall)
    this.solid(x, y, 5, h);
    this.solid(x, y, w, 6);
    this.solid(x, y + h - 6, 54, 6);
    this.solid(x + 77, y + h - 6, w - 77, 6);
    this.solid(x + w - 5, y, 5, 20);
    this.solid(x + w - 5, y + 89, 5, h - 89);
    // washing machine, shelves, workbench
    this.solid(x + 6, y + 6, 23, 23);
    this.solid(x + 5, y + 30, 12, 91);
    this.solid(x + 32, y + 6, 45, 14);
  }

  private drawSlope(): void {
    // the gate at the top of the steps, in the low wall south of the pool
    const open = QuestManager.has('code2');
    this.gate = this.add.image(GATE_X, WALL_Y + 16, open ? 'yard-gate-open' : 'yard-gate').setOrigin(0.5, 1).setDepth(WALL_Y + 15);
    this.gateBody = this.solid(GATE_X - 20, WALL_Y, 40, 14);
    this.solid(28, WALL_Y, 870, 14);
  }

  private spawnDogs(): void {
    const lawn = new Phaser.Geom.Rectangle(210, 480, 370, 150);
    const patio = new Phaser.Geom.Rectangle(650, 300, 200, 160);
    const defs: Array<[DogName, number, number, Phaser.Geom.Rectangle]> = [
      ['Marchello', 612, 470, patio],
      ['Sonny', 330, 520, lawn],
      ['Nola', 260, 570, lawn],
      ['June', 720, 330, patio],
    ];
    for (const [name, x, y, area] of defs) {
      const d = new DogNPC(this, x, y, name, area);
      this.physics.add.collider(d, this.solids);
      this.dogs.push(d);
    }
    for (const d of this.dogs) {
      const it: Interactable = {
        get x() {
          return d.x;
        },
        get y() {
          return d.y;
        },
        radius: 34,
        // a dog in her arms rides along with her: anything else nearby (the sink!) comes first
        get penalty() {
          return d.carried ? 80 : 16;
        },
        label: () => this.yardDogs?.dogLabel(d) ?? `Talk to ${d.dogName}`,
        action: () => (this.yardDogs?.dogLabel(d) ? this.yardDogs.dogAction(d) : this.talkToDog(d)),
      };
      this.interactables.push(it);
    }

    // Envelope 1 on Marchello's collar until code 1 is used.
    this.envelope = this.add.image(0, 0, 'envelope').setScale(0.45).setVisible(!QuestManager.has('code1'));
  }

  private addFlavor(): void {
    const flavor = (x: number, y: number, r: number, label: string, lines: string[]) =>
      this.interactables.push({ x, y, radius: r, label: () => label, action: () => Overlay.dialogue(lines) });
    flavor(POOL.x + POOL.w / 2, POOL.y + POOL.h + 16, 30, 'Look at the pool', ['The pool is sparkling. A bit cold for a swim this morning.']);
    flavor(330, 66, 26, 'Look at the car', ['The blue Kia, parked on the street in front of the house.']);
    flavor(GARAGE.x + 56, GARAGE.y + 22, 22, 'Look at the workbench', ['The workbench: hammer, tape measure, toolbox.']);
    flavor(GARAGE.x + 18, GARAGE.y + 34, 20, 'Look at the washing machine', ['The washing machine. Not for dogs. The sink is for dogs.']);
    flavor(870, 646, 26, 'Look at the shed', ['A little shed in the corner of the yard.']);

    // The gate at the top of the steps down to the creek.
    this.interactables.push({
      x: GATE_X,
      y: WALL_Y - 6,
      radius: 28,
      label: () => {
        if (QuestManager.has('code2')) return 'Go down the steps';
        const c = QuestManager.currentStep();
        return c && c.ready && c.step.at === 'gate' ? 'The gate is asking for something' : 'Look at the gate';
      },
      action: () => this.useGate(),
    });
    const hintIs = (k: string) => {
      const c = QuestManager.currentStep();
      return !!c && c.ready && c.step.hint?.kind === k;
    };
    const marchello = () => this.dogs.find((d) => d.dogName === 'Marchello');
    this.interactables.push({
      get x() {
        return marchello()?.x ?? -999;
      },
      get y() {
        return marchello()?.y ?? -999;
      },
      radius: 34,
      penalty: -10,
      label: () => (hintIs('sweater') && this.sweaterState === 'dirty' ? CONTENT.clueStone.sweaterLabel : null),
      action: () => {
        this.sweaterState = 'carried';
        Sfx.step(0.08);
        Overlay.toast(CONTENT.clueStone.sweaterTaken, 3000);
      },
    });
    this.interactables.push({
      x: GARAGE.x + 18,
      y: GARAGE.y + 34,
      radius: 24,
      penalty: -10,
      label: () => (hintIs('sweater') && this.sweaterState === 'carried' ? CONTENT.clueStone.sweaterWash : null),
      action: () => this.washSweater(),
    });
    const scene = this;
    const nearestPaper = () => {
      let best: Phaser.GameObjects.Image | null = null;
      let bd = Infinity;
      for (const p of scene.papers) {
        const d = Math.hypot(p.x - scene.player.x, p.y - scene.player.y);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      return best;
    };
    this.interactables.push({
      get x() {
        return nearestPaper()?.x ?? -999;
      },
      get y() {
        return nearestPaper()?.y ?? -999;
      },
      radius: 20,
      penalty: -6,
      label: () => (this.papers.length ? CONTENT.clueStone.paperLabel : null),
      action: () => {
        const p = nearestPaper();
        if (!p) return;
        this.papers = this.papers.filter((x) => x !== p);
        p.destroy();
        return Overlay.dialogue(CONTENT.clueStone.paperRead);
      },
    });
    const brokenNow = () => {
      const c = QuestManager.currentStep();
      return !!c && c.ready && c.step.hint?.kind === 'broken' && QuestManager.has(`broke-${c.step.id}`);
    };
    this.interactables.push({
      x: LOUNGER_R.x,
      y: LOUNGER_R.y + 4,
      radius: 26,
      label: () => (brokenNow() ? CONTENT.clueStone.brokenLabel : null),
      action: () => Overlay.dialogue(CONTENT.clueStone.broken),
    });
    this.interactables.push({
      x: GARAGE.x + 56,
      y: GARAGE.y + 22,
      radius: 22,
      penalty: -8,
      label: () => (brokenNow() ? 'Look at the workbench' : null),
      action: () => Overlay.dialogue(CONTENT.clueStone.workbench),
    });
    this.interactables.push({
      x: CLUE_STONE.x,
      y: CLUE_STONE.y + 6,
      radius: 26,
      label: () => CONTENT.clueStone.label,
      action: () => this.useClueStone(),
    });
    this.interactables.push({
      x: HINT_NOTE.x,
      y: HINT_NOTE.y,
      radius: 20,
      penalty: -6,
      label: () => (this.hintNote.visible ? CONTENT.clueStone.hintLabel : null),
      action: () => this.readHint(),
    });
  }

  /** Butterflies, birds, falling leaves and drifting cloud shadows: a sunny morning. */
  private addAmbientLife(): void {
    // cloud shadows
    for (let i = 0; i < 3; i++) {
      const c = this.add.graphics().setDepth(4000).setAlpha(0.07);
      c.fillStyle(0x1b2a3a);
      c.fillEllipse(0, 0, 220, 90).fillEllipse(70, -20, 160, 80).fillEllipse(-80, 10, 140, 70);
      c.setPosition(Phaser.Math.Between(-200, WORLD_W), Phaser.Math.Between(80, WORLD_H - 100));
      this.tweens.add({
        targets: c,
        x: c.x + WORLD_W + 400,
        duration: Phaser.Math.Between(70000, 110000),
        repeat: -1,
        onRepeat: () => c.setPosition(-300, Phaser.Math.Between(80, WORLD_H - 100)),
      });
    }

    // butterflies around the flower beds and the lawn
    const spots = [[200, 150], [520, 150], [400, 560], [150, 600], [700, 460]];
    spots.forEach(([bx, by], i) => {
      const b = this.add.sprite(bx, by, 'butterfly-0').setDepth(3000);
      this.time.addEvent({ delay: 110 + i * 7, loop: true, callback: () => b.setTexture(b.texture.key === 'butterfly-0' ? 'butterfly-1' : 'butterfly-0') });
      const wander = () => {
        this.tweens.add({
          targets: b,
          x: bx + Phaser.Math.Between(-50, 50),
          y: by + Phaser.Math.Between(-30, 30),
          duration: Phaser.Math.Between(1800, 3200),
          ease: 'Sine.easeInOut',
          onComplete: wander,
        });
      };
      wander();
    });

    // little birds hopping on the lawn, they fly off when Elsie gets close
    this.birds = [];
    for (let i = 0; i < 4; i++) {
      const b = this.add.image(Phaser.Math.Between(80, 520), Phaser.Math.Between(490, 630), 'bird').setDepth(600);
      this.birds.push({ img: b, flying: false });
      this.time.addEvent({
        delay: Phaser.Math.Between(700, 1400),
        loop: true,
        callback: () => {
          const bd = this.birds.find((x) => x.img === b);
          if (!bd || bd.flying) return;
          if (Math.random() < 0.5) {
            b.setFlipX(Math.random() < 0.5);
            this.tweens.add({ targets: b, y: b.y - 2, x: b.x + (b.flipX ? -3 : 3), duration: 90, yoyo: true });
          }
        },
      });
    }

    // leaves drifting down from the big tree
    this.time.addEvent({
      delay: 1600,
      loop: true,
      callback: () => {
        const l = this.add.image(this.bigTree.x + Phaser.Math.Between(-36, 36), this.bigTree.y - Phaser.Math.Between(60, 90), 'leaf').setDepth(this.bigTree.y + 1);
        this.tweens.add({ targets: l, y: l.y + Phaser.Math.Between(50, 80), x: l.x + Phaser.Math.Between(-20, 20), angle: Phaser.Math.Between(-180, 180), duration: 3200, ease: 'Sine.easeIn' });
        this.tweens.add({ targets: l, alpha: 0, delay: 2600, duration: 1600, onComplete: () => l.destroy() });
      },
    });
  }

  private updateBirds(): void {
    for (const b of this.birds) {
      if (b.flying) continue;
      if (Phaser.Math.Distance.Between(b.img.x, b.img.y, this.player.x, this.player.y) < 40) {
        b.flying = true;
        const dir = b.img.x < this.player.x ? -1 : 1;
        b.img.setFlipX(dir < 0).setDepth(4500);
        this.tweens.add({
          targets: b.img,
          x: b.img.x + dir * 260,
          y: b.img.y - 220,
          duration: 1600,
          ease: 'Quad.easeIn',
          onComplete: () => {
            // land somewhere else on the lawn later
            this.time.delayedCall(Phaser.Math.Between(3000, 8000), () => {
              b.img.setPosition(Phaser.Math.Between(80, 520), Phaser.Math.Between(490, 630)).setDepth(600);
              b.flying = false;
            });
          },
        });
      }
    }
  }

  private async useGate(): Promise<void> {
    if (QuestManager.has('code2')) {
      if (!QuestManager.has('finished')) await Overlay.dialogue(CONTENT.gate.open);
      WorldManager.go(this, 'CreekFinale', {}, 900);
      return;
    }
    const cur = QuestManager.currentStep();
    if (cur && cur.ready && cur.step.at === 'gate') {
      await Overlay.dialogue(CONTENT.clueStone.gateQuestion);
      const ok = await Overlay.codeEntry({
        title: CONTENT.clueStone.gateTitle,
        prompt: CONTENT.clueStone.gatePrompt,
        clue: cur.step.clue,
        check: (c) => QuestManager.checkHunt(cur.step, c),
        letters: cur.step.letterBoxes ? cur.step.code.length : undefined,
        groups: cur.step.boxGroups,
        sep: cur.step.boxSep,
      });
      if (!ok) return;
      QuestManager.openStep(cur.step);
      Sfx.chime();
      await this.showUnlock(cur.step);
      await Overlay.dialogue(CONTENT.gate.open);
      WorldManager.go(this, 'CreekFinale', {}, 900);
      return;
    }
    await Overlay.dialogue(CONTENT.gate.lockedEarly);
  }

  /** The sweater goes in the washing machine; it comes out clean (for a while). */
  private async washSweater(): Promise<void> {
    this.ready = false;
    this.sweaterState = 'clean';
    const wx = GARAGE.x + 18;
    const wy = GARAGE.y + 20;
    Sfx.loop('creek', 0.35);
    for (let i = 0; i < 18; i++) {
      this.time.delayedCall(i * 100, () => {
        const b = this.add.image(wx + Phaser.Math.Between(-9, 9), wy + Phaser.Math.Between(-6, 6), 'obj-suds').setDepth(9600).setScale(Phaser.Math.FloatBetween(0.5, 1));
        this.tweens.add({ targets: b, y: b.y - 12, alpha: 0, duration: 700, onComplete: () => b.destroy() });
      });
    }
    this.cameras.main.shake(1600, 0.0015);
    await new Promise((r) => this.time.delayedCall(1900, r));
    Sfx.stopLoop('creek');
    Sfx.chime();
    Overlay.toast(CONTENT.clueStone.sweaterClean, 5000);
    this.sweaterTimer = 60000;
    this.ready = true;
  }

  /** Star shop: "a hint for this game" in the yard shows what to do next (the camera goes to look). */
  async starHint(): Promise<boolean> {
    const cur = QuestManager.currentStep();
    const playing = QuestManager.playing();
    let at: { x: number; y: number } | null = null;
    if (cur && cur.index === 0 && !QuestManager.has('talkedMarchello')) {
      const m = this.dogs.find((d) => d.dogName === 'Marchello');
      if (m) at = { x: m.x, y: m.y };
    } else if (playing) {
      const p = this.portals.get(playing.id);
      if (p) at = { x: p.x, y: p.y };
    } else if (cur && cur.ready && cur.step.task) at = TREAT_BOX;
    else if (cur && cur.ready && cur.step.hint?.kind === 'lounger') at = LOUNGER_L;
    else if (cur && cur.ready && cur.step.hint?.kind === 'bridge') at = BRIDGE_MID;
    else if (cur && cur.ready && cur.step.hint?.kind === 'broken') at = { x: GARAGE.x + 56, y: GARAGE.y + 22 };
    else if (cur && cur.ready && cur.step.hint?.kind === 'toys') at = TOY_PILE;
    else if (cur && cur.ready && cur.step.hint?.kind === 'sweater') {
      const m = this.dogs.find((d) => d.dogName === 'Marchello');
      at = this.sweaterState === 'carried' || !m ? { x: GARAGE.x + 18, y: GARAGE.y + 34 } : { x: m.x, y: m.y };
    } else if (cur && cur.ready && cur.step.hint?.kind === 'papers') at = this.papers[0] ? { x: this.papers[0].x, y: this.papers[0].y } : null;
    else if (cur && cur.ready && cur.step.at === 'gate') at = { x: GATE_X, y: WALL_Y };
    else if (cur && cur.ready && cur.step.hint?.kind === 'dirty') {
      const left = QuestManager.dirtyLeft(cur.step);
      const d = left.length ? this.dogs.find((x) => x.dogName === left[0]) : null;
      at = d ? { x: d.x, y: d.y } : GARAGE_SINK;
    }
    else if (cur && cur.ready) at = this.hintNote.visible && !QuestManager.has(`hintSeen-${cur.step.id}`) ? HINT_NOTE : CLUE_STONE;
    else at = { x: GATE_X, y: WALL_Y };
    Overlay.toast(QuestManager.objective() ?? 'Have a look over here...', 4200);
    if (!at) return true;
    this.ready = false;
    this.cameras.main.stopFollow();
    this.cameras.main.pan(at.x, at.y, 900, 'Sine.easeInOut');
    await new Promise((r) => this.time.delayedCall(950, r));
    const ring = this.add.image(at.x, at.y - 10, 'glow').setTint(0xffe08a).setDepth(6000).setScale(1);
    this.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 900, repeat: 1, onComplete: () => ring.destroy() });
    await new Promise((r) => this.time.delayedCall(1700, r));
    this.cameras.main.pan(this.player.x, this.player.y, 700, 'Sine.easeInOut');
    await new Promise((r) => this.time.delayedCall(720, r));
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.ready = true;
    return true;
  }

  /** Star shop: a handful of treats. */
  starTreats(): boolean {
    if (this.yardDogs.hand?.kind === 'toy') {
      Overlay.toast('Put the toy down first (Q).', 2200);
      return false;
    }
    this.yardDogs.hand = { kind: 'treats', n: 5 };
    Overlay.toast('You have treats! The dogs can smell them...', 2600);
    return true;
  }

  /** TEMP QA skip (and the hidden "I'm stuck" override): do the next story step from the yard. */
  qaSkip(): void {
    if (!this.ready || WorldManager.busy) return;
    const cur = QuestManager.currentStep();
    const playing = QuestManager.playing();
    if (cur && cur.index === 0 && !QuestManager.has('talkedMarchello')) {
      QuestManager.set('talkedMarchello');
      Overlay.toast('Skipped: talked to Marchello.', 1800);
    } else if (playing) {
      const portal = this.portals.get(playing.id);
      if (portal) void this.portals.use(portal);
    } else if (cur && cur.ready) {
      QuestManager.openStep(cur.step);
      void this.showUnlock(cur.step);
    } else if (!QuestManager.has('finished')) {
      WorldManager.go(this, 'CreekFinale', {}, 500);
    } else {
      // everything is won: replay chapters in order
      const open = this.portals.portals.filter((p) => p.visible);
      const next = open[this.qaBonus++ % Math.max(1, open.length)];
      if (next) void this.portals.use(next);
    }
  }

  private qaBonus = 0;

  private async talkToDog(d: DogNPC): Promise<void> {
    this.talkingTo = d;
    d.faceToward(this.player.x);
    d.hop();
    d.hearts();
    Sfx.bark();
    let lines: string[];
    if (d.dogName === 'Marchello') {
      if (!QuestManager.has('code1')) {
        lines = CONTENT.marchello.first;
        QuestManager.set('talkedMarchello');
      } else if (QuestManager.playing()) lines = CONTENT.marchello.afterCode1;
      else if (!QuestManager.has('finished')) lines = CONTENT.marchello.afterPogonip;
      else lines = CONTENT.marchello.done;
    } else if (InventoryManager.has('treat') && DOG_TREAT_LINES[d.dogName]) {
      InventoryManager.remove('treat');
      d.hearts(5);
      lines = [DOG_TREAT_LINES[d.dogName]];
      this.time.delayedCall(10, () => this.treatForHunt(d.dogName));
    } else {
      const h = CONTENT.dogHints;
      const cur = QuestManager.currentStep();
      const hint = !QuestManager.has('talkedMarchello') && !QuestManager.has('code1')
        ? h.start
        : !QuestManager.has('code1')
          ? h.needCode1
          : QuestManager.playing()
            ? h.goPortal
            : cur && cur.ready
              ? h.needCode
              : !QuestManager.has('finished')
                ? h.goFinale
                : h.done;
      lines = [Phaser.Utils.Array.GetRandom(CONTENT.dogs[d.dogName]) as string, hint];
    }
    await Overlay.dialogue(lines, d.dogName);
    this.talkingTo = null;
  }

  update(_t: number, dt: number): void {
    if (!this.player) return;
    const move = this.ready ? InputManager.move() : { x: 0, y: 0 };
    this.player.drive(move, dt);

    for (const d of this.dogs) {
      d.update(dt, d === this.talkingTo, this.player);
      d.showLabel(Phaser.Math.Distance.Between(d.x, d.y, this.player.x, this.player.y) < 50);
    }
    this.updateBirds();
    this.objects.update(dt);
    this.yardDogs.update(dt);
    const eb = WorldManager.toScreen(this, this.player.x, this.player.y - 30);
    Overlay.placeBubble('elsie', eb.x, eb.y);

    // Marchello's sweater: on him (dirty or clean), or in her hands on the way to the washing machine
    const sw = QuestManager.currentStep();
    const sweaterOn = !!sw && sw.ready && sw.step.hint?.kind === 'sweater';
    const mm = this.dogs.find((d) => d.dogName === 'Marchello');
    if (sweaterOn && mm) {
      if (this.sweaterState === 'clean') {
        this.sweaterTimer -= dt;
        if (this.sweaterTimer <= 0 && this.ready && !Overlay.isOpen()) {
          this.sweaterState = 'dirty';
          Overlay.toast(CONTENT.clueStone.sweaterDirty, 3500);
        }
      }
      if (this.sweaterState === 'carried') this.sweater.setTexture('obj-sweater-dirty').setPosition(this.player.x + 9, this.player.y - 14).setDepth(this.player.y + 2).setFlipX(false);
      else this.sweater.setTexture(this.sweaterState === 'clean' ? 'obj-sweater' : 'obj-sweater-dirty').setPosition(mm.x + (mm.flipX ? 2 : -2), mm.y - 9).setDepth(mm.depth + 1).setFlipX(mm.flipX);
      this.sweater.setVisible(true);
    } else this.sweater.setVisible(false);

    // papers fall out of her pockets as she walks (the first one soon after she's back)
    if (sw && sw.ready && sw.step.hint?.kind === 'papers' && this.ready && !Overlay.isOpen()) {
      this.paperTimer -= this.player.moving ? dt : this.papers.length === 0 ? dt * 0.6 : 0;
      if (this.paperTimer <= 0) {
        this.paperTimer = 5000;
        if (this.papers.length < 8) this.dropPaper();
      }
    } else if (this.papers.length && !(sw && sw.ready && sw.step.hint?.kind === 'papers')) {
      this.papers.forEach((p) => p.destroy());
      this.papers = [];
    }

    // the sunbed is still broken after a few minutes: the workbench starts to glow
    if (sw && sw.ready && sw.step.hint?.kind === 'broken' && QuestManager.has(`broke-${sw.step.id}`) && !QuestManager.has(`benchGlow-${sw.step.id}`) && this.ready && !Overlay.isOpen()) {
      this.brokenMs += dt;
      if (this.brokenMs > BENCH_GLOW_MS) {
        QuestManager.set(`benchGlow-${sw.step.id}`);
        this.refreshHunt();
        Sfx.twinkle(1.2);
      }
    }

    // the lounger hint: one more dog piles on every so often
    const hc = QuestManager.currentStep();
    if (hc && hc.ready && hc.step.hint?.kind === 'lounger' && this.ready && !Overlay.isOpen()) {
      this.napTimer -= dt;
      if (this.napTimer <= 0) {
        this.napTimer = NAP_EVERY_MS;
        const key = `nap-${hc.step.id}`;
        if (Math.max(1, InventoryManager.count(key)) < NAP_DOGS.length) {
          InventoryManager.addCount(key, InventoryManager.count(key) === 0 ? 2 : 1);
          this.refreshHunt();
          Sfx.bark();
        }
      }
    }

    // The garage roof lifts away while she is inside.
    const g = GARAGE;
    const inGarage = this.player.x > g.x + 3 && this.player.x < g.x + g.w - 3 && this.player.y > g.y + 4 && this.player.y < g.y + g.h - 1;
    const ra = Phaser.Math.Linear(this.garageRoof.alpha, inGarage ? 0 : 1, 0.18);
    this.garageRoof.setAlpha(ra);
    this.garageSign.setAlpha(ra);

    // See-through canopy when Elsie walks behind the big tree.
    const behind = this.bigTree.getBounds().contains(this.player.x, this.player.y - 10) && this.player.y < this.bigTree.y;
    this.bigTree.setAlpha(Phaser.Math.Linear(this.bigTree.alpha, behind ? 0.45 : 1, 0.15));

    const m = this.dogs.find((d) => d.dogName === 'Marchello');
    if (m && this.envelope.visible) this.envelope.setPosition(m.x + (m.flipX ? -5 : 5), m.y - 8).setDepth(m.y + 1);

    if (this.ready) Overlay.setObjective(QuestManager.objective());
    if (!this.ready || Overlay.isOpen() || WorldManager.busy) {
      Overlay.setPrompt(null);
      return;
    }
    const poop = this.yardDogs.poopInteractable(this.player.x, this.player.y);
    const near = nearestInteractable(poop ? [poop, ...this.interactables] : this.interactables, this.player.x, this.player.y - 6);
    Overlay.setPrompt(near ? near.label() : null);
    if (near && InputManager.consumeInteract()) {
      this.player.setVelocity(0, 0);
      void near.action();
    }
  }
}
