// End-to-end test of APL TV's Movies and Series pages in the PC preview, against mock-xtream.js (README.md; run.sh
// starts it all): the browse page and its sections, moving around it with the remote, a category's page with its
// filters, Left/Right to the next category, Back, OK held, adult categories, and the Series tab.
"use strict";
const { chromium } = require("playwright");
const path = require("path");
// screenshots: a folder outside the repository
const OUT = process.env.OUT || path.join(require("os").tmpdir(), "apltv-vod-e2e");
require("fs").mkdirSync(OUT, { recursive: true });
const MOCK = "http://127.0.0.1:8092";
const APP = "http://127.0.0.1:8080/index.html";

let failures = 0;
function check(name, ok, extra) { console.log((ok ? "PASS " : "FAIL ") + name + (extra !== undefined && !ok ? "  " + JSON.stringify(extra) : "")); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((mock) => {
    if (localStorage.getItem("apltv.sources")) return;
    localStorage.setItem("apltv.sources", JSON.stringify([{ id: "x1", type: "xtream", name: "My Server", server: mock, user: "u", pass: "p" }]));
    localStorage.setItem("apltv.prefs", JSON.stringify({ setupDone: 1, language: "en", resumePrompt: false, sportsTab: false, tvGuide: false, crashReports: "never", autoUpdate: false, sounds: false }));
  }, MOCK);
  await page.goto(APP);
  await page.waitForFunction(() => window.TV && TV.data && TV.data.catalog() && TV.data.catalog().movies.items.length > 0 &&
    document.getElementById("boot").classList.contains("is-hidden"), null, { timeout: 30000 });

  let V = "v-movies";
  async function key(k, n) { for (let i = 0; i < (n || 1); i++) { await page.keyboard.press(k); await sleep(160); } await sleep(150); }
  // after OK held, the app takes no OK for half a second (nav.js: no second press by mistake)
  async function hold() { await page.keyboard.down("Enter"); await sleep(900); await page.keyboard.up("Enter"); await sleep(700); }
  async function shot(name) { await sleep(400); await page.screenshot({ path: path.join(OUT, name + ".png") }); }
  // what the page shows: the browse page's sections, the focused tile, a category's header, bar and covers, the menu
  const st = () => page.evaluate((v) => {
    const r = document.getElementById(v), q = (s) => r.querySelector(s), txt = (e) => (e ? e.textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim() : "");
    const nameOf = (t) => { const n = t.querySelector(".vt__name"); return n ? n.firstChild.textContent : ""; };
    const tileOf = (t) => ({ name: nameOf(t), tag: txt(t.querySelector(".vt__tag")), n: txt(t.querySelector(".vt__n")) });
    const foc = q(".vt.is-focused"), focSec = foc ? foc.closest(".vb__sec").querySelector(".vb__h") : null;
    const cards = Array.from(r.querySelectorAll(".vod__grid .card")).map((c) => ({ c, b: c.getBoundingClientRect() }))
      .filter((x) => x.b.width > 0).sort((a, b) => (a.b.top - b.b.top) || (a.b.left - b.b.left));
    const chips = Array.from(r.querySelectorAll(".vc__bar .chip"));
    const menu = document.getElementById("menu");
    return {
      cat: r.classList.contains("is-cat"), deep: r.classList.contains("is-deep"), focus: TV.shell.focusOn(),
      secs: Array.from(r.querySelectorAll(".vb__sec")).map((s) => ({ h: s.querySelector(".vb__h") ? s.querySelector(".vb__h").firstChild.textContent : "",
        sub: txt(s.querySelector(".vb__sub")), tiles: Array.from(s.querySelectorAll(".vt")).map(tileOf) })),
      tile: foc ? nameOf(foc) : null, tileTag: foc ? txt(foc.querySelector(".vt__tag")) : null, tileSec: focSec ? focSec.firstChild.textContent : (foc ? "" : null),
      title: txt(q(".vc__title")), titleFocused: q(".vc__title").classList.contains("is-focused"),
      prev: txt(q(".vc__nb--prev")), next: txt(q(".vc__nb--next")), info: txt(q(".vc__info")),
      chips: chips.map(txt), chipsOn: chips.map((c) => c.classList.contains("is-on")), chip: chips.map((c) => c.classList.contains("is-focused")).indexOf(true),
      caps: cards.map((x) => txt(x.c.querySelector(".card__cap"))), card: txt(r.querySelector(".vod__grid .card.is-focused .card__cap")),
      empty: txt(q(".vod__grid .empty__text")), headShown: getComputedStyle(q(".vc")).opacity !== "0",
      menuOpen: menu.classList.contains("is-open"), menuTitle: txt(menu.querySelector(".menu__title")),
      menu: Array.from(menu.querySelectorAll(".menu__item")).map(txt), menuAt: Array.from(menu.querySelectorAll(".menu__item")).map((m) => m.classList.contains("is-focused")).indexOf(true)
    };
  }, V);
  // in a menu, down to the line that starts with this text, then OK
  async function pick(start) {
    const s = await st();
    const i = s.menu.findIndex((m) => m.indexOf(start) === 0);
    if (i < 0) { check("menu has " + start, false, s.menu); return; }
    await key(i > s.menuAt ? "ArrowDown" : "ArrowUp", Math.abs(i - s.menuAt));
    await key("Enter");
  }

  /* ---------- Movies: the browse page ---------- */
  await page.evaluate(() => TV.shell.go("movies"));
  await sleep(1200);
  let s = await st();
  const heads = s.secs.map((x) => x.h);
  check("sections in order", same(heads, ["", "Genres", "Services & Collections", "Quality", "Countries & Languages", "From Your Provider"]), heads);
  const sec = (h) => (s.secs.filter((x) => x.h === h)[0] || { tiles: [] }).tiles;
  check("your lists first", same(sec("").map((t) => t.name), ["New", "Top Rated", "My List", "All Movies"]), sec(""));
  check("All Movies counts the categories you can see (adult left out)", sec("")[3].n === "114", sec("")[3]);
  const genres = sec("Genres");
  check("genres gathered from the provider's names, in APL TV's order", same(genres.map((t) => t.name), ["Action", "Comedy", "Drama", "Horror", "Sci-Fi", "Animation", "Family & Kids", "Documentary"]), genres.map((t) => t.name));
  check("Action is EN + 4K + FR + PL Filmy Akcji", genres[0].n === "24 movies", genres[0]);
  check("Comedy is EN Comedy + FR Comédie", genres[1].n === "12 movies", genres[1]);
  check("Family & Kids is EN Family & Kids + KIDS | CARTOONS", genres[6].n === "12 movies", genres[6]);
  check("Animation found in KIDS | CARTOONS", genres[5].n === "6 movies", genres[5]);
  check("services, then collections (Rocky from ROCKY SAGA)", same(sec("Services & Collections").map((t) => t.name), ["Netflix", "Disney+", "Marvel", "Rocky"]), sec("Services & Collections"));
  check("quality: 4K UHD from 4K | ACTION and 4K | UHD MOVIES", same(sec("Quality"), [{ name: "4K UHD", tag: "", n: "12" }]), sec("Quality"));
  check("countries and languages, the biggest first", same(sec("Countries & Languages").map((t) => t.name + " " + t.n), ["English 54", "France 12", "Poland 6"]), sec("Countries & Languages"));
  const prov = s.secs[s.secs.length - 1];
  check("every category from the provider, adult left out", prov.tiles.length === 19 && !prov.tiles.some((t) => /adult/i.test(t.name)), prov.tiles.map((t) => t.name));
  check("provider section says how many", prov.sub === "All 19 categories, as your provider names them", prov.sub);
  check("provider tiles keep their country badge", prov.tiles[1].tag === "EN" && prov.tiles[1].name === "Action" && prov.tiles[1].n === "6", prov.tiles[1]);
  check("genre tiles show covers", await page.evaluate(() => document.querySelectorAll("#v-movies .vt--art .vt__pic").length > 0));
  check("tabs keep the focus at first", s.focus === "tabs" && s.tile === null, s);

  /* moving around with the remote */
  await key("ArrowDown");
  s = await st();
  check("Down from the tabs: the first tile", s.focus === "view" && s.tile === "New", s.tile);
  await shot("1-browse");
  await key("ArrowRight");
  check("Right: Top Rated", (await st()).tile === "Top Rated");
  await key("ArrowDown");
  s = await st();
  check("Down: the genre right under it", s.tileSec === "Genres" && s.tile === "Drama", s.tile);
  await key("ArrowUp");
  check("Up: back to Top Rated", (await st()).tile === "Top Rated");
  await key("ArrowUp");
  check("Up from the first row: the tabs", (await st()).focus === "tabs");
  await key("ArrowDown");
  check("Down again: the same tile", (await st()).tile === "Top Rated");
  await key("ArrowDown"); await key("ArrowLeft", 2);
  check("Left twice: Action", (await st()).tile === "Action");
  await key("ArrowDown", 9);
  s = await st();
  check("Down to the end: the provider's categories", s.tileSec === "From Your Provider", s.tile);
  check("the page scrolled to keep it in view", await page.evaluate(() => { const t = document.querySelector("#v-movies .vt.is-focused").getBoundingClientRect(); return t.top >= 0 && t.bottom <= 1080; }));
  await shot("2-provider");
  await key("ArrowDown", 3);
  check("Down at the very end stays there", (await st()).tileSec === "From Your Provider");

  /* ---------- a genre's page ---------- */
  await key("ArrowUp", 12);
  check("back at the top", (await st()).focus === "tabs");
  await key("ArrowDown"); await key("ArrowDown");
  s = await st();
  check("on Action", s.tile === "Action", s.tile);
  await key("Enter");
  await sleep(300);
  s = await st();
  check("OK opens Action's page", s.cat && s.title === "Action" && s.info === "Genres · 21 movies", { title: s.title, info: s.info });
  check("versions of a film are one cover (Action Film 1 in HD and 4K)", s.caps.filter((c) => c === "Action Film 1").length === 1, s.caps);
  check("its neighbours: none before, Comedy after", s.prev === "" && s.next === "Comedy", { prev: s.prev, next: s.next });
  check("Sort, 4K Only and Language in the bar", same(s.chips, ["Sort", "4K Only", "All Languages"]), s.chips);
  check("the first cover has the focus", !!s.card && s.card === s.caps[0], s.card);
  check("the header shows", s.headShown);
  await shot("3-genre");

  await key("ArrowUp");
  s = await st();
  check("Up from the covers: the bar, on Sort", s.chip === 0 && !s.card, s.chip);
  await key("ArrowRight"); await key("Enter");
  s = await st();
  check("4K Only: the 4K titles", s.info === "Genres · 6 movies" && s.chipsOn[1] && s.chip === 1, { info: s.info, on: s.chipsOn });
  check("4K Only keeps a film that has a 4K version", s.caps.indexOf("Action Film 2") >= 0, s.caps);
  await key("ArrowRight"); await key("Enter");
  s = await st();
  check("Language opens a menu with the counts", s.menuOpen && s.menuTitle === "Language" && same(s.menu, ["All Languages", "English · 6", "France · 6", "Poland · 6"]), s.menu);
  await pick("France");
  s = await st();
  check("France and 4K Only: nothing, said so", s.info === "Genres · 0 movies" && s.empty === "Nothing here with these filters." && s.chips[2] === "France", { info: s.info, empty: s.empty, chips: s.chips });
  check("the focus stays in the bar", s.chip === 2 && !s.card, s.chip);
  await key("ArrowDown");
  check("Down with no covers: stays in the bar", (await st()).chip === 2);
  await key("ArrowLeft"); await key("Enter");
  s = await st();
  check("4K Only off: the French films", s.info === "Genres · 6 movies" && !s.chipsOn[1] && s.chipsOn[2], { info: s.info, on: s.chipsOn });
  await key("ArrowLeft"); await key("Enter");
  s = await st();
  check("Sort opens its menu", s.menuOpen && s.menuTitle === "Sort By" && s.menu.length === 5, s.menu);
  await pick("A to Z");
  s = await st();
  const sortedCaps = s.caps.slice().sort((a, b) => a.localeCompare(b));
  check("A to Z", s.chips[0] === "A to Z" && same(s.caps, sortedCaps), s.caps);
  await shot("4-filters");

  /* Left/Right on the title: the next genre, with the same filters */
  await key("ArrowUp");
  s = await st();
  check("Up from the bar: the title", s.titleFocused && s.chip < 0, s);
  await key("ArrowRight");
  s = await st();
  check("Right on the title: Comedy, still in French (no 4K there: no 4K Only)", s.title === "Comedy" && s.info === "Genres · 6 movies" && same(s.chips, ["A to Z", "France"]) && s.prev === "Action" && s.next === "Drama", { title: s.title, info: s.info, chips: s.chips });
  await key("ArrowLeft", 2);
  s = await st();
  check("Left twice: Action, the first one (no further)", s.title === "Action" && s.titleFocused, s.title);
  await page.evaluate(() => TV.setPref("moviesSort", "default"));

  /* Back: to the browse page, on the tile it came from */
  await key("Escape");
  s = await st();
  check("Back: the browse page, on Action", !s.cat && s.tile === "Action" && s.focus === "view", { cat: s.cat, tile: s.tile });
  await key("Enter");
  s = await st();
  check("opened again: no filters", s.info === "Genres · 21 movies" && same(s.chips, ["Sort", "4K Only", "All Languages"]) && !s.chipsOn.some(Boolean), { info: s.info, chips: s.chips });

  /* deep in the covers */
  await key("ArrowDown");
  s = await st();
  check("second row of covers: the header steps aside", s.deep && s.card === s.caps[7], { deep: s.deep, card: s.card, caps: s.caps });
  await sleep(300);
  check("header hidden", !(await st()).headShown);
  await shot("5-deep");
  /* a title's page, then Back: the same cover, still deep in the covers */
  await key("ArrowRight", 2);
  const onCard = (await st()).card;
  await key("Enter");
  await sleep(600);
  check("OK on a cover opens its page", await page.evaluate(() => document.getElementById("detail").classList.contains("is-open")));
  await key("Escape");
  await sleep(500);
  s = await st();
  check("Back from a title's page: the same cover, header still aside", s.cat && s.deep && s.card === onCard && !s.titleFocused && s.chip < 0, { card: s.card, was: onCard, deep: s.deep, title: s.titleFocused });
  await key("ArrowLeft", 2);
  await key("Escape");
  s = await st();
  check("Back deep in the covers: the first cover, header back", s.cat && !s.deep && s.card === s.caps[0], { cat: s.cat, deep: s.deep, card: s.card });
  await key("Escape");
  check("Back again: the browse page", !(await st()).cat);

  /* a service and a collection */
  await key("ArrowDown", 2);
  s = await st();
  check("Down to Services & Collections", s.tileSec === "Services & Collections", s.tile);
  await key("ArrowLeft", 5); await key("ArrowRight", 3);
  check("on Rocky", (await st()).tile === "Rocky");
  await key("Enter");
  s = await st();
  check("Rocky's page", s.title === "Rocky" && s.info === "Services & Collections · 6 movies" && s.prev === "Marvel" && s.next === "", { title: s.title, info: s.info, prev: s.prev });
  check("one category, one language, no 4K: Sort alone", same(s.chips, ["Sort"]), s.chips);
  await key("Escape");

  /* one of the provider's own categories */
  await key("ArrowDown", 3);
  s = await st();
  check("Down to the provider's categories, under Rocky", s.tileSec === "From Your Provider" && s.tile === "Comedy", s.tile);
  await key("ArrowLeft");
  await key("Enter");
  s = await st();
  check("EN · Action as the provider sends it", s.title === "EN · Action" && s.info === "From Your Provider · 6 movies" && s.prev === "NEW Releases" && s.next === "Comedy", { title: s.title, info: s.info, prev: s.prev, next: s.next });
  const order = await page.evaluate(() => TV.data.itemsIn("movies", "x1:2").map((x) => x.title));
  check("in the provider's order", same(s.caps, order), { caps: s.caps, order });
  await key("ArrowUp", 2);
  check("its title", (await st()).titleFocused);
  await hold();
  s = await st();
  check("OK held on its title: hide it", s.menuOpen && s.menu[0] === "Hide This Category", s.menu);
  await key("Escape");
  await key("Escape");
  s = await st();
  check("Back: the browse page, on EN · Action", !s.cat && s.tile === "Action" && s.tileTag === "EN", { tile: s.tile, tag: s.tileTag });
  await hold();
  s = await st();
  check("OK held on a provider tile: hide it or its country", s.menuOpen && s.menuTitle === "EN · Action" && s.menu[0] === "Hide This Category", { title: s.menuTitle, menu: s.menu });
  await key("Escape");
  await key("ArrowUp", 3); await key("ArrowLeft", 4);
  check("on Netflix", (await st()).tile === "Netflix");
  await hold();
  s = await st();
  check("OK held on a gathered tile: no menu, it just opens", !s.menuOpen && s.cat && s.title === "Netflix", { menu: s.menuOpen, title: s.title });
  await key("Escape");

  /* hiding a category through the menu: gone from the page and from its genre */
  await key("ArrowDown", 3);
  await key("ArrowRight");
  check("on EN · Action again", (await st()).tile === "Action");
  await hold(); await key("Enter");
  await sleep(200);
  const asks = await page.evaluate(() => ({ open: document.getElementById("alert").classList.contains("is-open"), btns: Array.from(document.querySelectorAll("#alert .alert__btn")).map((x) => x.textContent) }));
  check("asks first", asks.open && same(asks.btns, ["Cancel", "Hide"]), asks);
  await key("ArrowDown"); await key("Enter");
  await sleep(500);
  s = await st();
  check("hidden: gone from the provider's list", s.secs[s.secs.length - 1].tiles.length === 18 && !s.secs[s.secs.length - 1].tiles.some((t) => t.tag === "EN" && t.name === "Action"), s.secs[s.secs.length - 1].tiles.map((t) => t.name));
  check("and from Action's count", s.secs[1].tiles[0].n === "18 movies", s.secs[1].tiles[0]);
  await page.evaluate(() => { const c = TV.data.catalog().movies.cats.filter((x) => x.raw === "EN | ACTION")[0]; TV.data.setCatOff(c, false); });
  await sleep(500);
  check("shown again", (await st()).secs[1].tiles[0].n === "24 movies");

  /* a title you hid gives no cover to its genre's tile */
  const pics = () => page.evaluate(() => Array.from(document.querySelectorAll("#v-movies .vt--art")[0].querySelectorAll(".vt__pic")).map((i) => i.getAttribute("src")));
  const before = await pics();
  const shown = await page.evaluate((src) => { const x = TV.data.catalog().movies.items.filter((m) => m.poster === src)[0]; TV.data.setHidden(x, true); return x.title; }, before[0]);
  await sleep(500);
  const after = await pics();
  check("a hidden title's cover leaves its genre's tile", after.length === 2 && after.indexOf(before[0]) < 0, { before, after, hid: shown });
  await page.evaluate(() => { TV.data.hiddenList().forEach((h) => TV.data.unhide(h.key)); });
  await sleep(500);
  check("and comes back with the title", same(await pics(), before));

  /* adult categories: only when turned on in Settings */
  await page.evaluate(() => { TV.setPref("showAdult", true); TV.data.rebuild(); });
  await sleep(800);
  s = await st();
  check("adult content on: its category is listed", s.secs[s.secs.length - 1].tiles.length === 20 && s.secs[s.secs.length - 1].tiles.some((t) => /Adults/.test(t.name)) && s.secs[0].tiles[3].n === "120", s.secs[s.secs.length - 1].tiles.map((t) => t.name));
  await page.evaluate(() => { TV.setPref("showAdult", false); TV.data.rebuild(); });
  await sleep(800);
  check("and gone again", (await st()).secs[s.secs.length - 1].tiles.length === 19);

  const wasOn = (await st()).tile;

  /* ---------- Series ---------- */
  V = "v-series";
  await page.evaluate(() => TV.shell.go("series"));
  await sleep(1200);
  s = await st();
  check("Series: the same sections", same(s.secs.map((x) => x.h), ["", "Genres", "Services & Collections", "Countries & Languages", "From Your Provider"]), s.secs.map((x) => x.h));
  check("Series: your lists", same(s.secs[0].tiles.map((t) => t.name), ["New", "Top Rated", "My List", "All Series"]), s.secs[0].tiles);
  check("Series: Sitcoms are Comedy, Anime, Docuseries are Documentary, KIDS is Family",
    same(s.secs[1].tiles.map((t) => t.name + " " + t.n), ["Comedy 4 series", "Anime 4 series", "Family & Kids 4 series", "Documentary 4 series"]), s.secs[1].tiles);
  check("Series: Netflix", same(s.secs[2].tiles.map((t) => t.name), ["Netflix"]), s.secs[2].tiles);
  check("Series: all six categories", s.secs[s.secs.length - 1].tiles.length === 6);
  await key("ArrowDown", 2);
  await key("Enter");
  s = await st();
  check("Series: Comedy's page", s.title === "Comedy" && s.info === "Genres · 4 series", { title: s.title, info: s.info });
  await shot("6-series");
  await key("Escape");
  check("Series: Back to the browse page", !(await st()).cat);

  /* the Movies tab kept its place */
  V = "v-movies";
  await page.evaluate(() => TV.shell.go("movies"));
  await sleep(800);
  await key("ArrowDown");
  s = await st();
  check("Movies kept the tile it was on", !s.cat && s.tile === wasOn, { tile: s.tile, was: wasOn });

  check("no script errors", errors.length === 0, errors);
  await browser.close();
  console.log(failures ? failures + " FAILED" : "ALL PASSED");
  console.log("screenshots: " + OUT);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
