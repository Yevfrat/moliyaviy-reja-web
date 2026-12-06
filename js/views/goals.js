// views/goals.js - Maqsadlar: jamg'arma holati va har bir maqsad (progress, taxminiy sana, kerakli hissa)
import { esc, MONTHS, MONTHS_SHORT, money, parseNum, monthsText, deadlineLabel, parseISO, toISO, inputVal } from '../format.js';
import { uid } from '../defaults.js';
import { compute } from '../calc.js';
import { withLedger } from '../ledger.js';
import { ringSVG } from '../charts.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { mk, ck, chip, statusChip, card, head, bigMoney, emptyBox } from './shared.js';

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");

/** Oy oxiridagi jamg'arma: yashil - siz kiritgan haqiqiy summa, xira - hisob-kitob (prognoz). Oyni bossangiz, summa kiritiladi. */
function savGrid(R, S) {
  const cells = MONTHS_SHORT.map((n, j) => {
    const ent = typeof S.savAct[j] === 'number';
    const label = MONTHS[j] + ': ' + (ent ? 'kiritilgan haqiqiy jamg\'arma ' : 'hisob-kitob bo\'yicha jamg\'arma ') + mk(R, R.sav[j]);
    return '<button type="button" class="pcell ' + (ent ? 'paid' : 'sched') + (j === R.m0 ? ' cur' : '') + '" data-act="sav-edit" data-m="' + j + '" aria-label="' + esc(label) + '">'
      + '<b>' + esc(n) + '</b><span>' + (ent ? icon('check') : '') + esc(ck(R, R.sav[j])) + '</span></button>';
  }).join('');
  return '<div class="paygrid" role="group" aria-label="Oy oxiridagi jamg\'arma">' + cells + '</div>'
    + '<p class="hint">Oyni bosib, shu oy oxiridagi haqiqiy jamg\'armani kiriting. Yashil: siz kiritgan summa. Xira: hisob-kitob.</p>';
}

function goalCard(R, g, i) {
  if (!g.active) {
    return card('<div class="g-top"><div class="g-info"><h3>' + esc(g.name) + '</h3><p class="sub">Maqsad summasi hisoblanmadi. '
      + (g.reserve ? "Avval Reja bo'limida xarajatlarni kiriting." : 'Maqsad summasini kiriting.') + '</p></div></div>'
      + '<div class="card-actions"><button type="button" class="btn ghost small" data-act="goal-edit" data-id="' + esc(g.id) + '">' + icon('edit') + 'Tahrirlash</button></div>', { cls: 'c-6 goal off', i });
  }
  let eta;
  if (g.status === 'done') eta = ['Bajarildi', "maqsadga erishdingiz"];
  else if (g.eta) eta = [MONTHS[g.eta.m0] + ' ' + g.eta.y, g.status === 'late' ? g.late + ' oy kechikadi' : 'muddatida'];
  else eta = ['—', g.status === 'nohissa' ? "oylik hissa yo'q" : "bu senariyda yetib bo'lmaydi"];
  const etaCls = g.status === 'late' || g.status === 'stuck' ? 'neg' : g.status === 'done' || g.status === 'ontime' ? 'pos' : '';
  const needTxt = g.rem > 0 ? 'kerak: ' + ck(R, g.needed) : '';
  const hissaCls = g.rem > 0 && g.hissa < g.needed - 1 ? 'neg' : '';
  return card('<div class="g-top">' + ringSVG(g.prog, { size: 64, thick: 7, color: 'var(--goal)', text: Math.round(g.prog * 100) + '%' })
    + '<div class="g-info"><h3>' + esc(g.name) + '</h3><p class="sub"><b>' + esc(ck(R, g.current)) + '</b> / ' + esc(ck(R, g.target)) + '</p></div>' + statusChip(g.status) + '</div>'
    + '<div class="g-facts">'
    + '<div><span class="lbl">Muddat</span><b>' + esc(deadlineLabel(g.deadline)) + '</b><small>' + (g.mdl > 0 ? esc(monthsText(g.mdl)) + ' qoldi' : "muddat o'tgan") + '</small></div>'
    + '<div><span class="lbl">Taxminan</span><b class="' + etaCls + '">' + esc(eta[0]) + '</b><small>' + esc(eta[1]) + '</small></div>'
    + '<div><span class="lbl">Oylik hissa</span><b>' + esc(ck(R, g.hissa)) + '</b><small class="' + hissaCls + '">' + esc(needTxt) + '</small></div>'
    + '<div><span class="lbl">Qolgan summa</span><b>' + esc(ck(R, g.rem)) + '</b><small>' + (g.rem > 0 ? 'jamg\'arilgan ' + esc(ck(R, g.current)) : "to'liq jamg'arilgan") + '</small></div></div>'
    + '<div class="card-actions"><button type="button" class="btn small" data-act="goal-deposit" data-id="' + esc(g.id) + '">' + icon('plus') + "Pul kiritish</button>"
    + '<button type="button" class="btn ghost small" data-act="goal-edit" data-id="' + esc(g.id) + '">' + icon('edit') + 'Tahrirlash</button></div>',
  { cls: 'c-6 goal', i });
}

