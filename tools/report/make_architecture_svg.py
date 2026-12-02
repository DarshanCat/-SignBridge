"""Draws the system architecture diagram of SignBridge as a light-theme SVG for the printed report.
usage: python tools/report/make_architecture_svg.py <out.svg>"""
import sys

W, H = 1200, 800
parts: list[str] = []


def box(x, y, w, h, title, sub="", fill="#e0f2fe", stroke="#0369a1"):
    parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>')
    parts.append(f'<text x="{x + w / 2}" y="{y + (22 if sub else h / 2 + 5)}" text-anchor="middle" font-size="15" font-weight="700">{title}</text>')
    if sub:
        for i, line in enumerate(sub.split("|")):
            parts.append(f'<text x="{x + w / 2}" y="{y + 42 + i * 17}" text-anchor="middle" font-size="13" fill="#374151">{line}</text>')


def arrow(x1, y1, x2, y2, color="#0f766e", dash=False):
    d = ' stroke-dasharray="6 5"' if dash else ""
    parts.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="2"{d} marker-end="url(#a)"/>')


def label(x, y, text, anchor="middle"):
    parts.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="13" font-style="italic" fill="#374151">{text}</text>')


def zone(x, y, w, h, title, fill, stroke):
    parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="{fill}" stroke="{stroke}" stroke-width="1.8"/>')
    parts.append(f'<text x="{x + 16}" y="{y + 28}" font-size="17" font-weight="700">{title}</text>')


zone(10, 10, 570, 520, "Browser: Next.js 16, React 19, MediaPipe, React Three Fiber", "#eff6ff", "#93c5fd")
zone(620, 10, 570, 520, "Server: FastAPI, PyTorch (CPU), spaCy", "#f0fdf4", "#86efac")
zone(10, 560, 1180, 230, "Files (nothing is stored on the server at run time except recorder takes)", "#fffbeb", "#fcd34d")

# browser boxes (2 columns)
bx = [30, 310]
bw, bh = 250, 78
by = [60, 170, 280, 390]
box(bx[0], by[0], bw, bh, "Webcam", "1280x720 requested|rate set by the device")
box(bx[1], by[0], bw, bh, "MediaPipe Holistic", "pose 33 + hands 42 points|225 values per frame")
box(bx[0], by[1], bw, bh, "Landmark buffer", "60 frames, y rescaled|to 16:9")
box(bx[1], by[1], bw, bh, "User interface", "Conversation, Sign to English,|English to Sign, Record sign")
box(bx[0], by[2], bw, bh, "Clip player", "crossfade 0.25 s, rest pose,|speed 0.5x to 1.5x")
box(bx[1], by[2], bw, bh, "Retargeter", "two-bone IK, finger limits,|adaptive smoothing")
box(bx[0], by[3], bw, bh, "3D avatar", "VRM humanoid,|React Three Fiber", fill="#dcfce7", stroke="#15803d")
box(bx[1], by[3], bw, bh, "Display", "You and System (Gloss) bubbles,|gloss chips, overlay toggle")

# server boxes
sx = [640, 920]
box(sx[0], by[0], bw, bh, "WebSocket /ws/predict", "REST /api/*|landmarks only, no video", fill="#ecfccb", stroke="#4d7c0f")
box(sx[1], by[0], bw, bh, "Sign segmenter", "wrist above rest line,|6 rest frames close a sign", fill="#ecfccb", stroke="#4d7c0f")
box(sx[0], by[1], bw, bh, "Normalize, resample", "shoulder midpoint, scale,|32 frames x 225", fill="#ecfccb", stroke="#4d7c0f")
box(sx[1], by[1], bw, bh, "1D CNN classifier", "262 classes, threshold 0.7|else UNRECOGNIZED", fill="#bbf7d0", stroke="#15803d")
box(sx[0], by[2], bw, bh, "Text to gloss", "spaCy and rules, marker tags", fill="#ecfccb", stroke="#4d7c0f")
box(sx[1], by[2], bw, bh, "Gloss to English", "tense, articles, copula rules", fill="#ecfccb", stroke="#4d7c0f")
box(sx[0], by[3], bw, bh, "Avatar plan, registry", "which glosses have a clip", fill="#ecfccb", stroke="#4d7c0f")
box(sx[1], by[3], bw, bh, "Sign recorder", "landmark takes, quality rules", fill="#ecfccb", stroke="#4d7c0f")

# files
fw = 222
fx = [30, 262, 494, 726, 958]
fb = [("backend/models", "isl_model.pt, labels.json,|threshold.json"), ("backend/config", "gloss_dictionary.json|313 signs"), ("frontend/public/animations", "262 clips (JSON)|not signer reviewed"),
      ("frontend/public/avatar", "VRM avatar models|(git-ignored)"), ("data/recorded", "own takes, landmarks only|(git-ignored)")]
for x, (t, s) in zip(fx, fb):
    box(x, 640, fw, 96, t, s, fill="#fef3c7", stroke="#b45309")

# arrows inside browser
arrow(bx[0] + bw, by[0] + 39, bx[1], by[0] + 39)
arrow(bx[1] + 40, by[0] + bh, bx[0] + bw - 40, by[1])
arrow(bx[0] + bw, by[1] + 39, 640, by[0] + 39, "#0f766e")
label(600, by[0] + 20, "landmarks", "middle")
arrow(bx[0] + 125, by[2], bx[0] + 125, by[1] + bh, "#4b5563", True)
arrow(bx[0] + bw, by[2] + 39, bx[1], by[2] + 39)
arrow(bx[1] + 125, by[2] + bh, bx[0] + 190, by[3], "#0f766e")
arrow(bx[0] + bw, by[3] + 39, bx[1], by[3] + 39)
# server flow
arrow(sx[0] + bw, by[0] + 39, sx[1], by[0] + 39)
arrow(sx[1] + 125, by[0] + bh, sx[1] + 125, by[1], "#0f766e")
arrow(sx[1], by[1] + 39, sx[0] + bw, by[1] + 39)
arrow(sx[1] + 60, by[1] + bh, sx[1] + 60, by[2], "#0f766e")
arrow(sx[0] + bw, by[2] + 39, sx[1], by[2] + 39)
# server to browser
arrow(sx[0], by[2] + 20, bx[1] + bw, by[1] + 60, "#be185d")
label(600, by[2] - 10, "gloss, English, plan", "middle")
arrow(sx[0], by[3] + 39, bx[1] + bw, by[2] + 60, "#be185d")
# files are read at start-up or on demand (one note instead of crossing arrows)
parts.append('<text x="600" y="548" text-anchor="middle" font-size="13" font-style="italic" fill="#374151">models, dictionary, clips and avatar files are read at start-up or on demand by the parts above</text>')

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Times New Roman, Times, serif">'
    '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="#374151"/></marker></defs>'
    f'<rect width="{W}" height="{H}" fill="#ffffff"/>' + "".join(parts) + "</svg>"
)
open(sys.argv[1], "w", encoding="utf-8").write(svg)
print("wrote", sys.argv[1])
