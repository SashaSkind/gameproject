import QRCode from 'qrcode';
import { CONTENT } from './config/content';

/** One card per real envelope: every hunt step with a code, then the one halfway down the steps. */
const ENVELOPES: Array<{ title: string; where: string; code: string; opens: string }> = [
  ...CONTENT.hunt
    .filter((s) => s.code)
    .map((s, i) => ({
      title: `Envelope ${i + 1}`,
      where: i === 0 ? "On Marchello's collar" : 'Hidden in the yard (hint shows after the previous chapter)',
      code: s.code,
      opens: s.id === 'gate' ? 'opens the gate down to the creek' : `opens ${CONTENT.chapters.find((c) => c.id === s.id)?.title ?? s.id}`,
    })),
  { title: 'Last envelope', where: 'Hidden in the yard (halfway down the steps)', code: CONTENT.codes.code3, opens: 'lets her finish the walk to the fence' },
];

const root = document.getElementById('cards')!;
const qrToggle = document.getElementById('qr') as HTMLInputElement;

function render(): void {
  root.innerHTML = '';
  const base = `${location.origin}${location.pathname.replace(/print-envelopes\.html$/, '')}`;
  for (const e of ENVELOPES) {
    const code = e.code;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<h2>${e.title}</h2><div class="where">${e.where}</div><div class="small">Type this code in the game:</div><div class="code"></div><div class="small opens"></div>`;
    card.querySelector('.opens')!.textContent = `(${e.opens})`;
    card.querySelector('.code')!.textContent = code;
    if (qrToggle.checked) {
      const canvas = document.createElement('canvas');
      void QRCode.toCanvas(canvas, `${base}?code=${encodeURIComponent(code)}`, { margin: 1, scale: 5 });
      card.appendChild(canvas);
      const s = document.createElement('div');
      s.className = 'small';
      s.textContent = 'or scan to open the game';
      card.appendChild(s);
    }
    root.appendChild(card);
  }
}

qrToggle.addEventListener('change', render);
render();
