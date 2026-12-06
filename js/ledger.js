// ledger.js - Xarajat varag'i: yozuvlar, hisob-kitob, saralash va guruhlash (sof funksiyalar, DOM yo'q)
//
// Yozuv: { id, name, amount, cur, cat, catName, status, kind, ts }
//   cat    - xarajat toifasining id si (Reja bo'limidagi toifa; Komunal ichidagi Suv, Gaz ham toifa)
//   status - 'useful' (Foydali) | 'useless' (Foydasiz)
//   kind   - 'daily' (Kunlik) | 'sudden' (Kutilmagan)
//   ts     - "2026-12-06T14:32" (qurilmaning mahalliy sanasi va vaqti)
//
// Varaqdagi yozuvlar toifaning oylik "haqiqiy" summasiga avtomatik qo'shiladi. Buning uchun withLedger() hosila
// holat yasaydi; calc.js unga o'zgarishsiz beriladi. Faqat ochiq yilga (S.year) tegishli yozuvlar hisobga olinadi:
// boshqa yilga o'tganda o'sha yilning yozuvlari (toifasi o'sha yilda bor bo'lsa) hisobga olinadi.
// Bir oylik toifalar (item.month) varaqda tanlanmaydi; ularga faqat o'z oyidagi yozuvlar qo'shiladi.
import { parseTs, tsDay, addDays, isoDay } from './format.js';

export const STATUS = { useful: 'Foydali', useless: 'Foydasiz' };
export const KIND = { daily: 'Kunlik', sudden: 'Kutilmagan' };
export const PERIODS = [['all', 'Hammasi'], ['today', 'Bugun'], ['week', '7 kun'], ['month', 'Shu oy']];

const rateOf = (rate) => Math.max(1, +rate || 1);

/** Yozuv summasini so'mga aylantiradi. */
export function somOf(e, rate) {
  return e.cur === 'USD' ? e.amount * rateOf(rate) : e.amount;
}

/** Yozuv summasini kerakli valyutaga (odatda toifa valyutasiga) aylantiradi. */
export function amountIn(e, cur, rate) {
  if (e.cur === cur) return e.amount;
  return cur === 'USD' ? e.amount / rateOf(rate) : e.amount * rateOf(rate);
}

/** Toifa id -> 12 oylik varaq yig'indisi (toifaning o'z valyutasida). Faqat reja yilidagi yozuvlar. */
export function ledgerSums(S) {
  const out = new Map();
  if (!S.ledger || !S.ledger.length) return out;
  const items = new Map(S.expense.map((x) => [x.id, x]));
  for (const e of S.ledger) {
    const it = items.get(e.cat);
    if (!it) continue;
    const p = parseTs(e.ts);
    if (!p || p.y !== S.year) continue;
    if (typeof it.month === 'number' && it.month !== p.m - 1) continue; // bir oylik toifa faqat o'z oyidagi yozuvni oladi
    let arr = out.get(it.id);
    if (!arr) {
      arr = new Array(12).fill(0);
      out.set(it.id, arr);
    }
    arr[p.m - 1] += amountIn(e, it.cur, S.rate);
  }
  return out;
}

/**
 * Hisob-kitob uchun holat: har bir toifaning oylik haqiqiy summasi = qo'lda kiritilgan + varaqdagi yozuvlar.
 * Varaq bo'sh bo'lsa, S ning o'zi qaytadi. Asl holat (S) o'zgarmaydi.
 */
export function withLedger(S) {
  const sums = ledgerSums(S);
  if (!sums.size) return S;
  return Object.assign({}, S, {
    expense: S.expense.map((it) => {
      const add = sums.get(it.id);
      if (!add) return it;
      return Object.assign({}, it, {
        act: it.act.map((a, j) => (add[j] > 0 ? (typeof a === 'number' && isFinite(a) ? a : 0) + add[j] : a)),
      });
    }),
  });
}

/** Toifa id -> { id, name, group, cur, label } ("Komunal · Suv" ko'rinishidagi to'liq nom bilan). */
export function catMap(S) {
  return new Map(S.expense.map((x) => [x.id, { id: x.id, name: x.name, group: x.group || '', cur: x.cur, label: x.group ? x.group + ' · ' + x.name : x.name }]));
}

/** Yozuvning toifa nomi (toifa o'chirilgan bo'lsa, yozuvda saqlangan nom). */
export function catLabel(cats, e) {
  const c = cats.get(e.cat);
  return c ? c.label : e.catName || 'Toifasiz';
}

