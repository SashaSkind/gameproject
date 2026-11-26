import QRCode from 'qrcode';
import { CONTENT } from './config/content';

const ENVELOPES: Array<{ id: keyof typeof CONTENT.codes; title: string; where: string }> = [
  { id: 'code1', title: 'Envelope 1', where: "On Marchello's collar" },
  { id: 'code2', title: 'Envelope 2', where: 'Hidden in the yard (riddle after Pogonip)' },
  { id: 'code3', title: 'Envelope 3', where: 'Hidden in the yard (halfway down the steps)' },
];

const root = document.getElementById('cards')!;
const qrToggle = document.getElementById('qr') as HTMLInputElement;

function render(): void {
  root.innerHTML = '';
  const base = `${location.origin}${location.pathname.replace(/print-envelopes\.html$/, '')}`;
  for (const e of ENVELOPES) {
    const code = CONTENT.codes[e.id];
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<h2>${e.title}</h2><div class="where">${e.where}</div><div class="small">Type this code in the game:</div><div class="code"></div>`;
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
