import { h } from './gedeeld.js';

/** Laat je de foto verschuiven en inzoomen binnen een rondje; geeft een JPEG van 320×320 terug. */
export async function snijBij(bestand) {
  const bitmap = await createImageBitmap(bestand, { imageOrientation: 'from-image' });
  const Z = 560;                                   // interne resolutie van het voorbeeld
  const basis = Math.max(Z / bitmap.width, Z / bitmap.height);
  let zoom = 1, x = 0, y = 0;
  const doek = h('canvas', { width: Z, height: Z, class: 'snij-doek' });
  const ctx = doek.getContext('2d');
  const teken = () => {
    const w = bitmap.width * basis * zoom, hh = bitmap.height * basis * zoom;
    const mx = (w - Z) / 2, my = (hh - Z) / 2;
    x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
    ctx.clearRect(0, 0, Z, Z);
    ctx.drawImage(bitmap, Z / 2 - w / 2 + x, Z / 2 - hh / 2 + y, w, hh);
  };
  teken();

  // Slepen met één vinger, knijpen met twee vingers.
  const vingers = new Map();
  let knijpStart = null;
  const schaal = () => Z / doek.getBoundingClientRect().width;
  doek.addEventListener('pointerdown', e => { doek.setPointerCapture(e.pointerId); vingers.set(e.pointerId, [e.clientX, e.clientY]); });
  doek.addEventListener('pointermove', e => {
    const vorig = vingers.get(e.pointerId);
    if (!vorig) return;
    vingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (vingers.size === 1) { x += (e.clientX - vorig[0]) * schaal(); y += (e.clientY - vorig[1]) * schaal(); }
    else if (vingers.size === 2) {
      const [a, b] = [...vingers.values()];
      const afstand = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (knijpStart) zoom = Math.max(1, Math.min(4, knijpStart.zoom * afstand / knijpStart.afstand));
      else knijpStart = { afstand, zoom };
      schuif.value = zoom;
    }
    teken();
  });
  const los = e => { vingers.delete(e.pointerId); if (vingers.size < 2) knijpStart = null; };
  doek.addEventListener('pointerup', los);
  doek.addEventListener('pointercancel', los);
  const schuif = h('input', { type: 'range', min: 1, max: 4, step: 0.01, value: 1, class: 'zoom-schuif' });
  schuif.addEventListener('input', () => { zoom = +schuif.value; teken(); });

  return new Promise(resolve => {
    const klaar = gebruik => {
      dlg.remove();
      if (!gebruik) return resolve(null);
      const uit = document.createElement('canvas');
      uit.width = uit.height = 320;
      uit.getContext('2d').drawImage(doek, 0, 0, Z, Z, 0, 0, 320, 320);
      resolve(uit.toDataURL('image/jpeg', 0.82));
    };
    const dlg = h('div', { class: 'dialoog snijden' },
      h('div', { class: 'kaart' },
        h('h2', {}, 'Zet je gezicht in het rondje'),
        h('div', { class: 'snij-kader' }, doek, h('div', { class: 'snij-masker' })),
        h('label', { class: 'zoom-rij' }, '🔍', schuif),
        h('p', { class: 'klein' }, 'Sleep om te verschuiven, knijp of schuif om in te zoomen.'),
        h('button', { class: 'knop groot', onclick: () => klaar(true) }, 'Gebruik deze foto'),
        h('button', { class: 'knop zacht', onclick: () => klaar(false) }, 'Annuleren')));
    document.body.append(dlg);
  });
}

