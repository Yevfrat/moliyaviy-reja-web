// format.js - raqamlar, pul, oy nomlari va sanalar (sof funksiyalar, DOM yo'q)

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
export const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];

export const NBSP = ' ';
export const MINUS = '−';

const isNum = (v) => typeof v === 'number' && isFinite(v);
const groupInt = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);

/** 1234567.8 -> "1 234 567,8" (NBSP ajratgich, vergulli kasr). */
export function num(v, dec = 0) {
  if (!isNum(v)) return '—';
  const s = Math.abs(v).toFixed(dec);
  const [i, f] = s.split('.');
  const body = groupInt(i, NBSP) + (f ? ',' + f : '');
  return (v < 0 && +s !== 0 ? MINUS : '') + body;
}

/** Pul ko'rinishi: "3 435 205 so'm" yoki "$284". */
export function money(v, cur = 'UZS') {
  if (!isNum(v)) return '—';
  if (cur === 'USD') {
    const d = Math.abs(v) < 100 ? 2 : 0;
    const neg = v < 0 && +Math.abs(v).toFixed(d) !== 0;
    return (neg ? MINUS : '') + '$' + num(Math.abs(v), d);
  }
  return num(v, 0) + NBSP + "so'm";
}

/** Katta raqam + kichik birlik uchun bo'laklar: {n, u, pre}. */
export function moneyParts(v, cur = 'UZS') {
  if (!isNum(v)) return { pre: '', n: '—', u: '' };
  if (cur === 'USD') {
    const d = Math.abs(v) < 100 ? 2 : 0;
    const neg = v < 0 && +Math.abs(v).toFixed(d) !== 0;
    return { pre: (neg ? MINUS : '') + '$', n: num(Math.abs(v), d), u: '' };
  }
  return { pre: '', n: num(v, 0), u: "so'm" };
}

function trim1(x) {
  const r = x >= 100 ? Math.round(x) : Math.round(x * 10) / 10;
  return String(r).replace('.', ',');
}

/** Ixcham ko'rinish: 11 875 205 -> "11,9 mln"; 850 000 -> "850 ming". */
export function compact(v, cur = 'UZS') {
  if (!isNum(v)) return '—';
  const a = Math.abs(v);
  let s;
  if (a >= 1e9) s = trim1(a / 1e9) + ' mlrd';
  else if (a >= 1e6) s = trim1(a / 1e6) + ' mln';
  else if (a >= 1e4) s = trim1(a / 1e3) + ' ming';
  else s = num(Math.round(a), 0);
  const neg = v < 0 && Math.round(a) !== 0;
  return (neg ? MINUS : '') + (cur === 'USD' ? '$' : '') + s;
}

export function pct(v, dec = 0) {
  if (!isNum(v)) return '—';
  return num(v * 100, dec) + '%';
}

/** Foydalanuvchi kiritgan matnni songa aylantiradi (probel, vergul, nuqta qabul qilinadi). */
export function parseNum(s) {
  if (typeof s === 'number') return isFinite(s) ? s : null;
  if (s == null) return null;
  let t = String(s).replace(/[\s  ']/g, '').replace(/−/g, '-');
  if (t === '') return null;
  const lc = t.lastIndexOf(',');
  const ld = t.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) {
    t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (lc >= 0) {
    t = (t.match(/,/g) || []).length > 1 ? t.replace(/,/g, '') : t.replace(',', '.');
  }
  if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '');
  if (!/^-?\d*\.?\d*$/.test(t) || t === '' || t === '-' || t === '.' || t === '-.') return null;
  const n = parseFloat(t);
  return isFinite(n) ? n : null;
}

/** Kiritish maydoniga qo'yiladigan matn: "1 234 567,5". */
export function inputVal(v) {
  if (!isNum(v)) return '';
  const r = Math.round(v * 100) / 100;
  const [i, f] = String(Math.abs(r)).split('.');
  return (r < 0 ? '-' : '') + groupInt(i, ' ') + (f ? ',' + f : '');
}

/** Foiz maydoni uchun: 0.24 -> "24"; 0.125 -> "12,5". */
export function pctInput(v) {
  if (!isNum(v)) return '';
  return String(Math.round(v * 10000) / 100).replace('.', ',');
}

// ---- sanalar ("YYYY-MM-DD")
export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}

