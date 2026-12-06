// views/oneoff.js - bir oylik daromad va xarajatlar: faqat bitta oyga tegishli yangi yozuvlar (Oy va Reja ekranlarida)
//
// Bunday yozuv oddiy toifa bilan bir xil saqlanadi (S.income / S.expense ichida), faqat unda month (0-11) bor va
// summasi faqat shu oyda turadi. Shuning uchun hisob-kitob (js/calc.js) uni alohida bilmaydi: boshqa oylarda u nol.
import { esc, MONTHS, MONTHS_SHORT, money, parseNum } from '../format.js';
import { uid, LIMITS, isOneOff } from '../defaults.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { nk, unit, chip, card, head, pvaRow, emptyBox } from './shared.js';

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");
const sum = (a) => a.reduce((t, x) => t + x, 0);

/** Yilning hamma bir oylik yozuvlari: oy bo'yicha, bir oyda avval daromad, keyin xarajat. */
export function oneOffItems(S) {
  const out = [];
  S.income.forEach((it) => { if (isOneOff(it)) out.push({ kind: 'inc', it }); });
  S.expense.forEach((it) => { if (isOneOff(it)) out.push({ kind: 'exp', it }); });
  return out.sort((a, b) => a.it.month - b.it.month || (a.kind === b.kind ? 0 : a.kind === 'inc' ? -1 : 1));
}

/** Yozuvning summasi: haqiqiy summa kiritilgan bo'lsa shu, bo'lmasa reja (o'z valyutasida). */
function amountOf(it) {
  const a = it.act[it.month];
  return { value: a != null ? a : it.plan[it.month], done: a != null };
}

// ------------------------------------------------------------------ Oy ekranidagi alohida blok
export function oneOffCard(R, i) {
  const m0 = R.m0;
  const inc = R.rowsInc.filter((r) => r.month === m0);
  const exp = R.rowsExp.filter((r) => r.month === m0);
  const list = (rows, kind) => '<div class="list">' + rows.map((r) => pvaRow(R, r, kind,
    'data-act="oneoff-edit" data-kind="' + kind + '" data-id="' + esc(r.id) + '"', 'button')).join('') + '</div>';
  const sec = (title, rows, kind) => (rows.length
    ? '<div class="oo-h"><span>' + title + '</span><b>' + esc(nk(R, sum(rows.map((r) => r.eff)))) + ' ' + esc(unit(R)) + '</b></div>' + list(rows, kind)
    : '');
  const empty = !inc.length && !exp.length;
  return card(head('Faqat ' + MONTHS[m0] + ' uchun', chip('info', 'bir oylik', 'sparkle'),
    "Shu oyga xos yangi xarajat va daromadlar. Boshqa oylarda ko'rinmaydi.")
    + '<div class="oo-btns">'
    + '<button type="button" class="btn small" data-act="oneoff-add" data-kind="exp">' + icon('plus') + 'Yangi xarajat</button>'
    + '<button type="button" class="btn small" data-act="oneoff-add" data-kind="inc">' + icon('plus') + 'Yangi daromad</button></div>'
    + (empty
      ? emptyBox("Hali yo'q. Masalan: mashina ta'miri, to'y xarajati, bonus, sovg'a puli.")
      : sec('Xarajat', exp, 'exp') + sec('Daromad', inc, 'inc')),
  { cls: 'c-12 oneoff', i });
}

// ------------------------------------------------------------------ Reja ekranidagi umumiy ro'yxat
export function oneOffOverview(S, i) {
  const items = oneOffItems(S);
  const rows = items.map(({ kind, it }) => {
    const a = amountOf(it);
    return '<button type="button" class="row plan-row" data-act="oneoff-edit" data-kind="' + kind + '" data-id="' + esc(it.id) + '">'
      + '<span class="grow"><span class="nm">' + esc(it.name) + '</span>'
      + '<span class="meta"><em class="tag one">' + esc(MONTHS_SHORT[it.month]) + '</em>' + (kind === 'inc' ? 'Daromad' : 'Xarajat')
      + (a.done ? (kind === 'inc' ? ' · olingan' : " · to'langan") : ' · rejada') + '</span></span>'
      + '<span class="amt"><b>' + esc(money(a.value, it.cur)) + '</b></span>' + icon('right', 'chev') + '</button>';
  }).join('');
  return card(head('Bir oylik yozuvlar', '', S.year + "-yil. Bular oylik o'rtacha rejaga kirmaydi: faqat o'z oyida hisoblanadi.")
    + (items.length ? '<div class="list">' + rows + '</div>' : emptyBox("Hali yo'q. Ularni Oy bo'limida ham qo'shish mumkin."))
    + '<div class="oo-btns">'
    + '<button type="button" class="btn small" data-act="oneoff-add" data-kind="exp">' + icon('plus') + 'Bir oylik xarajat</button>'
    + '<button type="button" class="btn small" data-act="oneoff-add" data-kind="inc">' + icon('plus') + 'Bir oylik daromad</button></div>',
  { cls: 'c-12 oneoff', i });
}

