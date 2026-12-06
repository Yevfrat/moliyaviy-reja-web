// Namuna ma'lumotlar (Excel "namuna" faylidagi bilan bir xil; Komunal toifasi 5 ta qatorga bo'lingan, yig'indisi o'zgarmagan).
// Avtomatik yaratilgan: tools/make_sample.py (manba: tests/sample-state.json). Qo'lda tahrirlamang.
// Muallif ma'lumotlari emas: hammasi o'ylab topilgan, real ko'rinishdagi misol.

const SAMPLE = {
  v: 1,
  sample: true,
  year: 2027,
  rate: 12084.47,
  rateDate: "2026-12-05",
  thr: { sav: 0.2, over: 0.05, debt: 0.35 },
  reserveMonths: 6,
  deposit: 0.15,
  savingsStart: 60000000,
  closedThrough: 6,
  scenarios: [
    { name: "Asosiy", si: 0.0, se: 0.0 },
    { name: "Yaxshi holat", si: 0.1, se: -0.05 },
    { name: "Yomon holat", si: -0.15, se: 0.1 },
    { name: "O'zim belgilayman", si: 0.05, se: 0.0 }
  ],
  income: [
    {
      id: "d1",
      name: "Maosh (oila boshlig'i)",
      cur: "UZS",
      plan: [6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000, 6000000],
      act: [6000000, 6000000, 6000000, 6000000, 6000000, 6000000, null, null, null, null, null, null]
    },
    {
      id: "d2",
      name: "Maosh (turmush o'rtog'i)",
      cur: "UZS",
      plan: [2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000, 2800000],
      act: [2800000, 2800000, 2800000, 2800000, 2800000, 2800000, null, null, null, null, null, null]
    },
    {
      id: "d3",
      name: "Frilans daromadi",
      cur: "USD",
      plan: [150, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150],
      act: [140, 160, 150, 170, 130, 180, null, null, null, null, null, null]
    },
    {
      id: "d4",
      name: "Mukofot va bonus",
      cur: "UZS",
      plan: [0, 0, 800000, 0, 0, 600000, 0, 0, 600000, 0, 0, 2000000],
      act: [0, 0, 800000, 0, 0, 600000, null, null, null, null, null, null]
    },
    {
      id: "d5",
      name: "Boshqa daromad",
      cur: "UZS",
      plan: [300000, 300000, 300000, 300000, 300000, 300000, 300000, 300000, 300000, 300000, 300000, 300000],
      act: [300000, 250000, 300000, 350000, 300000, 300000, null, null, null, null, null, null]
    }
  ],
  expense: [
    {
      id: "x1",
      name: "Uy-joy (ijara)",
      cur: "UZS",
      plan: [1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000, 1500000],
      act: [1500000, 1500000, 1500000, 1500000, 1500000, 1500000, null, null, null, null, null, null]
    },
    {
      id: "x2",
      name: "Suv",
      group: "Komunal",
      cur: "UZS",
      plan: [40000, 40000, 40000, 40000, 40000, 50000, 50000, 50000, 40000, 40000, 40000, 40000],
      act: [40000, 40000, 42000, 40000, 40000, 52000, null, null, null, null, null, null]
    },
    {
      id: "x13",
      name: "Gaz",
      group: "Komunal",
      cur: "UZS",
      plan: [300000, 260000, 160000, 70000, 25000, 20000, 20000, 20000, 30000, 90000, 220000, 300000],
      act: [310000, 270000, 150000, 65000, 20000, 18000, null, null, null, null, null, null]
    },
    {
      id: "x14",
      name: "Svet (elektr)",
      group: "Komunal",
      cur: "UZS",
      plan: [245000, 235000, 235000, 225000, 220000, 215000, 265000, 265000, 215000, 205000, 225000, 245000],
      act: [265000, 275000, 223000, 230000, 215000, 225000, null, null, null, null, null, null]
    },
    {
      id: "x15",
      name: "Ahlat",
      group: "Komunal",
      cur: "UZS",
      plan: [15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000],
      act: [15000, 15000, 15000, 15000, 15000, 15000, null, null, null, null, null, null]
    },
    {
      id: "x16",
      name: "Qo'riqchi",
      group: "Komunal",
      cur: "UZS",
      plan: [50000, 50000, 50000, 50000, 50000, 50000, 50000, 50000, 50000, 50000, 50000, 50000],
      act: [50000, 50000, 50000, 50000, 50000, 50000, null, null, null, null, null, null]
    },
    {
      id: "x3",
      name: "Oziq-ovqat",
      cur: "UZS",
      plan: [2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000],
      act: [2120000, 2200000, 2280000, 2180000, 2240000, 2300000, null, null, null, null, null, null]
    },
    {
      id: "x4",
      name: "Transport",
      cur: "UZS",
      plan: [550000, 550000, 550000, 550000, 550000, 550000, 550000, 550000, 550000, 550000, 550000, 550000],
      act: [520000, 500000, 560000, 510000, 480000, 520000, null, null, null, null, null, null]
    },
    {
      id: "x5",
      name: "Aloqa, internet",
      cur: "UZS",
      plan: [180000, 180000, 180000, 180000, 180000, 180000, 180000, 180000, 180000, 180000, 180000, 180000],
      act: [180000, 180000, 180000, 180000, 180000, 180000, null, null, null, null, null, null]
    },
    {
      id: "x6",
      name: "Ta'lim, kurslar",
      cur: "UZS",
      plan: [400000, 400000, 400000, 400000, 400000, 400000, 150000, 150000, 400000, 400000, 400000, 400000],
      act: [400000, 400000, 400000, 400000, 400000, 400000, null, null, null, null, null, null]
    },
    {
      id: "x7",
      name: "Sog'liq",
      cur: "UZS",
      plan: [250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000],
      act: [200000, 380000, 250000, 150000, 300000, 220000, null, null, null, null, null, null]
    },
    {
      id: "x8",
      name: "Kiyim-kechak",
      cur: "UZS",
      plan: [300000, 300000, 600000, 300000, 300000, 300000, 300000, 300000, 600000, 300000, 300000, 700000],
      act: [210000, 270000, 960000, 360000, 180000, 270000, null, null, null, null, null, null]
    },
    {
      id: "x9",
      name: "Dam olish",
      cur: "UZS",
      plan: [350000, 350000, 350000, 350000, 350000, 350000, 900000, 900000, 350000, 350000, 350000, 500000],
      act: [390000, 320000, 350000, 490000, 420000, 460000, null, null, null, null, null, null]
    },
    {
      id: "x10",
      name: "Sovg'a, marosim",
      cur: "UZS",
      plan: [250000, 250000, 600000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 800000],
      act: [200000, 250000, 1440000, 250000, 250000, 350000, null, null, null, null, null, null]
    },
    {
      id: "x11",
      name: "Xayriya",
      cur: "UZS",
      plan: [100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000, 100000],
      act: [100000, 100000, 150000, 100000, 100000, 100000, null, null, null, null, null, null]
    },
    {
      id: "x12",
      name: "Boshqa xarajat",
      cur: "UZS",
      plan: [250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000, 250000],
      act: [300000, 200000, 250000, 380000, 220000, 280000, null, null, null, null, null, null]
    }
  ],
  debtAct: [1500000, 1500000, 1500000, 1500000, 1500000, 1500000, null, null, null, null, null, null],
  savAct: [null, null, null, null, null, null, null, null, null, null, null, null],
  loans: [
    {
      id: "l1",
      name: "Maishiy texnika krediti",
      cur: "UZS",
      bal: 9600000,
      total: null,
      rate: 0.24,
      pay: 1000000,
      paid: [null, null, null, null, null, null, null, null, null, null, null, null]
    },
    {
      id: "l2",
      name: "Ta'lim krediti",
      cur: "UZS",
      bal: 12000000,
      total: null,
      rate: 0.16,
      pay: 500000,
      paid: [null, null, null, null, null, null, null, null, null, null, null, null]
    }
  ],
  goals: [
    {
      id: "g1",
      name: "Zaxira jamg'armasi",
      cur: "UZS",
      target: null,
      deadline: "2031-12-31",
      current: 20000000,
      hissa: 600000,
      reserve: true
    },
    {
      id: "g2",
      name: "Oila bilan safar",
      cur: "USD",
      target: 2500,
      deadline: "2028-12-31",
      current: 1200,
      hissa: 80,
      reserve: false
    },
    {
      id: "g3",
      name: "Avtomobil xaridi",
      cur: "UZS",
      target: 40000000,
      deadline: "2030-12-31",
      current: 12000000,
      hissa: 500000,
      reserve: false
    },
    {
      id: "g4",
      name: "Uy xaridi",
      cur: "UZS",
      target: 100000000,
      deadline: "2038-12-31",
      current: 25000000,
      hissa: 600000,
      reserve: false
    },
    {
      id: "g5",
      name: "Farzand ta'limi",
      cur: "UZS",
      target: 30000000,
      deadline: "2035-12-31",
      current: 8000000,
      hissa: 250000,
      reserve: false
    }
  ],
  ledger: [],
  years: {},
  ui: { month: 5, view: "home", cur: "UZS", scn: 0, theme: "auto" }
};

/** Namuna holatining mustaqil nusxasi. */
export function sampleState() {
  return JSON.parse(JSON.stringify(SAMPLE));
}
