"""Crops the Phase D screenshots to the part above the sign list, for the printed report. usage: python tools/report/crop_screens.py <out dir>"""
import os
import sys
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
base = os.path.join(root, "docs", "screenshots", "phase_d")
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for name, height in [("d_conversation_text_to_sign.png", 1290), ("d_sign_to_english.png", 1420), ("d_conversation_sign_to_text.png", 1290)]:
    im = Image.open(os.path.join(base, name))
    im.crop((0, 0, im.size[0], min(height, im.size[1]))).save(os.path.join(out, "ui_" + name[2:]))
    print(name, im.size)
