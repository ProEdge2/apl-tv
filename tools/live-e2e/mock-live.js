// A small Xtream Codes server for the Live TV and Guide checks (run.js): many live categories the way big providers
// send them (a country first: "UK | SPORTS", "FR | CINÉMA"), channels in each, and a short guide for every channel
// (get_short_epg). Port 8093. No movies or series.
"use strict";
const http = require("http");
const url = require("url");

const COUNTRIES = {
  UK: ["ENTERTAINMENT", "SPORTS", "MOVIES", "NEWS", "KIDS", "DOCUMENTARIES", "MUSIC", "REGIONAL", "FHD", "4K UHD"],
  US: ["ENTERTAINMENT", "SPORTS", "NEWS", "MOVIES", "KIDS", "LOCAL", "NFL GAME PASS", "NBA LEAGUE PASS"],
  CA: ["GENERAL", "SPORTS", "NEWS", "KIDS", "FRANÇAIS", "MOVIES"],
  FR: ["GÉNÉRALISTES", "SPORT", "CINÉMA", "INFO", "JEUNESSE", "DOCUMENTAIRES"],
  DE: ["ALLGEMEIN", "SPORT", "FILME", "NACHRICHTEN", "KINDER"],
  ES: ["GENERAL", "DEPORTES", "CINE", "NOTICIAS", "INFANTIL"],
  IT: ["GENERALE", "SPORT", "CINEMA", "BAMBINI"],
  PL: ["OGÓLNE", "SPORT", "FILMY", "DZIECI"],
  AR: ["GENERAL", "SPORTS", "NEWS", "RELIGIOUS"],
  IN: ["HINDI", "PUNJABI", "SPORTS"]
};
const OTHER = ["SPORTS PPV EVENTS", "24/7 MOVIES", "24/7 SERIES", "XXX | ADULTS"];
const cats = [], chans = [];
let cid = 0, sid = 1000;
function add(name, n) {
  cid++;
  cats.push({ category_id: String(cid), category_name: name, parent_id: 0 });
  const short = name.replace(/^[A-Z]{2} \| /, "");
  const code = (/^([A-Z]{2}) \|/.exec(name) || [])[1] || "";
  for (let i = 1; i <= n; i++) {
    sid++;
    chans.push({ num: chans.length + 1, name: (code ? code + ": " : "") + short + " " + i + (i % 4 === 0 ? " FHD" : " HD"), stream_type: "live", stream_id: sid,
      stream_icon: "", epg_channel_id: "", added: "1700000000", category_id: String(cid), tv_archive: i % 3 === 0 ? 1 : 0, tv_archive_duration: i % 3 === 0 ? "3" : "0" });
  }
}
Object.keys(COUNTRIES).forEach((code) => COUNTRIES[code].forEach((c, k) => add(code + " | " + c, k === 0 ? 14 : 6)));
OTHER.forEach((c) => add(c, 5));

const TITLES = ["Morning News", "The Big Match", "Cooking Today", "Nature's Wonders", "Evening Film", "Late Show", "Quiz Night", "Cartoon Hour", "Weather", "Talk Time",
  "Classic Movie", "Highlights", "Documentary", "Live Concert", "Kids Club", "Sport Center"];
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
function shortEpg(id) {
  // programmes of 30, 60 or 90 minutes, from 6 hours ago to 20 hours ahead, the same for a channel all day
  const out = [], step = 30 * 60, now = Math.floor(Date.now() / 1000);
  let t = Math.floor(now / step) * step - 6 * 3600, k = id % 7;
  while (t < now + 20 * 3600) {
    const len = step * (1 + ((k + id) % 3));
    out.push({ id: String(t), epg_id: "", title: b64(TITLES[(k + id) % TITLES.length]), lang: "en", start: "", end: "",
      description: b64("A programme on channel " + id + ". Part " + (k + 1) + "."), channel_id: "", start_timestamp: String(t), stop_timestamp: String(t + len) });
    t += len; k++;
  }
  return out;
}
function json(res, o) { res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }); res.end(JSON.stringify(o)); }
http.createServer((req, res) => {
  const u = url.parse(req.url, true), q = u.query;
  if (u.pathname !== "/player_api.php") { res.writeHead(404, { "Access-Control-Allow-Origin": "*" }); return res.end(); }
  const a = q.action || "";
  if (!a) return json(res, { user_info: { auth: 1, status: "Active", exp_date: String(Math.floor(Date.now() / 1000) + 90 * 86400), allowed_output_formats: ["m3u8", "ts"] }, server_info: {} });
  if (a === "get_live_categories") return json(res, cats);
  if (a === "get_live_streams") return json(res, chans);
  if (a === "get_short_epg") return json(res, { epg_listings: shortEpg(+q.stream_id || 0) });
  json(res, []);
}).listen(8093, "127.0.0.1");
