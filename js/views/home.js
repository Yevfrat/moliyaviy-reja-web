// views/home.js - Bosh sahifa: tanlangan oy xulosasi, ko'rsatkichlar, diagrammalar, "Agar..." senariylari
import { PALETTE, defer, barsSVG, lineSVG, donutSVG, sparkSVG } from '../charts.js';
import { esc, pct, MONTHS, MONTHS_SHORT, monthYear, addMonths } from '../format.js';
import { scenarioSentence } from '../calc.js';
import { icon, confirmSheet } from '../ui.js';
import { collapse } from '../group.js';
import * as store from '../store.js';
import { blankState } from '../defaults.js';
import { COL, mk, nm, ck, unit, chip, statusChip, card, head, bigMoney, pvaRow, emptyBox } from './shared.js';

const ALERT_ICON = { danger: 'alert', warn: 'alert', info: 'info', ok: 'check' };

function planLine(R, kind) {
  const inc = kind === 'inc';
  const eff = inc ? R.incM : R.expM;
  const plan = inc ? R.planIncM : R.planExpM;
  const act = inc ? R.actIncM : R.actExpM;
  const has = inc ? R.hasActIncM : R.hasActExpM;
  if (R.isClosed) {
    if (!(plan > 0)) return 'Reja kiritilmagan';
    const d = eff / plan - 1;
    if (Math.abs(d) < 0.005) return "Reja bo'yicha";
    const p = Math.round(Math.abs(d) * 100) + '% ';
    if (inc) return (d > 0 ? '▲ ' + p + 'rejadan yuqori' : '▼ ' + p + 'rejadan past');
    return d > 0 ? '▲ ' + p + 'rejadan oshdi' : '▼ ' + p + 'reja ichida';
  }
  if (has) return 'Hozircha: ' + ck(R, act) + ' · reja: ' + ck(R, plan);
  return 'Reja: ' + ck(R, plan);
}

function hero(R, S, i) {
  const tag = R.isClosed ? chip('on-dark', 'Yopilgan oy', 'lock') : chip('on-dark', 'Prognoz', 'sparkle');
  const scn = R.scnIdx !== 0 && !R.isClosed ? chip('on-dark', R.scn.name) : '';
  let rateTxt;
  if (R.nodata) rateTxt = "Reja bo'limiga daromad va xarajatlarni kiriting";
  else if (R.incM <= 0) rateTxt = 'Bu oyda daromad kiritilmagan';
  else if (R.netM < 0) rateTxt = 'Xarajat daromaddan ' + ck(R, -R.netM) + ' ko\'p';
  else rateTxt = 'Daromadning ' + pct(R.rateM, 0) + " qismi jamg'ariladi";
  return '<section class="card hero c-5" style="--i:' + i + '">'
    + '<div class="hero-top"><span class="hero-month">' + esc(monthYear(R.year, R.m0)) + '</span><span class="hero-tags">' + tag + scn + '</span></div>'
    + '<p class="hero-lbl">Oy qoldig\'i</p>'
    + bigMoney(R, R.netM, 'hero-big')
    + '<p class="hero-sub">' + esc(rateTxt) + '</p>'
    + '<div class="hero-stats">'
    + '<div><span class="lbl">' + icon('up') + 'Daromad</span><b>' + esc(nm(R, R.incM)) + '</b><span class="sub">' + esc(planLine(R, 'inc')) + '</span></div>'
    + '<div><span class="lbl">' + icon('down2') + 'Xarajat</span><b>' + esc(nm(R, R.expM)) + '</b><span class="sub">' + esc(planLine(R, 'exp')) + '</span></div>'
    + '</div></section>';
}

function kpiCard(i, label, value, sub, viz, tone) {
  return '<div class="kpi ' + (tone || '') + '" style="--i:' + i + '"><span class="kpi-l">' + esc(label) + '</span>'
    + '<b class="kpi-v">' + esc(value) + '</b><span class="kpi-s">' + esc(sub) + '</span>'
    + '<span class="kpi-viz">' + (viz || '') + '</span></div>';
}

const barViz = (frac) => '<span class="mini-bar"><i style="--w:' + (Math.max(0, Math.min(1, frac || 0)) * 100).toFixed(0) + '%"></i></span>';

