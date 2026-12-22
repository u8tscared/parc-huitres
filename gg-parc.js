/* Le Parc à Huîtres × Growth Gusto. Le site garde son design ; tout ce qui change vient de l'app (app.growthgusto.fr) :
   horaires et fermetures, annonce du moment, la carte (plats, prix, descriptions, photos, allergènes, en français, espagnol, anglais),
   la vente à emporter (prix à emporter, huîtres ouvertes, consignes, créneaux de retrait, commande reçue dans l'app) les soirées à venir
   (« Nos soirées » sur l'accueil) et la réservation (le module de réservation Growth Gusto, posé dans la page). Identifiant : <meta name="gg-r"> (ou ?gg= pour essayer).
   Sans identifiant, ou si Growth Gusto ne répond pas, la page garde ses données d'exemple. Lit w/gg-site.js (window.GGSite). */
(function () {
  "use strict";
  var meta = document.querySelector('meta[name="gg-r"]'), qs = new URLSearchParams(location.search);
  var RID = String(qs.get("gg") || (meta && meta.content) || "").trim();
  if (!RID || !window.GGSite || typeof MENU === "undefined") return;
  var D = null, ON = false, TAKE = false, KEYS = {}, SPEC = {}, ORIG = {};
  var AL = { lait: "2", oeufs: "3", gluten: "4", poissons: "5", mollusques: "6", sulfites: "7", arachides: "8", moutarde: "9", crustaces: "0" };
  var norm = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim(); };
  var base = function (s) { return String(s || "").replace(/\s*·\s*(verre|bouteille|à emporter|copa|botella|para llevar|glass|bottle|takeaway)$/i, ""); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  /* the page's own drawings stay, found by the dish's French name */
  MENU.forEach(function (c) { var n = {}; c.items.forEach(function (it, i) { String(it[0]).split(" / ").forEach(function (x) { ORIG[norm(c.id + "|" + x)] = c.id + ":" + i; }); }); });
  /* les visuels du dossier « PAH » (Drive) pour ce que la page ne dessine pas elle-même : [ début du nom, fichier, fond ] */
  var IMG = [["champagne", "champagne.png", "#E4EBF5"], ["tinto de verano", "tinto-de-verano.png", "#E4EBF5"], ["blanc cassis", "blanc-cassis.png", "#E4EBF5"], ["douceur du moment", "douceur-du-moment.png", "#E4EBF5"],
    ["mayonnaise", "sauces.png", "#E4EBF5"], ["aioli", "sauces.png", "#E4EBF5"], ["speciales gillardeau", "gillardeau.png", "#F6F7EE"], ["plateau le parc", "plateau-du-parc.png", "#F6F7EE"], ["le parc", "plateau-du-parc.png", "#F6F7EE"],
    ["crevettes grises", "crevettes-grises.png", "#F6F7EE"], ["crevettes roses", "crevettes-roses.png", "#F6F7EE"], ["saucisson", "saucisson.png", "#F6F7EE"], ["homard", "homard-bleu.png", "#F6F7EE"]];
  var imgOf = function (t) { var n = norm(base(t)); for (var i = 0; i < IMG.length; i++) if (n.indexOf(IMG[i][0]) === 0) return IMG[i]; return null; };
  var ICON = {}, SUB = {}; MENU.forEach(function (c) { ICON[c.id] = c.icon; SUB[c.id] = c.n; });
  function origOf(cat, t) { return ORIG[norm(cat + "|" + base(t))] || ORIG[norm(cat + "|" + t)] || ""; }
  var fmt = function (v) { return (+v).toFixed(2).replace(".", ","); };

  function build(L) {
    var fr = L.fr, byId = { es: {}, en: {} }, catT = { es: {}, en: {} };
    ["es", "en"].forEach(function (g) { (L[g] ? L[g].carte.items : []).forEach(function (i) { byId[g][i.id] = i; }); (L[g] ? L[g].carte.cats : []).forEach(function (c) { catT[g][c.id] = c.t; }); });
    var tri = function (i, k) { return [i[k], (byId.es[i.id] || i)[k], (byId.en[i.id] || i)[k]]; };
    KEYS = {};
    /* 1 · the menu (dishes served on site), wines « · verre » + « · bouteille » back on one line */
    var M = [];
    fr.carte.cats.forEach(function (c) {
      var its = fr.carte.items.filter(function (i) { return i.c === c.id && !i.ot && !i.out; }), rows = [], seen = {};
      its.forEach(function (i) {
        if (seen[i.id]) return; var t = tri(i, "t"), d = tri(i, "d"), p = i.p, m = /\s*·\s*verre$/i.exec(i.t);
        if (m) { var b = its.find(function (x) { return !seen[x.id] && norm(x.t) === norm(base(i.t) + " · bouteille"); }); if (b) { seen[b.id] = 1; p = fmt(i.p) + " / " + fmt(b.p); t = t.map(base); d = d.map(function (x) { return String(x || "").replace(/\s*·\s*[\d,.]+\s*cl$/i, ""); }); } }
        seen[i.id] = 1;
        var k = c.id + ":" + rows.length; KEYS[k] = { o: origOf(c.id, i.t), ph: i.ph, im: imgOf(i.t) };
        rows.push([t[0], t[1], t[2], d[0], d[1], d[2], p, (i.al || []).map(function (a) { return AL[a] || ""; }).join(""), i.nt ? 0 : 1]);
      });
      if (rows.length) M.push({ id: c.id, t: [c.t, catT.es[c.id] || c.t, catT.en[c.id] || c.t], n: SUB[c.id] || ["", "", ""], icon: ICON[c.id] || "", items: rows });
    });
    if (M.length) { MENU.length = 0; M.forEach(function (c) { MENU.push(c); }); }
    /* the oysters of the home page: their prices */
    try { OYS.forEach(function (o) { var n = norm(Array.isArray(o.n) ? o.n[0] : o.n); var i = fr.carte.items.find(function (x) { return x.c === "huitres" && !x.ot && norm(x.t).indexOf(n) === 0; }); if (i) o.p = i.p; }); } catch (e) {}
    /* 2 · takeaway: dozens closed or opened (+ the « Ouverture » line), the takeaway platter, deposits for opened oysters */
    TAKE = !!(fr.take && fr.take.open);
    if (TAKE) {
      var T = GGSite.takeItems(fr); SPEC = {};
      T.forEach(function (i) { var n = norm(i.t); if (/^ouverture/.test(n)) { if (/demi|6/.test(n)) SPEC.open6 = i; else SPEC.open = i; } else if (i.c === "consignes" && /petit/.test(n)) SPEC.small = i; else if (i.c === "consignes" && /grand/.test(n)) SPEC.large = i; });
      if (SPEC.open) OPEN_FEE = SPEC.open.p; if (SPEC.open6) OPEN6 = SPEC.open6.p; if (SPEC.small) CONSIGNE.small = SPEC.small.p; if (SPEC.large) CONSIGNE.large = SPEC.large.p;
      PRODS.length = 0; Object.keys(CART).forEach(function (k) { delete CART[k]; }); TCAT = "all";
      fr.carte.cats.forEach(function (c) {
        var cat = MENU.find(function (x) { return x.id === c.id; }) || { id: c.id, t: [c.t, catT.es[c.id] || c.t, catT.en[c.id] || c.t] };
        /* une seule case par huître : « … · les 6 » rejoint la douzaine, le client choisit 6 ou 12, puis fermées ou ouvertes */
        var six = {}; if (c.id === "huitres") T.forEach(function (x) { if (x.c === "huitres" && /\s·\s*les 6$/i.test(x.t)) six[norm(x.t.replace(/\s*·\s*les 6$/i, ""))] = x; });
        var isSix = function (x) { return c.id === "huitres" && /\s·\s*les 6$/i.test(x.t) && !!findDoz(T, x); };
        T.filter(function (i) { return i.c === c.id && i !== SPEC.open && i !== SPEC.open6 && i !== SPEC.small && i !== SPEC.large && !isSix(i) && !(i.kg && i.kg.step > 0); }).forEach(function (i) {
          var k = "t:" + i.id, t = tri(i, "t").map(function (x, j) { return j === 0 ? x : x; }), d = tri(i, "d");
          var o = origOf(c.id, i.t) || (c.id === "plateaux" && i.ot ? "plateaux:0" : ""); KEYS[k] = { o: o, ph: i.ph, im: imgOf(i.t) };
          var s6 = c.id === "huitres" && SPEC.open ? six[norm(i.t)] : null;
          PRODS.push({ k: k, gid: i.id, cat: cat, it: [base(t[0]), base(t[1]), base(t[2]), d[0], d[1], d[2], i.p, "", 1], price: i.p,
            sizes: !!s6, price6: s6 ? s6.p : null, gid6: s6 ? s6.id : "",
            mode: c.id === "huitres" && SPEC.open ? "choice" : c.id === "plateaux" && i.ot ? "always" : null });
        });
      });
    }
    /* « au poids » : la fiche vendue au kilo (54,80 €/kg, par tranches) rejoint la case du même plat (portion) : un seul choix, portion ou poids */
    if (TAKE) T.forEach(function (w) {
      if (!(w.kg && w.kg.step > 0)) return; var n = norm(base(w.t).replace(/\s*·\s*au poids$/i, ""));
      var p = PRODS.find(function (x) { return x.cat.id === w.c && norm(x.it[0]) === n; });
      if (p) p.wt = { gid: w.id, step: w.kg.step, pkg: w.kg.pkg, p: Math.round(w.kg.pkg * w.kg.step / 10) / 100 };
    });
    ON = true;
  }
  var findDoz = function (T, x) { var b = norm(x.t.replace(/\s*·\s*les 6$/i, "")); return T.some(function (y) { return y !== x && y.c === x.c && norm(y.t) === b; }); };
  function notice(n) {
    var el = document.getElementById("ggpNote"); if (!n || !n.t) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("div"); el.id = "ggpNote"; el.setAttribute("role", "status");
      el.style.cssText = "position:relative;z-index:60;background:var(--lemon,#F2D27A);color:var(--navy,#1B2A4A);text-align:center;font-weight:600;padding:10px 48px 10px 16px;font-size:.95rem;line-height:1.35";
      var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", "Fermer"); x.textContent = "×"; x.style.cssText = "position:absolute;right:10px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:1.4rem;cursor:pointer;color:inherit";
      x.onclick = function () { el.remove(); }; el.appendChild(document.createElement("span")); el.appendChild(x); document.body.insertBefore(el, document.body.firstChild); }
    el.firstChild.textContent = n.t;
  }
  function hours(fr) {
    if (!fr.linked) return; var any = false; for (var g = 0; g < 7; g++) if ((fr.hours[g] || []).length) any = true; if (!any) return;
    for (var i = 0; i < 7; i++) { var h = fr.hours[(i + 1) % 7] || []; HOURS[i] = h.length ? h : null; }
  }
  function resa(fr) {
    if (!fr.resa || !fr.resa.on || document.querySelector("[data-gg=resa]")) return;
    var f = document.getElementById("bookform"); if (!f) return;
    var box = document.createElement("div"); box.className = "card"; box.setAttribute("data-gg", "resa"); box.style.minHeight = "420px";
    f.parentNode.insertBefore(box, f); f.hidden = true; f.style.display = "none";
    try { var rc = document.getElementById("brecap"); if (rc && rc.closest(".card")) rc.closest(".card").style.display = "none"; } catch (e) {}
    var s = document.createElement("script"); s.src = "https://app.growthgusto.fr/w/gg.js"; s.async = true; s.setAttribute("data-r", RID); document.body.appendChild(s);
  }
  /* « Nos soirées » : les soirées créées dans Growth Gusto (Réservations › Soirées), sur l'accueil, sous les trois façons de venir.
     Rien à l'écran quand il n'y en a pas. Le nom et le programme restent tels que l'équipe les a écrits. */
  function soirees(fr) {
    var L = (fr.soirees || []).slice(0, 6), old = document.getElementById("soirees"); if (old) old.remove();
    var ways = document.querySelector('.page[data-page="accueil"] .ways'), at = ways && ways.closest("section"); if (!L.length || !at) return;
    I.ev_k = ["Au Parc, le soir", "En el Parc, por la noche", "Evenings at the Parc"]; I.ev_t = ["Nos soirées", "Nuestras veladas", "Our evenings"]; I.ev_go = ["Réserver ma place", "Reservar mi plaza", "Book my place"]; I.ev_full = ["Complet", "Completo", "Fully booked"]; I.ev_free = ["Gratuit", "Gratis", "Free"];
    var LOC = ["fr-FR", "es-ES", "en-GB"], day = function (k, o) { var d = new Date(k + "T12:00:00"); return LOC.map(function (l) { return new Intl.DateTimeFormat(l, o).format(d); }); };
    var cap = function (a) { return a.map(function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }); };
    var txt = function (k, v, tag, cls) { I[k] = v; return "<" + tag + (cls ? ' class="' + cls + '"' : "") + ' data-i="' + k + '">' + esc(v[0]) + "</" + tag + ">"; };
    if (!document.getElementById("evCss")) { var st = document.createElement("style"); st.id = "evCss"; st.textContent =
      "#soirees{background:var(--sky)}#soirees .evs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:22px}" +
      "#soirees .way{grid-template-rows:auto auto 1fr auto;grid-template-columns:minmax(0,1fr);max-width:560px}#soirees .way>*{min-width:0}#soirees .way h3{overflow-wrap:anywhere}#soirees .evd{display:flex;align-items:center;gap:16px;padding-bottom:16px;border-bottom:2px dashed color-mix(in srgb,var(--navy) 25%,transparent)}" +
      "#soirees .evn{font-family:var(--fd);font-size:3.6rem;line-height:.9;color:var(--rasp)}#soirees .evm{display:grid;gap:2px;font-weight:600;line-height:1.2}#soirees .evm small{font-weight:500;font-size:.9rem;color:var(--ink-soft)}" +
      "#soirees .way p{white-space:pre-line}#soirees .evf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}#soirees .evp{font-weight:600;padding:.35em .8em;border-radius:999px;background:var(--lemon);color:var(--navy);font-size:.92rem}" +
      "#soirees .way.full{box-shadow:none;opacity:.75}"; document.head.appendChild(st); }
    var s = document.createElement("section"); s.className = "sec"; s.id = "soirees";
    s.innerHTML = '<div class="wrap"><div class="sec-head reveal"><span class="eyebrow" data-i="ev_k">' + I.ev_k[0] + '</span><h2 class="tilt" data-i="ev_t">' + I.ev_t[0] + '</h2></div><div class="evs">' + L.map(function (x, i) {
      var open = x.dates.filter(function (d) { return d.left === null || d.left > 0; }), d = open[0] || x.dates[0], full = !open.length, more = x.dates.length - 1, few = !full && d.left !== null && d.left <= 10;
      var mon = day(d.d, { month: "long" }), wd = cap(day(d.d, { weekday: "long" }));
      var eur = String(x.price % 1 ? x.price.toFixed(2).replace(".", ",") : x.price) + " €";
      return "<" + (full ? "div" : 'a href="#reserver" data-ev="' + esc(x.id) + '"') + ' class="way reveal' + (full ? " full" : "") + '"><div class="evd"><span class="evn">' + +d.d.slice(8) + '</span><span class="evm">' + txt("ev_d" + i, wd.map(function (w, j) { return w + " · " + mon[j]; }), "span") +
        (more > 0 ? txt("ev_m" + i, ["et " + more + (more > 1 ? " autres dates" : " autre date"), "y " + more + (more > 1 ? " fechas más" : " fecha más"), "and " + more + " more date" + (more > 1 ? "s" : "")], "small") : few ? txt("ev_m" + i, ["Plus que " + d.left + (d.left > 1 ? " places" : " place"), d.left > 1 ? "Solo quedan " + d.left + " plazas" : "Solo queda 1 plaza", "Only " + d.left + (d.left > 1 ? " places" : " place") + " left"], "small") : "") + "</span></div>" +
        "<h3>" + esc(x.name) + "</h3><p>" + esc(x.desc) + '</p><div class="evf">' + (x.price > 0 ? txt("ev_p" + i, [eur + " par personne", eur + " por persona", (x.price % 1 ? "€" + x.price.toFixed(2) : "€" + x.price) + " per person"], "span", "evp") : '<span class="evp" data-i="ev_free">' + I.ev_free[0] + "</span>") +
        '<span class="go"><span data-i="' + (full ? "ev_full" : "ev_go") + '">' + (full ? I.ev_full[0] : I.ev_go[0]) + "</span>" + (full ? "" : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>') + "</span></div></" + (full ? "div" : "a") + ">"; }).join("") + "</div></div>";
    /* the booking page opens on the evening tapped (?exp=…, reserver/rv-experiences.js) */
    s.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("[data-ev]"); if (!a) return; var id = a.getAttribute("data-ev"), n = 0;
      (function go() { var h = document.querySelector("[data-gg=resa]"), f = h && (h.shadowRoot || h).querySelector("iframe");
        if (f && f.src) { f.src = f.src.replace(/([?&])exp=[^&#]*&?/, "$1").replace(/(#.*)?$/, function (m) { return "&exp=" + encodeURIComponent(id) + m; }); return; } if (n++ < 40) setTimeout(go, 150); })();
    });
    at.parentNode.insertBefore(s, at.nextSibling); if (typeof observeReveals === "function") observeReveals();
  }
  function contact(fr) {
    var f = document.getElementById("cform"); if (!f || !fr.email || f.dataset.gg) return; f.dataset.gg = "1";
    f.addEventListener("submit", function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var g = function (id) { var x = document.getElementById(id); return x ? x.value.trim() : ""; };
      var body = g("cmsg") + "\n\n" + g("cname") + (g("cemail") ? " · " + g("cemail") : "");
      location.href = "mailto:" + fr.email + "?subject=" + encodeURIComponent(g("csub") || "Contact") + "&body=" + encodeURIComponent(body);
    }, true);
  }
  function demoOff() { var st = document.createElement("style"); st.textContent = '.demo[data-i="demo_gg"],.demo[data-i="demo"]{display:none!important}'; document.head.appendChild(st); }

  /* « Commander » (bouton flottant de Growth Gusto) = la même commande à emporter que celle du site : une seule porte d'entrée */
  function oneOrder() {
    var goTake = function () { if (location.hash !== "#emporter") location.hash = "#emporter"; else try { window.dispatchEvent(new HashChangeEvent("hashchange")); } catch (e) {} };
    var tries = 0, t = setInterval(function () {
      var h = document.querySelector("[data-ggw]"); var r = h && h.shadowRoot;
      if (window.GGW && window.GGW.open && !window.GGW._parc) { var o = window.GGW.open; window.GGW.open = function (k) { if (k === "commande" && window.GGP && window.GGP.on()) return goTake(); return o.apply(this, arguments); }; window.GGW._parc = 1; }
      if (r && !r.__parc) { r.__parc = 1; r.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest('[data-k="commande"]'); if (!b || !GGP.on()) return; e.preventDefault(); e.stopPropagation(); goTake(); }, true); }
      if ((r && r.__parc && window.GGW && window.GGW._parc) || ++tries > 60) clearInterval(t);
    }, 500);
  }

  window.GGP = {
    rid: RID,
    on: function () { return ON && TAKE; },
    ill: function (k) { var x = KEYS[k]; if (!ON || !x) return null; if (x.ph) return '<img src="' + esc(x.ph) + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block">'; if (x.im && !(x.o && ILL[x.o] && !/gillardeau/.test(x.im[0]))) return '<img src="img/' + x.im[1] + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;background:' + x.im[2] + ';border-radius:inherit;display:block">'; return x.o && ILL[x.o] ? ILL[x.o]() : ""; },
    shut: function (k) { return !!(D && (D.closures || []).some(function (c) { return c.from <= k && k <= (c.to || c.from); })); },
    days: function () { return D ? GGSite.days(D).map(function (k) { return new Date(k + "T12:00:00"); }) : []; },
    /* jours particuliers : un créneau qui a atteint sa limite de plateaux disparaît (la liste vient du serveur, redemandée toutes les minutes) */
    slots: function (dt) {
      if (!D || !dt) return []; var k = ymd(dt);
      try { GGSite.fill(RID, k, D).then(function (ch) { if (ch && typeof renderPickup === "function") renderPickup(); }); } catch (e) {}
      return GGSite.slots(D, k);
    },
    say: function (e) { return GGSite.say(e, LANG); },
    /* « Les arrivages » : l'inscription entre dans le fichier clients de Growth Gusto, avec l'accord e-mail (bxcPub news) */
    news: function (m) { return RID && window.GGSite && GGSite.news ? GGSite.news(RID, { email: m, src: "arrivages" }) : Promise.reject(new Error("x")); },
    send: function () {
      /* l'indicatif choisi (+34 pour un client espagnol) : « +34 612 345 678 », le 0 de tête retiré ; un numéro déjà en +.. reste tel quel */
      function tel() { var v = String($("#tphone").value || "").trim(), cc = ($("#tcc") && $("#tcc").value) || "+33"; if (/^(\+|00)/.test(v)) return v.replace(/^00/, "+"); v = v.replace(/^0+/, ""); return cc + " " + v; }
      var items = [];
      cartLines().forEach(function (c) {
        if (c.wt) { items.push({ id: c.p.wt.gid, q: c.q, note: "Au poids : " + c.q * c.p.wt.step + " g" }); return; }
        var six = c.sz === 6 && c.p.gid6;
        items.push({ id: six ? c.p.gid6 : c.p.gid, q: c.q, note: c.v === "o" ? "Ouvertes" : c.v === "c" ? "Fermées, en bourriche" : "" });
        var fee = six && SPEC.open6 ? SPEC.open6 : SPEC.open;
        if (c.v === "o" && fee) items.push({ id: fee.id, q: c.q });
      });
      trays().forEach(function (t) { var s = t.u === CONSIGNE.large && SPEC.large ? SPEC.large : SPEC.small; if (s) items.push({ id: s.id, q: t.q }); });
      var dt = tDays()[T.day];
      return GGSite.order(RID, { items: items, name: $("#tname").value, phone: tel(), email: ($("#temail") && $("#temail").value.trim()) || "", slot: T.slot, day: dt ? ymd(dt) : "" })
        .then(function (r) { var o = r.order || {}; return { no: o.n ? "N° " + o.n : "PAH", track: r.track, pending: o.status === "demande" || !!(D.take && D.take.confirm) }; });
    },
  };

  Promise.all(["fr", "es", "en"].map(function (g) { return GGSite.load(RID, { lang: g }).catch(function () { return null; }); })).then(function (r) {
    if (!r[0]) return; D = r[0];
    try { build({ fr: r[0], es: r[1], en: r[2] }); } catch (e) { console.warn("gg-parc carte", e); }
    try { hours(D); } catch (e) {}
    notice(D.notice); resa(D); try { soirees(D); } catch (e) { console.warn("gg-parc soirées", e); } contact(D); demoOff(); oneOrder();
    applyLang(LANG, AUTO);
  });
})();
