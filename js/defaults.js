// defaults.js - bo'sh holat, ID yaratish va tashqaridan kelgan ma'lumotni tekshirish (normalize)
import { toISO, parseTs } from './format.js';

export const VIEWS = ['home', 'month', 'ledger', 'plan', 'goals', 'debts', 'settings'];
export const STORAGE_KEY = 'moliyaviy-reja:v1';

// Xarajat varag'i: status va xarajat turi qiymatlari (o'zbekcha nomlari js/ledger.js da)
export const LEDGER_STATUS = ['useful', 'useless'];
export const LEDGER_KIND = ['daily', 'sudden'];
export const LEDGER_MAX = 10000;

// Yillar: ochiq (faol) yilning ma'lumoti holatning o'zida turadi (S.income, S.expense, S.loans ...), boshqa yillarniki
// S.years['2026'] ichida. YEAR_KEYS - yilga xos maydonlar; qolganlari (kurs, chegaralar, senariylar, maqsadlar, varaq,
// ko'rinish) hamma yil uchun umumiy. Yilni almashtirish ikki yilning maydonlarini o'rin almashtiradi (js/years.js).
export const YEAR_KEYS = ['income', 'expense', 'savingsStart', 'closedThrough', 'debtAct', 'savAct', 'loans'];
export const YEAR_MIN = 2000;
export const YEAR_MAX = 2100;
export const MAX_YEARS = 40;

// Ro'yxat uzunligi chegaralari: normalize shundan ortig'ini qirqadi, shuning uchun ekranlar ham shuni tekshiradi.
export const LIMITS = { income: 80, expense: 200, loans: 20, goals: 30 };

/** Bir oylik toifa: faqat bitta oyga (item.month, 0-11) tegishli daromad yoki xarajat. Oddiy toifalarda month yo'q. */
export const isOneOff = (it) => !!it && typeof it.month === 'number';

let idCounter = 0;
export function uid(prefix = 'n') {
  idCounter += 1;
  return prefix + Date.now().toString(36) + idCounter.toString(36) + Math.random().toString(36).slice(2, 5);
}

export const DEFAULT_INCOME = [
  ["Maosh (oila boshlig'i)", 'UZS'],
  ["Maosh (turmush o'rtog'i)", 'UZS'],
  ['Frilans daromadi', 'USD'],
  ['Mukofot va bonus', 'UZS'],
  ['Boshqa daromad', 'UZS'],
];

/** Komunal guruhi: bitta katalog ichida alohida to'lovlar. */
export const KOMUNAL = 'Komunal';
export const KOMUNAL_ITEMS = ['Suv', 'Gaz', 'Svet (elektr)', 'Ahlat', "Qo'riqchi"];

/** [nom, guruh]: guruh bo'sh bo'lsa, toifa yakka turadi. */
export const DEFAULT_EXPENSE = [
  ['Uy-joy (ijara)', ''],
  ...KOMUNAL_ITEMS.map((n) => [n, KOMUNAL]),
  ['Oziq-ovqat', ''], ['Transport', ''], ['Aloqa, internet', ''], ["Ta'lim, kurslar", ''],
  ["Sog'liq", ''], ['Kiyim-kechak', ''], ['Dam olish', ''], ["Sovg'a, marosim", ''], ['Xayriya', ''], ['Boshqa xarajat', ''],
];

export const DEFAULT_SCENARIOS = [
  { name: 'Asosiy', si: 0, se: 0 },
  { name: 'Yaxshi holat', si: 0.1, se: -0.05 },
  { name: 'Yomon holat', si: -0.15, se: 0.1 },
  { name: "O'zim belgilayman", si: 0.05, se: 0 },
];

const zeros = () => new Array(12).fill(0);
const nulls = () => new Array(12).fill(null);

/** Bo'sh shablon. Noyabr-dekabrda keyingi yil rejalashtiriladi. */
export function blankState(now = new Date()) {
  const cy = now.getFullYear();
  const year = now.getMonth() >= 10 ? cy + 1 : cy;
  const month = year === cy ? now.getMonth() : 0;
  return {
    v: 1,
    sample: false,
    year,
    rate: 12084.47,
    rateDate: '2026-12-05',
    thr: { sav: 0.2, over: 0.05, debt: 0.35 },
    reserveMonths: 6,
    deposit: 0.15,
    savingsStart: 0,
    closedThrough: 0,
    scenarios: DEFAULT_SCENARIOS.map((s) => ({ ...s })),
    income: DEFAULT_INCOME.map(([name, cur], i) => ({ id: 'd' + (i + 1), name, cur, plan: zeros(), act: nulls() })),
    expense: DEFAULT_EXPENSE.map(([name, group], i) => Object.assign({ id: 'x' + (i + 1), name }, group ? { group } : {}, { cur: 'UZS', plan: zeros(), act: nulls() })),
    debtAct: nulls(),
    savAct: nulls(),
    loans: [],
    goals: [
      { id: 'g1', name: "Zaxira jamg'armasi", cur: 'UZS', target: null, deadline: toISO(year + 4, 12), current: 0, hissa: 0, reserve: true },
    ],
    ledger: [],
    years: {},
    ui: { month, view: 'home', cur: 'UZS', scn: 0, theme: 'auto' },
  };
}

