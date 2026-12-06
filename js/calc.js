// calc.js - butun hisob-kitob (sof funksiyalar, DOM yo'q). Excel faylidagi mantiq bilan bir xil natija beradi.
//
// Qoidalar:
//  * Oylar "yopiq" (closedThrough gacha) yoki "ochiq" bo'ladi.
//  * Yopiq oy: har bir qator = haqiqiy summa (kiritilgan bo'lsa), aks holda reja.
//  * Ochiq oy: har bir qator = max(hozirgacha kiritilgan haqiqiy summa, reja x (1 + senariy foizi)).
//  * Qarz to'lovlari "Qarzlar" jadvalidan avtomatik olinadi va senariyga bog'liq emas. Qarz bo'yicha oyda haqiqiy to'lov
//    kiritilgan bo'lsa (loan.paid), jadvaldagi to'lov o'rniga shu summa olinadi va qoldiq shunga qarab o'zgaradi.
//  * Oy oxiridagi haqiqiy jamg'arma kiritilgan bo'lsa (savAct), jamg'arma hisobi shu summadan davom etadi.
//  * Hamma ichki hisob so'mda; ko'rsatishda fK (so'm -> $) ga ko'paytiriladi.
import { money, parseISO, addMonths, shortName } from './format.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const N = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
const enteredOf = (arr, j) => {
  const a = arr ? arr[j] : null;
  return typeof a === 'number' && isFinite(a) ? a : null;
};
const range12 = (fn) => Array.from({ length: 12 }, (_, j) => fn(j));
const sum = (a) => a.reduce((t, x) => t + x, 0);

/** Qarz to'liq to'lanishi uchun kerakli oylar soni (B - qoldiq, r - oylik foiz, P - oylik to'lov). */
export function nper(B, r, P) {
  if (!(B > 0)) return 0;
  if (!(P > 0)) return null;
  if (r === 0) return Math.ceil(B / P - 1e-9);
  if (P <= B * r) return null;
  return Math.ceil(-Math.log(1 - (r * B) / P) / Math.log(1 + r) - 1e-9);
}

