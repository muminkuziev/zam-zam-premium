# ZAM-ZAM — Bosh ekran (PHASE 1–6) hisoboti

Sana: 2026-12-09 (2-iteratsiya) · Hammasi bulutli muhitda bajarildi (noutbukda hech narsa ishga tushirilmadi). Pullik servis yoqilmadi.

## PHASE 1 — Mavjud loyiha va assetlar
- GitHub'da `restaurant-growth-os` (RGOS) topildi: Next.js + PostgreSQL ko'p-restoranli platforma, Zam Zam unda `DEMO_ONLY` tenant. Unda bron, admin, menyu API, Telegram bor, lekin tasdiqlangan dizayndagi hero yo'q. RGOS'dagi `zam-zam-concept-hero.png` — AI palov rasmi (hero uchun taqiqlangan), ishlatilmadi.
- Zam-Zam uchun alohida repo yo'q. Haqiqiy restoran fotolari, logo fayli (SVG/PNG) yo'q — yagona manba: tasdiqlangan referens rasm.

## PHASE 2 — guzargarden.com/pl auditi (Firecrawl orqali; cloud brauzer proxy saytni bloklagani uchun)
- Arxitektura: bitta uzun landing (`#o-nas, #kuchnia, #gallery, #miejsce, #kontakt, #faq`) + alohida `/menu` va `/reserve` sahifalar. Til prefiksi URL'da (`/pl`, `en/ru/uz`), `og:locale:alternate` bor.
- Hero: sarlavha + 3 CTA (bron, menyu, `tel:`), "Otwarte teraz" (hozir ochiq) jonli statusi.
- Menyu: 14 kategoriya / 127 taom, rasmlar Supabase Storage'da, kategoriya anchor'lari (`/menu#dania`).
- Bron: 1–9 kishi onlayn, 9+ uchun telefon; zal plani bo'yicha stol tanlash; faqat joriy oy.
- Galereya 12 ta webp, Next.js image optimizatsiyasi; FAQ, chegirma qoidalari, Google Maps "Wyznacz trasę" havolasi, Instagram/Facebook/TripAdvisor.
- SEO: har sahifada title/description, OG/Twitter, `robots index,follow`, dinamik share-image.
- Zam-Zam uchun olinadigan g'oyalar (funksional): `/menu` + `/reserve` alohida sahifa, til prefiksli URL, "hozir ochiq" statusi, katta guruhlar uchun telefon yo'nalishi, FAQ. Vizual dizayn olinmadi.

## PHASE 3 — Referens tahlili
Asl rasm 1672×941 (16:9). 1536×864 ga Lanczos bilan keltirildi; barcha o'lchovlar shu o'lchamda.

| Element | Koordinata (x0,y0 → x1,y1) |
|---|---|
| Header balandligi | 0 → 107 |
| Logo tomchi | 110,15 → 187,121 |
| ZAM-ZAM / RESTAURANT | 207,29 → 427,61 / 236,75 → 400,89 |
| Logo to'lqini | 234,99 → 398,130 |
| Navigatsiya (Bosh sahifa … Aloqa) | 499 … 1056, y 47–69; aktiv chiziq 509–588, y 80–83 |
| UZ pill / Telefon pill | 1101,29 98×53 / 1221,30 240×51 |
| Kicker | 99,252 → 482,267 |
| Sarlavha | 2 qator, chap 94, satr oralig'i 83 px |
| Manzil / Ish vaqti | 96,514 / 392,515 |
| Tugmalar | 89,619 294×69 / 402,618 275×71 |
| To'lqin chizig'i | 25 nuqta bo'yicha piksellardan kuzatildi (y 715–813) |
| Carousel nuqtalari | markazlar 735/767/799, y 804, d≈19 |

