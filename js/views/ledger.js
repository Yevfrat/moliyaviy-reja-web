// views/ledger.js - Xarajat varag'i: kunlik va kutilmagan xarajatlar (nomi, summasi, turi, status; sana va vaqt avtomatik)
import { esc, money, parseNum, inputVal, nowTs, joinTs, tsDay, tsClock, parseTs, dayLabel } from '../format.js';
import { uid, LEDGER_MAX, isOneOff } from '../defaults.js';
import { blocks } from '../group.js';
import { icon, openSheet, fld, formVal, toast } from '../ui.js';
import * as store from '../store.js';
import {
  STATUS, KIND, PERIODS, catMap, catLabel, filterLedger, byDay, totals, byCategory, recentNames, lastByName, outsideYears, somOf,
} from '../ledger.js';
import { hasYear } from '../years.js';
import { nk, unit, chip, card, head, emptyBox } from './shared.js';

const PAGE = 80;                                  // bir safar ko'rsatiladigan yozuvlar soni
const flt = { kind: 'all', status: 'all', cat: '', per: 'all' }; // filtr (faqat shu sessiya uchun, saqlanmaydi)
let limit = PAGE;
let lastCat = '';                                 // oxirgi tanlangan toifa: keyingi yozuvda oldindan tanlanadi

const curUnit = (c) => (c === 'USD' ? '$' : "so'm");
const filtered = () => flt.kind !== 'all' || flt.status !== 'all' || flt.cat !== '' || flt.per !== 'all';

// ------------------------------------------------------------------ ekran
function usefulBar(R, t) {
  const tot = t.useful + t.useless || 1;
  const pu = Math.round((t.useful / tot) * 100);
  const pw = 100 - pu;
  return '<div class="uw"><div class="uw-bar" role="img" aria-label="Foydali ' + pu + ' foiz, foydasiz ' + pw + ' foiz">'
    + '<i class="u" style="--w:' + ((t.useful / tot) * 100).toFixed(1) + '%"></i><i class="w" style="--w:' + ((t.useless / tot) * 100).toFixed(1) + '%"></i></div>'
    + '<div class="uw-legend"><span><i class="u"></i>Foydali <b>' + esc(nk(R, t.useful)) + '</b> <em>' + pu + '%</em></span>'
    + '<span><i class="w"></i>Foydasiz <b>' + esc(nk(R, t.useless)) + '</b> <em>' + pw + '%</em></span></div>'
    + '<div class="kinds">' + chip('neutral', KIND.daily + ' ' + nk(R, t.daily)) + chip('info', KIND.sudden + ' ' + nk(R, t.sudden)) + '</div></div>';
}

function entryRow(R, cats, e) {
  const c = cats.get(e.cat);
  return '<button type="button" class="row led-row" data-act="led-edit" data-id="' + esc(e.id) + '">'
    + '<span class="grow"><span class="nm">' + esc(e.name) + '</span><span class="tags">'
    + (e.status === 'useful' ? chip('ok', STATUS.useful) : chip('danger', STATUS.useless))
    + (e.kind === 'daily' ? chip('neutral', KIND.daily) : chip('info', KIND.sudden))
    + '<span class="chip cat' + (c ? '' : ' gone') + '">' + esc(catLabel(cats, e)) + '</span></span></span>'
    + '<span class="amt"><b>' + esc(nk(R, somOf(e, R.rate))) + '</b><small>' + esc(tsClock(e.ts)) + '</small></span></button>';
}

/** Filtr uchun toifalar: guruhlar uchun "Komunal (hammasi)" varianti ham bor. */
function catFilterOptions(S) {
  const opts = [['', 'Hamma toifalar']];
  blocks(S.expense.filter((x) => !isOneOff(x))).forEach((b) => { // bir oylik toifalar varaqda tanlanmaydi
    if (!b.group) {
      opts.push([b.rows[0].id, b.rows[0].name]);
      return;
    }
    opts.push(['g:' + b.group, b.group + ' (hammasi)', b.group]);
    b.rows.forEach((x) => opts.push([x.id, x.name, b.group]));
  });
  return opts;
}

