// End-to-end test of the categories list on the left (app/js/catpanel.js) in Live TV and the Guide, in the PC preview,
// against mock-live.js (README.md; run.sh starts it all): 59 categories from 10 countries, so the list is by country.
"use strict";
const { chromium } = require("playwright");
const path = require("path");
// screenshots: a folder outside the repository
const OUT = process.env.OUT || path.join(require("os").tmpdir(), "apltv-live-e2e");
require("fs").mkdirSync(OUT, { recursive: true });
const MOCK = "http://127.0.0.1:8093";
const APP = "http://127.0.0.1:8080/index.html";

let failures = 0;
function check(name, ok, extra) { console.log((ok ? "PASS " : "FAIL ") + name + (extra !== undefined && !ok ? "  " + JSON.stringify(extra) : "")); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((mock) => {
    if (localStorage.getItem("apltv.sources")) return;
    localStorage.setItem("apltv.sources", JSON.stringify([{ id: "x1", type: "xtream", name: "My Server", server: mock, user: "u", pass: "p" }]));
    // no picture behind (the PC preview cannot play the streams): the lists only
    localStorage.setItem("apltv.prefs", JSON.stringify({ setupDone: 1, language: "en", resumePrompt: false, sportsTab: false, crashReports: "never", autoUpdate: false, sounds: false, autoPreview: false }));
  }, MOCK);
  await page.goto(APP);
  await page.waitForFunction(() => window.TV && TV.data && TV.data.catalog() && TV.data.catalog().live.chans.length > 0 &&
    document.getElementById("boot").classList.contains("is-hidden"), null, { timeout: 30000 });

  async function key(k, n) { for (let i = 0; i < (n || 1); i++) { await page.keyboard.press(k); await sleep(160); } await sleep(150); }
  // the channels follow the list once the remote rests (320 ms)
  async function rest() { await sleep(600); }
  async function hold() { await page.keyboard.down("Enter"); await sleep(900); await page.keyboard.up("Enter"); await sleep(700); }
  async function shot(name) { await sleep(400); await page.screenshot({ path: path.join(OUT, name + ".png") }); }
  const st = (v) => page.evaluate((v) => {
    const r = document.getElementById(v), txt = (e) => (e ? e.textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim() : "");
    // a button's parts apart: its country flag, its name, its count
    const parts = (e) => (e ? Array.from(e.childNodes).map((n) => n.textContent).join(" ").replace(/ /g, " ").replace(/\s+/g, " ").trim() : "");
    const cp = r.querySelector(".cp"), rows = cp ? Array.from(cp.querySelectorAll(".cp__row")) : [];
    const menu = document.getElementById("menu");
    const gnames = Array.from(r.querySelectorAll(".grow__name")).map(txt);
    return {
      focus: TV.shell.focusOn(), open: !!(cp && cp.classList.contains("is-open")), pushed: r.classList.contains("has-cats"),
      row: txt(cp && cp.querySelector(".cp__row.is-focused .cp__name")), rowGrp: !!(cp && cp.querySelector(".cp__row.is-focused.is-grp")),
      rowSub: !!(cp && cp.querySelector(".cp__row.is-focused.is-sub")), current: rows.filter((x) => x.classList.contains("is-current")).map((x) => txt(x.querySelector(".cp__name"))),
      opened: rows.filter((x) => x.classList.contains("is-open")).map((x) => txt(x.querySelector(".cp__name"))), names: rows.map((x) => txt(x.querySelector(".cp__name"))),
      chip: parts(r.querySelector(v === "v-live" ? ".lv__chips .chip" : ".guide__cat .chip")), chipFocused: !!r.querySelector(v === "v-live" ? ".lv__chips .chip.is-focused" : ".guide__cat .chip.is-focused"),
      card: txt(r.querySelector(".lcard.is-focused .lcard__t")), firstCard: txt(r.querySelector(".lcard .lcard__t")), empty: txt(r.querySelector(".lv__empty, .guide__empty")),
      gfirst: gnames[0] || "", cell: txt(r.querySelector(".gcell.is-focused .gcell__t")), cellPast: !!r.querySelector(".gcell.is-focused.is-past"), meta: txt(r.querySelector(".guide__meta")),
      menuOpen: menu.classList.contains("is-open"), menu: Array.from(menu.querySelectorAll(".menu__item")).map(txt)
    };
  }, v);

  /* ---------------- Live TV ---------------- */
  await page.evaluate(() => TV.shell.go("live", true));
  await sleep(1500);
  let s = await st("v-live");
  check("Live TV: the cards, the category on its button, no list", s.focus === "view" && !s.open && s.card === "ENTERTAINMENT 1" && /UK Entertainment 14/.test(s.chip), s);
  await key("ArrowRight", 3);
  await key("Escape");
  s = await st("v-live");
  check("Back on the 4th channel: the list opens on the category shown", s.open && s.pushed && s.row === "Entertainment" && s.rowSub && s.current[0] === "Entertainment", s);
  check("by country (59 categories): its country open, the others closed", s.opened.length === 1 && s.opened[0] === "United Kingdom" && s.names.indexOf("United States") > 0 && s.names.indexOf("Sports") > 0 && s.names.indexOf("Deportes") < 0, s.names);
  check("Favorites, Recent and All Channels first", s.names.slice(0, 3).join("|") === "Favorites|Recent|All Channels", s.names.slice(0, 4));
  await shot("live-list");
  await key("ArrowDown"); await rest();
  s = await st("v-live");
  check("▼: the cards follow, the list stays open", s.open && s.row === "Sports" && s.firstCard === "SPORTS 1" && /UK Sports 6/.test(s.chip), s);
  await key("Enter");
  s = await st("v-live");
  check("OK: into its channels, the list closes", !s.open && !s.pushed && s.card === "SPORTS 1" && s.focus === "view", s);
  await key("ArrowLeft");
  s = await st("v-live");
  check("◀ on the first channel: the list opens", s.open && s.row === "Sports", s);
  // to the next country: down past the UK's categories
  for (let i = 0; i < 12 && !(await st("v-live")).rowGrp; i++) await key("ArrowDown");
  s = await st("v-live");
  check("▼ past the last of a country: the next country's line", s.rowGrp && s.row === "United States", s);
  await key("ArrowRight");
  s = await st("v-live");
  check("▶ on a country: it opens, the other one closes", s.opened.join("|") === "United States" && s.row === "United States", s.opened);
  await key("ArrowRight"); await rest();
  s = await st("v-live");
  check("▶ again: its first category, the cards follow", s.rowSub && s.row === "Entertainment" && s.firstCard === "ENTERTAINMENT 1" && /US Entertainment/.test(s.chip), s);
  await key("ArrowDown"); await key("ArrowLeft");
  s = await st("v-live");
  check("◀ in a country: back to its line", s.rowGrp && s.row === "United States", s);
  await key("ArrowLeft");
  s = await st("v-live");
  check("◀ on an open country: it closes", s.opened.length === 0 && s.row === "United States", s.opened);
  await key("ArrowRight"); await key("ArrowRight"); await key("ArrowRight"); await rest();
  s = await st("v-live");
  check("▶ on a category: into its channels", !s.open && s.focus === "view" && /US Entertainment/.test(s.chip) && s.card === "ENTERTAINMENT 1", s);
  await key("Escape"); await key("Escape");
  s = await st("v-live");
  check("Back in the list: out to the tabs, the list closed", s.focus === "tabs" && !s.open && !s.pushed, s);
  await key("ArrowDown");
  s = await st("v-live");
  check("▼ from the tabs: the cards again", s.focus === "view" && !s.open && s.card === "ENTERTAINMENT 1", s);
  await key("ArrowUp");
  s = await st("v-live");
  check("▲ from the cards: the category's button", s.chipFocused && !s.open, s);
  await key("Enter");
  s = await st("v-live");
  check("OK on the button: the list", s.open && s.row === "Entertainment", s);
  // up to the top, then past it: the tabs
  for (let i = 0; i < 20 && (await st("v-live")).row !== "Favorites"; i++) await key("ArrowUp");
  await key("ArrowUp");
  s = await st("v-live");
  check("▲ past Favorites: the tabs", s.focus === "tabs" && !s.open, s);
  // Favorites, empty
  await key("ArrowDown"); await key("Escape");
  for (let i = 0; i < 20 && (await st("v-live")).row !== "Favorites"; i++) await key("ArrowUp");
  await rest(); await key("Enter");
  s = await st("v-live");
  check("Favorites with none: the message, the focus on the button", !s.open && /No favorites yet/.test(s.empty) && s.chipFocused, s);
  // OK held on a provider category in the list (the UK's Regional): hide it
  await key("Escape"); await key("ArrowDown", 3);
  await key("ArrowRight"); await key("ArrowRight"); await key("ArrowDown", 7); await rest();
  s = await st("v-live");
  const hideName = s.row;
  await hold();
  s = await st("v-live");
  check("OK held on a category in the list: hide it or its country", s.menuOpen && s.menu.join("|") === "Hide This Category|Hide Everything from United Kingdom", s.menu);
  await key("Enter"); await key("ArrowDown"); await key("Enter"); await sleep(400);
  s = await st("v-live");
  check("hidden: gone from the list, which stays open", s.open && !s.menuOpen && s.names.indexOf(hideName) < 0 && s.names.length > 10, { hideName, names: s.names.slice(0, 8), open: s.open });
  await key("Escape");

  /* ---------------- Guide ---------------- */
  await page.evaluate(() => { TV.setPref("liveCat", "x1:2"); TV.shell.go("guide", true); });    // UK | SPORTS
  await sleep(2000);
  await key("ArrowDown", 4); await sleep(800);
  s = await st("v-guide");
  check("Guide: down the channels, no list", s.focus === "view" && !s.open && /SPORTS 5/.test(s.meta) && /UK Sports 6/.test(s.chip), s);
  await key("Escape");
  s = await st("v-guide");
  check("Back deep in the guide: the list, on the category shown", s.open && s.pushed && s.row === "Sports" && s.current[0] === "Sports", s);
  await key("ArrowDown"); await rest();
  s = await st("v-guide");
  check("▼: the guide follows", s.open && s.row === "Movies" && s.gfirst === "MOVIES 1" && /UK Movies 6/.test(s.chip), s);
  await shot("guide-list");
  await key("Enter"); await sleep(500);
  s = await st("v-guide");
  check("OK: into the guide on its first channel", !s.open && s.focus === "view" && /MOVIES 1/.test(s.meta) && s.cell && !s.cellPast, s);
  await key("ArrowLeft");
  s = await st("v-guide");
  check("◀ on what is on now (no replay): the list", s.open && s.row === "Movies", s);
  await key("ArrowRight"); await sleep(500);
  await key("ArrowDown", 2); await sleep(500);          // MOVIES 3: a replay of 3 days
  s = await st("v-guide");
  const nowCell = s.cell;
  await key("ArrowLeft");
  s = await st("v-guide");
  check("◀ on a channel with a replay: its past programme, no list", !s.open && /MOVIES 3/.test(s.meta) && s.cellPast && s.cell !== nowCell, s);
  await key("ArrowRight"); await key("ArrowUp", 2);
  await key("ArrowUp");
  s = await st("v-guide");
  check("▲ on the first channel: the category's button", s.chipFocused && !s.open, s);
  await key("Enter");
  s = await st("v-guide");
  check("OK on the button: the list", s.open && s.row === "Movies", s);
  for (let i = 0; i < 20 && (await st("v-guide")).row !== "Favorites"; i++) await key("ArrowUp");
  await rest(); await key("Enter");
  s = await st("v-guide");
  check("Favorites with none: the message, the list stays", s.open && s.row === "Favorites" && /No favorites yet/.test(s.empty), s);
  await key("Escape");
  s = await st("v-guide");
  check("Back in the list: out to the tabs", s.focus === "tabs" && !s.open && !s.pushed, s);

  // Groups of yours: Live TV last on group A, then the Guide on group B, deleted from its list
  await page.evaluate(() => {
    const D = TV.data, c = D.catalog().live.chans, a = D.addChanGroup("Group A"), b = D.addChanGroup("Group B");
    D.toggleChanGroup(a, c[0].id); D.toggleChanGroup(b, c[20].id); D.toggleChanGroup(b, c[21].id);
    TV.setPref("liveCat", "grp:" + a); TV.shell.go("live", true);
  });
  await sleep(1200);
  s = await st("v-live");
  check("Live TV on a group of yours", /Group A 1/.test(s.chip), s);
  await page.evaluate(() => TV.shell.go("guide", true));
  await sleep(1200);
  await key("Escape");
  s = await st("v-guide");
  check("the Guide's list: your groups after All Channels, on the one shown", s.names.slice(3, 5).join("|") === "Group A|Group B" && s.row === "Group A", s.names.slice(0, 6));
  await key("ArrowDown"); await rest();
  s = await st("v-guide");
  check("▼ to group B: the guide shows it", s.row === "Group B" && /Group B 2/.test(s.chip), s);
  await hold();
  s = await st("v-guide");
  check("OK held on a group: rename or delete it", s.menuOpen && s.menu.join("|") === "Rename|Delete the Group", s.menu);
  await key("ArrowDown"); await key("Enter"); await key("ArrowDown"); await key("Enter"); await sleep(500);
  s = await st("v-guide");
  check("group B deleted from the Guide: All Channels, not Live TV's group A", s.open && s.names.indexOf("Group B") < 0 && /All Channels/.test(s.chip) && s.current.join("|") === "All Channels", s);
  await key("Escape");

  check("no script errors", errors.length === 0, errors);
  await browser.close();
  console.log(failures ? failures + " FAILED" : "ALL PASSED");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
