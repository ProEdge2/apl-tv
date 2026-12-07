/* ============================================================
   catpanel.js: the categories of your channels in a list on the left side,
   for Live TV and the Guide (TV.CatPanel). It opens from anywhere in the
   channels (Back, or ◀ at the start), so a category is never far away.
   - ▲▼ move: the channels next to it follow, nothing to press.
   - OK or ▶: into its channels. Back: out, to the tabs.
   - Favorites, Recent, All Channels and your groups first, then the
     provider's categories. More than 40 from several countries: by country,
     one open at a time (OK or ▶ opens a country, ◀ goes back to it).
   - OK held: hide a category or its country, rename or delete a group.
   ============================================================ */
(function (global) {
    "use strict";

    var TV = global.TV, el = TV.el, esc = TV.esc, T = TV.t, D = TV.data;
    var BY_COUNTRY = 40;

    /* Favorites, Recent, All Channels, your groups; then the provider's categories that are shown */
    function entries() {
        var cat = D.catalog(), adult = TV.pref("showAdult"), all = 0;
        var cats = (cat ? cat.live.cats : []).filter(function (c) { return (adult || !c.adult) && !c.off; });
        cats.forEach(function (c) { all += c.count || 0; });
        var top = [
            { id: "fav", name: T("Favorites"), count: D.favIds().length, icon: "star" },
            { id: "recent", name: T("Recent"), count: (TV.load("recent", []) || []).length, icon: "restart" },
            { id: "all", name: T("All Channels"), count: all, icon: "list" }
        ].concat(D.chanGroups().map(function (g) { return { id: "grp:" + g.id, name: g.name, count: g.ids.length, mine: true, icon: "tv" }; }));
        return { top: top, cats: cats };
    }
    /* A category by its id (fav, recent, all, grp:…, or the provider's), with its name and count */
    function find(id) {
        var e = entries(), i;
        for (i = 0; i < e.top.length; i++) if (e.top[i].id === id) return e.top[i];
        for (i = 0; i < e.cats.length; i++) if (e.cats[i].id === id) return e.cats[i];
        return null;
    }
    /* The category's name on a button: Favorites, “UK · Sports” */
    function label(c) { return c ? (c.tag ? "<span class='lrow__flag'>" + esc(c.tag) + "</span>" : "") + esc(c.name) : ""; }
    function iconOf(c) { return c && c.icon ? TV.icon(c.icon, 24) : TV.icon("list", 24); }

    /* opts: { root (the view's element), onPreview(c), onChoose(c), onHold(c, done): OK held on a group of yours;
       returns false when the remote went past its top (the host goes up to the tabs) } */
    function CatPanel(opts) {
        var self = this;
        this.opts = opts;
        this.box = el("div", "cp");
        this.box.appendChild(el("div", "cp__title", esc(T("Categories"))));
        this.list = el("div", "cp__list");
        this.inner = el("div", "cp__in");
        this.list.appendChild(this.inner);
        this.box.appendChild(this.list);
        opts.root.appendChild(this.box);
        this.rows = []; this.els = []; this.index = 0; this.openGrp = null; this.cur = null; this.shown = false; this.scroll = 0; this.job = null;
        this.preview = function () { var r = self.rows[self.index]; if (r && r.c && r.c.id !== self.cur) { self.cur = r.c.id; self.paintCurrent(); opts.onPreview(r.c); } };
    }
    CatPanel.prototype = {
        isOpen: function () { return this.shown; },
        /* Opens on the category shown (its country open) */
        open: function (curId) {
            this.cur = curId;
            this.build();
            var g = null;
            for (var i = 0; i < this.groups.length; i++) if (this.groups[i].cats.some(function (c) { return c.id === curId; })) g = this.groups[i].id;
            this.openGrp = g;
            this.draw();
            this.index = 0;
            for (var k = 0; k < this.rows.length; k++) if (this.rows[k].c && this.rows[k].c.id === curId) { this.index = k; break; }
            this.shown = true;
            this.box.classList.add("is-open");
            this.opts.root.classList.add("has-cats");
            this.paint(true);
        },
        close: function () {
            TV.uncalm(this.job);
            if (!this.shown) return;
            this.shown = false;
            this.box.classList.remove("is-open");
            this.opts.root.classList.remove("has-cats");
        },
        /* The lists again (a category hidden, a group renamed): the panel stays where it was */
        refresh: function () {
            if (!this.shown) return;
            var r = this.rows[this.index], at = r ? (r.c ? r.c.id : "g:" + r.g.id) : null;
            this.build();
            if (this.openGrp !== null && !this.groups.some(function (g) { return g.id === this.openGrp; }, this)) this.openGrp = null;
            this.draw();
            this.index = Math.min(this.index, this.rows.length - 1);
            for (var k = 0; k < this.rows.length; k++) if ((this.rows[k].c ? this.rows[k].c.id : "g:" + this.rows[k].g.id) === at) { this.index = k; break; }
            this.paint(true);
        },
        build: function () {
            var e = entries(), by = {}, groups = [];
            this.top = e.top;
            e.cats.forEach(function (c) {
                var g = c.grp || "";
                if (!by[g]) { by[g] = { id: g, name: D.groupLabel ? D.groupLabel(g) : g || T("Other Categories"), cats: [] }; groups.push(by[g]); }
                by[g].cats.push(c);
            });
            var other = by[""];
            if (other) { groups.splice(groups.indexOf(other), 1); groups.push(other); }      // the categories of no country last
            this.flat = e.cats.length <= BY_COUNTRY || groups.length < 2;
            this.cats = e.cats;
            this.groups = this.flat ? [] : groups;
        },
        /* rows: { c } a category, { g } a country; one country open at a time */
        draw: function () {
            var self = this, rows = [];
            this.top.forEach(function (c) { rows.push({ c: c }); });
            rows.push({ sep: true });
            if (this.flat) this.cats.forEach(function (c) { rows.push({ c: c }); });
            else this.groups.forEach(function (g) {
                var on = g.id === self.openGrp;
                rows.push({ g: g, open: on });
                if (on) g.cats.forEach(function (c) { rows.push({ c: c, sub: g.id }); });
            });
            this.inner.innerHTML = "";
            this.els = [];
            this.rows = [];
            rows.forEach(function (r) {
                if (r.sep) { if (self.cats.length) self.inner.appendChild(el("div", "cp__sep")); return; }
                var e;
                if (r.g) e = el("div", "cp__row is-grp" + (r.open ? " is-open" : ""), "<span class='cp__chev'>" + TV.icon("chevron", 22) + "</span><span class='cp__name'>" + esc(r.g.name) + "</span><span class='cp__n'>" + r.g.cats.length + "</span>");
                else e = el("div", "cp__row" + (r.sub !== undefined ? " is-sub" : ""), (r.sub !== undefined ? "" : iconOf(r.c)) +
                            "<span class='cp__name'>" + (r.sub !== undefined ? esc(r.c.name) : label(r.c)) + "</span>" + (r.c.count ? "<span class='cp__n'>" + r.c.count + "</span>" : ""));
                self.inner.appendChild(e);
                self.els.push(e);
                self.rows.push(r);
            });
            this.paintCurrent();
        },
        /* the category shown changed under the list (the one it was on hidden or deleted: All Channels) */
        setCurrent: function (id) { this.cur = id; if (this.shown) this.paintCurrent(); },
        paintCurrent: function () {
            var cur = this.cur, grpOf = null;
            for (var i = 0; i < this.groups.length; i++) if (this.groups[i].cats.some(function (c) { return c.id === cur; })) grpOf = this.groups[i].id;
            for (var k = 0; k < this.rows.length; k++) {
                var r = this.rows[k];
                this.els[k].classList.toggle("is-current", r.c ? r.c.id === cur : r.g.id === grpOf && !r.open);
            }
        },
        paint: function (now) {
            var self = this;
            this.els.forEach(function (e, i) { e.classList.toggle("is-focused", i === self.index); });
            var e = this.els[this.index];
            if (!e) return;
            // the focused line a third of the way down, never past the list's ends
            var view = this.list.clientHeight || 800, full = this.inner.offsetHeight, y = e.offsetTop - view / 3;
            y = Math.max(0, Math.min(y, full - view + 24));
            if (full <= view) y = 0;
            if (Math.abs(y - this.scroll) > 1 || now) { this.scroll = y; this.inner.style.transform = "translateY(" + (-y) + "px)"; }
        },
        move: function (d) {
            var n = this.index + d;
            if (n < 0 || n >= this.rows.length) return false;
            this.index = n;
            this.paint();
            TV.uncalm(this.job);
            if (this.rows[n].c) this.job = TV.calm(this.preview, 320);
            return true;
        },
        toggle: function (g) {
            var at = g.id;
            this.openGrp = this.openGrp === at ? null : at;
            this.draw();
            for (var k = 0; k < this.rows.length; k++) if (this.rows[k].g && this.rows[k].g.id === at) { this.index = k; break; }
            this.paint(true);
        },
        /* the remote while the panel is open: false when it goes up past the first line (to the tabs) */
        key: function (code) {
            var K = TV.KEY, r = this.rows[this.index];
            if (code === K.UP) { if (this.move(-1)) { TV.sound.tick(); return true; } return false; }
            if (code === K.DOWN) { if (this.move(1)) TV.sound.tick(); else TV.sound.edge(); return true; }
            if (code === K.CH_UP || code === K.CH_DOWN) {
                var d = code === K.CH_UP ? -8 : 8, n = Math.max(0, Math.min(this.rows.length - 1, this.index + d));
                if (n !== this.index) { this.move(n - this.index); TV.sound.tick(); } else TV.sound.edge();
                return true;
            }
            if (code === K.RIGHT) {
                if (!r) return true;
                if (r.g && !r.open) { this.toggle(r.g); TV.sound.tick(); return true; }
                if (r.g) { this.move(1); TV.sound.tick(); return true; }          // open: into its first category
                this.ok(); return true;
            }
            if (code === K.LEFT) {
                if (r && r.sub !== undefined) {                                   // in a country: back to its line
                    for (var k = this.index; k >= 0; k--) if (this.rows[k].g) { this.index = k; this.paint(); break; }
                    TV.sound.tick(); return true;
                }
                if (r && r.g && r.open) { this.toggle(r.g); TV.sound.tick(); return true; }
                TV.sound.edge(); return true;
            }
            return true;
        },
        ok: function () {
            var r = this.rows[this.index];
            if (!r) return;
            if (r.g) { this.toggle(r.g); return; }
            TV.uncalm(this.job);
            var was = this.cur;
            this.cur = r.c.id;
            this.close();
            this.opts.onChoose(r.c, was !== r.c.id);
        },
        canHold: function () { var r = this.rows[this.index]; return !!(r && r.c && (r.c.kind || r.c.mine)); },
        longOk: function () {
            var self = this, r = this.rows[this.index];
            if (!r || !r.c) return;
            function done() { self.refresh(); if (self.opts.onChanged) self.opts.onChanged(); }
            if (r.c.mine) { if (this.opts.onHold) this.opts.onHold(r.c, done); return; }
            TV.categoryMenu(r.c, done);
        }
    };

    TV.CatPanel = CatPanel;
    TV.CatPanel.find = find;
    TV.CatPanel.entries = entries;
    TV.CatPanel.label = label;
    TV.CatPanel.iconOf = iconOf;
})(window);
