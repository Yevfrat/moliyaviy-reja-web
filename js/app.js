// app.js - ilovaning "qobig'i": yo'naltirish (hash), yuqori panel, oy/valyuta tanlash, mavzu, hodisalar
import * as store from './store.js';
import { compute } from './calc.js';
import { blankState } from './defaults.js';
import { sampleState } from './sample-data.js';
import * as charts from './charts.js';
import { icon, initSheet, initTips, openSheet, closeSheet, isSheetOpen, toast } from './ui.js';
import { esc, MONTHS, parseNum, inputVal } from './format.js';
import * as home from './views/home.js';
import * as month from './views/month.js';
import * as ledger from './views/ledger.js';
import * as plan from './views/plan.js';
import * as goals from './views/goals.js';
import * as debts from './views/debts.js';
import * as settings from './views/settings.js';
import * as native from './native.js';
import { withLedger } from './ledger.js';

const VIEW = { home, month, ledger, plan, goals, debts, settings };
const ROUTES = { '': 'home', '/': 'home', '/oy': 'month', '/varaq': 'ledger', '/reja': 'plan', '/maqsad': 'goals', '/qarz': 'debts', '/sozlama': 'settings' };
const HASH = { home: '#/', month: '#/oy', ledger: '#/varaq', plan: '#/reja', goals: '#/maqsad', debts: '#/qarz', settings: '#/sozlama' };
const TITLES = { home: 'Bosh sahifa', month: 'Oy', ledger: "Xarajat varag'i", plan: 'Reja', goals: 'Maqsadlar', debts: 'Qarzlar', settings: 'Sozlamalar' };
const NAV = [['home', 'Bosh sahifa', 'home', 'Bosh'], ['month', 'Oy', 'month', 'Oy'], ['ledger', "Xarajat varag'i", 'sheet', 'Varaq'], ['plan', 'Reja', 'plan', 'Reja'], ['goals', 'Maqsadlar', 'goals', 'Maqsad'], ['debts', 'Qarzlar', 'debts', 'Qarz']];
const WITH_MONTH = ['home', 'month', 'goals', 'debts'];
const WITH_CUR = ['home', 'month', 'ledger', 'plan', 'goals', 'debts'];

const LOGO = '<span class="logo" aria-hidden="true"><svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 21.5 12.5 15l4.5 4.5L25.5 10"/><path d="M20 10h5.5v5.5"/></svg></span>';

const $ = (s) => document.querySelector(s);
let last = { view: null, month: null };
const darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

// ------------------------------------------------------------------ mavzu
function effectiveTheme(S) {
  if (S.ui.theme === 'light' || S.ui.theme === 'dark') return S.ui.theme;
  return darkMq && darkMq.matches ? 'dark' : 'light';
}

function applyTheme(S) {
  document.documentElement.dataset.theme = S.ui.theme;
  const dark = effectiveTheme(S) === 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0b1220' : '#f3f5f9');
  native.syncBars(dark, S.ui.theme); // Android ilovasida: holat paneli rangi
}

// ------------------------------------------------------------------ qobiq (yuqori panel, boshqaruv, menyu)
function navHTML(S, kind) {
  return NAV.map(([v, label, ic, short]) => '<a class="nav-i' + (S.ui.view === v ? ' on' : '') + '" href="' + HASH[v] + '"' + (S.ui.view === v ? ' aria-current="page"' : '') + '>'
    + '<span class="nav-ic">' + icon(ic) + '</span><span class="nav-t">' + esc(kind === 'tabs' ? short : label) + '</span></a>').join('');
}

