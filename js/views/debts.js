// views/debts.js - Qarzlar: kreditlar jadvali, narxi, qoldiq, oyma-oy to'lovlar (kiritiladi), foiz va to'liq to'lanish sanasi
import { esc, MONTHS, MONTHS_SHORT, money, parseNum, pct, addMonths, monthsText, inputVal } from '../format.js';
import { uid, LIMITS } from '../defaults.js';
import { compute } from '../calc.js';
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

/** Qarzning jami narxi va shu oy oxirigacha to'langan qismi (qarz valyutasida). To'langan = narxi - qoldiq (yil boshigacha to'langani ham kiradi). */
const paidOf = (L, m0) => Math.max(0, L.total - L.bal[m0]);
const shareOf = (L, m0) => (L.total > 0 ? Math.max(0, Math.min(1, paidOf(L, m0) / L.total)) : 1);

/** 12 oylik to'lov katakchalari: yashil - kiritilgan to'lov, xira - jadvaldagi to'lov, "—" - qarz allaqachon yopilgan. */
function payGrid(R, L) {
  const cells = MONTHS_SHORT.map((n, j) => {
    const prev = j === 0 ? L.start : L.bal[j - 1];
    const live = prev > 0;
    const ent = live && L.entered[j] != null;
    const cls = 'pcell' + (!live ? ' off' : ent ? (L.entered[j] === 0 ? ' skip' : ' paid') : ' sched') + (j === R.m0 ? ' cur' : '');
    const amount = mk(R, L.pay[j] * L.f);
    const label = MONTHS[j] + ': ' + (live ? (ent ? "kiritilgan to'lov " : "jadvaldagi to'lov ") + amount : "to'lov yo'q (qarz yopilgan)");
    return '<button type="button" class="' + cls + '" data-act="loan-pay" data-id="' + esc(L.id) + '" data-m="' + j + '" aria-label="' + esc(label) + '">'
      + '<b>' + esc(n) + '</b><span>' + (ent ? icon('check') : '') + esc(live ? ck(R, L.pay[j] * L.f) : '—') + '</span></button>';
  }).join('');
  return '<div class="paygrid" role="group" aria-label="Oyma-oy to\'lovlar">' + cells + '</div>'
    + "<p class=\"hint\">Oyni bosib to'langan summani kiriting. Yashil: siz kiritgan to'lov. Xira: jadvaldagi to'lov.</p>";
}

