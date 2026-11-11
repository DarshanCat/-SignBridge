// Real GPU Chrome (headed, so the browser's own hardware rendering is used, not software GL): for each sign, type it in the English to Sign tab, hold the clip at 55 percent of its
// signing span and screenshot the stage; also records the load time of the avatar file and the frame rate of the stage while a sign plays.
// usage: NODE_PATH=<folder with playwright-core> node tools/avatar/capture_compare.js <base url> <out dir> <prefix> <avatar: new|legacy> <signs comma list> [fpsSeconds]
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");
const [base, outDir, prefix, avatar, signsArg, fpsSecondsArg = "6"] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: false, args: ["--window-size=1300,1100", "--window-position=40,20"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, colorScheme: "light" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror " + e.message.slice(0, 160)));
  const url = `${base}/?debug-player${avatar === "legacy" ? "&avatar=legacy" : ""}`;
  const t0 = Date.now();
  await page.goto(url, { waitUntil: "load", timeout: 180000 });
  await page.getByRole("tab", { name: "English → Sign", exact: true }).click();
  await page.waitForFunction(() => /Avatar: (realistic|anime|Mixamo|built-in)/.test(document.body.innerText), null, { timeout: 180000 });
  const loadMs = Date.now() - t0;
  const label = await page.evaluate(() => document.body.innerText.match(/Avatar: [^\n]*/)[0]);
  const file = await page.evaluate(() => performance.getEntriesByType("resource").filter((e) => /\.(vrm|glb)$/.test(e.name)).map((e) => ({ file: e.name.split("/").pop(), durationMs: Math.round(e.duration), encodedKB: Math.round(e.encodedBodySize / 1024) })));
  const result = { avatar, label, pageToAvatarReadyMs: loadMs, avatarFile: file, signs: {}, errors };
  for (const sign of signsArg.split(",")) {
    await page.getByPlaceholder("e.g. Hello, what is your name?").fill(sign);
    await page.getByRole("button", { name: "Translate" }).click();
    await page.waitForFunction(() => /Measured translate/.test(document.body.innerText), null, { timeout: 120000 });
    await sleep(1500);
    const info = await page.evaluate(() => {
      const p = window.__sbPlayer;
      p.restart();
      p.pause();
      const c = p.current();
      const lm = c.clip.landmarks;
      return { t0: lm ? lm.t[0] : 0, tl: lm ? lm.t[lm.t.length - 1] : c.clip.duration };
    });
    const stage = page.locator(".stage-bg").first();
    await page.evaluate((t) => window.__sbPlayer.seek(0, t), info.t0 + (info.tl - info.t0) * 0.55);
    await sleep(1800);
    await stage.screenshot({ path: path.join(outDir, `${prefix}_${sign}.png`) });
    // frame rate while the sign plays (requestAnimationFrame ticks per second over the window, loop the sign)
    const fps = await page.evaluate(async (secs) => {
      const p = window.__sbPlayer;
      p.restart();
      p.play();
      const counts = [];
      let n = 0;
      let stop = false;
      const tick = () => {
        n++;
        if (!stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      for (let s = 0; s < secs; s++) {
        n = 0;
        await new Promise((r) => setTimeout(r, 1000));
        counts.push(n);
        if (p.snapshot().status === "finished") p.restart();
      }
      stop = true;
      p.pause();
      return counts;
    }, Number(fpsSecondsArg));
    result.signs[sign] = { fpsPerSecond: fps, fpsMin: Math.min(...fps), fpsMedian: [...fps].sort((a, b) => a - b)[Math.floor(fps.length / 2)] };
  }
  fs.writeFileSync(path.join(outDir, `${prefix}_metrics.json`), JSON.stringify(result, null, 1));
  console.log(JSON.stringify(result));
  await browser.close();
})().catch((e) => {
  console.error("FAILED", e.message.split("\n")[0]);
  process.exit(1);
});
