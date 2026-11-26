/** Anything the player can walk up to and press E on. */
export interface Interactable {
  x: number;
  y: number;
  radius: number;
  /** Prompt text, or null when it can't be used right now. */
  label(): string | null;
  action(): void | Promise<void>;
}

/** Pick the nearest usable interactable within reach. */
export function nearestInteractable(list: Interactable[], px: number, py: number): Interactable | null {
  let best: Interactable | null = null;
  let bestD = Infinity;
  for (const it of list) {
    const d = Math.hypot(it.x - px, it.y - py);
    if (d <= it.radius && d < bestD && it.label()) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
