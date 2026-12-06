// store.js - holat (state), brauzerda saqlash (localStorage) va JSON zaxira nusxa
import { STORAGE_KEY, normalize } from './defaults.js';

let S = null;
let timer = 0;
let memoryOnly = false;
const subs = new Set();

export const get = () => S;
export const isMemoryOnly = () => memoryOnly;

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

function notify() {
  subs.forEach((f) => f());
}

/** Saqlangan ma'lumotni o'qiydi: {state} | {state:null} (hech narsa yo'q) | {state:null, broken:true}. */
export function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    memoryOnly = true;
    return { state: null };
  }
  if (!raw) return { state: null };
  try {
    return { state: normalize(JSON.parse(raw)) };
  } catch (e) {
    try {
      localStorage.setItem(STORAGE_KEY + ':buzilgan', raw);
    } catch (e2) { /* e'tibor bermaymiz */ }
    return { state: null, broken: true };
  }
}

export function save() {
  clearTimeout(timer);
  timer = 0;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    memoryOnly = false;
    return true;
  } catch (e) {
    memoryOnly = true;
    return false;
  }
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(save, 180);
}

window.addEventListener('pagehide', () => {
  if (timer && S) save();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && timer && S) save();
});

/** Boshlang'ich holat (saqlamaydi va render qilmaydi). */
export function init(state) {
  S = state;
}

/** Butun holatni almashtiradi (import, namuna, tozalash). */
export function replace(state) {
  S = state;
  save();
  notify();
}

/** Holatni o'zgartiradi: fn(S) ichida to'g'ridan-to'g'ri yoziladi. */
export function mutate(fn, opts = {}) {
  fn(S);
  schedule();
  if (!opts.silent) notify();
}

/** Ma'lumot o'zgarmagan, faqat ekranni qayta chizish kerak (masalan, filtr o'zgarganda). Saqlamaydi. */
export function touch() {
  notify();
}

export function setByPath(path, value, opts) {
  const parts = Array.isArray(path) ? path : String(path).split('.');
  mutate((st) => {
    let cur = st;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = value;
  }, opts);
}

export function exportJSON() {
  return JSON.stringify(S, null, 2);
}

export function importJSON(text) {
  replace(normalize(JSON.parse(text)));
}

/** Holatning nusxasi (qaytarish / "Bekor qilish" uchun). */
export function snapshot() {
  return JSON.parse(JSON.stringify(S));
}
