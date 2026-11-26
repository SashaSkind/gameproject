import { CONTENT, normalizeCode } from '../config/content';
import { SaveManager } from './SaveManager';

/** Story flags, in the order they happen. */
export type Flag =
  | 'introSeen'
  | 'talkedMarchello'
  | 'code1'
  | 'pogonipDone'
  | 'code2'
  | 'halfwaySeen'
  | 'code3'
  | 'finished'
  | 'bonusAnnounced';

export type CodeId = 'code1' | 'code2' | 'code3';

class QuestManagerImpl {
  has(flag: Flag): boolean {
    return !!SaveManager.get().flags[flag];
  }

  set(flag: Flag): void {
    SaveManager.get().flags[flag] = true;
    SaveManager.save();
  }

  checkCode(id: CodeId, typed: string): boolean {
    return normalizeCode(typed) === normalizeCode(CONTENT.codes[id]);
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
    const steps: Array<{ id: CodeId; ready: boolean }> = [
      { id: 'code1', ready: true },
      { id: 'code2', ready: this.has('pogonipDone') },
      { id: 'code3', ready: this.has('code2') },
    ];
    const match = steps.find((s) => this.checkCode(s.id, pending!));
    const clear = () => {
      try {
        sessionStorage.removeItem('elsie-hunt-pending-code');
      } catch {
        /* ignore */
      }
    };
    if (!match) {
      clear();
      return null;
    }
    if (this.has(match.id)) {
      clear();
      return null;
    }
    if (!match.ready) return 'Hold on to that code. You will need it a bit later!';
    clear();
    this.set(match.id);
    return match.id === 'code1' ? 'Code accepted! The Pogonip portal is open.' : match.id === 'code2' ? 'Code accepted! The gate by the pool is open.' : 'Code accepted! The way down is clear.';
  }

  /** The clue text for the envelope she is looking for right now, if any. */
  currentClue(): string | null {
    if (!this.has('code1')) return this.has('talkedMarchello') ? CONTENT.marchello.first[2] : null;
    if (this.has('pogonipDone') && !this.has('code2')) return CONTENT.riddle2.text;
    if (this.has('code2') && !this.has('code3') && this.has('halfwaySeen')) return CONTENT.finale.halfway.text;
    return null;
  }

  /** Short label of what to do next, used by the menu. */
  objective(): string {
    if (!this.has('talkedMarchello') && !this.has('code1')) return 'Talk to Marchello in the yard.';
    if (!this.has('code1')) return 'Check the REAL Marchello\'s collar, then use the code at the glowing Pogonip portal.';
    if (!this.has('pogonipDone')) return 'Step into the Pogonip portal on the patio.';
    if (!this.has('code2')) return 'Solve the riddle, find envelope 2 in the real yard, then open the gate south of the pool.';
    if (!this.has('code3')) return 'Go through the gate and down the steps.';
    if (!this.has('finished')) return 'Keep going down to the creek fence.';
    return 'Go to the REAL fence by the creek!';
  }
}

export const QuestManager = new QuestManagerImpl();
