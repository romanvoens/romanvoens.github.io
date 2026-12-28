/* Poschtizettel: Texterkennung, Mengen, Rezeptlogik. Läuft in der App und in Node. */
(function (root) {
  'use strict';
  let K = [], R = [], map = {}, stems = {}, keys = [];
  const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/&/g, ' und ').replace(/[^a-z0-9%]+/g, ' ').trim();
  const stem = w => w.length > 4 ? w.replace(/(en|er|n|e|s)$/, '') : w;
  const st = s => s.split(' ').map(stem).join(' ');

  // Einheiten: Name → [Kürzel, Umrechnung, Familie]
  const U = {};
  const unit = (names, k, f, fam) => names.split(' ').forEach(n => { U[n] = [k, f, fam]; });
  unit('g gr gramm', 'g', 1, 'g'); unit('kg kilo kilogramm kilos', 'g', 1000, 'g'); unit('pfund', 'g', 500, 'g');
  unit('ml milliliter', 'ml', 1, 'ml'); unit('cl', 'ml', 10, 'ml'); unit('dl deziliter', 'ml', 100, 'ml'); unit('l liter lt', 'ml', 1000, 'ml'); unit('tasse tassen', 'ml', 250, 'ml');
  unit('el essloffel esslöffel', 'EL', 1, 'EL'); unit('tl teeloffel kaffeeloffel kl', 'TL', 1, 'TL'); unit('prise prisen messerspitze', 'Prise', 1, 'Prise');
  unit('stk stuck stucke st', '', 1, ''); unit('zehe zehen stange stangen', '', 1, ''); unit('knolle knollen', 'Knolle', 1, 'Knolle');
  unit('dose dosen buchse buchsen', 'Dose', 1, 'Dose'); unit('pack packung packungen packli packchen pkg pckg pck paket pakete', 'Pack', 1, 'Pack');
  unit('glas glaser', 'Glas', 1, 'Glas'); unit('bund bundel bd', 'Bund', 1, 'Bund'); unit('flasche flaschen fl', 'Flasche', 1, 'Flasche'); unit('kiste kisten harass harasse', 'Kiste', 1, 'Kiste');
  unit('scheibe scheiben tranche tranchen', 'Scheibe', 1, 'Scheibe'); unit('becher', 'Becher', 1, 'Becher'); unit('beutel sack sackli sacke', 'Beutel', 1, 'Beutel'); unit('tafel tafeln', 'Tafel', 1, 'Tafel');
  unit('tube tuben', 'Tube', 1, 'Tube'); unit('netz netze', 'Netz', 1, 'Netz'); unit('kopf kopfe', '', 1, ''); unit('handvoll', 'Handvoll', 1, 'Handvoll'); unit('rolle rollen', 'Rolle', 1, 'Rolle'); unit('zweig zweige zweiglein stangel', 'Zweig', 1, 'Zweig'); unit('sixpack sixpacks', 'Sixpack', 1, 'Sixpack'); unit('wurfel', 'Würfel', 1, 'Würfel');
  const PL = { Dose: 'Dosen', Glas: 'Gläser', Flasche: 'Flaschen', Kiste: 'Kisten', Scheibe: 'Scheiben', Tafel: 'Tafeln', Tube: 'Tuben', Netz: 'Netze', Rolle: 'Rollen', Zweig: 'Zweige', Sixpack: 'Sixpacks', Prise: 'Prisen', Knolle: 'Knollen' };
  const SMALL = { EL: 1, TL: 1, Prise: 1, Handvoll: 1, Zweig: 1 };
  const NUM = { ein: 1, eine: 1, einen: 1, einer: 1, eis: 1, zwei: 2, zwo: 2, zwoi: 2, drei: 3, dru: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, zwanzig: 20, hundert: 100, zweihundert: 200, dreihundert: 300, vierhundert: 400, funfhundert: 500, tausend: 1000, halb: .5, halbe: .5, halber: .5, halbes: .5, halben: .5, anderthalb: 1.5, eineinhalb: 1.5, zweieinhalb: 2.5, dutzend: 12 };
  const FRAC = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125 };
  // Beschreibende Wörter, die nichts am Artikel ändern
  const FILL = new Set('frisch frische frischer frisches gross grosse grosser grosses klein kleine kleiner kleines mittelgross mittelgrosse mittlere reif reife reifer bio fein feine gehackt gehackte gehackter gewurfelt gerieben geriebener geschalt geschalte getrocknet getrocknete getrockneter gemahlen gemahlener gemahlene mager magere mageres light gekocht gekochte gekochter roh rohe schwarz schwarzer schwarze rot rote roter grun grune gelb gelbe weiss weisse weisser tiefgekuhlt gefroren tk ungesalzen gesalzen neue neu der die das den dem ein eine zum zur fur mit vom von etwas wenig nach belieben bedarf evtl oder optional ca circa noch bitte hausgemacht ganze ganzer ganzes dunkle dunkler helle heller extra vergine nativ edelsuss suss scharf scharfer milde mild m-budget prix garantie naturaplan'.split(' '));

  function init(kat, rez) {
    K = kat; R = rez; map = {}; stems = {}; keys = [];
    K.forEach((a, i) => {
      a.i = i;
      [a.n].concat(a.s, a.x).forEach((n, j) => {
        const f = fold(n), e = { a, same: j <= a.s.length };
        if (!map[f] || (j === 0 && !(map[f].a.n === n))) map[f] = e;
        if (!stems[st(f)]) stems[st(f)] = e;
      });
    });
    keys = Object.keys(map).filter(k => k.length > 2 && !k.includes(' ')).sort((a, b) => b.length - a.length);
    R.forEach(prep);
    API.K = K; API.R = R;
  }
  const byName = n => map[fold(n)] && map[fold(n)].a;

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp = null;
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
      }
      pp = p; p = c;
    }
    return p[b.length];
  }

  /* Artikel zu einem Namen: same = gleicher Artikel (Karotten = Rüebli), sonst nur verwandt (Fanta → Süssgetränk) */
  const cache = {};
  function finde(name) {
    const f = fold(name);
    if (!f) return null;
    if (cache[f] !== undefined) return cache[f];
    return cache[f] = such(f);
  }
  function such(f) {
    let e = map[f] || stems[st(f)];
    if (e) return { a: e.a, same: e.same, exact: true };
    const all = f.split(' '), t = all.filter(w => !FILL.has(w) && !/^\d/.test(w));
    if (t.length && t.length < all.length) {
      e = map[t.join(' ')] || stems[st(t.join(' '))];
      if (e) return { a: e.a, same: e.same, exact: false, near: true };
    }
    const w = t.length ? t : all;
    for (let n = Math.min(3, w.length); n > 0; n--) for (let i = w.length - n; i >= 0; i--) {
      const k = w.slice(i, i + n).join(' ');
      e = map[k] || (k.length > 3 && stems[st(k)]);
      if (e) return { a: e.a, same: false, exact: false };
    }
    for (let i = w.length - 1; i >= 0; i--) if (w[i].length > 5) {
      const k = keys.find(k => k.length > 3 && k.length < w[i].length && (w[i].endsWith(k) || w[i].endsWith(stem(k)) && stem(k).length > 3)) || keys.find(k => k.length > 4 && w[i].startsWith(k));
      if (k) return { a: map[k].a, same: false, exact: false };
    }
    const j = w.join(' ');
    if (j.length > 3) {
      const max = j.length > 8 ? 2 : 1; let best = null, bd = max + 1;
      for (const k in map) if (k.length > 3 && k[0] === j[0]) { const d = lev(j, k, max); if (d < bd) { bd = d; best = map[k]; } }
      if (best) return { a: best.a, same: best.same, exact: false, typo: true };
    }
    return null;
  }

  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  function zahl(s) { // «1 1/2», «½», «2-3», «1,5», «zwei»
    s = s.trim();
    let m = s.match(/^(\d+)\s+(\d)\/(\d)$/); if (m) return +m[1] + m[2] / m[3];
    m = s.match(/^(\d)\/(\d)$/); if (m) return m[1] / m[2];
    m = s.match(/^(\d+)?\s*([½¼¾⅓⅔⅛])$/); if (m) return (+m[1] || 0) + FRAC[m[2]];
    m = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:-|–|bis)\s*(\d+(?:[.,]\d+)?)$/); if (m) return +m[2].replace(',', '.');
    m = s.match(/^\d{1,3}(?:['’]\d{3})+$/); if (m) return +s.replace(/['’]/g, '');
    m = s.match(/^\d+(?:[.,]\d+)?$/); if (m) return +s.replace(',', '.');
    const w = fold(s).split(' ');
    if (w.length === 2 && NUM[w[0]] === 1 && NUM[w[1]] < 1) return NUM[w[1]];
    return w.length === 1 && NUM[w[0]] !== undefined ? NUM[w[0]] : null;
  }
  const N = "(?:\\d+\\s+\\d/\\d|\\d/\\d|\\d*\\s*[½¼¾⅓⅔⅛]|\\d+(?:[.,]\\d+)?\\s*(?:-|–|bis)\\s*\\d+(?:[.,]\\d+)?|\\d{1,3}(?:['’]\\d{3})+|\\d+(?:[.,]\\d+)?)";
  const VORN = new RegExp('^(?:ca\\.?|circa|etwa|rund)?\\s*(' + N + ')\\s*(.*)$', 'i');
  const HINTEN = new RegExp('^(.*?\\S)\\s*(?:[-–:,]\\s*)?(?:\\b(x|×)\\s*)?(' + N + ')\\s*(x|×|er\\b|er-pack|[a-zA-ZäöüÄÖÜ]+\\.?)?$', 'i');

  /* Eine Zeile → {n, m, u, note}. m ist in Grundeinheit (g, ml, Stück …). */
  function zeile(txt) {
    let s = String(txt).replace(/^[\s\-–•*·▢☐✓✔□◦]+/, '').replace(/^\[.?\]\s*/, '').replace(/\s+/g, ' ').trim(), note = '', m = null, u = '';
    s = s.replace(/\(([^)]*)\)/g, (x, c) => { if (/^\s*\d+\s*$/.test(c)) return ' ' + c; note = (note ? note + ', ' : '') + c.trim(); return ' '; }).replace(/\s+/g, ' ').trim();
    const w1 = s.split(' ');
    let r = s.match(VORN), v = null, rest = s;
    if (r && !/^\s*%/.test(r[2])) { v = zahl(r[1]); rest = r[2]; }
    else {
      const two = zahl(w1.slice(0, 2).join(' '));
      if (w1.length > 2 && two !== null) { v = two; rest = w1.slice(2).join(' '); }
      else if (w1.length > 1 && zahl(w1[0]) !== null) { v = zahl(w1[0]); rest = w1.slice(1).join(' '); }
      else if (w1.length > 1 && /^paar$/i.test(w1[0])) rest = w1.slice(1).join(' ');
    }
    if (v !== null) {
      m = v;
      let x = rest.match(/^(?:x|×|mal|stk|stück)\.?\s+(.*)$/i);
      if (x) {
        rest = x[1];
        const y = rest.match(new RegExp('^(' + N + ')\\s*([a-zA-Zäöü]+)\\.?\\s+(.*)$'));
        if (y && U[fold(y[2])]) { m = v * zahl(y[1]) * U[fold(y[2])][1]; u = U[fold(y[2])][0]; rest = y[3]; }
      } else {
        x = rest.match(/^er[- ](?:pack\s+)?(.*)$/i);
        if (x) rest = x[1];
        else {
          x = rest.match(/^([a-zA-ZäöüÄÖÜ]+)\.?(?:\s+(.*))?$/);
          const f = x && U[fold(x[1])];
          if (f && x[2]) { m = v * f[1]; u = f[0]; rest = x[2]; }
          else if (f && !x[2] && w1.length > 1 && !finde(rest)) rest = x[1];
        }
      }
    } else {
      r = rest.match(HINTEN);
      if (r) {
        const f = r[4] && U[fold(r[4])], ok = !r[4] || f || /^(x|×|er)/i.test(r[4]);
        if (ok && !(/[a-z]$/i.test(r[1]) && !/\s$/.test(rest.slice(r[1].length, r[1].length + 1)) && !r[2] && !/\s/.test(rest.slice(r[1].length, r[1].length + 1)))) { m = zahl(r[3]) * (f ? f[1] : 1); u = f ? f[0] : ''; rest = r[1]; }
      } else {
        const x = rest.match(/^([a-zA-ZäöüÄÖÜ]+)\s+(.+)$/), f = x && U[fold(x[1])];
        if (f && f[0] && !finde(rest)?.exact) { m = f[1]; u = f[0]; rest = x[2]; }
      }
    }
    rest = rest.replace(/^(?:(?:von|vom|an|à|wenig|etwas|einige|einwenig|evtl\.?|ev\.?|ggf\.?)\s+)+(?=\S)/i, '').replace(/[.,;:!?]+$/, '').trim();
    if (!rest) { rest = s; m = null; u = ''; }
    return { n: cap(rest), m, u, note };
  }

  /* Freier Text (getippt, diktiert, eingefügt) → Einträge */
  function liste(text, gesprochen) {
    const out = [];
    String(text).split(/\n|;/).forEach(l => {
      if (/^(einkaufsliste|einkaufszettel|einkauf|poschtizettel)\b[^\d,]{0,32}$/i.test(l.trim())) return;
      l.replace(/\([^)]*\)/g, x => x.replace(/,/g, '\u0001')).replace(/(\d),(?=\d)/g, '$1\u0001').split(/,|\s\+\s/).forEach(p => {
        p = p.replace(/\u0001/g, ',').trim(); if (!p || /^(zutaten|einkaufsliste|einkaufszettel|einkaufen|poschtizettel)\s*:?$/i.test(p)) return;
        p = p.replace(/^(?:(?:ich brauche|wir brauchen|ich will|ich möchte|bitte|noch|kaufe|setz(?:e)?|auf den zettel)\s+)+/i, '');
        // «Petersilie, fein gehackt»: das ist kein eigener Artikel
        if (out.length && l.includes(',') && (/^(?:davon|nur|in feine|in dünne|zum|für|nach)\b/i.test(p) || fold(p).split(' ').every(w => FILL.has(w)))) { const o = out[out.length - 1]; o.note = (o.note ? o.note + ', ' : '') + p; return; }
        teile(p, gesprochen).forEach(q => { const z = zeile(q); if (fold(z.n)) out.push(z); });
      });
    });
    return out;
  }
  function teile(p, spr) {
    if (finde(zeile(p).n)?.exact) return [p];
    const u = p.split(/\s+(?:und|sowie|plus|dann|dazu|&)\s+/i);
    if (u.length > 1) return [].concat(...u.map(x => teile(x.replace(/^(?:noch|dann|auch)\s+/i, ''), spr)));
    // ohne Trennzeichen: «Milch Eier 500 g Hackfleisch zwei Zwiebeln»
    const w = p.split(' ');
    if (w.length < 2) return [w.join(' ')];
    const res = []; let i = 0, pre = [], lost = 0, last = null;
    while (i < w.length) {
      const two = i + 1 < w.length && zahl(w[i] + ' ' + w[i + 1]) !== null;
      if (zahl(w[i]) !== null || /^\d+[a-zäöü]+$/i.test(w[i]) && zeile(w[i] + ' x').m) { pre.push(...w.slice(i, i + (two ? 2 : 1))); i += two ? 2 : 1; continue; }
      if (U[fold(w[i])] && (pre.length || i + 1 < w.length && !map[fold(w[i])])) { pre.push(w[i++]); continue; }
      let n = Math.min(4, w.length - i), hit = 0;
      for (; n > 0; n--) { const f = fold(w.slice(i, i + n).join(' ')); if (map[f] || stems[st(f)]) { hit = n; break; } }
      if (!hit) { if (FILL.has(fold(w[i])) && i + 1 < w.length) { pre.push(w[i++]); continue; } lost++; hit = 1; }
      const art = (map[fold(w.slice(i, i + hit).join(' '))] || stems[st(fold(w.slice(i, i + hit).join(' ')))] || {}).a;
      if (art && art === last) return [p];
      last = art || last;
      res.push(pre.concat(w.slice(i, i + hit)).join(' ')); pre = []; i += hit;
    }
    if (pre.length && res.length) res[res.length - 1] += ' ' + pre.join(' ');
    return res.length > 1 && (!lost || spr && lost < res.length) ? res : [w.join(' ')];
  }

  /* ---- Mengen ---- */
  const zz = (x, d) => { const r = Math.round(x * 10 ** d) / 10 ** d; return String(r); };
  const bruch = x => { const g = Math.floor(x + .04), r = x - g, b = [[.5, '½'], [.25, '¼'], [.75, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔']].find(y => Math.abs(r - y[0]) < .05); return b ? (g || '') + b[1] : zz(x, x < 10 ? 1 : 0); };
  function menge(m, u, genau) {
    if (m === null || m === undefined) return '';
    if (u === 'g') { if (m >= 1000) return zz(m / 1000, 2) + ' kg'; return (genau || m < 20 ? zz(m, m < 10 ? 1 : 0) : m < 200 ? Math.round(m / 5) * 5 : Math.round(m / 10) * 10) + ' g'; }
    if (u === 'ml') { if (m >= 1000) return zz(m / 1000, 2) + ' l'; return m >= 50 ? zz(Math.round(m / 25) / 4, 2) + ' dl' : Math.round(m) + ' ml'; }
    const n = bruch(m); return u ? n + ' ' + (m > 1.04 && PL[u] || u) : n;
  }
  // Gewicht eines Esslöffels in Gramm
  const EL = { Rapsöl: 10, Olivenöl: 10, Sesamöl: 10, Butter: 12, Honig: 20, Mehl: 8, Maizena: 8, Zucker: 12, Paniermehl: 7, Sesam: 9, Bouillon: 12, Parmesan: 6, Haferflocken: 8, Oregano: 3, Kapern: 9, Backpulver: 12, Salz: 15, Erdnussbutter: 16 };
  function gramm(a, m, u) {
    if (m === null || m === undefined) return 0;
    if (u === 'g' || u === 'ml') return m;
    if (u === 'EL' || u === 'TL') return m * (EL[a.n] || (a.ab === 'wuerz' && /pulver|kümmel|kurkuma|masala|zimt|muskat|pfeffer/i.test(a.n) ? 6 : 15)) / (u === 'TL' ? 3 : 1);
    if (u === 'Prise') return m * .4;
    if (u === 'Dose' || u === 'Glas' || u === 'Pack' || u === 'Becher' || u === 'Beutel') return m * (a.pk || a.g || 300);
    if (u === 'Bund') return m * 30; if (u === 'Scheibe') return m * (a.g || 20); if (u === 'Zweig') return m * 2;
    return m * (a.g || a.pk || 100);
  }
  /* Mehrere Mengen eines Artikels zusammenzählen, so wie man es im Laden braucht */
  function summe(parts, a) {
    const g = {};
    parts.forEach(p => { if (p.m !== null && p.m !== undefined && !SMALL[p.u]) g[p.u] = (g[p.u] || 0) + p.m; });
    if (a && a.n === 'Knoblauch' && g[''] && parts.every(p => p.src)) delete g[''];
    const k = Object.keys(g);
    if (!k.length) return null;
    const rund = (m, u) => u === 'g' || u === 'ml' ? m : Math.ceil(m - .05);
    if (k.length === 1) return [{ m: rund(g[k[0]], k[0]), u: k[0] }];
    if (a && k.includes('Dose') && a.g && k.every(u => u === 'Dose' || u === 'g' || u === '')) return [{ m: Math.ceil((g.Dose * a.g + (g.g || 0) + (g[''] || 0) * a.g) / a.g - .15), u: 'Dose' }];
    if (a && a.g && k.length === 2 && k.includes('g') && k.includes('')) return [{ m: Math.ceil((g.g + g[''] * a.g) / 10) * 10, u: 'g' }];
    return k.map(u => ({ m: rund(g[u], u), u }));
  }
  const summeTxt = (parts, a) => { const s = summe(parts, a); return s ? s.map(x => menge(x.m, x.u)).join(' + ') : ''; };

  /* ---- Rezepte ---- */
  const EINZ = { Limetten: 'Limette', Zitronen: 'Zitrone', 'Rote Zwiebeln': 'Rote Zwiebel', Zwiebeln: 'Zwiebel', Eier: 'Ei', Tomaten: 'Tomate', Äpfel: 'Apfel', Bananen: 'Banane', Kartoffeln: 'Kartoffel', Tortillas: 'Tortilla', Frühlingszwiebeln: 'Frühlingszwiebel', Schalotten: 'Schalotte', Süsskartoffeln: 'Süsskartoffel', Käsescheiben: 'Käsescheibe', Lasagneblätter: 'Lasagneblatt', Birnen: 'Birne', Orangen: 'Orange', Radiesli: 'Radiesli' };
  const MEHR = { Avocado: 'Avocados', Mango: 'Mangos', Banane: 'Bananen', Zwiebel: 'Zwiebeln', 'Rote Zwiebel': 'Rote Zwiebeln', Gurke: 'Gurken', Aubergine: 'Auberginen', Bratwurst: 'Bratwürste', Cervelat: 'Cervelats', Chili: 'Chilischoten' };
  function zutatName(z) {
    if (z.u) return z.n;
    if (z.m === null) return z.n;
    return z.m > 1.04 ? MEHR[z.n] || z.n : EINZ[z.n] || (z.n === 'Chili' ? 'Chilischote' : z.n);
  }
  const ZW = { Knoblauch: ['Zehe', 'Zehen'], Lauch: ['Stange', 'Stangen'], Stangensellerie: ['Stange', 'Stangen'] };
  function zutatMenge(z) { const t = menge(z.m, z.u), w = !z.u && t && ZW[z.a || z.n]; return w && !/zehe|st.ngel/i.test(z.n) ? t + ' ' + w[z.m > 1.04 ? 1 : 0] : t; }
  const zutatText = z => { const m = zutatMenge(z), n = zutatName(z); return z.a === 'Stangensellerie' && / Stange/.test(m) ? m + ' Sellerie' : [m, n].filter(Boolean).join(' '); };
  function zutat(t) {
    let no = ''; const k = String(t).match(/^(.*?[^\d\s])\s*,\s+(\D.*)$/); if (k) { t = k[1]; no = k[2]; }
    const z = zeile(t), f = finde(z.n); if (no) z.note = z.note ? z.note + ', ' + no : no;
    if (/^wasser$/i.test(z.n)) return { n: 'Wasser', m: z.m, u: z.u, frei: 1 };
    return { n: z.n, m: z.m, u: z.u, note: z.note || undefined, a: f ? f.a.n : null, same: f ? f.same : false };
  }
  const HAUPT = /^(Poulet|Rind|Kalb|Schwein|Lachs|Fisch|Crevetten|Thunfisch|Truten|Tofu|Linsen|Kichererbsen|Eier|Speck|Schinken|Bratwurst|Cervelat)/;
  function prep(r) {
    r.zz = r.z.map(x => typeof x === 'string' ? zutat(x) : x);
    const s = [0, 0, 0, 0]; let known = 0, sum = 0, eiw = '';
    let best = 0;
    r.zz.forEach(z => {
      if (z.frei) return; sum++;
      const a = z.a && byName(z.a); if (!a) return;
      if (!a.w) { if (SMALL[z.u] || z.m === null || a.ab === 'wuerz') known++; return; }
      known++;
      const g = gramm(a, z.m, z.u); a.w.forEach((v, i) => { s[i] += v * g / 100; });
      if (HAUPT.test(a.n) && a.w[1] * g > best) { best = a.w[1] * g; eiw = /^Kalb/.test(a.n) ? 'Rind' : a.n.match(HAUPT)[1]; }
    });
    r.nw = s.map(v => Math.round(v / r.p)); r.nwOk = sum > 0 && known / sum >= .8; r.eiw = eiw;
    r.stil = /curry|tikka|butter chicken|dal$/i.test(r.n) ? 'Curry' : /suppe|minestrone/i.test(r.n) ? 'Suppe' : /asia|teriyaki|süss-sauer|gebraten|nudelpfanne|erdnuss/i.test(r.n) ? 'Asia' : /fajita|taco|wrap|burrito|chili con|nacho/i.test(r.n) ? 'Mex' : /wähe|pizza/i.test(r.n) ? 'Teig' : '';
    const kh = r.zz.find(z => /reis$|^Reis|^(Spaghetti|Penne|Hörnli|Asia-Nudeln|Lasagne|Gnocchi|Vollkornpasta|Kartoffeln|Rösti|Süsskartoffeln)/.test(z.a || ''));
    r.kh = !kh ? '' : /reis/i.test(kh.a) ? 'Reis' : /Kartoffeln|Rösti/.test(kh.a) ? 'Kartoffeln' : 'Teigwaren';
    return r;
  }
  /* Menge für eine andere Portionenzahl, auf kochbare Werte gerundet */
  function skal(z, f) {
    if (z.m === null || z.m === undefined) return null;
    const m = z.m * f; if (Math.abs(f - 1) < .001) return z.m;
    if (z.u === 'g' || z.u === 'ml') return m;
    if (z.u === 'EL' || z.u === 'TL') return Math.max(.5, Math.round(m * 2) / 2);
    if (z.u === 'Prise' || z.a === 'Eier' || z.a === 'Knoblauch') return Math.max(1, Math.round(m));
    if (z.u) return Math.max(.5, Math.ceil(m * 2 - .1) / 2);
    return Math.max(.5, Math.round(m * 2) / 2);
  }
  const NIX = new Set(['Salz', 'Pfeffer']);
  /* Zutaten für p Portionen mit Status: basis = steht meist im Schrank, da = im Vorrat, zettel = steht schon drauf */
  function bedarf(r, p, st) {
    return r.zz.filter(z => !z.frei).map(z => {
      const a = z.a && byName(z.a), f = p / r.p, key = a && z.same ? a.n : z.n;
      return { key, n: a && z.same ? a.n : z.n, a, m: skal(z, f), u: z.u, basis: !!(a && a.g0) || NIX.has(key), da: !!(st.vorrat || {})[key], zettel: (st.zettel || {})[key] };
    });
  }

  /* Übliche Packungen: was nach dem Kochen offen im Kühlschrank steht */
  function reste(list) { // list: [{r,p}]
    const g = {};
    list.forEach(x => x.r.zz.forEach(z => { const a = z.a && z.same && byName(z.a); if (a && a.pk && !a.v) g[a.n] = (g[a.n] || 0) + gramm(a, z.m, z.u) * x.p / x.r.p; }));
    const out = {};
    for (const n in g) { const pk = byName(n).pk, r = Math.ceil(g[n] / pk - .02) * pk - g[n]; if (r >= pk * .3) out[n] = Math.round(r); }
    return out;
  }
  const SAISON = { Kürbis: [9, 10, 11, 12], Lauch: [9, 10, 11, 12, 1, 2, 3], Kabis: [9, 10, 11, 12, 1, 2, 3], Wirz: [9, 10, 11, 12, 1, 2, 3], Rosenkohl: [10, 11, 12, 1, 2], Nüsslisalat: [10, 11, 12, 1, 2, 3], Randen: [8, 9, 10, 11, 12, 1, 2, 3], Rüebli: [6, 7, 8, 9, 10, 11, 12, 1, 2, 3], Pastinaken: [10, 11, 12, 1, 2, 3], Spargel: [4, 5, 6], Radiesli: [4, 5, 6, 7, 8, 9], Zucchetti: [6, 7, 8, 9, 10], Aubergine: [7, 8, 9], Tomaten: [7, 8, 9], Cherrytomaten: [7, 8, 9], Gurke: [6, 7, 8, 9], Peperoni: [7, 8, 9, 10], Broccoli: [6, 7, 8, 9, 10, 11], Spinat: [4, 5, 6, 9, 10, 11], Erdbeeren: [5, 6, 7], Zwetschgen: [8, 9, 10], Äpfel: [8, 9, 10, 11, 12, 1, 2, 3], Champignons: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
  const saison = (n, mon) => !!(SAISON[n] && n !== 'Champignons' && SAISON[n].includes(mon));

  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const haupt = r => !/zmorge|dessert|backen|apero/.test(r.tags.join());
  /* ctx: {tag:'2026-12-23', monat, vorrat:{}, zettel:{}, resten:{}, gekocht:{id:[ts]}, fav:{}, neben:[eiw…], geplant:{id:1}, max:Minuten, protein, vegi, nur:[tags]} */
  function wert(r, c) {
    const w = [], z = r.zz.filter(x => !x.frei && x.a && !(byName(x.a) || {}).g0 && !NIX.has(x.a));
    let s = 10 + hash(r.id + c.tag) * 7;
    const da = z.filter(x => c.vorrat[x.a]), rest = z.filter(x => c.resten && c.resten[x.a]), fehlt = z.filter(x => !c.vorrat[x.a]);
    const frisch = da.filter(x => !(byName(x.a) || {}).v);
    if (rest.length) { s += 9 * Math.min(2, rest.length); w.push(['rest', 'braucht den Rest ' + rest[0].a + ' auf']); }
    if (frisch.length) { s += 7 * Math.min(3, frisch.length); w.push(['da', 'nutzt ' + frisch.slice(0, 2).map(x => x.a).join(' und ') + ' vom Vorrat']); }
    s += 6 * da.length / Math.max(1, z.length);
    if (fehlt.length <= 3) { s += 4; w.push(['da', fehlt.length ? 'nur ' + fehlt.length + ' Sachen einkaufen' : 'alles schon da']); }
    if (c.fav[r.id]) { s += 5; w.push(['fav', 'dein Favorit']); }
    const alt = (c.gekocht[r.id] || []).slice(-1)[0];
    if (alt) { const d = (new Date(c.tag) - alt) / 864e5; if (d < 6) s -= 22; else if (d < 14) s -= 11; else if (d < 24) s -= 4; else if (d > 45) { s += 2; w.push(['alt', 'lange nicht gekocht']); } }
    if (c.geplant && c.geplant[r.id]) s -= 40;
    (c.neben || []).forEach(e => { if (e.eiw && e.eiw === r.eiw) s -= 6; if (e.kh && e.kh === r.kh) s -= 4; });
    (c.woche || []).forEach(e => { if (e.stil && e.stil === r.stil) s -= 9; if (e.eiw && e.eiw === r.eiw) s -= 2; });
    if (r.nwOk && r.nw[1] >= 32) { s += c.protein ? 5 : 1.5; w.push(['prot', r.nw[1] + ' g Eiweiss']); }
    const sais = z.find(x => saison(x.a, c.monat) && !['Rüebli', 'Äpfel'].includes(x.a)) || (r.mon && r.mon.includes(c.monat) ? { a: 'jetzt' } : null);
    if (sais) { s += 3.5; w.push(['sais', sais.a === 'jetzt' ? 'passt zur Jahreszeit' : sais.a + ' hat Saison']); }
    if (r.mon && !r.mon.includes(c.monat)) s -= 9;
    const sommer = [5, 6, 7, 8].includes(c.monat);
    if (r.tags.includes('kalt')) s += sommer ? 4 : -4;
    if (r.tags.includes('suppe')) s += sommer ? -5 : 2;
    if (r.zeit <= 25) { s += c.max ? 3 : 1.5; w.push(['zeit', 'in ' + r.zeit + ' Minuten fertig']); }
    if (c.zweimal) { if (r.tags.includes('aufwaermen')) { s += 4; w.push(['warm', 'am zweiten Abend fast noch besser']); } else if (/carbonara|crevetten|omelette|burger/i.test(r.n)) s -= 5; }
    if (r.tags.includes('gaeste') && r.zeit > 60 && !c.gaeste) s -= 4;
    if (/^(Fondue|Raclette)$/.test(r.n)) s -= sommer ? 14 : 4;
    return { r, s, w: w.slice(0, 3) };
  }
  function passt(r, c) {
    if (c.vegi && !r.tags.includes('vegi')) return false;
    if (c.max && r.zeit > c.max) return false;
    return !(c.nie || []).some(n => r.zz.some(z => z.a === n));
  }
  function vorschlag(c, n) {
    const l = R.concat(c.eigene || []).filter(r => haupt(r) && passt(r, c)).map(r => wert(r, c)).sort((a, b) => b.s - a.s), out = [];
    // Abwechslung: nicht dreimal dasselbe Hauptprodukt hintereinander
    while (l.length && out.length < n) { let i = l.findIndex(x => !out.slice(-2).some(y => y.r.eiw && y.r.eiw === x.r.eiw || y.r.stil && y.r.stil === x.r.stil)); out.push(l.splice(i < 0 ? 0 : i, 1)[0]); }
    return out;
  }
  /* Rezepte aus dem, was da ist */
  function ausVorrat(vor, eigene) {
    return R.concat(eigene || []).map(r => {
      const z = r.zz.filter(x => !x.frei && !(x.a && (byName(x.a) || {}).g0) && !NIX.has(x.a)), k = {};
      z.forEach(x => { const n = x.a && x.same ? x.a : x.n; k[n] = vor[n] ? 1 : 0; });
      const all = Object.keys(k), da = all.filter(n => k[n]);
      return { r, da, fehlt: all.filter(n => !k[n]), q: all.length ? da.length / all.length : 0 };
    }).filter(x => x.da.length).sort((a, b) => a.fehlt.length - b.fehlt.length || b.q - a.q);
  }

  /* ---- Fremde Rezepte lesen ---- */
  const dauer = s => { const m = String(s || '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i); return m ? (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
  const rein = s => String(s == null ? '' : s).replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&auml;/g, 'ä').replace(/&ouml;/g, 'ö').replace(/&uuml;/g, 'ü').replace(/&quot;|&#34;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&frac12;/g, '½').replace(/&frac14;/g, '¼').replace(/&deg;/g, '°').replace(/&#(\d+);/g, (x, c) => String.fromCharCode(+c)).replace(/&[a-z]+;/gi, ' ').replace(/[ \t]+/g, ' ').trim();
  function ausWeb(o, url) { // schema.org/Recipe
    const st = [], walk = x => { if (!x) return; if (Array.isArray(x)) x.forEach(walk); else if (typeof x === 'string') rein(x).split(/\n+/).forEach(l => { if (l.trim().length > 2) st.push(l.trim()); }); else if (x.itemListElement) walk(x.itemListElement); else walk(x.text || x.name); };
    walk(o.recipeInstructions);
    const y = String([].concat(o.recipeYield || [])[0] || '').match(/\d+/), z = [].concat(o.recipeIngredient || o.ingredients || []).map(rein).join('\n').split(/\n+/).map(x => x.trim()).filter(Boolean);
    let zeit = dauer(o.totalTime) || dauer(o.prepTime) + dauer(o.cookTime);
    return { n: rein(o.name).slice(0, 90), p: y ? Math.max(1, Math.min(40, +y[0])) : 4, zeit: Math.min(600, zeit) || 30, z: z.slice(0, 60).map(x => x.slice(0, 140)), s: st.slice(0, 40).map(x => x.slice(0, 1200)), url: url || '' };
  }
  function ausText(t) {
    const l = String(t).replace(/\r/g, '').split('\n').map(x => x.trim()), o = { n: '', p: 0, zeit: 0, z: [], s: [], url: '' };
    let mode = 0; const u = String(t).match(/https:\/\/\S+/); if (u) o.url = u[0];
    l.forEach(x => {
      if (!x || /^https?:\/\//.test(x)) return;
      let m;
      if (/^(zutaten|du brauchst|ingredients)/i.test(x)) { mode = 1; m = x.match(/(\d+)\s*(?:port|pers)/i); if (m) o.p = +m[1]; const r = x.replace(/^[^:]*:?\s*/, ''); if (/:\s*\S/.test(x) && r) r.split(/,(?!\d)/).forEach(q => o.z.push(q.trim())); return; }
      if (/^(zubereitung|anleitung|so geht|schritte|vorgehen)/i.test(x)) { mode = 2; const r = x.replace(/^[^:]*:?\s*/, ''); if (/:\s*\S/.test(x) && r) o.s.push(r); return; }
      if ((m = x.match(/^(?:für\s+)?(\d+)\s*(?:portionen|personen|pers\.?|port\.?)\b/i)) && x.length < 40) { o.p = +m[1]; return; }
      if ((m = x.match(/(\d+)\s*(?:min|minuten)\b/i)) && x.length < 32 && mode < 2) { o.zeit = +m[1]; return; }
      const clean = x.replace(/^(?:\d+[.)]|[-•*·]|schritt \d+:?)\s*/i, '');
      if (!o.n && mode === 0 && !zeile(x).m) { o.n = x.replace(/[*_#]/g, '').trim(); return; }
      const ing = x.length < 60 && !/[.!]$/.test(x) && (zeile(clean).m !== null || mode === 1);
      if (mode === 2) o.s.push(clean); else if (mode === 1 ? x.length < 90 : ing) o.z.push(clean); else { mode = 2; o.s.push(clean); }
    });
    o.p = o.p || 2; o.zeit = o.zeit || 30; if (!o.n) o.n = 'Mein Rezept';
    return o;
  }
  /* Bild für eigene Rezepte aus dem Namen und den Zutaten */
  function bildFuer(r) {
    const t = fold(r.n), z = r.zz.map(x => x.a).filter(Boolean), h = n => z.some(x => n.test(x)), b = [];
    b.push(/suppe|bowl|curry|muesli|porridge/.test(t) ? 'schuessel' : /eintopf|chili|gulasch/.test(t) ? 'topf' : /pfanne|shakshuka|omelette/.test(t) ? 'pfanne' : /gratin|lasagne|auflauf|ofen|wahe|brot|cake/.test(t) ? 'form' : 'teller');
    if (/kuchen|torte|brownie/.test(t)) return b[0] + ' kuchen beeren'; if (/cake|brot$/.test(t)) return 'form laib nuesse'; if (/braten|terrine/.test(t)) return 'form laib kraut'; if (/burger/.test(t)) return 'teller burger'; if (/pizza/.test(t)) return 'teller fladen:e6bd78 sauce:c8402a kleckse:fbf6e8 scheiben:c8372b kraut'; if (/pancake|pfannkuchen|crepe/.test(t)) return 'teller pancakes beeren';
    if (h(/reis$/i)) b.push('reis'); if (h(/^(Spaghetti|Asia-Nudeln)/)) b.push('spaghetti'); if (h(/^(Penne|Vollkornpasta|Protein-Pasta)/)) b.push('penne'); if (h(/^Hörnli/)) b.push('hoernli'); if (h(/^Kartoffeln/)) b.push('wuerfel:e9c65a'); if (h(/^Gnocchi/)) b.push('gnocchi'); if (h(/^(Tortillas|Fladenbrot|Naan)/)) b.push('fladen:efd7a4'); if (h(/^(Couscous|Quinoa|Linsen|Haferflocken)/)) b.push('korn:e2c890');
    if (h(/^(Pelati|Passata|Tomatensauce)/)) b.push('sauce:c8452a'); else if (h(/^(Kokosmilch|Currypulver|Currypaste)/)) b.push('sauce:e2a83c'); else if (h(/rahm$|^Rahm/)) b.push('sauce:ecdcb0'); else if (h(/quark|joghurt|skyr/i)) b.push('sauce:fbfaf4');
    if (h(/^Lachs/)) b.push('filet:f08c5c'); if (h(/^Fisch/)) b.push('filet:fbf3e2'); if (h(/^Poulet/)) b.push('brocken:e3b27a'); if (h(/^Rind|Vegi-Hack/)) b.push('brocken:6b3d2a'); if (h(/^(Schwein|Speck|Schinken)/)) b.push('brocken:c9785a'); if (h(/^Crevetten/)) b.push('crevetten'); if (/(^| )(ei|eier|spiegelei\w*|ruhrei\w*|shakshuka)( |$)|omelett/.test(t)) b.push('ei'); if (h(/^Tofu|^Feta/)) b.push('wuerfel:fbf4e2');
    if (h(/^Broccoli/)) b.push('roeschen'); if (h(/^(Peperoni|Tomaten|Cherry)/)) b.push('wuerfel:c8372b'); if (h(/^(Rüebli|Kürbis|Süss)/)) b.push('wuerfel:e8822a'); if (h(/^(Zucchetti|Gurke|Lauch)/)) b.push('scheiben:8fc46a'); if (h(/^(Spinat|Kopfsalat|Rucola|Nüssli|Eisberg)/)) b.push('blaetter'); if (h(/beeren$/)) b.push('beeren'); if (h(/käse$|Parmesan|Gruyère/i)) b.push('faeden:f3cf5a'); if (h(/bohnen|Kichererbsen/i)) b.push('bohnen:8c4a3a');
    if (b.length < 3) b.push('kraut'); return b.slice(0, 7).join(' ');
  }

  const API = { K, R, init, fold, lev, finde, byName, zeile, liste, zutat, zutatName, zutatMenge, zutatText, skal, prep, menge, gramm, summe, summeTxt, bedarf, reste, saison, vorschlag, wert, haupt, ausVorrat, ausWeb, ausText, bildFuer, SMALL, U, hash };
  root.L = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
