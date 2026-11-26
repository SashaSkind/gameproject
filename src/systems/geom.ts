export type Pt = readonly [number, number] | [number, number];

export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): { d: number; x: number; y: number; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + dx * t;
  const y = ay + dy * t;
  return { d: Math.hypot(px - x, py - y), x, y, t };
}

export function pointInPoly(x: number, y: number, poly: readonly Pt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export function bbox(poly: readonly Pt[]): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of poly) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}

/** A polyline with arc-length lookups. */
export class Polyline {
  readonly cum: number[] = [0];
  readonly length: number;

  constructor(readonly pts: readonly Pt[]) {
    for (let i = 1; i < pts.length; i++) {
      this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    this.length = this.cum[this.cum.length - 1];
  }

  /** Nearest point on the line: distance, position and arc-length. */
  nearest(x: number, y: number): { d: number; x: number; y: number; s: number; seg: number } {
    let best = { d: Infinity, x, y, s: 0, seg: 0 };
    for (let i = 0; i < this.pts.length - 1; i++) {
      const [ax, ay] = this.pts[i];
      const [bx, by] = this.pts[i + 1];
      const r = segDist(x, y, ax, ay, bx, by);
      if (r.d < best.d) best = { d: r.d, x: r.x, y: r.y, s: this.cum[i] + r.t * (this.cum[i + 1] - this.cum[i]), seg: i };
    }
    return best;
  }

  /** Point and unit direction at arc-length s. */
  at(s: number): { x: number; y: number; dx: number; dy: number } {
    s = Math.max(0, Math.min(this.length, s));
    let i = 0;
    while (i < this.cum.length - 2 && this.cum[i + 1] < s) i++;
    const [ax, ay] = this.pts[i];
    const [bx, by] = this.pts[i + 1];
    const seg = this.cum[i + 1] - this.cum[i] || 1;
    const t = (s - this.cum[i]) / seg;
    return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, dx: (bx - ax) / seg, dy: (by - ay) / seg };
  }
}
