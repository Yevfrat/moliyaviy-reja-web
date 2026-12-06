// ui.js - ikonkalar, oynalar (sheet), xabarlar (toast), forma maydonlari va maslahat qutisi
import { esc, inputVal, pctInput } from './format.js';

// ------------------------------------------------------------------ ikonkalar (24x24, chiziqli)
const P = {
  home: '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.5 9.8V19a1 1 0 0 0 1 1H10v-5.5h4V20h3.5a1 1 0 0 0 1-1V9.8"/>',
  month: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  plan: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.2V3h6v1.2M9 11h6M9 15h4"/>',
  goals: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  debts: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18M7 15.5h4"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.2A8.3 8.3 0 1 1 9.8 4a6.8 6.8 0 0 0 10.2 10.2Z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  check: '<path d="m5 12.8 4.4 4.4L19 7.6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 3.6 21.4 20H2.6L12 3.6Z"/><path d="M12 10v4.4M12 17.4v.2"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2M12 7.9v.2"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.2a1.4 1.4 0 0 0 1.4 1.3h6.4a1.4 1.4 0 0 0 1.4-1.3L17.5 7M10 11v5.5M14 11v5.5"/>',
  edit: '<path d="M4 20h4.2L19.4 8.8a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8V20Z"/><path d="m13.6 6.6 3.8 3.8"/>',
  download: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>',
  upload: '<path d="M12 16V5M7.5 9 12 4.5 16.5 9M5 20h14"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.6"/><path d="M8 11V8.2a4 4 0 0 1 8 0V11"/>',
  unlock: '<rect x="5" y="11" width="14" height="9.5" rx="2.6"/><path d="M8 11V8.2a4 4 0 0 1 7.6-1.7"/>',
  up: '<path d="m4 15 5.5-5.5 4 4L20 7"/><path d="M15 7h5v5"/>',
  down2: '<path d="m4 9 5.5 5.5 4-4L20 17"/><path d="M15 17h5v-5"/>',
  piggy: '<path d="M5 12.5a7 6 0 0 1 12-4.2c1.4.2 2.6 1 3 2.2v2.6l-2 .4-1 2.3h-2.6l-.5-1.3H9.8l-.5 1.3H6.7l-.8-2.7A5 5 0 0 1 5 12.5Z"/><path d="M15.4 11h.01"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5h12a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5Z"/><path d="M15.5 13.5h.01"/>',
  flag: '<path d="M5.5 21V4M5.5 5h11l-2 3.7 2 3.7h-11"/>',
  shield: '<path d="M12 3.2 19 6v5.4c0 4.4-2.9 8-7 9.4-4.1-1.4-7-5-7-9.4V6l7-2.8Z"/><path d="m9 12 2.2 2.2L15.4 10"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>',
  sparkle: '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 10.9 10.1 9 12 3.5Z"/>',
  file: '<path d="M7 3.5h6.5L18 8v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5A1.5 1.5 0 0 1 7.5 3.5"/><path d="M13.5 3.5V8H18M9 13h6M9 16.5h4"/>',
  sheet: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h2.5"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
};

export function icon(name, cls = '') {
  return '<svg class="ic ' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
}

// ------------------------------------------------------------------ forma maydonlari
const attr = (a) => (a ? ' ' + a : '');

/** <option> lar; uchinchi element (guruh) bir xil bo'lgan ketma-ket variantlar <optgroup> ichiga olinadi. */
export function optionsHTML(options, value) {
  let html = '';
  let open = '';
  options.forEach(([v, t, g]) => {
    const grp = g || '';
    if (grp !== open) {
      if (open) html += '</optgroup>';
      if (grp) html += '<optgroup label="' + esc(grp) + '">';
      open = grp;
    }
    html += '<option value="' + esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + esc(t) + '</option>';
  });
  if (open) html += '</optgroup>';
  return html;
}

