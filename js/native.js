// native.js - Android ilovasi (WebView qobig'i) bilan aloqa.
// Oddiy brauzerda window.NativeApp yo'q, shuning uchun bu yerdagi hamma funksiya hech narsa qilmaydi.
// Android tomoni (android/java/.../MainActivity.java) NativeApp obyektini sahifa yuklanishidan oldin qo'shadi.

const N = typeof window !== 'undefined' && window.NativeApp ? window.NativeApp : null;

/** true bo'lsa, sahifa Android ilovasi ichida ochilgan. */
export const isNative = !!N;

/**
 * Android qobig'i chaqiradigan funksiyalarni ulaydi.
 * onBack()  - "Orqaga" tugmasi; true qaytarsa, sahifa o'zi hal qilgan (oyna yopildi yoki bosh sahifaga o'tildi).
 * onFlush() - ilova orqa fonga o'tishdan oldin: kutilayotgan ma'lumotni darhol saqlash.
 * onSaved(status, name) - fayl saqlash natijasi: 'ok' | 'cancel' | 'error'.
 */
export function init({ onBack, onFlush, onSaved }) {
  if (!N) return;
  window.__nativeBack = () => {
    try { return !!onBack(); } catch (e) { return false; }
  };
  window.__nativeFlush = () => {
    try { onFlush(); } catch (e) { /* e'tibor bermaymiz */ }
  };
  window.__nativeSaved = (status, name) => {
    try { onSaved(String(status), String(name || '')); } catch (e) { /* e'tibor bermaymiz */ }
  };
}

let lastBars = '';

/** Holat paneli va pastki tizim panelini ilova mavzusi rangiga moslaydi (faqat o'zgarganda chaqiriladi). */
export function syncBars(dark, theme) {
  if (!N) return;
  const key = theme + '/' + (dark ? 'd' : 'l');
  if (key === lastBars) return;
  lastBars = key;
  try {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    N.setTheme(bg || (dark ? '#0a1120' : '#f2f4f9'), !!dark);
  } catch (e) { /* e'tibor bermaymiz */ }
}

/** Matnli faylni telefonga saqlaydi (tizimning "Saqlash" oynasi ochiladi). */
export function saveFile(name, mime, text) {
  if (!N) return;
  try {
    N.saveFile(name, mime, text);
  } catch (e) {
    if (typeof window.__nativeSaved === 'function') window.__nativeSaved('error', name);
  }
}
