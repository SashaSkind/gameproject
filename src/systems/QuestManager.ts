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
    if (!this.has('talkedMarchello')) return 'Talk to the dogs in the yard. Start with Marchello.';
    if (!this.has('code1')) return 'Find envelope 1 on the real Marchello, then enter its code at the Pogonip portal.';
    if (!this.has('pogonipDone')) return 'Go through the Pogonip portal by the patio.';
    if (!this.has('code2')) return 'Find envelope 2 in the real yard, then open the gate by the pool.';
    if (!this.has('code3')) return 'Go down the steps past the gate toward the creek.';
    if (!this.has('finished')) return 'Finish the walk down to the creek fence.';
    return 'Go to the real fence by the creek!';
  }
}

export const QuestManager = new QuestManagerImpl();
