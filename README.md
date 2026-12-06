# Moliyaviy reja

Oilaviy byudjetni yuritish uchun oddiy va zamonaviy veb-ilova: **daromad, xarajat, jamg'arma, maqsadlar va qarzlar** bir joyda.
Telefonda ham, kompyuterda ham qulay ishlaydi. Hech narsa o'rnatish shart emas, ro'yxatdan o'tish ham kerak emas.

**Ochish:** https://yevfrat.github.io/moliyaviy-reja-web/

<p align="center">
  <img src="docs/screenshots/telefon-bosh-qorongi.jpg" alt="Bosh sahifa (telefon, qorong'i rejim)" width="230">
  <img src="docs/screenshots/telefon-diagramma-qorongi.jpg" alt="Yil bo'yicha diagramma (telefon)" width="230">
  <img src="docs/screenshots/telefon-oy-yorugh.jpg" alt="Oy sahifasi (telefon, yorug' rejim)" width="230">
</p>
<p align="center">
  <img src="docs/screenshots/kompyuter-bosh-qorongi.jpg" alt="Bosh sahifa (kompyuter)" width="720">
</p>

## Nimalar bor

| Bo'lim | Nima qiladi |
| --- | --- |
| **Bosh** | Tanlangan oy xulosasi, jamg'arma darajasi, qarz yuki, zaxira, yil bo'yicha diagrammalar, xarajatlar tarkibi, ogohlantirishlar va "Agar..." senariylari |
| **Oy** | Har bir daromad va xarajat uchun reja va haqiqatni solishtirish, tez qo'shish (`+ Qo'shish`), oyni yopish va qayta ochish |
| **Reja** | Daromad manbalari va xarajat toifalari (har oy bir xil yoki oyma-oy o'zgaruvchan), so'm va dollarda |
| **Maqsad** | Maqsadlar (zaxira, safar, avtomobil, uy...): qancha yig'ildi, qachon yetib borasiz, oylik hissa yetarlimi |
| **Qarz** | Kreditlar, oylik to'lov jadvali, to'langan qismi, foiz xarajati, qarzdan to'liq qutulish sanasi |
| **Sozlamalar** | Dollar kursi, ogohlantirish chegaralari, senariy foizlari, yorug'/qorong'i rejim, zaxira nusxa, Excel fayllar |

Qo'shimcha: so'm va dollar o'rtasida bir tugma bilan almashish, oldingi amalni qaytarish ("Qaytarish"), diagrammalarda sichqoncha yoki barmoq bilan tafsilot ko'rish.

## Ma'lumotlaringiz xavfsiz

- Hamma ma'lumot **faqat sizning qurilmangizdagi brauzerda** (`localStorage`) saqlanadi.
- Hech qanday server, hisob, kuzatuv (analytics) yoki cookie yo'q. Hech narsa internetga yuborilmaydi.
- Brauzer ma'lumotlari tozalansa, ilova ma'lumotlari ham o'chadi. Shuning uchun **Sozlamalar → Zaxira nusxa yuklab olish (JSON)** orqali vaqti-vaqti bilan nusxa oling. Boshqa qurilmaga o'tish uchun ham shu fayl kerak: "Zaxira nusxadan tiklash".
- Bu repodagi barcha raqamlar to'qib chiqarilgan **namuna**. Haqiqiy ma'lumotlar repoga tushmaydi.

## Telefonga ilova kabi o'rnatish

- **iPhone (Safari):** Ulashish tugmasi → *Bosh ekranga qo'shish*.
- **Android (Chrome):** ⋮ menyu → *Ilovani o'rnatish* (yoki *Bosh ekranga qo'shish*).
- **Kompyuter (Chrome / Edge):** manzil satridagi o'rnatish belgisi.

O'rnatilgach ilova alohida oynada ochiladi va internet bo'lmaganda ham ishlaydi (oxirgi ochilgan nusxa saqlanib qoladi).

## Hisoblash qoidalari (qisqacha)

- **Yopilgan oy**: kiritilgan haqiqiy summa hisobga olinadi; kiritilmagan toifa uchun reja olinadi.
- **Ochiq (hali yopilmagan) oy** — prognoz: har toifa uchun *kiritilgan summa* va *reja (+ senariy foizi)* dan kattasi olinadi. Senariy foizlari faqat ochiq oylarga ta'sir qiladi.
- **Qarz**: oylik foiz = yillik foiz / 12. Har oy to'lov = `min(oylik to'lov, qoldiq + foiz)`. To'lov jadvali avtomatik tuziladi va xarajatlarga "Qarz to'lovlari" qatori sifatida qo'shiladi. Senariylar qarz to'lovini o'zgartirmaydi.
- **Jamg'arma**: oy oxiridagi jamg'arma = oy boshi + oy qoldig'i + oy boshidagi jamg'arma × depozit foizi / 12.
- **Maqsad**: qolgan oylar soni va oylik hissa bo'yicha erishish sanasi taxmin qilinadi. Zaxira maqsadi = zaxira oylari × o'rtacha oylik xarajat rejasi (qarz to'lovi bilan).
- **Ogohlantirishlar**: jamg'arma darajasi chegaradan past, toifa rejadan chegaradan ko'p oshgan, qarz yuki yuqori, zaxira yetarli emas, maqsad muddatga yetmaydi.
- **Dollar**: ko'rsatish valyutasi o'zgarganda barcha summalar Sozlamalardagi kurs bo'yicha qayta hisoblanadi (hisob-kitob doim so'mda yuradi).

## Kompyuterda ishga tushirish

Ilova oddiy statik fayllardan iborat (qurish bosqichi va kutubxonalar yo'q), lekin brauzer ES modullari uchun `file://` emas, `http://` talab qiladi. Papkada kichik server ishga tushiring:

```powershell
py -m http.server 8000
```

So'ng brauzerda http://localhost:8000 manzilini oching.

## Tekshiruv

Hisob mexanizmi (`js/calc.js`) mustaqil yozilgan Python modeli bilan solishtiriladi:

```powershell
py -I tools/mirror_web.py
```

Bu `tests/expected.json` ni yangilaydi. Keyin mahalliy serverda `tests/index.html` sahifasini oching: u 80 dan ortiq holat bo'yicha JS natijalarini Python natijalari bilan solishtirib, "hammasi mos" yoki farqlarni ko'rsatadi.

## Excel fayllar

`excel/` papkasida xuddi shu reja Excel ko'rinishida:

- `Moliyaviy_reja_2027_namuna.xlsx` — namuna ma'lumotlar bilan
- `Moliyaviy_reja_2027_bosh.xlsx` — bo'sh shablon

Ularni ilovaning **Sozlamalar** bo'limidan ham yuklab olish mumkin. Veb-ilova va Excel bir xil g'oyaga asoslangan, lekin veb-versiyada "oyni yopish" tushunchasi bor va qarz to'lovi senariylar bilan o'zgarmaydi.

## Papkalar tuzilmasi

```text
index.html              ilova qobig'i
css/app.css             dizayn tizimi (yorug' va qorong'i rejim, telefon va kompyuter maketi)
js/
  app.js                yo'naltirish (routing), qobiq, oynalar, hodisalar
  calc.js               barcha hisob-kitoblar (sof funksiya, DOM yo'q)
  store.js              holat va saqlash (localStorage, zaxira nusxa)
  defaults.js           bo'sh shablon, ma'lumotni tekshirish va tozalash
  format.js             raqam, pul, sana formatlari (o'zbekcha)
  charts.js             SVG diagrammalar (ustunli, chiziqli, halqa)
  ui.js                 ikonkalar, pastdan chiquvchi oyna, xabarlar, forma maydonlari
  sample-data.js        namuna ma'lumotlar
  views/                ekranlar: home, month, plan, goals, debts, settings
manifest.webmanifest    o'rnatiladigan ilova (PWA) tavsifi
sw.js                   internetsiz ishlash uchun service worker
icons/                  ilova ikonkalari
excel/                  Excel fayllar
tests/, tools/          hisob tekshiruvi va yordamchi vositalar
docs/screenshots/       README uchun rasmlar
```

## Texnologiya

Faqat brauzerning o'z imkoniyatlari: HTML, CSS (o'zgaruvchilar, grid), JavaScript (ES modullari), SVG diagrammalar, `localStorage`, `service worker`. Uchinchi tomon kutubxonalari va shriftlari yo'q, shuning uchun ilova tez ochiladi va tashqi saytlarga so'rov yubormaydi.
