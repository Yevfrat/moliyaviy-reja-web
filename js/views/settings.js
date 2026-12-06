// views/settings.js - Sozlamalar: kurs, chegaralar, senariylar, ko'rinish, zaxira nusxa
import { esc, inputVal, pctInput, parseNum, pct, isoDay } from '../format.js';
import { blankState, normalize } from '../defaults.js';
import { sampleState } from '../sample-data.js';
import { icon, confirmSheet, toast } from '../ui.js';
import * as store from '../store.js';
import * as native from '../native.js';
import { card, head } from './shared.js';
import { yearsList } from './year.js';

export const APP_VERSION = '1.3';
export const REPO_URL = 'https://github.com/Yevfrat/moliyaviy-reja-web';

function sf(label, path, v, kind, o = {}) {
  const val = kind === 'pct' ? pctInput(v) : kind === 'int' ? String(v) : kind === 'text' ? v : inputVal(v);
  const unit = o.unit || (kind === 'pct' ? '%' : '');
  return '<div class="field"><label for="s-' + path + '">' + esc(label) + '</label><div class="inp"><input id="s-' + path + '" type="text" inputmode="' + (kind === 'text' ? 'text' : 'decimal') + '" autocomplete="off"'
    + ' data-path="' + path + '" data-kind="' + kind + '"' + (o.min != null ? ' data-min="' + o.min + '"' : '') + (o.max != null ? ' data-max="' + o.max + '"' : '')
    + (o.dis ? ' disabled' : '') + (kind === 'text' ? ' maxlength="30"' : '') + (kind === 'num' ? ' class="js-money"' : '') + ' value="' + esc(val) + '">'
    + (unit ? '<span class="u">' + esc(unit) + '</span>' : '') + '</div>' + (o.hint ? '<p class="hint">' + esc(o.hint) + '</p>' : '') + '</div>';
}

