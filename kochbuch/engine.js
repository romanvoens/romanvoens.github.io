/* Nährwaage: Texterkennung, Suche und Bewertung. Läuft im Browser und in Node. */
(function (root) {
  'use strict';
  // Aufbau eines Lebensmittels: [Code, Name, kcal, Fett, ges. Fett, KH, Zucker, Ballaststoffe, Protein, Salz, Alkohol] pro 100 g
  const K = ['kcal', 'fat', 'sat', 'carb', 'sug', 'fib', 'prot', 'salt', 'alc'];
  let foods = [], byCode = {}, alias = [], custom = [], vocab = [];

  function fold(s) {
    return String(s).toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
      .replace(/ph/g, 'f').replace(/gh/g, 'g').replace(/ck/g, 'k').replace(/c/g, 'k').replace(/ie/g, 'i').replace(/y/g, 'i')
      .replace(/([a-z])\1+/g, '$1');
  }
  const toks = s => (fold(s).match(/[a-z]+|\d+(?:[.,]\d+)?/g) || []);
  const STOP = new Set(['mit', 'und', 'von', 'vom', 'der', 'die', 'das', 'in', 'im', 'an', 'am', 'zu', 'mind', 'max', 'tr', 'i', 'g', 'ohne', 'a', 'dem', 'den', 'etwas', 'ka', 'zirka', 'ungefahr', 'gramm', 'x', 'noch', 'habe', 'ich', 'hatte', 'gegesen', 'gab', 'es', 'zb', 'b', 'z', 'beispiel', 'zum', 'zur', 'heute', 'gestern', 'zmorge', 'zmittag', 'znacht', 'znuni', 'zvieri', 'getrunken', 'gehabt', 'nur', 'frisch', 'frische', 'frischer', 'gross', 'grosse', 'grosser', 'klein', 'kleine', 'kleiner', 'ein', 'eine', 'einen', 'einem', 'einer', 'bitte', 'trag', 'eintragen'].map(fold));

  // Schweizer Wörter und Umgangssprache -> Wörter der Datenbank
  const SYN = {};
  Object.entries({
    poulet: 'hähnchen', chicken: 'hähnchen', huhn: 'hähnchen', güggeli: 'hähnchen', trute: 'pute', truten: 'pute', truthahn: 'pute',
    rüebli: 'karotte', möhre: 'karotte', nüsslisalat: 'feldsalat', peperoni: 'gemüsepaprika', rahm: 'sahne', zucchetti: 'zucchini',
    crevetten: 'garnele', shrimps: 'garnele', gehacktes: 'hackfleisch', ghackets: 'hackfleisch', faschiertes: 'hackfleisch', stock: 'püree',
    glace: 'speiseeis', guetzli: 'plätzchen', cookies: 'kekse', konfi: 'konfitüre', marmelade: 'konfitüre', nudeln: 'teigwaren', pasta: 'teigwaren', spaghetti: 'teigwaren',
    penne: 'teigwaren', hörnli: 'teigwaren', makkaroni: 'teigwaren', fusilli: 'teigwaren', randen: 'rote bete', kabis: 'weißkohl', rotkabis: 'rotkohl',
    federkohl: 'grünkohl', baumnuss: 'walnuss', baumnüsse: 'walnuss', lauch: 'porree', marroni: 'edelkastanie', kefen: 'zuckererbse', wienerli: 'wiener',
    gipfeli: 'croissant', bürli: 'brötchen', brötli: 'brötchen', weggli: 'milchbrötchen', cola: 'colagetränk', zero: 'süßungsmitteln', thon: 'thunfisch',
    schoggi: 'schokolade', kebab: 'döner', plätzli: 'schnitzel', steak: 'steak', rind: 'rinder', rinds: 'rind', schweins: 'schwein', kalbs: 'kalb',
    eiweiss: 'eiklar', eigelb: 'eigelb', pommes: 'pommes frites', trockenfleisch: 'rauchfleisch', nüsse: 'nuss', drink: 'getränk', quark: 'speisequark',
    omelette: 'pfannkuchen', wähe: 'kuchen', sauce: 'sauce', soße: 'sauce', eis: 'speiseeis', hafermilch: 'haferdrink', sojamilch: 'sojadrink', mandelmilch: 'mandeldrink'
  }).forEach(([k, v]) => { SYN[fold(k)] = toks(v); });

  const RAREFORM = ['tiefgefroren', 'konserve', 'pulver', 'instantpulver', 'getrocknet', 'gesalzen', 'mehl', 'glutenfrei', 'angereichert', 'vegan', 'süßstoff', 'gesäuert', 'präserve', 'innereien', 'fettreduziert', 'laktosefrei', 'beikost'].map(fold);

  function prep(code, name, v) {
    const t = toks(name).filter(x => !STOP.has(x));
    return { code, name, v, t, rare: t.filter(x => RAREFORM.some(r => x.startsWith(r))).length };
  }
  function init(db, al) {
    foods = db.map(r => prep(r[0], r[1], r.slice(2)));
    byCode = {}; foods.forEach(f => { byCode[f.code] = f; });
    alias = al.map(a => {
      const base = a.c ? byCode[a.c] : null;
      return { label: a.n[0], names: a.n.map(n => ({ s: toks(n).join(' '), t: toks(n).filter(x => !STOP.has(x)), n })), v: a.v || base.v, code: a.c || a.id, p: a.p, u: a.u || {}, src: a.s, base: base ? base.name : '' };
    });
    const set = new Set(); foods.forEach(f => f.t.forEach(x => { if (x.length > 3) set.add(x); })); alias.forEach(a => a.names.forEach(n => n.t.forEach(x => { if (x.length > 2) set.add(x); })));
    Object.keys(SYN).forEach(x => set.add(x)); vocab = [...set];
  }
  function setCustom(list) {
    custom = list.map(c => ({ label: c.name, names: [{ s: toks(c.name).join(' '), t: toks(c.name).filter(x => !STOP.has(x)), n: c.name }], v: c.v, code: 'own:' + c.id, p: c.p || 100, u: { st: c.p || 100 }, src: c.src || 'eigen', base: '' }));
  }

  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const q = [i]; let m = i;
      for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < m) m = q[j]; }
      if (m > max) return 9; p = q;
    }
    return p[b.length];
  }
  function one(q, t) { // wie gut passt ein Suchwort zu den Wörtern eines Namens
    let best = 0;
    for (let i = 0; i < t.length; i++) {
      const w = t[i]; let s = 0;
      if (w === q) s = 10;
      else if (q.length > 1 && w.startsWith(q)) s = 8 - Math.min(q.length < 4 ? 5 : 3, (w.length - q.length) * (q.length < 4 ? 1.6 : .35));
      else if (q.length > 3 && q.startsWith(w) && w.length > 3 && q.length - w.length < 3) s = 7;
      else if (q.length > 1 && w.endsWith(q)) s = q.length > 3 ? 5.5 : 7.5;
      else if (q.length > 3 && w.includes(q)) s = 3.5;
      if (s) { if (i === 0) s += 1.5; if (s > best) best = s; }
    }
    return best;
  }
  function scoreTokens(q, t, syn) {
    let sum = 0;
    for (const x of q) {
      let s = one(x, t);
      if (syn && SYN[x]) { let m = 99; for (const y of SYN[x]) m = Math.min(m, one(y, t)); if (m > s) s = m - .2; }
      if (!s) return 0; sum += s;
    }
    return sum / q.length;
  }
  function search(text, limit) {
    let q = toks(text).filter(x => !STOP.has(x) && !/^\d/.test(x)); const nums = toks(text).filter(x => /^\d/.test(x));
    if (!q.length) return [];
    let res = run(q, nums);
    if (!res.length || res[0].s < 4) {
      const comp = []; let hit = false;
      q.forEach(x => { let ok = false; if (x.length >= 8) for (let i = x.length - 4; i >= 4 && !ok; i--) { const a = x.slice(0, i), b = x.slice(i); if (vocab.some(w => w === a || (a.length > 4 && w.startsWith(a) && w.length - a.length < 3)) && vocab.includes(b)) { comp.push(a, b); ok = hit = true; } } if (!ok) comp.push(x); });
      if (hit) { const r3 = run(comp, nums); if (r3.length && (!res.length || r3[0].s > res[0].s)) res = r3; }
      if (res.length && res[0].s >= 4) return uniq(res, limit);
      const fixed = q.map(x => { if (x.length < 4 || foods.some(f => f.t.includes(x))) return x; let b = x, d = x.length > 7 ? 3 : 2; for (const w of vocab) { const l = lev(x, w, d - 1); if (l < d) { d = l; b = w; } } return b; });
      if (fixed.join() !== q.join()) { const r2 = run(fixed, nums); if (r2.length && (!res.length || r2[0].s > res[0].s)) res = r2; }
    }
    return uniq(res, limit);
  }
  function uniq(res, limit) {
    const seen = new Set(), out = [];
    for (const r of res) { const k = r.key || r.label; if (seen.has(k) || r.src === 'bls' && !r.base && seen.has(r.code)) continue; seen.add(k); seen.add(r.code); out.push(r); if (out.length >= (limit || 12)) break; }
    return out;
  }
  function run(q, nums) {
    const str = q.join(' '), res = [];
    const pushA = (a, bonus) => {
      let s = 0, lab = a.label;
      for (const n of a.names) {
        let x = n.s === str ? 40 : 0; if (x) lab = n.n;
        if (!x) { const c = scoreTokens(q, n.t, false); if (c) x = c + 6 - Math.max(0, n.t.length - q.length) * 1.5; }
        if (x && nums.length && nums.some(k => n.n.replace(',', '.').includes(k.replace(',', '.')))) x += 30;
        if (x > s) s = x;
      }
      if (s) res.push({ s: s + bonus, label: lab, key: a.label, v: a.v, code: a.code, p: a.p, u: a.u, src: a.src, base: a.base });
    };
    custom.forEach(a => pushA(a, 3)); alias.forEach(a => pushA(a, 0));
    for (const f of foods) {
      const c = scoreTokens(q, f.t, true); if (!c) continue;
      let s = c - Math.max(0, f.t.length - q.length) * .45 - (f.rare && !q.some(x => RAREFORM.some(r => r.startsWith(x))) ? 2 * f.rare : 0);
      if (nums.length) s += nums.some(n => f.t.includes(n) || f.t.includes(n.replace('.', ','))) ? 2 : 0;
      res.push({ s, label: f.name, v: f.v, code: f.code, p: defPortion(f), u: {}, src: 'bls', base: '' });
    }
    return res.sort((a, b) => b.s - a.s);
  }

  function isDrink(code, name) {
    const g = code[0]; if (/^own:|^x:/.test(code)) return /drink|shake|saft|\bcola|\btee|eistee|kaffee|bier|(?<!sch)wein\b|weisswein|rotwein|spritz|rivella|red bull|\bmilch|limonade|süssgetränk|macchiato|cappuccino|prosecco|panaché|schoggi oder ovo/i.test(name) && !/pulver|menü|milchreis|wurst|mit kaffee|gipfeli/i.test(name);
    if (g === 'N') return !/pulver/i.test(name); if (g === 'P') return true; if (g === 'F' || g === 'G') return /saft|nektar|smoothie/i.test(name);
    if (g === 'M') return /^M1[1-6]/.test(code) && !/joghurt|sahne|rahm/i.test(name); return /drink\b/i.test(name) && /^[CH]/.test(code);
  }
  function defPortion(f) {
    const c = f.code, g = c[0], n = f.name.toLowerCase();
    if (isDrink(c, f.name)) return g === 'P' ? (c[1] === '1' ? 330 : c[1] === '2' ? 100 : 40) : 250;
    if (/sauce|dressing|dip|pesto/.test(n) && f.t.length < 5) return 50;
    return ({ B: 50, C: /gekocht|gedämpft/.test(n) ? 180 : 60, D: 80, E: /roh|getrocknet$/.test(n) ? 100 : 230, F: 130, G: 150, H: /tofu|gekocht|konserve/.test(n) ? 120 : 30, K: /chips/.test(n) ? 50 : 200, M: /^M[0-6]/.test(c) && !/^M1/.test(c) ? 40 : 150, Q: 10, R: 10, S: 30, T: 150, U: 150, V: 150, W: 50, X: 300, Y: 200 })[g] || 100;
  }

  const NUMW = { ein: 1, eine: 1, einen: 1, einer: 1, eines: 1, eins: 1, es: 1, zwei: 2, zwoi: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwolf: 12, zwanzig: 20, dreissig: 30, vierzig: 40, funfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90, halbe: .5, halber: .5, halbes: .5, halben: .5, anderthalb: 1.5, eineinhalb: 1.5 };
  const raw = s => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
  function wordNum(w) {
    w = raw(w); if (w in NUMW) return NUMW[w];
    const m = w.match(/^(ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)?hundert(?:und)?(.*)$/);
    if (m) { const r = m[2] ? wordNum(m[2]) : 0; if (r == null) return null; return (m[1] ? NUMW[m[1]] : 1) * 100 + r; }
    const z = w.match(/^(ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)und(.+)$/); if (z && NUMW[z[2]] >= 20) return NUMW[z[1]] + NUMW[z[2]];
    return null;
  }
  const G = { mg: .001, g: 1, gr: 1, gramm: 1, gram: 1, kg: 1000, kilo: 1000, pfund: 500, ml: 1, milliliter: 1, cl: 10, dl: 100, deziliter: 100, l: 1000, liter: 1000 };
  const H = { el: 'el', essloffel: 'el', tl: 'tl', kl: 'tl', teeloffel: 'tl', kaffeeloffel: 'tl', scheibe: 'sch', scheiben: 'sch', scheibli: 'sch', tranche: 'sch', tranchen: 'sch', stuck: 'st', stucke: 'st', stk: 'st', st: 'st', portion: 'po', portionen: 'po', teller: 'po', schale: 'po', schussel: 'po', glas: 'gl', glaser: 'gl', becher: 'be', dose: 'do', dosen: 'do', buchse: 'do', flasche: 'fl', flaschen: 'fl', tasse: 'ta', tassen: 'ta', riegel: 'ri', kugel: 'ku', kugeln: 'ku', handvoll: 'hv', hand: 'hv', stange: 'st300', schuss: 'ss', prise: 'pr' };
  const HG = { el: 12, tl: 4, sch: 30, gl: 200, be: 180, do: 330, fl: 500, ta: 200, ri: 40, ku: 50, hv: 30, ss: 20, pr: .5, st300: 300 };
  const HN = { el: 'EL', tl: 'TL', sch: 'Scheibe', st: 'Stück', po: 'Portion', gl: 'Glas', be: 'Becher', do: 'Dose', fl: 'Flasche', ta: 'Tasse', ri: 'Riegel', ku: 'Kugel', hv: 'Handvoll', ss: 'Schuss', pr: 'Prise', st300: 'Stange' };

  const HP = { sch: 'Scheiben', gl: 'Gläser', do: 'Dosen', fl: 'Flaschen', ta: 'Tassen', ku: 'Kugeln' };

  function amount(seg) { // -> {g?, n?, unit?, rest}
    let s = ' ' + seg.replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ').replace(/(\d+)\s+(\d)\/(\d)/g, (_, a, b, c) => ' ' + (+a + b / c)).replace(/(\d)\/(\d)/g, (_, a, b) => ' ' + (a / b)).replace(/(\d),(\d)/g, '$1.$2') + ' ';
    let mult = 1; s = s.replace(/^\s*(\d+)\s*(?:x|mal|×)\s+/i, (_, a) => { mult = +a; return ' '; });
    s = s.replace(/(^|\s)([a-zäöüß]+)(?=\s)/gi, (m, a, w) => { const v = wordNum(w); return v == null || raw(w) === 'es' ? m : a + v; });
    s = s.replace(/^\s*1\s+(0\.5|1\.5)\s/, ' $1 ');
    let m = s.match(/(\d+(?:\.\d+)?)\s*(milliliter|deziliter|liter|gramm|gram|kilo|pfund|mg|kg|gr|ml|cl|dl|g|l)(?=[\s.,;)]|$)/i);
    if (m) return { g: m[1] * G[m[2].toLowerCase()] * mult, rest: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).trim() };
    m = s.match(/(?:^|\s)(\d+(?:\.\d+)?)(?![\d.]*\s*%)\s*([a-zäöüß]+)?\.?/i);
    if (m) {
      const u = m[2] && H[raw(m[2])], end = m.index + m[0].length;
      const rest = u ? s.slice(0, m.index) + ' ' + s.slice(end) : s.slice(0, m.index) + ' ' + (m[2] || '') + s.slice(end);
      if (rest.trim()) return { n: m[1] * mult, unit: u || null, rest: rest.trim() };
    }
    const first = s.trim().split(/\s+/), fu = first.length > 1 && H[raw(first[0])];
    if (fu) return { n: mult, unit: fu, rest: first.slice(1).join(' ') };
    return { n: mult > 1 ? mult : null, rest: s.trim() };
  }
  function grams(a, f) {
    if (a.g != null) return { g: a.g, note: '' };
    if (a.n == null) return { g: f.p, note: 'übliche Portion', est: true };
    const n = a.n, u = a.unit;
    if (u === 'po') return { g: n * f.p, note: fmtN(n) + ' ' + (n === 1 ? 'Portion' : 'Portionen'), est: true };
    if (u) { const w = u === 'st' ? (f.u.st || f.u.ku || f.p) : (f.u[u] || HG[u]); return { g: n * w, note: fmtN(n) + ' ' + (n > 1 && HP[u] || HN[u]) + ' à ' + fmtN(w) + ' g', est: true }; }
    if (n >= 20 && !(f.u.st && f.u.st < 5 && n < 60)) return { g: n, note: '' };
    const w = f.u.st || f.u.sch || f.u.gl || f.p;
    return { g: n * w, note: fmtN(n) + ' × ' + fmtN(w) + ' g', est: true };
  }
  const fmtN = n => String(Math.round(n * 100) / 100).replace('.', ',');

  function split(text) {
    const parts = [];
    text.replace(/(\d),(\d)/g, '$1.$2').split(/[\n;+&,]/).forEach(p => {
      // «und» trennt nur, wenn danach eine Menge kommt oder der ganze Text nichts trifft
      p.split(/\s+(?:und|plus|dazu|sowie)\s+(?=[\d½¼¾]|(?:ein|eine|einen|einem|einer|zwei|drei|vier|fünf|sechs|halbe|halber|halbes|(?:ein|zwei|drei|vier|fünf)?hundert\S*)\s)|\s+mit\s+(?=[\d½¼¾]|(?:zwei|drei|vier|fünf|sechs|halbe|halber|halbes|(?:ein|zwei|drei|vier|fünf)?hundert\S*)\s)/i).forEach(x => { if (x.trim()) parts.push(x.trim()); });
    });
    return parts;
  }
  function parse(text) {
    const out = [];
    const add = (seg, dep, amt) => {
      const a = amt || amount(seg), name = a.rest.replace(/^(von|vom|mit|an|à|a)\s+/i, '').trim();
      if (!toks(name).some(x => /[a-z]/.test(x))) return;
      const hits = search(name, 14);
      if (!dep && (!hits.length || hits[0].s < 14) && /\s(?:und|mit)\s/i.test(name)) {
        const bits = name.split(/\s+(?:und|mit)\s+/i).filter(Boolean);
        const hb = bits.map(b => search(b, 3));
        if (bits.length > 1 && hb.every(h => h.length && h[0].s > 12)) {
          add('', 1, Object.assign({}, a, { rest: bits[0] })); bits.slice(1).forEach(b => add(b, 1)); return;
        }
      }
      if (!hits.length) { out.push({ text: name, amount: a, hits: [], miss: true }); return; }
      const g = grams(a, hits[0]);
      out.push({ text: name, amount: a, hits, sel: 0, g: Math.round(g.g * 10) / 10, note: g.note, est: !!g.est, weak: hits[0].s < 4.5 });
    };
    split(text.replace(/\b(?:ein\s+|1\s+)?(?:halbes?|½|1\/2)\s+(?:poulet|güggeli|hähnchen|grillpoulet)(?![a-zäöü])/gi, '1 Stück Poulet halb')).forEach(s => add(s));
    return out;
  }

  function values(v, g) { const o = {}; K.forEach((k, i) => { o[k] = v[i] == null ? null : v[i] * g / 100; }); return o; }
  const de = (n, d) => (n == null ? '–' : n.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: d == null ? (Math.abs(n) < 10 ? 1 : 0) : d }).replace('.', ','));

  /* Ampel nach den Grenzwerten der britischen Lebensmittelbehörde (pro 100 g, Getränke halb so hoch, dazu Grenze pro Portion) */
  const LIM = { fat: [3, 17.5, 21], sat: [1.5, 5, 6], sug: [5, 22.5, 27], salt: [.3, 1.5, 1.8] };
  const DAY = { fat: 70, sat: 20, sug: 90, salt: 5 };
  const WORT = { fat: 'Fett', sat: 'gesättigtes Fett', sug: 'Zucker', salt: 'Salz' };
  function light(k, v100, g, drink) {
    if (v100 == null) return 'na'; const L = LIM[k], f = drink ? .5 : 1, amt = v100 * g / 100;
    if (v100 > L[1] * f || (g > (drink ? 150 : 100) && amt > L[2] * f)) return 'high'; return v100 > L[0] * f ? 'mid' : 'low';
  }
  function tags(item, goalKcal) {
    const { v, g, code, name, pt } = item, o = values(v, g), drink = isDrink(code, name), out = []; // pt: Werte pro Portion, Gewicht unbekannt, darum keine Aussage pro 100 g
    const fruit = /^[FG]/.test(code) && !drink && !/zucker|kandiert|konserve/i.test(name);
    ['salt', 'sug', 'sat', 'fat'].forEach(k => {
      const i = K.indexOf(k); if (pt || light(k, v[i], g, drink) !== 'high' || o[k] < DAY[k] * .18) return;
      if (k === 'fat') { if (v[2] != null && v[2] / v[1] < .25) out.push({ t: 'mid', x: 'viel Fett, aber meist ungesättigt' }); else if (!out.some(z => z.k === 'sat')) out.push({ t: 'mid', x: 'viel Fett', k }); return; }
      if (k === 'sat' && v[2] / v[1] < .25 && o.sat < 10) return;
      if (k === 'sug' && fruit) { out.push({ t: 'mid', x: 'viel Fruchtzucker', k }); return; }
      out.push({ t: 'bad', x: 'viel ' + WORT[k], k });
    });
    if (o.alc > 1) out.push({ t: 'bad', x: de(o.alc) + ' g Alkohol' });
    if (goalKcal && o.kcal > goalKcal * .4) out.push({ t: 'mid', x: Math.round(o.kcal / goalKcal * 100) + ' % deines Tagesziels' });
    if (v[0] > 0 && v[6] * 4 / v[0] >= .2 && o.prot >= 8) out.push({ t: 'good', x: 'proteinreich' });
    if (o.fib >= 3 && (v[5] >= 6 || v[5] / v[0] * 100 >= 3)) out.push({ t: 'good', x: 'viele Ballaststoffe' });
    if (!pt && v[0] <= 50 && g >= 80 && !(drink && v[4] > 2.5) && !(o.alc > 1)) out.push({ t: 'good', x: 'wenig Kalorien' });
    return out;
  }
  function sum(entries) {
    const o = {}; K.forEach(k => { o[k] = 0; }); o.saltNA = 0; o.na = {};
    entries.forEach(e => { const x = values(e.v, e.g); K.forEach(k => { if (x[k] == null) { o.na[k] = 1; if (k === 'salt') o.saltNA++; } else o[k] += x[k]; }); }); return o;
  }
  function top(entries, k) { let b = null, m = 0; entries.forEach(e => { const x = values(e.v, e.g)[k] || 0; if (x > m) { m = x; b = e; } }); return b && { name: b.name, x: m }; }
  /* Urteil über den Tag. done = Tag ist vorbei oder es ist Abend */
  function judge(entries, z, done, past) {
    const s = sum(entries), out = []; if (!entries.length) return out; const p = s.kcal / z.kcal;
    if (p > 1.05) out.push({ t: 'bad', h: de(s.kcal - z.kcal, 0) + ' kcal über dem Ziel', x: (t => t ? 'Am meisten kam von ' + t.name + ' (' + de(t.x, 0) + ' kcal).' : '')(top(entries, 'kcal')) });
    else if (p >= .93) out.push({ t: 'good', h: 'Kalorienziel getroffen', x: '' });
    else if (past && p < .75) out.push({ t: 'mid', h: 'Deutlich unter dem Kalorienziel', x: 'Fehlt noch ein Eintrag? Dauerhaft so wenig bremst den Muskelaufbau.' });
    [['salt', 'Salz', 'g', z.salt], ['sat', 'Gesättigtes Fett', 'g', z.sat], ['sug', 'Zucker', 'g', z.sug]].forEach(([k, n, u, l]) => {
      const r = s[k] / l; if (r <= .85) return; const t = top(entries, k), w = t ? 'Am meisten von ' + t.name + ' (' + de(t.x) + ' ' + u + ').' : '';
      if (r > 1) out.push({ t: 'bad', h: 'Zu viel ' + (k === 'sat' ? 'gesättigtes Fett' : n) + ': ' + de(s[k]) + ' statt max. ' + de(l) + ' g', x: w });
      else out.push({ t: 'mid', h: n + ' fast am Limit: ' + de(s[k]) + ' von ' + de(l) + ' g', x: w });
    });
    if (s.alc > 20) out.push({ t: 'bad', h: de(s.alc, 0) + ' g Alkohol', x: 'Das sind ' + de(s.alc * 7, 0) + ' kcal ohne Nährwert.' });
    if (s.prot >= z.prot * .97) out.push({ t: 'good', h: 'Proteinziel erreicht: ' + de(s.prot, 0) + ' g', x: '' });
    else if (done) out.push({ t: 'mid', h: (past ? 'Es fehlten ' : 'Es fehlen noch ') + de(z.prot - s.prot, 0) + ' g Protein', x: '' });
    if (s.fib >= z.fib) out.push({ t: 'good', h: 'Genug Ballaststoffe: ' + de(s.fib, 0) + ' g', x: '' });
    else if (done && !s.na.fib && s.fib < z.fib * .7) out.push({ t: 'mid', h: 'Wenig Ballaststoffe: ' + de(s.fib, 0) + ' von ' + de(z.fib, 0) + ' g', x: 'Mehr davon steckt in Vollkorn, Linsen, Beeren und Gemüse.' });
    const ord = { bad: 0, mid: 1, good: 2 }; return out.sort((a, b) => ord[a.t] - ord[b.t]);
  }
  const PROT = ['250 g Magerquark', '200 g Skyr', '200 g Hüttenkäse', '150 g Pouletbrust gebraten', '1 Dose Thunfisch im eigenen Saft', '1 Proteinshake', '2 Eier', '150 g Tofu', '100 g Magerquark'];
  const FIB = ['200 g Linsen gekocht', '60 g Haferflocken', '250 g Broccoli', '150 g Himbeeren', '120 g Kidneybohnen', '2 Scheiben Vollkornbrot', '1 Birne'];
  function suggest(entries, z) {
    const s = sum(entries), left = z.kcal - s.kcal, dp = z.prot - s.prot, df = z.fib - s.fib; if (left < 80) return [];
    const list = dp > 12 ? PROT : df > 6 && !s.na.fib ? FIB : [], k = dp > 12 ? 'prot' : 'fib', need = dp > 12 ? dp : df;
    return list.map(t => { const i = parse(t)[0], h = i.hits[0], o = values(h.v, i.g); return { text: t, o, k, fit: Math.min(1, o[k] / need) - (o.kcal / left) * .35 - (s.salt + o.salt > z.salt ? .5 : 0) }; })
      .filter(x => x.o.kcal <= left).sort((a, b) => b.fit - a.fit).slice(0, 3);
  }
  function goals(p) { // Mifflin-St Jeor
    const bmr = 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'w' ? -161 : 5), tdee = bmr * p.act;
    const f = { cut: .85, keep: 1, gain: 1.08 }[p.aim], floor = Math.ceil(bmr / 50) * 50;
    const kcal = Math.max(floor, Math.round(tdee * f / 50) * 50), prot = Math.round(p.kg * (p.aim === 'keep' ? 1.6 : 2) / 5) * 5, fat = Math.round(kcal * .3 / 9 / 5) * 5;
    return { kcal, prot, fat, carb: Math.round((kcal - prot * 4 - fat * 9) / 4 / 5) * 5, fib: 30, sug: Math.round(kcal * .18 / 4 / 5) * 5, sat: Math.round(kcal * .1 / 9), salt: 5, floor, tdee: Math.round(tdee / 10) * 10, bmr: Math.round(bmr) };
  }
  root.NW = { K, init, setCustom, search, parse, grams, values, tags, light, sum, judge, suggest, goals, isDrink, de, fold, get size() { return foods.length; } };
  if (typeof module !== 'undefined') module.exports = root.NW;
})(typeof window !== 'undefined' ? window : globalThis);
