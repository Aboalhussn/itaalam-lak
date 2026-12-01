import os, subprocess, io
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

OUT = "/home/claude/itaalam-lak/assets/brand"
os.makedirs(OUT, exist_ok=True)
NAVY, GOLD, INK, MUT = "#0B0558", "#F5B83D", "#15122E", "#5D5A73"

# ---- mark geometry (100x100 units, same as the approved design "أ") ----
BUBBLE = "M24 20h52a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12H62l-12 12-12-12H24a12 12 0 0 1-12-12V32a12 12 0 0 1 12-12z"
SUN = "M33 60a17 17 0 0 1 34 0z"
RAYS = "M50 32v-6M33 38l-4-4M67 38l4-4M26 50h-5M74 50h5"
HORIZON = "M24 61h52"

def mark(color_bubble="#FFFFFF", sun=GOLD, horizon=NAVY):
    return (f'<path d="{BUBBLE}" fill="{color_bubble}"/>'
            f'<path d="{SUN}" fill="{sun}"/>'
            f'<path d="{RAYS}" stroke="{sun}" stroke-width="4" stroke-linecap="round" fill="none"/>'
            f'<path d="{HORIZON}" stroke="{horizon}" stroke-width="4" stroke-linecap="round"/>')

def mono(color="#FFFFFF"):
    # single-colour silhouette: bubble with the sun and horizon cut out
    return (f'<defs><mask id="m"><rect width="100" height="100" fill="#fff"/>'
            f'<path d="{SUN}" fill="#000"/><path d="{RAYS}" stroke="#000" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="{HORIZON}" stroke="#000" stroke-width="4" stroke-linecap="round"/></mask></defs>'
            f'<path d="{BUBBLE}" fill="{color}" mask="url(#m)"/>')

def placed(inner, scale):
    """centre a 100-unit mark at `scale` of a 100-unit canvas (bubble box is 12..88 x 20..86 -> centre 50,53)"""
    s = scale / 0.76  # bubble width is 76 units
    tx = 50 - 50 * s
    ty = 50 - 53 * s
    return f'<g transform="translate({tx:.3f} {ty:.3f}) scale({s:.4f})">{inner}</g>'

