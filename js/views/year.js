// views/year.js - yil va oyni tanlash, yangi yil qo'shish, yillar ro'yxati (Sozlamalar uchun)
import { esc, MONTHS, parseNum, inputVal } from '../format.js';
import { YEAR_MIN, YEAR_MAX, MAX_YEARS } from '../defaults.js';
import {
  yearsOf, hasYear, dataOf, validYear, switchYear, addYear, removeYear, yearEnd, sourceYear, suggestYear, monthsPassed, ledgerCount,
} from '../years.js';
import { icon, openSheet, closeSheet, fld, formVal, toast, confirmSheet } from '../ui.js';
import * as store from '../store.js';

const r2 = (x) => Math.round(x * 100) / 100;

// ------------------------------------------------------------------ yil va oyni tanlash
function periodBody(S) {
  const chips = yearsOf(S).map((y) => '<button type="button" class="ychip' + (y === S.year ? ' on' : '') + '" data-sheet-act="year" data-y="' + y + '"'
    + (y === S.year ? ' aria-current="true"' : '') + '>' + y + '</button>').join('')
    + '<button type="button" class="ychip add" data-sheet-act="year-new">' + icon('plus') + 'Yangi yil</button>';
  const grid = MONTHS.map((n, j) => '<button type="button" class="mcell' + (j === S.ui.month ? ' on' : '') + '" data-act="month-set" data-m="' + j + '"><b>' + n + '</b><span>'
    + (j < S.closedThrough ? icon('lock') + 'yopilgan' : 'prognoz') + '</span></button>').join('');
  return '<div class="ychips" role="group" aria-label="Yillar">' + chips + '</div><div class="mgrid">' + grid + '</div>'
    + '<button type="button" class="btn ghost small today-btn" data-sheet-act="today">' + icon('clock') + 'Bugungi oyga o\'tish</button>';
}

export function openPeriod() {
  openSheet({
    title: 'Yil va oyni tanlang',
    plain: true,
    body: '<div id="per-wrap">' + periodBody(store.get()) + '</div>',
    onAct(act, el, api) {
      if (act === 'year') {
        store.mutate((st) => { switchYear(st, +el.dataset.y); });
        const wrap = api.root().querySelector('#per-wrap');
        if (wrap) wrap.innerHTML = periodBody(store.get()); // oynani yopmay, shu yilning oylarini ko'rsatamiz
      } else if (act === 'year-new') {
        openNewYear();
      } else if (act === 'today') {
        goToday();
      }
    },
  });
}

/** Haqiqiy bugungi oyga o'tadi; shu yil hali yo'q bo'lsa, uni qo'shishni taklif qiladi. */
function goToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (hasYear(store.get(), y)) {
    closeSheet();
    store.mutate((st) => { switchYear(st, y); st.ui.month = m; });
  } else {
    openNewYear(y, { month: m });
  }
}

/** ‹ › tugmalari: yil chegarasidan o'tganda qo'shni yilga o'tadi (u yo'q bo'lsa, qo'shishni taklif qiladi). */
export function stepMonth(dir) {
  const S = store.get();
  const m = S.ui.month + dir;
  if (m >= 0 && m <= 11) {
    store.mutate((st) => { st.ui.month = m; });
    return;
  }
  const y = S.year + dir;
  if (!validYear(y)) return;
  const month = dir > 0 ? 0 : 11;
  if (hasYear(S, y)) store.mutate((st) => { switchYear(st, y); st.ui.month = month; });
  else openNewYear(y, { month });
}

// ------------------------------------------------------------------ yangi yil
/** Yangi yil haqida ma'lumot: oldingi yil oxiridagi jamg'arma, ko'chadigan qarzlar, avtomatik yopiladigan oylar. */
function describe(S, y, now) {
  if (!validYear(y) || hasYear(S, y)) return null;
  const prev = hasYear(S, y - 1) ? yearEnd(S, y - 1) : null;
  return {
    prev,
    start: prev ? Math.max(0, r2(prev.savings)) : 0,
    loans: prev ? prev.loans.filter((l) => l.bal > 0.005).length : 0,
    closed: monthsPassed(y, now),
    src: sourceYear(S, y),
  };
}

function notesHTML(y, d) {
  if (!d) return '';
  const li = [];
  li.push("Toifalar (daromad manbalari va xarajat toifalari) " + d.src + '-yildan olinadi.');
  if (d.prev) {
    li.push((y - 1) + "-yil oxiridagi jamg'arma yuqoridagi maydonga qo'yildi (o'zgartirish mumkin).");
    li.push(d.loans ? 'Qarzlar (' + d.loans + ' ta) ' + (y - 1) + "-yil oxiridagi qoldiq bilan ko'chadi." : "Ko'chadigan qarz yo'q.");
  } else {
    li.push((y - 1) + "-yil yo'q, shuning uchun qarzlar ko'chmaydi. Jamg'armani o'zingiz yozing.");
  }
  if (d.closed > 0) li.push("O'tib ketgan " + d.closed + " ta oy avtomatik «yopilgan» bo'ladi (keyin Oy bo'limida o'zgartirish mumkin).");
  return '<ul class="ny-list">' + li.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>';
}