// ---------------------------------------------------------------- tekshirish
const fin = (v) => typeof v === 'number' && isFinite(v);

function numIn(v, min, max, dflt) {
  if (typeof v === 'string') v = parseFloat(v.replace(',', '.'));
  if (!fin(v)) return dflt;
  return Math.min(max, Math.max(min, v));
}

function intIn(v, min, max, dflt) {
  return Math.round(numIn(v, min, max, dflt));
}

function strIn(v, max, dflt = '') {
  if (typeof v !== 'string') return dflt;
  return v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function arr12(a, nullable) {
  const out = [];
  for (let j = 0; j < 12; j++) {
    const v = Array.isArray(a) ? a[j] : null;
    if (v == null || v === '') out.push(nullable ? null : 0);
    else out.push(numIn(v, 0, 1e13, nullable ? null : 0));
  }
  return out;
}

/** Bir oylik toifaning oyi (0-11) yoki null: oddiy toifada bu maydon yo'q. */
const monthOf = (v) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 11 ? v : null);

/**
 * Eski "Kommunal to'lov" (bitta toifa) o'rniga Komunal guruhini qo'yadi: Suv, Gaz, Svet, Ahlat, Qo'riqchi.
 * Eski toifada summa bo'lsa, u o'chmaydi: "Boshqa kommunal" nomi bilan shu guruhda qoladi
 * (foydalanuvchi summani yangi qatorlarga o'zi taqsimlaydi). Guruh allaqachon bor bo'lsa, hech narsa o'zgarmaydi.
 */
