import Phaser from 'phaser';
import type { DogNPC, DogPose } from '../entities/DogNPC';
import type { Player } from '../entities/Player';
import type { Interactable } from '../entities/Interactable';
import { Overlay } from '../ui/Overlay';
import { Sfx } from './Sfx';
import { InputManager } from './InputManager';
import { ThrowControl, facingVector, flyArc, landingSpot, throwDistance } from './Throwing';

/**
 * What the dogs get up to in the yard, layered on top of their own wandering:
 *  - fetch: pick up a ball or toy, hold E to throw (longer = further); Sonny and June race for it.
 *    June is a bit faster, so she usually wins from the same distance; if Sonny is clearly closer, he usually wins.
 *  - treats: grab some from the treat box; the dogs smell them and beg in their own ways, and do tricks for them.
 *  - reunions: come back after a while away and they greet you (each dog differently).
 *  - play: Sonny and June chase and play-fight around the pool and over the bridge; Nola sometimes joins;
 *    Marchello snaps at anyone who tries to make him play.
 *  - poop: now and then; clean it up. Sometimes a dog gets a dirty bottom: pick them up and wash them at the garage sink.
 */

type Busy = 'play' | 'race' | 'fetch' | 'treat' | 'trick' | 'reunion' | 'poop' | 'carried' | 'pester' | 'nap';

interface Toy {
  kind: 'ball' | 'toy-rope' | 'toy-duck';
  name: string;
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  holder: DogNPC | null;
  inHand: boolean;
  flying: boolean;
}

interface Poop {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
}

export interface YardDogOptions {
  /** Points the dogs run between when playing (lawn, around the pool, over the bridge). */
  playPoints: Array<[number, number]>;
  /** Where dogs are allowed to poop (the lawn). */
  lawn: Phaser.Geom.Rectangle;
  treatBox: { x: number; y: number };
  sink: { x: number; y: number };
  toys: Array<{ kind: Toy['kind']; x: number; y: number }>;
  /** True when Elsie just came back from somewhere else (triggers the reunion greetings). */
  returning: boolean;
}

/** Base race speeds: June is a little faster than Sonny. */
const RACE_SPEED: Record<string, number> = { June: 150, Sonny: 134 };
const AWAY_MS = 45000;
const TRICKS: Record<string, string[]> = {
  Marchello: ['Sit', 'Spin', 'High five', 'Low five'],
  June: ['Sit', 'Down', 'Paw'],
  Sonny: ['Sit', 'Down', 'Paw'],
  Nola: ['Sit'],
};
const TOY_NAMES: Record<Toy['kind'], string> = { ball: 'ball', 'toy-rope': 'rope toy', 'toy-duck': 'squeaky duck' };

export class YardDogs {
  hand: null | { kind: 'toy'; toy: Toy } | { kind: 'treats'; n: number } = null;
  private toys: Toy[] = [];
  private poops: Poop[] = [];
  private busy = new Map<DogNPC, Busy>();
  private lastNear = new Map<DogNPC, number>();
  private stink = new Map<DogNPC, Phaser.GameObjects.Image>();
  private poopTimer = new Map<DogNPC, number>();
  private thrower = new ThrowControl();
  private playTimer = Phaser.Math.Between(8000, 14000);
  private pesterTimer = Phaser.Math.Between(30000, 50000);
  private play: null | { runner: DogNPC; chaser: DogNPC; extra: DogNPC | null; until: number; wrestle: number; retarget: number } = null;
  private treatTick = 0;
  private handImg: Phaser.GameObjects.Image;
  private cleaned = 0;
  /** Dogs napping in a fixed spot (e.g. piled on a lounger as a hint). */
  private naps = new Map<DogNPC, { x: number; y: number }>();

  /** Put a dog to sleep at a spot until endNaps(). */
  nap(name: string, x: number, y: number): void {
    const d = this.dog(name);
    if (!d || this.naps.has(d)) return;
    this.endPlayIfInvolves(d);
    if (d.carried) return;
    this.setBusy(d, 'nap');
    d.command({ pose: 'lie' });
    (d.body as Phaser.Physics.Arcade.Body).enable = false;
    d.setPosition(x, y);
    d.hop();
    this.naps.set(d, { x, y });
  }

  endNaps(): void {
    for (const d of this.naps.keys()) {
      (d.body as Phaser.Physics.Arcade.Body).enable = true;
      d.setPosition(d.x, d.y + 30);
      this.free(d);
      d.hop();
    }
    this.naps.clear();
  }