export function render(R, S) {
  const sav = R.sav[R.m0];
  const hissaOk = R.sumHissa <= R.avgNetF + 0.5;
  const check = R.sumHissa > 0
    ? chip(hissaOk ? 'ok' : 'warn', hissaOk ? 'Hissa qoldiq ichida' : 'Hissa qoldiqdan oshib ketgan', hissaOk ? 'check' : 'alert')
    : chip('neutral', 'Oylik hissa kiritilmagan', 'info');
  const entered = typeof S.savAct[R.m0] === 'number';
  const summary = card('<div class="card-head"><div><h3>Jamg\'arma</h3><p class="sub">' + esc(MONTHS[R.m0]) + (entered ? ' oxiridagi haqiqiy summa' : ' oxirida (depozit foizi bilan)') + '</p></div>' + check + '</div>'
    + bigMoney(R, sav, 'md') + '<p class="sub">' + (entered ? '<em class="tag ok">haqiqiy</em> ' : '') + 'Yil boshida: <b>' + esc(mk(R, S.savingsStart)) + '</b> · yil oxirida: <b>' + esc(mk(R, R.sav[11])) + '</b></p>'
    + '<div class="stats2"><div><span class="lbl">Maqsadlarga oylik hissa</span><b>' + esc(mk(R, R.sumHissa)) + '</b></div>'
    + '<div><span class="lbl">Oylik qoldiq (prognoz)</span><b class="' + (R.avgNetF < 0 ? 'neg' : '') + '">' + esc(mk(R, R.avgNetF)) + '</b></div></div>'
    + savGrid(R, S)
    + '<div class="card-actions"><button type="button" class="btn primary small" data-act="sav-edit" data-m="' + R.m0 + '">' + icon('plus') + "Haqiqiy summani kiritish</button>"
    + '<button type="button" class="btn ghost small" data-act="sav-start">' + icon('edit') + "Boshlang'ich summa</button></div>", { cls: 'c-12', i: 0 });
  const list = R.goals.map((g, k) => goalCard(R, g, k + 1)).join('');
  return '<div class="grid">' + summary
    + '<div class="c-12 sec-head"><h2>Maqsadlarim</h2><button type="button" class="btn small" data-act="goal-add">' + icon('plus') + "Maqsad qo'shish</button></div>"
    + (list || '<div class="c-12">' + emptyBox("Hali maqsad yo'q. Masalan: mashina, uy, safar.") + '</div>') + '</div>';
}

// ------------------------------------------------------------------ oynalar
function deadlineFields(S, iso) {
  const p = parseISO(iso) || { y: S.year + 1, m: 12 };
  const years = [];
  const y0 = Math.min(S.year, p.y);
  for (let y = y0; y <= Math.max(S.year + 40, p.y); y++) years.push([y, String(y)]);
  return '<div class="row2">' + fld.select('dm', 'Muddat: oy', MONTHS.map((n, k) => [k + 1, n]), p.m) + fld.select('dy', 'Muddat: yil', years, p.y) + '</div>';
}

