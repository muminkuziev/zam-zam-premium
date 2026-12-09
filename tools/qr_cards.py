"""Print-ready QR table cards for Zam-Zam QR ordering.

Usage: python3 tools/qr_cards.py tables.json OUT_DIR [BASE_URL]
tables.json = [{"no": 1, "token": "..."}, ...]  (export from public.dining_tables;
tokens are secret-ish, keep that file out of git).
Writes OUT_DIR/zamzam-stol-qr-A4.pdf (4 cards per A4, cut lines) and
OUT_DIR/stol-NN.pdf (single A6 card each). Fonts are converted from site/assets/fonts.
"""
import io, json, os, sys
import qrcode, cairosvg
from fontTools.ttLib import TTFont
from reportlab.lib.pagesizes import A4, A6
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as RLFont
from reportlab.pdfgen import canvas

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, "site", "assets", "fonts")
TEAL, TEAL_DARK, NAVY, KICKER = "#078BA8", "#07546B", "#12394D", "#2C93AC"
CREAM, GOLD = "#FBF8F3", "#E8CDAA"


def load_fonts(tmp):
    for name, f in [("Display", "noto-serif-latin-700-normal"), ("Logo", "literata-latin-500-normal"),
                    ("Sans", "cabin-latin-500-normal"), ("SansB", "cabin-latin-600-normal")]:
        t = TTFont(os.path.join(FONTS, f + ".woff2")); t.flavor = None
        p = os.path.join(tmp, f + ".ttf"); t.save(p)
        pdfmetrics.registerFont(RLFont(name, p))


def logo_png():
    svg = open(os.path.join(ROOT, "site", "assets", "img", "favicon.svg"), "rb").read()
    return ImageReader(io.BytesIO(cairosvg.svg2png(bytestring=svg, output_width=440)))


def draw_qr(c, data, x, y, size):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=0)
    q.add_data(data); q.make(fit=True)
    m = q.get_matrix(); n = len(m); cell = size / n
    c.setFillColor(NAVY)
    for r, row in enumerate(m):
        for col, on in enumerate(row):
            if on:
                c.rect(x + col * cell, y + size - (r + 1) * cell, cell + 0.15, cell + 0.15, stroke=0, fill=1)


def card(c, x, y, w, h, no, url, logo):
    """One A6 card with its lower-left corner at (x, y)."""
    c.saveState()
    c.setFillColor(CREAM); c.rect(x, y, w, h, stroke=0, fill=1)
    pad = 5 * mm
    c.setStrokeColor(TEAL); c.setLineWidth(1.2)
    c.roundRect(x + pad, y + pad, w - 2 * pad, h - 2 * pad, 5 * mm, stroke=1, fill=0)
    c.setStrokeColor(GOLD); c.setLineWidth(0.6)
    c.roundRect(x + pad + 1.6 * mm, y + pad + 1.6 * mm, w - 2 * pad - 3.2 * mm, h - 2 * pad - 3.2 * mm, 3.8 * mm, stroke=1, fill=0)
    cx = x + w / 2
    Y = lambda mm_from_top: y + h - mm_from_top * mm  # layout in mm from the card's top edge
    lw = 9.5 * mm; lh = lw * 117 / 88
    c.drawImage(logo, cx - lw / 2, Y(11) - lh, lw, lh, mask="auto")
    c.setFillColor(TEAL_DARK); c.setFont("Logo", 18)
    c.drawCentredString(cx, Y(31), "ZAM-ZAM")
    c.setFillColor(KICKER); c.setFont("SansB", 6.2)
    c.drawCentredString(cx, Y(35.5), "O‘ZBEK VA TOJIK OSHXONASI")
    c.setStrokeColor(GOLD); c.setLineWidth(0.6); c.line(cx - 12 * mm, Y(39), cx + 12 * mm, Y(39))
    c.setFillColor(NAVY); c.setFont("SansB", 11)
    c.drawCentredString(cx, Y(46), "S T O L")
    c.setFillColor(TEAL_DARK); c.setFont("Display", 56)
    c.drawCentredString(cx, Y(66), str(no))
    qs = 48 * mm; tile = qs + 7 * mm
    c.setFillColor("#FFFFFF"); c.setStrokeColor("#D9E7EA"); c.setLineWidth(0.6)
    c.roundRect(cx - tile / 2, Y(71) - tile, tile, tile, 4 * mm, stroke=1, fill=1)
    draw_qr(c, url, cx - qs / 2, Y(71) - tile + 3.5 * mm, qs)
    c.setFillColor(NAVY); c.setFont("SansB", 10.5)
    c.drawCentredString(cx, Y(133), "Skanerlang va buyurtma bering")
    c.setFillColor("#5A7685"); c.setFont("Sans", 7.8)
    c.drawCentredString(cx, Y(138), "Zeskanuj i zamów  ·  Scan to order")
    c.restoreState()


def main():
    tables = sorted(json.load(open(sys.argv[1])), key=lambda t: t["no"])
    out = sys.argv[2]; base = sys.argv[3] if len(sys.argv) > 3 else "https://zam-zam-premium.onrender.com/menu/"
    os.makedirs(out, exist_ok=True)
    tmp = os.path.join(out, ".fonts"); os.makedirs(tmp, exist_ok=True)
    load_fonts(tmp); logo = logo_png()
    url = lambda t: f"{base}?t={t['token']}"

    W, H = A4; w, h = A6
    c = canvas.Canvas(os.path.join(out, "zamzam-stol-qr-A4.pdf"), pagesize=A4)
    c.setTitle("Zam-Zam — stol QR kodlari (1–12)"); c.setAuthor("Zam-Zam")
    for i in range(0, len(tables), 4):
        for j, t in enumerate(tables[i:i + 4]):
            card(c, (j % 2) * w, H - (j // 2 + 1) * h, w, h, t["no"], url(t), logo)
        c.setStrokeColor("#9AA9B0"); c.setLineWidth(0.4); c.setDash(3, 3)
        c.line(w, 0, w, H); c.line(0, h, W, h)
        c.showPage()
    c.save()

    for t in tables:
        c = canvas.Canvas(os.path.join(out, f"stol-{t['no']:02d}.pdf"), pagesize=A6)
        c.setTitle(f"Zam-Zam — Stol {t['no']}")
        card(c, 0, 0, w, h, t["no"], url(t), logo); c.showPage(); c.save()
    for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)


if __name__ == "__main__":
    main()
