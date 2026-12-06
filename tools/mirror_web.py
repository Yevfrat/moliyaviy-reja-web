# -*- coding: utf-8 -*-
"""Veb-ilova hisobining MUSTAQIL Python modeli.

js/calc.js dan nusxa ko'chirilmagan: qoidalar README dagi tavsif bo'yicha alohida yozilgan.
Ishlatish:  py -I tools/mirror_web.py        ->  tests/expected.json yaratadi
So'ng tests/index.html ni brauzerda oching: JS natijalari shu fayl bilan solishtiriladi.
"""
import copy
import decimal
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
NB = " "
MINUS = "−"


# ----------------------------------------------------------------------------- yordamchi
def jsround(x):
    return math.floor(x + 0.5)


def num_or0(v):
    return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0.0


def fixed(x, dec):
    """JS toFixed: aniq ikkilik qiymatni yarim-yuqoriga yaxlitlaydi."""
    q = decimal.Decimal(1).scaleb(-dec)
    return format(decimal.Decimal(abs(x)).quantize(q, rounding=decimal.ROUND_HALF_UP), "f")


def fmt_num(v, dec=0):
    s = fixed(v, dec)
    if "." in s:
        i, f = s.split(".")
    else:
        i, f = s, ""
    g = ""
    while len(i) > 3:
        g = NB + i[-3:] + g
        i = i[:-3]
    body = i + g + ("," + f if f else "")
    neg = v < 0 and float(s) != 0
    return (MINUS if neg else "") + body


def fmt_money(v, cur):
    if cur == "USD":
        d = 2 if abs(v) < 100 else 0
        s = fixed(v, d)
        neg = v < 0 and float(s) != 0
        return (MINUS if neg else "") + "$" + fmt_num(abs(v), d)
    return fmt_num(v, 0) + NB + "so'm"


def short(name, mx=15):
    return name if len(name) <= mx else name[: mx - 1] + "…"


def set_path(obj, path, value):
    parts = path.split(".")
    cur = obj
    for p in parts[:-1]:
        cur = cur[int(p)] if isinstance(cur, list) else cur[p]
    last = parts[-1]
    if isinstance(cur, list):
        cur[int(last)] = value
    else:
        cur[last] = value


def nper(B, r, P):
    if not (B > 0):
        return 0
    if not (P > 0):
        return None
    if r == 0:
        return math.ceil(B / P - 1e-9)
    if P <= B * r:
        return None
    return math.ceil(-math.log(1 - r * B / P) / math.log(1 + r) - 1e-9)


