/**
 * Scene-independent input: WASD/arrows to move, E to interact, Esc for the menu,
 * plus a virtual joystick and interact button on touch screens.
 */
class InputManagerImpl {
  private keys = new Set<string>();
  private interactQueued = false;
  private escHandlers: Array<() => void> = [];
  private joy = { x: 0, y: 0 };
  /** When false (e.g. a dialog is open), movement and interact are ignored. */
  enabled = true;
  touch = false;
  private touchEls: HTMLElement[] = [];
  /** Scenes that use taps/clicks (the sky) hide the joystick. */
  touchSuppressed = false;

  init(uiRoot: HTMLElement): void {
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !e.repeat) this.interactQueued = true;
      if (e.code === 'Escape' && !e.repeat) this.escHandlers.forEach((h) => h());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    this.touch = 'ontouchstart' in window || window.matchMedia('(pointer: coarse)').matches;
    if (this.touch) this.buildTouchControls(uiRoot);
  }

  onEscape(h: () => void): void {
    this.escHandlers.push(h);
  }

  /** Normalized movement vector. */
  move(): { x: number; y: number } {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) {
      x = this.joy.x;
      y = this.joy.y;
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** True once per interact press. */
  consumeInteract(): boolean {
    const v = this.interactQueued && this.enabled;
    this.interactQueued = false;
    return v;
  }

  clearInteract(): void {
    this.interactQueued = false;
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  setTouchVisible(v: boolean): void {
    this.touchEls.forEach((el) => el.classList.toggle('hidden', !v || this.touchSuppressed));
  }

  private buildTouchControls(root: HTMLElement): void {
    const pad = document.createElement('div');
    pad.className = 'joystick';
    const knob = document.createElement('div');
    knob.className = 'knob';
    pad.appendChild(knob);
    root.appendChild(pad);

    const btn = document.createElement('button');
    btn.className = 'touch-btn';
    btn.textContent = 'E';
    root.appendChild(btn);
    this.touchEls = [pad, btn];

    let active: number | null = null;
    const R = 50;
    const update = (cx: number, cy: number) => {
      const r = pad.getBoundingClientRect();
      let dx = cx - (r.left + r.width / 2);
      let dy = cy - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > R) {
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const mag = Math.min(1, d / R);
      this.joy = mag < 0.2 ? { x: 0, y: 0 } : { x: (dx / R), y: (dy / R) };
    };
    const end = () => {
      active = null;
      this.joy = { x: 0, y: 0 };
      knob.style.transform = '';
    };
    pad.addEventListener('pointerdown', (e) => {
      active = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      update(e.clientX, e.clientY);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId === active) update(e.clientX, e.clientY);
    });
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.interactQueued = true;
      this.keys.add('KeyE');
    });
    const up = () => this.keys.delete('KeyE');
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  }
}

export const InputManager = new InputManagerImpl();