export function openNewYear(y0, o = {}) {
  const S0 = store.get();
  const now = new Date();
  const y = validYear(y0) && !hasYear(S0, y0) ? y0 : suggestYear(S0, now);
  const d0 = describe(S0, y, now);
  let startTouched = false;
  const body = fld.text('year', 'Yil', String(y), { max: 4, attrs: 'inputmode="numeric"' })
    + fld.seg('mode', [['empty', "Bo'sh reja"], ['copy', 'Rejadan nusxa']], 'empty', 'Qanday boshlaymiz?')
    + '<p class="hint ny-mode">Bo\'sh reja: toifalar qoladi, summalar nol bo\'ladi. Rejadan nusxa: oylik reja summalari ham ko\'chadi (haqiqiy summalar hech qachon ko\'chmaydi).</p>'
    + fld.money('start', "Yil boshidagi jamg'arma", d0 ? d0.start : 0, { unit: "so'm", ph: '0' })
    + '<div class="ny-notes">' + notesHTML(y, d0) + '</div>';
  openSheet({
    title: 'Yangi yil qo\'shish',
    body,
    submit: 'Yilni boshlash',
    focus: '#f-year',
    onChange(e, api) {
      const root = api.root();
      if (e.target.name === 'start') startTouched = true;
      if (e.target.name !== 'year') return;
      const yy = parseInt(e.target.value, 10);
      const d = describe(store.get(), yy, now);
      root.querySelector('.ny-notes').innerHTML = notesHTML(yy, d);
      if (d && !startTouched) root.querySelector('#f-start').value = inputVal(d.start); // qo'lda o'zgartirilmagan bo'lsa, yangi yilga mosini qo'yamiz
    },
    onSubmit(fd, api) {
      const yy = parseInt(formVal(fd, 'year'), 10);
      if (!validYear(yy)) return api.error("Yilni to'g'ri kiriting (" + YEAR_MIN + ' dan ' + YEAR_MAX + ' gacha).', 'year');
      const S = store.get();
      if (hasYear(S, yy)) return api.error(yy + "-yil allaqachon bor. Uni yillar ro'yxatidan oching.", 'year');
      if (yearsOf(S).length >= MAX_YEARS) return api.error("Yillar juda ko'p (" + MAX_YEARS + " tagacha).", 'year');
      const raw = formVal(fd, 'start');
      const start = raw === '' ? 0 : parseNum(raw);
      if (start == null || start < 0) return api.error("Jamg'arma summasini to'g'ri kiriting.", 'start');
      const mode = formVal(fd, 'mode') === 'copy' ? 'copy' : 'empty';
      const month = o.month != null ? o.month : yy === now.getFullYear() ? now.getMonth() : 0;
      const snap = store.snapshot();
      store.mutate((st) => {
        addYear(st, yy, { mode, savingsStart: start, now });
        st.ui.month = month;
      });
      toast(yy + "-yil qo'shildi", { kind: 'ok', action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

// ------------------------------------------------------------------ yillar ro'yxati (Sozlamalar)
export function yearsList(S) {
  const rows = yearsOf(S).map((y) => {
    const d = dataOf(S, y);
    const active = y === S.year;
    return '<div class="row yr-row' + (active ? ' on' : '') + '"><span class="grow"><span class="nm">' + y + '-yil'
      + (active ? ' <em class="tag ok">ochiq</em>' : '') + '</span>'
      + '<span class="meta">' + d.closedThrough + ' oy yopilgan · ' + d.income.length + ' daromad, ' + d.expense.length + ' xarajat toifasi · ' + d.loans.length + ' qarz</span></span>'
      + (active ? '' : '<button type="button" class="btn small ghost" data-act="year-open" data-y="' + y + '">Ochish</button>'
        + '<button type="button" class="icon-btn" data-act="year-del" data-y="' + y + '" aria-label="' + y + '-yilni o\'chirish">' + icon('trash') + '</button>')
      + '</div>';
  }).join('');
  return '<div class="list">' + rows + '</div>'
    + '<div class="card-actions"><button type="button" class="btn small" data-act="year-add">' + icon('plus') + "Yangi yil qo'shish</button></div>";
}

export const actions = {
  'year-pick'() { openPeriod(); },
  'month-pick'() { openPeriod(); },
  'year-add'() { openNewYear(); },
  'year-open'(el) {
    const y = +el.dataset.y;
    store.mutate((st) => { switchYear(st, y); });
    toast(y + "-yil ochildi", { kind: 'ok' });
  },
  'year-del'(el) {
    const y = +el.dataset.y;
    const S = store.get();
    if (y === S.year || !hasYear(S, y)) return;
    const n = ledgerCount(S, y);
    confirmSheet({
      title: y + '-yil o\'chadimi?',
      text: y + "-yilning daromad va xarajat rejasi, haqiqiy summalari, qarzlari va jamg'arma ma'lumoti o'chadi."
        + (n ? " Xarajat varag'idagi " + n + " ta yozuv qoladi (ular faqat varaqda ko'rinadi)." : '') + ' Xohlasangiz, keyin «Qaytarish» tugmasini bosing.',
      ok: "Ha, o'chirish",
      danger: true,
      onOk() {
        const snap = store.snapshot();
        store.mutate((st) => { removeYear(st, y); });
        toast(y + "-yil o'chirildi", { ms: 8000, action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      },
    });
  },
};
