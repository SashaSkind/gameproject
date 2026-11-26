const KEY = 'elsie-hunt-v1';

export interface SaveData {
  flags: Record<string, boolean>;
  inventory: string[];
  /** Where the player stood in the backyard, so returning puts her back near the right spot. */
  hubSpawn?: string;
}

function empty(): SaveData {
  return { flags: {}, inventory: [] };
}

/** localStorage-backed progress. Falls back to memory when storage is blocked. */
class SaveManagerImpl {
  private data: SaveData = empty();

  load(): SaveData {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        this.data = { ...empty(), ...parsed, flags: { ...(parsed.flags ?? {}) }, inventory: [...(parsed.inventory ?? [])] };
      }
    } catch {
      this.data = empty();
    }
    return this.data;
  }

  get(): SaveData {
    return this.data;
  }

  save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage blocked: progress lives in memory only */
    }
  }

  reset(): void {
    this.data = empty();
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }

  hasProgress(): boolean {
    return Object.keys(this.data.flags).length > 0;
  }
}

export const SaveManager = new SaveManagerImpl();
