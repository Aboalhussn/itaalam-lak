import os, subprocess, sys
sys.path.insert(0, "/home/claude")
OUT = "/home/claude/itaalam-lak/assets/brand"
FL = f"{OUT}/flame"; IC = f"{OUT}/icon-states"
os.makedirs(FL, exist_ok=True); os.makedirs(IC, exist_ok=True)
NAVY, GOLD = "#0B0558", "#F5B83D"

# ---------------- FLAMES (100x100) ----------------
OUTER = "M50 4C60 22 82 36 80 62A30 30 0 0 1 20 62C19 48 28 38 36 32C37 42 41 47 46 49C42 34 44 18 50 4Z"
MID = "M50 30C56 42 68 48 68 64A18 18 0 0 1 32 64C32 56 36 50 41 46C42 52 44 55 47 56C45 46 46 38 50 30Z"
CORE = "M50 54c3 6 9 9 9 16a9 9 0 0 1-18 0c0-6 5-9 9-16z"

TIERS = [
 # id, label, min days, scale, colours (outer, mid, core), extras
 ("t0", "بدون سلسلة", 0, 0.70, ("#C9C6DD", None, None), ""),
 ("t1", "1–6 أيام", 1, 0.72, ("#FF9F2E", "#F5B83D", None), ""),
 ("t2", "7–29 يوم", 7, 0.84, ("#FF7A1A", "#F5B83D", "#FFF1C2"), ""),
 ("t3", "30–99 يوم", 30, 0.94, ("#F25C12", "#FF9F2E", "#FFF1C2"), "sparks"),
 ("t4", "100–364 يوم", 100, 1.0, ("#E2400B", "#FF8A1F", "#FFF7DD"), "sparks glow"),
 ("t5", "365+ يوم", 365, 0.86, ("#6A5AE8", "#A79BFF", "#FFFFFF"), "sparks glow crown"),
]

def flame_svg(t, size=None):
    tid, _, _, sc, (o, m, c), ex = t
    tx = 50 - 50 * sc; ty = 100 - 100 * sc - (2 if sc < 1 else 0)
    g = []
    if "glow" in ex:
        gc = "#A79BFF" if tid == "t5" else GOLD
        g.append(f'<circle id="glow" cx="50" cy="62" r="44" fill="{gc}" opacity=".22"/>')
    inner = f'<path id="outer" d="{OUTER}" fill="{o}"/>'
    if m: inner += f'<path id="mid" d="{MID}" fill="{m}"/>'
    if c: inner += f'<path id="core" d="{CORE}" fill="{c}"/>'
    if tid == "t0":
        inner = f'<path id="outer" d="{OUTER}" fill="none" stroke="{o}" stroke-width="6" stroke-linejoin="round"/>'
    g.append(f'<g id="flame" transform="translate({tx:.2f} {ty:.2f}) scale({sc})">{inner}</g>')
    if "sparks" in ex:
        sp = "#FFFFFF" if tid == "t5" else GOLD
        g.append(f'<g id="sparks" fill="{sp}"><circle cx="18" cy="30" r="3.5"/><circle cx="84" cy="22" r="3"/><circle cx="88" cy="48" r="2.5"/><circle cx="12" cy="56" r="2.5"/></g>')
    if "crown" in ex:
        g.append(f'<path id="crown" d="M38 3l6 5 6-7 6 7 6-5-2.5 11h-19z" fill="{GOLD}"/>')
    s = f' width="{size}" height="{size}"' if size else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg"{s} viewBox="0 0 100 100">{"".join(g)}</svg>'

for t in TIERS:
    open(f"{FL}/flame-{t[0]}.svg", "w").write(flame_svg(t))
    subprocess.run(["rsvg-convert", f"{FL}/flame-{t[0]}.svg", "-w", "256", "-h", "256", "-o", f"{FL}/flame-{t[0]}-256.png"], check=True)

# ---------------- ICON STATES (days since last lesson) ----------------
BUBBLE = "M24 20h52a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12H62l-12 12-12-12H24a12 12 0 0 1-12-12V32a12 12 0 0 1 12-12z"
def clip_defs(i): return f'<clipPath id="b{i}"><path d="{BUBBLE}"/></clipPath>'

