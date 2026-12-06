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
| **Oy** | Har bir daromad va xarajat uchun reja va haqiqatni solishtirish, tez qo'shish (`+ Qo'shish`), oyni yopish va qayta ochish. Alohida blokda **faqat shu oyga xos** yangi daromad va xarajatlar |
| **Varaq** | Xarajat varag'i: kunlik va kutilmagan xarajatlarni nomi, summasi, turi (toifa) va statusi (foydali / foydasiz) bilan yozish. Sana va soat o'zi qo'yiladi, yozuvlar Oy va Bosh sahifaga o'zi qo'shiladi |
| **Reja** | Daromad manbalari va xarajat toifalari (har oy bir xil yoki oyma-oy o'zgaruvchan), so'm va dollarda. Toifalarni guruhlash mumkin, masalan **Komunal**: Suv, Gaz, Svet (elektr), Ahlat, Qo'riqchi. Pastda bir oylik yozuvlar ro'yxati |
| **Maqsad** | Jamg'arma (yil boshidagi va har oy oxiridagi haqiqiy summani kiritish) va maqsadlar (zaxira, safar, avtomobil, uy...): narxi, qancha yig'ildi, pul qo'shish / chiqarish, qachon yetib borasiz |
| **Qarz** | Kreditlar: umumiy narxi, qoldiq, foiz, oylik to'lov jadvali va **oyma-oy haqiqiy to'lovni kiritish**, to'langan qismi, qarzdan to'liq qutulish sanasi |
| **Sozlamalar** | Yillar ro'yxati, dollar kursi, ogohlantirish chegaralari, senariy foizlari, yorug'/qorong'i rejim, zaxira nusxa, Excel fayllar |

Qo'shimcha: so'm va dollar o'rtasida bir tugma bilan almashish, oldingi amalni qaytarish ("Qaytarish"), diagrammalarda sichqoncha yoki barmoq bilan tafsilot ko'rish.

## Yillar va oylar

Har yilning o'z daromad va xarajat rejasi, haqiqiy summalari, qarzlari va jamg'armasi alohida saqlanadi: 2026-yilga o'tsangiz, 2027-yil raqamlari ko'rinmaydi.

- **Yil tugmasi** (yuqori panelda, masalan `2027 ⌄`) yoki oy nomi: yil va oyni tanlash oynasi ochiladi. Oyni ‹ › bilan almashtirganda yil chegarasidan ham o'tadi.
- **Yangi yil**: yil tanlanadi, so'ng *Bo'sh reja* (toifalar qoladi, summalar nol) yoki *Rejadan nusxa* (reja summalari ham ko'chadi; haqiqiy summalar hech qachon ko'chmaydi). Oldingi yil bo'lsa, uning oxiridagi jamg'arma yil boshiga yoziladi va to'lanmagan qarzlar qoldig'i bilan ko'chadi. O'tib ketgan oylar avtomatik "yopilgan" bo'ladi.
- **Sozlamalar → Yillar**: yillar ro'yxati, yilni ochish va o'chirish ("Qaytarish" bilan). Hamma yil uchun umumiy: dollar kursi, chegaralar, senariylar, maqsadlar va xarajat varag'i.

## Bir oylik yozuvlar

Faqat bitta oyga tegishli yangi daromad yoki xarajat (masalan, mashina ta'miri, to'y, bonus) **Oy** sahifasidagi alohida blokda qo'shiladi: *Yangi xarajat* / *Yangi daromad*. Nomi, oyi, summasi va holati (rejada yoki to'langan / olingan) yoziladi. Bunday yozuv boshqa oylarda ko'rinmaydi, oylik o'rtacha rejaga va zaxira maqsadiga kirmaydi, lekin shu oyning jamiga qo'shiladi. Hammasi **Reja** sahifasining pastida ham ro'yxat bo'lib turadi.

## Qarz va jamg'armani yuritish

- **Qarz**: umumiy narxi (to'liq summa) va yil boshidagi qoldiq kiritiladi; jami to'langan qismi shulardan hisoblanadi. Oyma-oy to'lov katakchalarini bosib, shu oyda haqiqatda qancha to'langanini yozasiz: yashil katakcha kiritilgan to'lov, xira katakcha jadvaldagi to'lov. Qoldiq va qarzdan qutulish sanasi shunga qarab qayta hisoblanadi.
- **Jamg'arma**: yil boshidagi summani o'zgartirish mumkin. Oy oxiridagi haqiqiy jamg'armani kiritsangiz, keyingi oylar hisobi shu summadan davom etadi.
- **Maqsad**: narxi (maqsad summasi) va muddatini o'zgartirish, pul qo'shish, chiqarish yoki jami jamg'arilgan summani to'g'ridan-to'g'ri yozish mumkin.

## Xarajat varag'i

Har kuni va kutilmaganda qilingan xarajatni darrov yozib borish uchun alohida varaq (pastdagi **Varaq** bo'limi yoki **Xarajat** tugmasi). Notion jadvaliga o'xshab, har yozuvda bir nechta xususiyat bor:

| Xususiyat | Qiymatlar |
| --- | --- |
| Nomi | Masalan, "Chips Cheers". Oldin yozilgan nomni qayta tanlasangiz, toifa, status va summa o'zi to'ldiriladi |
| Summa | So'm yoki dollar (toifaning valyutasida) |
| Turi (toifa) | Reja bo'limidagi har qanday xarajat toifasi, shu jumladan Komunal ichidagi Suv, Gaz, Svet... |
| Status | Foydali yoki Foydasiz |
| Xarajat qanday? | Kunlik yoki Kutilmagan |
| Sana va soat | Saqlagan paytingizda o'zi yoziladi; kerak bo'lsa o'zgartirish mumkin |

Varaq kunlar bo'yicha guruhlanadi ("Bugun", "Kecha"...), har kunning jami summasi ko'rinadi. Davr, xarajat turi, toifa va status bo'yicha filtr bor, foydali va foydasiz xarajatlar ulushi alohida ko'rsatiladi.

**Hisobga o'zi qo'shiladi.** Yozuv sanasi qaysi yilga tegishli bo'lsa, o'sha yilning shu toifasiga va shu oyiga qo'shiladi, shuning uchun Oy, Bosh sahifa, diagrammalar va ogohlantirishlar o'zi yangilanadi. Oy sahifasida varaqdan kelgan summa "varaq" belgisi bilan ko'rinadi. Qo'lda kiritilgan summa ham saqlanadi (jami = qo'lda kiritilgan + varaq). Boshqa yilga tegishli yozuv o'sha yilni ochganda hisobga olinadi; rejada umuman yo'q yilning yozuvlari yil qo'shilguncha faqat varaqda qoladi. Bir oylik toifalar varaqda tanlanmaydi.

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

## Android ilova (APK)

Telefon uchun alohida Android ilovani ham yig'ish mumkin: u shu veb-ilovani ichki oynada (WebView) ochadi. Internet ruxsati so'ralmaydi, ma'lumot telefonning ichida qoladi, zaxira nusxa telefonning "Saqlash" oynasi orqali saqlanadi.

```powershell
py -I -X utf8 tools/build_apk.py
```

Natija: `dist/Moliyaviy-reja.apk`. Gradle kerak emas: skript JDK 17 va Android SDK vositalaridan (aapt2, javac, d8, zipalign, apksigner) foydalanadi; kerakli papkalar `tools/build_apk.py` boshida yozilgan. Imzo kaliti loyihadan tashqarida saqlanadi va repoga tushmaydi. Ilovani keyinchalik yangilash uchun doim shu kalit bilan imzolash shart, shuning uchun kalitni yo'qotmang.

## Hisoblash qoidalari (qisqacha)

- **Yopilgan oy**: kiritilgan haqiqiy summa hisobga olinadi; kiritilmagan toifa uchun reja olinadi.
- **Ochiq (hali yopilmagan) oy** — prognoz: har toifa uchun *kiritilgan summa* va *reja (+ senariy foizi)* dan kattasi olinadi. Senariy foizlari faqat ochiq oylarga ta'sir qiladi.
- **Qarz**: oylik foiz = yillik foiz / 12. Har oy to'lov = `min(kiritilgan haqiqiy to'lov yoki oylik to'lov, qoldiq + foiz)`. To'lov jadvali avtomatik tuziladi va xarajatlarga "Qarz to'lovlari" qatori sifatida qo'shiladi. Senariylar qarz to'lovini o'zgartirmaydi. To'langan qismi = umumiy narxi - qoldiq.
- **Jamg'arma**: oy oxiridagi jamg'arma = oy boshi + oy qoldig'i + oy boshidagi jamg'arma × depozit foizi / 12. Oy oxiri uchun haqiqiy jamg'arma kiritilgan bo'lsa, o'sha oy shu summa bo'ladi va keyingi oylar undan davom etadi.
- **Maqsad**: qolgan oylar soni va oylik hissa bo'yicha erishish sanasi taxmin qilinadi. Zaxira maqsadi = zaxira oylari × o'rtacha oylik xarajat rejasi (qarz to'lovi bilan, bir oylik xarajatlarsiz).
- **Bir oylik toifa**: oddiy toifa kabi hisoblanadi, lekin summasi faqat o'z oyida bor. "To'landi / olindi" holatida reja nol, haqiqiy summa kiritilgan bo'ladi (senariylar uni o'zgartirmaydi).
- **Ogohlantirishlar**: jamg'arma darajasi chegaradan past, toifa rejadan chegaradan ko'p oshgan, qarz yuki yuqori, zaxira yetarli emas, maqsad muddatga yetmaydi.
- **Dollar**: ko'rsatish valyutasi o'zgarganda barcha summalar Sozlamalardagi kurs bo'yicha qayta hisoblanadi (hisob-kitob doim so'mda yuradi).
- **Xarajat varag'i**: ochiq yilga tegishli yozuvlar toifaning shu oydagi haqiqiy summasiga qo'shiladi (jami = qo'lda kiritilgan + varaq). Toifa valyutasi keyin o'zgartirilsa, yozuvlar kurs bo'yicha qayta hisoblanadi.
- **Yillar**: ochiq yilning ma'lumoti holatning o'zida turadi, boshqa yillarniki alohida saqlanadi; yilni almashtirish ikki yilning ma'lumotini o'rin almashtiradi, shuning uchun hisob-kitob yilni bilmaydi.
- **Guruhlar** (masalan, Komunal): guruhdagi toifalar ro'yxatda birga turadi, guruh qatorida ularning jami ko'rinadi, diagrammada guruh bitta bo'lak bo'ladi. Hisob-kitobda har toifa baribir alohida hisoblanadi.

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

Bu `tests/expected.json` ni yangilaydi. Keyin mahalliy serverda `tests/index.html` sahifasini oching: u 112 ta holat bo'yicha JS natijalarini Python natijalari bilan solishtiradi. Shuningdek guruhlar, yillar (yangi yil, almashtirish, o'chirish), bir oylik toifalar, qarz to'lovlari, jamg'arma, xarajat varag'i, sana va soat yordamchilari va eski ma'lumotni yangi ko'rinishga ko'chirishni tekshiradi (jami 3200 dan ortiq tekshiruv) va "Hammasi to'g'ri" yoki xatolarni ko'rsatadi.

Namuna ma'lumotlar (`js/sample-data.js`, `tests/sample-state.json`) `py -I -X utf8 tools/make_sample.py` bilan yaratiladi; ularni qo'lda tahrirlamang.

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
  group.js              xarajat toifalarini guruhlash (Komunal va boshqalar), sof funksiyalar
  ledger.js             xarajat varag'i mantig'i: filtr, kunlar bo'yicha jamlash, hisobga qo'shish (sof funksiyalar)
  years.js              yillar: ro'yxat, almashtirish, yangi yil yaratish, o'chirish (sof funksiyalar)
  store.js              holat va saqlash (localStorage, zaxira nusxa)
  defaults.js           bo'sh shablon, ma'lumotni tekshirish va tozalash, eski ma'lumotni ko'chirish
  format.js             raqam, pul, sana va soat formatlari (o'zbekcha)
  charts.js             SVG diagrammalar (ustunli, chiziqli, halqa)
  ui.js                 ikonkalar, pastdan chiquvchi oyna, xabarlar, forma maydonlari
  native.js             Android ilovasi bilan ko'prik (brauzerda hech narsa qilmaydi)
  sample-data.js        namuna ma'lumotlar (tools/make_sample.py yaratadi)
  views/                ekranlar: home, month, ledger, plan, goals, debts, settings;
                        shuningdek year (yil tanlash) va oneoff (bir oylik yozuvlar)
manifest.webmanifest    o'rnatiladigan ilova (PWA) tavsifi
sw.js                   internetsiz ishlash uchun service worker
icons/                  ilova ikonkalari
excel/                  Excel fayllar
android/                Android ilovasi qobig'i (WebView), manifest va resurslar
tests/, tools/          hisob tekshiruvi, namuna yaratish va APK yig'ish vositalari
docs/screenshots/       README uchun rasmlar
```

## Texnologiya

Faqat brauzerning o'z imkoniyatlari: HTML, CSS (o'zgaruvchilar, grid), JavaScript (ES modullari), SVG diagrammalar, `localStorage`, `service worker`. Uchinchi tomon kutubxonalari va shriftlari yo'q, shuning uchun ilova tez ochiladi va tashqi saytlarga so'rov yubormaydi.
