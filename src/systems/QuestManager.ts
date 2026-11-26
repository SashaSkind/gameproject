import { CONTENT, normalizeCode } from '../config/content';
import { SaveManager } from './SaveManager';
import { InventoryManager } from './InventoryManager';

/** Story flags. Hunt steps also store `open-<id>` when their code has been entered. */
export type Flag =
  | 'introSeen'
  | 'talkedMarchello'
  | 'code1'
  | 'pogonipDone'
  | 'code2'
  | 'halfwaySeen'
  | 'code3'
  | 'finished'
  | `open-${string}`
  | `hintSeen-${string}`
  | `starWon-${string}`
  | `fed-${string}`
  | `washed-${string}`
  | `broke-${string}`
  | `sweater-${string}`;

export type CodeId = 'code3';
export type HuntStep = (typeof CONTENT.hunt)[number];

/** What each chapter leaves in the bag when it's won (also how we know it's done). */
export const KEEPSAKES: Record<string, string> = {
  ucsc: 'hiking-boots',
  pogonip: 'pogonip-star',
  oregon: 'oregon-pin',
  river: 'river-burger',
  boise: 'lightning-bolt',
  montenegro: 'summit-sticker',
  florida: 'everglades-gator',
  yosemite: 'bear-technically',
  sugarbowl: 'sick-day-tissues',
};

class QuestManagerImpl {
  has(flag: Flag): boolean {
    return !!SaveManager.get().flags[flag];
  }

  set(flag: Flag): void {
    SaveManager.get().flags[flag] = true;
    SaveManager.save();
  }

  checkCode(id: CodeId, typed: string): boolean {
    const t = normalizeCode(typed);
    return t === normalizeCode(CONTENT.codes[id]) || (id === 'code3' && CONTENT.code3Also.some((a) => normalizeCode(a) === t));
  }

  // ---------- the hunt chain ----------

  /** Has this step's code been entered (its portal is on the map / the gate is open)? */
  isOpen(id: string): boolean {
    if (id === 'gate') return this.has('code2');
    return this.has(`open-${id}`);
  }

  /** Has this step's chapter been won? */
  isDone(id: string): boolean {
    if (id === 'gate') return this.has('finished');
    if (id === 'pogonip') return this.has('pogonipDone');
    const k = KEEPSAKES[id];
    return !!k && InventoryManager.has(k);
  }

  /** The first step whose code hasn't been entered yet, or null when every code is in. */
  currentStep(): { index: number; step: HuntStep; ready: boolean } | null {
    const hunt = CONTENT.hunt;
    for (let i = 0; i < hunt.length; i++) {
      if (this.isOpen(hunt[i].id)) continue;
      const ready = i === 0 || this.isDone(hunt[i - 1].id);
      return { index: i, step: hunt[i], ready };
    }
    return null;
  }

  /** The step whose portal is open but whose chapter isn't won yet. */
  playing(): HuntStep | null {
    return CONTENT.hunt.find((s) => s.id !== 'gate' && this.isOpen(s.id) && !this.isDone(s.id)) ?? null;
  }

  checkHunt(step: HuntStep, typed: string): boolean {
    return normalizeCode(typed) === normalizeCode(step.code);
  }

  /** Mark a step's code as entered. */
  openStep(step: HuntStep): void {
    if (step.id === 'gate') this.set('code2');
    else this.set(`open-${step.id}`);
    if (step === CONTENT.hunt[0]) this.set('code1');
  }

  /** Steps with no envelope open on their own as soon as they're ready. Returns the steps that just opened. */
  autoOpen(): HuntStep[] {
    const opened: HuntStep[] = [];
    for (let guard = 0; guard < CONTENT.hunt.length; guard++) {
      const cur = this.currentStep();
      if (!cur || !cur.ready || cur.step.code || cur.step.task) break;
      this.openStep(cur.step);
      opened.push(cur.step);
    }
    return opened;
  }

  /** For a treat task: the dogs that still need a treat. */
  dogsLeft(step: HuntStep): string[] {
    return step.task ? step.task.dogs.filter((d) => !this.has(`fed-${step.id}-${d}`)) : [];
  }

  /** For a dirty-dogs hint: the dogs that still need a bath. */
  dirtyLeft(step: HuntStep): string[] {
    return step.hint?.kind === 'dirty' ? (step.hint.dogs ?? []).filter((d) => !this.has(`washed-${step.id}-${d}`)) : [];
  }

  chapterTitle(id: string): string {
    if (id === 'gate') return 'garden gate';
    return CONTENT.chapters.find((c) => c.id === id)?.title ?? id;
  }

  /**
   * A code that arrived via a QR link (?code=...). Applies it to the step it belongs to,
   * if the story has reached that step. Returns a message for the player, or null.
   */
  applyPendingCode(): string | null {
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem('elsie-hunt-pending-code');
    } catch {
      return null;
    }
    if (!pending) return null;
    const clear = () => {
      try {
        sessionStorage.removeItem('elsie-hunt-pending-code');
      } catch {
        /* ignore */
      }
    };
    const step = CONTENT.hunt.find((s) => s.code && this.checkHunt(s, pending!));
    if (!step) {
      clear();
      return null;
    }
    if (this.isOpen(step.id)) {
      clear();
      return null;
    }
    const cur = this.currentStep();
    if (!cur || cur.step !== step || !cur.ready) return 'Hold on to that code. You will need it a bit later!';
    clear();
    this.openStep(step);
    return step.id === 'gate' ? 'Code accepted! The gate by the pool is open.' : `Code accepted! The ${this.chapterTitle(step.id)} portal is open.`;
  }

  /** The clue text for the envelope she is looking for right now, if any. */
  currentClue(): string | null {
    const cur = this.currentStep();
    if (cur && cur.ready && (cur.step.code || cur.step.task)) {
      if (cur.index === 0 && !this.has('talkedMarchello')) return null;
      return cur.step.clue;
    }
    if (this.has('code2') && !this.has('code3') && this.has('halfwaySeen')) return CONTENT.finale.halfway.text;
    return null;
  }

  /** Short label of what to do next (objective tracker and menu). */
  objective(): string {
    const cur = this.currentStep();
    if (cur && cur.index === 0 && !this.has('talkedMarchello')) return 'Talk to Marchello in the yard.';
    const playing = this.playing();
    if (playing) return `Step into the ${this.chapterTitle(playing.id)} portal.`;
    if (cur) {
      if (cur.index === 0) return "Check the REAL Marchello's collar, then enter the code at the clue stone on the patio.";
      if (cur.ready && cur.step.task) return CONTENT.clueStone.glowing;
      if (cur.ready && cur.step.hint?.kind === 'dirty' && this.dirtyLeft(cur.step).length === 0) return 'All clean. Take a good look at the sink... and the REAL one.';
      if (cur.ready && cur.step.at === 'gate') return CONTENT.clueStone.gateAsks;
      if (cur.ready && cur.step.hint?.kind === 'broken') return 'Nola broke a sunbed. Fix it! (Tools are in the garage.)';
      if (cur.ready && cur.step.hint) return cur.step.clue;
      if (cur.ready) return 'Read the new hint by the clue stone, find the envelope, then enter its code.';
    }
    if (!this.has('code3')) return 'Go through the gate south of the pool and down the steps.';
    if (!this.has('finished')) return 'Keep going down to the creek fence.';
    return 'Go to the REAL fence by the creek!';
  }
}

export const QuestManager = new QuestManagerImpl();
