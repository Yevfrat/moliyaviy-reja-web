# -*- coding: utf-8 -*-
"""Namuna ma'lumotni yangilaydi: tests/sample-state.json (manba) va js/sample-data.js (undan yaratiladi).

Ishlatish (loyiha papkasidan):  py -I tools/make_sample.py

1) Agar namunada hali eski bitta "Kommunal to'lov" toifasi bo'lsa, uni Komunal guruhiga bo'ladi:
   Suv, Gaz, Svet (elektr), Ahlat, Qo'riqchi. Oylik yig'indi (reja va haqiqat) AYNAN eski summaga teng qoladi,
   shuning uchun Excel bilan solishtirilgan hamma raqam (iyun xarajati 8 440 000 va h.k.) o'zgarmaydi.
2) tests/sample-state.json ni yozadi (tools/mirror_web.py shundan o'qiydi).
3) js/sample-data.js ni undan yaratadi (tests/index.html ikkalasi bir xilligini tekshiradi).
4) 1.3 maydonlarini qo'shadi: savAct, years, qarzlarda total va paid (bo'sh; namuna raqamlari o'zgarmaydi).
Skript qayta ishga tushirilsa, hech narsa o'zgarmaydi.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "tests", "sample-state.json")
OUT = os.path.join(ROOT, "js", "sample-data.js")

KOMUNAL = "Komunal"
NONE6 = [None] * 6

# Bir yillik reja (yanvar-dekabr) va yanvar-iyun haqiqiy summalari. Svet (elektr) qolgan summani to'ldiradi.
SUV_PLAN = [40000] * 5 + [50000] * 3 + [40000] * 4
GAZ_PLAN = [300000, 260000, 160000, 70000, 25000, 20000, 20000, 20000, 30000, 90000, 220000, 300000]
AHLAT = 15000
QORIQCHI = 50000
SUV_ACT = [40000, 40000, 42000, 40000, 40000, 52000]
GAZ_ACT = [310000, 270000, 150000, 65000, 20000, 18000]


def split_komunal(state):
    exp = state["expense"]
    if any(x.get("group") == KOMUNAL for x in exp):
        return False
    idx = [i for i, x in enumerate(exp) if x["name"] == "Kommunal to'lov"]
    if not idx:
        return False
    i = idx[0]
    old = exp[i]
    plan, act = old["plan"], old["act"]
    svet_plan = [plan[j] - SUV_PLAN[j] - GAZ_PLAN[j] - AHLAT - QORIQCHI for j in range(12)]
    svet_act = [act[j] - SUV_ACT[j] - GAZ_ACT[j] - AHLAT - QORIQCHI for j in range(6)]
    assert all(v > 0 for v in svet_plan + svet_act), "Svet summasi manfiy chiqdi"

    def item(id_, name, p, a):
        return {"id": id_, "name": name, "group": KOMUNAL, "cur": "UZS", "plan": p, "act": a + NONE6}

    kids = [
        item(old["id"], "Suv", SUV_PLAN, SUV_ACT),
        item("x13", "Gaz", GAZ_PLAN, GAZ_ACT),
        item("x14", "Svet (elektr)", svet_plan, svet_act),
        item("x15", "Ahlat", [AHLAT] * 12, [AHLAT] * 6),
        item("x16", "Qo'riqchi", [QORIQCHI] * 12, [QORIQCHI] * 6),
    ]
    # yig'indi eski summaga aynan teng bo'lishi shart
    for j in range(12):
        assert sum(k["plan"][j] for k in kids) == plan[j], ("reja", j)
    for j in range(6):
        assert sum(k["act"][j] for k in kids) == act[j], ("haqiqiy", j)
    for j in range(6, 12):
        assert act[j] is None
    exp[i:i + 1] = kids
    return True


def ensure_ledger(state):
    """Namunada xarajat varag'i bo'sh (yangi maydon `ledger`, 'ui' dan oldin turadi)."""
    if "ledger" in state:
        return False
    items = list(state.items())
    state.clear()
    for k, v in items:
        if k == "ui":
            state["ledger"] = []
        state[k] = v
    return True


def ensure_v13(state):
    """1.3 maydonlari: `savAct` (oy oxiridagi haqiqiy jamg'arma), `years` (boshqa yillar) va qarzda
    `total` (umumiy summa, bo'sh) hamda `paid` (oylik haqiqiy to'lovlar, bo'sh). Namuna raqamlari o'zgarmaydi."""
    has = set(state)
    changed = False
    if not {"savAct", "years"} <= has:
        items = list(state.items())
        state.clear()
        for k, v in items:
            if k == "ui" and "years" not in has:
                state["years"] = {}
            state[k] = v
            if k == "debtAct" and "savAct" not in has:
                state["savAct"] = [None] * 12
        changed = True
    for i, loan in enumerate(state["loans"]):
        if "total" in loan and "paid" in loan:
            continue
        new = {}
        for k, v in loan.items():
            new[k] = v
            if k == "bal" and "total" not in loan:
                new["total"] = None
            if k == "pay" and "paid" not in loan:
                new["paid"] = [None] * 12
        state["loans"][i] = new
        changed = True
    return changed


# ------------------------------------------------------------------ js/sample-data.js
def scalar(v):
    return json.dumps(v, ensure_ascii=False)


def key(k):
    return k if re.fullmatch(r"[A-Za-z_]\w*", k) else json.dumps(k, ensure_ascii=False)


def dump(v, ind=0):
    pad = "  " * ind
    if isinstance(v, dict):
        if not v:
            return "{}"
        if all(not isinstance(x, (dict, list)) for x in v.values()):
            one = "{ " + ", ".join(key(k) + ": " + scalar(x) for k, x in v.items()) + " }"
            if len(one) <= 96:
                return one
        rows = [pad + "  " + key(k) + ": " + dump(x, ind + 1) for k, x in v.items()]
        return "{\n" + ",\n".join(rows) + "\n" + pad + "}"
    if isinstance(v, list):
        if all(not isinstance(x, (dict, list)) for x in v):
            return "[" + ", ".join(scalar(x) for x in v) + "]"
        rows = [pad + "  " + dump(x, ind + 1) for x in v]
        return "[\n" + ",\n".join(rows) + "\n" + pad + "]"
    return scalar(v)


HEAD = """// Namuna ma'lumotlar (Excel "namuna" faylidagi bilan bir xil; Komunal toifasi 5 ta qatorga bo'lingan, yig'indisi o'zgarmagan).
// Avtomatik yaratilgan: tools/make_sample.py (manba: tests/sample-state.json). Qo'lda tahrirlamang.
// Muallif ma'lumotlari emas: hammasi o'ylab topilgan, real ko'rinishdagi misol.

const SAMPLE = """

TAIL = """;

/** Namuna holatining mustaqil nusxasi. */
export function sampleState() {
  return JSON.parse(JSON.stringify(SAMPLE));
}
"""


def main():
    with open(SRC, encoding="utf-8") as fh:
        state = json.load(fh)
    a = split_komunal(state)
    b = ensure_ledger(state)
    c = ensure_v13(state)
    changed = a or b or c
    if changed:
        with open(SRC, "w", encoding="utf-8", newline="\n") as fh:
            json.dump(state, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(HEAD + dump(state) + TAIL)
    print("sample-state.json:", "yangilandi" if changed else "o'zgarmadi", "| sample-data.js yozildi")
    print("xarajat toifalari:", [x["name"] for x in state["expense"]])


if __name__ == "__main__":
    main()