export function lastDay(y, m1) {
  return new Date(y, m1, 0).getDate();
}

export function toISO(y, m1) {
  return y + '-' + String(m1).padStart(2, '0') + '-' + String(lastDay(y, m1)).padStart(2, '0');
}

export function monthYear(y, m0) {
  return MONTHS[m0] + ' ' + y;
}

/** "m1-oy oxiridan L oy keyin" qaysi oyga to'g'ri keladi: {y, m0}. */
export function addMonths(year, m1, L) {
  const idx = year * 12 + (m1 - 1) + L;
  return { y: Math.floor(idx / 12), m0: ((idx % 12) + 12) % 12 };
}

export function deadlineLabel(iso) {
  const p = parseISO(iso);
  return p ? MONTHS[p.m - 1] + ' ' + p.y : '—';
}

// ---- sana va vaqt: "YYYY-MM-DDTHH:MM" (qurilmaning mahalliy vaqti, vaqt mintaqasisiz)
export const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const p2 = (n) => String(n).padStart(2, '0');

/** Sana: "2026-12-06". */
export function isoDay(d = new Date()) {
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
}

/** Hozirgi mahalliy sana va vaqt: "2026-12-06T14:32". */
export function nowTs(d = new Date()) {
  return isoDay(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes());
}

/** "2026-12-06T14:32" -> {y, m, d, hh, mm}; noto'g'ri bo'lsa null. */
export function parseTs(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(typeof s === 'string' ? s : '');
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  const hh = +m[4];
  const mm = +m[5];
  if (mo < 1 || mo > 12 || d < 1 || d > lastDay(y, mo) || hh > 23 || mm > 59) return null;
  return { y, m: mo, d, hh, mm };
}

/** Sana va soat maydonlarini birlashtiradi ("2026-12-06" + "14:32"); noto'g'ri bo'lsa null. */
export function joinTs(day, clock) {
  const ts = String(day || '') + 'T' + String(clock || '').slice(0, 5);
  return parseTs(ts) ? ts : null;
}

export const tsDay = (ts) => String(ts).slice(0, 10);
export const tsClock = (ts) => String(ts).slice(11, 16);

/** Sanaga n kun qo'shadi (n manfiy bo'lishi mumkin): "2026-12-06", -6 -> "2026-11-30". */
export function addDays(day, n) {
  const p = parseISO(day);
  if (!p) return day;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d));
  t.setUTCDate(t.getUTCDate() + n);
  return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(t.getUTCDate());
}

/** Kun sarlavhasi: "Bugun · 6-dekabr", "Kecha · 5-dekabr", "Juma · 4-dekabr" (boshqa yil bo'lsa yili ham yoziladi). */
export function dayLabel(day, now = new Date()) {
  const p = parseISO(day);
  if (!p) return String(day);
  const dt = new Date(p.y, p.m - 1, p.d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((today - dt) / 86400000);
  const head = diff === 0 ? 'Bugun' : diff === 1 ? 'Kecha' : diff === -1 ? 'Ertaga' : WEEKDAYS[dt.getDay()];
  return head + ' · ' + p.d + '-' + MONTHS[p.m - 1].toLowerCase() + (p.y !== now.getFullYear() ? ' ' + p.y : '');
}

/** Oy sonini "1 yil 2 oy" ko'rinishida yozadi. */
export function monthsText(n) {
  if (!isNum(n)) return '—';
  if (n <= 0) return '0 oy';
  const y = Math.floor(n / 12);
  const m = n % 12;
  if (y === 0) return m + ' oy';
  return y + ' yil' + (m ? ' ' + m + ' oy' : '');
}

/** HTML uchun xavfsiz matn. */
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function shortName(s, max = 15) {
  s = String(s || '');
  return s.length <= max ? s : s.slice(0, max - 1) + '…';
}
