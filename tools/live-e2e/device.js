// What APL TV sets by itself on each Android box (app/js/core.js), with a stand-in for the Android app's bridge
// (window.APLAndroid) saying which box it is: live channels in HLS, and covers sooner (TV.FAST). Against mock-live.js.
"use strict";
const { chromium } = require("playwright");

const APP = "http://127.0.0.1:8080/index.html";
let failures = 0;
function check(name, ok, extra) { console.log((ok ? "PASS " : "FAIL ") + name + (extra !== undefined && !ok ? "  " + JSON.stringify(extra) : "")); if (!ok) failures++; }

async function as(browser, model, prefs) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(([model, prefs]) => {
    localStorage.setItem("apltv.sources", JSON.stringify([{ id: "x1", type: "xtream", name: "My Server", server: "http://127.0.0.1:8093", user: "u", pass: "p" }]));
    localStorage.setItem("apltv.prefs", JSON.stringify(Object.assign({ setupDone: 1, language: "en", sportsTab: false, crashReports: "never", autoUpdate: false, sounds: false }, prefs)));
    // the Android app as the page sees it (MainActivity.java): its model, 4 GB, and nothing else to say
    const impl = { model: () => model, isShield: () => /^NVIDIA .*SHIELD/i.test(model), memory: () => JSON.stringify({ total: 4096 }), version: () => "1.4.18", canUhd: () => false, tracks: () => "[]", current: () => "[]" };
    window.APLAndroid = new Proxy(impl, { get: (t, k) => (k in t ? t[k] : () => "") });
  }, [model, prefs || {}]);
  await page.goto(APP);
  await page.waitForFunction(() => window.TV && TV.data && TV.data.catalog() && TV.data.catalog().live.chans.length > 0, null, { timeout: 30000 });
  const r = await page.evaluate(() => {
    const ch = TV.data.catalog().live.chans[0];
    return { android: TV.ANDROID, streamer: TV.GTV_STREAMER, firetv: TV.FIRETV, fast: TV.FAST, format: TV.pref("liveFormat"), url: TV.data.streamUrl(ch) };
  });
  r.errors = errors;
  await page.close();
  return r;
}

(async () => {
  const browser = await chromium.launch();
  let r = await as(browser, "Google Google TV Streamer");
  check("Google TV Streamer: known, live TV in HLS, covers sooner", r.android && r.streamer && r.fast && r.format === "m3u8" && /\.m3u8$/.test(r.url), r);
  r = await as(browser, "Google Google TV Streamer", { liveFormat: "ts", liveFormatMine: 1 });
  check("Google TV Streamer, MPEG-TS chosen in Settings: it stays", r.streamer && r.format === "ts" && /\.ts$/.test(r.url), r);
  r = await as(browser, "Google Google TV Streamer", { lightMode: "on" });
  check("Google TV Streamer in Light Mode: no extra work", r.streamer && !r.fast, r);
  r = await as(browser, "NVIDIA SHIELD Android TV");
  check("SHIELD: covers sooner, live TV in MPEG-TS as before", !r.streamer && r.fast && r.format !== "m3u8" && /\.ts$/.test(r.url), r);
  r = await as(browser, "Google Chromecast");
  check("Chromecast with Google TV: as before", !r.streamer && !r.fast && r.format !== "m3u8", r);
  r = await as(browser, "Amazon AFTKA");
  check("Fire TV: HLS as before, not the faster pace", r.firetv && !r.streamer && !r.fast && r.format === "m3u8", r);
  check("no script errors", !r.errors.length, r.errors);
  await browser.close();
  console.log(failures ? failures + " FAILED" : "ALL PASSED");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
