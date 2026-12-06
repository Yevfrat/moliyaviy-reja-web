// charts.js - o'zimizning SVG diagrammalar (kutubxonasiz). Hammasi so'mda keladi, fK bilan ko'rsatiladi.
import { compact, esc } from './format.js';

export const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#6250d6', '#eda100', '#d6489b', '#94a3b8'];

// ------------------------------------------------------------------ kenglikni o'lchab chizish
let pending = [];
let seq = 0;

export function reset() {
  pending = [];
}

/** Bo'sh joy qoldiradi; keyin flush() konteyner kengligini o'lchab, SVG ni chizadi.
 *  fn(kenglik, balandlik): "fill" sinfli diagramma kartadagi qolgan joyni to'ldiradi, balandlik shundan olinadi. */
export function defer(fn, cls = '') {
  seq += 1;
  const id = 'c' + seq;
  pending.push({ id, fn });
  return '<div class="chart ' + cls + '" data-chart="' + id + '"></div>';
}

export function flush(root, animate = true) {
  pending.forEach((p) => {
    const el = root.querySelector('[data-chart="' + p.id + '"]');
    if (!el) return;
    el.classList.toggle('noanim', !animate);
    el.innerHTML = p.fn(el.clientWidth || 300, el.classList.contains('fill') ? el.clientHeight : 0);
  });
}

// ------------------------------------------------------------------ yordamchi
function niceStep(raw) {
  const e = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / e;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * e;
}

export function niceScale(lo, hi, n = 4) {
  if (!(hi > lo)) hi = lo + 1;
  const step = niceStep((hi - lo) / n);
  const min = Math.floor(lo / step + 1e-9) * step;
  const max = Math.ceil(hi / step - 1e-9) * step;
  const ticks = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return { min, max, ticks };
}

const f1 = (x) => x.toFixed(1);

function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = 'M' + f1(pts[0][0]) + ',' + f1(pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const t = 0.18;
    const lo = Math.min(p1[1], p2[1]);
    const hi = Math.max(p1[1], p2[1]);
    const c1y = Math.min(hi, Math.max(lo, p1[1] + (p2[1] - p0[1]) * t));
    const c2y = Math.min(hi, Math.max(lo, p2[1] - (p3[1] - p1[1]) * t));
    d += ' C' + f1(p1[0] + (p2[0] - p0[0]) * t) + ',' + f1(c1y) + ' ' + f1(p2[0] - (p3[0] - p1[0]) * t) + ',' + f1(c2y) + ' ' + f1(p2[0]) + ',' + f1(p2[1]);
  }
  return d;
}

function yAxis(sc, W, L, R, y, fK, cur) {
  let g = '';
  sc.ticks.forEach((t) => {
    const yy = y(t);
    g += '<line class="gl' + (t === 0 ? ' zero' : '') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + f1(yy) + '" y2="' + f1(yy) + '"/>'
      + '<text class="ax" x="' + (L - 7) + '" y="' + f1(yy + 3.7) + '" text-anchor="end">' + esc(compact(t * fK, cur)) + '</text>';
  });
  return g;
}

function leftPad(sc, fK, cur) {
  const lab = sc.ticks.map((t) => compact(t * fK, cur));
  return Math.max(30, Math.max(...lab.map((s) => s.length)) * 6.4 + 12);
}

/** Oy yozuvlari. Ustun tor bo'lsa (telefon), yozuvlar bir-biriga tegmasligi uchun har ikkinchisi (yoki uchinchisi)
 *  ko'rsatiladi; tanlangan oy esa har doim ko'rinadi. */
function monthTexts(labels, L, gw, H, sel) {
  const need = Math.max(...labels.map((s) => s.length)) * 6 + 6;
  const step = gw >= need ? 1 : gw * 2 >= need ? 2 : 3;
  const phase = sel == null ? 0 : sel % step;
  let out = '';
  labels.forEach((lb, i) => {
    if (i % step !== phase) return;
    out += '<text class="ax mon' + (sel === i ? ' on' : '') + '" x="' + f1(L + gw * (i + 0.5)) + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(lb) + '</text>';
  });
  return out;
}