// ------------------------------------------------------------------ qo'shish / tahrirlash oynasi
export function openOneOff(kind, id) {
  const S = store.get();
  const isInc = kind === 'inc';
  const list = isInc ? S.income : S.expense;
  const it = id ? list.find((x) => x.id === id && isOneOff(x)) : null;
  if (id && !it) return;
  const isNew = !it;
  const m0 = it ? it.month : S.ui.month;
  const a = it ? amountOf(it) : { value: '', done: false };
  const stateOpts = isInc ? [['plan', 'Kutilmoqda'], ['done', 'Olindi']] : [['plan', 'Rejada'], ['done', "To'landi"]];
  const body = fld.text('name', 'Nomi', it ? it.name : '', { max: 40, ph: isInc ? "Masalan: Bonus, sovg'a puli" : "Masalan: Mashina ta'miri, to'y" })
    + fld.select('month', 'Qaysi oy uchun', MONTHS.map((n, j) => [String(j), n + ' ' + S.year]), String(m0))
    + fld.money('amount', 'Summa', a.value, { unit: curUnit(it ? it.cur : 'UZS'), ph: '0' })
    + fld.select('cur', 'Valyuta', [['UZS', "so'm (UZS)"], ['USD', 'dollar (USD)']], it ? it.cur : 'UZS')
    + fld.seg('state', stateOpts, a.done ? 'done' : 'plan', 'Holati')
    + '<p class="hint">' + (isInc
      ? "Kutilmoqda: oy prognoziga qo'shiladi. Olindi: haqiqiy daromad bo'ladi."
      : "Rejada: oy prognoziga qo'shiladi. To'landi: haqiqiy xarajat bo'ladi.") + ' Bu yozuv faqat tanlangan oyda hisoblanadi.</p>';
  openSheet({
    title: isNew ? (isInc ? 'Yangi daromad (bir oylik)' : 'Yangi xarajat (bir oylik)') : it.name,
    body,
    submit: isNew ? "Qo'shish" : 'Saqlash',
    focus: isNew ? '#f-name' : '#f-amount',
    danger: isNew ? null : { label: "O'chirish", onClick() {
      const snap = store.snapshot();
      store.mutate((st) => {
        const l = isInc ? st.income : st.expense;
        l.splice(l.findIndex((x) => x.id === id), 1);
      });
      toast("O'chirildi: " + it.name, { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } },
    onChange(e, api) {
      if (e.target.name === 'cur') api.root().querySelector('.inp .u').textContent = curUnit(e.target.value);
    },
    onSubmit(fd, api) {
      const name = formVal(fd, 'name').slice(0, 40);
      if (!name) return api.error('Nomini yozing.', 'name');
      const amt = parseNum(formVal(fd, 'amount'));
      if (amt == null || !(amt > 0)) return api.error('Summani kiriting (0 dan katta).', 'amount');
      if (amt > 1e12) return api.error('Summa juda katta.', 'amount');
      const mo = parseInt(formVal(fd, 'month'), 10);
      if (!(mo >= 0 && mo <= 11)) return api.error('Oyni tanlang.', 'month');
      const cur = formVal(fd, 'cur') === 'USD' ? 'USD' : 'UZS';
      const done = formVal(fd, 'state') === 'done';
      if (isNew && list.length >= (isInc ? LIMITS.income : LIMITS.expense)) {
        return api.error("Ro'yxat to'lib qoldi. Keraksiz yozuvlarni o'chiring.", 'name');
      }
      // "olindi / to'landi": haqiqiy summa kiritiladi, reja nol (shuning uchun "agar..." senariylari uni o'zgartirmaydi)
      const plan = new Array(12).fill(0);
      const act = new Array(12).fill(null);
      if (done) act[mo] = amt; else plan[mo] = amt;
      const snap = store.snapshot();
      store.mutate((st) => {
        const l = isInc ? st.income : st.expense;
        if (isNew) {
          l.push({ id: uid(isInc ? 'd' : 'x'), name, cur, month: mo, plan, act });
        } else {
          Object.assign(l.find((x) => x.id === id), { name, cur, month: mo, plan, act });
        }
      });
      toast((isNew ? "Qo'shildi: " : 'Saqlandi: ') + name + ' · ' + MONTHS[mo], { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

export const actions = {
  'oneoff-add'(el) { openOneOff(el.dataset.kind, null); },
  'oneoff-edit'(el) { openOneOff(el.dataset.kind, el.dataset.id); },
};