function renderChrome(S, R) {
  const v = S.ui.view;
  const dark = effectiveTheme(S) === 'dark';
  $('#top').innerHTML = '<div class="top-in"><a class="brand-m" href="#/" aria-label="Bosh sahifa">' + LOGO + '</a><h1 class="page-t">' + esc(TITLES[v]) + '</h1><span class="grow"></span>'
    + '<span class="chip year">' + S.year + '</span>'
    + '<button type="button" class="icon-btn" data-act="theme-toggle" aria-label="' + (dark ? 'Yorug\' rejim' : 'Qorong\'i rejim') + '">' + icon(dark ? 'sun' : 'moon') + '</button>'
    + '<a class="icon-btn' + (v === 'settings' ? ' on' : '') + '" href="#/sozlama" aria-label="Sozlamalar">' + icon('settings') + '</a></div>';

  const showM = WITH_MONTH.includes(v);
  const showC = WITH_CUR.includes(v);
  const ctl = $('#ctl');
  ctl.hidden = !(showM || showC);
  const m0 = S.ui.month;
  const closed = m0 < S.closedThrough;
  ctl.innerHTML = (showM || showC) ? '<div class="ctl-in">'
    + (showM ? '<div class="stepper"><button type="button" class="icon-btn sm" data-act="month-prev" aria-label="Oldingi oy"' + (m0 === 0 ? ' disabled' : '') + '>' + icon('left') + '</button>'
      + '<button type="button" class="step-label" data-act="month-pick" aria-haspopup="dialog" aria-label="Oyni tanlash"><b>' + esc(MONTHS[m0]) + '</b><span class="y">' + S.year + '</span>'
      + '<span class="dotk ' + (closed ? 'closed' : 'fc') + '" title="' + (closed ? 'Yopilgan oy' : 'Prognoz') + '"></span>' + icon('down', 'dn') + '</button>'
      + '<button type="button" class="icon-btn sm" data-act="month-next" aria-label="Keyingi oy"' + (m0 === 11 ? ' disabled' : '') + '>' + icon('right') + '</button></div>' : '<span></span>')
    + (showC ? '<div class="seg" role="group" aria-label="Valyuta"><button type="button" data-act="cur" data-v="UZS" aria-pressed="' + (S.ui.cur === 'UZS') + '">so\'m</button>'
      + '<button type="button" data-act="cur" data-v="USD" aria-pressed="' + (S.ui.cur === 'USD') + '">$</button></div>' : '') + '</div>' : '';

  $('#tabs').innerHTML = navHTML(S, 'tabs');
  $('#side-nav').innerHTML = navHTML(S, 'side');
  $('#side-foot').innerHTML = (S.sample ? '<span class="chip warn">Namuna ma\'lumotlar</span>' : '')
    + '<a class="nav-i small' + (v === 'settings' ? ' on' : '') + '" href="#/sozlama"><span class="nav-ic">' + icon('settings') + '</span><span class="nav-t">Sozlamalar</span></a>';
  document.title = TITLES[v] + ' · Moliyaviy reja';
}

function renderMain(S, R, fresh) {
  const main = $('#main');
  const y = window.scrollY;
  charts.reset();
  main.classList.toggle('anim', fresh);
  main.dataset.view = S.ui.view;
  main.innerHTML = VIEW[S.ui.view].render(R, S);
  charts.flush(main, fresh);
  if (!fresh) window.scrollTo(0, y);
}

function renderAll() {
  const S = store.get();
  const R = compute(withLedger(S)); // varaqdagi yozuvlar toifalarning haqiqiy summasiga qo'shilgan holat
  applyTheme(S);
  const fresh = last.view !== S.ui.view || last.month !== S.ui.month;
  renderChrome(S, R);
  renderMain(S, R, fresh);
  last = { view: S.ui.view, month: S.ui.month };
}