function kpis(R, S, i) {
  const thr = R.thr;
  const rtone = R.incM <= 0 ? 'neutral' : R.rateM >= thr.sav ? 'ok' : R.rateM >= 0 ? 'warn' : 'danger';
  const dtone = R.debtBalM <= 0 ? 'ok' : R.dsr > thr.debt ? 'danger' : R.dsr > thr.debt * 0.8 ? 'warn' : 'ok';
  const have = R.kpi.reserveHave;
  const need = R.kpi.reserveNeed;
  const rtoneRes = have == null ? 'neutral' : have >= need ? 'ok' : have >= need / 2 ? 'warn' : 'danger';
  const oy = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',') + ' oy';
  const k = [
    kpiCard(i, "Jamg'arma darajasi", R.incM > 0 ? pct(R.rateM, 0) : '—', 'maqsad: kamida ' + pct(thr.sav, 0),
      R.incM > 0 ? barViz(R.rateM / Math.max(thr.sav, 0.01)) : '', rtone),
    kpiCard(i + 1, "Yil oxirida jamg'arma", ck(R, R.kpi.savEnd), 'yil boshida: ' + ck(R, S.savingsStart || 0),
      sparkSVG(R.sav, { color: 'var(--net)' }), R.kpi.savEnd >= (S.savingsStart || 0) ? 'ok' : 'danger'),
    kpiCard(i + 2, "Qarz qoldig'i", R.debtBalM > 0 ? ck(R, R.debtBalM) : "Yo'q",
      R.debtBalM > 0 ? 'daromadning ' + pct(R.dsr, 0) + ' qismi' : 'qarzsiz', R.debtBalM > 0 ? barViz(R.dsr / Math.max(thr.debt, 0.01)) : '', dtone),
    kpiCard(i + 3, 'Zaxira', have == null ? '—' : oy(have), 'maqsad: ' + oy(need), have == null ? '' : barViz(have / Math.max(need, 0.1)), rtoneRes),
  ];
  return '<div class="kpis c-7">' + k.join('') + '</div>';
}

function alertsCard(R, i) {
  const row = (a) => '<' + (a.href ? 'a href="' + a.href + '"' : 'div') + ' class="alert ' + a.type + '">' + icon(ALERT_ICON[a.type]) + '<span>' + esc(a.text) + '</span>' + (a.href ? icon('right', 'chev') : '') + '</' + (a.href ? 'a' : 'div') + '>';
  const show = R.alerts.slice(0, 3);
  const rest = R.alerts.slice(3);
  const bad = R.alerts.filter((a) => a.type === 'danger' || a.type === 'warn').length;
  return card(head('Diqqat', bad ? chip(R.alerts.some((a) => a.type === 'danger') ? 'danger' : 'warn', bad + ' ta') : '')
    + '<div class="alerts">' + show.map(row).join('') + '</div>'
    + (rest.length ? '<details class="more"><summary>Yana ' + rest.length + ' ta</summary><div class="alerts">' + rest.map(row).join('') + '</div></details>' : ''),
  { cls: 'c-12', i });
}

function barsCard(R, i) {
  const f = (v) => mk(R, v);
  if (!R.incS.some((v) => v) && !R.expS.some((v) => v)) {
    return card(head("Yil bo'yicha", '', 'Daromad, xarajat va qoldiq')
      + emptyBox("Hali reja kiritilmagan. Daromad va xarajatlarni kiriting, diagramma shu yerda paydo bo'ladi.", '<a class="btn small" href="#/reja">Rejaga o\'tish</a>'), { cls: 'c-8', i });
  }
  const chart = defer((w, h) => barsSVG(w, {
    labels: MONTHS_SHORT,
    bars: [{ name: 'Daromad', color: COL.inc, values: R.incS }, { name: 'Xarajat', color: COL.exp, values: R.expS }],
    line: { name: 'Qoldiq', color: COL.net, values: R.netS },
    fc: R.closed.map((c) => !c), sel: R.m0, fK: R.fK, cur: R.cur, h: Math.max(232, h),
    tip: (j) => MONTHS[j] + (R.closed[j] ? '' : ' (prognoz)') + '|Daromad: ' + f(R.incS[j]) + '|Xarajat: ' + f(R.expS[j]) + '|Qoldiq: ' + f(R.netS[j]),
    aria: 'Oylar bo\'yicha daromad, xarajat va qoldiq',
  }), 'fill');
  return card(head('Yil bo\'yicha', '<span class="unit-note">' + unit(R) + '</span>', 'Daromad, xarajat va qoldiq')
    + chart
    + '<div class="legend"><span><i style="background:' + COL.inc + '"></i>Daromad</span><span><i style="background:' + COL.exp + '"></i>Xarajat</span>'
    + '<span><i class="ln" style="background:' + COL.net + '"></i>Qoldiq</span>' + (R.closedN < 12 ? '<span class="muted">och rang — prognoz</span>' : '') + '</div>',
  { cls: 'c-8 col-fill', i });
}

