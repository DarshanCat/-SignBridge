// Exports the four UML diagrams of the deck (docs/presentation/SignBridge_Algorithms.html) as static, light-theme SVG and PNG files for the printed report,
// and rasterizes every other .svg already in the output folder (for example the architecture diagram) to PNG.
// usage: NODE_PATH=<folder with playwright-core> node tools/report/export_diagrams_light.js <out dir>
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");
const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
const CSS = `
svg text { fill:#111827; font-family: "Times New Roman", Times, serif; }
.ln { stroke:#6b7280; stroke-width:1.6; fill:none; }
.ls { stroke:#6b7280; stroke-width:1.2; stroke-dasharray:6 6; }
.box { fill:#e0f2fe; stroke:#0369a1; stroke-width:1.5; }
.uc { fill:#e0e7ff; stroke:#4338ca; stroke-width:1.5; }
.ucx { fill:#fce7f3; stroke:#be185d; stroke-width:1.5; }
.bound { fill:#f9fafb; stroke:#9ca3af; stroke-width:1.6; stroke-dasharray:3 5; }
.msg { stroke:#0f766e; stroke-width:1.8; fill:none; }
.ret { stroke:#4b5563; stroke-width:1.5; fill:none; stroke-dasharray:6 5; }
.inc { stroke:#b45309; stroke-width:1.5; fill:none; stroke-dasharray:6 5; marker-end:url(#ah3); }
.ext { stroke:#be185d; stroke-width:1.5; fill:none; stroke-dasharray:6 5; marker-end:url(#ah4); }
.frag { fill:#fffbeb; stroke:#b45309; stroke-width:1.3; }
.act { fill:#ccfbf1; stroke:#0f766e; stroke-width:1.5; }
.dec { fill:#fef3c7; stroke:#b45309; stroke-width:1.5; }
.flow { stroke:#0f766e; stroke-width:1.8; fill:none; marker-end:url(#ac); }
.small { font-size:14px; } .tiny { font-size:12.5px; fill:#374151 !important; }
`;
const COLORS = [["#5eead4", "#0f766e"], ["#9aa4c7", "#4b5563"], ["#fbbf24", "#b45309"], ["#f472b6", "#be185d"], ["#7aa2ff", "#4338ca"], ["#e8ecf8", "#111827"]];
const wanted = [
  ["Use case diagram", "usecase_diagram", "Use case diagram"],
  ["Sequence diagram, Sign to Text", "sequence_sign_to_text", "Sequence diagram: sign to text"],
  ["Sequence diagram, Text to Sign", "sequence_text_to_sign", "Sequence diagram: text to sign"],
  ["Activity diagram", "activity_diagram", "Activity diagram: both directions"],
];
(async () => {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const p = await b.newPage({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 2 });
  await p.goto("file:///C:/Users/Darshan/Downloads/MONEY%20Bank/3d%20project/docs/presentation/SignBridge_Algorithms.html");
  const r = await b.newPage({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 2 });
  for (const [label, name] of wanted) {
    const svg = await p.evaluate((l) => {
      const el = document.querySelector(`section[aria-label="${l}"] svg`);
      const clone = el.cloneNode(true);
      clone.querySelectorAll(".d, .draw, .dashfade").forEach((n) => { n.removeAttribute("style"); n.classList.remove("d", "draw", "dashfade"); n.removeAttribute("pathLength"); });
      clone.removeAttribute("style"); clone.removeAttribute("class");
      return { html: clone.outerHTML, vb: el.getAttribute("viewBox") };
    }, label);
    const [, , w, h] = svg.vb.split(" ").map(Number);
    let body = svg.html;
    for (const [from, to] of COLORS) body = body.split(from).join(to);
    body = body.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + 24}" `).replace(/viewBox="0 0 (\d+) (\d+)"/, `viewBox="0 0 $1 ${h + 24}"`);
    body = body.replace(/(<svg[^>]*>)/, `$1<style>${CSS}</style><rect x="0" y="0" width="${w}" height="${h + 24}" fill="#ffffff"/>`);
    fs.writeFileSync(path.join(outDir, `${name}.svg`), body);
    console.log("svg", name, w, h + 24);
  }
  for (const f of fs.readdirSync(outDir).filter((x) => x.endsWith(".svg"))) {
    const svg = fs.readFileSync(path.join(outDir, f), "utf8");
    await r.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
    const el = await r.$("svg");
    await el.screenshot({ path: path.join(outDir, f.replace(/\.svg$/, ".png")) });
    console.log("png", f);
  }
  await b.close();
})();
