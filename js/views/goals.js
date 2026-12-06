// views/goals.js - Maqsadlar: jamg'arma holati va har bir maqsad (progress, taxminiy sana, kerakli hissa)
import { esc, MONTHS, money, parseNum, monthsText, deadlineLabel, parseISO, toISO } from '../format.js';
import { uid } from '../defaults.js';
import { ringSVG } from '../charts.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import { mk, ck, chip, statusChip, card, head, bigMoney, emptyBox } from './shared.js';

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");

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
    + '<div><span class="lbl">Oylik hissa</span><b>' + esc(ck(R, g.hissa)) + '</b><small class="' + hissaCls + '">' + esc(needTxt) + '</small></div></div>'
    + '<div class="card-actions"><button type="button" class="btn small" data-act="goal-deposit" data-id="' + esc(g.id) + '">' + icon('plus') + "Pul qo'shish</button>"
    + '<button type="button" class="btn ghost small" data-act="goal-edit" data-id="' + esc(g.id) + '">' + icon('edit') + 'Tahrirlash</button></div>',
  { cls: 'c-6 goal', i });
}

export function render(R, S) {
  const sav = R.sav[R.m0];
  const hissaOk = R.sumHissa <= R.avgNetF + 0.5;
  const check = R.sumHissa > 0
    ? chip(hissaOk ? 'ok' : 'warn', hissaOk ? 'Hissa qoldiq ichida' : 'Hissa qoldiqdan oshib ketgan', hissaOk ? 'check' : 'alert')
    : chip('neutral', 'Oylik hissa kiritilmagan', 'info');
  const summary = card('<div class="card-head"><div><h3>Jamg\'arma</h3><p class="sub">' + esc(MONTHS[R.m0]) + ' oxirida (depozit foizi bilan)</p></div>' + check + '</div>'
    + bigMoney(R, sav, 'md') + '<p class="sub">Yil oxirida: <b>' + esc(mk(R, R.sav[11])) + '</b></p>'
    + '<div class="stats2"><div><span class="lbl">Maqsadlarga oylik hissa</span><b>' + esc(mk(R, R.sumHissa)) + '</b></div>'
    + '<div><span class="lbl">Oylik qoldiq (prognoz)</span><b class="' + (R.avgNetF < 0 ? 'neg' : '') + '">' + esc(mk(R, R.avgNetF)) + '</b></div></div>', { cls: 'c-12', i: 0 });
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

function openDeposit(id) {
  const S = store.get();
  const g = S.goals.find((x) => x.id === id);
  if (!g) return;
  openSheet({
    title: "Pul qo'shish · " + g.name,
    body: '<p class="sheet-note">Hozirgi: <b>' + esc(money(g.current, g.cur)) + '</b></p>'
      + fld.money('amount', "Qo'shiladigan summa", '', { unit: curUnit(g.cur), ph: '0' }),
    submit: "Qo'shish",
    focus: '#f-amount',
    onSubmit(fd, api) {
      const v = parseNum(formVal(fd, 'amount'));
      if (v == null || v <= 0) return api.error('Summani kiriting (0 dan katta).', 'amount');
      const snap = store.snapshot();
      store.mutate((st) => { st.goals.find((x) => x.id === id).current += v; });
      toast("Qo'shildi: " + g.name + ' +' + money(v, g.cur), { kind: 'ok', action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
}

export const actions = {
  'goal-add'() { openGoal(null); },
  'goal-edit'(el) { openGoal(el.dataset.id); },
  'goal-deposit'(el) { openDeposit(el.dataset.id); },
};