function donutCard(R, i) {
  const items = R.donut.map((d, k) => ({ ...d, color: d.id === 'other' ? PALETTE[6] : PALETTE[k % 6] }));
  let body;
  if (!items.length) {
    body = '<p class="muted pad">Bu oyda xarajat yo\'q.</p>';
  } else {
    const svg = donutSVG(items.map((d) => ({ value: d.value, color: d.color, tip: d.name + '|' + mk(R, d.value) + '|' + pct(d.share, 0) })), { top: ck(R, R.expM), sub: 'xarajat' });
    body = '<div class="donut-wrap">' + svg + '</div><ul class="dlist">'
      + items.map((d) => '<li><i style="background:' + d.color + '"></i><span class="nm">' + esc(d.name) + '</span><span class="pc">' + pct(d.share, 0) + '</span><b>' + esc(ck(R, d.value)) + '</b></li>').join('') + '</ul>';
  }
  return card(head('Xarajatlar tarkibi', '', esc(MONTHS[R.m0])) + body, { cls: 'c-4', i });
}

function pvaCard(R, i) {
  // guruh (Komunal) bitta qator bo'lib ko'rinadi
  const rows = collapse(R.rowsExp, R.isClosed).filter((r) => r.plan > 0 || r.eff > 0).sort((a, b) => b.eff - a.eff).slice(0, 6);
  return card(head('Reja va haqiqat', '<a class="link" href="#/oy">Hammasi ' + icon('right') + '</a>', 'Xarajat toifalari · ' + esc(MONTHS[R.m0]))
    + (rows.length ? '<div class="list">' + rows.map((r) => pvaRow(R, r, 'exp')).join('') + '</div>' : '<p class="muted pad">Hali xarajat rejasi yo\'q. <a href="#/reja">Reja bo\'limiga o\'ting</a>.</p>'),
  { cls: 'c-6', i });
}

function savingsCard(R, i) {
  const f = (v) => mk(R, v);
  if (!R.sav.some((v) => v) && !R.savB.some((v) => v)) {
    return card(head("Jamg'arma o'sishi", '', "Yil oxirida: " + esc(mk(R, 0)))
      + emptyBox("Jamg'arma hali yo'q. Reja kiriting yoki Sozlamalarda yil boshidagi jamg'armani yozing.", '<a class="btn small" href="#/sozlama">Sozlamalar</a>'), { cls: 'c-6', i });
  }
  const series = [{ name: 'Senariy', color: '#1baf7a', values: R.sav, area: true }];
  if (R.scnIdx !== 0) series.push({ name: 'Asosiy', color: '#94a3b8', values: R.savB, dashed: true });
  const chart = defer((w, h) => lineSVG(w, {
    labels: MONTHS_SHORT, series, sel: R.m0, fK: R.fK, cur: R.cur, id: 'sv', h: Math.max(220, h),
    tip: (j) => MONTHS[j] + (R.closed[j] ? '' : ' (prognoz)') + '|Jamg\'arma: ' + f(R.sav[j]) + (R.scnIdx !== 0 ? '|Asosiy: ' + f(R.savB[j]) : ''),
    aria: "Jamg'arma o'sishi",
  }), 'fill');
  return card(head("Jamg'arma o'sishi", '<span class="unit-note">' + unit(R) + '</span>', 'Yil oxirida: <b>' + esc(mk(R, R.sav[11])) + '</b>')
    + chart
    + '<div class="legend"><span><i class="ln" style="background:#1baf7a"></i>' + (R.scnIdx !== 0 ? esc(R.scn.name) : "Jamg'arma") + '</span>'
    + (R.scnIdx !== 0 ? '<span><i class="ln dash"></i>Asosiy reja</span>' : '') + '<span class="muted">depozit foizi hisobga olingan</span></div>',
  { cls: 'c-6 col-fill', i });
}

function scnCard(R, S, i) {
  const chips = S.scenarios.map((s, k) => '<button type="button" class="pill" data-act="scn" data-i="' + k + '" aria-pressed="' + (k === R.scnIdx) + '">' + esc(s.name) + '</button>').join('');
  const rows = [['Daromad', R.scnRows.inc], ['Xarajat', R.scnRows.exp], ['Sof qoldiq', R.scnRows.net], ["Yil oxirida jamg'arma", R.scnRows.sav]];
  const cmp = R.scnIdx !== 0;
  const table = '<table class="tbl"><thead><tr><th>Butun yil</th><th>Asosiy</th>' + (cmp ? '<th class="hl">' + esc(R.scn.name) + '</th>' : '') + '</tr></thead><tbody>'
    + rows.map((r) => {
      const d = r[1][1] - r[1][0];
      return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(ck(R, r[1][0])) + '</td>'
        + (cmp ? '<td class="hl"><b>' + esc(ck(R, r[1][1])) + '</b><small class="' + (Math.abs(d) < 1 ? '' : (r[0] === 'Xarajat' ? d > 0 : d < 0) ? 'neg' : 'pos') + '">' + (Math.abs(d) < 1 ? '' : (d > 0 ? '+' : '−') + ck(R, Math.abs(d))) + '</small></td>' : '') + '</tr>';
    }).join('') + '</tbody></table>';
  return card(head('"Agar..." senariylari', '', 'Daromad yoki xarajat o\'zgarsa, yil qanday tugaydi?')
    + '<div class="pills" role="group" aria-label="Senariy">' + chips + '</div>'
    + table
    + '<p class="scn-text">' + icon('sparkle') + '<span>' + esc(scenarioSentence(R)) + '</span></p>'
    + '<p class="hint">Foizlarni <a href="#/sozlama">Sozlamalar</a> bo\'limida o\'zgartirish mumkin. Faqat ochiq (hali yopilmagan) oylar o\'zgaradi.</p>',
  { cls: 'c-7', i });
}

