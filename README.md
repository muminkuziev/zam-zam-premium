# Zam-Zam Restaurant — premium web platform

Approved homepage design (`docs/reference/1000189435.png`) implemented as live HTML/CSS/SVG.
**The reference image is the final design authority — implement, do not redesign.**

## Status
- Phase 1–6 done: desktop hero (1536×864), responsive mobile/tablet (320–1920 px), working carousel, PL/UZ/RU/EN switcher, `tel:` and Google Maps links.
- Measured match vs reference: **SSIM 93.0 %**, **96.0 %** of pixels within ΔE2000 < 10. Method and per-region numbers: [`docs/REPORT.md`](docs/REPORT.md).
- Next: Phase 7 (menu, about, gallery, reservation, FAQ, footer sections).

## Structure
```
site/                     static site (open site/index.html, or serve the folder)
  assets/css/tokens.css   Zam-Zam brand layer (colours sampled from the reference, fonts)
  assets/css/core.css     restaurant core layout/components (brand-agnostic)
  assets/js/i18n.js       PL / UZ / RU / EN strings
  assets/js/hero.js       language menu, mobile nav, carousel (dots, keys, swipe, reduced motion)
  assets/svg/             traced national ornament
  assets/img/             interior photo, floor texture, favicon
docs/REPORT.md            audit + measurement report (Uzbek)
docs/reference/           approved reference (original 1672×941)
qa/reference/             reference normalised to 1536×864
qa/latest/                latest screenshots, side-by-side, overlay, diff map, metrics
tools/                    Playwright QA: compare.py, bbox.py, responsive.py, functional.py, tune.py
tools/assets/             asset extraction / tracing scripts used to build site/assets
.github/workflows/        Visual QA on GitHub Actions
```

## Run the QA locally or in CI
```
pip install -r tools/requirements.txt
(cd site && python -m http.server 8080 --bind 127.0.0.1 &)
CHROME=/usr/bin/google-chrome python tools/compare.py qa/out/desktop
python tools/responsive.py qa/out/breakpoints
python tools/functional.py
```

## Open items needing the owner
- Original high-resolution interior photos (current photo is cut from the reference; slides 2–3 are temporary crops of it).
- Vector logo file, if one exists.
- Confirm opening hours (09:00–23:00 is taken from the design).

Fonts: Noto Serif, Literata, Cabin, Source Sans 3 — SIL OFL 1.1, self-hosted.
