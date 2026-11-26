import { CONTENT } from '../config/content';
import { InputManager } from '../systems/InputManager';
import { QuestManager } from '../systems/QuestManager';
import { Sfx } from '../systems/Sfx';
import { InventoryManager } from '../systems/InventoryManager';
import { ITEMS, LETTERS, type LetterDef } from '../config/objects';

export interface Line {
  speaker?: string;
  text: string;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** HTML overlay for dialogue, code entry, cards, menus, toasts and speech bubbles. */
class OverlayImpl {
  root!: HTMLElement;
  private open = 0;
  private promptEl!: HTMLElement;
  private toastEl: HTMLElement | null = null;
  private toastTimer = 0;
  private bubbles = new Map<string, { el: HTMLElement; until: number }>();
  private menuOpen = false;
  /** Set by Ctrl+Shift+K outside a code screen: the next menu opens with the hidden override row showing. */
  private revealStuck = false;
  private bagBtn!: HTMLButtonElement;
  private starBtn!: HTMLButtonElement;
  /** What the star shop can do in the scene that's running (set by main.ts). */
  shopHooks: {
    hint: () => Promise<boolean> | boolean;
    treats: (() => boolean) | null;
    skip: (() => boolean) | null;
    inYard: () => boolean;
  } | null = null;
  private powerEl!: HTMLElement;
  private holdEl!: HTMLElement;
  private starEl!: HTMLElement;
  private objectiveEl!: HTMLElement;
  onReset: (() => void) | null = null;
  /** TEMP QA: called when the QA skip is used and nothing is on screen (the scene jumps ahead one task). */
  onQaSkip: (() => void) | null = null;
  /** Hidden override: leave the current chapter and go back to the yard. */
  onGoHome: (() => void) | null = null;
  /** Fast-forward for whatever is on screen, newest last. */
  private skippers: Array<() => void> = [];

  private pushSkip(fn: () => void): () => void {
    this.skippers.push(fn);
    return () => {
      const i = this.skippers.lastIndexOf(fn);
      if (i >= 0) this.skippers.splice(i, 1);
    };
  }

  /** TEMP QA: close what's on screen, or ask the scene to do its next task. */
  qaSkip(): void {
    const top = this.skippers[this.skippers.length - 1];
    if (top) top();
    else if (!this.isOpen()) this.onQaSkip?.();
  }

  init(root: HTMLElement): void {
    this.root = root;
    this.promptEl = el('div', 'prompt hidden');
    root.appendChild(this.promptEl);

    this.objectiveEl = el('div', 'objective hidden');
    root.appendChild(this.objectiveEl);

    const hud = el('div', 'hud');
    this.starBtn = el('button', 'btn small secondary star-btn hidden');
    this.starBtn.title = 'Star shop';
    this.starBtn.addEventListener('click', () => void this.starShop());
    hud.appendChild(this.starBtn);
    this.bagBtn = el('button', 'btn small secondary', 'Bag');
    this.bagBtn.addEventListener('click', () => void this.bag());
    hud.appendChild(this.bagBtn);
    this.starEl = el('div', 'star-count hidden');
    root.appendChild(this.starEl);
    this.powerEl = el('div', 'power hidden');
    this.powerEl.appendChild(el('div', 'power-fill'));
    root.appendChild(this.powerEl);
    this.holdEl = el('div', 'holding hidden');
    root.appendChild(this.holdEl);
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT') return;
      if ((e.code === 'KeyI' || e.code === 'KeyB') && !this.isOpen() && !e.repeat) void this.bag();
    });
    const muteBtn = el('button', 'btn small secondary', '♪ On');
    let muted = false;
    try {
      muted = localStorage.getItem('elsie-hunt-muted') === '1';
    } catch {
      /* ignore */
    }
    const applyMute = () => {
      Sfx.setMuted(muted);
      muteBtn.textContent = muted ? '♪ Off' : '♪ On';
    };
    applyMute();
    muteBtn.addEventListener('click', () => {
      muted = !muted;
      try {
        localStorage.setItem('elsie-hunt-muted', muted ? '1' : '0');
      } catch {
        /* ignore */
      }
      applyMute();
    });
    hud.appendChild(muteBtn);
    const menuBtn = el('button', 'btn small secondary', 'Menu');
    menuBtn.addEventListener('click', () => this.menu());
    hud.appendChild(menuBtn);
    root.appendChild(hud);

    if (CONTENT.qaSkip) {
      const qa = el('button', 'btn small qa-skip', 'QA skip ⏭');
      qa.title = 'Testing only: do the next step (also the ` key)';
      qa.addEventListener('click', (e) => {
        e.stopPropagation();
        this.qaSkip();
      });
      root.appendChild(qa);
      window.addEventListener('keydown', (e) => {
        if (e.code === 'Backquote' && !e.repeat && (e.target as HTMLElement | null)?.tagName !== 'INPUT') {
          e.preventDefault();
          this.qaSkip();
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === `Key${CONTENT.skip.key}` && !this.isOpen()) {
        e.preventDefault();
        this.revealStuck = true;
        void this.menu();
      }
    });

    InputManager.onEscape(() => {
      if (!this.isOpen()) this.menu();
    });
  }

  isOpen(): boolean {
    return this.open > 0;
  }

  begin(): void {
    this.open++;
    InputManager.enabled = false;
    InputManager.setTouchVisible(false);
    this.setPrompt(null);
  }