function loanCard(R, L, i) {
  const info = payoffInfo(R, L);
  const f = L.f;
  const bal = L.bal[R.m0] * f;
  const rp = L.rate * 100;
  const rdec = Math.abs(rp - Math.round(rp)) > 1e-6 ? 1 : 0;
  const share = shareOf(L, R.m0);
  return card('<div class="card-head"><div><h3>' + esc(L.name) + (L.cur === 'USD' ? ' <em class="tag usd">$</em>' : '') + '</h3><p class="sub">Yillik foiz: ' + pct(L.rate, rdec) + '</p></div>' + info.chip + '</div>'
    + bigMoney(R, bal, 'md') + '<p class="sub">' + esc(MONTHS[R.m0]) + ' oxiridagi qoldiq</p>'
    + '<span class="bar debt"><i style="--w:' + (share * 100).toFixed(1) + '%"></i></span><p class="hint">To\'langan qismi: ' + pct(share, 0) + ' (narxidan)</p>'
    + '<div class="g-facts"><div><span class="lbl">Umumiy narxi</span><b>' + esc(ck(R, L.total * f)) + '</b></div>'
    + '<div><span class="lbl">Jami to\'langan</span><b>' + esc(ck(R, paidOf(L, R.m0) * f)) + '</b></div>'
    + '<div><span class="lbl">Oylik to\'lov</span><b>' + esc(ck(R, L.payMonthly * f)) + '</b></div>'
    + '<div><span class="lbl">Tugash</span><b>' + esc(info.text) + '</b></div>'
    + '<div><span class="lbl">Yil davomida foiz</span><b>' + esc(ck(R, L.interest * f)) + '</b></div></div>'
    + payGrid(R, L)
    + '<div class="card-actions"><button type="button" class="btn primary small" data-act="loan-pay" data-id="' + esc(L.id) + '" data-m="' + R.m0 + '">' + icon('plus') + "To'lov kiritish</button>"
    + '<button type="button" class="btn ghost small" data-act="loan-edit" data-id="' + esc(L.id) + '">' + icon('edit') + 'Tahrirlash</button></div>',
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
  const totalAll = R.loans.reduce((a, L) => a + L.total * L.f, 0);
  const paidAll = R.loans.reduce((a, L) => a + paidOf(L, R.m0) * L.f, 0);
  const shareAll = totalAll > 0 ? Math.max(0, Math.min(1, paidAll / totalAll)) : 0;
  const summary = card('<div class="card-head"><div><h3>Jami qarz qoldig\'i</h3><p class="sub">' + esc(MONTHS[R.m0]) + ' oxirida</p></div>'
    + (R.debtBalM > 0 ? chip(R.dsr > R.thr.debt ? 'danger' : R.dsr > R.thr.debt * 0.8 ? 'warn' : 'ok', 'Qarz yuki ' + pct(R.dsr, 0)) : chip('ok', 'Qarzsiz', 'check')) + '</div>'
    + bigMoney(R, R.debtBalM, 'md')
    + (R.loans.length
      ? '<p class="sub">Umumiy narxi ' + esc(ck(R, totalAll)) + " · to'langan " + esc(ck(R, paidAll)) + ' (' + pct(shareAll, 0) + ')</p>'
        + '<span class="bar debt"><i style="--w:' + (shareAll * 100).toFixed(1) + '%"></i></span>'
      : '')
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

// ------------------------------------------------------------------ qarzni qo'shish / tahrirlash
function openLoan(id) {
  const S = store.get();
  const L = id ? S.loans.find((x) => x.id === id) : null;
  const isNew = !L;
  if (isNew && S.loans.length >= LIMITS.loans) {
    toast("Qarzlar ro'yxati to'lgan (" + LIMITS.loans + ' tagacha). Yopilgan qarzlarni o\'chiring.', { kind: 'warn' });
    return;
  }
  const cur = L ? L.cur : 'UZS';
  const body = fld.text('name', 'Qarz nomi', L ? L.name : '', { ph: 'Masalan: Avtokredit' })
    + fld.select('cur', 'Valyuta', [['UZS', "so'm (UZS)"], ['USD', 'dollar (USD)']], cur)
    + fld.money('total', 'Umumiy summa (narxi)', L && L.total != null ? L.total : '', { unit: curUnit(cur), ph: 'Bo\'sh = qoldiq',
      hint: "Qarzning to'liq summasi. Yil boshigacha to'langan qismi = narxi - qoldiq. Bo'sh qoldirsangiz, qoldiq olinadi." })
    + fld.money('bal', S.year + '-yil boshidagi qoldiq', L ? L.bal : '', { unit: curUnit(cur), ph: '0', hint: 'Yil boshida qancha qarz qolgan bo\'ladi.' })
    + fld.pct('rate', 'Yillik foiz', L ? L.rate : 0.24)
    + fld.money('pay', "Oylik to'lov", L ? L.pay : '', { unit: curUnit(cur), ph: '0', hint: "Har oy to'lanadigan summa. Bu summa xarajatlarga avtomatik qo'shiladi. Haqiqiy to'lovni kartadagi oy katakchalaridan kiriting." });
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
      const totalRaw = formVal(fd, 'total');
      let total = null;
      if (totalRaw !== '') {
        total = parseNum(totalRaw);
        if (total == null || total < 0) return api.error("Umumiy summani to'g'ri kiriting.", 'total');
        if (total < bal - 1e-9) return api.error("Umumiy summa yil boshidagi qoldiqdan kam bo'lishi mumkin emas (qoldiq: " + money(bal, formVal(fd, 'cur') === 'USD' ? 'USD' : 'UZS') + ').', 'total');
      }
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
        const o = { name, cur: cur2, total, bal, rate: rate / 100, pay };
        if (isNew) st.loans.push({ id: uid('l'), ...o, paid: new Array(12).fill(null) });
        else Object.assign(st.loans.find((x) => x.id === id), o);
      });
      toast(isNew ? "Qarz qo'shildi: " + name : 'Saqlandi: ' + name, { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

// ------------------------------------------------------------------ oylik haqiqiy to'lovni kiritish
function openPay(id, m0) {
  const S = store.get();
  const L = compute(S).loans.find((x) => x.id === id);
  if (!L) return;
  const cur = L.cur;
  const prevOf = (j) => (j === 0 ? L.start : L.bal[j - 1]);
  const noteOf = (j) => {
    const prev = prevOf(j);
    if (!(prev > 0)) return "Bu oy boshida qarz qolmagan: to'lov kerak emas.";
    return 'Oy boshidagi qoldiq: ' + money(prev, cur) + " · jadvaldagi to'lov: " + money(L.due[j], cur)
      + (L.entered[j] != null ? " · kiritilgan: " + money(L.entered[j], cur) : ' · hali kiritilmagan');
  };
  const dueLabel = (j) => "Jadvaldagidek: " + money(L.due[j], cur);
  const body = '<p class="sheet-note" id="pay-note">' + esc(noteOf(m0)) + '</p>'
    + fld.select('month', 'Qaysi oy uchun', MONTHS.map((n, j) => [String(j), n + ' ' + S.year]), String(m0))
    + fld.money('paid', "Shu oyda to'langan summa", L.entered[m0] != null ? L.entered[m0] : '', { unit: curUnit(cur), ph: inputVal(L.due[m0]) || '0' })
    + '<div class="quick-names"><button type="button" class="chip-btn" id="pay-due" data-sheet-act="due">' + esc(dueLabel(m0)) + '</button></div>'
    + "<p class=\"hint\">Bo'sh qoldirsangiz, kiritilgan to'lov o'chadi va jadvaldagi to'lov hisobga olinadi. To'lov qoldiq va foizdan ortib ketsa, faqat qoldiq yopiladi.</p>";
  openSheet({
    title: "To'lov: " + L.name,
    body,
    submit: 'Saqlash',
    focus: '#f-paid',
    onChange(e, api) {
      if (e.target.name !== 'month') return;
      const j = parseInt(e.target.value, 10);
      const root = api.root();
      root.querySelector('#pay-note').textContent = noteOf(j);
      root.querySelector('#pay-due').textContent = dueLabel(j);
      const inp = root.querySelector('#f-paid');
      inp.value = L.entered[j] != null ? inputVal(L.entered[j]) : '';
      inp.placeholder = inputVal(L.due[j]) || '0';
    },
    onAct(act, el, api) {
      if (act !== 'due') return;
      const root = api.root();
      const j = parseInt(root.querySelector('#f-month').value, 10);
      const inp = root.querySelector('#f-paid');
      inp.value = inputVal(L.due[j]);
      inp.focus();
      inp.select();
    },
    onSubmit(fd, api) {
      const j = parseInt(formVal(fd, 'month'), 10);
      if (!(j >= 0 && j <= 11)) return api.error('Oyni tanlang.', 'month');
      const raw = formVal(fd, 'paid');
      let v = null;
      if (raw !== '') {
        v = parseNum(raw);
        if (v == null || v < 0) return api.error("Summani to'g'ri kiriting (0 yoki undan katta).", 'paid');
        if (v > 1e12) return api.error('Summa juda katta.', 'paid');
        if (v > 0 && !(prevOf(j) > 0)) return api.error("Bu oy boshida qarz qolmagan, to'lov kiritib bo'lmaydi.", 'paid');
      }
      const owed = prevOf(j) * (1 + L.rate / 12);
      const over = v != null && v > owed + 1;
      const snap = store.snapshot();
      store.mutate((st) => {
        const t = st.loans.find((x) => x.id === id);
        if (!Array.isArray(t.paid) || t.paid.length !== 12) t.paid = new Array(12).fill(null);
        t.paid[j] = v;
      });
      toast(v == null
        ? "Kiritilgan to'lov o'chirildi: " + L.name + ' · ' + MONTHS[j]
        : "To'lov saqlandi: " + L.name + ' · ' + MONTHS[j] + ' — ' + money(v, cur) + (over ? ". Qoldiq to'liq yopildi (" + money(owed, cur) + ' hisobga olindi)' : ''),
      { ms: over ? 6000 : 0, action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

export const actions = {
  'loan-add'() { openLoan(null); },
  'loan-edit'(el) { openLoan(el.dataset.id); },
  'loan-pay'(el) { openPay(el.dataset.id, +el.dataset.m); },
};
