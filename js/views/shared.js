// views/shared.js - bir nechta ekranda ishlatiladigan kichik bo'laklar
import { esc, num, money, compact, moneyParts } from '../format.js';
import { icon } from '../ui.js';

export const COL = { inc: '#2a78d6', exp: '#eb6834', net: '#1baf7a', goal: '#6250d6', warn: '#eda100', danger: '#e34948', ok: '#16a34a', debt: '#e34948' };

// ko'rsatish valyutasiga o'tkazilgan matnlar (R.fK: so'm -> tanlangan valyuta)
export const nk = (R, v) => {
  const x = v * R.fK;
  return R.isUSD ? num(x, Math.abs(x) < 100 ? 2 : 0) : num(x, 0);
};
export const mk = (R, v) => money(v * R.fK, R.cur);
/** Birliksiz: so'mda faqat raqam, dollarda $ bilan. */
export const nm = (R, v) => {
  const p = moneyParts(v * R.fK, R.cur);
  return p.pre + p.n;
};
export const ck = (R, v) => compact(v * R.fK, R.cur);
export const unit = (R) => (R.isUSD ? '$' : "so'm");

export const chip = (kind, text, ic) => '<span class="chip ' + kind + '">' + (ic ? icon(ic) : '') + esc(text) + '</span>';

const STATUS = {
  done: ['ok', 'Bajarildi', 'check'],
  ontime: ['ok', 'Muddatida', 'check'],
  late: ['danger', 'Kechikadi', 'alert'],
  nohissa: ['neutral', "Hissa yo'q", 'info'],
  stuck: ['danger', 'Yetmaydi', 'alert'],
};
export const statusChip = (s) => {
  const t = STATUS[s];
  return t ? chip(t[0], t[1], t[2]) : '';
};

export function card(inner, o = {}) {
  return '<section class="card ' + (o.cls || '') + '" style="--i:' + (o.i || 0) + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + inner + '</section>';
}

export function head(title, right = '', sub = '') {
  return '<div class="card-head"><div><h3>' + esc(title) + '</h3>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' + right + '</div>';
}

export function bigMoney(R, v, cls = '') {
  const p = moneyParts(v * R.fK, R.cur);
  return '<span class="big ' + cls + '">' + (p.pre ? '<span class="pre">' + esc(p.pre) + '</span>' : '') + '<span class="n">' + esc(p.n) + '</span>' + (p.u ? '<span class="u">' + esc(p.u) + '</span>' : '') + '</span>';
}

export function emptyBox(text, btn = '') {
  return '<div class="empty">' + icon('sparkle') + '<p>' + esc(text) + '</p>' + btn + '</div>';
}

/**
 * Reja va haqiqat qatori (progress bilan). tag: 'button' bosiladigan, 'div' oddiy.
 * o.cls - qo'shimcha sinf (masalan 'child'), o.extra - nomdan keyin qo'yiladigan belgi (HTML).
 * r.isGroup bo'lsa (guruh sarlavhasi), nom oldida papka belgisi chiqadi.
 */
export function pvaRow(R, r, kind, attrs = '', tag = 'div', o = {}) {
  const shown = r.act != null ? r.act : R.isClosed ? r.eff : 0;
  const plan = r.plan;
  const max = Math.max(shown, plan, 1);
  const fill = Math.min(1, shown / max);
  const over = kind === 'exp' && plan > 0 && shown > plan * (1 + R.thr.over);
  const warn = kind === 'exp' && plan > 0 && shown > plan && !over;
  const done = kind === 'inc' && plan > 0 && shown >= plan;
  const col = over ? 'danger' : warn ? 'warn' : done ? 'ok' : kind === 'inc' ? 'inc' : 'exp';
  const mark = plan > 0 && shown > plan ? plan / max : null;
  let amount = shown > 0 ? nk(R, shown) : '—';
  if (r.act == null && R.isClosed && r.eff > 0) amount = nk(R, r.eff);
  const tail = plan > 0 ? '<small>/ ' + nk(R, plan) + '</small>' : '<small>rejasiz</small>';
  const planTag = r.fromPlan ? '<em class="tag">reja</em>' : '';
  return '<' + tag + ' class="row pva ' + col + (r.isGroup ? ' grp' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (tag === 'button' ? ' type="button"' : '') + ' ' + attrs + '>'
    + '<span class="grow"><span class="nm">' + (r.isGroup ? icon('folder') : '') + esc(r.name) + (r.auto ? ' <em class="tag">avto</em>' : '') + planTag + (o.extra || '') + '</span>'
    + '<span class="bar"><i style="--w:' + (fill * 100).toFixed(1) + '%"></i>' + (mark != null ? '<b class="mark" style="--p:' + (mark * 100).toFixed(1) + '%"></b>' : '') + '</span></span>'
    + '<span class="amt"><b>' + amount + '</b>' + tail + '</span></' + tag + '>';
}
