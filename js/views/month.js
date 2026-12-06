// views/month.js - Oy: tanlangan oyning daromad va xarajatlari (reja va haqiqat), tez qo'shish, oyni yopish
import { esc, MONTHS, money, parseNum, inputVal } from '../format.js';
import { compute } from '../calc.js';
import { blocks, groupRow } from '../group.js';
import { ledgerSums, withLedger } from '../ledger.js';
import { icon, openSheet, fld, formVal, toast, confirmSheet } from '../ui.js';
import * as store from '../store.js';
import { nk, unit, chip, card, head, pvaRow, emptyBox } from './shared.js';
import { oneOffCard } from './oneoff.js';
import { isOneOff } from '../defaults.js';

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");

export function render(R, S) {
  const closed = R.isClosed;
  const status = closed ? chip('ok', 'Yopilgan oy', 'lock') : chip('info', 'Ochiq oy — prognoz', 'sparkle');
  const netCls = R.netM < 0 ? 'neg' : 'pos';
  const summary = card('<div class="card-head"><div><h3>' + esc(MONTHS[R.m0]) + ' ' + R.year + '</h3><p class="sub">' + (closed ? 'Haqiqiy raqamlar (kiritilmaganlari reja bo\'yicha)' : 'Kiritilgan summalar + reja bo\'yicha prognoz') + '</p></div>' + status + '</div>'
    + '<div class="stats3">'
    + '<div><span class="lbl">Daromad</span><b class="inc-c">' + esc(nk(R, R.incM)) + '</b></div>'
    + '<div><span class="lbl">Xarajat</span><b class="exp-c">' + esc(nk(R, R.expM)) + '</b></div>'
    + '<div><span class="lbl">Qoldiq</span><b class="' + netCls + '">' + esc(nk(R, R.netM)) + '</b></div></div>'
    + '<p class="unit-line">' + esc(unit(R)) + '</p>'
    + '<div class="card-actions"><button type="button" class="btn ' + (closed ? 'ghost' : 'primary') + ' small" data-act="toggle-close">'
    + icon(closed ? 'unlock' : 'lock') + '<span>' + (closed ? 'Qayta ochish' : 'Oyni yopish') + '</span></button>'
    + '<span class="hint">' + (closed ? 'Oy yopilgan: ma\'lumotlar o\'zgartirilishi mumkin.' : 'Oy tugagach yoping: shunda prognoz aniqlashadi.') + '</span></div>',
  { cls: 'c-12', i: 0 });

  // varaqdagi yozuvlar toifaning haqiqiy summasiga qo'shilgan: shu qatorlarga "varaq" belgisi qo'yiladi
  const led = ledgerSums(S);
  const ledTag = (r) => {
    const a = led.get(r.id);
    return a && a[R.m0] > 0 ? '<em class="tag led">varaq</em>' : '';
  };
  const rowHTML = (r, kind, child) => pvaRow(R, r, kind, 'data-act="row" data-kind="' + (r.kind === 'debt' ? 'debt' : kind) + '" data-id="' + esc(r.id) + '"', 'button',
    { cls: child ? 'child' : '', extra: kind === 'exp' ? ledTag(r) : '' });
  const listHTML = (rows, kind) => (kind === 'exp'
    ? blocks(rows).map((b) => (b.group
      ? pvaRow(R, groupRow(b.group, b.rows, R.isClosed), 'exp', '', 'div') + b.rows.map((r) => rowHTML(r, kind, true)).join('')
      : rowHTML(b.rows[0], kind, false))).join('')
    : rows.map((r) => rowHTML(r, kind, false)).join(''));

  const section = (title, rows, kind, i) => {
    const sumEff = rows.reduce((a, r) => a + r.eff, 0);
    const sumPlan = rows.reduce((a, r) => a + r.plan, 0);
    return card(head(title, '<span class="unit-note">' + esc(unit(R)) + '</span>')
      + (rows.length
        ? '<div class="list">' + listHTML(rows, kind) + '</div>'
        : emptyBox("Hali yo'q. Reja bo'limida qo'shing.", '<a class="btn small" href="#/reja">Rejaga o\'tish</a>'))
      + '<div class="totline"><span>Hisobda jami</span><b>' + esc(nk(R, sumEff)) + '</b><span class="muted">reja: ' + esc(nk(R, sumPlan)) + '</span></div>'
      + (kind === 'exp' ? '<a class="link led-link" href="#/varaq">' + icon('sheet') + "Kundalik xarajatlarni varaqqa yozish" + icon('right') + '</a>' : ''),
    { cls: 'c-6', i });
  };

  // bir oylik yozuvlar (faqat shu oyga xos) alohida blokda; oddiy ro'yxatlarda faqat doimiy toifalar
  return '<div class="grid">' + summary
    + oneOffCard(R, 1)
    + section('Daromad', R.rowsInc.filter((r) => r.month == null), 'inc', 2)
    + section('Xarajat', R.rowsExp.filter((r) => r.month == null), 'exp', 3)
    + '</div><div class="fab-gap" aria-hidden="true"></div>'
    + '<button type="button" class="fab" data-act="quick-add" aria-label="Tez qo\'shish">' + icon('plus') + '<span>Qo\'shish</span></button>';
}

