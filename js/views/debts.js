// views/debts.js - Qarzlar: kreditlar jadvali, qoldiq, foiz va to'liq to'lanish sanasi
import { esc, MONTHS, MONTHS_SHORT, money, parseNum, pct, addMonths, monthsText } from '../format.js';
import { uid } from '../defaults.js';
import { barsSVG, defer } from '../charts.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { COL, mk, ck, unit, chip, card, head, bigMoney, emptyBox } from './shared.js';

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");

function payoffInfo(R, L) {
  const n = L.payoffNow;
  if (L.bal[R.m0] <= 0) return { chip: chip('ok', "To'langan", 'check'), text: "To'liq to'langan", n: 0 };
  if (n == null) return { chip: chip('danger', 'Yetmaydi', 'alert'), text: "Oylik to'lov foizni ham yopmaydi", n: null };
  const e = addMonths(R.year, R.m, n);
  return { chip: chip('info', monthsText(n), 'flag'), text: MONTHS[e.m0] + ' ' + e.y, n };
}

function loanCard(R, L, i) {
  const info = payoffInfo(R, L);
  const bal = L.bal[R.m0] * L.f;
  const start = L.start * L.f;
  const paid = start > 0 ? Math.max(0, Math.min(1, 1 - L.bal[R.m0] / L.start)) : 1;
  const rp = L.rate * 100;
  const rdec = Math.abs(rp - Math.round(rp)) > 1e-6 ? 1 : 0;
  return card('<div class="card-head"><div><h3>' + esc(L.name) + (L.cur === 'USD' ? ' <em class="tag usd">$</em>' : '') + '</h3><p class="sub">Yillik foiz: ' + pct(L.rate, rdec) + '</p></div>' + info.chip + '</div>'
    + bigMoney(R, bal, 'md') + '<p class="sub">' + esc(MONTHS[R.m0]) + ' oxiridagi qoldiq · yil boshida ' + esc(ck(R, start)) + '</p>'
    + '<span class="bar debt"><i style="--w:' + (paid * 100).toFixed(1) + '%"></i></span><p class="hint">To\'langan qismi: ' + pct(paid, 0) + '</p>'
    + '<div class="g-facts"><div><span class="lbl">Oylik to\'lov</span><b>' + esc(ck(R, L.payMonthly * L.f)) + '</b></div>'
    + '<div><span class="lbl">Tugash</span><b>' + esc(info.text) + '</b></div>'
    + '<div><span class="lbl">Yil davomida foiz</span><b>' + esc(ck(R, L.interest * L.f)) + '</b></div></div>'
    + '<div class="card-actions"><button type="button" class="btn ghost small" data-act="loan-edit" data-id="' + esc(L.id) + '">' + icon('edit') + 'Tahrirlash</button></div>',
  { cls: 'c-6', i });
}

export function render(R, S) {
  const infos = R.loans.map((L) => payoffInfo(R, L));
  const anyOpen = infos.some((x) => x.n !== 0);
  const worst = infos.some((x) => x.n == null) ? null : Math.max(0, ...infos.map((x) => x.n));
  let when = "Qarz yo'q";
  if (R.loans.length && R.debtBalM <= 0) when = "Hammasi to'langan";
  else if (R.loans.length && anyOpen) {
    if (worst == null) when = 'Hisoblab bo\'lmaydi';
    else { const e = addMonths(R.year, R.m, worst); when = MONTHS[e.m0] + ' ' + e.y; }
  }
  const yearInterest = R.loans.reduce((a, L) => a + L.interest * L.f, 0);
  const summary = card('<div class="card-head"><div><h3>Jami qarz qoldig\'i</h3><p class="sub">' + esc(MONTHS[R.m0]) + ' oxirida</p></div>'
    + (R.debtBalM > 0 ? chip(R.dsr > R.thr.debt ? 'danger' : R.dsr > R.thr.debt * 0.8 ? 'warn' : 'ok', 'Qarz yuki ' + pct(R.dsr, 0)) : chip('ok', 'Qarzsiz', 'check')) + '</div>'
    + bigMoney(R, R.debtBalM, 'md')
    + '<div class="stats3"><div><span class="lbl">Shu oy to\'lovi</span><b>' + esc(ck(R, R.debtM)) + '</b></div>'
    + '<div><span class="lbl">Yil davomida foiz</span><b>' + esc(ck(R, yearInterest)) + '</b></div>'
    + '<div><span class="lbl">Qarzsiz bo\'lish</span><b>' + esc(when) + '</b></div></div>', { cls: 'c-12', i: 0 });

  let chart = '';
  if (R.loans.length) {
    const f = (v) => mk(R, v);
    chart = card(head('Qarz qoldig\'i, oy oxirida', '<span class="unit-note">' + esc(unit(R)) + '</span>')
      + defer((w) => barsSVG(w, {
        labels: MONTHS_SHORT, bars: [{ name: "Qarz qoldig'i", color: COL.debt, values: R.debtBal }], line: null, sel: R.m0, fK: R.fK, cur: R.cur, h: 200,
        tip: (j) => MONTHS[j] + "|Qoldiq: " + f(R.debtBal[j]) + "|To'lov: " + f(R.debtPay[j]), aria: 'Oylar bo\'yicha qarz qoldig\'i',
      })), { cls: 'c-12', i: 1 });
  }
  const list = R.loans.map((L, k) => loanCard(R, L, k + 2)).join('');
  return '<div class="grid">' + summary + chart
    + '<div class="c-12 sec-head"><h2>Qarzlarim</h2><button type="button" class="btn small" data-act="loan-add">' + icon('plus') + "Qarz qo'shish</button></div>"
    + (list || '<div class="c-12">' + emptyBox("Qarz kiritilmagan. Kredit yoki qarz bo'lsa, qo'shing: to'lov jadvali avtomatik tuziladi va xarajatlarga o'tadi.") + '</div>') + '</div>';
}