def st_sunrise():   # 0–1 days: approved logo
    return (f'<path d="{BUBBLE}" fill="#FFFFFF"/><path d="M33 60a17 17 0 0 1 34 0z" fill="{GOLD}"/>'
            f'<path d="M50 32v-6M33 38l-4-4M67 38l4-4M26 50h-5M74 50h5" stroke="{GOLD}" stroke-width="4" stroke-linecap="round" fill="none"/>'
            f'<path d="M24 61h52" stroke="{NAVY}" stroke-width="4" stroke-linecap="round"/>')

def st_sunset(i):   # 2 days: sun sinking, warm sky
    return (f'<defs>{clip_defs(i)}<linearGradient id="g{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2B8"/><stop offset="1" stop-color="#FFB27A"/></linearGradient></defs>'
            f'<path d="{BUBBLE}" fill="url(#g{i})"/>'
            f'<clipPath id="h{i}"><rect x="0" y="0" width="100" height="61"/></clipPath><circle cx="50" cy="64" r="15" fill="#F2711C" clip-path="url(#h{i})"/>'
            f'<path d="M24 61h52" stroke="{NAVY}" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M30 68h14M56 68h14" stroke="#F2711C" stroke-width="3" stroke-linecap="round" opacity=".7"/>')

def st_moon(i):     # 3–6 days: night, crescent + stars
    return (f'<defs><mask id="mm{i}"><rect width="100" height="100" fill="#fff"/><circle cx="58" cy="40" r="13" fill="#000"/></mask></defs>'
            f'<path d="{BUBBLE}" fill="#2A2470"/>'
            f'<circle cx="50" cy="46" r="15" fill="#FFF1C2" mask="url(#mm{i})"/>'
            f'<g fill="#FFFFFF"><circle cx="30" cy="34" r="2"/><circle cx="72" cy="58" r="2.2"/><circle cx="68" cy="30" r="1.6"/><circle cx="28" cy="58" r="1.4"/></g>')

def st_sleep(i):    # 7+ days: moon sleeping, zZ
    return (f'<defs><mask id="ms{i}"><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="40" r="13" fill="#000"/></mask></defs>'
            f'<path d="{BUBBLE}" fill="#1B1653"/>'
            f'<circle cx="42" cy="48" r="15" fill="#C9C6DD" mask="url(#ms{i})"/>'
            f'<path d="M58 34h8l-8 9h8M68 26h6l-6 7h6" stroke="#A79BFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')

STATES = [("sunrise", "0–1 يوم: الشمس طالعة", st_sunrise),
          ("sunset", "يومين غياب: الشمس تغيب", st_sunset),
          ("moon", "3–6 أيام: صار ليل", st_moon),
          ("sleep", "7+ أيام: القمر نايم", st_sleep)]

def placed(inner, scale):
    s = scale / 0.76; tx = 50 - 50 * s; ty = 50 - 53 * s
    return f'<g transform="translate({tx:.3f} {ty:.3f}) scale({s:.4f})">{inner}</g>'

def body(fn, i):
    return fn() if fn is st_sunrise else fn(i)

BG = {"sunrise": NAVY, "sunset": "#2B1A5E", "moon": "#08043D", "sleep": "#05032A"}
for k, (sid, _, fn) in enumerate(STATES):
    full = f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100"><rect width="100" height="100" fill="{BG[sid]}"/>{placed(body(fn, k), 0.62)}</svg>'
    fg = f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100">{placed(body(fn, k), 0.50)}</svg>'
    rnd = f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="{BG[sid]}"/>{placed(body(fn, k), 0.62)}</svg>'
    for name, svg in ((f"icon-{sid}.svg", full), (f"adaptive-foreground-{sid}.svg", fg), (f"icon-rounded-{sid}.svg", rnd)):
        open(f"{IC}/{name}", "w").write(svg)
        subprocess.run(["rsvg-convert", f"{IC}/{name}", "-o", f"{IC}/{name[:-4]}-1024.png", "-w", "1024", "-h", "1024"], check=True)

# expose for the canvas
import json
json.dump({"tiers": [(t[0], t[1], flame_svg(t)) for t in TIERS],
           "states": [(s, lab, f'<svg viewBox="0 0 100 100" width="100%" height="100%"><rect width="100" height="100" rx="23" fill="{BG[s]}"/>{placed(body(fn, 10 + k), 0.62)}</svg>', BG[s]) for k, (s, lab, fn) in enumerate(STATES)]},
          open("/home/claude/streak_art.json", "w"), ensure_ascii=False)
print(sorted(os.listdir(FL)), sorted(os.listdir(IC)))