function upgradeKomunal(list, takeId) {
  if (list.some((x) => x.group === KOMUNAL)) return list;
  const i = list.findIndex((x) => !x.group && /^kom{1,2}unal( to'lov)?$/i.test(x.name.replace(/[‘’ʻʼ`]/g, "'")));
  if (i < 0) return list;
  const old = list[i];
  const empty = old.plan.every((v) => !v) && old.act.every((v) => !v);
  const kids = KOMUNAL_ITEMS.map((name) => ({ id: takeId('', 'x'), name, group: KOMUNAL, cur: old.cur, plan: zeros(), act: nulls() }));
  const out = list.slice();
  if (empty) {
    out.splice(i, 1, ...kids);
  } else {
    old.name = 'Boshqa kommunal';
    old.group = KOMUNAL;
    out.splice(i, 1, ...kids, old);
  }
  return out;
}

/** id berish daftari: bir ro'yxat ichida id lar takrorlanmasin (takrorlansa, yangisi beriladi). */
function idBook() {
  const used = new Set();
  return (id, p) => {
    id = strIn(id, 40);
    if (!id || used.has(id)) id = uid(p);
    used.add(id);
    return id;
  };
}

const cur = (c) => (c === 'USD' ? 'USD' : 'UZS');

/** Bitta yilning ma'lumoti (YEAR_KEYS): r - xom ma'lumot, take - shu yil uchun id daftari. */
function yearData(r, take) {
  const item = (p) => (it) => {
    const o = {
      id: take(it && it.id, p),
      name: strIn(it && it.name, 40, 'Nomsiz'),
      cur: cur(it && it.cur),
      plan: arr12(it && it.plan, false),
      act: arr12(it && it.act, true),
    };
    const mo = monthOf(it && it.month);
    if (mo != null) {
      // bir oylik toifa: faqat shu oyning summasi saqlanadi, boshqa oylar bo'sh
      o.plan = o.plan.map((v, j) => (j === mo ? v : 0));
      o.act = o.act.map((v, j) => (j === mo ? v : null));
      o.month = mo;
    }
    return o;
  };
  const mkInc = item('d');
  const mkExp = item('x');
  const expItem = (it) => {
    const o = mkExp(it);
    const g = strIn(it && it.group, 30);
    if (g && o.month == null) o.group = g; // bir oylik toifa guruhga kirmaydi
    return o;
  };
  return {
    savingsStart: numIn(r.savingsStart, 0, 1e13, 0),
    closedThrough: intIn(r.closedThrough, 0, 12, 0),
    income: (Array.isArray(r.income) ? r.income : []).slice(0, LIMITS.income).map(mkInc),
    expense: upgradeKomunal((Array.isArray(r.expense) ? r.expense : []).slice(0, LIMITS.expense).map(expItem), take),
    debtAct: arr12(r.debtAct, true),
    savAct: arr12(r.savAct, true),
    loans: (Array.isArray(r.loans) ? r.loans : []).slice(0, LIMITS.loans).map((l) => {
      const total = l && l.total != null ? numIn(l.total, 0, 1e13, 0) : 0;
      return {
        id: take(l && l.id, 'l'),
        name: strIn(l && l.name, 40, 'Qarz'),
        cur: cur(l && l.cur),
        bal: numIn(l && l.bal, 0, 1e13, 0),
        total: total > 0 ? total : null,
        rate: numIn(l && l.rate, 0, 3, 0),
        pay: numIn(l && l.pay, 0, 1e13, 0),
        paid: arr12(l && l.paid, true),
      };
    }),
  };
}

/** Tashqaridan kelgan (fayl yoki eski saqlash) ma'lumotini xavfsiz holatga keltiradi. */
export function normalize(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error("Fayl noto'g'ri: ma'lumot topilmadi");
  }
  if (!Array.isArray(raw.income) || !Array.isArray(raw.expense)) {
    throw new Error("Fayl noto'g'ri: daromad va xarajat ro'yxati yo'q");
  }
  const base = blankState(now);
  const takeId = idBook(); // ochiq yil, maqsadlar va varaq yozuvlari uchun umumiy
  /** Xarajat varag'idagi bitta yozuv; sanasi yoki summasi noto'g'ri bo'lsa, tashlab yuboriladi. */
  const ledgerEntry = (e) => {
    if (!e || typeof e !== 'object') return null;
    const amount = numIn(e.amount, 0, 1e13, 0);
    if (!(amount > 0) || !parseTs(e.ts)) return null;
    return {
      id: takeId(e.id, 'e'),
      name: strIn(e.name, 60, 'Nomsiz') || 'Nomsiz',
      amount,
      cur: cur(e.cur),
      cat: strIn(e.cat, 40),
      catName: strIn(e.catName, 40),
      status: LEDGER_STATUS.includes(e.status) ? e.status : 'useful',
      kind: LEDGER_KIND.includes(e.kind) ? e.kind : 'daily',
      ts: e.ts,
    };
  };

  const S = {
    v: 1,
    sample: !!raw.sample,
    year: intIn(raw.year, YEAR_MIN, YEAR_MAX, base.year),
    rate: numIn(raw.rate, 1, 1e7, base.rate),
    rateDate: strIn(raw.rateDate, 10, base.rateDate),
    thr: {
      sav: numIn(raw.thr && raw.thr.sav, 0, 1, 0.2),
      over: numIn(raw.thr && raw.thr.over, 0, 5, 0.05),
      debt: numIn(raw.thr && raw.thr.debt, 0, 1, 0.35),
    },
    reserveMonths: numIn(raw.reserveMonths, 0, 60, 6),
    deposit: numIn(raw.deposit, 0, 1, 0.15),
    scenarios: DEFAULT_SCENARIOS.map((d, i) => {
      const s = (raw.scenarios && raw.scenarios[i]) || {};
      return { name: strIn(s.name, 30, d.name) || d.name, si: numIn(s.si, -1, 5, d.si), se: numIn(s.se, -1, 5, d.se) };
    }),
    ...yearData(raw, takeId),
    goals: (Array.isArray(raw.goals) ? raw.goals : []).slice(0, LIMITS.goals).map((g) => {
      const reserve = !!(g && g.reserve);
      const dl = g && typeof g.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.deadline) ? g.deadline : null;
      return {
        id: takeId(g && g.id, 'g'),
        name: strIn(g && g.name, 40, 'Maqsad'),
        cur: cur(g && g.cur),
        target: reserve ? null : (g && g.target != null ? numIn(g.target, 0, 1e13, 0) : 0),
        deadline: dl,
        current: numIn(g && g.current, 0, 1e13, 0),
        hissa: numIn(g && g.hissa, 0, 1e13, 0),
        reserve,
      };
    }),
    ledger: (Array.isArray(raw.ledger) ? raw.ledger : []).map(ledgerEntry).filter(Boolean).slice(-LEDGER_MAX),
    years: {},
    ui: {
      month: intIn(raw.ui && raw.ui.month, 0, 11, base.ui.month),
      view: VIEWS.includes(raw.ui && raw.ui.view) ? raw.ui.view : 'home',
      cur: raw.ui && raw.ui.cur === 'USD' ? 'USD' : 'UZS',
      scn: intIn(raw.ui && raw.ui.scn, 0, 3, 0),
      theme: ['auto', 'light', 'dark'].includes(raw.ui && raw.ui.theme) ? raw.ui.theme : 'auto',
    },
  };

  // boshqa yillar: har birining id daftari alohida (bir toifa ikki yilda bir xil id bilan turishi mumkin)
  const ry = raw.years && typeof raw.years === 'object' && !Array.isArray(raw.years) ? raw.years : {};
  Object.keys(ry).filter((k) => /^\d{4}$/.test(k)).sort().slice(0, MAX_YEARS).forEach((k) => {
    const y = +k;
    const r = ry[k];
    if (y < YEAR_MIN || y > YEAR_MAX || y === S.year) return;
    if (!r || typeof r !== 'object' || !Array.isArray(r.income) || !Array.isArray(r.expense)) return;
    S.years[k] = yearData(r, idBook());
  });
  return S;
}
