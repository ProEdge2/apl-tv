/* ============================================================
   vod.js: Movies and Series.
   A browse page first: your lists (New, Top Rated, My List…), then the
   provider's categories gathered by APL TV (Genres, Services & Collections,
   Quality, Languages: "EN | ACTION", "FR | ACTION" and "4K | ACTION" are one
   Action), then every category as the provider sends it. A tile opens its
   page: its name (Left/Right there: the next one of the same section), Sort,
   4K Only and Language, and the covers in 7 columns below. OK opens a
   title's page, OK held adds it to My List.
   ============================================================ */
(function (global) {
    "use strict";

    var TV = global.TV, el = TV.el, esc = TV.esc, T = TV.t, D = TV.data, S = TV.smart;

    /* ---------- the provider's categories gathered ----------
       Words of the category names (folded: no case nor accents), in the languages providers use. "stem*": any ending.
       A category can be in several places ("4K | ACTION": Action and 4K UHD); one that fits nowhere is only in
       From Your Provider. */
    var GENRES = [
        ["action", "Action", 4, "action|accion|azione|akcja|akcji|sensacyjn*|aksiyon|actie|acao|اكشن"],
        ["comedy", "Comedy", 38, "comedy|comedies|comedie|comedia|comedias|commedia|commedie|komedia|komedie|komedi|komodie|komodien|sitcom*|humor|humour|standup|stand up|كوميدي|كوميديا"],
        ["drama", "Drama", 280, "drama|dramas|drame|drames|dramma|drammi|dramat|dramaty|dram|دراما"],
        ["thriller", "Thriller", 220, "thriller*|suspense|suspenso|gerilim|اثاره"],
        ["horror", "Horror", 350, "horror|horrors|horrory|horreur|epouvante|terror|terreur|korku|slasher|رعب"],
        ["scifi", "Sci-Fi", 195, "sci fi|scifi|science fiction|ciencia ficcion|ficcao cientifica|fantascienza|bilim kurgu|fantastyka naukowa|خيال علمي"],
        ["fantasy", "Fantasy", 265, "fantasy|fantastique|fantasia|fantastico|fantastyka|fantastik"],
        ["adventure", "Adventure", 25, "adventure*|aventure*|aventura*|avventura|avventure|abenteuer*|przygod*|macera"],
        ["animation", "Animation", 300, "animation*|animated|animacion|animacao|animazione|animacja|animowan*|animasyon|animadas|animada|cartoon*|dessins animes|dessin anime|dibujos animados|zeichentrick*|tekenfilm*|bajki|كرتون|رسوم متحركه"],
        ["anime", "Anime", 330, "anime|animes|manga"],
        ["family", "Family & Kids", 48, "family|familia|familiar|famille|famiglia|familijn*|kids|kid|children|child|enfants|enfant|jeunesse|ninos|infantil|infantiles|bambini|kinder|kinderen|dzieci*|rodzin*|cocuk|aile|اطفال"],
        ["crime", "Crime", 210, "crime|crimes|criminal|policier|polar|crimen|policiaco|policiaca|crimine|poliziesco|kryminal*|krimi*|suc|gangster*|mafia"],
        ["mystery", "Mystery", 240, "mystery|mysteries|mystere|mysteres|misterio|mistero|tajemnic*|gizem"],
        ["romance", "Romance", 340, "romance|romances|romantic|romantique|romantica|romanticas|romantico|romans|romantyczn*|romantik|liebesfilm*|رومانسي|رومانسيه"],
        ["documentary", "Documentary", 160, "documentary|documentaries|docu|docus|docs|docuseries|doku|documentaire*|documental*|documentari*|documentario|dokument*|belgesel|وثائقي|وثائقيه"],
        ["war", "War", 60, "war|guerre|guerra|wojenn*|krieg*|savas|military|militaire|militar"],
        ["western", "Western", 30, "western|westerns"],
        ["history", "History", 40, "history|historical|historique|historia|historico|historica|storico|storica|historyczn*|tarih|تاريخي"],
        ["music", "Music", 310, "music|musical|musicals|musique|musica|musicale|concert|concerts|muzyk*|muzik"],
        ["sport", "Sport", 120, "sport|sports|deporte|deportes|sportowe"],
        ["biography", "Biography", 20, "biography|biographies|biopic|biopics|biographie|biografia"],
        ["christmas", "Christmas", 0, "christmas|xmas|noel|navidad|natale|swiateczn*|holiday|holidays"],
        ["reality", "Reality TV", 190, "reality|tele realite|telerrealidad"],
        ["talk", "Talk Shows", 200, "talk show|talk shows|talkshow*"],
        ["soap", "Soaps & Telenovelas", 320, "soap|soaps|telenovela*|novela|novelas"]
    ];
    var SERVICES = [
        ["netflix", "Netflix", "netflix"], ["disney", "Disney+", "disney*"], ["apple", "Apple TV+", "apple*"], ["prime", "Prime Video", "amazon*|prime"],
        ["hbo", "HBO Max", "hbo*"], ["hulu", "Hulu", "hulu"], ["paramount", "Paramount+", "paramount*"], ["peacock", "Peacock", "peacock"],
        ["starz", "Starz", "starz"], ["showtime", "Showtime", "showtime"], ["crave", "Crave", "crave"], ["canal", "Canal+", "canal+|canal plus|canalplus"],
        ["sky", "Sky", "sky"], ["britbox", "BritBox", "britbox"], ["bbc", "BBC", "bbc*"], ["itv", "ITVX", "itv*"], ["shahid", "Shahid", "shahid"], ["osn", "OSN+", "osn*"],
        ["zee5", "ZEE5", "zee5|zee"], ["hotstar", "Hotstar", "hotstar"], ["viaplay", "Viaplay", "viaplay"], ["rakuten", "Rakuten TV", "rakuten"], ["mubi", "MUBI", "mubi"],
        ["discovery", "Discovery+", "discovery*"], ["crunchyroll", "Crunchyroll", "crunchyroll"]
    ];
    var COLLECTIONS = [
        ["marvel", "Marvel", "marvel|mcu"], ["dc", "DC", "dc|dceu"], ["starwars", "Star Wars", "star wars"], ["bond", "James Bond 007", "james bond|007"],
        ["potter", "Harry Potter", "harry potter|wizarding world"], ["pixar", "Pixar", "pixar"], ["dreamworks", "DreamWorks", "dreamworks"], ["ghibli", "Studio Ghibli", "ghibli"],
        ["lotr", "The Lord of the Rings", "lord of the rings|hobbit|seigneur des anneaux"], ["furious", "Fast & Furious", "fast and furious|fast furious"],
        ["jurassic", "Jurassic Park", "jurassic*"], ["transformers", "Transformers", "transformers"], ["xmen", "X-Men", "x men|xmen"], ["mi", "Mission: Impossible", "mission impossible"]
    ];
    var QUALITY = [["uhd", "4K UHD", "4k|uhd|2160p|2160"], ["hdr", "HDR & Dolby Vision", "hdr|hdr10|dolby vision|dv"], ["3d", "3D", "3d"]];
    var COLL_WORDS = "collection*|saga|sagas|trilog*|franchise|coleccion*|collezion*|kolekcj*";
    var NOISE_WORDS = "movies|movie|films|film|filmy|filme|peliculas|pelicula|series|serie|séries|seriale|tv|vod|hd|fhd|sd|the|les|la|el";

    function rx(words) {
        var parts = String(words).split("|").map(function (w) {
            var stem = /\*$/.test(w);
            w = S.fold(w.replace(/\*$/, ""));
            return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (stem ? "[^ ]*" : "");
        }).filter(Boolean);
        return new RegExp("(?:^| )(?:" + parts.join("|") + ")(?= |$)");
    }
    var RX = null;
    function rules() {
        if (RX) return RX;
        function each(l, i) { return l.map(function (r) { return { id: r[0], name: r[1], hue: r[2], re: rx(r[i]) }; }); }
        RX = { genres: each(GENRES, 3), services: each(SERVICES, 2), colls: each(COLLECTIONS, 2), quality: each(QUALITY, 2), coll: rx(COLL_WORDS), noise: rx(NOISE_WORDS) };
        return RX;
    }
    var RX_4K = /\b(4K|UHD|2160P?)\b/i;

    /* Where one category goes: { genres: [ids], svc: id, col: { id, name }, quality: [ids] } */
    var classCache = {};
    function classify(c) {
        var key = c.id + "\u0001" + (c.raw || c.name);
        if (classCache[key]) return classCache[key];
        var R = rules(), f = " " + S.fold((c.name || "") + " " + (c.tag && c.tag.length > 3 ? c.tag : "")) + " ";
        f = f.replace(/\s+/g, " ").trim();
        var out = { genres: [], svc: null, col: null, quality: [] };
        R.genres.forEach(function (g) { if (g.re.test(f)) out.genres.push(g.id); });
        R.quality.forEach(function (q) { if (q.re.test(f)) out.quality.push(q.id); });
        for (var i = 0; i < R.services.length; i++) if (R.services[i].re.test(f)) { out.svc = R.services[i].id; break; }
        for (var j = 0; j < R.colls.length; j++) if (R.colls[j].re.test(f)) { out.col = { id: R.colls[j].id, name: R.colls[j].name }; break; }
        if (!out.col && !out.svc && R.coll.test(f)) {
            // "HARRY POTTER COLLECTION" is known; "ROCKY SAGA" becomes a collection of its own, named without its noise
            var words = String(c.name || "").split(/\s+/).filter(function (w) { var g = S.fold(w); return g && !R.coll.test(g) && !R.noise.test(g) && !/^[·|:\-–]+$/.test(w); });
            var nm = words.join(" ").replace(/^[\s·|:\-–]+|[\s·|:\-–]+$/g, "");
            if (nm) out.col = { id: "c:" + S.fold(nm), name: nm };
        }
        if (Object.keys(classCache).length > 4000) classCache = {};
        classCache[key] = out;
        return out;
    }

    function make(kind, viewId) {
        var key = kind === "movies" ? "movies" : "series";
        var root, bWrap, bIn, gridClip, head, headTitle, headPrev, headNext, headInfo, headBar, grid;
        var visible = false, dirty = true, coverStale = false, mode = "browse";
        // the browse page
        var G = null, tiles = [], rows = [], bIndex = 0, bScroll = 0, wantX = null, tmdbList = null, lastId = null;
        // a category's page
        var cur = null, zone = "grid", barItems = [], barIndex = 0, only4k = false, langF = "", deep = false;
        var fromTabs = true;            // the focus was up in the tabs (blur), not on a title's page
        var SORTS = [["default", T("Default Order")], ["added", T("Recently Added")], ["az", T("A to Z")], ["year", T("Year, Newest First")], ["rating", T("Rating, Best First")]];
        var VIEW_H = 764, VIEW_H_DEEP = 910;

        function build() {
            root = TV.$(viewId);
            root.innerHTML = "";
            bWrap = el("div", "vb");
            bIn = el("div", "vb__in");
            bWrap.appendChild(bIn);
            head = el("div", "vc");
            var top = el("div", "vc__top");
            headPrev = el("div", "vc__nb vc__nb--prev");
            headTitle = el("div", "vc__title");
            headNext = el("div", "vc__nb vc__nb--next");
            top.appendChild(headPrev); top.appendChild(headTitle); top.appendChild(headNext);
            headBar = el("div", "vc__bar");
            head.appendChild(top); head.appendChild(headBar);
            gridClip = el("div", "vod__grid");
            root.appendChild(bWrap); root.appendChild(head); root.appendChild(gridClip);
            grid = new TV.Grid({ clip: gridClip, cols: 7, cw: 256, ch: 444, viewH: VIEW_H, make: TV.card.poster });
        }

        /* ---------- the sections ---------- */
        function noun(n) { return kind === "movies" ? (n === 1 ? T("1 movie") : T("{n} movies", { n: n.toLocaleString(TV.locale) })) : (n === 1 ? T("1 series") : T("{n} series", { n: n.toLocaleString(TV.locale) })); }
        function gather() {
            var cat = D.catalog(), adult = TV.pref("showAdult"), R = rules();
            var cats = cat ? cat[key].cats.filter(function (c) { return c.count && !c.off && (adult || !c.adult) && c.name; }) : [];
            var gen = {}, svc = {}, col = {}, qual = {}, lang = {}, colOrder = [], q4k = {};
            function add(map, id, c, extra) {
                var e = map[id];
                if (!e) { e = map[id] = extra || {}; e.cats = []; e.count = 0; if (map === col) colOrder.push(id); }
                e.cats.push(c.id); e.count += c.count;
            }
            cats.forEach(function (c) {
                var k = classify(c);
                k.genres.forEach(function (g) { add(gen, g, c); });
                k.quality.forEach(function (q) { add(qual, q, c); if (q === "uhd") q4k[c.id] = 1; });
                if (k.svc) add(svc, k.svc, c);
                if (k.col) add(col, k.col.id, c, { name: k.col.name });
                if (isLang(c)) add(lang, c.group, c);
            });
            var out = { quick: [], genres: [], svc: [], qual: [], lang: [], tmdb: [], prov: [], q4k: q4k };
            function entry(sec, id, name, e, more) {
                var x = { id: id, sec: sec, name: name, cats: e.cats, count: e.count };
                for (var k in more || {}) x[k] = more[k];
                return x;
            }
            // your lists
            var part = cat ? cat[key] : null;
            if (part) {
                out.quick.push({ id: "recent", sec: "quick", name: T("New") });
                out.quick.push({ id: "top", sec: "quick", name: T("Top Rated") });
                out.quick.push({ id: "mylist", sec: "quick", name: T("My List"), count: D.itemsIn(key, "mylist").length });
                var seen = D.recentlyWatched(key).length;
                if (seen) out.quick.push({ id: "watched", sec: "quick", name: T("Recently Watched"), count: seen });
                // the categories you can see: not the adult ones nor the ones hidden in Settings
                var total = cats.reduce(function (n, c) { return n + c.count; }, 0);
                out.quick.push({ id: "all", sec: "quick", name: kind === "movies" ? T("All Movies") : T("All Series"), count: total });
            }
            R.genres.forEach(function (g) { if (gen[g.id]) out.genres.push(entry("genres", "x/genre/" + g.id, T(g.name), gen[g.id], { hue: g.hue })); });
            R.services.forEach(function (s) { if (svc[s.id]) out.svc.push(entry("svc", "x/svc/" + s.id, s.name, svc[s.id])); });
            colOrder.forEach(function (id) { out.svc.push(entry("svc", "x/col/" + id, col[id].name, col[id])); });
            R.quality.forEach(function (q) { if (qual[q.id]) out.qual.push(entry("qual", "x/q/" + q.id, T(q.name), qual[q.id])); });
            var langs = Object.keys(lang);
            if (langs.length > 1) langs.forEach(function (g) { out.lang.push(entry("lang", "x/lang/" + g, S.groupName(g), lang[g])); });
            out.lang.sort(function (a, b) { return b.count - a.count; });
            (tmdbList || []).forEach(function (g) { out.tmdb.push({ id: "g:" + g.id, sec: "tmdb", name: g.name }); });
            cats.forEach(function (c) { out.prov.push({ id: c.id, sec: "prov", name: c.name, tag: c.tag || "", src: c.srcName || "", cats: [c.id], count: c.count, cat: c }); });
            out.all = [].concat(out.quick, out.genres, out.svc, out.qual, out.lang, out.tmdb, out.prov);
            out.byId = {};
            out.all.forEach(function (e) { out.byId[e.id] = e; });
            return out;
        }
        // a category's country or language ("EN", "FR"…), not a word APL TV could not place ("4K", "XXX")
        function isLang(c) { return !!(c && c.group && !c.media && S.groupName(c.group) !== c.group); }
        function sectionOf(e) { return G && e ? G[e.sec] || [] : []; }

        /* ---------- the browse page ---------- */
        function tileHtml(e, i) {
            var n = e.count ? "<span class='vt__n'>" + esc(e.sec === "genres" ? noun(e.count) : e.count.toLocaleString(TV.locale)) + "</span>" : "";
            if (e.sec === "genres") {
                var pics = D.sampleIn(key, e.cats, 2).map(function (x, k) {
                    var u = TV.card.posterArt(x);
                    return u ? "<img class='vt__pic vt__pic--" + (k ? "b" : "a") + "' src='" + esc(u) + "' alt=''>" : "";
                }).join("");
                var h = e.hue || 0;
                return "<div class='vt vt--art' data-i='" + i + "' style='background:linear-gradient(150deg,hsl(" + h + ",42%,36%),hsl(" + ((h + 35) % 360) + ",48%,16%))'>" +
                    pics + "<span class='vt__label'><span class='vt__name'>" + esc(e.name) + "</span>" + n + "</span></div>";
            }
            if (e.sec === "prov") {
                return "<div class='vt vt--prov' data-i='" + i + "'>" + (e.tag ? "<span class='vt__tag'>" + esc(e.tag) + "</span>" : "") +
                    "<span class='vt__name'>" + esc(e.name) + (e.src ? "<span class='vt__src'>" + esc(e.src) + "</span>" : "") + "</span>" + n + "</div>";
            }
            var cls = e.sec === "quick" ? "vt--quick" : e.sec === "svc" ? "vt--svc" : "vt--pill";
            return "<div class='vt " + cls + "' data-i='" + i + "'><span class='vt__name'>" + esc(e.name) + "</span>" + n + "</div>";
        }
        function renderBrowse(keepId) {
            G = gather();
            var secs = [
                ["quick", "", "quick"], ["genres", T("Genres"), "art"], ["svc", T("Services & Collections"), "svc"], ["qual", T("Quality"), "pills"],
                ["lang", T("Countries & Languages"), "pills"], ["tmdb", T("More Genres from TMDB"), "pills"], ["prov", T("From Your Provider"), "prov"]
            ];
            var html = "", i = 0;
            secs.forEach(function (s) {
                var list = G[s[0]];
                if (!list.length) return;
                var sub = s[0] === "prov" ? "<span class='vb__sub'>" + esc(T("All {n} categories, as your provider names them", { n: list.length })) + "</span>" : "";
                // your lists share the width, however many there are
                var cols = s[0] === "quick" ? " style='grid-template-columns:repeat(" + list.length + ",minmax(0,1fr))'" : "";
                html += "<section class='vb__sec'>" + (s[1] ? "<h2 class='vb__h'>" + esc(s[1]) + sub + "</h2>" : "") + "<div class='vb__tiles vb__tiles--" + s[2] + "'" + cols + ">";
                list.forEach(function (e) { e.i = i; html += tileHtml(e, i); i++; });
                html += "</div></section>";
            });
            if (!i) html = "<div class='empty' style='top:160px;width:1728px'><div class='empty__text'>" + esc(T("Nothing here.")) + "</div></div>";
            bIn.innerHTML = html;
            var els = bIn.querySelectorAll(".vt");
            tiles = [];
            for (var k = 0; k < els.length; k++) tiles.push({ el: els[k], e: G.all[k] });
            layout();
            var want = keepId && G.byId[keepId] ? G.byId[keepId].i : -1;
            bIndex = want >= 0 ? want : TV.clamp(bIndex, 0, Math.max(0, tiles.length - 1));
            paintBrowse(true);
        }
        function layout() {
            rows = [];
            var lastSec = null;
            tiles.forEach(function (t, i) {
                var e = t.el, y = e.offsetTop, sec = e.parentNode.parentNode;
                t.y = y; t.h = e.offsetHeight; t.cx = e.offsetLeft + e.offsetWidth / 2;
                var r = rows.length ? rows[rows.length - 1] : null;
                if (!r || Math.abs(r.y - y) > 4) { r = { y: y, items: [], secTop: sec.offsetTop, first: sec !== lastSec }; rows.push(r); }
                lastSec = sec;
                r.items.push(i); t.row = rows.length - 1;
            });
        }
        function paintBrowse(jump) {
            var on = mode === "browse" && visible && TV.shell.focusOn() === "view";
            tiles.forEach(function (t, i) { t.el.classList.toggle("is-focused", on && i === bIndex); });
            var t = tiles[bIndex];
            if (!t) return;
            if (on) TV.lift(t.el);
            var r = rows[t.row], maxS = Math.max(0, bIn.offsetHeight - 860);
            if (t.row === 0) bScroll = 0;
            else if (t.y - bScroll < 70 || t.y + t.h - bScroll > 880) bScroll = TV.clamp(r.first ? r.secTop - 10 : t.y - 260, 0, maxS);
            bIn.style.transform = "translateY(" + (-bScroll) + "px)";
            if (jump) { bIn.style.transition = "none"; void bIn.offsetHeight; bIn.style.transition = ""; }
        }
        function moveBrowse(dir) {
            var t = tiles[bIndex];
            if (!t) return false;
            var r = rows[t.row], k = r.items.indexOf(bIndex);
            if (dir === "left" || dir === "right") {
                var n = k + (dir === "left" ? -1 : 1);
                if (n < 0 || n >= r.items.length) { TV.sound.edge(); return true; }
                bIndex = r.items[n]; wantX = tiles[bIndex].cx;
            } else {
                var nr = rows[t.row + (dir === "up" ? -1 : 1)];
                if (!nr) { if (dir === "up") return false; TV.sound.edge(); return true; }
                var x = wantX === null ? t.cx : wantX, best = nr.items[0], bd = 1e9;
                nr.items.forEach(function (j) { var d = Math.abs(tiles[j].cx - x); if (d < bd) { bd = d; best = j; } });
                bIndex = best;
            }
            TV.sound.tick();
            paintBrowse();
            return true;
        }
        function showBrowse(keepId) {
            mode = "browse";
            root.classList.remove("is-cat", "is-deep");
            deep = false;
            grid.setActive(false);
            renderBrowse(keepId);
        }

        /* ---------- a category's page ---------- */
        function sortNow() { var s = TV.pref(key + "Sort"); return s && s !== "default" ? s : "default"; }
        function sorted(list, gathered) {
            var how = sortNow();
            if (how === "default" && gathered) how = "added";            // several categories together: the newest first
            if (how === "default" || list.length < 2) return list;
            var rows2 = list.map(function (x, i) {
                var v;
                if (how === "az") v = S.fold(x.title || x.name);
                else if (how === "year") v = x.year || (TV.meta.known(x) || {}).year || 0;
                else if (how === "rating") { var m = TV.meta.known(x); v = (m && parseFloat(m.imdb)) || x.rating || 0; }
                else v = x.added || 0;
                return { x: x, v: v, i: i };
            });
            rows2.sort(how === "az" ? function (a, b) { return a.v < b.v ? -1 : a.v > b.v ? 1 : a.i - b.i; }
                                    : function (a, b) { return (b.v - a.v) || (a.i - b.i); });
            return rows2.map(function (r) { return r.x; });
        }
        function versionsOf(x) { return x.versions && x.versions.length ? x.versions : [x]; }
        function is4k(x) {
            return versionsOf(x).some(function (v) { var c = D.catOf(v) || {}; return (G && G.q4k[c.id]) || RX_4K.test((v.name || "") + " " + (c.name || "") + " " + (c.raw || "")); });
        }
        function langsOf(x) { return versionsOf(x).map(function (v) { var c = D.catOf(v); return isLang(c) ? c.group : ""; }); }
        function waiting(id) {
            if (String(id).indexOf("g:") === 0) return !D.genreReady(key, id.slice(2));
            return id === "top" && !D.topReady(key);
        }
        function emptyText(e) {
            var id = e.id;
            if (id === "mylist") return T("Nothing here yet: hold OK on a title to add it to My List.");
            if (id === "watched") return T("What you watch will appear here.");
            var cat = D.catalog();
            if (cat && !cat[key].items.length) return kind === "movies" ? T("No movies came from your playlists yet. APL TV asks your provider again by itself.") : T("No series came from your playlists yet. APL TV asks your provider again by itself.");
            if (waiting(id)) return T("Finding these titles in your catalog…");
            if (only4k || langF) return T("Nothing here with these filters.");
            return D.offCats() ? T("Nothing here. Some countries or categories are hidden: Settings, Countries and Categories.") : T("Nothing here.");
        }
        /* The list of the category, its filters (shown only when they would change something) and its order */
        var full = [], langCounts = {}, has4k = false, hasOther = false;
        function listFor(e) { return e.cats ? D.itemsInCats(key, e.cats) : D.itemsIn(key, e.id); }
        function filtered() {
            has4k = false; hasOther = false; langCounts = {};
            full.forEach(function (x) {
                if (is4k(x)) has4k = true; else hasOther = true;
                var seen = {};
                langsOf(x).forEach(function (g) { if (g && !seen[g]) { seen[g] = 1; langCounts[g] = (langCounts[g] || 0) + 1; } });
            });
            var langs = Object.keys(langCounts);
            var useLang = langF && langCounts[langF] && langs.length > 1, use4k = only4k && has4k && hasOther;
            var out = full;
            if (use4k) out = out.filter(is4k);
            if (useLang) out = out.filter(function (x) { return langsOf(x).indexOf(langF) >= 0; });
            return sorted(out, cur.cats && (cur.cats.length > 1 || cur.sec !== "prov"));
        }
        function load(keep) {
            if (!cur) return;
            full = listFor(cur);
            var items = filtered();
            keep = keep && grid.items.length;
            if (keep) grid.update(items); else grid.set(items, 0);
            if (!items.length) {
                gridClip.querySelector(".vod__gridin").innerHTML = "<div class='empty' style='top:160px;width:1728px'><div class='empty__text'>" + esc(emptyText(cur)) + "</div></div>";
                if (zone === "grid") zone = "bar";
            }
            paintHead();
            setDeep();
            grid.setActive(mode === "cat" && zone === "grid" && visible && TV.shell.focusOn() === "view");
        }
        function neighbours() {
            var l = sectionOf(cur), i = -1;
            for (var k = 0; k < l.length; k++) if (l[k].id === cur.id) { i = k; break; }
            return { list: l, i: i, prev: i > 0 ? l[i - 1] : null, next: i >= 0 && i < l.length - 1 ? l[i + 1] : null };
        }
        function secName(e) {
            return { quick: "", genres: T("Genres"), svc: T("Services & Collections"), qual: T("Quality"), lang: T("Countries & Languages"), tmdb: T("More Genres from TMDB"), prov: T("From Your Provider") }[e.sec] || "";
        }
        function paintHead() {
            if (!cur) return;
            var nb = neighbours(), chev = TV.icon("chevron", 24);
            headTitle.textContent = (cur.tag ? cur.tag + " · " : "") + cur.name;
            headPrev.innerHTML = nb.prev ? "<span class='vc__flip'>" + chev + "</span>" + esc(nb.prev.name) : "";
            headNext.innerHTML = nb.next ? esc(nb.next.name) + chev : "";
            // the bar: where you are and how many, then Sort, 4K Only and Language when they change something
            var n = grid.items.length, info = (secName(cur) ? secName(cur) + " · " : "") + noun(n);
            var sort = sortNow(), sortName = sort === "default" ? T("Sort") : SORTS.filter(function (s) { return s[0] === sort; })[0][1];
            barItems = [{ id: "sort", html: TV.icon("sort", 24) + "&nbsp;&nbsp;" + esc(sortName), on: sort !== "default" }];
            if (has4k && hasOther) barItems.push({ id: "4k", html: (only4k ? TV.icon("check", 22) + "&nbsp;&nbsp;" : "") + esc(T("4K Only")), on: only4k });
            var langs = Object.keys(langCounts);
            if (langs.length > 1) {
                var lname = langF && langCounts[langF] ? S.groupName(langF) : T("All Languages");
                barItems.push({ id: "lang", html: TV.icon("list", 24) + "&nbsp;&nbsp;" + esc(lname), on: !!(langF && langCounts[langF]) });
            }
            barIndex = TV.clamp(barIndex, 0, barItems.length - 1);
            headBar.innerHTML = "<span class='vc__info'>" + esc(info) + "</span>" + barItems.map(function (b) { return "<span class='chip" + (b.on ? " is-on" : "") + "'>" + b.html + "</span>"; }).join("");
            paintFocus();
        }
        function paintFocus() {
            var on = mode === "cat" && visible && TV.shell.focusOn() === "view";
            head.classList.toggle("is-title", on && zone === "title");
            headTitle.classList.toggle("is-focused", on && zone === "title");
            var chips = headBar.querySelectorAll(".chip");
            for (var i = 0; i < chips.length; i++) chips[i].classList.toggle("is-focused", on && zone === "bar" && i === barIndex);
            if (on && zone === "bar" && chips[barIndex]) TV.lift(chips[barIndex]);
            grid.setActive(on && zone === "grid");
        }
        // deep in the covers, the page's top steps aside: two more rows of covers
        function setDeep() {
            var d = mode === "cat" && zone === "grid" && grid.index >= grid.cols;
            if (d === deep) return;
            deep = d;
            root.classList.toggle("is-deep", d);
            grid.viewH = d ? VIEW_H_DEEP : VIEW_H;
            grid.draw();
        }
        function openEntry(e, keepPos) {
            if (!e) return;
            cur = e; lastId = e.id; mode = "cat";
            root.classList.add("is-cat");
            zone = "grid";
            load(keepPos);
            if (!grid.items.length) zone = "bar";
            paintFocus();
        }
        function backToBrowse() {
            showBrowse(cur ? cur.id : lastId);
        }
        function chooseSort() {
            var now = sortNow();
            TV.menu(T("Sort By"), SORTS.map(function (s) {
                return { label: s[1], check: s[0] === now, run: function () { TV.setPref(key + "Sort", s[0]); zone = "bar"; load(); } };
            }));
        }
        function chooseLang() {
            var langs = Object.keys(langCounts).sort(function (a, b) { return langCounts[b] - langCounts[a]; });
            TV.menu(T("Language"), [{ label: T("All Languages"), check: !langF || !langCounts[langF], run: function () { langF = ""; zone = "bar"; load(); } }].concat(langs.map(function (g) {
                return { label: S.groupName(g) + "  ·  " + langCounts[g], check: g === langF, focus: g === langF, run: function () { langF = g; zone = "bar"; load(); } };
            })));
        }
        function barOk() {
            var b = barItems[barIndex];
            if (!b) return;
            if (b.id === "sort") chooseSort();
            else if (b.id === "4k") { only4k = !only4k; load(); }
            else if (b.id === "lang") chooseLang();
        }
        function stepCategory(d) {
            var nb = neighbours(), e = d < 0 ? nb.prev : nb.next;
            if (!e) { TV.sound.edge(); return; }
            TV.sound.tick();
            cur = e; lastId = e.id;
            zone = "title";
            load();
        }

        /* A genre from TMDB or Top Rated still being found in the background grows while you browse it: the new titles
           join once you stop pressing keys, and you stay on the title you were on */
        var refreshJob = null;
        function refreshSoon() {
            TV.uncalm(refreshJob);
            refreshJob = TV.calm(function () {
                if (!visible) { dirty = true; return; }
                if (mode === "cat") load(true);
            }, 1200);
        }

        function render() {
            dirty = false;
            if (!D.catalog() || !D.sources().length) {
                mode = "browse"; root.classList.remove("is-cat", "is-deep"); deep = false; G = null; tiles = []; rows = [];
                bIn.style.transform = "";
                bIn.innerHTML = "<div class='empty' style='top:160px;width:1728px'><div class='empty__title'>" + esc(T("No playlist yet")) +
                    "</div><div class='empty__text'>" + esc(T("Add one in Settings.")) + "</div></div>";
                grid.set([], 0);
                return;
            }
            if (tmdbList === null) {
                tmdbList = [];
                TV.meta.genres(kind === "movies" ? "movie" : "tv").then(function (l) {
                    tmdbList = l || [];
                    if (tmdbList.length) { if (visible && mode === "browse") renderBrowse(tiles[bIndex] && tiles[bIndex].e.id); else dirty = true; }
                });
            }
            if (mode === "cat" && cur) {
                G = gather();
                var again = G.byId[cur.id];
                if (again) { cur = again; load(true); return; }
                mode = "browse";
            }
            showBrowse(tiles[bIndex] && tiles[bIndex].e ? tiles[bIndex].e.id : lastId);
        }

        var view = {
            show: function () {
                if (!root) build();
                visible = true;
                if (dirty) render();
                else if (mode === "browse") paintBrowse(true);
                else { paintFocus(); if (coverStale) grid.refreshCard(grid.index); grid.draw(); }
                coverStale = false;
                TV.bg("", "dark");
            },
            hide: function () { visible = false; TV.meta.clearQueue(); TV.$("bg").classList.remove("is-dark"); },
            /* Down from the tabs: a category's name. Back from a title's page: the cover it was opened from, the page
               as it was (deep in the covers too) */
            enter: function () {
                var tabs = fromTabs;
                fromTabs = false;
                if (mode === "browse") { paintBrowse(); return; }
                if (tabs) zone = "title";
                else if (zone === "grid" && !grid.items.length) zone = "bar";
                setDeep(); paintFocus();
            },
            /* Back: deep in the covers, to their first row; then to the browse page, on the tile you came from; there,
               out to the tabs as before */
            backHandled: function () {
                if (mode !== "cat") return false;
                if (zone === "grid" && grid.index >= grid.cols) { grid.focus(0); setDeep(); TV.sound.tick(); return true; }
                TV.sound.tick();
                backToBrowse();
                return true;
            },
            blur: function () { fromTabs = true; if (mode === "browse") paintBrowse(); else paintFocus(); },
            key: function (code) {
                var K = TV.KEY, dir = { 37: "left", 38: "up", 39: "right", 40: "down" }[code];
                if (!dir) return false;
                if (mode === "browse") return moveBrowse(dir);
                if (zone === "title") {
                    if (dir === "left" || dir === "right") { stepCategory(dir === "left" ? -1 : 1); return true; }
                    if (dir === "up") return false;
                    zone = "bar"; TV.sound.tick(); paintFocus(); return true;
                }
                if (zone === "bar") {
                    if (dir === "left" || dir === "right") {
                        var n = barIndex + (dir === "left" ? -1 : 1);
                        if (n < 0 || n >= barItems.length) { TV.sound.edge(); return true; }
                        barIndex = n; TV.sound.tick(); paintFocus(); return true;
                    }
                    if (dir === "up") { zone = "title"; TV.sound.tick(); paintFocus(); return true; }
                    if (!grid.items.length) { TV.sound.edge(); return true; }
                    zone = "grid"; TV.sound.tick(); paintFocus(); setDeep(); return true;
                }
                if (!grid.move(dir)) {
                    if (dir === "up") { zone = "bar"; TV.sound.tick(); setDeep(); paintFocus(); }
                    else TV.sound.edge();
                } else setDeep();
                return true;
            },
            ok: function () {
                // a category opened from the browse page starts without filters; Left/Right on its title keeps them
                if (mode === "browse") { var t = tiles[bIndex]; if (t) { only4k = false; langF = ""; barIndex = 0; openEntry(t.e); } return; }
                if (zone === "bar") { barOk(); return; }
                if (zone === "title") { if (grid.items.length) { zone = "grid"; paintFocus(); } return; }
                var it = grid.current();
                if (it) TV.detail.open(it);
            },
            canHold: function () {
                if (mode === "browse") { var t = tiles[bIndex]; return !!(t && t.e.cat && t.e.cat.kind); }
                return zone === "grid" ? !!grid.current() : zone === "title" && !!(cur && cur.cat && cur.cat.kind);
            },
            longOk: function () {
                if (mode === "browse" || zone === "title") {       // OK held on one of the provider's categories: hide it, or its whole country
                    var e = mode === "browse" ? tiles[bIndex] && tiles[bIndex].e : cur;
                    TV.categoryMenu(e && e.cat, function () { if (mode === "cat") backToBrowse(); else renderBrowse(); });
                    return;
                }
                var it = grid.current();
                TV.titleMenu(it, function () { load(true); grid.refreshCard(grid.index); grid.draw(); });
            },
            invalidate: function () { dirty = true; if (visible) render(); }
        };
        D.onChange(function (w) {
            if (w === "catalog" || w === "hidden") view.invalidate();
            else if (w === "resume") { if (mode === "cat" && cur && cur.id === "watched") dirty = true; else { coverStale = true; if (mode === "browse") dirty = true; } }
            else if (mode === "cat" && cur && ((w === "top" && cur.id === "top") || (w === "genre" && String(cur.id).indexOf("g:") === 0))) { if (visible) refreshSoon(); else dirty = true; }
        });
        return view;
    }

    TV.views = TV.views || {};
    TV.views.movies = make("movies", "v-movies");
    TV.views.series = make("series", "v-series");
})(window);