export const fld = {
  text(name, label, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<input id="f-' + name + '" name="' + name + '" type="text" value="' + esc(value) + '" autocomplete="off" maxlength="' + (o.max || 40) + '"'
      + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.list ? ' list="' + o.list + '"' : '') + attr(o.attrs) + '>'
      + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '</div>';
  },
  /** Yozayotganda taklif qilinadigan qiymatlar ro'yxati (matn maydonining list="id" bilan bog'lanadi). */
  datalist(id, values) {
    return '<datalist id="' + id + '">' + values.map((v) => '<option value="' + esc(v) + '"></option>').join('') + '</datalist>';
  },
  /** Sana ("2026-12-06") va soat ("14:32") maydonlari: brauzerning o'z tanlagichi chiqadi. */
  date(name, label, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<input id="f-' + name + '" name="' + name + '" type="date" value="' + esc(value) + '"' + attr(o.attrs) + '></div>';
  },
  time(name, label, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<input id="f-' + name + '" name="' + name + '" type="time" value="' + esc(value) + '"' + attr(o.attrs) + '></div>';
  },
  /** Pul/son maydoni (o'nlik kasr bilan), unit - o'ng tomondagi birlik. */
  money(name, label, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<div class="inp"><input id="f-' + name + '" class="js-money" name="' + name + '" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="'
      + esc(o.raw ? value : inputVal(value)) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + attr(o.attrs) + '>'
      + (o.unit ? '<span class="u">' + esc(o.unit) + '</span>' : '') + '</div>'
      + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '</div>';
  },
  pct(name, label, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<div class="inp"><input id="f-' + name + '" name="' + name + '" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="'
      + esc(pctInput(value)) + '"' + attr(o.attrs) + '><span class="u">%</span></div>'
      + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '</div>';
  },
  /** options: [qiymat, matn] yoki [qiymat, matn, guruh]; ketma-ket kelgan bir xil guruhlar <optgroup> ichiga joylanadi. */
  select(name, label, options, value, o = {}) {
    return '<div class="field"><label for="f-' + name + '">' + esc(label) + '</label>'
      + '<div class="sel"><select id="f-' + name + '" name="' + name + '"' + attr(o.attrs) + '>' + optionsHTML(options, value)
      + '</select></div>' + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '</div>';
  },
  /** Radio tugmalar (segment ko'rinishida). */
  seg(name, options, value, label) {
    return '<div class="field">' + (label ? '<span class="lbl">' + esc(label) + '</span>' : '')
      + '<div class="seg seg-wide" role="radiogroup"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>'
      + options.map(([v, t]) => '<label><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (String(v) === String(value) ? ' checked' : '') + '><span>' + esc(t) + '</span></label>').join('')
      + '</div></div>';
  },
};

/** Forma ichidagi pul maydonini o'qiydi (bo'sh bo'lsa null). */
export function formVal(fd, name) {
  const v = fd.get(name);
  return v == null ? '' : String(v).trim();
}

// ------------------------------------------------------------------ oyna (sheet)
let dlg = null;
let cur = null;

export function initSheet() {
  dlg = document.getElementById('sheet');
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-sheet-close]')) {
      closeSheet();
      return;
    }
    const d = e.target.closest('[data-sheet-danger]');
    if (d && cur && cur.danger) {
      const fn = cur.danger.onClick;
      closeSheet();
      fn();
    }
    const x = e.target.closest('[data-sheet-act]');
    if (x && cur && cur.onAct) cur.onAct(x.dataset.sheetAct, x, api);
  });
  dlg.addEventListener('change', (e) => {
    if (cur && cur.onChange) cur.onChange(e, api);
  });
  dlg.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!cur || !cur.onSubmit) {
      closeSheet();
      return;
    }
    const form = dlg.querySelector('form');
    clearErrors();
    const res = cur.onSubmit(new FormData(form), api);
    if (res !== false) closeSheet();
  });
  dlg.addEventListener('close', () => {
    if (dlg.open) return; // bir oyna yopilib, darrov yangisi ochilgan bo'lsa (close hodisasi kechikib keladi), yangisiga tegmaymiz
    const c = cur;
    cur = null;
    dlg.innerHTML = '';
    if (c && c.onClose) c.onClose();
  });
}

function clearErrors() {
  dlg.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  const er = dlg.querySelector('.form-err');
  if (er) er.hidden = true;
}

