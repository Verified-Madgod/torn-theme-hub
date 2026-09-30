"""All theme logos on one labelled sheet, in the popup's theme order.

    python tools/logo_sheet.py [out.png]      (default store/logos-all.png)
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "store", "logos-all.png")
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from add_logo import clear_corners, NAME_RE

themes = json.loads(subprocess.run(['node', '-e', """
const T=require(process.argv[1]);
console.log(JSON.stringify(T.TORN_THEME_ORDER.map(id=>[id,T.TORN_THEMES[id].name,T.TORN_THEMES[id].vars.heading])))""",
    os.path.join(ROOT, 'src', 'themes.js')], capture_output=True, text=True, check=True).stdout)

src = os.path.join(ROOT, 'store', 'source')
files = {NAME_RE.match(f).group(1): os.path.join(src, f) for f in os.listdir(src) if NAME_RE.match(f)}
items = [(tid, name, colour) for tid, name, colour in themes if tid in files]

W, H, LABEL, GAP, PAD, COLS = 420, 188, 34, 22, 40, 4
rows = (len(items) + COLS - 1) // COLS
TITLE = 70
sheet = Image.new('RGB', (PAD * 2 + COLS * W + (COLS - 1) * GAP,
                          PAD * 2 + TITLE + rows * (H + LABEL) + (rows - 1) * GAP), '#0d0f14')
d = ImageDraw.Draw(sheet)
bold = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 34)
font = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 20)
d.text((PAD, PAD - 6), 'Theme Hub for Torn: %d theme logos' % len(items), font=bold, fill='#e6ebf5')

for n, (tid, name, colour) in enumerate(items):
    im = Image.open(files[tid]).convert('RGBA')
    px = bytearray(im.tobytes())
    clear_corners(px, im.width, im.height)
    im = Image.frombytes('RGBA', im.size, bytes(px))
    im.thumbnail((W, H), Image.LANCZOS)
    r, c = divmod(n, COLS)
    x = PAD + c * (W + GAP)
    y = PAD + TITLE + r * (H + LABEL + GAP)
    sheet.paste(im, (x + (W - im.width) // 2, y + (H - im.height) // 2), im)
    d.text((x + 4, y + H + 4), name, font=font, fill=colour)

sheet.save(OUT)
print(OUT, sheet.size, len(items), 'logos')