# ----------------------------------------------------------------------------- model
def model(S, month, cur, scn_i):
    rate = max(1.0, num_or0(S["rate"]))
    fk = 1.0 / rate if cur == "USD" else 1.0
    si, se = S["scenarios"][scn_i]["si"], S["scenarios"][scn_i]["se"]
    ct = int(S["closedThrough"])
    year = S["year"]
    m = month + 1
    thr = S["thr"]

    def cf(c):
        return rate if c == "USD" else 1.0

    # --- qarzlar (har bir qarz o'z valyutasida, so'mga o'tkaziladi)
    loan_out = []
    pay_tot = [0.0] * 12
    bal_tot = [0.0] * 12
    for L in S["loans"]:
        r = L["rate"] / 12.0
        prev = L["bal"]
        paid = L.get("paid") or [None] * 12  # kiritilgan haqiqiy to'lovlar (bo'sh = jadval bo'yicha)
        pays, bals, dues = [], [], []
        for j in range(12):
            owed = prev * (1 + r)  # qoldiq + shu oyning foizi
            if prev <= 0:
                p = 0.0
                due = 0.0
            else:
                due = min(L["pay"], owed)
                p = min(paid[j] if paid[j] is not None else L["pay"], owed)  # to'langani qarzdan oshmaydi
            b = max(0.0, owed - p)
            dues.append(due)
            pays.append(p)
            bals.append(b)
            prev = b
        f = cf(L["cur"])
        for j in range(12):
            pay_tot[j] += pays[j] * f
            bal_tot[j] += bals[j] * f
        loan_out.append(dict(name=L["name"], bal=[x * f for x in bals], interest=sum(pays) - (L["bal"] - bals[11]),
                             payoff0=nper(L["bal"], r, L["pay"]), payoffNow=nper(bals[month], r, L["pay"]),
                             pay=pays, due=dues, total=max(L.get("total") or 0.0, L["bal"])))

    # --- bitta qatorning oydagi hisobga olinadigan qiymati (so'mda)
    def value(plan_u, act_u, j, pct):
        if j < ct:
            return act_u if act_u is not None else plan_u
        got = act_u if act_u is not None else 0.0
        return max(got, plan_u * (1 + pct))

    def plan_of(it, j):
        return num_or0(it["plan"][j]) * cf(it["cur"])

    def act_of(it, j):
        a = it["act"][j]
        return None if a is None else a * cf(it["cur"])

    def debt_act(j):
        return S["debtAct"][j]

    inc_s, inc_b, exp_s, exp_b = [], [], [], []
    plan_inc, plan_exp, act_inc, act_exp = [], [], [], []
    for j in range(12):
        a_s = a_b = p_sum = ac_sum = 0.0
        for it in S["income"]:
            a_s += value(plan_of(it, j), act_of(it, j), j, si)
            a_b += value(plan_of(it, j), act_of(it, j), j, 0.0)
            p_sum += plan_of(it, j)
            ac_sum += act_of(it, j) or 0.0
        inc_s.append(a_s)
        inc_b.append(a_b)
        plan_inc.append(p_sum)
        act_inc.append(ac_sum)
        e_s = e_b = pe = ae = 0.0
        for it in S["expense"]:
            e_s += value(plan_of(it, j), act_of(it, j), j, se)
            e_b += value(plan_of(it, j), act_of(it, j), j, 0.0)
            pe += plan_of(it, j)
            ae += act_of(it, j) or 0.0
        dv = value(pay_tot[j], debt_act(j), j, 0.0)  # qarz to'lovi senariyga bog'liq emas
        exp_s.append(e_s + dv)
        exp_b.append(e_b + dv)
        plan_exp.append(pe + pay_tot[j])
        act_exp.append(ae + (debt_act(j) or 0.0))

    net_s = [inc_s[j] - exp_s[j] for j in range(12)]
    net_b = [inc_b[j] - exp_b[j] for j in range(12)]

    sav_act = S.get("savAct") or [None] * 12  # oy oxiridagi haqiqiy jamg'arma (kiritilgan bo'lsa, hisob undan davom etadi)

    def grow(net):
        out, op = [], num_or0(S["savingsStart"])
        for j in range(12):
            if sav_act[j] is not None:
                op = sav_act[j]
            else:
                op = op + net[j] + op * S["deposit"] / 12.0
            out.append(op)
        return out

    sav_s, sav_b = grow(net_s), grow(net_b)

    # --- tanlangan oy
    inc_m, exp_m = inc_s[month], exp_s[month]
    net_m = inc_m - exp_m
    rate_m = net_m / inc_m if inc_m > 0 else 0.0
    debt_m = value(pay_tot[month], debt_act(month), month, 0.0)
    dsr = debt_m / inc_m if inc_m > 0 else 0.0

    cats = []  # (nom, id, reja, haqiqiy, hisobdagi qiymat, guruh)
    for it in S["expense"]:
        cats.append((it["name"], it["id"], plan_of(it, month), act_of(it, month),
                     value(plan_of(it, month), act_of(it, month), month, se), it.get("group", "")))
    cats.append(("Qarz to'lovlari", "debt", pay_tot[month], debt_act(month), debt_m, ""))

    tot = sum(c[4] for c in cats)
    # diagramma bo'laklari: guruh (Komunal) bitta bo'lak, u birinchi a'zosi turgan joyda turadi
    parts, g_at = [], {}
    for c in cats:
        if not c[5]:
            parts.append([c[0], c[4]])
            continue
        if c[5] not in g_at:
            g_at[c[5]] = len(parts)
            parts.append([c[5], 0.0])
        parts[g_at[c[5]]][1] += c[4]
    ranked = sorted(range(len(parts)), key=lambda i: (-parts[i][1], i))[:6]
    donut = []
    for i in ranked:
        if parts[i][1] > 0:
            donut.append([parts[i][0], parts[i][1], short(parts[i][0]) + " · " + str(jsround(parts[i][1] / tot * 100)) + "%"])
    other = max(0.0, tot - sum(d[1] for d in donut))
    if other > 0.5:
        donut.append(["Boshqa", other, "Boshqa · " + str(jsround(other / tot * 100)) + "%"])

    # --- prognoz koeffitsientlari (ochiq oylar bo'yicha)
    open_months = [j for j in range(12) if j >= ct]
    base_f = sum(net_b[j] for j in open_months)
    scn_f = sum(net_s[j] for j in open_months)
    ratio = max(0.0, scn_f / base_f) if base_f > 0 else 1.0
    avg_net_f = scn_f / len(open_months) if open_months else sum(net_s) / 12.0
    # zaxira maqsadi uchun o'rtacha oylik xarajat: bir oylik xarajatlar (item["month"]) o'rtachaga kirmaydi, qarz to'lovi kiradi
    avg_plan_exp = (sum(plan_of(it, j) for it in S["expense"] if it.get("month") is None for j in range(12)) + sum(pay_tot)) / 12.0

    # --- maqsadlar
    goals = []
    sum_hissa = 0.0
    for g in S["goals"]:
        f = cf(g["cur"])
        target = S["reserveMonths"] * avg_plan_exp if g.get("reserve") else num_or0(g["target"]) * f
        cur_amt, hissa = num_or0(g["current"]) * f, num_or0(g["hissa"]) * f
        if not target > 0:
            goals.append(dict(name=g["name"], active=False))
            continue
        sum_hissa += hissa
        dy, dm = int(g["deadline"][:4]), int(g["deadline"][5:7])
        mdl = max(0, (dy - year) * 12 + dm - m)
        rem = max(0.0, target - cur_amt)
        k = 0 if rem <= 0 else (math.ceil(rem / hissa - 1e-9) if hissa > 0 else None)
        if rem <= 0:
            L = 0
        elif hissa > 0 and ratio > 0:
            L = math.ceil(rem / (hissa * ratio) - 1e-9)
        else:
            L = None
        if rem <= 0:
            st = "done"
        elif hissa <= 0:
            st = "nohissa"
        elif L is None:
            st = "stuck"
        else:
            st = "late" if L > mdl else "ontime"
        eta = None
        if rem > 0 and L is not None and L <= 600:
            idx = year * 12 + (m - 1) + L
            eta = [idx // 12, idx % 12]
        goals.append(dict(name=g["name"], active=True, target=target, mdl=mdl, prog=min(1.0, cur_amt / target), rem=rem,
                          K=k, L=L, status=st, late=(max(0, L - mdl) if L is not None else None),
                          needed=(0 if rem <= 0 else rem / max(1, mdl)), eta=eta, hissa=hissa))

    # --- ogohlantirishlar
    def mon(x):
        return fmt_money(x * fk, cur)

    al = []
    if inc_m > 0 and rate_m < thr["sav"]:
        al.append(("danger" if rate_m < 0 else "warn",
                   "Jamg'arma darajasi %d%% — kamida %d%% bo'lishi kerak" % (jsround(rate_m * 100), jsround(thr["sav"] * 100))))
    if inc_m > 0 and dsr > thr["debt"]:
        al.append(("danger", "Qarz yuki %d%% — %d%% dan oshmasligi kerak" % (jsround(dsr * 100), jsround(thr["debt"] * 100))))
    if sum_hissa > 0 and sum_hissa > avg_net_f:
        al.append(("warn", "Maqsadlarga oylik hissa (" + mon(sum_hissa) + ") qoldiqdan (" + mon(max(0.0, avg_net_f)) + ") oshib ketdi"))
    for (name, _id, plan, act, _v, _g) in cats:
        if act is not None and plan > 0 and (act / plan - 1) > thr["over"]:
            al.append(("danger", "%s: byudjetdan %d%% oshdi" % (name, jsround((act / plan - 1) * 100))))
    for g in goals:
        if g.get("active") and g["status"] == "late":
            al.append(("warn", "%s: muddatdan %d oy kechikadi" % (g["name"], g["late"])))
        elif g.get("active") and g["status"] == "stuck":
            al.append(("warn", "%s: bu senariyda yetib bo'lmaydi" % g["name"]))
    if sum(plan_inc) + sum(act_inc) + sum(plan_exp) + sum(act_exp) == 0:
        al.append(("info", "Hali ma'lumot kiritilmagan: Reja bo'limiga daromad va xarajatlarni kiriting"))
    elif not al:
        al.append(("ok", "Hamma ko'rsatkichlar me'yorda"))
    order = {"danger": 0, "warn": 1, "info": 2, "ok": 3}
    al = sorted(al, key=lambda a: order[a[0]])  # barqaror saralash

    return dict(
        incM=inc_m, expM=exp_m, netM=net_m, rateM=rate_m, debtM=debt_m, dsr=dsr, debtBalM=bal_tot[month],
        nF=len(open_months), baseNetF=base_f, scnNetF=scn_f, ratio=ratio, avgNetF=avg_net_f, avgPlanExp=avg_plan_exp,
        sumHissa=sum_hissa, savEnd=sav_s[11], savEndB=sav_b[11],
        incTot=[sum(inc_b), sum(inc_s)], expTot=[sum(exp_b), sum(exp_s)], netTot=[sum(net_b), sum(net_s)],
        incS=inc_s, expS=exp_s, netS=net_s, incB=inc_b, expB=exp_b, netB=net_b, sav=sav_s, savB=sav_b, debtBal=bal_tot,
        debtPay=pay_tot, donut=donut, goals=goals, alerts=[list(a) for a in al],
        rowsExp=[[c[0], c[4]] for c in cats], loans=loan_out,
    )


# ----------------------------------------------------------------------------- variantlar
def variants(sample):
    """(nom, [(yo'l, qiymat), ...]) - namuna holatiga qo'llanadigan o'zgartirishlar."""
    X = {x["name"]: i for i, x in enumerate(sample["expense"])}  # toifa nomi -> indeks

    def xp(name, field, month):
        return "expense.%d.%s.%d" % (X[name], field, month)

    return [
        ("sample", []),
        ("yopiq-3-oy", [("closedThrough", 3)]),
        ("hammasi-ochiq", [("closedThrough", 0)]),
        ("hammasi-yopiq", [("closedThrough", 12)]),
        ("iyul-qisman", [(xp("Oziq-ovqat", "act", 6), 1500000), (xp("Uy-joy (ijara)", "act", 6), 1500000), ("income.0.act.6", 6500000),
                         ("income.2.act.6", 200), ("debtAct.6", 1500000)]),
        ("katta-oshish", [(xp("Oziq-ovqat", "act", 5), 4000000), (xp("Transport", "act", 5), 1500000), ("income.0.act.5", 3000000)]),
        # Komunal guruhi diagrammada eng katta bo'lak bo'lsin va ochiq oyda reja ustiga chiqsin
        ("komunal-katta", [(xp("Svet (elektr)", "act", 0), 6000000), (xp("Gaz", "act", 0), 3000000), (xp("Svet (elektr)", "act", 5), 5000000),
                           (xp("Gaz", "act", 7), 900000)]),
        ("qarz-turlari", [("loans", [
            dict(id="l1", name="Foizsiz", cur="UZS", bal=6000000, rate=0.0, pay=500000),
            dict(id="l2", name="Dollar krediti", cur="USD", bal=2000, rate=0.12, pay=150),
            dict(id="l3", name="Yetmaydigan", cur="UZS", bal=10000000, rate=0.36, pay=100000),
            dict(id="l4", name="Katta", cur="UZS", bal=80000000, rate=0.22, pay=2500000)])]),
        # haqiqiy qarz to'lovlari: to'liq, kam, nol va qarzdan ko'p to'lov; umumiy summa (narxi) ham kiritilgan
        ("qarz-tolovlari", [("loans.0.paid.0", 1000000), ("loans.0.paid.1", 400000), ("loans.0.paid.2", 0), ("loans.0.paid.3", 25000000),
                            ("loans.1.paid.0", 500000), ("loans.1.paid.4", 100000), ("loans.0.total", 15000000), ("loans.1.total", 20000000)]),
        ("qarz-tez-yopiladi", [("loans", [
            dict(id="l1", name="Tez yopiladi", cur="UZS", bal=3000000, total=10000000, rate=0.24, pay=500000, paid=[500000, 3500000, 700000] + [None] * 9),
            dict(id="l2", name="Dollar", cur="USD", bal=2000, total=None, rate=0.12, pay=150, paid=[None, 300, None, 0] + [None] * 7 + [100]),
            dict(id="l3", name="Boshqa tomondan", cur="UZS", bal=0, total=5000000, rate=0.2, pay=300000, paid=[None] * 12)])]),
        # oy oxiridagi haqiqiy jamg'arma: keyingi oylar hisobi shundan davom etadi
        ("jamgarma-haqiqiy", [("savingsStart", 45000000), ("savAct.2", 80000000), ("savAct.8", 50000000), ("savAct.11", 120000000)]),
        # bir oylik toifalar oddiy toifa kabi hisoblanadi (faqat bitta oyda summasi bor)
        ("bir-oylik", [("expense", sample["expense"] + [dict(id="x90", name="Bir oylik xarajat", cur="UZS", plan=[0] * 5 + [700000] + [0] * 6,
                                                            act=[None] * 5 + [900000] + [None] * 6, month=5)]),
                       ("income", sample["income"] + [dict(id="d90", name="Bir oylik daromad", cur="USD", plan=[0] * 7 + [100] + [0] * 4,
                                                          act=[None] * 12, month=7)])]),
        ("maqsad-turlari", [("goals", [
            dict(id="g1", name="Zaxira", cur="UZS", target=None, deadline="2028-06-30", current=90000000, hissa=600000, reserve=True),
            dict(id="g2", name="Bajarilgan", cur="USD", target=1000, deadline="2027-09-30", current=1500, hissa=50, reserve=False),
            dict(id="g3", name="Hissasiz", cur="UZS", target=20000000, deadline="2029-01-31", current=1000000, hissa=0, reserve=False),
            dict(id="g4", name="Muddati o'tgan", cur="UZS", target=5000000, deadline="2026-03-31", current=100000, hissa=250000, reserve=False),
            dict(id="g5", name="Katta hissa", cur="UZS", target=300000000, deadline="2040-12-31", current=0, hissa=9000000, reserve=False)])]),
        ("kam-daromad", [("income.0.plan", [1500000] * 12), ("income.0.act", [1500000] * 6 + [None] * 6),
                         ("income.1.plan", [0] * 12), ("income.1.act", [0] * 6 + [None] * 6)]),
        ("kurs-va-depozit", [("rate", 13500.0), ("deposit", 0.0), ("savingsStart", 0), ("reserveMonths", 3)]),
    ]


def build_cases():
    with open(os.path.join(ROOT, "tests", "sample-state.json"), encoding="utf-8") as fh:
        sample = json.load(fh)
    cases = []

    def add(vname, patch, month, cur, scn, arrays):
        S = copy.deepcopy(sample)
        for p, v in patch:
            set_path(S, p, v)
        out = model(S, month, cur, scn)
        keep_arrays = ["incS", "expS", "netS", "incB", "expB", "netB", "sav", "savB", "debtBal", "debtPay"]
        exp = {k: v for k, v in out.items() if arrays or k not in keep_arrays}
        cases.append(dict(name="%s/%d/%s/%d" % (vname, month + 1, cur, scn), variant=vname, patch=patch,
                          sel=dict(month=month, cur=cur, scn=scn), expect=exp))

    # namuna: oylar x senariylar
    for month in (0, 2, 5, 6, 8, 11):
        for scn in range(4):
            add("sample", [], month, "UZS", scn, arrays=(month == 5))
    for month, scn in ((5, 0), (5, 2), (8, 0), (8, 1)):
        add("sample", [], month, "USD", scn, arrays=False)
    # boshqa variantlar
    for vname, patch in variants(sample)[1:]:
        for month in (0, 5, 11):
            for scn in (0, 2):
                add(vname, patch, month, "UZS" if month != 5 else "USD", scn, arrays=(month == 5))
    return cases


def main():
    cases = build_cases()
    # bo'sh shablon (state tarkibini JS yaratadi): faqat "ma'lumot yo'q" ogohlantirishi kutiladi
    out = dict(version=1, cases=cases)
    path = os.path.join(ROOT, "tests", "expected.json")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print("OK:", len(cases), "ta holat ->", path, os.path.getsize(path), "bayt")
    s = [c for c in cases if c["name"] == "sample/6/UZS/0"][0]["expect"]
    print("sample/Iyun/UZS/Asosiy: daromad %.0f xarajat %.0f qoldiq %.0f jamg'arma %.2f%% yil oxiri %.0f qarz %.0f yuk %.2f%%" % (
        s["incM"], s["expM"], s["netM"], s["rateM"] * 100, s["savEnd"], s["debtBalM"], s["dsr"] * 100))


if __name__ == "__main__":
    main()