  napping(): number {
    return this.naps.size;
  }

  /** Called when a dog has been washed at the sink. */
  onWash: ((dogName: string) => void) | null = null;

  /** Give a dog a dirty bottom (the hunt uses this as a hint). */
  makeDirty(name: string): void {
    const d = this.dog(name);
    if (d && !d.dirty && !d.carried) d.dirty = true;
  }

  /** Called whenever a dog gets a treat (the hunt can ask for specific dogs). */
  onTreat: ((dogName: string) => void) | null = null;
  /** Who won the last fetch race (handy for testing). */
  lastWinner = '';

  constructor(
    private scene: Phaser.Scene,
    private dogs: DogNPC[],
    private player: Player,
    private opt: YardDogOptions,
  ) {
    const now = scene.time.now;
    for (const d of dogs) {
      this.lastNear.set(d, opt.returning ? now - AWAY_MS - 1 : now);
      this.poopTimer.set(d, Phaser.Math.Between(70000, 160000));
    }
    for (const t of opt.toys) {
      const img = scene.add.image(t.x, t.y, `obj-${t.kind}`).setOrigin(0.5, 0.8).setDepth(t.y);
      this.toys.push({ kind: t.kind, name: TOY_NAMES[t.kind], img, x: t.x, y: t.y, holder: null, inHand: false, flying: false });
    }
    scene.add.image(opt.treatBox.x, opt.treatBox.y, 'obj-treatbox').setOrigin(0.5, 0.85).setDepth(opt.treatBox.y);
    scene.add.image(opt.sink.x, opt.sink.y, 'obj-sink').setOrigin(0.5, 0.9).setDepth(opt.sink.y);
    scene.add
      .text(opt.sink.x, opt.sink.y - 24, 'Garage sink', { fontFamily: 'Pixelify Sans', fontSize: '20px', color: '#ffffff', stroke: '#2b2118', strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setScale(0.4)
      .setDepth(opt.sink.y + 1);
    this.handImg = scene.add.image(0, 0, 'obj-treats').setVisible(false).setDepth(9500);
  }

  private dog(name: string): DogNPC | undefined {
    return this.dogs.find((d) => d.dogName === name);
  }

  private isFree(d: DogNPC): boolean {
    return !this.busy.has(d) && d.isFree();
  }

  private setBusy(d: DogNPC, b: Busy): void {
    this.busy.set(d, b);
  }

  private free(d: DogNPC, pose?: DogPose, ms = 0): void {
    this.busy.delete(d);
    if (pose && ms) {
      d.command({ pose });
      this.scene.time.delayedCall(ms, () => {
        if (!this.busy.has(d) && d.scripted?.pose === pose) d.release();
      });
    } else d.release();
  }

  private say(d: DogNPC, text: string, ms = 1800): void {
    Overlay.bubble(`dog-${d.dogName}`, text, 'say', ms);
  }

  private hopTimes(d: DogNPC, n: number, gap = 260): void {
    for (let i = 0; i < n; i++) this.scene.time.delayedCall(i * gap, () => d.hop());
  }

  // ---------- interactables ----------

  interactables(): Interactable[] {
    const list: Interactable[] = [];
    for (const t of this.toys) {
      list.push({
        get x() {
          return t.x;
        },
        get y() {
          return t.y;
        },
        radius: 22,
        label: () => (!this.hand && !t.holder && !t.inHand && !t.flying ? `Pick up the ${t.name}` : null),
        action: () => this.pickUpToy(t),
      });
    }
    const box = this.opt.treatBox;
    list.push({
      x: box.x,
      y: box.y,
      radius: 26,
      label: () => (this.hand?.kind === 'toy' ? null : this.hand?.kind === 'treats' ? 'Put the treats back' : 'Grab treats from the treat box'),
      action: () => this.treatBox(),
    });
    const sink = this.opt.sink;
    list.push({
      x: sink.x,
      y: sink.y,
      radius: 30,
      label: () => {
        const d = this.carriedDog();
        return d ? `Wash ${d.dogName}'s bottom` : null;
      },
      action: () => this.wash(),
    });
    return list;
  }

  /** Interactables for poops (they come and go, so the scene asks for them each frame). */
  poopInteractable(px: number, py: number): Interactable | null {
    for (const p of this.poops) {
      if (Math.hypot(p.x - px, p.y - py) < 22) {
        return { x: p.x, y: p.y, radius: 22, label: () => 'Clean up the poop', action: () => this.cleanPoop(p) };
      }
    }
    return null;
  }

  /** Override what E does on a dog, or null to let the scene talk to it. */
  dogLabel(d: DogNPC): string | null {
    if (this.carriedDog() === d) return `Put ${d.dogName} down`;
    if (this.carriedDog()) return null;
    if (!this.hand && d.dirty) return `Pick up ${d.dogName} (dirty bottom!)`;
    if (this.hand?.kind === 'treats') return `Ask ${d.dogName} for a trick`;
    return null;
  }

  async dogAction(d: DogNPC): Promise<void> {
    if (this.carriedDog() === d) {
      d.carried = false;
      d.setPosition(this.player.x + 14, this.player.y + 4);
      this.free(d);
      return;
    }
    if (!this.hand && d.dirty) {
      this.endPlayIfInvolves(d);
      this.setBusy(d, 'carried');
      d.command({});
      d.carried = true;
      Overlay.toast(`Carrying ${d.dogName}. To the garage sink!`, 2600);
      return;
    }
    if (this.hand?.kind === 'treats') await this.trick(d);
  }

  carriedDog(): DogNPC | null {
    return this.dogs.find((d) => d.carried) ?? null;
  }

  // ---------- toys and throwing ----------

  private pickUpToy(t: Toy): void {
    t.inHand = true;
    this.hand = { kind: 'toy', toy: t };
    this.thrower.reset();
    Sfx.step(0.06);
    Overlay.toast(`Got the ${t.name}. Walk anywhere, then hold E to throw (Q to put it down).`, 2800);
  }

  /** Put the toy down at her feet. */
  private dropToy(): void {
    if (this.hand?.kind !== 'toy') return;
    const t = this.hand.toy;
    this.hand = null;
    t.inHand = false;
    const dir = facingVector(this.player.facing);
    t.x = this.player.x + (dir.x || 0.6) * 12;
    t.y = this.player.y + 4;
    Sfx.step(0.06);
  }

  private throwToy(power: number): void {
    if (this.hand?.kind !== 'toy') return;
    const t = this.hand.toy;
    this.hand = null;
    t.inHand = false;
    t.flying = true;
    const dir = facingVector(this.player.facing);
    const from = { x: this.player.x + dir.x * 8, y: this.player.y - 2 };
    const to = landingSpot(this.scene, from, dir, throwDistance(power));
    t.img.setPosition(from.x, from.y - 14).setVisible(true);
    Sfx.knock();
    flyArc(this.scene, t.img, to, power, () => {
      t.flying = false;
      t.x = to.x;
      t.y = to.y;
      Sfx.step(0.1);
      this.race(t);
    });
  }

  /** Sonny and June race for the toy. Each run's speed varies a little, so June usually wins from the same distance. */
  private race(t: Toy): void {
    const racers = ['Sonny', 'June']
      .map((n) => this.dog(n))
      .filter((d): d is DogNPC => !!d)
      .filter((d) => !d.carried && !d.dirty && (this.isFree(d) || this.busy.get(d) === 'play'))
      .filter((d) => Math.hypot(d.x - t.x, d.y - t.y) < 380 || Math.hypot(d.x - this.player.x, d.y - this.player.y) < 300);
    if (!racers.length) return;
    this.endPlay();
    for (const d of racers) {
      this.setBusy(d, 'race');
      const speed = RACE_SPEED[d.dogName] * Phaser.Math.FloatBetween(0.85, 1.15);
      this.say(d, '!', 700);
      d.command({
        x: t.x,
        y: t.y,
        speed,
        near: 7,
        done: () => {
          if (t.holder || t.inHand || t.flying) {
            this.free(d, 'wag', 1200);
            return;
          }
          // first one there grabs it
          t.holder = d;
          this.lastWinner = d.dogName;
          Sfx.bark();
          this.say(d, 'got it!', 1200);
          for (const o of racers) if (o !== d && this.busy.get(o) === 'race') this.free(o, 'wag', 1500);
          this.fetchBack(d, t);
        },
      });
    }
  }

  /** When set, free dogs keep carrying the toys to this spot, into a little pile (a hint for the hunt). */
  private pileAt: { x: number; y: number } | null = null;
  private pileTimer = 1500;

  setToyPile(at: { x: number; y: number } | null): void {
    this.pileAt = at;
  }

  private atPile(t: Toy): boolean {
    return !!this.pileAt && Math.hypot(t.x - this.pileAt.x, t.y - this.pileAt.y) < 22;
  }

  private updatePile(dt: number): void {
    if (!this.pileAt) return;
    // a dog that got pulled into something else drops the toy where it is
    for (const t of this.toys) {
      if (t.holder && this.busy.get(t.holder) !== 'fetch') {
        t.x = t.holder.x + 8;
        t.y = t.holder.y + 2;
        t.holder = null;
      }
    }
    this.pileTimer -= dt;
    if (this.pileTimer > 0) return;
    this.pileTimer = 1800;
    const pile = this.pileAt;
    const toy = this.toys.find((t) => !t.holder && !t.inHand && !t.flying && !this.atPile(t));
    if (!toy) return;
    const dog = this.dogs
      .filter((d) => this.isFree(d) && !d.dirty && !d.carried)
      .sort((a, b) => Math.hypot(a.x - toy.x, a.y - toy.y) - Math.hypot(b.x - toy.x, b.y - toy.y))[0];
    if (!dog) return;
    this.setBusy(dog, 'fetch');
    dog.command({
      x: toy.x,
      y: toy.y,
      speed: 95,
      near: 8,
      done: () => {
        if (toy.holder || toy.inHand || toy.flying) {
          this.free(dog);
          return;
        }
        toy.holder = dog;
        const k = this.toys.indexOf(toy);
        const spot = { x: pile.x + ((k % 3) - 1) * 7, y: pile.y + (k > 2 ? 5 : 0) };
        dog.command({
          x: spot.x + 10,
          y: spot.y + 2,
          speed: 85,
          near: 6,
          done: () => {
            if (toy.holder === dog) {
              toy.holder = null;
              toy.x = spot.x;
              toy.y = spot.y;
            }
            this.free(dog, 'wag', 1200);
          },
        });
      },
    });
  }

  private fetchBack(d: DogNPC, t: Toy): void {
    this.setBusy(d, 'fetch');
    d.command({
      x: this.player.x + Phaser.Math.Between(-22, 22),
      y: this.player.y + 20,
      speed: 115,
      near: 18,
      face: this.player,
      done: () => {
        t.holder = null;
        t.x = d.x + (d.flipX ? -10 : 10);
        t.y = d.y + 2;
        t.img.setPosition(t.x, t.y).setDepth(t.y);
        d.hearts(2);
        this.free(d, 'wag', 1600);
      },
    });
  }

  // ---------- treats and tricks ----------

  private treatBox(): void {
    if (this.hand?.kind === 'treats') {
      this.hand = null;
      Overlay.toast('Treats put away.', 1600);
      return;
    }
    this.hand = { kind: 'treats', n: 5 };
    Sfx.chime();
    Overlay.toast('You have treats! The dogs can smell them...', 2600);
  }

  private async trick(d: DogNPC): Promise<void> {
    if (this.hand?.kind !== 'treats') return;
    const options = [...(TRICKS[d.dogName] ?? ['Sit']), 'Just give a treat'];
    const pick = await Overlay.choice(`Ask ${d.dogName} to...`, options);
    const trick = options[pick];
    this.setBusy(d, 'trick');
    d.faceToward(this.player.x);
    const finish = () => {
      if (this.hand?.kind === 'treats') {
        this.hand.n -= 1;
        if (this.hand.n <= 0) {
          this.hand = null;
          Overlay.toast('All out of treats. The treat box is by the back door.', 2600);
        }
      }
      d.hearts(4);
      this.say(d, '*crunch crunch*', 1500);
      this.onTreat?.(d.dogName);
      Sfx.chime();
      this.busy.set(d, 'treat');
    };
    const p = this.player;
    switch (trick) {
      case 'Sit':
        d.command({ pose: 'sit', face: p });
        this.say(d, '*sits*', 1100);
        this.scene.time.delayedCall(1100, finish);
        break;
      case 'Down':
        d.command({ pose: 'lie', face: p });
        this.say(d, '*lies down*', 1100);
        this.scene.time.delayedCall(1200, finish);
        break;
      case 'Spin':
        d.command({ pose: 'stand' });
        this.scene.tweens.add({ targets: d, angle: 360, duration: 650, ease: 'Sine.easeInOut', onComplete: () => d.setAngle(0) });
        this.say(d, '*spins*', 900);
        this.scene.time.delayedCall(800, finish);
        break;
      case 'Paw':
      case 'High five':
      case 'Low five':
        d.command({ pose: 'sit', face: p });
        this.scene.time.delayedCall(350, () => {
          this.scene.tweens.add({ targets: d, y: d.y - (trick === 'High five' ? 6 : trick === 'Low five' ? 2 : 4), duration: 140, yoyo: true });
          Overlay.bubble('elsie', trick === 'Paw' ? 'paw!' : `${trick.toLowerCase()}!`, 'say', 1200);
          this.say(d, trick === 'Paw' ? '*gives paw*' : '*slap*', 1100);
        });
        this.scene.time.delayedCall(1100, finish);
        break;
      default:
        finish();
    }
  }

  /** While Elsie holds treats, each dog close enough begs in its own way. */
  private treatReactions(dt: number): void {
    this.treatTick += dt;
    const p = this.player;
    for (const d of this.dogs) {
      const near = Math.hypot(d.x - p.x, d.y - p.y) < 160;
      const b = this.busy.get(d);
      if (b === 'trick' || b === 'carried' || b === 'race' || b === 'fetch' || b === 'nap' || d.dirty) continue;
      if (!near && b !== 'treat') continue;
      if (b === 'play') this.endPlay();
      this.setBusy(d, 'treat');
      const side = (dx: number, dy: number) => ({ x: p.x + dx, y: p.y + dy });
      switch (d.dogName) {
        case 'June': {
          // trots over and sits politely next to you
          const s = side(-28, 6);
          d.command({ x: s.x, y: s.y, speed: 110, near: 5, pose: 'sit', face: p });
          break;
        }
        case 'Marchello': {
          const s = side(28, 4);
          d.command({ x: s.x, y: s.y, speed: 100, near: 5, pose: 'wag', face: p });
          if (this.treatTick % 2600 < dt) d.hop();
          break;
        }
        case 'Sonny': {
          // jumps all over you
          const s = side(10, 12);
          d.command({ x: s.x, y: s.y, speed: 120, near: 4, pose: 'wag', face: p });
          if (this.treatTick % 650 < dt) d.hop();
          break;
        }
        case 'Nola': {
          // whines and scratches at the ground
          const s = side(-6, 26);
          const scratching = Math.floor(this.treatTick / 350) % 2 === 0;
          d.command({ x: s.x, y: s.y, speed: 90, near: 8, pose: scratching ? 'sniff' : 'stand', face: p });
          if (this.treatTick % 4200 < dt) {
            this.say(d, '*whine*', 1400);
            Sfx.howl(0, 0.03);
          }
          if (scratching && this.treatTick % 350 < dt) this.dust(d.x + (d.flipX ? -10 : 10), d.y + 2);
          break;
        }
      }
    }
  }

  private dust(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const c = this.scene.add.circle(x, y, 1.6, 0x9a7448).setDepth(y + 1);
      this.scene.tweens.add({ targets: c, x: x + Phaser.Math.Between(-8, 8), y: y - Phaser.Math.Between(2, 8), alpha: 0, duration: 400, onComplete: () => c.destroy() });
    }
  }

  // ---------- reunions ----------

  private reunions(now: number): void {
    const p = this.player;
    for (const d of this.dogs) {
      const dist = Math.hypot(d.x - p.x, d.y - p.y);
      if (dist < 260) {
        const away = now - (this.lastNear.get(d) ?? now);
        if (away > AWAY_MS && dist < 170 && this.isFree(d) && !d.dirty) this.reunion(d);
        this.lastNear.set(d, now);
      }
    }
  }

  private reunion(d: DogNPC): void {
    this.setBusy(d, 'reunion');
    const p = this.player;
    const end = (ms: number) => this.scene.time.delayedCall(ms, () => {
      if (this.busy.get(d) === 'reunion') this.free(d);
    });
    switch (d.dogName) {
      case 'Sonny':
        d.command({ x: p.x + 20, y: p.y + 10, speed: 140, near: 6, pose: 'wag', face: p, done: () => this.hopTimes(d, 7, 230) });
        this.say(d, '*SO HAPPY*', 2000);
        end(4200);
        break;
      case 'June':
        d.command({ x: p.x - 26, y: p.y + 10, speed: 135, near: 6, pose: 'wag', face: p, done: () => this.hopTimes(d, 3, 320) });
        end(3500);
        break;
      case 'Marchello':
        d.command({ x: p.x + 34, y: p.y - 6, speed: 70, near: 10, pose: 'wag', face: p });
        end(3500);
        break;
      case 'Nola': {
        // grabs a toy and just sits there with it
        const toy = this.toys.filter((t) => !t.holder && !t.inHand && !t.flying).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
        if (!toy) {
          end(10);
          break;
        }
        d.command({
          x: toy.x,
          y: toy.y,
          speed: 80,
          near: 8,
          done: () => {
            if (toy.holder || toy.inHand) {
              this.free(d);
              return;
            }
            toy.holder = d;
            d.command({ pose: 'sit', face: p });
            this.scene.time.delayedCall(7000, () => {
              if (toy.holder === d) {
                toy.holder = null;
                toy.x = d.x + (d.flipX ? -10 : 10);
                toy.y = d.y + 2;
              }
              if (this.busy.get(d) === 'reunion') this.free(d);
            });
          },
        });
        break;
      }
    }
  }

  // ---------- play ----------

  /** When set, Sonny and June keep chasing each other back and forth along this route (a hint for the hunt). */
  private chaseRoute: Array<[number, number]> | null = null;
  private routeIdx = 0;

  setChaseRoute(route: Array<[number, number]> | null): void {
    const was = !!this.chaseRoute;
    this.chaseRoute = route;
    if (route && !was) {
      this.playTimer = 400;
      this.endPlay();
      this.playTimer = 400;
    }
    if (!route && was) this.endPlay();
  }

  private startPlay(): void {
    const sonny = this.dog('Sonny');
    const june = this.dog('June');
    if (!sonny || !june || !this.isFree(sonny) || !this.isFree(june) || sonny.dirty || june.dirty) return;
    const [runner, chaser] = Math.random() < 0.5 ? [sonny, june] : [june, sonny];
    const nola = this.dog('Nola');
    const extra = !this.chaseRoute && nola && this.isFree(nola) && !nola.dirty && Math.random() < 0.3 ? nola : null;
    for (const d of [runner, chaser, extra]) if (d) this.setBusy(d, 'play');
    this.play = { runner, chaser, extra, until: this.scene.time.now + (this.chaseRoute ? 16000 : Phaser.Math.Between(6000, 9500)), wrestle: 0, retarget: 0 };
    this.runTo(runner);
    this.say(chaser, '*play bow*', 1200);
  }

  private runTo(d: DogNPC): void {
    let pt = Phaser.Utils.Array.GetRandom(this.opt.playPoints) as [number, number];
    if (this.chaseRoute) {
      this.routeIdx = (this.routeIdx + 1) % this.chaseRoute.length;
      pt = this.chaseRoute[this.routeIdx];
    }
    const [x, y] = pt;
    d.command({ x, y, speed: 125, near: 10, done: () => {
      if (this.play && this.play.runner === d) this.runTo(d);
    } });
  }

  private endPlayIfInvolves(d: DogNPC): void {
    if (this.play && (this.play.runner === d || this.play.chaser === d || this.play.extra === d)) this.endPlay();
  }

  private endPlay(): void {
    if (!this.play) return;
    for (const d of [this.play.runner, this.play.chaser, this.play.extra]) if (d && this.busy.get(d) === 'play') this.free(d);
    this.play = null;
    this.playTimer = this.chaseRoute ? 1200 : Phaser.Math.Between(14000, 28000);
  }

  private updatePlay(dt: number, now: number): void {
    const pl = this.play;
    if (!pl) {
      this.playTimer -= dt;
      if (this.playTimer <= 0) {
        this.playTimer = this.chaseRoute ? 1200 : Phaser.Math.Between(14000, 28000);
        if (this.hand?.kind !== 'treats') this.startPlay();
      }
      return;
    }
    const marchello = this.dog('Marchello');
    // Marchello does not play. Anyone who runs into him gets snapped at.
    if (marchello && !marchello.carried && this.busy.get(marchello) !== 'treat') {
      for (const d of [pl.runner, pl.chaser, pl.extra]) {
        if (d && Math.hypot(d.x - marchello.x, d.y - marchello.y) < 34) {
          this.snap(marchello, [pl.runner, pl.chaser, pl.extra].filter((x): x is DogNPC => !!x));
          return;
        }
      }
    }
    if (pl.wrestle > 0) {
      pl.wrestle -= dt;
      if (pl.wrestle <= 0) this.endPlay();
      return;
    }
    pl.retarget -= dt;
    if (pl.retarget <= 0) {
      pl.retarget = 280;
      pl.chaser.command({ x: pl.runner.x, y: pl.runner.y, speed: 128, near: 14, done: () => undefined });
      if (pl.extra) pl.extra.command({ x: pl.chaser.x, y: pl.chaser.y, speed: 105, near: 20 });
    }
    if (now > pl.until) {
      // catch! a friendly little wrestle
      pl.wrestle = 1800;
      const mx = (pl.runner.x + pl.chaser.x) / 2;
      const my = (pl.runner.y + pl.chaser.y) / 2;
      pl.runner.command({ x: mx + 8, y: my, speed: 90, near: 4, pose: 'wag', face: { x: mx - 8, y: my } });
      pl.chaser.command({ x: mx - 8, y: my, speed: 90, near: 4, pose: 'wag', face: { x: mx + 8, y: my } });
      this.hopTimes(pl.runner, 4, 380);
      this.scene.time.delayedCall(190, () => this.hopTimes(pl.chaser, 4, 380));
      this.say(pl.runner, '*grr* (playful)', 1500);
      Sfx.bark();
    }
  }

  private snap(marchello: DogNPC, offenders: DogNPC[]): void {
    this.play = null;
    this.playTimer = Phaser.Math.Between(16000, 30000);
    marchello.hop();
    marchello.faceToward(offenders[0].x);
    this.say(marchello, '*snap!*', 1400);
    Sfx.bark();
    for (const d of offenders) {
      const ax = d.x + (d.x - marchello.x) * 2.5;
      const ay = d.y + (d.y - marchello.y) * 2.5;
      this.setBusy(d, 'play');
      d.command({ x: Phaser.Math.Clamp(ax, 60, 600), y: Phaser.Math.Clamp(ay, 480, 640), speed: 120, near: 10, done: () => this.free(d) });
    }
  }

  /** Every so often Sonny tries to get Marchello to play. It does not go well. */
  private pester(dt: number): void {
    this.pesterTimer -= dt;
    if (this.pesterTimer > 0) return;
    this.pesterTimer = Phaser.Math.Between(40000, 70000);
    const sonny = this.dog('Sonny');
    const m = this.dog('Marchello');
    if (!sonny || !m || !this.isFree(sonny) || !this.isFree(m) || this.play) return;
    this.setBusy(sonny, 'pester');
    this.say(sonny, '*play bow*', 1200);
    sonny.command({ x: m.x + (sonny.x < m.x ? -16 : 16), y: m.y, speed: 120, near: 6, done: () => this.snap(m, [sonny]) });
  }

  // ---------- poop and baths ----------

  private poopCheck(dt: number): void {
    for (const d of this.dogs) {
      const t = (this.poopTimer.get(d) ?? 0) - dt;
      this.poopTimer.set(d, t);
      if (t > 0 || !this.isFree(d) || !this.opt.lawn.contains(d.x, d.y)) continue;
      this.poopTimer.set(d, Phaser.Math.Between(120000, 240000));
      this.setBusy(d, 'poop');
      d.command({ pose: 'sit' });
      this.say(d, '...', 1400);
      this.scene.time.delayedCall(1500, () => {
        const px = d.x + (d.flipX ? 12 : -12);
        const py = d.y + 2;
        const img = this.scene.add.image(px, py, 'obj-poop').setOrigin(0.5, 0.8).setDepth(py);
        this.poops.push({ img, x: px, y: py });
        // not a small chance of a dirty bottom
        if (Math.random() < 0.35) {
          d.dirty = true;
          this.say(d, '*uh oh*', 1600);
        }
        this.free(d);
      });
    }
  }

  private cleanPoop(p: Poop): void {
    p.img.destroy();
    this.poops = this.poops.filter((q) => q !== p);
    this.cleaned++;
    Sfx.step(0.08);
    Overlay.toast(this.cleaned === 1 ? 'Cleaned up. Good human.' : `Cleaned up (${this.cleaned} so far).`, 1800);
  }

  private async wash(): Promise<void> {
    const d = this.carriedDog();
    if (!d) return;
    Sfx.loop('creek', 0.4);
    for (let i = 0; i < 16; i++) {
      this.scene.time.delayedCall(i * 110, () => {
        const b = this.scene.add.image(this.opt.sink.x + Phaser.Math.Between(-10, 10), this.opt.sink.y - 10 + Phaser.Math.Between(-6, 4), 'obj-suds').setDepth(9600).setScale(Phaser.Math.FloatBetween(0.5, 1));
        this.scene.tweens.add({ targets: b, y: b.y - 14, alpha: 0, duration: 700, onComplete: () => b.destroy() });
      });
    }
    this.say(d, '*not happy*', 1600);
    await new Promise((r) => this.scene.time.delayedCall(1900, r));
    Sfx.stopLoop('creek');
    d.dirty = false;
    d.carried = false;
    d.setPosition(this.opt.sink.x + 20, this.opt.sink.y + 14);
    // the shake-off
    this.scene.tweens.add({ targets: d, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: 5, onComplete: () => d.setAngle(0) });
    d.hearts(3);
    Overlay.toast(`${d.dogName} is all clean!`, 2000);
    this.free(d);
    this.onWash?.(d.dogName);
  }

  // ---------- frame ----------

  update(dt: number): void {
    const now = this.scene.time.now;
    const p = this.player;

    // hold E to throw: the longer it's held, the further it goes
    if (this.hand?.kind === 'toy') {
      InputManager.clearInteract();
      if (InputManager.isDown('KeyQ') && !Overlay.isOpen() && this.thrower.charge < 0) this.dropToy();
      else {
        const power = this.thrower.update(dt, InputManager.isDown('KeyE') && !Overlay.isOpen(), (v) => Overlay.setPower(v));
        if (power !== null) this.throwToy(power);
      }
    } else this.thrower.cancel((v) => Overlay.setPower(v));

    // toys follow whoever has them
    for (const t of this.toys) {
      if (t.inHand) {
        const dir = facingVector(p.facing);
        t.img.setPosition(p.x + (dir.x || 0.6) * 9, p.y - 10).setDepth(p.y + 1);
      } else if (t.holder) {
        const h = t.holder;
        t.img.setPosition(h.x + (h.flipX ? -12 : 12), h.y - 9).setDepth(h.y + 1);
        t.x = h.x;
        t.y = h.y;
      } else if (!t.flying) {
        t.img.setPosition(t.x, t.y).setDepth(t.y);
      }
    }
    // treats in hand
    this.handImg.setVisible(this.hand?.kind === 'treats').setPosition(p.x + 9, p.y - 12).setDepth(p.y + 1);
    if (this.hand?.kind === 'treats') {
      Overlay.setHolding('treats', ` Treats × ${this.hand.n}`);
      this.treatReactions(dt);
    } else {
      if (this.hand?.kind === 'toy') Overlay.setHolding(this.hand.toy.kind, ' Hold E to throw · Q to put down');
      else Overlay.setHolding(null);
      for (const d of this.dogs) if (this.busy.get(d) === 'treat') this.free(d);
    }

    // nappers stay put
    for (const [d, at] of this.naps) {
      d.setPosition(at.x, at.y).setDepth(at.y + 40);
      d.setVelocity(0, 0);
    }

    // a carried dog rides in her arms
    const c = this.carriedDog();
    if (c) {
      c.setPosition(p.x + 4, p.y - 6).setDepth(p.y + 2);
      Overlay.setHolding('stink', ` Carrying ${c.dogName}`);
    }

    // stink lines over dirty dogs
    for (const d of this.dogs) {
      let s = this.stink.get(d);
      if (d.dirty) {
        if (!s) {
          s = this.scene.add.image(d.x, d.y, 'obj-stink').setAlpha(0.85);
          this.stink.set(d, s);
          this.scene.tweens.add({ targets: s, alpha: 0.4, duration: 500, yoyo: true, repeat: -1 });
        }
        s.setPosition(d.x + (d.flipX ? 12 : -12), d.y - 18).setDepth(d.y + 3);
      } else if (s) {
        s.destroy();
        this.stink.delete(d);
      }
    }

    if (!Overlay.isOpen()) {
      this.updatePile(dt);
      this.reunions(now);
      this.updatePlay(dt, now);
      this.pester(dt);
      this.poopCheck(dt);
    }
    // dog speech bubbles follow the dogs
    for (const d of this.dogs) {
      const sp = this.toScreen(d.x, d.y - 26);
      Overlay.placeBubble(`dog-${d.dogName}`, sp.x, sp.y);
    }
  }

  private toScreen(x: number, y: number): { x: number; y: number } {
    const cam = this.scene.cameras.main;
    const v = cam.worldView;
    const r = this.scene.game.canvas.getBoundingClientRect();
    return { x: r.left + (x - v.x) * cam.zoom, y: r.top + (y - v.y) * cam.zoom };
  }
}
