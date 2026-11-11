// Phase D screenshots of the running app, both directions end to end, with a fake camera playing a head-masked VALIDATION video (no face, no test split).
// Sign to text: the camera signs HAT, the model's accepted sign, gloss, English sentence and confidence appear, the signed message is sent as a "You" / "System (Gloss)" pair.
// Text to sign: a typed message becomes gloss chips, the avatar signs it and the chip of the sign now playing is highlighted; playback speed and overlay toggle are used.
// usage: NODE_PATH=<folder with playwright-core> node tools/ui/capture_phase_d.js <fake camera .y4m> <out dir>   (APP_URL defaults to http://localhost:3110)
const { chromium } = require("playwright-core");
const path = require("path");
const fs = require("fs");

const [y4m, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const URL = process.env.APP_URL || "http://localhost:3110";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => path.join(outDir, n);
const facts = {};

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: !process.env.HEADED, // HEADED=1 uses the real GPU (software GL can lose the avatar canvas while the camera runs)
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${y4m}`, "--autoplay-policy=no-user-gesture-required",
      ...(process.env.HEADED ? [] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), ...(process.env.NO_WEB_SECURITY ? ["--disable-web-security"] : [])],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, permissions: ["camera"] });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000); // software GL renders the avatar slowly, so screenshots and clicks may wait for a frame
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error") console.error("console error:", m.text().slice(0, 160)); });
  const text = () => page.evaluate(() => document.body.innerText);
  const tab = async (label) => {
    await page.getByRole("tab", { name: label, exact: true }).click();
    await sleep(800);
  };
  const startCamera = async () => {
    for (let attempt = 1; attempt <= 4; attempt++) {
      await page.getByRole("button", { name: "Start camera" }).first().click();
      try {
        await page.waitForFunction(() => /Stop camera/.test(document.body.innerText), null, { timeout: 50000 });
        return;
      } catch (e) {
        await page.reload({ waitUntil: "load" });
        await sleep(4000);
      }
    }
    throw new Error("camera did not start after 4 attempts; " + (await page.evaluate(() => document.body.innerText.match(/Camera[^\n]*|Loading[^\n]*|permission[^\n]*/gi)?.slice(0, 3).join(" | "))));
  };

  await page.goto(URL, { waitUntil: "load", timeout: 180000 });
  await sleep(6000);

  // Conversation tab, Sign to text direction
  await tab("Conversation");
  await startCamera();
  await page.waitForFunction(() => /Body pose detected/.test(document.body.innerText), null, { timeout: 40000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelectorAll('[aria-label="Accepted signs"] [data-chip]').length > 0 || /UNRECOGNIZED/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {});
  await sleep(2500);
  facts.signToText = await page.evaluate(() => {
    const root = document.querySelector('[aria-label="Sign to text"]');
    return root ? root.innerText : null;
  });
  await page.screenshot({ path: shot("d_conversation_sign_to_text.png"), fullPage: true });

  const send = page.getByRole("button", { name: /Send signed sentence/ });
  if (await send.isEnabled()) await send.click();
  await sleep(600);

  // landmark overlay toggle: on (default) and off, camera box only
  const overlayBtn = page.getByRole("button", { name: /Landmark overlay/ }).first();
  facts.overlayOn = await overlayBtn.innerText();
  await page.locator("video").first().scrollIntoViewIfNeeded();
  const camBox = page.locator("video").first().locator("xpath=..");
  const clip = async (name) => page.screenshot({ path: shot(name), clip: await camBox.boundingBox(), animations: "disabled", timeout: 60000 });
  await clip("d_overlay_on.png");
  await overlayBtn.click();
  await sleep(500);
  facts.overlayOff = await overlayBtn.innerText();
  await clip("d_overlay_off.png");
  await overlayBtn.click();

  // Text to sign direction: a typed message, avatar playback, highlighted chip, speed control
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      console.error("step failed:", name, e.message.split("\n")[0]);
      await page.screenshot({ path: shot(`d_failed_${name}.png`), fullPage: true });
      throw e;
    }
  };
  await step("fill", () => page.locator("#chat-text").fill("I went to the hospital yesterday", { timeout: 15000 }));
  await step("send", () => page.getByRole("button", { name: /^Send$/ }).click({ timeout: 15000 }));
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /^Pause/.test(b.innerText)), null, { timeout: 90000 }).catch(() => {});
  await step("speed", () => page.locator("[role=radio]", { hasText: "1.5x" }).click({ timeout: 15000 }));
  // wait until a chip is highlighted (the avatar is on a sign)
  await page.waitForFunction(() => document.querySelectorAll("[data-chip][data-active=true]").length > 0, null, { timeout: 60000 }).catch(() => {});
  await sleep(300);
  facts.playing = await page.evaluate(() => ({
    active: [...document.querySelectorAll("[data-chip][data-active=true]")].map((e) => e.textContent),
    speed: document.querySelector("[role=radio][aria-checked=true]")?.textContent,
    progress: document.querySelector('[aria-label="Playback progress"]')?.getAttribute("aria-valuenow"),
    bubbles: [...document.querySelectorAll("[data-bubble]")].map((e) => e.getAttribute("data-bubble") + ": " + e.innerText.replace(/\s+/g, " ").slice(0, 120)),
  }));
  await page.screenshot({ path: shot("d_conversation_text_to_sign.png"), fullPage: true });

  // Sign to English tab (isolated mode): window text and UNRECOGNIZED / recognized result
  await page.getByRole("button", { name: "Stop camera" }).first().click().catch(() => {});
  await sleep(500);
  await tab("Sign → English");
  await startCamera();
  await page.waitForFunction(() => /Model ready:/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
  await sleep(6000);
  await page.getByRole("button", { name: /Recognize sign/ }).click();
  await sleep(2500);
  facts.windowText = (await text()).match(/Recognizes one isolated sign[^\n]*/)?.[0] ?? null;
  await page.screenshot({ path: shot("d_sign_to_english.png"), fullPage: true });
  await page.getByRole("button", { name: "Stop camera" }).first().click().catch(() => {});

  facts.errors = errors;
  fs.writeFileSync(shot("d_facts.json"), JSON.stringify(facts, null, 1));
  console.log(JSON.stringify(facts, null, 1));
  await browser.close();
})().catch((e) => {
  console.error("FAILED", e.message.split("\n")[0]);
  process.exit(1);
});