export function render(R, S) {
  const now = new Date();
  const cats = catMap(S);
  const catOpts = catFilterOptions(S);
  if (!catOpts.some((o) => o[0] === flt.cat)) flt.cat = ''; // filtrdagi toifa o'chirilgan bo'lsa
  const tToday = totals(filterLedger(S, { per: 'today' }, now), S.rate);
  const tMonth = totals(filterLedger(S, { per: 'month' }, now), S.rate);

  const summary = card(head("Xarajat varag'i", '<span class="unit-note">' + esc(unit(R)) + '</span>', 'Kunlik va kutilmagan xarajatlar: sanasi va vaqti bilan')
    + '<div class="stats2">'
    + '<div><span class="lbl">Bugun</span><b class="exp-c">' + esc(nk(R, tToday.som)) + '</b><span class="sub">' + tToday.n + ' ta yozuv</span></div>'
    + '<div><span class="lbl">Shu oy</span><b class="exp-c">' + esc(nk(R, tMonth.som)) + '</b><span class="sub">' + tMonth.n + ' ta yozuv</span></div></div>'
    + (tMonth.som > 0 ? usefulBar(R, tMonth) : '<p class="hint">Bu oyda hali yozuv yo\'q.</p>'), { cls: 'c-12', i: 0 });

  const out = outsideYears(S);
  const bits = [];
  if (out.other) bits.push(out.other + " ta yozuv boshqa yilga tegishli: ular o'sha yilni ochganingizda (yuqoridagi yil tugmasi) hisobga olinadi.");
  if (out.lost) bits.push(out.lost + ' ta yozuv' + (out.lostYears.length ? ' (' + out.lostYears.join(', ') + '-yil)' : '') + " rejada yo'q yilga tegishli: ular faqat varaqda ko'rinadi. Hisobga olish uchun o'sha yilni qo'shing.");
  const note = bits.length ? '<p class="note">' + icon('info') + '<span>' + esc(bits.join(' ')) + '</span></p>' : '';

  if (!S.ledger.length) {
    const empty = card(head('Yozuvlar')
      + emptyBox("Hali yozuv yo'q. Masalan, «Chips» deb yozing, summasini kiriting, turi va statusini (foydali yoki foydasiz) belgilang. Sana va vaqt o'zi yoziladi.",
        '<button type="button" class="btn primary" data-act="led-add">' + icon('plus') + 'Birinchi xarajatni yozish</button>'), { cls: 'c-12', i: 2 });
    return '<div class="grid">' + summary + note + empty + '</div>' + fab();
  }

  // ---- filtr
  const per = '<div class="pills" role="group" aria-label="Davr">' + PERIODS.map(([v, t]) => '<button type="button" class="pill" data-act="led-per" data-v="' + v + '" aria-pressed="' + (flt.per === v) + '">' + t + '</button>').join('') + '</div>';
  const kinds = '<div class="seg seg-wide" role="group" aria-label="Xarajat turi">'
    + [['all', 'Hammasi'], ['daily', KIND.daily], ['sudden', KIND.sudden]].map(([v, t]) => '<button type="button" data-act="led-kind" data-v="' + v + '" aria-pressed="' + (flt.kind === v) + '">' + t + '</button>').join('') + '</div>';
  const selects = '<div class="row2 lf">'
    + fld.select('lcat', 'Toifa', catOpts, flt.cat, { attrs: 'data-change="led-cat"' })
    + fld.select('lstatus', 'Status', [['all', 'Hammasi'], ['useful', STATUS.useful], ['useless', STATUS.useless]], flt.status, { attrs: 'data-change="led-status"' }) + '</div>';
  const filterCard = card(per + kinds + selects + (filtered() ? '<button type="button" class="link" data-act="led-reset">Filtrni tozalash</button>' : ''), { cls: 'c-12 filters', i: 2 });

  // ---- ro'yxat (kunlar bo'yicha)
  const list = filterLedger(S, flt, now);
  const tF = totals(list, S.rate);
  const days = byDay(list, S.rate);
  const shown = [];
  let count = 0;
  for (const d of days) {
    if (count >= limit) break;
    shown.push(d);
    count += d.items.length;
  }
  const more = list.length - count;
  const body = list.length
    ? shown.map((d) => '<div class="day-h"><b>' + esc(dayLabel(d.day, now)) + '</b><span>' + esc(nk(R, d.som)) + '</span></div>'
      + '<div class="list">' + d.items.map((e) => entryRow(R, cats, e)).join('') + '</div>').join('')
      + (more > 0 ? '<button type="button" class="btn ghost small more-btn" data-act="led-more">Yana ' + Math.min(more, PAGE) + ' ta ko\'rsatish (' + more + ' ta qoldi)</button>' : '')
    : emptyBox("Bu filtr bo'yicha yozuv topilmadi.", '<button type="button" class="btn small" data-act="led-reset">Filtrni tozalash</button>');
  const listCard = card(head('Yozuvlar', '<span class="unit-note">' + list.length + ' ta · ' + esc(nk(R, tF.som)) + '</span>', filtered() ? 'Filtr bo\'yicha' : 'Hammasi, yangisi birinchi') + body, { cls: 'c-7', i: 3 });

  // ---- toifalar bo'yicha (tanlangan yozuvlar ichida)
  const rows = byCategory(list, S);
  let cat = '';
  if (rows.length) {
    const max = rows[0].som || 1;
    const sum = rows.reduce((a, r) => a + r.som, 0) || 1;
    cat = card(head("Toifalar bo'yicha", '', filtered() ? 'Filtr bo\'yicha' : 'Hamma yozuvlar')
      + '<div class="list">' + rows.slice(0, 10).map((r) => '<div class="mrow"><span class="grow"><span class="nm">' + esc(r.label) + '</span>'
        + '<span class="bar"><i style="--w:' + ((r.som / max) * 100).toFixed(1) + '%"></i></span></span>'
        + '<span class="amt"><b>' + esc(nk(R, r.som)) + '</b><small>' + Math.round((r.som / sum) * 100) + '%</small></span></div>').join('') + '</div>'
      + (rows.length > 10 ? '<p class="hint">Yana ' + (rows.length - 10) + ' ta toifa bor (kichik summalar).</p>' : ''), { cls: 'c-5 top', i: 4 });
  }

  return '<div class="grid">' + summary + note + filterCard + listCard + cat + '</div>' + fab();
}

