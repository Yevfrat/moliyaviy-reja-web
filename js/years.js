// years.js - yillar bilan ishlash: ro'yxat, almashtirish, yangi yil yaratish, o'chirish (sof funksiyalar, DOM yo'q)
//
// Ochiq (faol) yilning ma'lumoti holatning o'zida turadi (S.income, S.expense, S.loans ...), shuning uchun hisob-kitob va
// ekranlar yil haqida hech narsa bilmaydi. Boshqa yillar S.years['2026'] ichida saqlanadi. Yilni almashtirish ikki yilning
// ma'lumotini shunchaki o'rin almashtiradi. Qaysi maydonlar yilga xos ekani: YEAR_KEYS (js/defaults.js).
import { YEAR_KEYS, YEAR_MIN, YEAR_MAX, MAX_YEARS } from './defaults.js';
import { compute } from './calc.js';
import { withLedger } from './ledger.js';
import { parseTs } from './format.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const r2 = (x) => Math.round(x * 100) / 100;
const nulls = () => new Array(12).fill(null);

export const validYear = (y) => Number.isInteger(y) && y >= YEAR_MIN && y <= YEAR_MAX;

/** Ochiq yilning yilga xos maydonlari (havolalar, nusxa emas). */
export function sliceOf(S) {
  const o = {};
  YEAR_KEYS.forEach((k) => { o[k] = S[k]; });
  return o;
}

/** Barcha yillar o'sish tartibida (ochiq yil ham ichida). */
export function yearsOf(S) {
  return [S.year].concat(Object.keys(S.years || {}).map(Number)).sort((a, b) => a - b);
}

export const hasYear = (S, y) => y === S.year || !!(S.years && S.years[String(y)]);

/** y-yilning yilga xos ma'lumoti (ochiq yil bo'lsa S ning o'zi, boshqasi bo'lsa arxivdagi) yoki null. */
export function dataOf(S, y) {
  if (y === S.year) return S;
  return (S.years && S.years[String(y)]) || null;
}

/** y-yil uchun hisob-kitobga beriladigan to'liq holat (umumiy maydonlar + shu yilniki) yoki null. */
export function viewOf(S, y) {
  if (y === S.year) return S;
  const sl = S.years && S.years[String(y)];
  return sl ? Object.assign({}, S, sl, { year: y }) : null;
}

/** Yilni almashtiradi (S ni o'zgartiradi). y mavjud bo'lmasa false qaytaradi. */
export function switchYear(S, y) {
  if (y === S.year) return true;
  const next = S.years && S.years[String(y)];
  if (!next) return false;
  S.years[String(S.year)] = sliceOf(S);
  delete S.years[String(y)];
  YEAR_KEYS.forEach((k) => { S[k] = next[k]; });
  S.year = y;
  return true;
}

/** Yil oxiridagi holat: jamg'arma (asosiy senariy) va har bir qarzning qoldig'i (qarz valyutasida). */
export function yearEnd(S, y) {
  const v = viewOf(S, y);
  if (!v) return null;
  const R = compute(withLedger(v), { month: 11, cur: 'UZS', scn: 0 });
  return { savings: R.sav[11], loans: R.loans.map((L) => ({ id: L.id, bal: L.bal[11] })) };
}

/** Haqiqiy hozirgi sanaga ko'ra y-yilda nechta oy o'tib ketgan (ular "yopilgan" deb boshlanadi). */
export function monthsPassed(y, now = new Date()) {
  const cy = now.getFullYear();
  if (y < cy) return 12;
  if (y === cy) return now.getMonth();
  return 0;
}

/** Yangi yil qo'shishda taklif qilinadigan yil: bu yil (agar yo'q bo'lsa), bo'lmasa oxirgisidan keyingisi. */
export function suggestYear(S, now = new Date()) {
  const ys = yearsOf(S);
  const cy = now.getFullYear();
  if (!ys.includes(cy) && validYear(cy)) return cy;
  const hi = ys[ys.length - 1] + 1;
  return validYear(hi) ? hi : ys[0] - 1;
}

/** Yangi y-yil uchun toifalar olinadigan yil: y-1 bo'lsa o'sha, bo'lmasa eng yaqin mavjud yil. */
export function sourceYear(S, y) {
  const ys = yearsOf(S);
  if (ys.includes(y - 1)) return y - 1;
  return ys.slice().sort((a, b) => Math.abs(a - y) - Math.abs(b - y) || a - b)[0];
}

/**
 * Yangi yil ma'lumotini yasaydi (S o'zgarmaydi).
 *  o.mode: 'empty' (toifalar qoladi, summalar nol) yoki 'copy' (reja summalari ham ko'chadi; haqiqiy summalar hech qachon).
 *  o.savingsStart: yil boshidagi jamg'arma (berilmasa: oldingi yil oxiridagi, u bo'lmasa 0).
 *  o.now: hozirgi sana (o'tib ketgan oylarni avtomatik "yopilgan" qilish uchun).
 * Toifalar eng yaqin mavjud yildan olinadi, id lari saqlanadi (varaq yozuvlari shu toifalarga bog'langan bo'lib qoladi).
 * Bir oylik toifalar ko'chmaydi. Oldingi yil (y-1) bo'lsa, qarzlar uning oxiridagi qoldiq bilan ko'chadi (to'lab bo'lingani tushmaydi).
 */
export function newYear(S, y, o = {}) {
  const src = sourceYear(S, y);
  const sv = dataOf(S, src);
  const copy = o.mode === 'copy';
  const conv = (it) => {
    const c = clone(it);
    c.act = nulls();
    if (!copy) c.plan = new Array(12).fill(0);
    return c;
  };
  const prev = src === y - 1 ? yearEnd(S, src) : null;
  const loans = [];
  if (prev) {
    sv.loans.forEach((L) => {
      const end = prev.loans.find((x) => x.id === L.id);
      if (!end || !(end.bal > 0.005)) return;
      loans.push(Object.assign(clone(L), { bal: r2(end.bal), paid: nulls() }));
    });
  }
  return {
    income: sv.income.filter((it) => it.month == null).map(conv),
    expense: sv.expense.filter((it) => it.month == null).map(conv),
    savingsStart: o.savingsStart != null ? o.savingsStart : prev ? Math.max(0, r2(prev.savings)) : 0,
    closedThrough: monthsPassed(y, o.now || new Date()),
    debtAct: nulls(),
    savAct: nulls(),
    loans,
  };
}

/** Yangi yilni qo'shadi va unga o'tadi (S ni o'zgartiradi). Yil noto'g'ri, band yoki yillar juda ko'p bo'lsa false. */
export function addYear(S, y, o = {}) {
  if (!validYear(y) || hasYear(S, y) || yearsOf(S).length >= MAX_YEARS) return false;
  S.years[String(y)] = newYear(S, y, o);
  return switchYear(S, y);
}

/** Ochiq bo'lmagan yilni o'chiradi (S ni o'zgartiradi). Ochiq yil yoki mavjud bo'lmagan yil uchun false. */
export function removeYear(S, y) {
  if (y === S.year || !S.years || !S.years[String(y)]) return false;
  delete S.years[String(y)];
  return true;
}

/** y-yilga tegishli varaq yozuvlari soni. */
export function ledgerCount(S, y) {
  let n = 0;
  for (const e of S.ledger || []) {
    const p = parseTs(e.ts);
    if (p && p.y === y) n += 1;
  }
  return n;
}