// ------------------------------------------------------------------ qator oynasi
function findItem(S, kind, id) {
  if (kind === 'debt') return { id: 'debt', name: "Qarz to'lovlari", cur: 'UZS', act: S.debtAct, auto: true };
  return (kind === 'inc' ? S.income : S.expense).find((x) => x.id === id);
}

function openRow(kind, id) {
  const S = store.get();
  const R = compute(withLedger(S));
  const it = findItem(S, kind, id);
  if (!it) return;
  const rows = kind === 'inc' ? R.rowsInc : R.rowsExp;
  const row = rows.find((r) => r.id === id);
  const m0 = R.m0;
  const cur = it.cur;
  const f = cur === 'USD' ? R.rate : 1;
  const have = it.act[m0];                                              // qo'lda kiritilgan
  const led = kind === 'exp' ? (ledgerSums(S).get(id) || [])[m0] || 0 : 0; // varaqdan (toifa valyutasida)
  const hasAny = have != null || led > 0;
  const total = (have || 0) + led;
  const planNative = row.plan / f;
  const closed = R.isClosed;
  const defMode = closed || !hasAny ? 'set' : 'add';
  const planTxt = kind === 'debt' ? "Jadvaldagi to'lov: " + money(planNative, cur) : 'Reja: ' + money(planNative, cur);
  const body = '<p class="sheet-note">' + esc(planTxt) + (hasAny ? ' · hozircha: <b>' + esc(money(total, cur)) + '</b>' : ' · hali kiritilmagan')
    + (led > 0 ? '<br>Shundan varaqdan: <b>' + esc(money(led, cur)) + '</b> (yozuvlar Varaq bo\'limida)' : '') + '</p>'
    + fld.seg('mode', [['add', "Qo'shish"], ['set', 'Jami summa']], defMode, 'Qanday kiritasiz?')
    + fld.money('amount', 'Summa', defMode === 'set' && hasAny ? total : '', { unit: curUnit(cur), ph: '0' })
    + (kind === 'debt' ? '<p class="hint">Bo\'sh qoldirsangiz, jadvaldagi to\'lov hisobga olinadi.</p>' : '');
  openSheet({
    title: it.name + ' · ' + MONTHS[m0],
    body,
    focus: '#f-amount',
    onChange(e, api) {
      if (e.target.name !== 'mode') return;
      // "Jami summa" rejimida joriy jamini ko'rsatamiz, "Qo'shish" rejimida maydon bo'sh bo'ladi
      const inp = api.root().querySelector('#f-amount');
      inp.value = e.target.value === 'set' && hasAny ? inputVal(total) : '';
      inp.focus();
      inp.select();
    },
    danger: have != null ? { label: 'Tozalash', onClick() {
      const snap = store.snapshot();
      store.mutate((st) => { findItem(st, kind, id).act[m0] = null; });
      toast(led > 0 ? "Qo'lda kiritilgan summa tozalandi (varaqdagi yozuvlar qoladi)" : 'Kiritilgan summa tozalandi', { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } } : null,
    onSubmit(fd, api) {
      const amt = parseNum(formVal(fd, 'amount'));
      if (amt == null || amt < 0) return api.error("Summani to'g'ri kiriting (0 yoki undan katta).", 'amount');
      const mode = formVal(fd, 'mode');
      // "Jami summa": kiritilgan son varaqdagi yozuvlarni ham o'z ichiga oladi, shuning uchun qo'lda qismi = jami - varaq
      if (mode === 'set' && amt < led - 1e-6) {
        return api.error('Jami summa varaqdagi yozuvlardan (' + money(led, cur) + ") kam bo'lishi mumkin emas. Yozuvlarni Varaq bo'limida o'zgartiring.", 'amount');
      }
      const snap = store.snapshot();
      const next = mode === 'add' ? (have || 0) + amt : Math.max(0, amt - led);
      store.mutate((st) => { findItem(st, kind, id).act[m0] = next; });
      toast(mode === 'add' ? 'Qo\'shildi: ' + it.name + ' +' + money(amt, cur) : 'Saqlandi: ' + it.name + ' — ' + money(amt, cur), { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

// ------------------------------------------------------------------ tez qo'shish
function optionsFor(S, kind) {
  return (kind === 'inc' ? S.income : S.expense).filter((x) => !isOneOff(x)).map((x) => [x.id, x.group && kind === 'exp' ? x.group + ' · ' + x.name : x.name]);
}

function openQuick(kind0) {
  const S = store.get();
  const R = compute(S);
  const kind = kind0 || 'exp';
  const opts = optionsFor(S, kind);
  const body = fld.seg('kind', [['exp', 'Xarajat'], ['inc', 'Daromad']], kind)
    + fld.select('id', toifaLabel(kind), opts.length ? opts : [['', "Avval Reja bo'limida qo'shing"]], opts.length ? opts[0][0] : '')
    + fld.money('amount', 'Summa', '', { unit: curUnit(unitOf(S, kind, opts.length ? opts[0][0] : '')), ph: '0' })
    + '<p class="hint">Bu oyna doimiy toifalarga oylik umumiy summa qo\'shish uchun. Faqat shu oyga xos yangi yozuv uchun «Faqat ' + esc(MONTHS[R.m0]) + ' uchun» blokidagi tugmani bosing. Kundalik xarajatlarni (chips, non, taksi...) Varaq bo\'limida yozing.</p>';
  openSheet({
    title: "Tez qo'shish · " + MONTHS[R.m0],
    body,
    submit: "Qo'shish",
    focus: '#f-amount',
    onChange(e, api) {
      const root = api.root();
      const t = e.target;
      const cur = new FormData(root.querySelector('form'));
      if (t.name === 'kind') {
        const k = formVal(cur, 'kind');
        const o = optionsFor(S, k);
        const sel = root.querySelector('#f-id');
        sel.innerHTML = (o.length ? o : [['', "Avval Reja bo'limida qo'shing"]]).map(([v, n]) => '<option value="' + esc(v) + '">' + esc(n) + '</option>').join('');
        root.querySelector('label[for="f-id"]').textContent = toifaLabel(k);
      }
      const k2 = formVal(new FormData(root.querySelector('form')), 'kind');
      const id2 = formVal(new FormData(root.querySelector('form')), 'id');
      root.querySelector('.inp .u').textContent = curUnit(unitOf(S, k2, id2));
    },
    onSubmit(fd, api) {
      const k = formVal(fd, 'kind');
      const id = formVal(fd, 'id');
      const it = findItem(S, k, id);
      if (!it) return api.error("Toifani tanlang. Toifa yo'q bo'lsa, Reja bo'limida qo'shing.", 'id');
      const amt = parseNum(formVal(fd, 'amount'));
      if (amt == null || amt <= 0) return api.error("Summani kiriting (0 dan katta).", 'amount');
      const m0 = R.m0;
      const snap = store.snapshot();
      store.mutate((st) => {
        const t = findItem(st, k, id);
        t.act[m0] = (t.act[m0] || 0) + amt;
      });
      toast("Qo'shildi: " + it.name + ' +' + money(amt, it.cur), { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

function toifaLabel(kind) {
  return kind === 'inc' ? 'Daromad turi' : 'Xarajat toifasi';
}

function unitOf(S, kind, id) {
  const it = (kind === 'inc' ? S.income : S.expense).find((x) => x.id === id);
  return it ? it.cur : 'UZS';
}

// ------------------------------------------------------------------ oyni yopish / ochish
function toggleClose() {
  const S = store.get();
  const m = S.ui.month + 1;
  if (m <= S.closedThrough) {
    confirmSheet({
      title: 'Oyni qayta ochasizmi?',
      text: MONTHS[m - 1] + ' va undan keyingi oylar ochiladi: kiritilmagan summalar prognoz bo\'ladi.',
      ok: 'Qayta ochish',
      onOk() {
        store.mutate((st) => { st.closedThrough = m - 1; });
      },
    });
  } else {
    confirmSheet({
      title: 'Oyni yopasizmi?',
      text: (m === 1 ? MONTHS[0] : MONTHS[0] + '–' + MONTHS[m - 1]) + ' yopiladi. Yopilgan oyda kiritilmagan summalar reja bo\'yicha hisoblanadi, keyingi oylar esa prognoz bo\'lib qoladi.',
      ok: 'Yopish',
      onOk() {
        store.mutate((st) => { st.closedThrough = m; });
        toast(MONTHS[m - 1] + ' yopildi', { kind: 'ok' });
      },
    });
  }
}

export const actions = {
  row(el) { openRow(el.dataset.kind, el.dataset.id); },
  'quick-add'() { openQuick(); },
  'toggle-close'() { toggleClose(); },
};

export { openQuick };
