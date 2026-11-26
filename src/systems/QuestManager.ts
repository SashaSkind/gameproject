import { CONTENT, normalizeCode } from '../config/content';
import { SaveManager } from './SaveManager';

/** Story flags, in the order they happen. */
export type Flag =
  | 'introSeen'
  | 'talkedMarchello'
  | 'code1'
  | 'pogonipDone'
  | 'code2'
  | 'code3'
  | 'finished';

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

  /** Short label of what to do next, used by the menu. */
  objective(): string {
    if (!this.has('talkedMarchello')) return 'Talk to Marchello in the yard.';
    if (!this.has('code1')) return 'Check the REAL Marchello\'s collar, then use the code at the glowing Pogonip portal.';
    if (!this.has('pogonipDone')) return 'Step into the Pogonip portal on the patio.';
    if (!this.has('code2')) return 'Solve the riddle, find envelope 2 in the real yard, then open the gate south of the pool.';
    if (!this.has('code3')) return 'Go through the gate and down the steps.';
    if (!this.has('finished')) return 'Keep going down to the creek fence.';
    return 'Go to the REAL fence by the creek!';
  }
}

export const QuestManager = new QuestManagerImpl();