function fab() {
  return '<div class="fab-gap" aria-hidden="true"></div><button type="button" class="fab" data-act="led-add" aria-label="Xarajat yozish">' + icon('plus') + '<span>Xarajat</span></button>';
}

// ------------------------------------------------------------------ yozuv oynasi
function openEntry(id) {
  const S = store.get();
  const e = id ? S.ledger.find((x) => x.id === id) : null;
  const isNew = !e;
  const exp = S.expense.filter((x) => !isOneOff(x)); // bir oylik toifalar varaqda tanlanmaydi
  if (isNew && !exp.length) {
    toast("Avval Reja bo'limida xarajat toifasini qo'shing", { kind: 'warn' });
    location.hash = '#/reja';
    return;
  }
  if (isNew && S.ledger.length >= LEDGER_MAX) {
    toast('Varaq to\'ldi (' + LEDGER_MAX + ' ta yozuv). Zaxira nusxa olib, eski yozuvlarni o\'chiring.', { kind: 'warn', ms: 6000 });
    return;
  }
  const ts0 = e ? e.ts : nowTs(new Date());
  const known = e && exp.some((x) => x.id === e.cat);
  // yangi yozuvda boshlang'ich toifa: shu seansdagi oxirgisi, bo'lmasa oxirgi yozuvniki, bo'lmasa "Oziq-ovqat", bo'lmasa birinchisi
  const has = (cid) => exp.some((x) => x.id === cid);
  const lastSaved = S.ledger.length ? S.ledger[S.ledger.length - 1].cat : '';
  const food = exp.find((x) => /^oziq/i.test(x.name));
  const cat0 = e ? (known ? e.cat : '') : (has(lastCat) ? lastCat : has(lastSaved) ? lastSaved : food ? food.id : exp[0].id);
  const opts = exp.map((x) => [x.id, x.name, x.group || '']);
  if (!known && e) opts.unshift(['', 'Toifani tanlang' + (e.catName ? " (eski toifa: " + e.catName + ')' : '')]);
  const cur0 = e ? e.cur : exp.find((x) => x.id === cat0).cur;
  const curOf = (cid) => (exp.find((x) => x.id === cid) || { cur: cur0 }).cur;

  // oxirgi nomlar: bir bosishda to'ldiradi (telefon brauzeri takliflar ro'yxatini ko'rsatmasa ham ishlaydi)
  const quick = isNew ? recentNames(S, 6) : [];
  const quickHTML = quick.length
    ? '<div class="quick-names" aria-label="Oxirgi nomlar">' + quick.map((n) => '<button type="button" class="chip-btn" data-sheet-act="pick" data-name="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>'
    : '';
  const body = fld.text('name', 'Nomi', e ? e.name : '', { max: 60, ph: 'Masalan: Chips Cheers', list: 'dl-names', attrs: 'autocapitalize="sentences"' }) + fld.datalist('dl-names', recentNames(S)) + quickHTML
    + fld.money('amount', 'Summa', e ? e.amount : '', { unit: curUnit(cur0), ph: '0' })
    + fld.select('cat', 'Turi (toifa)', opts, cat0)
    + fld.seg('status', [['useful', STATUS.useful], ['useless', STATUS.useless]], e ? e.status : 'useful', 'Status')
    + fld.seg('kind', [['daily', KIND.daily], ['sudden', KIND.sudden]], e ? e.kind : 'daily', 'Xarajat qanday?')
    + '<div class="row2">' + fld.date('day', 'Sana', tsDay(ts0)) + fld.time('clock', 'Soat', tsClock(ts0)) + '</div>'
    + '<p class="hint">' + (isNew ? "Sana va soat avtomatik yoziladi (saqlagan paytingiz). Kerak bo'lsa, o'zgartiring." : "Sana va soatni o'zgartirish mumkin.") + '</p>'
    + '<p class="hint yr" hidden></p>';

  let touched = false;       // sana yoki soat qo'lda o'zgartirildimi
  const manual = new Set();  // qo'lda o'zgartirilgan maydonlar (avto-to'ldirish ularni bosmaydi)
  let autoAt = 0;

  // oldin yozilgan nom bo'lsa, toifa, status va xarajat turi o'zi to'ldiriladi (qo'lda tanlanganlari bosilmaydi)
  const autofill = (root, nameInput) => {
    const prev = lastByName(store.get(), nameInput.value);
    if (!prev) return;
    nameInput.value = prev.name; // katta-kichik harf farqi bo'lsa, oldingi yozilishi saqlanadi (nomlar bir xil chiqadi)
    const catOk = exp.some((x) => x.id === prev.cat);
    if (catOk && !manual.has('cat')) {
      root.querySelector('#f-cat').value = prev.cat;
      root.querySelector('.inp .u').textContent = curUnit(curOf(prev.cat));
    }
    if (!manual.has('status')) root.querySelector('input[name="status"][value="' + prev.status + '"]').checked = true;
    if (!manual.has('kind')) root.querySelector('input[name="kind"][value="' + prev.kind + '"]').checked = true;
    const amt = root.querySelector('#f-amount');
    if (!amt.value.trim()) {
      amt.value = inputVal(prev.amount);
      amt.focus();
      amt.select();
    }
    autoAt = Date.now();
  };

  const yearHint = (root) => {
    const p = parseTs(joinTs(root.querySelector('[name="day"]').value, root.querySelector('[name="clock"]').value) || ts0);
    const el = root.querySelector('.yr');
    let text = '';
    if (p && p.y !== S.year) {
      text = hasYear(S, p.y)
        ? p.y + "-yil boshqa yil: yozuv o'sha yilni ochganingizda hisobga olinadi (hozir " + S.year + '-yil ochiq).'
        : p.y + "-yil rejada yo'q: yozuv faqat varaqda ko'rinadi. Hisobga olish uchun yilni qo'shing.";
    }
    el.hidden = !text;
    el.textContent = text;
  };

  openSheet({
    title: isNew ? 'Yangi xarajat' : e.name,
    body,
    submit: isNew ? 'Yozib qo\'yish' : 'Saqlash',
    focus: isNew ? '#f-name' : null,
    danger: isNew ? null : { label: "O'chirish", onClick() {
      const snap = store.snapshot();
      store.mutate((st) => { st.ledger.splice(st.ledger.findIndex((x) => x.id === id), 1); });
      toast("O'chirildi: " + e.name, { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
    } },
    onChange(ev, api) {
      const root = api.root();
      const t = ev.target;
      if (t.name === 'day' || t.name === 'clock') {
        touched = true;
        yearHint(root);
      }
      if (t.name === 'cat' || t.name === 'status' || t.name === 'kind') manual.add(t.name);
      if (t.name === 'cat') root.querySelector('.inp .u').textContent = curUnit(curOf(t.value));
      if (t.name === 'name' && isNew) autofill(root, t);
    },
    onAct(act, el, api) {
      if (act !== 'pick') return;
      const root = api.root();
      const inp = root.querySelector('#f-name');
      inp.value = el.dataset.name;
      autofill(root, inp);
    },
    onSubmit(fd, api) {
      // nomni Enter bilan tugatganda avto-to'ldirish ishlaydi: tasodifan darrov saqlab yubormaslik uchun
      if (autoAt && Date.now() - autoAt < 400) return false;
      const name = formVal(fd, 'name').slice(0, 60);
      if (!name) return api.error('Nomini yozing.', 'name');
      const amount = parseNum(formVal(fd, 'amount'));
      if (amount == null || !(amount > 0)) return api.error('Summani kiriting (0 dan katta).', 'amount');
      if (amount > 1e12) return api.error('Summa juda katta.', 'amount');
      const item = exp.find((x) => x.id === formVal(fd, 'cat'));
      if (!item) return api.error('Turini (toifani) tanlang.', 'cat');
      let ts;
      if (isNew && !touched) ts = nowTs(new Date()); // avtomatik: saqlagan payt
      else {
        ts = joinTs(formVal(fd, 'day'), formVal(fd, 'clock'));
        if (!ts) return api.error("Sana va soatni to'g'ri kiriting.", 'day');
      }
      const entry = {
        id: isNew ? uid('e') : e.id,
        name,
        amount: Math.round(amount * 100) / 100,
        cur: item.cur,
        cat: item.id,
        catName: item.name,
        status: formVal(fd, 'status') === 'useless' ? 'useless' : 'useful',
        kind: formVal(fd, 'kind') === 'sudden' ? 'sudden' : 'daily',
        ts,
      };
      const snap = store.snapshot();
      store.mutate((st) => {
        if (isNew) st.ledger.push(entry);
        else st.ledger[st.ledger.findIndex((x) => x.id === e.id)] = entry;
      });
      lastCat = item.id;
      const label = item.group ? item.group + ' · ' + item.name : item.name;
      toast((isNew ? 'Yozildi: ' : 'Saqlandi: ') + name + ' · ' + money(entry.amount, entry.cur) + ' → ' + label + ' (' + tsClock(ts) + ')', { action: { label: 'Qaytarish', fn: () => store.replace(snap) } });
      return true;
    },
  });
  yearHint(document.getElementById('sheet'));
}

// ------------------------------------------------------------------ amallar
const redraw = () => store.touch();

export const actions = {
  'led-add'() { openEntry(null); },
  'led-edit'(el) { openEntry(el.dataset.id); },
  'led-kind'(el) { flt.kind = el.dataset.v; limit = PAGE; redraw(); },
  'led-per'(el) { flt.per = el.dataset.v; limit = PAGE; redraw(); },
  'led-cat'(el) { flt.cat = el.value; limit = PAGE; redraw(); },
  'led-status'(el) { flt.status = el.value; limit = PAGE; redraw(); },
  'led-reset'() { flt.kind = 'all'; flt.status = 'all'; flt.cat = ''; flt.per = 'all'; limit = PAGE; redraw(); },
  'led-more'() { limit += PAGE; redraw(); },
};
