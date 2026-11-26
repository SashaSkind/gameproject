import { SaveManager } from './SaveManager';

/** Small keepsake inventory (v1: mementos from finished chapters). */
class InventoryManagerImpl {
  has(item: string): boolean {
    return SaveManager.get().inventory.includes(item);
  }

  add(item: string): void {
    if (this.has(item)) return;
    SaveManager.get().inventory.push(item);
    SaveManager.save();
  }

  list(): string[] {
    return [...SaveManager.get().inventory];
  }

  remove(item: string): void {
    const inv = SaveManager.get().inventory;
    const i = inv.indexOf(item);
    if (i >= 0) inv.splice(i, 1);
    SaveManager.save();
  }

  count(item: string): number {
    return SaveManager.get().counts[item] ?? 0;
  }

  addCount(item: string, n = 1): number {
    const c = SaveManager.get().counts;
    c[item] = (c[item] ?? 0) + n;
    SaveManager.save();
    return c[item];
  }

  /** Remember a letter so it can be re-read from the bag. */
  addLetter(id: string): void {
    const l = SaveManager.get().letters;
    if (!l.includes(id)) l.push(id);
    SaveManager.save();
  }

  letters(): string[] {
    return [...SaveManager.get().letters];
  }
}

export const InventoryManager = new InventoryManagerImpl();