export function render(R, S) {
  const theme = S.ui.theme;
  const themeSeg = '<div class="seg seg-wide" role="group" aria-label="Rang rejimi">'
    + [['auto', 'Avto'], ['light', 'Yorug\''], ['dark', "Qorong'i"]].map(([v, t]) => '<button type="button" data-act="theme" data-v="' + v + '" aria-pressed="' + (theme === v) + '">' + t + '</button>').join('') + '</div>';

  const years = card(head('Yillar', '', "Har yilning daromad, xarajat, qarz va jamg'armasi alohida saqlanadi")
    + yearsList(S), { cls: 'c-6', i: 0 });

  const general = card(head('Umumiy')
    + sf("Dollar kursi (1 $ necha so'm)", 'rate', S.rate, 'num', { unit: "so'm", hint: 'Kurs sanasi: ' + S.rateDate + ". Kursni vaqti-vaqti bilan o'zingiz yangilang. Kurs hamma yil uchun bitta." })
    + sf(S.year + "-yil boshidagi jamg'arma", 'savingsStart', S.savingsStart, 'num', { unit: "so'm", hint: "Yil boshida omonatda yoki qo'lda turgan umumiy pul. Yangi yil oldingi yil oxiridagi jamg'armadan boshlanadi." })
    + sf("Jamg'arma foizi (yillik)", 'deposit', S.deposit, 'pct', { min: 0, max: 100, hint: "Omonat foizi: jamg'arma shu foiz bilan o'sadi deb hisoblanadi." }), { cls: 'c-6', i: 1 });

  const limits = card(head('Chegaralar va ogohlantirish')
    + sf("Jamg'arma darajasi: kamida", 'thr.sav', S.thr.sav, 'pct', { min: 0, max: 100, hint: 'Daromadning qancha qismini jamg\'arish kerak (taxminan 20%).' })
    + sf('Byudjetdan oshish: ko\'pi bilan', 'thr.over', S.thr.over, 'pct', { min: 0, max: 500, hint: "Toifa rejadan shuncha foizdan ko'p oshsa, ogohlantiriladi." })
    + sf('Qarz yuki: ko\'pi bilan', 'thr.debt', S.thr.debt, 'pct', { min: 0, max: 100, hint: "Qarz to'lovi daromadning shu qismidan oshmasligi kerak (30-35%)." })
    + sf('Zaxira: necha oylik xarajat', 'reserveMonths', S.reserveMonths, 'int', { min: 0, max: 60, unit: 'oy', hint: 'Favqulodda holatlar uchun zaxira maqsadi.' }), { cls: 'c-6', i: 2 });

  const scnRows = S.scenarios.map((s, k) => '<div class="scn-row"><span class="scn-n">' + (k + 1) + '</span><div class="scn-f">'
    + sf('Nomi', 'scenarios.' + k + '.name', s.name, 'text', { dis: k === 0 })
    + '<div class="row2">' + sf('Daromad (%)', 'scenarios.' + k + '.si', s.si, 'pct', { min: -100, max: 500, dis: k === 0 })
    + sf('Xarajat (%)', 'scenarios.' + k + '.se', s.se, 'pct', { min: -100, max: 500, dis: k === 0 }) + '</div></div></div>').join('');
  const scn = card(head('"Agar..." senariylari', '', "Minus belgisi kamayishni bildiradi (masalan -10)") + scnRows
    + '<p class="hint">Bu foizlar faqat hali yopilmagan (prognoz) oylarga ta\'sir qiladi. Qarz to\'lovlari o\'zgarmaydi.</p>', { cls: 'c-12', i: 3 });

  const look = card(head("Ko'rinish") + themeSeg, { cls: 'c-6', i: 4 });

  const data = card(head("Ma'lumotlar")
    + '<p class="note">' + icon('shield') + (native.isNative
      ? "Hamma ma'lumot faqat shu telefonda saqlanadi va hech qayerga yuborilmaydi. Ilovaning internetga chiqish ruxsati ham yo'q."
      : "Hamma ma'lumot faqat shu qurilmadagi brauzerda saqlanadi va hech qayerga yuborilmaydi.")
    + (store.isMemoryOnly() ? ' <b class="neg">Diqqat: bu brauzerda saqlash o\'chirilgan, sahifani yopsangiz ma\'lumot yo\'qoladi.</b>' : '') + '</p>'
    + '<div class="btn-col">'
    + '<button type="button" class="btn" data-act="export">' + icon('download') + (native.isNative ? 'Zaxira nusxani saqlash (JSON)' : 'Zaxira nusxa yuklab olish (JSON)') + '</button>'
    + '<button type="button" class="btn ghost" data-act="import">' + icon('upload') + 'Zaxira nusxadan tiklash</button>'
    + '<button type="button" class="btn ghost" data-act="load-sample">' + icon('sparkle') + "Namuna ma'lumotlarni yuklash</button>"
    + '<button type="button" class="btn ghost-danger" data-act="clear-all">' + icon('trash') + 'Hammasini tozalash</button></div>'
    + (native.isNative
      ? '<p class="hint">Ilova o\'chirilsa yoki uning ma\'lumotlari tozalansa, hamma narsa o\'chadi. Shuning uchun ba\'zan zaxira nusxa olib, Telegram yoki Google Drive\'ga saqlab qo\'ying.</p>'
      : '<p class="hint">Brauzer ma\'lumotlari tozalansa, ilova ma\'lumotlari ham o\'chadi. Shuning uchun ba\'zan zaxira nusxa oling.</p>'), { cls: 'c-6', i: 5 });

  // Excel fayllar faqat veb-versiyada (telefon ilovasida kerak emas)
  const excel = native.isNative ? '' : card(head('Excel fayllar', '', 'Xuddi shu reja Excel ko\'rinishida')
    + '<div class="btn-col"><a class="btn ghost" href="excel/Moliyaviy_reja_2027_namuna.xlsx" download>' + icon('file') + "Namunali Excel (2027)</a>"
    + '<a class="btn ghost" href="excel/Moliyaviy_reja_2027_bosh.xlsx" download>' + icon('file') + "Bo'sh Excel shablon</a></div>", { cls: 'c-6', i: 6 });

  const about = card(head('Ilova haqida')
    + '<p class="note">' + icon('info') + 'Moliyaviy reja · versiya ' + APP_VERSION + (native.isNative ? ' (Android ilova)' : '') + '. Oilaviy byudjet: daromad, xarajat, jamg\'arma, maqsadlar va qarzlar.</p>'
    + (native.isNative ? '' : '<p class="hint">Telefonda "Bosh ekranga qo\'shish" orqali ilova kabi o\'rnatish mumkin. Internetsiz ham ochiladi.</p>')
    + '<p class="hint"><a href="' + REPO_URL + '" target="_blank" rel="noopener">' + (native.isNative ? 'Manba kodi va yangi versiyalar (GitHub)' : 'Manba kodi (GitHub)') + '</a></p>', { cls: 'c-6', i: 7 });

  return '<div class="grid">' + years + general + limits + scn + look + data + excel + about + '</div>';
}

