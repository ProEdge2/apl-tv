// A movie paused for minutes, then played again, with the Android app's player (ExoPlayer) stood in for by a fake
// window.APLAndroid: it goes on where it was, without the stream being opened again ("no picture for 180 s" saw the
// pause as a frozen picture). A real freeze after it is still caught. See README.md; run.sh starts the servers.
"use strict";
const { chromium } = require("playwright");

const APP = "http://127.0.0.1:8080/index.html";
let failures = 0;
function check(name, ok, extra) { console.log((ok ? "PASS " : "FAIL ") + name + (extra !== undefined && !ok ? "  " + JSON.stringify(extra) : "")); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [], logs = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { const t = m.text(); if (/^\[APL TV\]/.test(t)) logs.push(t); });
  await page.addInitScript(() => {
    localStorage.setItem("apltv.sources", JSON.stringify([{ id: "x1", type: "xtream", name: "My Server", server: "http://127.0.0.1:8092", user: "u", pass: "p" }]));
    localStorage.setItem("apltv.prefs", JSON.stringify({ setupDone: 1, language: "en", resumePrompt: false, sportsTab: false, tvGuide: false, crashReports: "never", autoUpdate: false, sounds: false }));
    // the clock moves on by hand: minutes of pause in a moment
    const realNow = Date.now.bind(Date);
    window.__skew = 0;
    Date.now = () => realNow() + window.__skew;
    // Player.java as the page sees it (js/android.js): events by window.__aplEvent, a "time" every 500 ms while playing
    const S = window.__fake = { opens: [], session: 0, playing: false, pos: 0, firstTickDelay: 0 };
    const ev = (n, a) => window.__aplEvent && window.__aplEvent(n, a, S.session);
    setInterval(() => { if (S.playing) { S.pos += 500; ev("time", S.pos); } }, 500);
    const impl = {
      openSource(url, live, preview, replace, mode, best, session) { S.opens.push(url); S.session = session; S.playing = false; },
      prepareAt(ms) { S.pos = ms; setTimeout(() => { ev("prepared", null); ev("buffering", false); S.playing = true; }, 300); },
      prepare() { impl.prepareAt(0); },
      // played again: the first new picture comes after firstTickDelay (the stream filling up again after a long pause)
      play() { setTimeout(() => { ev("buffering", false); S.playing = true; }, S.firstTickDelay); },
      pause() { S.playing = false; },
      stop() { S.playing = false; },
      close() { S.playing = false; },
      duration() { return 3600000; },
      seek(ms, id) { S.pos = ms; setTimeout(() => ev("seeked", id), 50); },
      tracks() { return "[]"; }, current() { return "[]"; },
      version() { return "1.4.18"; }, canUhd() { return false; }
    };
    // anything else the app asks the Android side: nothing
    window.APLAndroid = new Proxy(impl, { get: (t, k) => (k in t ? t[k] : () => "") });
  });
  await page.goto(APP);
  await page.waitForFunction(() => window.TV && TV.ANDROID && TV.data && TV.data.catalog() && TV.data.catalog().movies.items.length > 0 &&
    document.getElementById("boot").classList.contains("is-hidden"), null, { timeout: 30000 });
  check("the page runs as the Android app's", await page.evaluate(() => TV.ANDROID && TV.player.native));

  const fake = () => page.evaluate(() => ({ opens: window.__fake.opens.length, playing: window.__fake.playing, state: TV.player.state(), pos: TV.player.position() }));
  await page.evaluate(() => { const it = TV.data.catalog().movies.items[0]; TV.osd.vod({ url: "http://127.0.0.1:8092/movie/u/p/" + it.id + ".mp4", item: it, title: it.title, resumeKey: it.id, start: 0 }); });
  await page.waitForFunction(() => window.__fake.playing && TV.player.position() > 2, null, { timeout: 15000 });
  await sleep(3000);
  let f = await fake();
  check("a movie plays", f.opens === 1 && f.state === "PLAYING", f);

  /* 1. Paused for 3 minutes, then played: the first new picture a little later (2.5 s) */
  await page.evaluate(() => TV.player.pause());
  await sleep(2500);
  await page.evaluate(() => { window.__skew += 180000; window.__fake.firstTickDelay = 2500; TV.player.resume(); });
  await sleep(6000);
  f = await fake();
  check("played again after 3 minutes: not opened again", f.opens === 1, { f, log: logs.filter((l) => /no picture|spinner|again/.test(l)) });
  check("it goes on from where it was", f.playing && f.state === "PLAYING", f);

  /* 2. Paused for 3 minutes while the player lost its stream (buffering), then played */
  await page.evaluate(() => { window.__fake.firstTickDelay = 0; TV.player.pause(); setTimeout(() => window.__aplEvent("buffering", true, window.__fake.session), 100); });
  await sleep(4500);
  await page.evaluate(() => { window.__skew += 180000; window.__fake.firstTickDelay = 2500; TV.player.resume(); });
  await sleep(6000);
  f = await fake();
  check("buffering while paused, played again: not opened again", f.opens === 1, { f, log: logs.filter((l) => /no picture|spinner|again/.test(l)) });

  /* 3. The watchdog still works: played, then no new picture for more than 20 s */
  const opened = f.opens;
  await page.evaluate(() => { window.__fake.playing = false; window.__skew += 25000; });
  await sleep(6000);
  f = await fake();
  check("a picture frozen for 25 s while playing: opened again where it was", f.opens === opened + 1 && logs.some((l) => /no picture for 2\d s/.test(l)), { f, log: logs.slice(-5) });

  check("no script errors", errors.length === 0, errors);
  await browser.close();
  console.log(failures ? failures + " FAILED" : "ALL PASSED");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
