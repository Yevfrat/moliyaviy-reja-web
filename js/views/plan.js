// views/plan.js - Reja: daromad manbalari va xarajat toifalarining oylik rejasi
import { esc, MONTHS_SHORT, money, parseNum, inputVal, pct } from '../format.js';
import { uid } from '../defaults.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { nk, unit, chip, card, head, emptyBox } from './shared.js';

const sum = (a) => a.reduce((t, x) => t + (+x || 0), 0);
const same = (a) => a.every((x) => Math.abs((+x || 0) - (+a[0] || 0)) < 0.005);

function itemRow(it, kind) {
  const avg = sum(it.plan) / 12;
  const uniform = same(it.plan);
  return '<button type="button" class="row plan-row" data-act="plan-edit" data-kind="' + kind + '" data-id="' + esc(it.id) + '">'
    + '<span class="grow"><span class="nm">' + esc(it.name) + '</span>'
    + '<span class="meta">' + (it.cur === 'USD' ? '<em class="tag usd">$ dollar</em>' : '') + (uniform ? 'Har oy bir xil' : "Oyma-oy o'zgaradi · o'rtacha") + '</span></span>'
    + '<span class="amt"><b>' + esc(money(avg, it.cur)) + '</b></span>' + icon('right', 'chev') + '</button>';
}

export function render(R, S) {
  const avgInc = sum(R.planInc) / 12;
  const avgExp = sum(R.planExp) / 12;
  const net = avgInc - avgExp;
  const rate = avgInc > 0 ? net / avgInc : 0;
  const summary = card('<div class="card-head"><div><h3>Oylik reja (o\'rtacha)</h3><p class="sub">' + S.year + '-yil · ' + esc(unit(R)) + ' hisobida</p></div>'
    + (avgInc > 0 ? chip(rate >= S.thr.sav ? 'ok' : rate >= 0 ? 'warn' : 'danger', "Jamg'arma " + pct(rate, 0)) : '') + '</div>'
    + '<div class="stats3"><div><span class="lbl">Daromad</span><b class="inc-c">' + esc(nk(R, avgInc)) + '</b></div>'
    + '<div><span class="lbl">Xarajat</span><b class="exp-c">' + esc(nk(R, avgExp)) + '</b></div>'
    + '<div><span class="lbl">Qoldiq</span><b class="' + (net < 0 ? 'neg' : 'pos') + '">' + esc(nk(R, net)) + '</b></div></div>'
    + '<p class="hint">Bu yerda faqat <b>reja</b> kiritiladi. Haqiqiy sarflarni "Oy" bo\'limida kiritasiz.</p>', { cls: 'c-12', i: 0 });

  const debtRow = R.loans.length
    ? '<a class="row plan-row" href="#/qarz"><span class="grow"><span class="nm">Qarz to\'lovlari <em class="tag">avto</em></span><span class="meta">Qarzlar bo\'limidagi jadvaldan olinadi</span></span>'
      + '<span class="amt"><b>' + esc(money(sum(R.debtPay) / 12, 'UZS')) + '</b></span>' + icon('right', 'chev') + '</a>'
    : '';

  const inc = card(head('Daromad manbalari', '<button type="button" class="btn small" data-act="plan-add" data-kind="inc">' + icon('plus') + "Qo'shish</button>")
    + (S.income.length ? '<div class="list">' + S.income.map((it) => itemRow(it, 'inc')).join('') + '</div>' : emptyBox("Daromad manbasini qo'shing: maosh, frilans...")), { cls: 'c-6', i: 1 });
  const exp = card(head('Xarajat toifalari', '<button type="button" class="btn small" data-act="plan-add" data-kind="exp">' + icon('plus') + "Qo'shish</button>")
    + '<div class="list">' + S.expense.map((it) => itemRow(it, 'exp')).join('') + debtRow + '</div>'
    + (S.expense.length ? '' : emptyBox("Xarajat toifasini qo'shing: oziq-ovqat, transport...")), { cls: 'c-6', i: 2 });
  return '<div class="grid">' + summary + inc + exp + '</div>';
}

// ------------------------------------------------------------------ tahrirlash oynasi
function monthsGrid(plan) {
  return '<div class="months-grid">' + plan.map((v, j) => '<label><span>' + MONTHS_SHORT[j] + '</span><input class="js-money" name="m' + j + '" type="text" inputmode="decimal" autocomplete="off" value="' + esc(inputVal(v)) + '"></label>').join('') + '</div>';
}