/** Eng yangisi birinchi; sanasi bir xil bo'lsa, keyin qo'shilgani yuqorida. */
export function sortNewest(list) {
  return list
    .map((e, i) => [e, i])
    .sort((a, b) => (a[0].ts < b[0].ts ? 1 : a[0].ts > b[0].ts ? -1 : b[1] - a[1]))
    .map((x) => x[0]);
}

function periodTest(per, now) {
  const today = isoDay(now);
  if (per === 'today') return (d) => d === today;
  if (per === 'week') {
    const from = addDays(today, -6);
    return (d) => d >= from && d <= today;
  }
  if (per === 'month') {
    const ym = today.slice(0, 7);
    return (d) => d.slice(0, 7) === ym;
  }
  return () => true;
}

/**
 * Filtr: { kind: 'all'|'daily'|'sudden', status: 'all'|'useful'|'useless', cat: ''|id|'g:Guruh', per: 'all'|'today'|'week'|'month' }.
 * Natija: yangisi birinchi tartibda.
 */
export function filterLedger(S, f, now = new Date()) {
  const cats = catMap(S);
  const inPer = periodTest(f.per || 'all', now);
  const catOk = (e) => {
    if (!f.cat) return true;
    if (f.cat.startsWith('g:')) {
      const c = cats.get(e.cat);
      return !!c && c.group === f.cat.slice(2);
    }
    return e.cat === f.cat;
  };
  return sortNewest((S.ledger || []).filter((e) => (!f.kind || f.kind === 'all' || e.kind === f.kind)
    && (!f.status || f.status === 'all' || e.status === f.status) && catOk(e) && inPer(tsDay(e.ts))));
}

/** Kunlar bo'yicha guruhlash (list yangisi birinchi tartibda bo'lishi kerak): [{ day, items, som }]. */
export function byDay(list, rate) {
  const out = [];
  let cur = null;
  for (const e of list) {
    const d = tsDay(e.ts);
    if (!cur || cur.day !== d) {
      cur = { day: d, items: [], som: 0 };
      out.push(cur);
    }
    cur.items.push(e);
    cur.som += somOf(e, rate);
  }
  return out;
}

/** Jami (so'mda): n, som, foydali/foydasiz, kunlik/kutilmagan. */
export function totals(list, rate) {
  const t = { n: 0, som: 0, useful: 0, useless: 0, daily: 0, sudden: 0 };
  for (const e of list) {
    const v = somOf(e, rate);
    t.n += 1;
    t.som += v;
    t[e.status] += v;
    t[e.kind] += v;
  }
  return t;
}

/** Toifalar bo'yicha yig'indi (so'mda), kattasi birinchi: [{ key, label, som }]. */
export function byCategory(list, S) {
  const cats = catMap(S);
  const m = new Map();
  for (const e of list) {
    const label = catLabel(cats, e);
    const key = cats.has(e.cat) ? e.cat : 'x:' + label;
    const v = somOf(e, S.rate);
    const cur = m.get(key);
    if (cur) cur.som += v;
    else m.set(key, { key, label, som: v });
  }
  return [...m.values()].sort((a, b) => b.som - a.som);
}

/** Oxirgi yozuvlardagi nomlar (takrorlanmaydi, yangisi birinchi): kiritishda taklif sifatida ko'rsatiladi. */
export function recentNames(S, n = 40) {
  const seen = new Set();
  const out = [];
  const list = S.ledger || [];
  for (let i = list.length - 1; i >= 0 && out.length < n; i--) {
    const k = list[i].name.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(list[i].name);
  }
  return out;
}

/** Shu nomdagi eng oxirgi yozuv (katta-kichik harf farqsiz) yoki null. */
export function lastByName(S, name) {
  const k = String(name || '').trim().toLowerCase();
  if (!k) return null;
  const list = S.ledger || [];
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].name.toLowerCase() === k) return list[i];
  }
  return null;
}

/**
 * Ochiq yilga tushmaydigan yozuvlar: other - boshqa reja yiliga tegishli (o'sha yil ochilganda hisobga olinadi),
 * lost - reja yili umuman yo'q (yil qo'shilmaguncha faqat varaqda ko'rinadi), lostYears - o'sha yillar.
 */
export function outsideYears(S) {
  const plan = new Set([S.year].concat(Object.keys(S.years || {}).map(Number)));
  const out = { other: 0, lost: 0, lostYears: [] };
  for (const e of S.ledger || []) {
    const p = parseTs(e.ts);
    if (p && p.y === S.year) continue;
    if (p && plan.has(p.y)) {
      out.other += 1;
    } else {
      out.lost += 1;
      if (p && !out.lostYears.includes(p.y)) out.lostYears.push(p.y);
    }
  }
  out.lostYears.sort((a, b) => a - b);
  return out;
}