export function compute(S, o = {}) {
  const ui = S.ui || {};
  const m0 = clamp(Math.round(N(o.month != null ? o.month : ui.month)), 0, 11);
  const m = m0 + 1;
  const cur = (o.cur != null ? o.cur : ui.cur) === 'USD' ? 'USD' : 'UZS';
  const isUSD = cur === 'USD';
  const scnIdx = clamp(Math.round(N(o.scn != null ? o.scn : ui.scn)), 0, S.scenarios.length - 1);
  const scn = S.scenarios[scnIdx];
  const si = N(scn.si);
  const se = N(scn.se);
  const rate = Math.max(1, N(S.rate));
  const fK = isUSD ? 1 / rate : 1;
  const cfOf = (c) => (c === 'USD' ? rate : 1);
  const closedN = clamp(Math.round(N(S.closedThrough)), 0, 12);
  const closed = range12((j) => j < closedN);
  const year = S.year;
  const thr = S.thr;

  // ---------------------------------------------------------------- qarzlar
  // Har oy: to'lov = kiritilgan haqiqiy to'lov (bo'lsa), bo'lmasa jadvaldagi oylik to'lov; ikkalasi ham
  // "qoldiq + shu oy foizi" dan oshmaydi. due - jadvaldagi to'lov, entered - kiritilgan (yoki null).
  const loans = S.loans.map((L) => {
    const f = cfOf(L.cur);
    const r = N(L.rate) / 12;
    const P = N(L.pay);
    const start = N(L.bal);
    const pay = [];
    const bal = [];
    const due = [];
    const entered = [];
    let prev = start;
    for (let j = 0; j < 12; j++) {
      const owed = prev * (1 + r);
      const a = enteredOf(L.paid, j);
      const p = prev <= 0 ? 0 : Math.min(a != null ? a : P, owed);
      const b = Math.max(0, owed - p);
      due.push(prev <= 0 ? 0 : Math.min(P, owed));
      entered.push(a);
      pay.push(p);
      bal.push(b);
      prev = b;
    }
    return {
      id: L.id, name: L.name, cur: L.cur, f, start, rate: N(L.rate), payMonthly: P, pay, bal, due, entered,
      total: Math.max(N(L.total), start),
      payoff0: nper(start, r, P),
      payoffNow: nper(bal[m0], r, P),
      interest: sum(pay) - (start - bal[11]),
    };
  });
  const debtPay = range12((j) => sum(loans.map((L) => L.pay[j] * L.f)));
  const debtBal = range12((j) => sum(loans.map((L) => L.bal[j] * L.f)));

  // ---------------------------------------------------------------- qatorlar (so'mda)
  const norm = (it, kind) => {
    const f = cfOf(it.cur);
    return {
      id: it.id, name: it.name, cur: it.cur, f, kind, auto: false, group: kind === 'exp' && it.group ? it.group : '',
      month: typeof it.month === 'number' ? it.month : null, // bir oylik toifa bo'lsa, shu oy (0-11)
      plan: range12((j) => N(it.plan && it.plan[j]) * f),
      act: range12((j) => {
        const a = enteredOf(it.act, j);
        return a == null ? null : a * f;
      }),
    };
  };
  const incItems = S.income.map((it) => norm(it, 'inc'));
  const expItems = S.expense.map((it) => norm(it, 'exp'));
  const debtItem = {
    id: 'debt', name: "Qarz to'lovlari", cur: 'UZS', f: 1, kind: 'debt', auto: true, group: '', month: null,
    plan: debtPay.slice(),
    act: range12((j) => enteredOf(S.debtAct, j)),
  };
  const allExp = expItems.concat([debtItem]);

  const eff = (it, j, s) => {
    const p = it.plan[j];
    const a = it.act[j];
    if (closed[j]) return a != null ? a : p;
    return Math.max(a != null ? a : 0, p * (1 + (it.kind === 'debt' ? 0 : s)));
  };
  const sumEff = (items, s) => range12((j) => sum(items.map((it) => eff(it, j, s))));
  const sumPlan = (items) => range12((j) => sum(items.map((it) => it.plan[j])));
  const sumAct = (items) => range12((j) => sum(items.map((it) => it.act[j] || 0)));
  const anyAct = (items) => range12((j) => items.some((it) => it.act[j] != null));

  const incS = sumEff(incItems, si);
  const incB = sumEff(incItems, 0);
  const expS = sumEff(allExp, se);
  const expB = sumEff(allExp, 0);
  const netS = range12((j) => incS[j] - expS[j]);
  const netB = range12((j) => incB[j] - expB[j]);
  const planInc = sumPlan(incItems);
  const planExp = sumPlan(allExp);
  const actInc = sumAct(incItems);
  const actExp = sumAct(allExp);
  const hasActInc = anyAct(incItems);
  const hasActExp = anyAct(allExp);

  // ---------------------------------------------------------------- jamg'arma
  // Oy oxiridagi jamg'arma = oy boshidagi + oy qoldig'i + depozit foizi. Agar foydalanuvchi o'sha oy oxiridagi
  // haqiqiy jamg'armani kiritgan bo'lsa (savAct), hisob shu summadan davom etadi.
  const dep = N(S.deposit) / 12;
  const savings = (net) => {
    let open = N(S.savingsStart);
    return net.map((n, j) => {
      const a = enteredOf(S.savAct, j);
      const c = a != null ? a : open + n + open * dep;
      open = c;
      return c;
    });
  };
  const savB = savings(netB);
  const sav = savings(netS);

  // ---------------------------------------------------------------- tanlangan oy
  const mkRow = (it, s) => {
    const p = it.plan[m0];
    const a = it.act[m0];
    return {
      id: it.id, name: it.name, cur: it.cur, auto: it.auto, kind: it.kind, group: it.group, month: it.month,
      plan: p, act: a, eff: eff(it, m0, s), fromPlan: closed[m0] && a == null && p > 0,
      over: a != null && p > 0 ? a / p - 1 : null,
    };
  };
  const rowsInc = incItems.map((it) => mkRow(it, si));
  const rowsExp = allExp.map((it) => mkRow(it, se));

  const incM = incS[m0];
  const expM = expS[m0];
  const netM = incM - expM;
  const rateM = incM > 0 ? netM / incM : 0;
  const debtM = eff(debtItem, m0, 0);
  const dsr = incM > 0 ? debtM / incM : 0;

  // xarajat taqsimoti (diagramma): guruh (masalan Komunal) bitta bo'lak bo'ladi; eng katta 6 ta + "Boshqa"
  const totE = sum(rowsExp.map((r) => r.eff));
  const parts = [];
  const gAt = new Map();
  rowsExp.forEach((r) => {
    if (!r.group) { parts.push({ id: r.id, name: r.name, eff: r.eff }); return; }
    if (!gAt.has(r.group)) { gAt.set(r.group, parts.length); parts.push({ id: 'g:' + r.group, name: r.group, eff: 0 }); }
    parts[gAt.get(r.group)].eff += r.eff;
  });
  const order = parts.map((p, i) => i).sort((a, b) => parts[b].eff - parts[a].eff || a - b).slice(0, 6);
  const donut = order.filter((i) => parts[i].eff > 0).map((i) => ({
    id: parts[i].id, name: parts[i].name, value: parts[i].eff,
    share: totE > 0 ? parts[i].eff / totE : 0,
    label: shortName(parts[i].name, 15) + ' · ' + Math.round((parts[i].eff / totE) * 100) + '%',
  }));
  const other = Math.max(0, totE - sum(donut.map((d) => d.value)));
  if (other > 0.5) {
    donut.push({ id: 'other', name: 'Boshqa', value: other, share: other / totE, label: 'Boshqa · ' + Math.round((other / totE) * 100) + '%' });
  }

  // ---------------------------------------------------------------- prognoz parametrlari
  const openIdx = range12((j) => j).filter((j) => !closed[j]);
  const nF = openIdx.length;
  const baseNetF = sum(openIdx.map((j) => netB[j]));
  const scnNetF = sum(openIdx.map((j) => netS[j]));
  const ratio = baseNetF > 0 ? Math.max(0, scnNetF / baseNetF) : 1;
  const avgNetF = nF > 0 ? scnNetF / nF : sum(netS) / 12;
  // zaxira maqsadi uchun o'rtacha oylik xarajat: bir oylik xarajatlar (faqat bitta oyga xos) o'rtachaga kirmaydi
  const avgPlanExp = sum(allExp.filter((it) => it.month == null).map((it) => sum(it.plan))) / 12;

  // ---------------------------------------------------------------- maqsadlar
  const goals = S.goals.map((g) => {
    const f = cfOf(g.cur);
    const target = g.reserve ? N(S.reserveMonths) * avgPlanExp : N(g.target) * f;
    const dl = parseISO(g.deadline);
    const current = N(g.current) * f;
    const hissa = N(g.hissa) * f;
    const out = { id: g.id, name: g.name, cur: g.cur, reserve: !!g.reserve, deadline: g.deadline, target, current, hissa, active: target > 0 };
    if (!out.active) return Object.assign(out, { mdl: 0, prog: 0, rem: 0, K: null, L: null, status: 'off', late: null, needed: 0, eta: null });
    const mdl = dl ? Math.max(0, (dl.y - year) * 12 + dl.m - m) : 0;
    const prog = Math.min(1, current / target);
    const rem = Math.max(0, target - current);
    const K = rem <= 0 ? 0 : hissa > 0 ? Math.ceil(rem / hissa - 1e-9) : null;
    const L = rem <= 0 ? 0 : hissa > 0 && ratio > 0 ? Math.ceil(rem / (hissa * ratio) - 1e-9) : null;
    let status;
    if (rem <= 0) status = 'done';
    else if (hissa <= 0) status = 'nohissa';
    else if (L == null) status = 'stuck';
    else status = L > mdl ? 'late' : 'ontime';
    return Object.assign(out, {
      mdl, prog, rem, K, L, status,
      late: L != null ? Math.max(0, L - mdl) : null,
      needed: rem <= 0 ? 0 : rem / Math.max(1, mdl),
      eta: rem <= 0 ? null : L != null && L <= 600 ? addMonths(year, m, L) : null,
    });
  });
  const activeGoals = goals.filter((g) => g.active);
  const sumHissa = sum(activeGoals.map((g) => g.hissa));

  // ---------------------------------------------------------------- ogohlantirishlar
  const alerts = [];
  const add = (type, code, text, href) => alerts.push({ type, code, text, href });
  const mon = (x) => money(x * fK, cur);
  if (incM > 0 && rateM < thr.sav) {
    add(rateM < 0 ? 'danger' : 'warn', 'rate',
      "Jamg'arma darajasi " + Math.round(rateM * 100) + '% — kamida ' + Math.round(thr.sav * 100) + "% bo'lishi kerak", '#/oy');
  }
  if (incM > 0 && dsr > thr.debt) {
    add('danger', 'dsr', 'Qarz yuki ' + Math.round(dsr * 100) + '% — ' + Math.round(thr.debt * 100) + '% dan oshmasligi kerak', '#/qarz');
  }
  if (sumHissa > 0 && sumHissa > avgNetF) {
    add('warn', 'hissa', 'Maqsadlarga oylik hissa (' + mon(sumHissa) + ') qoldiqdan (' + mon(Math.max(0, avgNetF)) + ') oshib ketdi', '#/maqsad');
  }
  rowsExp.forEach((r) => {
    if (r.act != null && r.plan > 0 && r.over > thr.over) {
      add('danger', 'over:' + r.id, r.name + ': byudjetdan ' + Math.round(r.over * 100) + '% oshdi', '#/oy');
    }
  });
  activeGoals.forEach((g) => {
    if (g.status === 'late') add('warn', 'late:' + g.id, g.name + ': muddatdan ' + g.late + ' oy kechikadi', '#/maqsad');
    else if (g.status === 'stuck') add('warn', 'stuck:' + g.id, g.name + ": bu senariyda yetib bo'lmaydi", '#/maqsad');
  });
  const nodata = sum(planInc) + sum(actInc) + sum(planExp) + sum(actExp) === 0;
  if (nodata) {
    add('info', 'nodata', "Hali ma'lumot kiritilmagan: Reja bo'limiga daromad va xarajatlarni kiriting", '#/reja');
  } else if (alerts.length === 0) {
    add('ok', 'ok', "Hamma ko'rsatkichlar me'yorda");
  }
  const prio = { danger: 0, warn: 1, info: 2, ok: 3 };
  alerts.sort((a, b) => prio[a.type] - prio[b.type]);

  // ---------------------------------------------------------------- jamlar
  const scnRows = {
    inc: [sum(incB), sum(incS)],
    exp: [sum(expB), sum(expS)],
    net: [sum(netB), sum(netS)],
    sav: [savB[11], sav[11]],
  };
  const reserveGoal = goals.find((g) => g.reserve && g.active);
  const kpi = {
    rateM, dsr,
    savEnd: sav[11], savEndB: savB[11],
    debtBalM: debtBal[m0],
    reserveHave: reserveGoal && avgPlanExp > 0 ? reserveGoal.current / avgPlanExp : null,
    reserveNeed: N(S.reserveMonths),
  };

  return {
    m0, m, year, cur, isUSD, rate, fK, scnIdx, scn, si, se, closedN, closed, thr,
    loans, debtPay, debtBal,
    incS, incB, expS, expB, netS, netB, planInc, planExp, actInc, actExp, hasActInc, hasActExp,
    sav, savB,
    rowsInc, rowsExp, donut,
    incM, expM, netM, rateM, debtM, dsr, debtBalM: debtBal[m0],
    nF, baseNetF, scnNetF, ratio, avgNetF, avgPlanExp, sumHissa,
    goals, alerts, scnRows, nodata, kpi,
    isClosed: closed[m0],
    planIncM: planInc[m0], planExpM: planExp[m0], actIncM: actInc[m0], actExpM: actExp[m0],
    hasActIncM: hasActInc[m0], hasActExpM: hasActExp[m0],
  };
}

/** "Agar..." jumlasi uchun matn. */
export function scenarioSentence(R) {
  const { si, se, scn } = R;
  const p = (x) => Math.round(Math.abs(x) * 100);
  const bits = [];
  if (si) bits.push('daromad ' + p(si) + '% ' + (si > 0 ? 'oshsa' : 'kamaysa'));
  if (se) bits.push('xarajat ' + p(se) + '% ' + (se > 0 ? 'oshsa' : 'kamaysa'));
  if (!bits.length) return '"' + scn.name + '" senariyida o\'zgarish yo\'q: hammasi reja bo\'yicha.';
  const d = R.scnRows.sav[1] - R.scnRows.sav[0];
  const f = R.fK;
  const w = d >= 0 ? "ko'p" : 'kam';
  return 'Agar ' + bits.join(' va ') + ", yil oxirida jamg'arma " + money(R.scnRows.sav[1] * f, R.cur) + " bo'ladi — asosiy rejadan " + money(Math.abs(d) * f, R.cur) + ' ' + w + '.';
}
