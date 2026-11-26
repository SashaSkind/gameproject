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
}

export const InventoryManager = new InventoryManagerImpl();