def svg(body, size=1024, vb="0 0 100 100"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{vb}">{body}</svg>'

files = {}
# full icon, rounded (design preview / web)
files["icon-rounded.svg"] = svg(f'<rect width="100" height="100" rx="23" fill="{NAVY}"/>' + placed(mark(), 0.62))
# full-bleed square (store / iOS / Expo "icon")
files["icon.svg"] = svg(f'<rect width="100" height="100" fill="{NAVY}"/>' + placed(mark(), 0.62))
# adaptive icon foreground: transparent, inside the 66% safe zone
files["adaptive-foreground.svg"] = svg(placed(mark(), 0.50))
# android 13 themed / notification: white silhouette
files["adaptive-monochrome.svg"] = svg(placed(mono(), 0.50))
files["notification-icon.svg"] = svg(placed(mono(), 0.84))
# splash: mark only, transparent (splash background = navy)
files["splash-icon.svg"] = svg(placed(mark(), 0.9))
# mark only, transparent, for use inside the app
files["mark.svg"] = svg(placed(mark(), 1.0))
# maskable PWA icon (safe zone 80%)
files["maskable.svg"] = svg(f'<rect width="100" height="100" fill="{NAVY}"/>' + placed(mark(), 0.52))
files["favicon.svg"] = files["icon-rounded.svg"].replace('width="1024" height="1024"', 'width="64" height="64"')

# ---- wordmark as outlines (no font needed) ----
def outline(text, ttf, wght, size_px):
    f = TTFont(ttf)
    if "fvar" in f:
        f = instancer.instantiateVariableFont(f, {"wght": wght})
    buf = io.BytesIO(); f.save(buf); data = buf.getvalue()
    face = hb.Face(data); font = hb.Font(face)
    b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    hb.shape(font, b, {})
    upem = f["head"].unitsPerEm; sc = size_px / upem
    gs = f.getGlyphSet(); order = f.getGlyphOrder()
    pen = SVGPathPen(gs); bp = BoundsPen(gs)
    x = 0
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        name = order[info.codepoint]
        t = (sc, 0, 0, -sc, (x + pos.x_offset) * sc, -pos.y_offset * sc)
        gs[name].draw(TransformPen(pen, t)); gs[name].draw(TransformPen(bp, t))
        x += pos.x_advance
    return pen.getCommands(), x * sc, bp.bounds

ALEX = os.path.expanduser("~/.fonts/Alexandria.ttf")
PLEX = os.path.expanduser("~/.fonts/IBMPlexSansArabic-Medium.ttf")
w1, w1w, b1 = outline("اتعلم ", ALEX, 800, 120)
w2, w2w, b2 = outline("لك", ALEX, 800, 120)
tg, tgw, bt = outline("إنكليزي كل صباح", PLEX, 500, 46)

def lockup(dark):
    bg = NAVY if dark else "#FFFFFF"
    word = "#FFFFFF" if dark else NAVY
    tag = "rgba(255,255,255,0.82)" if dark else MUT
    icon = 200
    gap, pad = 48, 64
    textw = w1w + w2w
    W = int(pad + textw + gap + icon + pad)
    H = 328
    # RTL: icon on the right, text to its left
    ix = W - pad - icon
    tx_right = ix - gap
    base = 170
    # "لك" is the left part in RTL: x positions
    lk_x = tx_right - textw
    at_x = lk_x + w2w
    under = (f'<rect x="{lk_x+4:.1f}" y="{base+8}" width="{w2w-8:.1f}" height="22" rx="11" fill="{GOLD}"/>')
    body = (f'<rect width="{W}" height="{H}" rx="48" fill="{bg}"/>'
            f'<g transform="translate({ix} {(H-icon)/2}) scale({icon/100})"><rect width="100" height="100" rx="23" fill="{NAVY}"/>'
            f'{placed(mark(), 0.62)}</g>'
            + under +
            f'<path transform="translate({at_x:.1f} {base})" d="{w1}" fill="{word}"/>'
            f'<path transform="translate({lk_x:.1f} {base})" d="{w2}" fill="{word}"/>'
            f'<path transform="translate({tx_right - tgw:.1f} {base+92})" d="{tg}" fill="{tag}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{body}</svg>'

files["logo-horizontal-light.svg"] = lockup(False)
files["logo-horizontal-dark.svg"] = lockup(True)
# wordmark only (transparent), navy and white
for nm, col in (("wordmark-navy.svg", NAVY), ("wordmark-white.svg", "#FFFFFF")):
    W = int(w1w + w2w + 8); H = 180
    files[nm] = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
                 f'<rect x="8" y="138" width="{w2w-8:.1f}" height="22" rx="11" fill="{GOLD}"/>'
                 f'<path transform="translate({w2w+4:.1f} 130)" d="{w1}" fill="{col}"/><path transform="translate(4 130)" d="{w2}" fill="{col}"/></svg>')

for n, c in files.items():
    open(f"{OUT}/{n}", "w").write(c)

# ---- PNG renders ----
png = [("icon.svg", "icon-1024.png", 1024), ("icon.svg", "playstore-512.png", 512),
       ("adaptive-foreground.svg", "adaptive-foreground-1024.png", 1024),
       ("adaptive-monochrome.svg", "adaptive-monochrome-1024.png", 1024),
       ("notification-icon.svg", "notification-icon-96.png", 96),
       ("splash-icon.svg", "splash-icon-1024.png", 1024),
       ("maskable.svg", "pwa-maskable-512.png", 512),
       ("icon-rounded.svg", "pwa-192.png", 192), ("icon-rounded.svg", "pwa-512.png", 512),
       ("icon.svg", "apple-touch-icon-180.png", 180), ("icon-rounded.svg", "favicon-32.png", 32),
       ("mark.svg", "mark-512.png", 512),
       ("logo-horizontal-light.svg", "logo-horizontal-light.png", None),
       ("logo-horizontal-dark.svg", "logo-horizontal-dark.png", None)]
for src, dst, s in png:
    args = ["rsvg-convert", f"{OUT}/{src}", "-o", f"{OUT}/{dst}"]
    if s: args += ["-w", str(s), "-h", str(s)]
    subprocess.run(args, check=True)
subprocess.run(["convert", f"{OUT}/favicon-32.png", f"{OUT}/favicon.ico"], check=True)
print(sorted(os.listdir(OUT)))
