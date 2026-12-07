// A small Xtream Codes server for the Movies and Series checks (run.js): the categories a provider sends, in several
// languages and qualities, and titles that come in two versions (HD and 4K). Port 8092.
"use strict";
const http = require("http");
const url = require("url");
const zlib = require("zlib");

const VCATS = ["EN | NEW RELEASES", "EN | ACTION", "EN | COMEDY", "EN | DRAMA", "EN | HORROR", "EN | SCI-FI", "EN | FAMILY & KIDS", "EN | DOCUMENTARY",
  "4K | ACTION", "4K | UHD MOVIES", "NETFLIX MOVIES", "DISNEY+ MOVIES", "MARVEL COLLECTION", "ROCKY SAGA", "FR | ACTION", "FR | COMÉDIE",
  "PL | FILMY AKCJI", "KIDS | CARTOONS", "XXX | ADULTS", "EN | MISC"];
const SCATS = ["EN | NETFLIX SERIES", "EN | SITCOMS", "EN | ANIME", "EN | DOCUSERIES", "FR | SÉRIES", "KIDS | SERIES"];
const movies = [], series = [];
let n = 0;
VCATS.forEach((c, k) => {
  for (let i = 1; i <= 6; i++) {
    n++;
    // the first three of 4K | ACTION are the same films as EN | ACTION's, in 4K: one title, two versions
    const same = c === "4K | ACTION" && i <= 3;
    // every other title is its own: the category's name and a running number
    const name = same ? "Action Film " + i + " 4K (2020)" : c.replace(/^[A-Z0-9+]+ \| /, "").replace(/[^A-Za-zÀ-ÿ ]/g, "").trim() + " Film " + n + " (20" + String(10 + (n % 14)).padStart(2, "0") + ")";
    const realName = c === "EN | ACTION" && i <= 3 ? "Action Film " + i + " (2020)" : name;
    movies.push({ stream_id: 100 + n, name: realName, stream_icon: i <= 2 ? "http://127.0.0.1:8092/img/m" + n + ".png" : "", category_id: String(k + 1),
      rating: String(5 + (i % 5)), added: String(1700000000 + n * 100), container_extension: "mp4" });
  }
});
SCATS.forEach((c, k) => {
  for (let i = 1; i <= 4; i++) series.push({ series_id: 500 + k * 10 + i, name: c.replace(/^[A-Z]+ \| /, "") + " Show " + i, cover: "", category_id: String(k + 1),
    rating: "8", last_modified: String(1700000000 + k * 10 + i), releaseDate: "2020-01-01" });
});
function png(w, h, rgb) {
  const crc = (b) => { let c, t = []; for (let q = 0; q < 256; q++) { c = q; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[q] = c >>> 0; } let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 0xff] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = rgb[0]; raw[o + 1] = rgb[1]; raw[o + 2] = rgb[2]; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const img = png(100, 150, [60, 110, 170]);
function json(res, o) { res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }); res.end(JSON.stringify(o)); }
http.createServer((req, res) => {
  const u = url.parse(req.url, true), q = u.query;
  if (u.pathname.startsWith("/img/")) { res.writeHead(200, { "Content-Type": "image/png", "Access-Control-Allow-Origin": "*" }); return res.end(img); }
  if (u.pathname !== "/player_api.php") { res.writeHead(404); return res.end(); }
  const a = q.action || "";
  if (!a) return json(res, { user_info: { auth: 1, status: "Active", exp_date: String(Math.floor(Date.now() / 1000) + 90 * 86400) }, server_info: {} });
  if (a === "get_live_categories") return json(res, [{ category_id: "9", category_name: "News" }]);
  if (a === "get_live_streams") return json(res, [{ stream_id: 9001, name: "News 1", category_id: "9", stream_icon: "" }]);
  if (a === "get_vod_categories") return json(res, VCATS.map((c, k) => ({ category_id: String(k + 1), category_name: c })));
  if (a === "get_vod_streams") return json(res, movies);
  if (a === "get_series_categories") return json(res, SCATS.map((c, k) => ({ category_id: String(k + 1), category_name: c })));
  if (a === "get_series") return json(res, series);
  if (a === "get_vod_info") return json(res, { info: { plot: "A plot.", duration_secs: "5400" }, movie_data: { stream_id: +q.vod_id } });
  if (a === "get_series_info") return json(res, { info: { plot: "A plot." }, episodes: { "1": [{ id: String(q.series_id) + "01", episode_num: 1, season: 1, title: "Ep 1", container_extension: "mkv", info: {} }] } });
  json(res, []);
}).listen(8092, "127.0.0.1");