Ranglar piksellardan olindi (tokens.css ichida har biri qaysi pikseldan olingani yozilgan): turquoise `#078BA8`, sarlavha gradienti `#0A8AA8 → #043E5F`, kicker `#2C93AC`, header `#FDFDFD`, pill `#F3F1EE`, nofaol nuqta `#C5DDDE`, pol kremi `#F9EDE0`.

Shrift tanlovi o'lchab qilindi: 20+ serif shrift sarlavha kengligiga moslab render qilindi va referens bilan SSIM bo'yicha solishtirildi. G'olib: **Noto Serif 700, 72.7 px, letter-spacing −0.05em** (SSIM 72.6%; Lora 50%, Cormorant 55%, Fraunces 58%). Logo: Literata 500. Matn: Cabin 500 (navigatsiya/manzil uchun eng yaqin). Kirill harflari uchun Noto Serif / Source Sans 3. Hammasi self-hosted, OFL litsenziya.

## PHASE 4–5 — Amalga oshirilgan
- Har bir element alohida HTML/CSS/SVG: logo (SVG tomchi + jonli matn + SVG to'lqin), navigatsiya, til menyusi (PL/UZ/RU/EN, klaviatura bilan), `tel:+48797355506`, Google Maps havolasi, 2 CTA, SVG milliy naqsh (chap yuqori), SVG damask naqsh (pastki chap), SVG to'lqin + pol, ishlaydigan carousel.
- Referens butun fon qilib qo'yilmadi. **Faqat interyer fotosurati** referensdan kesib olindi (alohida foto fayl yo'qligi sababli), uning ustidagi bosilgan matn OpenCV inpainting bilan olib tashlandi, matn esa jonli HTML. Pol yog'och teksturasi ham shu yo'l bilan olingan. Milliy naqshlar (chap yuqori va pastki chap) referensdan SVG'ga trace qilingan.
- Arxitektura: `tokens.css` = Zam-Zam Brand Layer, `core.css` = Restaurant Core (brendsiz), `i18n.js` = matnlar.
- Mobil: logo + til + hamburger, foto tepada to'g'ri crop, sarlavha 2 qatorda (320 px'da ham), to'liq kenglikdagi CTA'lar, to'lqin, naqsh, nuqtalar. 320/375/390/430/768/1024/1440/1536/1920 da gorizontal overflow yo'q (Playwright `scrollWidth` bilan tekshirildi).
- Carousel: nuqtalar, ←/→/Home/End, mobil swipe, 7 s avto-aylanish (hover/focus/yashirin tabda to'xtaydi), `prefers-reduced-motion` da avto-aylanish o'chadi. Matn slaydlar bilan o'zgarmaydi — faqat foto.

## PHASE 6 — Vizual taqqoslash (o'lchangan)
Metod: Playwright (Chrome) 1536×864, DPR 1, `?static` (avto-aylanish o'chiq). Referens bilan piksel-piksel solishtiriladi (`tools/compare.py`):
- **SSIM** (scikit-image, CIELAB yorug'lik kanali) — tuzilma o'xshashligi;
- **ΔE2000** (CIEDE2000) — rang farqi; "yaqin piksel" = ΔE < 10 bo'lgan piksellar ulushi;
- elementlar bbox'i (ink-mask) bo'yicha koordinata farqi (`tools/bbox.py`).

### Natija: 1-iteratsiya → hozirgi holat
| Hudud | SSIM | O'rtacha ΔE | Yaqin piksellar | (1-iteratsiya SSIM) |
|---|---|---|---|---|
| **Butun kadr** | **93.0%** | 2.75 | **96.0%** | 86.9% |
| Header | 86.4% | 3.59 | 93.4% | 79.9% |
| Logo | 79.8% | 5.53 | 90.3% | 63.3% |
| Navigatsiya + til + telefon | 81.9% | 3.91 | 91.3% | 81.9% |
| Tipografiya (kicker + sarlavha) | 74.9% | 5.51 | 89.4% | 73.6% |
| Manzil / ish vaqti | 69.5% | 8.24 | 83.5% | 69.5% |
| Tugmalar | 76.8% | 5.70 | 89.1% | 76.8% |
| Interyer kompozitsiyasi | 99.3% | 1.52 | 99.9% | 91.9% |
| Milliy naqsh (chap yuqori) | 96.5% | 2.56 | 98.9% | 51.5% |
| To'lqin + pol | 97.4% | 1.32 | 99.8% | 93.2% |
| Carousel nuqtalari | 96.1% | 1.30 | 98.8% | 95.2% |

Nima o'zgardi (2-iteratsiya):
1. **Milliy naqsh** referensdan rang bo'yicha qatlamlarga ajratilib (k-means, 6 rang) SVG konturlarga trace qilindi (`tools/assets/trace.py`) — 51% → 96.5%.
2. **Logo tomchisi va to'lqini** referens siluetidan silliq vektor konturga moslab chizildi (`fit_logo.py`) — ZAM-ZAM/RESTAURANT jonli matn bo'lib qoldi. Logo 63% → 80%.
3. **Interyer foto** referens bilan bir xil piksel to'riga keltirildi (1036 px variant, `srcset`) — brauzer qayta o'lchamlamaydi. 92% → 99.3%.
4. **Pol**: yog'och tekstura to'rga moslandi, pastki chap damask naqshi SVG'ga trace qilindi, fon gradienti referensdan 64 px qadam bilan o'lchandi. 93% → 97.4%.
5. Sarlavha joylashuvi SSIM bo'yicha avtomatik sozlandi (`tools/tune.py`), oq "glow" kuchaytirildi.
6. Navigatsiya uchun 18 ta sans shrift sinaldi; Asap trialda yaxshiroq chiqdi, lekin to'liq sahifada 81.9% → 79.6% ga tushirdi, shuning uchun Cabin qoldirildi.

**95% maqsad:** "yaqin piksellar" (ΔE2000 < 10) bo'yicha **96.0% — bajarildi**. Qattiqroq SSIM mezoni bo'yicha **93.0% — hali 2 punkt kam**. Qolgan farqning asosiy qismi matnli hududlarda (sarlavha, manzil, tugmalar): referensdagi harflar AI generatsiya qilgan noma'lum shriftda, brauzer esa haqiqiy ochiq shriftni render qiladi. Matnni rasmga aylantirsak SSIM oshadi, lekin bu taqiqlangan (matn jonli, tarjima qilinadigan va SEO uchun o'qiladigan bo'lishi shart), shuning uchun buni qilmadim.

Elementlar joylashuvi: 21 ta o'lchangan elementning ko'pchiligi referensdan 0–4 px farqda.

GitHub Actions (`.github/workflows/visual-qa.yml`) har push'da shu o'lchovni qayta bajaradi va moslik 92% SSIM / 95% yaqin piksel bazasidan tushsa xato beradi.

## Egasidan kerak bo'ladigan narsalar
- Interyerning asl yuqori sifatli fotosurati (hozirgisi referensdan kesilgan, ~1128 px) va 2–3 slayd uchun qo'shimcha haqiqiy foto. Hozir 2- va 3-slaydlar o'sha interyer fotoning boshqa crop'lari (vaqtinchalik).
- Logo'ning asl vektor fayli (bo'lsa).
- Ish vaqtini tasdiqlash (09:00–23:00 dizayndan olingan).
- "Menyuni ko'rish" va "Stol band qilish" hozircha `#menu` / `#reservation` ga olib boradi; bu bo'limlar PHASE 7 da quriladi.

## Fayllar
`site/` — ishlaydigan sayt (`index.html` ni brauzerda ochish kifoya). `qa/latest/` — skrinshotlar, side-by-side, overlay, diff xaritasi, metrics JSON. `qa/reference/` va `docs/reference/` — tasdiqlangan referens. `tools/` — QA skriptlari; `tools/assets/` — assetlarni referensdan chiqarish/trace qilish skriptlari.