function openItem(kind, id) {
  const S = store.get();
  const list = kind === 'inc' ? S.income : S.expense;
  const it = id ? list.find((x) => x.id === id) : null;
  const isNew = !it;
  const plan = it ? it.plan.slice() : new Array(12).fill(0);
  const uniform = same(plan);
  const one = uniform ? plan[0] : sum(plan) / 12;
  const mode0 = uniform ? 'one' : 'months';
  const title = isNew ? (kind === 'inc' ? 'Yangi daromad manbai' : 'Yangi xarajat toifasi') : it.name;
  const body = fld.text('name', 'Nomi', it ? it.name : '', { ph: kind === 'inc' ? 'Masalan: Maosh' : 'Masalan: Oziq-ovqat' })
    + fld.select('cur', 'Valyuta', [['UZS', "so'm (UZS)"], ['USD', 'dollar (USD)']], it ? it.cur : 'UZS')
    + fld.seg('mode', [['one', 'Har oy bir xil'], ['months', 'Oyma-oy']], mode0, 'Reja summasi')
    + '<div class="pl-one"' + (mode0 === 'one' ? '' : ' hidden') + '>' + fld.money('one', 'Oylik summa', one, { unit: it && it.cur === 'USD' ? '$' : "so'm", ph: '0' }) + '</div>'
    + '<div class="pl-months"' + (mode0 === 'months' ? '' : ' hidden') + '>' + monthsGrid(plan) + '</div>';
  openSheet({
    title,
    body,
    focus: isNew ? '#f-name' : (mode0 === 'one' ? '#f-one' : null),
    danger: isNew ? null : { label: "O'chirish", onClick() {
      const snap = store.snapshot();
      store.mutate((st) => {
        const l = kind === 'inc' ? st.income : st.expense;
        l.splice(l.findIndex((x) => x.id === id), 1);
      });
      toast("O'chirildi: " + it.name, { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } },
    onChange(e, api) {
      const root = api.root();
      const fdx = new FormData(root.querySelector('form'));
      if (e.target.name === 'mode') {
        const m = formVal(fdx, 'mode');
        root.querySelector('.pl-one').hidden = m !== 'one';
        root.querySelector('.pl-months').hidden = m !== 'months';
        if (m === 'months') {
          // bir xil summani 12 oyga ko'chirib qo'yamiz (bo'sh bo'lsa)
          const v = parseNum(formVal(fdx, 'one'));
          if (v != null) root.querySelectorAll('.pl-months input').forEach((inp) => { if (!inp.value) inp.value = inputVal(v); });
        }
      }
      if (e.target.name === 'cur') root.querySelector('.pl-one .u').textContent = formVal(fdx, 'cur') === 'USD' ? '$' : "so'm";
    },
    onSubmit(fd, api) {
      const name = formVal(fd, 'name');
      if (!name) return api.error('Nomini yozing.', 'name');
      const cur = formVal(fd, 'cur') === 'USD' ? 'USD' : 'UZS';
      let arr;
      if (formVal(fd, 'mode') === 'one') {
        const v = parseNum(formVal(fd, 'one'));
        if (formVal(fd, 'one') !== '' && (v == null || v < 0)) return api.error("Summani to'g'ri kiriting.", 'one');
        arr = new Array(12).fill(v == null ? 0 : v);
      } else {
        arr = [];
        for (let j = 0; j < 12; j++) {
          const raw = formVal(fd, 'm' + j);
          const v = raw === '' ? 0 : parseNum(raw);
          if (v == null || v < 0) return api.error(MONTHS_SHORT[j] + ' oyidagi summa noto\'g\'ri.', 'm' + j);
          arr.push(v);
        }
      }
      const snap = store.snapshot();
      store.mutate((st) => {
        const l = kind === 'inc' ? st.income : st.expense;
        if (isNew) l.push({ id: uid(kind === 'inc' ? 'd' : 'x'), name, cur, plan: arr, act: new Array(12).fill(null) });
        else { const t = l.find((x) => x.id === id); t.name = name; t.cur = cur; t.plan = arr; }
      });
      toast(isNew ? "Qo'shildi: " + name : 'Saqlandi: ' + name, { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

export const actions = {
  'plan-edit'(el) { openItem(el.dataset.kind, el.dataset.id); },
  'plan-add'(el) { openItem(el.dataset.kind, null); },
};