// ------------------------------------------------------------------ ustunli diagramma (+ chiziq)
/** o: {labels, bars:[{name,color,values}], line:{name,color,values}|null, fc:[bool], sel, fK, cur, h, tip(i), aria} */
export function barsSVG(w, o) {
  const H = o.h || 232;
  const T = 12;
  const B = 28;
  const R = 6;
  const W = Math.max(250, Math.floor(w));
  const vals = o.bars.flatMap((s) => s.values).concat(o.line ? o.line.values : []);
  const sc = niceScale(Math.min(0, ...vals), Math.max(0, ...vals), 4);
  const L = leftPad(sc, o.fK, o.cur);
  const iw = W - L - R;
  const ih = H - T - B;
  const n = o.labels.length;
  const gw = iw / n;
  const y = (v) => T + ih - ((v - sc.min) / (sc.max - sc.min)) * ih;
  let g = yAxis(sc, W, L, R, y, o.fK, o.cur);
  if (o.sel != null) g += '<rect class="selbg" x="' + f1(L + gw * o.sel + 1) + '" y="' + T + '" width="' + f1(gw - 2) + '" height="' + ih + '" rx="9"/>';
  const k = o.bars.length;
  const bw = Math.max(4, Math.min(16, gw * (k === 1 ? 0.52 : 0.33)));
  o.labels.forEach((lb, i) => {
    const cx = L + gw * (i + 0.5);
    o.bars.forEach((s, si) => {
      const v = s.values[i];
      const x = k === 1 ? cx - bw / 2 : cx + (si === 0 ? -bw - 1 : 1);
      const y0 = y(0);
      const y1 = y(v);
      const h = Math.abs(y1 - y0);
      if (h < 0.6) return;
      g += '<rect class="bx' + (o.fc && o.fc[i] ? ' fc' : '') + '" style="--i:' + i + '" x="' + f1(x) + '" y="' + f1(Math.min(y0, y1)) + '" width="' + f1(bw) + '" height="' + f1(h)
        + '" rx="' + f1(Math.min(4, bw / 2)) + '" fill="' + s.color + '"/>';
    });
  });
  g += monthTexts(o.labels, L, gw, H, o.sel);
  if (o.line) {
    const pts = o.line.values.map((v, i) => [L + gw * (i + 0.5), y(v)]);
    g += '<path class="ln draw" pathLength="1" d="' + smoothPath(pts) + '" fill="none" stroke="' + o.line.color + '" stroke-width="2.6"/>';
    pts.forEach((p, i) => {
      g += '<circle class="dot' + (o.sel === i ? ' on' : '') + '" cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="' + (o.sel === i ? 4.4 : 3) + '" fill="' + o.line.color + '"/>';
    });
  }
  if (o.tip) {
    o.labels.forEach((lb, i) => {
      g += '<rect class="hit" x="' + f1(L + gw * i) + '" y="' + T + '" width="' + f1(gw) + '" height="' + ih + '" data-tip="' + esc(o.tip(i)) + '"/>';
    });
  }
  return '<svg class="chsvg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '">' + g + '</svg>';
}