function goalsCard(R, i) {
  const gs = R.goals.filter((g) => g.active).slice(0, 3);
  const rows = gs.map((g) => '<a class="mrow" href="#/maqsad"><span class="grow"><span class="nm">' + esc(g.name) + '</span>'
    + '<span class="bar goal"><i style="--w:' + (g.prog * 100).toFixed(1) + '%"></i></span></span>'
    + '<span class="amt"><b>' + pct(g.prog, 0) + '</b>' + statusChip(g.status) + '</span></a>').join('');
  return card(head('Maqsadlar', '<a class="link" href="#/maqsad">Hammasi ' + icon('right') + '</a>')
    + (rows ? '<div class="list">' + rows + '</div>' : '<p class="muted pad">Maqsad qo\'shing: <a href="#/maqsad">Maqsadlar</a></p>'),
  { cls: 'stack-item', i });
}

function debtsCard(R, i) {
  let body;
  if (!R.loans.length) {
    body = '<p class="muted pad">Qarz kiritilmagan.</p>';
  } else {
    const last = Math.max(...R.loans.map((L) => (L.payoffNow == null ? Infinity : L.payoffNow)));
    let when;
    if (R.debtBalM <= 0) when = "Hamma qarz to'langan";
    else if (!isFinite(last)) when = "Oylik to'lov foizni ham yopmaydi";
    else { const e = addMonths(R.year, R.m, last); when = 'Qarzsiz bo\'lish: ' + MONTHS[e.m0] + ' ' + e.y; }
    body = '<div class="mini-sum"><div>' + bigMoney(R, R.debtBalM, 'sm') + '<span class="sub">' + esc(MONTHS[R.m0]) + ' oxiridagi qoldiq</span></div></div><p class="note">' + icon('flag') + esc(when) + '</p>';
  }
  return card(head('Qarzlar', '<a class="link" href="#/qarz">Batafsil ' + icon('right') + '</a>') + body, { cls: 'stack-item', i });
}

export function render(R, S) {
  let i = 0;
  const parts = [];
  if (S.sample) {
    parts.push('<div class="banner c-12" style="--i:0">' + icon('info') + '<span>Bu <b>namuna ma\'lumotlar</b>. Hammasi to\'qib chiqarilgan: ilovani sinab ko\'rish uchun.</span>'
      + '<button type="button" class="btn small" data-act="start-blank">Bo\'shdan boshlash</button></div>');
    i = 1;
  }
  parts.push(hero(R, S, i++));
  parts.push(kpis(R, S, i));
  i += 4;
  parts.push(alertsCard(R, i++));
  parts.push(barsCard(R, i++));
  parts.push(donutCard(R, i++));
  parts.push(pvaCard(R, i++));
  parts.push(savingsCard(R, i++));
  parts.push(scnCard(R, S, i++));
  parts.push('<div class="c-5 stack">' + goalsCard(R, i++) + debtsCard(R, i++) + '</div>');
  // eng ko'p bajariladigan amal: xarajatni varaqqa tez yozish
  return '<div class="grid">' + parts.join('') + '</div><div class="fab-gap" aria-hidden="true"></div>'
    + '<button type="button" class="fab" data-act="led-add" aria-label="Xarajat yozish">' + icon('plus') + '<span>Xarajat</span></button>';
}

export const actions = {
  scn(el) {
    store.mutate((S) => { S.ui.scn = +el.dataset.i; });
  },
  'start-blank'() {
    confirmSheet({
      title: "Bo'shdan boshlaysizmi?",
      text: "Namuna ma'lumotlar o'chadi va bo'sh shablon ochiladi. Avval JSON zaxira nusxasini yuklab olish mumkin (Sozlamalar).",
      ok: "Ha, bo'shdan boshlash",
      onOk() {
        store.replace(blankState());
        location.hash = '#/reja';
      },
    });
  },
};