  end(): void {
    this.open = Math.max(0, this.open - 1);
    if (this.open === 0) {
      // Defer so the key press that closed the dialog doesn't also trigger the game.
      setTimeout(() => {
        if (this.open === 0) {
          InputManager.clearInteract();
          InputManager.enabled = true;
          InputManager.setTouchVisible(true);
        }
      }, 60);
    }
  }

  /** A burst of confetti across the screen. */
  confetti(n = 70): void {
    const colors = ['#e0684b', '#ffd34d', '#5aa66b', '#8fd3ff', '#f6a6c1', '#c9a6ff'];
    for (let i = 0; i < n; i++) {
      const c = el('div', 'confetti');
      c.style.left = `${Math.random() * 100}%`;
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = `${Math.random() * 0.4}s`;
      c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
      c.style.setProperty('--drift', `${Math.random() * 160 - 80}px`);
      c.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
      if (Math.random() < 0.4) c.style.borderRadius = '50%';
      this.root.appendChild(c);
      setTimeout(() => c.remove(), 3500);
    }
  }

  /** Small "what's next" tracker in the top-left corner. */
  setObjective(text: string | null): void {
    if (!text) {
      this.objectiveEl.classList.add('hidden');
      return;
    }
    if (this.objectiveEl.textContent !== text) {
      this.objectiveEl.textContent = text;
      this.objectiveEl.classList.remove('pulse');
      void this.objectiveEl.offsetWidth;
      this.objectiveEl.classList.add('pulse');
    }
    this.objectiveEl.classList.remove('hidden');
  }

  /** Bottom-of-screen interact hint. */
  setPrompt(text: string | null): void {
    if (!text || this.isOpen()) {
      this.promptEl.classList.add('hidden');
      return;
    }
    const key = InputManager.touch ? 'E' : 'E';
    this.promptEl.innerHTML = '';
    this.promptEl.append(el('span', 'key', key), document.createTextNode(text));
    this.promptEl.classList.remove('hidden');
  }

  toast(text: string, ms = 2600): void {
    this.toastEl?.remove();
    clearTimeout(this.toastTimer);
    const t = el('div', 'toast', text);
    this.root.appendChild(t);
    this.toastEl = t;
    this.toastTimer = window.setTimeout(() => t.remove(), ms);
  }