// ------------------------------------------------------------------ chiziqli diagramma
/** o: {labels, series:[{name,color,values,dashed,area}], sel, fK, cur, h, tip(i), aria, id} */
export function lineSVG(w, o) {
  const H = o.h || 220;
  const T = 14;
  const B = 28;
  const R = 12;
  const W = Math.max(250, Math.floor(w));
  const vals = o.series.flatMap((s) => s.values);
  const sc = niceScale(Math.min(0, ...vals), Math.max(0, ...vals), 4);
  const L = leftPad(sc, o.fK, o.cur);
  const iw = W - L - R;
  const ih = H - T - B;
  const n = o.labels.length;
  const gw = iw / n;
  const y = (v) => T + ih - ((v - sc.min) / (sc.max - sc.min)) * ih;
  let g = yAxis(sc, W, L, R, y, o.fK, o.cur);
  const gid = 'lg' + (o.id || '0');
  let defs = '';
  o.series.forEach((s, si) => {
    const pts = s.values.map((v, i) => [L + gw * (i + 0.5), y(v)]);
    const d = smoothPath(pts);
    if (s.area) {
      defs += '<linearGradient id="' + gid + si + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + s.color + '" stop-opacity="0"/></linearGradient>';
      g += '<path class="area" d="' + d + ' L' + f1(pts[n - 1][0]) + ',' + f1(y(0)) + ' L' + f1(pts[0][0]) + ',' + f1(y(0)) + ' Z" fill="url(#' + gid + si + ')"/>';
    }
    g += '<path class="ln' + (s.dashed ? ' dashed' : ' draw') + '" pathLength="1" d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.dashed ? 2 : 2.8) + '"' + (s.dashed ? ' stroke-dasharray="5 5"' : '') + '/>';
    if (o.sel != null && !s.dashed) {
      const p = pts[o.sel];
      g += '<circle class="dot on" cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="5" fill="' + s.color + '"/>';
    }
  });
  g += monthTexts(o.labels, L, gw, H, o.sel);
  if (o.tip) {
    o.labels.forEach((lb, i) => {
      g += '<rect class="hit" x="' + f1(L + gw * i) + '" y="' + T + '" width="' + f1(gw) + '" height="' + ih + '" data-tip="' + esc(o.tip(i)) + '"/>';
    });
  }
  return '<svg class="chsvg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || '') + '"><defs>' + defs + '</defs>' + g + '</svg>';
}

// ------------------------------------------------------------------ halqa (donut)
/** items: [{value,color,tip}]; center: {top, sub} */
export function donutSVG(items, { size = 188, thick = 26, top = '', sub = '' } = {}) {
  const r = (size - thick) / 2;
  const C = 2 * Math.PI * r;
  const c = size / 2;
  const total = items.reduce((a, b) => a + b.value, 0);
  let segs = '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" class="donut-bg" stroke-width="' + thick + '"/>';
  if (total > 0) {
    let off = 0;
    items.forEach((it, i) => {
      const frac = it.value / total;
      const len = Math.max(0.5, frac * C - (items.length > 1 ? 2.6 : 0));
      segs += '<circle class="dseg" style="--i:' + i + '" cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="' + thick
        + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 ' + c + ' ' + c + ')"'
        + (it.tip ? ' data-tip="' + esc(it.tip) + '"' : '') + '/>';
      off += frac * C;
    });
  }
  return '<svg class="donut" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Xarajatlar taqsimoti">' + segs
    + '<text class="d-top" x="' + c + '" y="' + (c - 2) + '" text-anchor="middle">' + esc(top) + '</text>'
    + '<text class="d-sub" x="' + c + '" y="' + (c + 17) + '" text-anchor="middle">' + esc(sub) + '</text></svg>';
}

// ------------------------------------------------------------------ doira progress
export function ringSVG(v, { size = 64, thick = 7, color = 'var(--net)', text = '' } = {}) {
  const r = (size - thick) / 2;
  const C = 2 * Math.PI * r;
  const c = size / 2;
  const f = Math.max(0, Math.min(1, v || 0));
  return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">'
    + '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" class="ring-bg" stroke-width="' + thick + '"/>'
    + '<circle class="dseg" cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" style="stroke:' + color + '" stroke-width="' + thick + '" stroke-linecap="round" stroke-dasharray="'
    + (f * C).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 ' + c + ' ' + c + ')"/>'
    + (text ? '<text class="ring-t" x="' + c + '" y="' + (c + 4.5) + '" text-anchor="middle">' + esc(text) + '</text>' : '') + '</svg>';
}

// ------------------------------------------------------------------ mini chiziq
export function sparkSVG(vals, { w = 100, h = 32, color = 'var(--net)' } = {}) {
  if (!vals.length) return '';
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const span = hi - lo || 1;
  const pts = vals.map((v, i) => [(i / (vals.length - 1 || 1)) * (w - 4) + 2, h - 4 - ((v - lo) / span) * (h - 8)]);
  const d = smoothPath(pts);
  return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">'
    + '<path d="' + d + ' L' + f1(pts[pts.length - 1][0]) + ',' + h + ' L' + f1(pts[0][0]) + ',' + h + ' Z" style="fill:' + color + '" opacity=".14"/>'
    + '<path class="draw" pathLength="1" d="' + d + '" fill="none" style="stroke:' + color + '" stroke-width="2.2" stroke-linecap="round"/></svg>';
}
