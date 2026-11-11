"""Side by side sheet of the legacy (anime) and the realistic avatar for three signs, from docs/screenshots/avatar_realistic/{legacy,new}_<sign>.png (capture_compare.js).
usage (repository root): python -I tools/avatar/compose_realistic.py hello doctor hospital"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

D = Path(__file__).resolve().parents[2] / "docs" / "screenshots" / "avatar_realistic"
signs = sys.argv[1:] or ["hello", "doctor", "hospital"]
W, head = 430, 28
imgs = {(m, s): Image.open(D / f"{m}_{s}.png").convert("RGB") for m in ("legacy", "new") for s in signs}
h = int(imgs[("new", signs[0])].height * W / imgs[("new", signs[0])].width)
sheet = Image.new("RGB", (W * len(signs) + 80, head + 2 * h), "white")
d = ImageDraw.Draw(sheet)
for j, s in enumerate(signs):
    d.text((80 + j * W + 8, 8), s.upper(), fill="black")
    for i, m in enumerate(("legacy", "new")):
        sheet.paste(imgs[(m, s)].resize((W, h)), (80 + j * W, head + i * h))
d.text((6, head + h // 2), "before\n(anime)", fill="black")
d.text((6, head + h + h // 2), "after\n(realistic)", fill="black")
out = D / "side_by_side.jpg"
sheet.save(out, quality=84)
print(out, sheet.size)