export const api = {
  error(msg, name) {
    const er = dlg.querySelector('.form-err');
    if (er) {
      er.textContent = msg;
      er.hidden = false;
    }
    const el = name ? dlg.querySelector('[name="' + name + '"]') : null;
    if (el) {
      el.setAttribute('aria-invalid', 'true');
      el.focus();
    }
    return false;
  },
  close: () => closeSheet(),
  root: () => dlg,
};

/** o: {title, body, submit, cancel, danger:{label,onClick}, onSubmit(fd, api), focus, onAct, onClose, plain} */
export function openSheet(o) {
  if (!dlg) initSheet();
  if (dlg.open) dlg.close();
  cur = o;
  const foot = o.plain ? ''
    : '<footer class="sheet-foot">'
      + (o.danger ? '<button type="button" class="btn ghost-danger" data-sheet-danger>' + icon('trash') + '<span>' + esc(o.danger.label) + '</span></button>' : '')
      + '<span class="sp"></span>'
      + '<button type="button" class="btn ghost" data-sheet-close>' + esc(o.cancel || 'Bekor qilish') + '</button>'
      + (o.onSubmit ? '<button type="submit" class="btn primary">' + esc(o.submit || 'Saqlash') + '</button>' : '')
      + '</footer>';
  dlg.innerHTML = '<form class="sheet-form" novalidate>'
    + '<div class="sheet-grab" aria-hidden="true"></div>'
    + '<header class="sheet-head"><h2>' + esc(o.title) + '</h2>'
    + '<button type="button" class="icon-btn" data-sheet-close aria-label="Yopish">' + icon('close') + '</button></header>'
    + '<div class="sheet-body">' + o.body + '<p class="form-err" role="alert" hidden></p></div>' + foot + '</form>';
  dlg.showModal();
  const f = o.focus ? dlg.querySelector(o.focus) : null;
  if (f) {
    f.focus();
    if (f.select && f.value) f.select();
  }
  return dlg;
}

export function closeSheet() {
  if (dlg && dlg.open) dlg.close();
}

export function isSheetOpen() {
  return !!(dlg && dlg.open);
}

/** Tasdiqlash oynasi. */
export function confirmSheet({ title, text, ok = 'Ha', danger = false, onOk }) {
  openSheet({
    title,
    body: '<p class="confirm-text">' + esc(text) + '</p>',
    submit: ok,
    onSubmit() {
      onOk();
    },
  });
  if (danger) dlg.querySelector('.btn.primary').classList.add('danger');
}

// ------------------------------------------------------------------ xabarlar
export function toast(msg, o = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + (o.kind || '');
  el.setAttribute('role', 'status');
  el.innerHTML = '<span>' + esc(msg) + '</span>' + (o.action ? '<button type="button" class="toast-btn">' + esc(o.action.label) + '</button>' : '');
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  requestAnimationFrame(() => el.classList.add('in'));
  let t = 0;
  const close = () => {
    clearTimeout(t);
    el.classList.remove('in');
    setTimeout(() => el.remove(), 260);
  };
  t = setTimeout(close, o.ms || (o.action ? 7000 : 2800));
  if (o.action) {
    el.querySelector('button').addEventListener('click', () => {
      close();
      o.action.fn();
    });
  }
}

// ------------------------------------------------------------------ diagramma maslahat qutisi
export function initTips() {
  const tip = document.getElementById('tip');
  let hideT = 0;
  function show(target, x, y) {
    const t = target.getAttribute('data-tip');
    if (!t) return;
    tip.innerHTML = t.split('|').map((l, i) => (i === 0 ? '<b>' + esc(l) + '</b>' : '<span>' + esc(l) + '</span>')).join('');
    tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let px = Math.min(x + 14, window.innerWidth - r.width - 8);
    px = Math.max(8, px);
    let py = y - r.height - 14;
    if (py < 8) py = y + 18;
    tip.style.transform = 'translate(' + Math.round(px) + 'px,' + Math.round(py) + 'px)';
  }
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) show(t, e.clientX, e.clientY);
    else tip.hidden = true;
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t) {
      show(t, e.clientX, e.clientY);
      clearTimeout(hideT);
      hideT = setTimeout(() => { tip.hidden = true; }, 3000);
    } else {
      tip.hidden = true;
    }
  });
  window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
}