function openGoal(id) {
  const S = store.get();
  const g = id ? S.goals.find((x) => x.id === id) : null;
  const isNew = !g;
  const reserve = !!(g && g.reserve);
  const cur = g ? g.cur : 'UZS';
  const body = fld.text('name', 'Maqsad nomi', g ? g.name : '', { ph: 'Masalan: Mashina' })
    + fld.select('cur', 'Valyuta', [['UZS', "so'm (UZS)"], ['USD', 'dollar (USD)']], cur)
    + (reserve
      ? fld.money('rm', 'Zaxira: necha oylik xarajat', S.reserveMonths, { unit: 'oy', hint: "Maqsad summasi = shu oylar x o'rtacha oylik xarajat rejasi (avtomatik)." })
      : fld.money('target', 'Maqsad summasi', g ? g.target : '', { unit: curUnit(cur), ph: '0' }))
    + deadlineFields(S, g ? g.deadline : null)
    + fld.money('current', 'Hozirgi jamg\'arilgan summa', g ? g.current : '', { unit: curUnit(cur), ph: '0' })
    + fld.money('hissa', 'Oylik hissa', g ? g.hissa : '', { unit: curUnit(cur), ph: '0', hint: 'Har oy shu maqsad uchun qancha ajratasiz?' });
  openSheet({
    title: isNew ? 'Yangi maqsad' : g.name,
    body,
    focus: isNew ? '#f-name' : null,
    danger: isNew || reserve ? null : { label: "O'chirish", onClick() {
      const snap = store.snapshot();
      store.mutate((st) => { st.goals.splice(st.goals.findIndex((x) => x.id === id), 1); });
      toast("O'chirildi: " + g.name, { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } },
    onChange(e, api) {
      if (e.target.name === 'cur') {
        const u = formVal(new FormData(api.root().querySelector('form')), 'cur') === 'USD' ? '$' : "so'm";
        api.root().querySelectorAll('.inp .u').forEach((el) => { if (el.textContent === '$' || el.textContent === "so'm") el.textContent = u; });
      }
    },
    onSubmit(fd, api) {
      const name = formVal(fd, 'name');
      if (!name) return api.error('Maqsad nomini yozing.', 'name');
      const c = formVal(fd, 'cur') === 'USD' ? 'USD' : 'UZS';
      let target = null;
      let rm = null;
      if (reserve) {
        rm = parseNum(formVal(fd, 'rm'));
        if (rm == null || rm < 0 || rm > 60) return api.error('Oylar sonini 0 dan 60 gacha kiriting.', 'rm');
      } else {
        target = parseNum(formVal(fd, 'target'));
        if (target == null || target <= 0) return api.error('Maqsad summasini kiriting (0 dan katta).', 'target');
      }
      const cu = parseNum(formVal(fd, 'current'));
      const hi = parseNum(formVal(fd, 'hissa'));
      if ((formVal(fd, 'current') !== '' && (cu == null || cu < 0))) return api.error("Hozirgi summani to'g'ri kiriting.", 'current');
      if ((formVal(fd, 'hissa') !== '' && (hi == null || hi < 0))) return api.error("Oylik hissani to'g'ri kiriting.", 'hissa');
      const deadline = toISO(+formVal(fd, 'dy'), +formVal(fd, 'dm'));
      const snap = store.snapshot();
      store.mutate((st) => {
        if (isNew) st.goals.push({ id: uid('g'), name, cur: c, target, deadline, current: cu || 0, hissa: hi || 0, reserve: false });
        else {
          const t = st.goals.find((x) => x.id === id);
          Object.assign(t, { name, cur: c, deadline, current: cu || 0, hissa: hi || 0 });
          if (!reserve) t.target = target;
        }
        if (reserve) st.reserveMonths = rm;
      });
      toast(isNew ? "Maqsad qo'shildi: " + name : 'Saqlandi: ' + name, { action: isNew ? { label: 'Qaytarish', fn: () => store.replace(snap) } : null });
      return true;
    },
  });
}

/** Maqsadga pul kiritish: qo'shish, chiqarish yoki jami jamg'arilgan summani o'zgartirish. */
function openDeposit(id) {
  const S = store.get();
  const g = S.goals.find((x) => x.id === id);
  if (!g) return;
  const rg = compute(withLedger(S)).goals.find((x) => x.id === id);
  const cf = g.cur === 'USD' ? Math.max(1, +S.rate || 1) : 1;
  const target = rg && rg.active ? rg.target / cf : null;
  const note = '<p class="sheet-note">' + (target != null ? 'Maqsad: <b>' + esc(money(target, g.cur)) + '</b> · ' : '') + 'jamg\'arilgan: <b>' + esc(money(g.current, g.cur)) + '</b>'
    + (target != null ? ' · qolgan: <b>' + esc(money(Math.max(0, target - g.current), g.cur)) + '</b>' : '') + '</p>';
  openSheet({
    title: 'Pul kiritish · ' + g.name,
    body: note
      + fld.seg('mode', [['add', "Qo'shish"], ['sub', 'Chiqarish'], ['set', 'Jami summa']], 'add', 'Qanday kiritasiz?')
      + fld.money('amount', 'Summa', '', { unit: curUnit(g.cur), ph: '0' })
      + '<p class="hint">Qo\'shish: yangi tushgan pul. Chiqarish: ishlatilgan pul. Jami summa: hozirgi jamg\'arilgan summani to\'g\'ridan-to\'g\'ri o\'zgartirish.</p>',
    submit: 'Saqlash',
    focus: '#f-amount',
    onChange(e, api) {
      if (e.target.name !== 'mode') return;
      const inp = api.root().querySelector('#f-amount');
      inp.value = e.target.value === 'set' ? inputVal(g.current) : '';
      inp.focus();
      inp.select();
    },
    onSubmit(fd, api) {
      const mode = formVal(fd, 'mode');
      const v = parseNum(formVal(fd, 'amount'));
      if (v == null || v < 0 || (mode !== 'set' && v <= 0)) return api.error(mode === 'set' ? "Summani to'g'ri kiriting (0 yoki undan katta)." : 'Summani kiriting (0 dan katta).', 'amount');
      if (v > 1e12) return api.error('Summa juda katta.', 'amount');
      if (mode === 'sub' && v > g.current + 1e-9) return api.error("Jamg'arilgan summadan (" + money(g.current, g.cur) + ") ko'p chiqarib bo'lmaydi.", 'amount');
      const next = mode === 'add' ? g.current + v : mode === 'sub' ? g.current - v : v;
      const snap = store.snapshot();
      store.mutate((st) => { st.goals.find((x) => x.id === id).current = Math.round(next * 100) / 100; });
      toast((mode === 'add' ? "Qo'shildi: " + g.name + ' +' + money(v, g.cur) : mode === 'sub' ? 'Chiqarildi: ' + g.name + ' −' + money(v, g.cur) : 'Saqlandi: ' + g.name + ' — ' + money(v, g.cur)),
        { kind: 'ok', action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

/** Oy oxiridagi haqiqiy jamg'armani kiritish (yoki hisob-kitobga qaytarish). Keyingi oylar hisobi shu summadan davom etadi. */
function openSavAct(m0) {
  const S = store.get();
  // oy oxiridagi hisob-kitob bo'yicha jamg'arma (shu oyga kiritilgan haqiqiy summasiz)
  const calcAt = (j) => compute(withLedger(Object.assign({}, S, { savAct: S.savAct.map((v, k) => (k === j ? null : v)) }))).sav[j];
  const have = (j) => (typeof S.savAct[j] === 'number' ? S.savAct[j] : null);
  const noteOf = (j) => 'Hisob-kitob bo\'yicha: ' + money(calcAt(j), 'UZS') + (have(j) != null ? " · kiritilgan: " + money(have(j), 'UZS') : ' · hali kiritilmagan');
  openSheet({
    title: "Haqiqiy jamg'arma",
    body: '<p class="sheet-note" id="sav-note">' + esc(noteOf(m0)) + '</p>'
      + fld.select('month', 'Qaysi oy oxirida', MONTHS.map((n, j) => [String(j), n + ' ' + S.year]), String(m0))
      + fld.money('amount', "Haqiqiy jamg'arma", have(m0) != null ? have(m0) : '', { unit: "so'm", ph: inputVal(calcAt(m0)) || '0' })
      + '<div class="quick-names"><button type="button" class="chip-btn" id="sav-calc" data-sheet-act="calc">Hisobdagidek: ' + esc(money(calcAt(m0), 'UZS')) + '</button></div>'
      + "<p class=\"hint\">Bank hisobi, omonat va naqd pulingiz jami qancha ekanini yozing. Keyingi oylar shu summadan davom etadi. Bo'sh qoldirsangiz, hisob-kitob ishlatiladi.</p>",
    submit: 'Saqlash',
    focus: '#f-amount',
    onChange(e, api) {
      if (e.target.name !== 'month') return;
      const j = parseInt(e.target.value, 10);
      const root = api.root();
      root.querySelector('#sav-note').textContent = noteOf(j);
      root.querySelector('#sav-calc').textContent = 'Hisobdagidek: ' + money(calcAt(j), 'UZS');
      const inp = root.querySelector('#f-amount');
      inp.value = have(j) != null ? inputVal(have(j)) : '';
      inp.placeholder = inputVal(calcAt(j)) || '0';
    },
    onAct(act, el, api) {
      if (act !== 'calc') return;
      const root = api.root();
      const j = parseInt(root.querySelector('#f-month').value, 10);
      const inp = root.querySelector('#f-amount');
      inp.value = inputVal(Math.max(0, Math.round(calcAt(j))));
      inp.focus();
      inp.select();
    },
    onSubmit(fd, api) {
      const j = parseInt(formVal(fd, 'month'), 10);
      if (!(j >= 0 && j <= 11)) return api.error('Oyni tanlang.', 'month');
      const raw = formVal(fd, 'amount');
      let v = null;
      if (raw !== '') {
        v = parseNum(raw);
        if (v == null || v < 0) return api.error("Summani to'g'ri kiriting (0 yoki undan katta).", 'amount');
        if (v > 1e13) return api.error('Summa juda katta.', 'amount');
      }
      const snap = store.snapshot();
      store.mutate((st) => {
        if (!Array.isArray(st.savAct) || st.savAct.length !== 12) st.savAct = new Array(12).fill(null);
        st.savAct[j] = v;
      });
      toast(v == null ? "Kiritilgan jamg'arma o'chirildi: " + MONTHS[j] : "Jamg'arma saqlandi: " + MONTHS[j] + ' — ' + money(v, 'UZS'),
        { kind: 'ok', action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

/** Yil boshidagi jamg'arma (hamma oylar hisobi shundan boshlanadi). */
function openSavStart() {
  const S = store.get();
  openSheet({
    title: S.year + "-yil boshidagi jamg'arma",
    body: fld.money('start', "Yil boshidagi jamg'arma", S.savingsStart, { unit: "so'm", ph: '0',
      hint: "Yil boshida omonatda yoki qo'lda turgan umumiy pul. O'zgartirsangiz, hamma oylar qayta hisoblanadi (haqiqiy summa kiritilgan oylardan keyingisi bundan mustasno)." }),
    submit: 'Saqlash',
    focus: '#f-start',
    onSubmit(fd, api) {
      const raw = formVal(fd, 'start');
      const v = raw === '' ? 0 : parseNum(raw);
      if (v == null || v < 0) return api.error("Summani to'g'ri kiriting (0 yoki undan katta).", 'start');
      if (v > 1e13) return api.error('Summa juda katta.', 'start');
      const snap = store.snapshot();
      store.mutate((st) => { st.savingsStart = v; });
      toast("Boshlang'ich jamg'arma saqlandi: " + money(v, 'UZS'), { kind: 'ok', action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

export const actions = {
  'goal-add'() { openGoal(null); },
  'goal-edit'(el) { openGoal(el.dataset.id); },
  'goal-deposit'(el) { openDeposit(el.dataset.id); },
  'sav-edit'(el) { openSavAct(+el.dataset.m); },
  'sav-start'() { openSavStart(); },
};