// ------------------------------------------------------------------ yo'naltirish
function route() {
  const key = location.hash.replace(/^#/, '');
  const v = ROUTES[key] || 'home';
  const S = store.get();
  if (S.ui.view !== v) store.mutate((st) => { st.ui.view = v; }, { silent: true });
  last.view = null;
  renderAll();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------------ umumiy amallar
function openMonthPicker() {
  const S = store.get();
  const grid = MONTHS.map((n, j) => '<button type="button" class="mcell' + (j === S.ui.month ? ' on' : '') + '" data-act="month-set" data-m="' + j + '"><b>' + n + '</b><span>'
    + (j < S.closedThrough ? icon('lock') + 'yopilgan' : 'prognoz') + '</span></button>').join('');
  openSheet({ title: S.year + '-yil: oyni tanlang', body: '<div class="mgrid">' + grid + '</div>', plain: true });
}

const appActions = {
  'month-prev'() { store.mutate((S) => { S.ui.month = Math.max(0, S.ui.month - 1); }); },
  'month-next'() { store.mutate((S) => { S.ui.month = Math.min(11, S.ui.month + 1); }); },
  'month-pick'() { openMonthPicker(); },
  'month-set'(el) {
    closeSheet();
    store.mutate((S) => { S.ui.month = +el.dataset.m; });
  },
  cur(el) { store.mutate((S) => { S.ui.cur = el.dataset.v === 'USD' ? 'USD' : 'UZS'; }); },
  'theme-toggle'() {
    store.mutate((S) => { S.ui.theme = effectiveTheme(S) === 'dark' ? 'light' : 'dark'; });
  },
};

const ACTIONS = Object.assign({}, appActions, home.actions, month.actions, ledger.actions, plan.actions, goals.actions, debts.actions, settings.actions);

function showOnboarding() {
  openSheet({
    title: 'Xush kelibsiz!',
    plain: true,
    body: '<p class="sheet-note">Moliyaviy reja: oilaviy byudjetingiz, jamg\'armangiz, maqsad va qarzlaringiz bir joyda. Ma\'lumotlar faqat shu qurilmada saqlanadi.</p>'
      + '<div class="choice">'
      + '<button type="button" class="choice-btn" data-sheet-act="sample">' + icon('sparkle') + '<span><b>Namuna bilan ko\'rish</b><small>Tayyor misol: daromad, xarajat, qarz va maqsadlar</small></span></button>'
      + '<button type="button" class="choice-btn" data-sheet-act="blank">' + icon('edit') + '<span><b>Bo\'sh boshlash</b><small>O\'z ma\'lumotlaringizni kiritasiz</small></span></button></div>',
    onAct(a) {
      closeSheet();
      if (a === 'sample') {
        store.replace(sampleState());
        location.hash = '#/';
        toast("Namuna ma'lumotlar yuklandi", { kind: 'ok' });
      } else {
        store.replace(blankState());
        location.hash = '#/reja';
        toast("Daromad va xarajat rejasini kiriting", { kind: 'ok' });
      }
    },
  });
}

// ------------------------------------------------------------------ boshlash
function boot() {
  const loaded = store.load();
  let first = false;
  if (loaded.state) store.init(loaded.state);
  else {
    store.init(blankState());
    first = true;
  }
  initSheet();
  initTips();
  // Android ilovasi (WebView) bilan aloqa; oddiy brauzerda hech narsa qilmaydi
  native.init({
    onBack() {
      if (isSheetOpen()) { closeSheet(); return true; }
      if (store.get().ui.view !== 'home') { location.hash = '#/'; return true; }
      return false;
    },
    onFlush() { if (store.get()) store.save(); },
    onSaved(status, name) {
      if (status === 'ok') toast('Saqlandi: ' + name, { kind: 'ok' });
      else if (status === 'error') toast("Faylni saqlab bo'lmadi", { kind: 'warn' });
    },
  });
  store.subscribe(renderAll);

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = ACTIONS[el.dataset.act];
    if (fn) fn(el, e);
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('js-money') && t.select) setTimeout(() => t.select(), 0);
  });
  document.addEventListener('focusout', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('js-money') && !t.dataset.path) {
      const v = parseNum(t.value);
      if (v != null) t.value = inputVal(v);
    }
  });
  document.addEventListener('change', (e) => {
    // data-change="amal": tanlash maydoni o'zgarganda amal chaqiriladi (masalan, varaq filtri)
    const hook = e.target.closest && e.target.closest('[data-change]');
    if (hook) {
      const fn = ACTIONS[hook.dataset.change];
      if (fn) fn(hook, e);
      return;
    }
    const el = e.target.closest && e.target.closest('[data-path]');
    if (!el) return;
    if (settings.applyField(el)) {
      const S = store.get();
      applyTheme(S);
      renderChrome(S, compute(withLedger(S)));
    }
  });
  $('#import-file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) settings.handleImportFile(f);
  });
  window.addEventListener('hashchange', route);
  if (darkMq && darkMq.addEventListener) darkMq.addEventListener('change', () => { if (store.get().ui.theme === 'auto') renderAll(); });

  // diagramma kengligini ekran o'zgarganda yangilash
  if (window.ResizeObserver) {
    let w = 0;
    let t = 0;
    new ResizeObserver((en) => {
      const nw = Math.round(en[0].contentRect.width);
      if (nw === w) return;
      w = nw;
      clearTimeout(t);
      t = setTimeout(() => charts.flush($('#main'), false), 120);
    }).observe($('#main'));
  }

  route();
  if (store.isMemoryOnly()) toast('Brauzer saqlashga ruxsat bermayapti: ma\'lumotlar sahifa yopilganda yo\'qoladi', { kind: 'warn', ms: 6000 });
  if (loaded.broken) toast("Saqlangan ma'lumotni o'qib bo'lmadi. Bo'sh shablon ochildi.", { kind: 'warn', ms: 6000 });
  if (first) setTimeout(showOnboarding, 250);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !native.isNative) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

boot();
