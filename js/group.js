// group.js - toifalarni guruhlar (masalan Komunal) bo'yicha joylash (sof funksiyalar, DOM yo'q)

/**
 * Qator yoki toifalar ro'yxatini bloklarga bo'ladi: [{ group: '' | 'Komunal', rows: [...] }].
 * Guruh o'zining birinchi a'zosi turgan joyda turadi; guruhsiz qator o'zi alohida blok bo'ladi.
 */
export function blocks(rows) {
  const out = [];
  const at = new Map();
  rows.forEach((r) => {
    if (!r.group) {
      out.push({ group: '', rows: [r] });
      return;
    }
    if (!at.has(r.group)) {
      at.set(r.group, out.length);
      out.push({ group: r.group, rows: [] });
    }
    out[at.get(r.group)].rows.push(r);
  });
  return out;
}

const sum = (a) => a.reduce((t, x) => t + x, 0);

/**
 * Guruh a'zolarini bitta qator ko'rinishiga keltiradi (summalar so'mda, calc.js dagi qatorlar kabi).
 * Hech bir a'zoga haqiqiy summa kiritilmagan bo'lsa, act = null.
 */
export function groupRow(group, rows, closed) {
  const plan = sum(rows.map((r) => r.plan));
  const eff = sum(rows.map((r) => r.eff));
  const has = rows.some((r) => r.act != null);
  const act = has ? sum(rows.map((r) => r.act || 0)) : null;
  return {
    id: 'g:' + group, name: group, cur: 'UZS', auto: false, kind: 'exp', group: '', isGroup: true, count: rows.length,
    plan, act, eff, fromPlan: !!closed && !has && plan > 0,
    over: act != null && plan > 0 ? act / plan - 1 : null,
  };
}

/** Har bir guruhni bitta qatorga yig'adi, guruhsiz qatorlar o'zgarmaydi (Bosh sahifadagi "Reja va haqiqat" uchun). */
export function collapse(rows, closed) {
  return blocks(rows).map((b) => (b.group ? groupRow(b.group, b.rows, closed) : b.rows[0]));
}

/** Mavjud guruh nomlari (takrorlanmasdan, tartib bilan). */
export function groupNames(items) {
  const out = [];
  items.forEach((x) => { if (x.group && !out.includes(x.group)) out.push(x.group); });
  return out;
}