// ------------------------------------------------------------------ maydonlarni saqlash
/** data-path bilan belgilangan maydon o'zgarganda. true qaytarsa, qiymat saqlangan. */
export function applyField(el) {
  const kind = el.dataset.kind;
  const path = el.dataset.path;
  const S = store.get();
  const get = () => path.split('.').reduce((o, k) => o[k], S);
  let val;
  if (kind === 'text') {
    val = el.value.trim().slice(0, 30);
    if (!val) { el.value = get(); return false; }
  } else {
    let n = parseNum(el.value);
    const min = el.dataset.min != null ? +el.dataset.min : -Infinity;
    const max = el.dataset.max != null ? +el.dataset.max : Infinity;
    if (n == null || n < min || n > max) {
      toast("Qiymat noto'g'ri" + (isFinite(min) && isFinite(max) ? ': ' + min + ' dan ' + max + ' gacha kiriting' : ''), { kind: 'warn' });
      el.value = kind === 'pct' ? pctInput(get()) : kind === 'int' ? String(get()) : inputVal(get());
      return false;
    }
    if (kind === 'int') n = Math.round(n);
    if (kind === 'pct') n /= 100;
    if (path === 'rate' && n < 1) n = 1;
    val = n;
  }
  store.setByPath(path, val, { silent: true });
  if (path === 'rate') store.setByPath('rateDate', new Date().toISOString().slice(0, 10), { silent: true });
  el.value = kind === 'text' ? val : kind === 'pct' ? pctInput(val) : kind === 'int' ? String(val) : inputVal(val);
  return true;
}

function download() {
  // zaxira nusxada hamma yillar bor, shuning uchun fayl nomida yil emas, sana turadi
  const name = 'moliyaviy-reja-' + isoDay() + '.json';
  if (native.isNative) {
    // Android ilovasida fayl tizimning "Saqlash" oynasi orqali saqlanadi; natija native.init ichidagi onSaved orqali xabar qilinadi
    native.saveFile(name, 'application/json', store.exportJSON());
    return;
  }
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('Zaxira nusxa yuklab olindi', { kind: 'ok' });
}

export const actions = {
  theme(el) {
    store.mutate((S) => { S.ui.theme = el.dataset.v; });
  },
  export() { download(); },
  import() {
    const inp = document.getElementById('import-file');
    inp.value = '';
    inp.click();
  },
  'load-sample'() {
    confirmSheet({
      title: "Namuna ma'lumotlarni yuklaysizmi?",
      text: "Hozirgi ma'lumotlaringiz o'chadi va namuna (2027-yil) yuklanadi. Avval zaxira nusxa olishni unutmang.",
      ok: 'Namunani yuklash',
      onOk() {
        store.replace(sampleState());
        toast("Namuna yuklandi", { kind: 'ok' });
        location.hash = '#/';
      },
    });
  },
  'clear-all'() {
    confirmSheet({
      title: "Hamma ma'lumot o'chadimi?",
      text: "Barcha daromad, xarajat, qarz va maqsadlar o'chib, bo'sh shablon ochiladi. Bu amalni qaytarib bo'lmaydi (faqat zaxira nusxadan tiklash mumkin).",
      ok: "Ha, hammasini o'chirish",
      danger: true,
      onOk() {
        store.replace(blankState());
        toast("Bo'sh shablon ochildi", { kind: 'ok' });
        location.hash = '#/reja';
      },
    });
  },
};

/** Fayl tanlangandan keyin (app.js dan chaqiriladi). */
export function handleImportFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    const text = String(rd.result || '');
    try {
      JSON.parse(text);
    } catch (e) {
      toast("Fayl noto'g'ri: JSON o'qib bo'lmadi", { kind: 'warn' });
      return;
    }
    try {
      normalize(JSON.parse(text)); // tuzilmani avvaldan tekshiramiz (hali hech narsa almashtirilmaydi)
    } catch (e) {
      toast(e.message || "Fayl noto'g'ri", { kind: 'warn' });
      return;
    }
    confirmSheet({
      title: 'Zaxira nusxadan tiklaysizmi?',
      text: "Hozirgi ma'lumotlar fayldagi ma'lumotlar bilan almashtiriladi.",
      ok: 'Tiklash',
      onOk() {
        try {
          store.importJSON(text);
          toast("Ma'lumotlar tiklandi", { kind: 'ok' });
        } catch (e) {
          toast(e.message || "Fayl noto'g'ri", { kind: 'warn' });
        }
      },
    });
  };
  rd.onerror = () => toast("Faylni o'qib bo'lmadi", { kind: 'warn' });
  rd.readAsText(file);
}