function openLoan(id) {
  const S = store.get();
  const L = id ? S.loans.find((x) => x.id === id) : null;
  const isNew = !L;
  const cur = L ? L.cur : 'UZS';
  const body = fld.text('name', 'Qarz nomi', L ? L.name : '', { ph: 'Masalan: Avtokredit' })
    + fld.select('cur', 'Valyuta', [['UZS', "so'm (UZS)"], ['USD', 'dollar (USD)']], cur)
    + fld.money('bal', S.year + '-yil boshidagi qoldiq', L ? L.bal : '', { unit: curUnit(cur), ph: '0', hint: 'Yil boshida qancha qarz qolgan bo\'ladi.' })
    + fld.pct('rate', 'Yillik foiz', L ? L.rate : 0.24)
    + fld.money('pay', "Oylik to'lov", L ? L.pay : '', { unit: curUnit(cur), ph: '0', hint: "Har oy to'lanadigan summa. Bu summa xarajatlarga avtomatik qo'shiladi." });
  openSheet({
    title: isNew ? 'Yangi qarz' : L.name,
    body,
    focus: isNew ? '#f-name' : null,
    danger: isNew ? null : { label: "O'chirish", onClick() {
      const snap = store.snapshot();
      store.mutate((st) => { st.loans.splice(st.loans.findIndex((x) => x.id === id), 1); });
      toast("O'chirildi: " + L.name, { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } },
    onChange(e, api) {
      if (e.target.name === 'cur') {
        const u = formVal(new FormData(api.root().querySelector('form')), 'cur') === 'USD' ? '$' : "so'm";
        api.root().querySelectorAll('.inp .u').forEach((el) => { if (el.textContent === '$' || el.textContent === "so'm") el.textContent = u; });
      }
    },
    onSubmit(fd, api) {
      const name = formVal(fd, 'name');
      if (!name) return api.error('Qarz nomini yozing.', 'name');
      const bal = parseNum(formVal(fd, 'bal'));
      if (bal == null || bal < 0) return api.error("Qoldiq summasini to'g'ri kiriting.", 'bal');
      const rate = parseNum(formVal(fd, 'rate') || '0');
      if (rate == null || rate < 0 || rate > 300) return api.error("Foizni 0 dan 300 gacha kiriting.", 'rate');
      const pay = parseNum(formVal(fd, 'pay'));
      if (pay == null || pay < 0) return api.error("Oylik to'lovni to'g'ri kiriting.", 'pay');
      const cur2 = formVal(fd, 'cur') === 'USD' ? 'USD' : 'UZS';
      if (bal > 0) {
        const interest = (bal * rate) / 1200;
        if (pay <= 0) return api.error("Oylik to'lovni kiriting: u 0 dan katta bo'lishi kerak.", 'pay');
        if (pay <= interest + 1e-9) return api.error("Oylik to'lov foizni ham yopmaydi (oyiga taxminan " + money(interest, cur2) + " foiz yig'iladi), qarz hech qachon tugamaydi. To'lovni oshiring.", 'pay');
      }
      const snap = store.snapshot();
      store.mutate((st) => {
        const o = { name, cur: cur2, bal, rate: rate / 100, pay };
        if (isNew) st.loans.push({ id: uid('l'), ...o });
        else Object.assign(st.loans.find((x) => x.id === id), o);
      });
      toast(isNew ? "Qarz qo'shildi: " + name : 'Saqlandi: ' + name, { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

export const actions = {
  'loan-add'() { openLoan(null); },
  'loan-edit'(el) { openLoan(el.dataset.id); },
};
