// views/plan.js - Reja: daromad manbalari va xarajat toifalarining oylik rejasi
import { esc, MONTHS_SHORT, money, parseNum, inputVal, pct } from '../format.js';
import { uid, isOneOff } from '../defaults.js';
import { blocks, groupNames } from '../group.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { nk, unit, chip, card, head, emptyBox } from './shared.js';
import { oneOffOverview } from './oneoff.js';

const sum = (a) => a.reduce((t, x) => t + (+x || 0), 0);
const same = (a) => a.every((x) => Math.abs((+x || 0) - (+a[0] || 0)) < 0.005);

function itemRow(it, kind, child) {
  const avg = sum(it.plan) / 12;
  const uniform = same(it.plan);
  return '<button type="button" class="row plan-row' + (child ? ' child' : '') + '" data-act="plan-edit" data-kind="' + kind + '" data-id="' + esc(it.id) + '">'
    + '<span class="grow"><span class="nm">' + esc(it.name) + '</span>'
    + '<span class="meta">' + (it.cur === 'USD' ? '<em class="tag usd">$ dollar</em>' : '') + (uniform ? 'Har oy bir xil' : "Oyma-oy o'zgaradi · o'rtacha") + '</span></span>'
    + '<span class="amt"><b>' + esc(money(avg, it.cur)) + '</b></span>' + icon('right', 'chev') + '</button>';
}

/** Guruh sarlavhasi (masalan Komunal): a'zolarining oylik o'rtacha rejasi yig'indisi (so'mda) va "qo'shish" tugmasi. */
function groupHead(S, b) {
  const avg = sum(b.rows.map((it) => (sum(it.plan) / 12) * (it.cur === 'USD' ? S.rate : 1)));
  return '<div class="row plan-row grp"><span class="grow"><span class="nm">' + icon('folder') + esc(b.group) + '</span>'
    + '<span class="meta">' + b.rows.length + " ta qism · oyiga o'rtacha</span></span>"
    + '<span class="amt"><b>' + esc(money(avg, 'UZS')) + '</b></span>'
    + '<button type="button" class="icon-btn sm" data-act="plan-add" data-kind="exp" data-group="' + esc(b.group) + '" aria-label="' + esc(b.group) + ' ichiga qo\'shish">' + icon('plus') + '</button></div>';
}

export function render(R, S) {
  // oylik o'rtacha faqat doimiy toifalardan (bir oylik yozuvlar alohida blokda va o'rtachaga kirmaydi)
  const regInc = S.income.filter((it) => !isOneOff(it));
  const regExp = S.expense.filter((it) => !isOneOff(it));
  const avgOf = (items) => sum(items.map((it) => (sum(it.plan) / 12) * (it.cur === 'USD' ? R.rate : 1)));
  const avgInc = avgOf(regInc);
  const avgExp = avgOf(regExp) + sum(R.debtPay) / 12;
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
    + (regInc.length ? '<div class="list">' + regInc.map((it) => itemRow(it, 'inc')).join('') + '</div>' : emptyBox("Daromad manbasini qo'shing: maosh, frilans...")), { cls: 'c-6', i: 1 });
  const exp = card(head('Xarajat toifalari', '<button type="button" class="btn small" data-act="plan-add" data-kind="exp">' + icon('plus') + "Qo'shish</button>")
    + '<div class="list">' + blocks(regExp).map((b) => (b.group ? groupHead(S, b) + b.rows.map((it) => itemRow(it, 'exp', true)).join('') : itemRow(b.rows[0], 'exp'))).join('') + debtRow + '</div>'
    + (regExp.length ? '' : emptyBox("Xarajat toifasini qo'shing: oziq-ovqat, transport...")), { cls: 'c-6', i: 2 });
  return '<div class="grid">' + summary + inc + exp + oneOffOverview(S, 3) + '</div>';
}

// ------------------------------------------------------------------ tahrirlash oynasi
function monthsGrid(plan) {
  return '<div class="months-grid">' + plan.map((v, j) => '<label><span>' + MONTHS_SHORT[j] + '</span><input class="js-money" name="m' + j + '" type="text" inputmode="decimal" autocomplete="off" value="' + esc(inputVal(v)) + '"></label>').join('') + '</div>';
}

function openItem(kind, id, group0 = '') {
  const S = store.get();
  const list = kind === 'inc' ? S.income : S.expense;
  const it = id ? list.find((x) => x.id === id) : null;
  const isNew = !it;
  const plan = it ? it.plan.slice() : new Array(12).fill(0);
  const uniform = same(plan);
  const one = uniform ? plan[0] : sum(plan) / 12;
  const mode0 = uniform ? 'one' : 'months';
  const title = isNew ? (kind === 'inc' ? 'Yangi daromad manbai' : group0 ? 'Yangi qism: ' + group0 : 'Yangi xarajat toifasi') : it.name;
  const groups = groupNames(S.expense);
  const body = fld.text('name', 'Nomi', it ? it.name : '', { ph: kind === 'inc' ? 'Masalan: Maosh' : group0 ? 'Masalan: Internet' : 'Masalan: Oziq-ovqat' })
    + (kind === 'exp'
      ? fld.text('group', 'Guruh (ixtiyoriy)', it ? it.group || '' : group0, { max: 30, ph: 'Masalan: Komunal', list: 'dl-groups', hint: "Bir guruhdagi toifalar ro'yxatda birga turadi (masalan, Komunal ichida Suv, Gaz, Svet). Guruhsiz qoldirsangiz, toifa yakka turadi." }) + fld.datalist('dl-groups', groups)
      : '')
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
      const nLed = kind === 'exp' ? (S.ledger || []).filter((e) => e.cat === id).length : 0;
      store.mutate((st) => {
        const l = kind === 'inc' ? st.income : st.expense;
        l.splice(l.findIndex((x) => x.id === id), 1);
      });
      toast("O'chirildi: " + it.name + (nLed ? ". Varaqdagi " + nLed + " ta yozuv endi hisobga olinmaydi" : ''), { ms: nLed ? 9000 : 0, action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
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
      // guruh nomi: mavjud guruh bilan katta-kichik harf farqsiz mos kelsa, o'sha nom olinadi (takror guruh paydo bo'lmasin)
      let group = kind === 'exp' ? formVal(fd, 'group').slice(0, 30) : '';
      if (group) group = groups.find((g) => g.toLowerCase() === group.toLowerCase()) || group;
      const snap = store.snapshot();
      store.mutate((st) => {
        const l = kind === 'inc' ? st.income : st.expense;
        if (isNew) {
          const o = { id: uid(kind === 'inc' ? 'd' : 'x'), name, cur, plan: arr, act: new Array(12).fill(null) };
          if (group) o.group = group;
          l.push(o);
        } else {
          const t = l.find((x) => x.id === id);
          t.name = name;
          t.cur = cur;
          t.plan = arr;
          if (kind === 'exp') {
            if (group) t.group = group; else delete t.group;
            (st.ledger || []).forEach((e) => { if (e.cat === id) e.catName = name; }); // varaqdagi nom ham yangilanadi
          }
        }
      });
      toast(isNew ? "Qo'shildi: " + name : 'Saqlandi: ' + name, { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

export const actions = {
  'plan-edit'(el) { openItem(el.dataset.kind, el.dataset.id); },
  'plan-add'(el) { openItem(el.dataset.kind, null, el.dataset.group || ''); },
};