  /** Step through dialogue lines. Advance with E / Enter / Space / click; go back a line with Q / ← / Backspace. */
  dialogue(lines: Array<Line | string>, speaker?: string): Promise<void> {
    const list: Line[] = lines.map((l) => (typeof l === 'string' ? { speaker, text: l } : l));
    if (list.length === 0) return Promise.resolve();
    this.begin();
    return new Promise((resolve) => {
      const box = el('div', 'dialogue');
      const sp = el('div', 'speaker');
      const tx = el('div', 'text');
      const foot = el('div', 'dlg-foot');
      const back = el('button', 'dlg-back', '◀ back');
      back.type = 'button';
      const count = el('span', 'dlg-count');
      const more = el('div', 'more');
      foot.append(back, count, more);
      box.append(sp, tx, foot);
      this.root.appendChild(box);
      let i = 0;
      let typing = 0;
      let full = '';
      const show = (instant = false) => {
        const l = list[i];
        sp.textContent = l.speaker ?? '';
        sp.classList.toggle('hidden', !l.speaker);
        full = l.text;
        more.textContent = i < list.length - 1 ? 'next ▶' : 'close ▶';
        back.classList.toggle('invisible', i === 0);
        count.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : '';
        clearInterval(typing);
        if (instant) {
          tx.textContent = full;
          return;
        }
        tx.textContent = '';
        let n = 0;
        typing = window.setInterval(() => {
          n += 2;
          tx.textContent = full.slice(0, n);
          if (n >= full.length) clearInterval(typing);
        }, 18);
      };
      const advance = () => {
        if (tx.textContent !== full) {
          clearInterval(typing);
          tx.textContent = full;
          return;
        }
        i++;
        if (i >= list.length) finish();
        else show();
      };
      const goBack = () => {
        if (i === 0) return;
        i--;
        show(true);
        Sfx.step(0.04);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (['KeyE', 'Enter', 'Space', 'Escape', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
          advance();
        } else if (['KeyQ', 'ArrowLeft', 'Backspace'].includes(e.code)) {
          e.preventDefault();
          goBack();
        }
      };
      const finish = () => {
        clearInterval(typing);
        window.removeEventListener('keydown', onKey);
        unskip();
        box.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(finish);
      box.addEventListener('click', advance);
      back.addEventListener('click', (e) => {
        e.stopPropagation();
        goBack();
      });
      // Attach after this tick so the key press that opened the dialog doesn't skip a line.
      setTimeout(() => window.addEventListener('keydown', onKey), 80);
      show();
    });
  }

  /** Simple card with a title, text, optional riddle block and a button. */
  card(opts: { title: string; text?: string; riddle?: string; button?: string; night?: boolean; after?: string }): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card' + (opts.night ? ' night' : ''));
      card.appendChild(el('h2', '', opts.title));
      if (opts.text) card.appendChild(el('p', '', opts.text));
      if (opts.riddle) card.appendChild(el('div', 'riddle', opts.riddle));
      if (opts.after) card.appendChild(el('p', '', opts.after));
      const row = el('div', 'row');
      const ok = el('button', 'btn', opts.button ?? 'OK');
      row.appendChild(ok);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space' || e.code === 'Escape') {
          e.preventDefault();
          done();
        }
      };
      const done = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      ok.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 250);
    });
  }

  /** Icon URL for an object/item sprite. */
  icon(name: string): string {
    return `assets/obj/${name}.png`;
  }

  /** Throw power meter (0..1), or null to hide it. */
  setPower(p: number | null): void {
    if (p === null) {
      this.powerEl.classList.add('hidden');
      return;
    }
    this.powerEl.classList.remove('hidden');
    const f = this.powerEl.firstElementChild as HTMLElement;
    f.style.width = `${Math.round(p * 100)}%`;
    f.style.background = p < 0.4 ? '#5aa66b' : p < 0.75 ? '#ffd35a' : '#e8705a';
  }

  /** What Elsie is holding (shown above the prompt), or null. */
  private holdKey = '';

  setHolding(icon: string | null, text = ''): void {
    const key = `${icon}|${text}`;
    if (key === this.holdKey) return;
    this.holdKey = key;
    if (!icon) {
      this.holdEl.classList.add('hidden');
      return;
    }
    this.holdEl.innerHTML = '';
    const img = el('img');
    img.src = this.icon(icon);
    img.alt = '';
    this.holdEl.append(img, document.createTextNode(text));
    this.holdEl.classList.remove('hidden');
  }

  /** A newer version of the game is live: offer a reload (progress is saved). */
  showUpdate(): void {
    if (this.root.querySelector('.update-btn')) return;
    const b = el('button', 'btn small update-btn', '✨ Update the game');
    b.title = 'A newer version is ready. Your progress is saved.';
    b.addEventListener('click', () => window.location.reload());
    this.root.appendChild(b);
  }

  /** Golden-star counter (it opens the star shop). Hidden until she has had a star. */
  refreshStars(): void {
    const n = InventoryManager.count('star');
    const ever = n > 0 || InventoryManager.count('starFound') > 0 || InventoryManager.count('starEarned') > 0;
    this.starBtn.classList.toggle('hidden', !ever);
    this.starBtn.innerHTML = '';
    const img = el('img');
    img.src = this.icon('star');
    img.alt = '';
    this.starBtn.append(img, document.createTextNode(` ${n}`));
    this.starEl.classList.add('hidden');
  }

  /** Kept for older callers. */
  setStars(_n: number, _total: number): void {
    this.refreshStars();
  }

  /** Spend golden stars on hints, treats or a skip. */
  async starShop(): Promise<void> {
    if (this.isOpen()) return;
    const S = CONTENT.starShop;
    const hooks = this.shopHooks;
    const inYard = hooks?.inYard() ?? true;
    const cur = QuestManager.currentStep();
    const sashaText = cur && cur.ready && (cur.step.code || cur.step.task) ? cur.step.sashaHint : QuestManager.has('code2') && !QuestManager.has('code3') && QuestManager.has('halfwaySeen') ? CONTENT.finale.sashaHint : null;
    type Item = { id: string; name: string; cost: number; desc: string; ok: boolean };
    const items: Item[] = [
      { id: 'hint', name: S.hint.name, cost: S.hint.cost, desc: inYard ? 'Shows you what to do next.' : 'A tip (or a little help) for this game.', ok: true },
      { id: 'sasha', name: S.sasha.name, cost: S.sasha.cost, desc: sashaText ? S.sasha.desc : S.noSasha, ok: !!sashaText },
    ];
    if (inYard && hooks?.treats) items.push({ id: 'treats', name: S.treats.name, cost: S.treats.cost, desc: S.treats.desc, ok: true });
    if (!inYard && hooks?.skip) items.push({ id: 'skip', name: S.skip.name, cost: S.skip.cost, desc: S.skip.desc, ok: true });

    this.begin();
    const pick = await new Promise<Item | null>((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card shop');
      card.appendChild(el('h2', '', S.title));
      const bal = el('p', 'shop-balance');
      const star = el('img');
      star.src = this.icon('star');
      star.alt = '';
      bal.append(star, document.createTextNode(` You have ${InventoryManager.count('star')}`));
      card.append(bal, el('p', 'shop-intro', S.intro));
      const list = el('div', 'shop-list');
      for (const it of items) {
        const b = el('button', 'btn secondary shop-item');
        b.type = 'button';
        const afford = InventoryManager.count('star') >= it.cost;
        b.disabled = !it.ok || !afford;
        const cost = el('span', 'shop-cost', `${it.cost} ⭐`);
        const txt = el('span', 'shop-text');
        txt.append(el('b', '', it.name), el('small', '', !afford && it.ok ? S.notEnough : it.desc));
        b.append(cost, txt);
        b.addEventListener('click', () => done(it));
        list.appendChild(b);
      }
      card.appendChild(list);
      const row = el('div', 'row');
      const close = el('button', 'btn', 'Close');
      close.addEventListener('click', () => done(null));
      row.appendChild(close);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Escape') done(null);
      };
      const done = (v: Item | null) => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        resolve(v);
      };
      const unskip = this.pushSkip(() => done(null));
      setTimeout(() => window.addEventListener('keydown', onKey), 100);
    });
    this.end();
    if (!pick) return;
    if (InventoryManager.count('star') < pick.cost) return;
    let used = true;
    if (pick.id === 'sasha' && sashaText) {
      await this.card({ title: `${S.sashaName}'s hint`, riddle: sashaText, button: 'Thanks!' });
    } else if (pick.id === 'hint') {
      used = !!(await (hooks?.hint() ?? false));
    } else if (pick.id === 'treats') {
      used = hooks?.treats?.() ?? false;
    } else if (pick.id === 'skip') {
      used = hooks?.skip?.() ?? false;
    }
    if (used) {
      InventoryManager.addCount('star', -pick.cost);
      Sfx.twinkle(1.2);
      this.refreshStars();
    }
  }

  /** Full-screen reader for notes, letters and photos. */
  reader(def: LetterDef): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop reader-backdrop');
      const style = def.style ?? 'note';
      const paper = el('div', `reader reader-${style}`);
      if (style === 'photo') {
        const frame = el('div', 'polaroid');
        if (def.image) {
          const img = el('img');
          img.src = def.image;
          img.alt = def.caption ?? def.title;
          frame.appendChild(img);
        } else {
          frame.appendChild(el('div', 'polaroid-empty', 'Photo goes here'));
        }
        frame.appendChild(el('div', 'polaroid-caption', def.caption ?? def.title));
        paper.appendChild(frame);
      } else {
        paper.appendChild(el('h2', '', def.title));
        paper.appendChild(el('div', 'reader-text', def.text));
      }
      const row = el('div', 'row');
      const exit = el('button', 'btn', 'Exit');
      row.appendChild(exit);
      paper.appendChild(row);
      back.appendChild(paper);
      this.root.appendChild(back);
      const done = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      const onKey = (e: KeyboardEvent) => {
        if (['Escape', 'Enter', 'KeyE', 'Space'].includes(e.code)) {
          e.preventDefault();
          done();
        }
      };
      exit.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 300);
    });
  }

  /** "You got an item" pop-up. */
  itemGet(itemId: string, count?: number): Promise<void> {
    const it = ITEMS[itemId];
    if (!it) return Promise.resolve();
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card item-get');
      const img = el('img');
      img.src = this.icon(it.icon);
      img.alt = '';
      card.appendChild(img);
      card.appendChild(el('h2', '', it.name));
      card.appendChild(el('p', '', count ? `${it.text} (${count} found)` : it.text));
      const row = el('div', 'row');
      const ok = el('button', 'btn', 'OK');
      row.appendChild(ok);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const done = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      const onKey = (e: KeyboardEvent) => {
        if (['Escape', 'Enter', 'KeyE', 'Space'].includes(e.code)) {
          e.preventDefault();
          done();
        }
      };
      ok.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 300);
    });
  }

  /** Combination lock with digit wheels. Resolves true when the right code is set. */
  combo(title: string, length: number, check: (code: string) => boolean): Promise<boolean> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card combo');
      card.appendChild(el('h2', '', title));
      card.appendChild(el('p', '', 'Turn the wheels, then try the lock. (Arrow keys work too.)'));
      const wheels = el('div', 'wheels');
      const digits = new Array(length).fill(0);
      let sel = 0;
      const cells: HTMLElement[] = [];
      const render = () => cells.forEach((c, i) => {
        (c.querySelector('.digit') as HTMLElement).textContent = String(digits[i]);
        c.classList.toggle('sel', i === sel);
      });
      for (let i = 0; i < length; i++) {
        const c = el('div', 'wheel');
        const up = el('button', 'btn small secondary', '▲');
        const dn = el('button', 'btn small secondary', '▼');
        up.setAttribute('aria-label', `Digit ${i + 1} up`);
        dn.setAttribute('aria-label', `Digit ${i + 1} down`);
        up.addEventListener('click', () => { digits[i] = (digits[i] + 1) % 10; sel = i; render(); });
        dn.addEventListener('click', () => { digits[i] = (digits[i] + 9) % 10; sel = i; render(); });
        c.append(up, el('div', 'digit', '0'), dn);
        cells.push(c);
        wheels.appendChild(c);
      }
      card.appendChild(wheels);
      const err = el('div', 'error');
      card.appendChild(err);
      const row = el('div', 'row');
      const exit = el('button', 'btn secondary', 'Exit');
      const tryBtn = el('button', 'btn', 'Try the lock');
      row.append(exit, tryBtn);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      render();
      const finish = (v: boolean) => {
        window.removeEventListener('keydown', onKey, true);
        unskip();
        back.remove();
        this.end();
        resolve(v);
      };
      const unskip = this.pushSkip(() => finish(true));
      const attempt = () => {
        if (check(digits.join(''))) {
          this.confetti(40);
          tryBtn.textContent = 'Click!';
          setTimeout(() => finish(true), 450);
        } else {
          err.textContent = 'It won\'t budge.';
          card.classList.remove('shake');
          void card.offsetWidth;
          card.classList.add('shake');
        }
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.shiftKey && e.code === `Key${CONTENT.skip.key}`) { e.preventDefault(); finish(true); return; }
        const k = e.code;
        if (k === 'ArrowLeft' || k === 'KeyA') sel = (sel + length - 1) % length;
        else if (k === 'ArrowRight' || k === 'KeyD') sel = (sel + 1) % length;
        else if (k === 'ArrowUp' || k === 'KeyW') digits[sel] = (digits[sel] + 1) % 10;
        else if (k === 'ArrowDown' || k === 'KeyS') digits[sel] = (digits[sel] + 9) % 10;
        else if (/^Digit\d$/.test(k)) { digits[sel] = Number(k.slice(5)); sel = Math.min(length - 1, sel + 1); }
        else if (k === 'Enter') attempt();
        else if (k === 'Escape') finish(false);
        else return;
        e.preventDefault();
        e.stopPropagation();
        render();
      };
      setTimeout(() => window.addEventListener('keydown', onKey, true), 200);
      exit.addEventListener('click', () => finish(false));
      tryBtn.addEventListener('click', attempt);
    });
  }

  /** The bag: items carried, golden stars, and every note and letter found so far. */
  async bag(): Promise<void> {
    if (this.isOpen()) return;
    this.begin();
    let reread: string | null = null;
    await new Promise<void>((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card bag');
      card.appendChild(el('h2', '', 'Bag'));
      const items = InventoryManager.list().filter((i) => ITEMS[i]);
      const stars = InventoryManager.count('star');
      const grid = el('div', 'bag-grid');
      for (const id of items) {
        const it = ITEMS[id];
        const cell = el('div', 'bag-item');
        const img = el('img');
        img.src = this.icon(it.icon);
        img.alt = '';
        cell.append(img, el('b', '', it.name), el('span', '', it.text));
        grid.appendChild(cell);
      }
      if (stars) {
        const cell = el('div', 'bag-item');
        const img = el('img');
        img.src = this.icon('star');
        img.alt = '';
        cell.append(img, el('b', '', `Golden stars × ${stars}`), el('span', '', ITEMS.star.text));
        grid.appendChild(cell);
      }
      if (!items.length && !stars) grid.appendChild(el('p', 'bag-empty', 'Nothing yet. Look under rocks, in pots, behind levers...'));
      card.appendChild(grid);
      const letters = InventoryManager.letters().filter((l) => LETTERS[l]);
      if (letters.length) {
        card.appendChild(el('h3', '', 'Notes and letters'));
        const list = el('div', 'bag-letters');
        for (const id of letters) {
          const b = el('button', 'btn small secondary', LETTERS[id].title);
          b.addEventListener('click', () => {
            reread = id;
            done();
          });
          list.appendChild(b);
        }
        card.appendChild(list);
      }
      const row = el('div', 'row');
      const exit = el('button', 'btn', 'Close');
      row.appendChild(exit);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const done = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        resolve();
      };
      const unskip = this.pushSkip(done);
      const onKey = (e: KeyboardEvent) => {
        if (['Escape', 'KeyI', 'KeyB'].includes(e.code)) {
          e.preventDefault();
          done();
        }
      };
      exit.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 200);
    });
    this.end();
    if (reread) {
      await this.reader(LETTERS[reread]);
      void this.bag();
    }
  }

  /** Pick one of several answers. Resolves with the chosen index. */
  choice(question: string, options: string[]): Promise<number> {
    this.begin();
    const box = el('div', 'dialogue choice');
    box.appendChild(el('div', 'text', question));
    const list = el('div', 'choices');
    box.appendChild(list);
    this.root.appendChild(box);
    return this.choiceButtons(list, options).then((i) => {
      box.remove();
      this.end();
      return i;
    });
  }

  /**
   * Fill `list` with lettered answer buttons (A, B, C...). Pick by clicking, by pressing the letter (or 1, 2, 3),
   * or with the arrow keys and Enter / E. Resolves with the chosen index.
   */
  choiceButtons(list: HTMLElement, options: string[]): Promise<number> {
    return new Promise((resolve) => {
      list.innerHTML = '';
      const letters = 'ABCDEFGH';
      let sel = -1;
      const btns = options.map((o, i) => {
        const b = el('button', 'btn secondary choice-btn');
        b.type = 'button';
        b.append(el('span', 'choice-key', letters[i]), el('span', 'choice-text', o));
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          pick(i);
        });
        b.addEventListener('pointerenter', () => mark(i));
        list.appendChild(b);
        return b;
      });
      const mark = (i: number) => {
        sel = i;
        btns.forEach((b, k) => b.classList.toggle('sel', k === i));
      };
      let picked = false;
      const pick = (i: number) => {
        if (picked) return;
        picked = true;
        mark(i);
        window.removeEventListener('keydown', onKey, true);
        unskip();
        Sfx.step(0.05);
        setTimeout(() => resolve(i), 120);
      };
      const unskip = this.pushSkip(() => pick(0));
      const onKey = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const letter = e.code.startsWith('Key') ? letters.indexOf(e.code.slice(3)) : -1;
        const digit = /^Digit[1-9]$/.test(e.code) ? Number(e.code.slice(5)) - 1 : -1;
        const n = letter >= 0 && letter < options.length ? letter : digit >= 0 && digit < options.length ? digit : -1;
        if (n >= 0 && !(e.code === 'KeyE' && sel >= 0)) pick(n);
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') mark((sel + 1) % options.length);
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') mark((sel + options.length - 1 + (sel < 0 ? 1 : 0)) % options.length);
        else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') && sel >= 0) pick(sel);
        else return;
        e.preventDefault();
        e.stopPropagation();
      };
      // after this tick, so the press that opened the question doesn't answer it
      setTimeout(() => window.addEventListener('keydown', onKey, true), 120);
    });
  }

  /** The final letter: sits low on the screen so the scene above stays visible. */
  letter(opts: { title: string; text: string; after?: string; button?: string }): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop letter-backdrop');
      const card = el('div', 'card letter');
      card.appendChild(el('h2', '', opts.title));
      card.appendChild(el('div', 'letter-text', opts.text));
      if (opts.after) card.appendChild(el('p', 'letter-after', opts.after));
      const row = el('div', 'row');
      const ok = el('button', 'btn', opts.button ?? 'OK');
      row.appendChild(ok);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const done = () => {
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      ok.addEventListener('click', done);
    });
  }

  /**
   * The final letter, delivered: a sealed envelope drops in; tap (or E) and the seal pops, the flap opens,
   * the letter slides out and unfolds, and the lines appear one by one.
   */
  /** A wall of small photos (end of a chapter). Tap one to see it big; the button carries on. */
  photoWall(title: string, photos: Array<{ src: string; caption: string; open: () => Promise<void> }>): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card photo-wall');
      card.appendChild(el('h2', '', title));
      const grid = el('div', 'wall-grid');
      photos.forEach((p, i) => {
        const f = el('button', 'wall-photo');
        f.type = 'button';
        f.style.transform = `rotate(${((i * 37) % 7) - 3}deg)`;
        const img = el('img');
        img.src = p.src;
        img.alt = p.caption;
        img.loading = 'lazy';
        f.append(img, el('span', '', p.caption));
        f.addEventListener('click', async () => {
          back.style.visibility = 'hidden';
          await p.open();
          back.style.visibility = 'visible';
        });
        grid.appendChild(f);
      });
      card.appendChild(grid);
      const row = el('div', 'row');
      const ok = el('button', 'btn', 'Back to the yard');
      row.appendChild(ok);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const done = () => {
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      ok.addEventListener('click', done);
    });
  }

  /**
   * The final letter, sealed: it drops in and stays closed (the real one is given in person).
   * A line under it says so, then the button carries on.
   */
  sealedLetter(opts: { note: string; after?: string; button?: string; from?: string }): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop env-backdrop');
      const stage = el('div', 'env-stage sealed');
      const env = el('div', 'envelope');
      env.append(el('div', 'env-back'), el('div', 'env-front'), el('div', 'env-flap'), el('div', 'env-seal', '♥'), el('div', 'env-to', opts.from ?? `For ${CONTENT.playerName}`));
      const words = el('div', 'env-sealed-text');
      words.append(el('p', 'env-note', opts.note));
      if (opts.after) words.append(el('p', 'env-after', opts.after));
      const row = el('div', 'row');
      const ok = el('button', 'btn', opts.button ?? 'OK');
      row.appendChild(ok);
      words.appendChild(row);
      stage.append(env, words);
      back.appendChild(stage);
      this.root.appendChild(back);
      const done = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(done);
      const onKey = (e: KeyboardEvent) => {
        if (['KeyE', 'Enter', 'Space'].includes(e.code)) {
          e.preventDefault();
          done();
        }
      };
      ok.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 1500);
    });
  }

  envelopeLetter(opts: { title: string; text: string; after?: string; button?: string; from?: string }): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop env-backdrop');
      const stage = el('div', 'env-stage');
      const env = el('div', 'envelope');
      const flap = el('div', 'env-flap');
      const seal = el('div', 'env-seal', '♥');
      const front = el('div', 'env-front');
      const to = el('div', 'env-to', opts.from ?? `For ${CONTENT.playerName}`);
      env.append(el('div', 'env-back'), front, flap, seal, to);
      const hint = el('div', 'env-hint', InputManager.touch ? 'Tap to open' : 'Click or press E to open');
      const paper = el('div', 'card letter env-paper');
      paper.appendChild(el('h2', '', opts.title));
      const body = el('div', 'letter-text');
      opts.text.split('\n').forEach((line, i) => {
        const span = el('div', 'letter-line', line || '\u00a0');
        span.style.animationDelay = `${1.1 + i * 0.35}s`;
        body.appendChild(span);
      });
      paper.appendChild(body);
      if (opts.after) {
        const a = el('p', 'letter-after', opts.after);
        a.style.animationDelay = `${1.4 + opts.text.split('\n').length * 0.35}s`;
        paper.appendChild(a);
      }
      const row = el('div', 'row');
      const ok = el('button', 'btn', opts.button ?? 'OK');
      row.appendChild(ok);
      paper.appendChild(row);
      stage.append(env, hint, paper);
      back.appendChild(stage);
      this.root.appendChild(back);

      let stageN = 0;
      const open = () => {
        if (stageN !== 0) return;
        stageN = 1;
        hint.classList.add('gone');
        seal.classList.add('pop');
        Sfx.pop();
        setTimeout(() => {
          flap.classList.add('open');
          Sfx.rustle(0, 0.25);
        }, 280);
        setTimeout(() => {
          env.classList.add('down');
          paper.classList.add('out');
          Sfx.chime();
        }, 1050);
        setTimeout(() => {
          stageN = 2;
          ok.focus();
        }, 1900);
      };
      const done = () => {
        if (stageN === 0) {
          open();
          return;
        }
        if (stageN < 2) return;
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(() => {
        stageN = 2;
        done();
      });
      const onKey = (e: KeyboardEvent) => {
        if (['KeyE', 'Enter', 'Space'].includes(e.code)) {
          e.preventDefault();
          if (stageN === 0) open();
        }
      };
      env.addEventListener('click', open);
      hint.addEventListener('click', open);
      ok.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 400);
    });
  }

  /**
   * Code entry with a manual text box. Resolves true when the right code is entered
   * (or the hidden skip is used), false when cancelled.
   */
  codeEntry(opts: { title: string; prompt: string; check: (code: string) => boolean; night?: boolean; clue?: string; letters?: number; groups?: number[]; sep?: string; placeholder?: string }): Promise<boolean> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card' + (opts.night ? ' night' : ''));
      const h = el('h2', '', opts.title);
      card.appendChild(h);
      card.appendChild(el('p', '', opts.prompt));
      if (opts.clue) {
        const details = el('details', 'clue');
        details.appendChild(el('summary', '', 'Show the clue again'));
        details.appendChild(el('div', 'riddle', opts.clue));
        card.appendChild(details);
      }
      const form = el('form');
      const input = el('input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'characters');
      input.placeholder = opts.placeholder ?? 'CODE';
      const err = el('div', 'error');
      const row = el('div', 'row');
      const cancel = el('button', 'btn secondary', 'Back');
      cancel.type = 'button';
      const ok = el('button', 'btn', 'Unlock');
      ok.type = 'submit';
      row.append(cancel, ok);
      if (opts.letters) {
        // one box per letter: _ _ _ (the real input sits invisibly on top so phones get a keyboard)
        const n = opts.letters;
        input.maxLength = n + 6;
        input.placeholder = '';
        input.className = 'slots-input';
        const wrap = el('div', 'slots');
        const boxes = Array.from({ length: n }, () => el('div', 'slot', '_'));
        // optional groups (e.g. a date: 2 / 2 / 4)
        const breaks = new Set<number>();
        let acc = 0;
        for (const g of opts.groups ?? []) {
          acc += g;
          if (acc < n) breaks.add(acc);
        }
        if (n > 6) wrap.classList.add('small');
        if (n > 9) wrap.classList.add('tiny');
        boxes.forEach((b, i) => {
          if (breaks.has(i)) wrap.appendChild(el('div', 'slot-sep', opts.sep ?? '/'));
          wrap.appendChild(b);
        });
        wrap.appendChild(input);
        const paint = () => {
          const v = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
          boxes.forEach((b, i) => {
            b.textContent = v[i] ?? '_';
            b.classList.toggle('filled', !!v[i]);
            b.classList.toggle('cur', i === Math.min(v.length, n - 1));
          });
        };
        input.addEventListener('input', () => {
          // letters and digits only, so "tunnel falls" or "10/12/2023" both fit the boxes
          const clean = input.value.replace(/[^A-Za-z0-9]/g, '').slice(0, n);
          if (clean !== input.value) input.value = clean;
          setTimeout(paint, 0);
        });
        wrap.addEventListener('click', () => input.focus());
        paint();
        form.append(wrap, err, row);
      } else form.append(input, err, row);
      card.appendChild(form);
      back.appendChild(card);
      this.root.appendChild(back);
      // Don't let the E press that opened this screen type into the box.
      const openedAt = performance.now();
      input.addEventListener('input', () => {
        if (performance.now() - openedAt < 400) input.value = '';
      });
      setTimeout(() => input.focus(), 50);

      const finish = (v: boolean) => {
        window.removeEventListener('keydown', onKey, true);
        unskip();
        back.remove();
        this.end();
        resolve(v);
      };
      const unskip = this.pushSkip(() => finish(true));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (opts.check(input.value)) {
          err.textContent = '';
          ok.textContent = 'Yes!';
          this.confetti();
          card.style.borderColor = 'var(--ok)';
          setTimeout(() => finish(true), 500);
        } else {
          err.textContent = input.value.trim() ? "Hmm, that's not it. Try again!" : opts.placeholder ? 'Type your answer.' : 'Type the code from the envelope.';
          card.classList.remove('shake');
          void card.offsetWidth;
          card.classList.add('shake');
          input.select();
        }
      });
      cancel.addEventListener('click', () => finish(false));
      // Hidden skip: Ctrl+Shift+K (laptop) or 5 quick taps on the title (phone).
      const onKey = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.shiftKey && e.code === `Key${CONTENT.skip.key}`) {
          e.preventDefault();
          finish(true);
        } else if (e.code === 'Escape') {
          e.preventDefault();
          finish(false);
        }
      };
      window.addEventListener('keydown', onKey, true);
      let taps: number[] = [];
      h.addEventListener('pointerdown', () => {
        const now = performance.now();
        taps = taps.filter((t) => now - t < 1500);
        taps.push(now);
        if (taps.length >= 5) finish(true);
      });
    });
  }

  confirm(title: string, text: string, yes = 'Yes', no = 'Cancel'): Promise<boolean> {
    this.begin();
    return new Promise((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card');
      card.append(el('h2', '', title), el('p', '', text));
      const row = el('div', 'row');
      const n = el('button', 'btn secondary', no);
      const y = el('button', 'btn', yes);
      row.append(n, y);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const done = (v: boolean) => {
        unskip();
        back.remove();
        this.end();
        resolve(v);
      };
      const unskip = this.pushSkip(() => done(false));
      n.addEventListener('click', () => done(false));
      y.addEventListener('click', () => done(true));
    });
  }

  async menu(): Promise<void> {
    if (this.menuOpen) return;
    this.menuOpen = true;
    this.begin();
    const choice = await new Promise<'resume' | 'reset' | 'skip' | 'home' | 'rules'>((resolve) => {
      const back = el('div', 'modal-backdrop');
      const card = el('div', 'card');
      const heading = el('h2', '', 'Paused');
      card.appendChild(heading);
      const next = QuestManager.objective();
      if (next) {
        const obj = el('p');
        obj.innerHTML = '<b>Next:</b> ';
        obj.appendChild(document.createTextNode(next));
        card.appendChild(obj);
      }
      const clue = QuestManager.currentClue();
      if (clue) {
        const details = el('details', 'clue');
        details.appendChild(el('summary', '', 'Show the clue'));
        details.appendChild(el('div', 'riddle', clue));
        card.appendChild(details);
      }
      const controls = el('p');
      controls.style.fontSize = '15px';
      controls.style.opacity = '.75';
      controls.textContent = InputManager.touch
        ? 'Joystick to walk, E button to talk and use things.'
        : 'WASD or arrow keys to walk · E to talk and use things · Esc for this menu';
      card.appendChild(controls);
      const names: Record<string, string> = {
        'pogonip-star': '⭐ A star from Pogonip',
        'hiking-boots': '🥾 Hiking boots',
        'river-burger': '🍔 A river burger',
        'sick-day-tissues': '🤧 Sick-day tissues',
        'bear-technically': '🐻 One bear (technically)',
        'lightning-bolt': '⚡ Buster\'s lightning bolt',
        'creek-heart': '💛 The creek fence',
        'oregon-pin': '📍 A map full of Oregon pins',
        'summit-sticker': '🏔️ A sticker on the Bobotov Kuk summit box',
        'everglades-gator': '🐊 One whole alligator',
      };
      const inv = InventoryManager.list();
      if (inv.length) {
        const k = el('p');
        k.style.fontSize = '15px';
        k.innerHTML = '<b>Keepsakes:</b> ';
        k.appendChild(document.createTextNode(inv.map((i) => names[i] ?? i).join(' · ')));
        card.appendChild(k);
      }
      // Hidden override for when something goes wrong: tap "Paused" 5 times, or Ctrl+Shift+K.
      const stuck = el('div', 'row stuck-row hidden');
      const skipBtn = el('button', 'btn small', 'Skip ahead one step');
      const homeBtn = el('button', 'btn small secondary', 'Back to the yard');
      stuck.append(skipBtn, homeBtn);
      card.appendChild(stuck);
      const reveal = () => stuck.classList.remove('hidden');
      if (this.revealStuck) reveal();
      this.revealStuck = false;
      let taps: number[] = [];
      heading.addEventListener('pointerdown', () => {
        const now = performance.now();
        taps = taps.filter((t) => now - t < 1500);
        taps.push(now);
        if (taps.length >= 5) reveal();
      });
      const rulesRow = el('div', 'row');
      const rulesBtn = el('button', 'btn secondary small', 'How it works');
      rulesRow.appendChild(rulesBtn);
      card.appendChild(rulesRow);
      const row = el('div', 'row');
      const reset = el('button', 'btn secondary small', 'Restart game');
      const resume = el('button', 'btn', 'Resume');
      row.append(reset, resume);
      card.appendChild(row);
      back.appendChild(card);
      this.root.appendChild(back);
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Escape') done('resume');
        if (e.ctrlKey && e.shiftKey && e.code === `Key${CONTENT.skip.key}`) reveal();
      };
      const done = (v: 'resume' | 'reset' | 'skip' | 'home' | 'rules') => {
        window.removeEventListener('keydown', onKey);
        unskip();
        back.remove();
        resolve(v);
      };
      const unskip = this.pushSkip(() => done('resume'));
      setTimeout(() => window.addEventListener('keydown', onKey), 50);
      resume.addEventListener('click', () => done('resume'));
      reset.addEventListener('click', () => done('reset'));
      skipBtn.addEventListener('click', () => done('skip'));
      rulesBtn.addEventListener('click', () => done('rules'));
      homeBtn.addEventListener('click', () => done('home'));
    });
    this.end();
    this.menuOpen = false;
    if (choice === 'rules') {
      await this.dialogue(CONTENT.rules, 'How it works');
      return;
    }
    if (choice === 'skip') {
      setTimeout(() => this.onQaSkip?.(), 120);
      return;
    }
    if (choice === 'home') {
      setTimeout(() => this.onGoHome?.(), 120);
      return;
    }
    if (choice === 'reset') {
      const sure = await this.confirm('Restart?', 'This erases all progress and starts from the very beginning.', 'Restart', 'Keep playing');
      if (sure) this.onReset?.();
    }
  }

  /** Title screen. Resolves when the player presses start. */
  /** Data URLs of sprites to decorate the title screen (set by the boot scene). */
  titleSprites: string[] = [];

  title(hasProgress: boolean): Promise<void> {
    this.begin();
    return new Promise((resolve) => {
      const wrap = el('div', 'title');
      wrap.append(el('h1', '', CONTENT.title.heading), el('p', '', CONTENT.title.subtitle));
      if (this.titleSprites.length) {
        const row = el('div', 'title-dogs');
        this.titleSprites.forEach((src, i) => {
          const img = el('img');
          img.src = src;
          img.style.animationDelay = `${i * 0.15}s`;
          row.appendChild(img);
        });
        wrap.appendChild(row);
      }
      const b = el('button', 'btn', hasProgress ? CONTENT.title.continue : CONTENT.title.start);
      b.style.fontSize = '26px';
      b.style.padding = '10px 34px';
      b.style.marginTop = '10px';
      wrap.appendChild(b);
      this.root.appendChild(wrap);
      const go = () => {
        window.removeEventListener('keydown', onKey);
        unskip();
        wrap.remove();
        this.end();
        resolve();
      };
      const unskip = this.pushSkip(go);
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') go();
      };
      window.addEventListener('keydown', onKey);
      b.addEventListener('click', go);
    });
  }

  /** Speech / thought bubbles that the scene positions each frame. */
  bubble(key: string, text: string, kind: 'say' | 'thought' = 'say', ms = 3200): void {
    this.bubbles.get(key)?.el.remove();
    const b = el('div', 'bubble' + (kind === 'thought' ? ' thought' : ''), text);
    b.style.left = '-999px';
    this.root.appendChild(b);
    this.bubbles.set(key, { el: b, until: performance.now() + ms });
  }

  hasBubble(key: string): boolean {
    return this.bubbles.has(key);
  }

  placeBubble(key: string, x: number, y: number): void {
    const b = this.bubbles.get(key);
    if (!b) return;
    if (performance.now() > b.until) {
      b.el.remove();
      this.bubbles.delete(key);
      return;
    }
    b.el.style.left = `${x}px`;
    b.el.style.top = `${y}px`;
    b.el.style.visibility = this.isOpen() ? 'hidden' : 'visible';
  }

  clearBubbles(): void {
    this.bubbles.forEach((b) => b.el.remove());
    this.bubbles.clear();
  }
}

export const Overlay = new OverlayImpl();
