/* Kochbuch, Rechenteil ohne Oberfläche: Zutaten erkennen, Vorrat verrechnen, Rezepte abgleichen, Znacht vorschlagen. */
(function (g) {
'use strict';
const NW = g.NW, K = {}, NAMEN = [], IDX = {};
const fold = s => String(s).toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
g.KAT.forEach(r => {
  const [id, n, al, v, u, gr, o, abt, t, tg, x, fr] = r; K[id] = { id, n, v, x, fr, u, g: gr, o, abt, t, tg };
  [n, ...al.split(',')].forEach((x, i) => { const f = fold(x.replace(/\(.*\)/, '')); if (!f) return; if (!(f in IDX) || (i === 0 && !/\(/.test(x))) IDX[f] = id; NAMEN.push([f, id]); const h = fold(x); if (!(h in IDX)) IDX[h] = id; });
});
NAMEN.sort((a, b) => b[0].length - a[0].length);
const EINZ = { zwiebel: 'Zwiebel', rotzw: 'Rote Zwiebel', ei: 'Ei', tomate: 'Tomate', apfel: 'Apfel', tortilla: 'Tortilla', banane: 'Banane', orange: 'Orange' };
const MEHR = { steak: 'Rindssteaks', cervelat: 'Cervelats', bratwurst: 'Bratwürste', avocado: 'Avocados', zitrone: 'Zitronen', gurke: 'Gurken', aubergine: 'Auberginen', fladen: 'Fladenbrote', suesskart: 'Süsskartoffeln' };
const NNM = { Limette: 'Limetten', Orange: 'Orangen' };
const WORT = { lauch: ['Stange', 'Stangen'], salat: ['Kopf', 'Köpfe'], nori: ['Blatt', 'Blätter'], reispap: ['Blatt', 'Blätter'] };
const VIEL = { Dose: 'Dosen', Glas: 'Gläser', Pack: 'Pack', Becher: 'Becher', Flasche: 'Flaschen', Tube: 'Tuben', Bund: 'Bund', Scheibe: 'Scheiben', Zehe: 'Zehen', Portion: 'Portionen', Stk: 'Stück', Beutel: 'Beutel', Tafel: 'Tafeln' };
const EL = { kapern: 10, ajvar: 18, harissa: 15, kokosr: 6, griess: 10, kichm: 9, wein: 15, rotwein: 15, schoggi: 10, oel: 12, essig: 15, mehl: 10, honig: 20, paniermehl: 10, soja: 15, senf: 15, curry: 7, paprika: 7, kreuzk: 7, italk: 4, bouillon: 9, chili: 6, salz: 15, zucker: 12, tompu: 18, mayo: 15, pesto: 20, erdnussb: 18, parm: 8, reibk: 8, rahm: 15, butter: 12, fischs: 16, austern: 18, gochu: 18, miso: 18, sesamoel: 12, sesam: 9, tahini: 15, kurkuma: 7, zimt: 7, ketchup: 17, sriracha: 15, salsa: 16, teriyaki: 16, backp: 12, quark: 20, joghurt: 18, nuesse: 10, sauerrahm: 17 };
const PACK = { zwiebel: 12, rahm: 2, knobli: 10, brot: 11, toast: 20, ei: 10, tortilla: 6, burgerbr: 4, fladen: 4, wienerli: 4, cervelat: 2, fischst: 15, nori: 10, reispap: 20 }; // so viele Einheiten hat eine Packung
const PG = { poulet: 300, pouletsch: 500, schwein: 300, lachs: 260, weissfisch: 300, schinken: 120, suesskart: 600 };
/* Gleiches Lebensmittel, andere Packung: g Abtropfgewicht pro Dose und g pro Beutel aus dem Tiefkühler */
const DOSE = { erbsen: 260, bohnen: 220, champ: 230, rueebli: 265, spargel: 200, ananas: 340, sprossen: 180, marroni: 240 };
const TKP = { erbsen: 500, spinat: 500, bohnen: 500, broccoli: 600, blumenk: 600, rosenk: 500, mais: 400, peperoni: 400, zucchetti: 400, ananas: 300, kicher: 400, edamame: 400 }; // übliche Packung in g, wenn sie grösser ist als ein Stück
const br = q => { const w = Math.floor(q + 1e-6), r = q - w, f = [[0, ''], [.25, '¼'], [.33, '⅓'], [.5, '½'], [.67, '⅔'], [.75, '¾'], [1, '']]; let b = f[0]; f.forEach(x => { if (Math.abs(x[0] - r) < Math.abs(b[0] - r)) b = x; }); const ww = b[0] === 1 ? w + 1 : w; return Math.abs(b[0] - r) > .09 ? String(Math.round(q * 10) / 10).replace('.', ',') : (ww || !b[1] ? String(ww) : '') + b[1]; };
const gr = x => x >= 1000 ? String(Math.round(x / 10) / 100).replace('.', ',') + ' kg' : (x >= 60 ? Math.round(x / 10) * 10 : x >= 15 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x))) + ' g';

/* ---------- Zutaten erkennen ---------- */
const FUELL = new Set('bio frische frischer frisches frischen gehackt gehackte gehackter gewurfelt klein kleine kleiner kleines gross grosse grosser grosses mittlere mittelgrosse etwas wenig ca circa evtl nach bedarf zum zur anbraten braten garnieren servieren dekorieren fur die den der das von vom mit in fein grob geschalt geschalte gekocht gekochte nature natur aus m budget prix garantie qualite prima suisse tk tiefgekuhlt tiefgekuhlte tiefgekuhlter tiefgefroren gefroren gefrorene gefrorener dose konserve buchse'.split(' '));
const stamm = f => [f, f.replace(/(en|er|n|e|s|i|li)$/, ''), f + 'n', f + 'en', f + 'e'];
function finde(t) {
  const f = fold(String(t).replace(/\([^)]*\)/g, ' ')); if (!f) return null;
  for (const x of stamm(f)) if (IDX[x]) return IDX[x];
  const w = f.split(' ').filter(x => !FUELL.has(x) && !/^\d+$/.test(x)), h = w.join(' '); for (const x of stamm(h)) if (x && IDX[x]) return IDX[x];
  for (let i = 0; i + 1 < w.length; i++) for (const x of stamm(w[i] + w[i + 1])) if (IDX[x]) return IDX[x];
  for (let i = 0; i + 1 < w.length; i++) { const x = w[i].replace(/n$/, '') + w[i + 1]; if (IDX[x]) return IDX[x]; }
  const pad = ' ' + h + ' '; for (const [n, id] of NAMEN) if (n.length > 2 && pad.includes(' ' + n + ' ')) return id;
  for (const x of w) if (x.length > 3) for (const y of stamm(x)) if (y.length > 3 && IDX[y]) return IDX[y];
  return null;
}
const ZW = { ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, zwoi: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwolf: 12, halbe: .5, halber: .5, halbes: .5, halben: .5, paar: 2 };
const EH = {}; Object.entries({ g: 'g gr gramm', kg: 'kg kilo', ml: 'ml', cl: 'cl', dl: 'dl deziliter', l: 'l liter', Dose: 'dose dosen büchse büchsen konserve', Glas: 'glas gläser', Pack: 'pack päckli packung packungen päckchen beutel sack schachtel karton netz schale bund_', Becher: 'becher', Flasche: 'flasche flaschen', Tube: 'tube tuben', Tafel: 'tafel tafeln', Bund: 'bund bünde', Stk: 'stk stück stücke st kopf köpfe stange stangen knolle knollen laib kugel kugeln filet filets', Scheibe: 'scheibe scheiben tranche tranchen', Zehe: 'zehe zehen', EL: 'el esslöffel', TL: 'tl kl teelöffel kaffeelöffel', Prise: 'prise prisen', Portion: 'portion portionen' }).forEach(([k, v]) => v.split(' ').forEach(x => { EH[fold(x)] = k; }));
/* «2 Dosen Pelati», «500g Hackfleisch», «Pesto 2x» → Menge, Einheit, Rest */
function menge(t) {
  let s = ' ' + String(t).replace(/½/g, ' 0.5').replace(/¼/g, ' 0.25').replace(/¾/g, ' 0.75').replace(/⅓/g, ' 0.33').replace(/⅔/g, ' 0.67').replace(/(\d)\s+0\.(\d+)/g, '$1.$2').replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => ' ' + a / b).replace(/(\d)[,](\d)/g, '$1.$2').replace(/(\d)\s*[-–]\s*(\d+(?:\.\d+)?)/g, '$2') + ' ';
  s = s.replace(/^\s*(?:ein|eine|einen|en|e)\s+(halb\S*)/i, ' $1'); let q = null, u = null;
  let m = s.match(/(\d+(?:\.\d+)?)\s*(?:x\b|×|mal\b)?\s*([a-zäöü]+)?\.?(?=[\s)]|$)/i);
  if (m) { q = +m[1]; const e = m[2] && EH[fold(m[2])]; if (e) u = e; s = s.slice(0, m.index) + ' ' + (e ? '' : m[2] && !/^x$/i.test(m[2]) ? m[2] : '') + ' ' + s.slice(m.index + m[0].length); }
  else { const w = s.trim().split(/\s+/); if (w.length > 1 && fold(w[0]) in ZW) { q = ZW[fold(w[0])]; w.shift(); if (w.length > 1 && EH[fold(w[0])]) u = EH[fold(w.shift())]; s = w.join(' '); } else if (w.length > 1 && EH[fold(w[0])] && w[0].length > 1) { q = 1; u = EH[fold(w.shift())]; s = w.join(' '); } }
  // «2 Dosen à 400 g»: die Einzelgrösse merken
  let je = null; const j = s.match(/\s(?:à|a|zu|je)?\s*(\d+(?:\.\d+)?)\s*(g|kg|ml|dl|l)\b/i); if (u && !/^(g|kg|ml|dl|cl|l)$/.test(u) && j) { je = +j[1] * ({ g: 1, kg: 1000, ml: 1, dl: 100, l: 1000 })[j[2].toLowerCase()]; s = s.replace(j[0], ' '); }
  return { q, u, je, rest: s.replace(/^\s*(?:x|×|von|vom|mit|noch)\s+/i, '').replace(/\s+/g, ' ').trim() };
}
const GEW = { g: 1, kg: 1000, ml: 1, cl: 10, dl: 100, l: 1000 };
/* Was man als Stück kauft: Einheit, g oder ml pro Stück. Eigene Angaben gehen vor, S.gr wird mit setPack übergeben */
const STK = { skyr: ['Becher', 180], quark: ['Becher', 250], huettenk: ['Becher', 200], frischk: ['Becher', 200], ricotta: ['Becher', 250], mascarp: ['Becher', 250], tofu: ['Pack', 200], feta: ['Pack', 200], halloumi: ['Pack', 200] };
const STN = [[/caff?e latte|eiskaffee/, 'Becher', 230, 1], [/protein (drink|milk|milch|shake)|proteindrink|proteinmilch|proteinshake/, 'Flasche', 500, 1], [/trinkmahlzeit|yfood/, 'Flasche', 500, 1], [/protein ?(pudding|mousse)/, 'Becher', 200], [/protein ?jogh?urt|fruchtjogh?urt|jogh?urt /, 'Becher', 180], [/protein ?riegel/, 'Stk', 55], [/energy ?drink|red bull/, 'Dose', 250, 1], [/^(coca )?cola( zero| light)?$|^fanta|^sprite|^rivella|eistee|ice tea|isodrink|iso drink/, 'Flasche', 500, 1], [/smoothie/, 'Flasche', 250, 1], [/^bier/, 'Dose', 500, 1], [/^panache/, 'Dose', 500, 1], [/^schokolade$/, 'Tafel', 100]];
let eigenP = {}; const setPack = o => { eigenP = o || {}; };
function pack(k, n) { const e = eigenP[k || 'n:' + fold(n)]; if (e) return e; if (k) return STK[k] ? { u: STK[k][0], g: STK[k][1] } : null; const f = fold(n || ''), r = f && STN.find(x => x[0].test(f)); return r ? { u: r[1], g: r[2], ml: r[3] || 0 } : null; }
/* In welcher Packung ein Lebensmittel an diesem Ort liegt: Einheit, g pro Einheit, g pro Packung */
const form = (k, o) => { const z = K[k], P_ = z.u === 'g' && o !== 'g' && pack(k); return P_ ? { u: 'g', g: 1, pk: P_.g } : o === 'v' && DOSE[k] ? { u: 'Dose', g: DOSE[k], pk: DOSE[k] } : o === 'g' && TKP[k] ? { u: 'g', g: 1, pk: TKP[k] } : { u: z.u, g: z.u === 'g' ? 1 : z.g, pk: z.u === 'g' ? PG[k] || z.g : z.g }; };
const TKW = /(^|\s)(tk|tiefk[uü]hl|tiefgek\S*|tiefgefr\S*|gefror\S*)(?=\s|$)/i, TKV = /(^|\s)(tk-|tiefk[uü]hl-?)(?=\S)/i;
const nk = (k, n) => k || 'n:' + fold(n);
/* Eine Zeile → Vorratsposten { k, n, q, u, g, o }. tab: wo man gerade einträgt, merk: gemerkte Orte, fest: von Hand gewählt */
function posten(t, tab, merk, fest) {
  let s = ' ' + String(t) + ' '; const wt = TKW.test(s) || TKV.test(s); s = s.replace(TKW, ' ').replace(/(^|\s)TK-/gi, '$1'); const do_ = /(^|\s|\d)(dosen?|b[uü]chsen?|konserven?)(?=\s|$)/i.test(s), fr = /(^|\s)frisch/i.test(s); s = s.replace(/(^|\s)konserven?(?=\s|$)/i, (m, x, i) => /\d\s*$/.test(s.slice(0, i + 1)) ? m : ' ');
  const m = menge(s), k = finde(m.rest) || (TKV.test(' ' + m.rest) ? finde((' ' + m.rest).replace(TKV, ' ')) : null), z = k && K[k]; if (!m.rest || !/[a-zäöü]/i.test(m.rest)) return null; merk = merk || {}; const wort = wt ? 'g' : do_ ? 'v' : fr && z && (DOSE[k] || z.o === 'g') ? 'k' : null, zuerst = fest || wort || (tab === 'g' ? 'g' : null);
  if (!z) { const w = GEW[m.u], n = m.rest[0].toUpperCase() + m.rest.slice(1), P_ = pack(null, n), st = P_ && w && m.q * w >= P_.g * .9 && Math.abs(m.q * w / P_.g % 1) < .01; return { k: null, n, q: st ? Math.round(m.q * w / P_.g) : w ? m.q * w : m.q == null ? 1 : m.q, u: st ? P_.u : w ? 'g' : m.u && !/EL|TL|Prise/.test(m.u) ? m.u : P_ ? P_.u : 'Stk', g: st ? P_.g : w ? 1 : m.je || (P_ ? P_.g : null), o: zuerst || merk[nk(null, n)] || (tab === 'k' || tab === 'v' ? tab : 'v'), wo: !!wort }; }
  if (z.o === 'b') return { k, n: z.n, q: 1, u: '-', g: 1, o: 'b' };
  const o = zuerst || merk[k] || z.o, f = form(k, o), r = { k, n: z.n, o, wo: !!wort }; let q = m.q == null ? 1 : m.q; const ge = GEW[m.u], ist = m.u === f.u;
  if (f.u === 'g' || (ge && f.u !== z.u)) return Object.assign(r, { q: ge ? q * ge : m.q == null && !m.u || m.u === 'Pack' ? q * (m.je || f.pk) : m.u == null && q >= 20 ? q : m.u === 'EL' || m.u === 'TL' ? q * (EL[k] || 15) / (m.u === 'TL' ? 3 : 1) : q * (m.je || (z.u === 'g' ? f.pk : z.g)), u: 'g', g: 1 });
  if (ge) return Object.assign(r, { q: Math.round(q * ge / f.g * 100) / 100, u: f.u, g: f.g });
  if (f.u !== z.u) return Object.assign(r, { q: m.u == null && q >= 50 ? Math.max(1, Math.round(q / f.g)) : q, u: f.u, g: f.g });
  if (m.q == null && m.u == null && /^(toast|ei|tortilla|burgerbr|wienerli|fischst|cervelat|fladen|nori|reispap)$/.test(k)) q = PACK[k];
  if (!ist && PACK[k] && (/^(Pack|Becher|Netz)$/.test(m.u) || /^(rahm)$/.test(k) || ((k === 'knobli' || k === 'brot') && q < 4))) q *= PACK[k];
  return Object.assign(r, { q, u: z.u, g: m.je || z.g });
}
/* Rechnet eine Menge um, wenn etwas an einen anderen Ort kommt: 2 Dosen Erbsen ↔ 500 g aus dem Tiefkühler */
function umform(i, o) { const z = i.k && K[i.k], r = { q: i.q, u: i.u, g: i.g }; if (!z || i.o === o) return r; const d = DOSE[i.k] || (z.u === 'Dose' ? z.g : 0); if (o === 'v' && d && i.u === 'g') return { q: i.q > 0 ? Math.max(1, Math.round(i.q / d)) : 0, u: 'Dose', g: d }; if (i.u === 'Dose' && (o === 'g' || o === 'k' && DOSE[i.k])) return { q: i.q > 0 ? Math.max(50, Math.round(i.q * i.g / 50) * 50) : 0, u: 'g', g: 1 }; return r; }
/* Abteilung im Laden, je nachdem ob frisch, aus der Dose oder tiefgekühlt */
const abtO = (k, o) => { const z = K[k]; return o === 'g' ? 'Tiefkühl' : o === 'v' && DOSE[k] ? 'Konserven' : z.abt === 'Tiefkühl' ? 'Gemüse' : z.abt; };
const trenne = t => String(t).replace(/(\d),(\d)/g, '$1.$2').split(/[\n;,]|\s+(?:und|plus|sowie)\s+|\s\+\s|•|(?:^|\n)\s*[-*]\s/).map(x => x && x.replace(/^[\s\-*•]+/, '').trim()).filter(Boolean);
const liste = (t, tab, merk) => trenne(t).map(x => posten(x, tab, merk)).filter(Boolean);

/* ---------- Suche ---------- */
const NAME = {}; g.KAT.forEach(r => { NAME[r[0]] = [fold(r[1])].concat(r[2].split(',').map(fold)).filter(Boolean); });
/* «Rueebli», «Rüebli» und «Rubli» sollen gleich aussehen */
const eng = f => f.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
/* Der Teil zwischen den Kommas, in dem der Cursor steht */
function teilBei(t, pos) {
  t = String(t); pos = pos == null ? t.length : pos; let a = 0, e = t.length; const re = /,|[\n;]|\s(?:und|plus|sowie)\s|\s\+\s/gi; let m;
  while ((m = re.exec(t))) { if (m[0] === ',' && /\d/.test(t[m.index - 1] || '') && /\d/.test(t[m.index + 1] || '')) continue; const n = m.index + m[0].length; if (n <= pos) a = n; else { e = m.index; break; } } return e > a ? t.slice(a, e).trim() : '';
}
/* Suchwörter ohne Menge, Einheit und Füllwörter: «2 Dosen Pelati» → pelati. «2 Dos» ist erst eine angefangene Einheit */
function frage(t) {
  let s = ' ' + t + ' '; s = s.replace(TKW, ' ').replace(/(^|\s)TK-/gi, '$1'); const m = menge(s), r = fold(m.rest); if (!r) return null; let w = r.split(' ').filter(x => !/^\d+$/.test(x)); if (!w.length) return null;
  const voll = w.filter(x => !FUELL.has(x)); if (voll.length) w = voll; if (w.length > 1) w = w.filter((x, i) => x.length > 1 || i === w.length - 1);
  return { w, t: m.rest, halb: m.q != null && !m.u && w.length === 1 && w[0].length > 2 && Object.keys(EH).some(e => e.length > 3 && e.startsWith(w[0])) };
}
/* Abstand mit Tippfehlern (fehlende, falsche, doppelte, vertauschte Buchstaben) zwischen w und dem Anfang von n */
function abstand(w, n) {
  let a = null, b = Array.from({ length: n.length + 1 }, (_, j) => j); for (let i = 1; i <= w.length; i++) { const c = [i]; for (let j = 1; j <= n.length; j++) { c[j] = Math.min(b[j] + 1, c[j - 1] + 1, b[j - 1] + (w[i - 1] === n[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && w[i - 1] === n[j - 2] && w[i - 2] === n[j - 1]) c[j] = Math.min(c[j], a[j - 2] + 1); } a = b; b = c; }
  let d = 99; for (let j = 1; j <= n.length; j++) if (j === n.length || j >= w.length - (w.length > 5 ? 2 : 0)) d = Math.min(d, b[j]); return d;
}
/* Wie gut passt ein Suchwort zu einem Namen? 0 = gar nicht */
function treffer(w, f) {
  if (f === w) return 100; if (f.startsWith(w)) return 92; let b = 0;
  for (const x of f.split(' ')) { if (x === w) b = Math.max(b, 90); else if (x.startsWith(w)) b = Math.max(b, 84); else if (w.length > 2) { const i = x.indexOf(w, w.length > 4 ? 2 : 3); if (i > 0 && (w.length > 3 || x.endsWith(w))) b = Math.max(b, x.endsWith(w) ? 70 : 62); } } return b;
}
function tippfehler(w, f) { if (w.length < 4) return 0; let b = 0; const max = w.length < 7 ? 1 : 2; for (const x of f.split(' ')) { if (x.length < 3) continue; if (w.length >= x.length + 3 && x.length > 3 && w.endsWith(x)) b = Math.max(b, 44); if (w.length < 6 && w[0] !== x[0]) continue; const d = abstand(w, x); if (d <= max) b = Math.max(b, 50 - 10 * d - (x[0] === w[0] ? 0 : 6)); } return b; }
function note(q, namen, fn, alle) { // alle: jedes Wort muss passen
  let b = 0; const jo = q.w.join(''); namen.forEach((f0, i) => { [[f0, x => x], [eng(f0), eng]].forEach(([f, z]) => { const p = q.w.map(x => fn(z(x), f)), g = p.filter(x => x > 0), s = alle ? (g.length === p.length ? p.reduce((a, x) => a + x, 0) / p.length : 0) : Math.max(0, ...p.map((x, j) => q.w[j].length > 3 && x >= 84 ? 40 : 0)); const j = q.w.length > 1 && alle ? fn(z(jo), f.replace(/ /g, '')) : 0; b = Math.max(b, (Math.max(s, j) || 0) - (i >= q.eigen ? 12 : 0) * (Math.max(s, j) > 0 ? 1 : 0)); }); }); return b;
}
/* Sucht in allem, was da ist oder auf dem Zettel steht. V: Treffer im Vorrat, Z: Treffer, die nur auf dem Zettel stehen */
function suche(S, text) {
  const q = frage(text), leer = { q: '', V: [], Z: [] }; if (!q) return leer; const lang = q.w.join('').length, k0 = lang > 3 && !q.halb ? finde(q.t) : null;
  const namen = (k, n, art) => { const e = [fold(n)]; if (k && NAME[k][0] !== e[0]) e.push(NAME[k][0]); return [e.length, art === 1 || !k ? e : e.concat(NAME[k])]; };
  const lauf = (fn, alle, art) => { const f = (k, n) => { const [m, L] = namen(k, n, art); const p = note(Object.assign({ eigen: m }, q), L, fn, alle); return art !== 1 && k && k === k0 ? Math.max(p, 80) : p; }; return { V: S.v.map(i => ({ i, p: f(i.k, i.n) })).filter(x => x.p > 0), Z: S.z.map(x => ({ x, p: f(x.k, x.n) })).filter(x => x.p > 0) }; }, da = r => r.V.length + r.Z.length;
  let r = lauf(treffer, true, lang < 3 || q.halb ? 1 : 2); if (!da(r) && !q.halb) { if (lang === 2) r = lauf(treffer, true, 2); if (!da(r) && lang > 3) r = lauf(tippfehler, true, 2); if (!da(r) && q.w.length > 1) r = lauf(treffer, false, 2); }
  const gl = (a, b) => a.k ? a.k === b.k : !b.k && fold(a.n) === fold(b.n), o = 'vkg';
  r.V.sort((a, b) => b.p - a.p || (a.i.q <= 0) - (b.i.q <= 0) || String(a.i.exp || '9').localeCompare(String(b.i.exp || '9')) || a.i.n.localeCompare(b.i.n, 'de') || o.indexOf(a.i.o) - o.indexOf(b.i.o) || String(a.i.id).localeCompare(String(b.i.id)));
  r.Z.sort((a, b) => b.p - a.p || a.x.n.localeCompare(b.x.n, 'de')); return { q: q.w.join(' '), V: r.V.map(x => x.i), Z: r.Z.map(x => x.x).filter(x => !r.V.some(y => gl(x, y.i))) };
}

/* ---------- Rezepte ---------- */
const BUCH = {};
g.REZ.forEach(r => { r.p = 2; r.z = r.z.split('; ').map(x => { const opt = x.endsWith('?'), [k0, m] = x.replace('?', '').split(' '), [k, nn0] = k0.split('~'), nn = nn0 && nn0.replace(/_/g, ' '), z = K[k], a = m && m.match(/^([\d.]+)(\w*)$/); if (!a) return { k, n: z.n, q: null, u: '', g: 0, opt }; const q = +a[1], je = a[2].match(/^s(\d+)$/), u = je ? 's' : a[2]; return { k, n: z.n, nn, q, u: u === 's' ? z.u : u ? u.toUpperCase().replace('DL', 'dl') : 'g', g: u === 's' ? q * (je ? +je[1] : z.g) : u === 'el' ? q * (EL[k] || 15) : u === 'tl' ? q * (EL[k] || 15) / 3 : u === 'dl' ? q * 100 : q, opt }; }); BUCH[r.id] = r; });
const genau = (z, q) => z.ex && Math.abs(q - Math.round(q)) < .03;
/* «300 g Pouletbrust», «½ Zitrone», «2 Dosen Thon» */
function text(z, f, nurMenge) {
  const kz = z.k && K[z.k]; let n = z.nn || (kz ? kz.n.replace(/ \(.*\)/, '') : z.n); if (z.q == null) return n; let q = z.q * (f || 1); if (f && f !== 1 && !z.ex && z.u !== 'g' && z.u !== 'l' && q > .85 && Math.abs(q - Math.round(q)) <= .13) q = Math.round(q);
  if (z.u === 'g') { const m = genau(z, q) ? (q >= 1000 ? String(Math.round(q) / 1000).replace('.', ',') + ' kg' : Math.round(q) + ' g') : gr(q); return nurMenge ? m : m + ' ' + n; } if (z.u === 'Stk' && !nurMenge && q > 1.2 && f && f !== 1) return text(Object.assign({}, z, { q: Math.round(q * 2) / 2 }), 1);
  if (z.u === 'l') return (q < 1 ? br(q * 10) + ' dl' : br(q) + ' l') + (nurMenge ? '' : ' ' + n);
  if (z.u === 'dl' || z.u === 'EL' || z.u === 'TL') { if (z.u === 'EL' && q < .6) return br(q * 3) + ' TL' + (nurMenge ? '' : ' ' + n); return br(q) + ' ' + z.u + (nurMenge ? '' : ' ' + n); }
  if (z.u === 'Stk' || !z.u) { const w = !z.nn && WORT[z.k]; if (w) return br(q) + ' ' + w[q > 1.05 ? 1 : 0] + (nurMenge ? '' : ' ' + n); if (nurMenge) return br(q); return br(q) + ' ' + (z.nn ? q <= 1.05 ? n : NNM[n] || n : q <= 1.05 ? EINZ[z.k] || n : MEHR[z.k] || n); }
  return br(q) + ' ' + (q > 1.05 ? VIEL[z.u] || z.u : z.u) + (nurMenge ? '' : ' ' + (z.k === 'kraeuter' && !z.nn ? 'frische Kräuter' : EINZ[z.k] && z.u === 'Bund' ? n : n));
}
const VOR = /(gehackte[nmr]?|restliche[nmrs]?|abgetropfte[nmr]?|gepresste[nmr]?|geriebene[nmr]?|heisse[nmr]?|abgespülte[nmr]?|verquirlte[nmr]?|halbierte[nmr]?|geschälte[nmr]?|getoastetem|geröstetem|zerzupfte[nmr]?|rohes|zerbröckelte[nmr]?|gewürfelte[nmr]?|aufgetaute[nmr]?|ungekochte[nmr]?|gekochte[nmrs]?|gemahlene[nmr]?|rohe[nmr]|warme[nmr]?|gewaschene[nmr]?|ungeschälte[nmr]?|ganze[nmr]?|gehobelte[nmr]?)\s$/i;
/* Schritt mit eingesetzten Mengen. Gibt Stücke zurück: Text oder {z, t} */
function schritt(s, z, f, sub, dran, weg) {
  const out = []; let l = 0; s.replace(/@([a-z]+)/g, (m, k, i) => { out.push(s.slice(l, i)); l = i + m.length; const x = z.find(y => y.k === k); if (!x) { const w = weg && weg.find(y => y.k === k); if (w) out.push({ z: w, weg: 1, t: text({ k, n: w.n, nn: w.nn, q: null }) }); return ''; } const e = ersetzt(x, sub), voll = !dran.has(k) && !VOR.test(s.slice(0, i)); dran.add(k); out.push({ z: x, t: voll ? text(e, f) : VOR.test(s.slice(0, i)) && !e.nn && EINZ[e.k] && (e.k === 'ei' || e.q * f <= 1.05) ? EINZ[e.k] : text({ k: e.k, n: e.n, nn: e.nn, q: null }) }); return ''; }); out.push(s.slice(l)); return out.filter(x => x !== '');
}
function ersetzt(z, sub) { const k2 = sub && z.k && sub[z.k]; if (!k2) return z; const n = K[k2]; if (z.q == null) return { k: k2, n: n.n, q: null, opt: z.opt }; if (n.u === '-') { const fl = /^(essig|oel|rapsoel|sesamoel)$/.test(k2) || n.abt === 'Saucen', u = fl && z.g >= 12 ? 'EL' : 'TL', je = (EL[k2] || 15) / (u === 'TL' ? 3 : 1), q = fl ? Math.max(.5, Math.round(Math.min(z.g, z.k === 'zitrone' || z.k === 'limette' ? z.g * .3 : z.g) / je * 2) / 2) : Math.max(.5, Math.min(2, Math.round(z.g / 10 * 2) / 2)); return { k: k2, n: n.n, q, u, g: Math.round(q * je * 10) / 10, opt: z.opt, st: z.k }; } if (z.u === 'EL' || z.u === 'TL') return Object.assign({}, z, { k: k2, n: n.n, nn: null }); return { k: k2, n: n.n, u: n.u, q: n.u === 'g' ? z.g : z.g / n.g, g: z.g, opt: z.opt, st: z.k }; }
const vonZ = z => z.v || (z.k && K[z.k].v) || [0, 0, 0, 0];
/* Gesättigtes Fett, Zucker, Ballaststoffe und Salz pro 100 g. Unbekanntes ist null */
const LEERX = [null, null, null, null], xVon = z => z.v ? z.v.length > 7 ? z.v.slice(4) : z.k ? K[z.k].x : LEERX : z.k ? K[z.k].x : LEERX;
/* Werte aus der Lebensmittelliste [kcal, Fett, ges., KH, Zucker, Ballast, Protein, Salz] in der Reihenfolge der Rezepte */
const ausV = v => [v[0] || 0, v[6] || 0, v[3] || 0, v[1] || 0, v[2], v[4], v[5], v[7]].map((x, i) => x == null ? null : i === 7 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10);
const rdW = w => w.map((x, i) => x == null || x !== x ? null : i === 7 ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10);
const suess = r => r.f === 'suess' || (r.k || []).some(x => /suess|fruehstueck/.test(x));
/* Was eine Portion etwa kostet, in Franken. Geschätzt aus Ladenpreisen */
const kosten = (r, chk) => r.z.reduce((s, z, i) => { if (z.opt) return s; const e = chk ? ersetzt(z, chk.sub) : z; return s + (e.k ? K[e.k].fr : 12) * (e.g || 0) / 1000; }, 0) / (r.p || 2);
/* Salz ohne Menge im Rezept zählt als so viel Gramm pro Portion */
const SALZ = 1;
/* Nährwerte pro Portion [kcal, Protein, KH, Fett, ges. Fett, Zucker, Ballaststoffe, Salz]. NaN heisst: zu viel davon ist unbekannt */
function wert(r, chk, ohneOpt) { const o = [0, 0, 0, 0, 0, 0, 0, 0], un = [0, 0, 0, 0]; r.z.forEach((z, i) => { if (z.opt && (ohneOpt || !chk || !/da|statt|basis/.test(chk.z[i].st))) return; const e = chk ? ersetzt(z, chk.sub) : z, v = vonZ(e); const g_ = e.g || 0, x = xVon(e); for (let j = 0; j < 4; j++) { o[j] += v[j] * g_ / 100; if (x[j] == null) un[j] += Math.max(v[0], 20) * g_ / 100; else o[j + 4] += x[j] * g_ / 100; } if (e.k === 'salz' && !g_) o[7] += (suess(r) ? .2 : SALZ) * (r.p || 2); }); return o.map((y, j) => j > 3 && un[j - 4] > o[0] * .12 ? NaN : y / (r.p || 2)); }

/* ---------- Vorrat ---------- */
const tag0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const heute = () => iso(new Date()), plus = n => { const d = tag0(); d.setDate(d.getDate() + n); return iso(d); };
const tage = e => e ? Math.round((new Date(e + 'T12:00:00') - tag0()) / 864e5) : null;
let uid = 0; const neuId = () => Date.now().toString(36) + (uid++).toString(36) + Math.random().toString(36).slice(2, 5);
/* Was von selbst auf den Zettel kommt, hat auf jedem Handy die gleiche Nummer. So steht es im gemeinsamen Haushalt nie doppelt */
const festId = (L, id) => { let n = 1, x = id; while (L.some(y => y.id === x)) x = id + '-' + ++n; return x; };
const FRISCH = o => o === 'k' || o === 'g';
function haltbar(k, o, u) {
  const z = K[k]; if (!z) return o === 'k' ? plus(5) : o === 'g' ? plus(90) : null; if (o === 'g') return plus(z.tg || 90); const dose = u === 'Dose' || z.u === 'Dose' && u !== 'g';
  if (o === 'k') return plus(dose ? 3 : z.abt === 'Saucen' ? Math.min(z.t, 30) : z.abt === 'Tiefkühl' ? z.t : z.o === 'g' ? 1 : z.t > 200 ? 21 : z.t);
  if (z.o === 'v') return DOSE[k] || !z.t || z.t > 60 ? null : plus(z.t); if (DOSE[k] && u === 'Dose') return null; // Konserven und Trockenes
  return /Gemüse|Früchte|Eier|Brot|Teigwaren/.test(z.abt) ? plus(Math.max(1, Math.round(z.t * .7))) : k === 'milch' || k === 'rahm' || k === 'tofu' ? plus(60) : /Milch|Käse/.test(z.abt) ? plus(2) : null;
}
const aufgetaut = k => { const z = K[k]; return plus(!z ? 1 : /Fleisch|Fisch/.test(z.abt) ? 1 : Math.min(3, z.t > 60 ? 3 : z.t || 1)); };
/* Wozu etwas Neues dazugezählt wird: gleiche Sache, gleicher Ort, gleiche Einheit und kein anderes Ablaufdatum. Ein leerer Platz wird wieder gefüllt */
function platz(V, p, o, exp) {
  const L = V.filter(i => i.o === o && !i.rest && (p.k ? i.k === p.k : !i.k && fold(i.n) === fold(p.n)) && i.u === p.u), voll = L.filter(i => i.q > 0);
  return (exp ? voll.find(i => i.exp === exp) : voll.find(i => !i.exp) || voll.slice().sort((a, b) => b.exp.localeCompare(a.exp))[0]) || L.find(i => i.q <= 0) || null;
}
const datum = (p, o, extra) => extra && 'exp' in extra ? extra.exp : haltbar(p.k, o, p.u), wohin = (p, o) => o || p.o || (p.k ? K[p.k].o : 'v');
function rein(V, p, o, extra) { // legt in den Vorrat
  if (p.k && K[p.k].o === 'b') return null; o = wohin(p, o); const exp = datum(p, o, extra), x = platz(V, p, o, exp);
  if (x) { const leer = x.q <= 0; if (p.g && x.g && p.g !== x.g && x.u !== 'g') x.g = Math.round((x.g * Math.max(0, x.q) + p.g * p.q) / (Math.max(0, x.q) + p.q)); x.q = Math.round((Math.max(0, x.q) + p.q) * 100) / 100; if (leer) x.exp = exp; x.ts = Date.now(); return x; }
  const n = Object.assign({ id: neuId(), k: p.k || null, n: p.n, q: p.q, u: p.u, g: p.g, o, min: 0, exp, ts: Date.now() }, extra || {}); V.push(n); return n;
}
const BEH = { Dose: 1, Glas: 1, Pack: 1, Becher: 1, Flasche: 1, Tube: 1, Beutel: 1, Tafel: 1 };
/* «2 Becher, 360 g» für alles, was in g gezählt, aber als Stück gekauft wird */
const alsPack = (i, kurz) => { const P_ = i.u === 'g' && !i.rest && i.o !== 'g' && pack(i.k, i.n); if (!P_ || !(i.q > 0)) return ''; const n = i.q / P_.g; if (n < .2) return ''; const v = br(n); return kurz ? (Math.abs(n - Math.round(n)) < .04 ? Math.round(n) + ' × ' + P_.g + (P_.ml ? ' ml' : ' g') : '') : v + ' ' + (n > 1.05 ? VIEL[P_.u] || P_.u : P_.u === 'Stk' ? 'Stück' : P_.u) + ', ' + gr(i.q); };
const zahl = i => BEH[i.u] ? Math.ceil(i.q - .12) : i.q; // angebrochene zählen noch
/* «Immer zu Hause» zählt alles zusammen, egal wo es liegt */
const sonst = (i, V) => i.k && V ? V.reduce((s, j) => j !== i && j.k === i.k && !j.rest && j.q > 0 && i.g ? s + j.q * (j.g || 0) / i.g : s, 0) : 0;
const knapp = (i, V) => i.min > 0 && (i.u === 'g' ? i.q : zahl(i)) + sonst(i, V) < i.min;
const minStd = i => i.u === 'g' ? Math.max(1, Math.round((i.k ? form(i.k, i.o).pk : 200) * .25 / 10) * 10) : 1;
function zeigMenge(i) { if (i.q <= 0) return 'leer'; const ap = alsPack(i); if (ap) return ap; if (i.rest) return br(i.q) + (i.q > 1.05 ? ' Portionen' : ' Portion'); if (BEH[i.u]) { const c = Math.max(1, zahl(i)); return c + ' ' + (c > 1 ? VIEL[i.u] : i.u) + (i.q - Math.floor(i.q) > .12 && i.q - Math.floor(i.q) < .9 ? (c > 1 ? ', eins offen' : ', offen') : ''); } if (i.u === 'Stk' && !WORT[i.k]) return br(i.q) + ' Stück'; return text(i, 1, true); }
const hat = (S, k) => { const z = K[k]; if (z.o === 'b') return S.b[k] === 0 ? 0 : 1e9; let s = 0; S.v.forEach(i => { if (i.k === k && i.q > 0) s += i.q * (i.g || 0); }); return s; };
const bald = (S, k) => { let b = null; S.v.forEach(i => { if (i.k === k && i.q > 0 && i.o !== 'g' && i.exp) { const t = tage(i.exp); if (b == null || t < b) b = t; } }); return b; };
/* Fleisch wird nur durch etwas ersetzt, das nicht länger garen muss. Poulet kommt darum nie als Ersatz vor. */
const SUB = {}; ('spaghetti:penne,nudeln,hoernli|penne:spaghetti,hoernli,nudeln|hoernli:penne,spaghetti,nudeln|nudeln:penne,spaghetti,hoernli,spaetzli|asianud:nudeln,spaghetti|reis:bulgur,couscous,risotto|couscous:bulgur,reis|risotto:reis|gnocchi:spaetzli|zwiebel:rotzw,fruehzw,lauch|rotzw:zwiebel,fruehzw|fruehzw:zwiebel,rotzw|tomate:cherry|pouleth:hack,quorn|fischs:soja|austern:soja,teriyaki|gochu:sriracha|miso:soja|sesamoel:oel|tahini:erdnussb,sesam|sprossen:kabis,rueebli|pakchoi:kabis,spinat,broccoli|radies:rueebli,gurke|rosenk:broccoli,bohnen|spargel:bohnen,broccoli|edamame:erbsen,bohnen|chorizo:speck|buendner:schinken|gerste:reis,bulgur|orange:zitrone|marroni:nuesse|currypaste:curry|sesam:nuesse|cherry:tomate|pelati:tomsauce,cherry,tomate|tomsauce:pelati|rahm:sauerrahm,frischk|sauerrahm:joghurt,quark,rahm|joghurt:skyr,quark,sauerrahm|quark:skyr,joghurt,huettenk|frischk:sauerrahm,quark,ricotta|huettenk:quark,skyr|reibk:raclette,parm|parm:reibk|feta:mozz,halloumi|mozz:reibk,feta|spinat:nuessli|salat:nuessli|nuessli:salat|broccoli:blumenk,bohnen,gemuesetk|bohnen:broccoli,erbsen|gemuesetk:broccoli,peperoni|erbsen:bohnen,mais|zucchetti:aubergine,peperoni|peperoni:zucchetti|lauch:zwiebel|champ:zucchetti|kidney:bohnenw,kicher|bohnenw:kidney,kicher|kicher:bohnenw,linsen,kidney|linsen:kicher,bohnenw|poulet:quorn,tofu|schwein:quorn|rind:quorn|hack:quorn|tofu:quorn|quorn:tofu|lachs:weissfisch|weissfisch:lachs|speck:schinken|schinken:speck|toast:brot|brot:toast,fladen|burgerbr:toast,brot|fladen:brot,tortilla|kartoffel:suesskart|suesskart:kartoffel|kokos:rahm|teriyaki:soja|salsa:tomsauce|mayo:joghurt|tortilla:fladen|zitrone:essig|honig:zucker|kraeuter:italk|tompu:tomsauce|milch:rahm|butter:oel').split('|').forEach(x => { const [a, b] = x.split(':'); SUB[a] = b.split(','); });
/* Vergleicht ein Rezept mit dem Vorrat. f = Faktor auf die Rezeptmenge */
function pruef(S, r, f) {
  f = f || 1; const z = [], sub = {}, fehlt = [], weg = {}; const frei = k => hat(S, k) - (weg[k] || 0); const eigene = new Set(r.z.map(x => x.k));
  r.z.forEach(x => {
    if (!x.k) { const i = S.v.find(i => !i.k && i.q > 0 && fold(i.n) === fold(x.n)); z.push({ st: i ? 'da' : 'fehlt' }); if (!i && !x.opt) fehlt.push(x); return; }
    const kz = K[x.k], g0 = x.g * f, h = frei(x.k); if (kz.o === 'b') { z.push({ st: h ? 'basis' : 'fehlt' }); if (!h && !x.opt) fehlt.push(x); return; }
    if (h > 0 && h >= g0 * .85) { weg[x.k] = (weg[x.k] || 0) + g0; z.push({ st: 'da' }); return; }
    const s = (SUB[x.k] || []).find(y => K[y].o === 'b' ? hat(S, y) && !x.opt : !eigene.has(y) && frei(y) >= g0 * .8);
    if (s && !x.opt) { sub[x.k] = s; weg[s] = (weg[s] || 0) + g0; z.push({ st: 'statt', s }); return; }
    z.push({ st: h > 0 ? 'knapp' : 'fehlt', h }); if (!x.opt) fehlt.push(x);
  });
  return { z, sub, fehlt };
}
/* Was fürs Kochen aus dem Vorrat wegkommt: zuerst das, was bald abläuft */
function abbuchen(S, r, f, chk) {
  const o = []; r.z.forEach((x, i) => { const c = chk.z[i]; if (/fehlt|basis/.test(c.st)) return; const e = ersetzt(x, chk.sub); if (!e.k) { const it = S.v.find(i => !i.k && i.q > 0 && fold(i.n) === fold(x.n)); if (it) o.push({ id: it.id, ab: Math.min(it.q, it.u === x.u && x.q ? x.q * f : 1) }); return; } if (K[e.k].o === 'b') return; let need = x.g * f; const L = S.v.filter(i => i.k === e.k && i.q > 0).sort((a, b) => (a.o === 'g') - (b.o === 'g') || String(a.exp || '9').localeCompare(String(b.exp || '9')));
    for (const it of L) { if (need <= 1) break; const hab = it.q * it.g; let ab = Math.min(hab, need) / it.g; if (it.q - ab < (BEH[it.u] ? .13 : it.u === 'Stk' ? .2 : it.u === 'g' ? 12 : .06) || (it.u === 'Dose' && it.k !== 'kokos' && ab > .6 && it.q - ab < 1 && it.q <= 1)) ab = it.q; if (it.u === 'Dose') ab = Math.min(it.q, ab % 1 > .6 || ab % 1 === 0 ? Math.ceil(ab) : ab); const da = o.find(y => y.id === it.id); if (da) da.ab = Math.min(it.q, da.ab + ab); else o.push({ id: it.id, ab }); need -= ab * it.g; } }); return o;
}

/* ---------- Znacht aus dem Baukasten ---------- */
const P = { // Eiweiss: Kurzname, g pro Portion, Vorbereitung, Bratzeit, im Ofen
  poulet: ['Poulet', 150, 'in Streifen schneiden', 6, 20, 1], lamm: ['Lamm', 150, 'in Streifen schneiden', 4, 0], schwein: ['Geschnetzeltem', 150, 'in Streifen schneiden', 4, 0, 1], rind: ['Rind', 150, 'in Streifen schneiden', 3, 0], hack: ['Hackfleisch', 140, '', 6, 0, 1], pouleth: ['Poulet-Hackfleisch', 140, '', 7, 0, 1], lachs: ['Lachs', 130, 'in Würfel schneiden', 4, 14], weissfisch: ['Fisch', 150, 'in Würfel schneiden', 4, 14], crevetten: ['Crevetten', 150, 'auftauen und trocken tupfen', 3, 0], thon: ['Thon', 140, 'abtropfen lassen', 0, 0], tofu: ['Tofu', 150, 'trocken tupfen und würfeln', 8, 22], quorn: ['Vegi-Geschnetzeltem', 140, '', 5, 0], ei: ['Ei', 165, '', 0, 0], feta: ['Feta', 80, 'in Würfel schneiden', 0, 12], halloumi: ['Halloumi', 90, 'in Scheiben schneiden', 5, 15], mozz: ['Mozzarella', 90, 'in Stücke zupfen', 0, 0], kicher: ['Kichererbsen', 160, 'abspülen und abtropfen lassen', 4, 22], linsen: ['Linsen', 170, 'abspülen und abtropfen lassen', 3, 0], kidney: ['Bohnen', 160, 'abspülen und abtropfen lassen', 4, 0], schinken: ['Schinken', 90, 'in Streifen schneiden', 3, 0], rauchlachs: ['Rauchlachs', 90, 'in Streifen schneiden', 0, 0], huettenk: ['Hüttenkäse', 180, '', 0, 0], bratwurst: ['Bratwurst', 150, 'einschneiden', 0, 25], pouletsch: ['Pouletschenkel', 260, 'würzen', 0, 40, 1] };
const C = { // Beilage: Name im Titel, g pro Portion, Kochtext
  reis: ['Reis', 75], risotto: ['Reis', 75], couscous: ['Couscous', 75], bulgur: ['Bulgur', 75], penne: ['Penne', 90], spaghetti: ['Spaghetti', 90], hoernli: ['Hörnli', 90], nudeln: ['Nudeln', 90], asianud: ['Asia-Nudeln', 80], gnocchi: ['Gnocchi', 200], spaetzli: ['Spätzli', 180], polenta: ['Polenta', 65], kartoffel: ['Kartoffeln', 250], suesskart: ['Süsskartoffeln', 220], tortilla: ['Tortillas', 124], fladen: ['Fladenbrot', 90], brot: ['Brot', 90] };
const G = { // Gemüse: Kurzname, max g pro Portion, Schnitt, Bratzeit, Ofen, roh
  broccoli: ['Broccoli', 175, 'in kleine Röschen teilen', 7, 18], blumenk: ['Blumenkohl', 180, 'in kleine Röschen teilen', 9, 25], peperoni: ['Peperoni', 120, 'in Streifen schneiden', 5, 22, 1], zucchetti: ['Zucchetti', 150, 'in halbe Scheiben schneiden', 5, 20], aubergine: ['Aubergine', 140, 'klein würfeln', 8, 25], rueebli: ['Rüebli', 100, 'in dünne Scheiben schneiden', 7, 30, 1], champ: ['Champignons', 125, 'in Scheiben schneiden', 6, 0], lauch: ['Lauch', 130, 'in Ringe schneiden', 6, 20], spinat: ['Spinat', 90, 'waschen', 2, 0], pakchoi: ['Pak Choi', 150, 'in Streifen schneiden', 4, 0], rosenk: ['Rosenkohl', 150, 'halbieren', 10, 25], spargel: ['Spargeln', 160, 'schälen und in Stücke schneiden', 8, 18], erbsen: ['Erbsen', 90, '', 4, 0], bohnen: ['Bohnen', 130, 'halbieren und 10 Minuten vorkochen', 3, 0], gemuesetk: ['Gemüse', 200, '', 7, 0], kabis: ['Kabis', 130, 'in feine Streifen schneiden', 8, 0, 1], fenchel: ['Fenchel', 120, 'in feine Streifen schneiden', 7, 25], kuerbis: ['Kürbis', 180, 'würfeln', 10, 28], cherry: ['Cherrytomaten', 110, 'halbieren', 2, 12, 1], tomate: ['Tomaten', 130, 'würfeln', 3, 0, 1], mais: ['Mais', 70, 'abtropfen lassen', 3, 0, 1], gurke: ['Gurke', 150, 'in Scheiben schneiden', 0, 0, 1], salat: ['Salat', 80, 'waschen und zerzupfen', 0, 0, 1], nuessli: ['Nüsslisalat', 50, 'waschen', 0, 0, 1], avocado: ['Avocado', 70, 'in Scheiben schneiden', 0, 0, 1], randen: ['Randen', 110, 'würfeln', 0, 0, 1] };
const ST = [
  { id: 'asia', s: ['teriyaki', 'soja'], c: ['reis', 'asianud', 'nudeln'], p: 'poulet rind schwein crevetten tofu quorn lachs ei', g: 'broccoli peperoni rueebli kabis champ lauch gemuesetk erbsen spinat zucchetti bohnen blumenk pakchoi', n: (p, g, c) => p + '-Wok mit ' + und(g.concat(c)), f: 'reis' },
  { id: 'curry', s: ['kokos', 'rahm', 'joghurt'], c: ['reis', 'couscous', 'kartoffel', 'fladen'], p: 'poulet crevetten tofu kicher linsen lachs weissfisch quorn', g: 'peperoni broccoli blumenk spinat rueebli erbsen zucchetti gemuesetk kuerbis champ', n: (p, g, c) => p + '-Curry mit ' + und(g.concat(c)), f: 'reis' },
  { id: 'rahm', s: ['rahm', 'sauerrahm', 'frischk'], c: ['nudeln', 'penne', 'spaetzli', 'spaghetti', 'hoernli', 'gnocchi', 'reis', 'kartoffel'], p: 'poulet schwein rind lachs crevetten schinken quorn', g: 'champ lauch spinat broccoli erbsen zucchetti rueebli rosenk spargel', n: (p, g, c) => c + ' an Rahmsauce mit ' + und([p].concat(g)), f: 'pasta' },
  { id: 'tomate', s: ['pelati', 'tomsauce'], c: ['penne', 'spaghetti', 'gnocchi', 'hoernli', 'nudeln', 'reis', 'polenta', 'couscous'], p: 'hack poulet thon crevetten quorn kicher linsen mozz feta weissfisch', g: 'zucchetti aubergine peperoni champ spinat fenchel rueebli lauch', n: (p, g, c) => c + ' mit Tomatensauce, ' + und([p].concat(g)), f: 'pasta' },
  { id: 'mex', s: ['salsa', 'pelati', 'tomsauce'], c: ['tortilla', 'reis'], p: 'poulet hack rind kidney quorn', g: 'mais peperoni zucchetti tomate', n: (p, g, c) => 'Mexikanische Pfanne mit ' + und([p].concat(g, c)), f: 'wrap' },
  { id: 'pesto', s: ['pesto'], c: ['penne', 'spaghetti', 'gnocchi', 'nudeln', 'hoernli', 'kartoffel'], p: 'poulet crevetten mozz schinken lachs quorn kicher', g: 'cherry zucchetti broccoli bohnen spinat peperoni', n: (p, g, c) => c + ' mit Pesto, ' + und([p].concat(g)), f: 'pasta' },
  { id: 'blech', s: [null], c: ['kartoffel', 'suesskart', 'gnocchi'], p: 'poulet pouletsch lachs weissfisch feta halloumi tofu bratwurst kicher', g: 'rueebli broccoli peperoni zucchetti kuerbis blumenk fenchel lauch cherry aubergine rosenk spargel', n: (p, g, c) => p + ' vom Blech mit ' + und([c].concat(g)), f: 'blech' },
  { id: 'bowl', s: ['joghurt', 'quark', 'skyr', null], c: ['reis', 'couscous', 'bulgur', 'brot'], p: 'poulet thon ei feta rauchlachs huettenk halloumi tofu crevetten kicher linsen lachs', g: 'gurke tomate cherry salat nuessli rueebli peperoni avocado mais randen kabis', n: (p, g, c) => (c === 'Brot' ? 'Salat' : c + '-Bowl') + ' mit ' + und([p].concat(g)) + (c === 'Brot' ? ' und Brot' : ''), f: 'bowl' },
];
const und = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
/* Baut aus Stil, Eiweiss, Beilage und Gemüse ein ganzes Rezept für zwei Portionen */
function koche(S, st, sauce, pk, ck, gk, za) {
  const z = [], s = [], pr = P[pk], ca = C[ck], ge = gk.map(k => G[k]), add = (k, gm, u) => { const kz = K[k]; z.push({ k, n: kz.n, q: u ? gm : kz.u === 'g' ? gm : gm / kz.g, u: u || kz.u, g: u === 'EL' ? gm * (EL[k] || 15) : u === 'TL' ? gm * (EL[k] || 15) / 3 : gm, opt: false }); };
  const rund = (k, x) => { const kz = K[k]; if (kz.u === 'g') return Math.max(10, Math.round(x / 10) * 10); const n = x / kz.g, st = kz.u === 'Dose' || kz.u === 'Stk' ? .5 : kz.u === 'Scheibe' ? 1 : .25; return Math.max(st, Math.round(n / st) * st) * kz.g; };
  add(pk, rund(pk, pr[1] * 2 * za.p)); add(ck, rund(ck, ca[1] * 2 * za.c)); const vt = st.id === 'bowl' ? 260 : 220; let left = vt * 2; gk.forEach((k, i) => { const a = Math.min(hat(S, k), G[k][1] * 2, left / (gk.length - i) * 1.3); add(k, rund(k, a)); left -= a; });
  const da = k => hat(S, k) > (K[k].o === 'b' ? 0 : 10), A = []; if (st.id !== 'bowl' && da('zwiebel')) { add('zwiebel', 80); A.push('@zwiebel'); } else if (st.id !== 'bowl' && da('rotzw')) { add('rotzw', 80); A.push('@rotzw'); } if (da('knobli')) { add('knobli', 8); if (st.id !== 'bowl' && st.id !== 'blech') A.push('@knobli'); } const ing = /asia|curry/.test(st.id) && da('ingwer'); if (ing) { add('ingwer', 10); A.push('@ingwer'); }
  const zeit = { reis: '@reis nach Packung kochen.', risotto: '@risotto nach Packung kochen.', couscous: '@couscous mit gleich viel kochendem Wasser und etwas Salz übergiessen, zugedeckt 6 Minuten quellen lassen.', bulgur: '@bulgur mit doppelt so viel Wasser und etwas Salz nach Packung weich garen.', polenta: '@polenta in vier Mal so viel kochendes Salzwasser einrühren und nach Packung quellen lassen.', kartoffel: '@kartoffel schälen, in 2 cm grosse Würfel schneiden und in Salzwasser 12 Minuten weich kochen.', asianud: '@asianud nach Packung kochen und kalt abspülen.', gnocchi: '@gnocchi in Salzwasser kochen, bis sie oben schwimmen, und abgiessen.', spaetzli: '@spaetzli in einer Pfanne mit wenig Öl 6 Minuten goldbraun braten.', tortilla: '@tortilla kurz vor dem Essen in der trockenen Pfanne erwärmen.', fladen: '@fladen kurz im Ofen oder in der Pfanne erwärmen.', brot: '@brot rösten.' }[ck] || '@' + ck + ' in Salzwasser al dente kochen. Eine Tasse Kochwasser aufheben.';
  let t = 25; const schneid = gk.filter(k => G[k][2]).map(k => '@' + k + ' ' + G[k][2]), warm = '«durch»';
  const gar = pr[5] ? ', bis nichts mehr rosa ist' : '', wo = und(gk.map(k => G[k][0]));
  if (st.id === 'blech') {
    const ofenP = pr[4], T = Math.max(ck === 'gnocchi' ? 20 : 32, ofenP, ...ge.map(x => x[4])), fr = gk.filter(k => G[k][4] >= T - 12), sp = gk.filter(k => G[k][4] < T - 12); add('oel', 2, 'EL'); add('italk', 1, 'TL'); add('paprika', 1, 'TL'); z.push({ k: 'salz', n: 'Salz', q: null, u: '', g: 0 });
    s.push('Ofen auf 210 Grad vorheizen. ' + (ck === 'gnocchi' ? '@gnocchi auf ein Blech geben.' : '@' + ck + ' in 2 cm grosse Stücke schneiden und auf ein Blech geben.') + (schneid.length ? ' ' + schneid.join(', ') + '.' : ''));
    s.push('Mit der Hälfte von @oel, @italk und Salz mischen' + (fr.length ? ', auch ' + und(fr.map(k => G[k][0])) : '') + '. ' + (T - ofenP > 3 ? (T - ofenP) + ' Minuten backen.' : 'Auf dem Blech verteilen.'));
    s.push('@' + pk + (pr[2] ? /^(einschneiden|würzen)$/.test(pr[2]) ? ' ' + pr[2] + ',' : pk === 'poulet' || /fisch|lachs/.test(pk) ? ' ganz lassen,' : ' ' + pr[2] + ',' : '') + ' mit @paprika' + (da('knobli') ? ', gepresstem @knobli' : '') + ' und restlichem Öl einreiben.' + (sp.length ? ' Mit ' + und(sp.map(k => G[k][0])) + ' dazugeben.' : ' Dazugeben.'));
    s.push((Math.min(T, ofenP)) + ' Minuten fertig backen' + gar + '.' + (A.length ? '' : '')); if (A.length) { s[0] += ' ' + A[0] + ' in Spalten schneiden und dazugeben.'; } if (da('zitrone')) { add('zitrone', 40); s.push('Mit Saft von @zitrone beträufeln und servieren.'); } t = T + 12;
  } else if (st.id === 'bowl') {
    if (ck !== 'brot') s.push(zeit + ' Etwas abkühlen lassen.');
    if (pk === 'ei') s.push('@ei 8 Minuten kochen, abschrecken, schälen und halbieren.'); else if (pr[3]) { add('oel', 1, 'EL'); add('paprika', 1, 'TL'); s.push('@' + pk + (pr[2] ? ' ' + pr[2] + ' und' : '') + ' mit @paprika und Salz würzen. In @oel ' + pr[3] + ' Minuten braten' + gar + '.'); } else s.push('@' + pk + (pr[2] ? ' ' + pr[2] : ' bereitstellen') + '.');
    s.push(schneid.map(x => x).join(', ') + '.'); const kn = da('knobli') ? ', gepresstem @knobli' : ''; if (sauce) { add(sauce, rund(sauce, 90)); s.push('@' + sauce + ' mit 1 EL Wasser' + kn + ', Salz und Pfeffer zu einer Sauce rühren.'); } else { if (!z.some(x => x.k === 'oel')) add('oel', 2, 'EL'); add('essig', 2, 'EL'); s.push('@essig mit Olivenöl' + kn + ', Salz und Pfeffer zu einer Sauce rühren.'); if (!s.join().includes('@oel')) s[s.length - 1] = s[s.length - 1].replace('Olivenöl', '@oel'); }
    s.push('Alles anrichten und die Sauce darübergeben.' + (ck === 'brot' ? ' @brot dazu servieren.' : '')); t = 20;
  } else {
    s.push(zeit); add('oel', 1, 'EL'); if (schneid.length || A.length) s.push(schneid.concat(A.length ? [und(A) + ' fein hacken'] : []).join(', ') + '.');
    const lang = Math.max(...ge.map(x => x[3])), spaet = gk.filter(k => G[k][3] <= 3), frueh = gk.filter(k => G[k][3] > 3);
    if (pk === 'ei') s.push('@ei verquirlen, in der Hälfte von @oel 2 Minuten stocken lassen und herausnehmen.'); else if (pr[3]) s.push('@' + pk + (pr[2] ? ' ' + pr[2] + ',' : '') + ' salzen und pfeffern. In @oel ' + pr[3] + ' Minuten braten' + gar + '. Herausnehmen.'); else s.push('@' + pk + (pr[2] ? ' ' + pr[2] : ' bereitstellen') + '.');
    s.push((A.length ? und(A.map(x => K[x.slice(1)].n)) + ' in ' + (pr[3] || pk === 'ei' ? 'derselben Pfanne' : '@oel') + ' 2 Minuten dünsten. ' : '') + (frueh.length ? und(frueh.map(k => G[k][2] ? G[k][0] : '@' + k)) + (A.length || pr[3] || pk === 'ei' ? ' dazugeben und ' : ' in @oel ') + lang + ' Minuten braten.' : ''));
    const spt = spaet.length ? ' ' + und(spaet.map(k => G[k][2] ? G[k][0] : '@' + k)) + ' dazugeben und kurz mitziehen lassen.' : '';
    const kaes = pk === 'mozz' || pk === 'feta', zur = kaes ? '' : (pr[0] === 'Ei' ? 'Ei' : K[pk].n.replace(/ \(.*/, '')) + (pr[3] || pk === 'ei' ? ' wieder' : '') + ' dazugeben und 1 Minute erhitzen. ', ende = kaes ? ' ' + K[pk].n + ' darübergeben.' : '';
    if (st.id === 'asia') { if (sauce === 'teriyaki') { add('teriyaki', 80, null); s.push('@teriyaki dazugeben und 2 Minuten einkochen.' + spt); } else { add('soja', 3, 'EL'); const h = da('honig'); if (h) add('honig', 1, 'TL'); s.push('@soja' + (h ? ' und @honig' : '') + ' mit 3 EL Wasser verrühren, dazugeben und 1 Minute kochen.' + spt); } }
    if (st.id === 'curry') { const pa = da('currypaste'); if (pa) add('currypaste', 30); else add('curry', 1, 'EL'); add(sauce, rund(sauce, sauce === 'joghurt' ? 120 : sauce === 'rahm' ? 100 : 200)); s.push((pa ? '@currypaste' : '@curry') + ' 1 Minute mitrösten. ' + (sauce === 'joghurt' ? '1 dl Wasser dazugeben und 3 Minuten köcheln. Vom Herd nehmen und @joghurt unterrühren.' : '@' + sauce + ' und 1 dl Wasser dazugeben und 5 Minuten köcheln.') + spt); }
    if (st.id === 'rahm') { add(sauce, rund(sauce, sauce === 'frischk' ? 80 : 100)); add('bouillon', 1, 'TL'); const se = da('senf'); if (se) add('senf', 1, 'TL'); s.push('@' + sauce + ', @bouillon' + (se ? ', @senf' : '') + ' und 1 dl Wasser dazugeben, 3 Minuten köcheln.' + spt); }
    if (st.id === 'tomate' || st.id === 'mex') { add(sauce, rund(sauce, sauce === 'salsa' ? 200 : 400)); if (st.id === 'mex') { add('kreuzk', 1, 'TL'); add('paprika', 1, 'TL'); } else add('italk', 1, 'TL'); s.push((st.id === 'mex' ? '@kreuzk und @paprika kurz mitrösten. @' + sauce : '@' + sauce + ' und @italk') + ' dazugeben, salzen und 8 Minuten einkochen.' + spt); t += 5; }
    if (st.id === 'pesto') { add('pesto', 60); s.push('@pesto mit 3 EL Kochwasser verrühren und dazugeben.' + spt); }
    s.push(zur + (ck === 'tortilla' ? 'In die Tortillas füllen.' : /penne|spaghetti|hoernli|nudeln|asianud|gnocchi/.test(ck) ? 'Mit ' + ca[0] + ' mischen und abschmecken.' : 'Abschmecken und mit ' + ca[0] + ' servieren.') + ende); if (ck === 'tortilla') s.push(s.shift());
  }
  if (!s.some(x => x.includes('@oel'))) { const i = z.findIndex(x => x.k === 'oel'); if (i >= 0) z.splice(i, 1); }
  ['salz', 'pfeffer'].forEach(k => { if (!z.some(x => x.k === k)) z.push({ k, n: K[k].n, q: null, u: '', g: 0, opt: false }); });
  let n = st.n(pr[0], ge.map(x => x[0]), ca[0]); if (st.id === 'mex' && ck === 'tortilla') n = 'Tortillas mit ' + und([pr[0]].concat(ge.map(x => x[0]))); if (pk === 'quorn') n = n.replace('Vegi-Geschnetzeltem-', 'Vegi-').replace('Vegi-Geschnetzeltem vom', 'Vegi vom'); if (pk === 'ei') n = n.replace(/^Ei-/, 'Eier-'); if (pk === 'schwein') n = n.replace(/^Geschnetzeltem-/, 'Schweins-');
  return { id: 'g:' + [st.id, sauce || '', pk, ck, gk.join('+')].join(':'), n, t, f: st.f === 'pasta' && /reis|couscous|polenta|bulgur/.test(ck) ? 'reis' : st.f === 'pasta' && /kartoffel/.test(ck) ? 'teller' : st.f === 'wrap' && ck === 'reis' ? 'reis' : st.id === 'curry' && ck === 'fladen' ? 'suppe' : st.f, k: [], p: 2, z, s: s.map(x => x.trim()).filter(x => x.length > 3), gen: 1 };
}
const FAKT = [.65, .8, 1, 1.2, 1.4];
function baukasten(S, ziel, nein) {
  const out = [], geht = k => !nein.has(k) && hat(S, k) > 0;
  for (const st of ST) { const sa = st.s.find(k => k === null || geht(k)); if (sa === undefined) continue; if (st.id === 'curry' && !geht('curry') && !geht('currypaste')) continue;
    const ps = st.p.split(' ').filter(k => geht(k) && hat(S, k) >= P[k][1] * 2 * .6); const cs = st.c.filter(k => geht(k) && hat(S, k) >= C[k][1] * 2 * .6).slice(0, 2);
    const gs = st.g.split(' ').filter(k => geht(k) && hat(S, k) >= 60).sort((a, b) => (bald(S, a) == null ? 99 : bald(S, a)) - (bald(S, b) == null ? 99 : bald(S, b)) || hat(S, b) - hat(S, a)); const g1 = gs.filter((k, i) => !(k === 'tomate' && gs.includes('cherry'))).slice(0, st.id === 'bowl' ? 3 : 2); if (!g1.length || !cs.length) continue;
    for (const pk of ps) for (const ck of cs) { let best = null; for (const a of FAKT) for (const c of FAKT) { if (hat(S, pk) < P[pk][1] * 2 * a * .95 && a > .65) continue; if (hat(S, ck) < C[ck][1] * 2 * c * .95 && c > .65) continue; const r = koche(S, st, sa, pk, ck, g1, { p: a, c }), w = wert(r), e = Math.abs(w[0] - ziel.kcal) / ziel.kcal * 1.2 + Math.max(0, ziel.p - w[1]) / Math.max(20, ziel.p) + Math.abs(a - 1) * .06 + Math.abs(c - 1) * .06; if (!best || e < best.e) best = { e, r }; } if (best) out.push(best.r); }
  } return out;
}
/* Heute noch offen → Ziel fürs Znacht, nie unter 400 und nie über 1200 kcal */
function offen(S) { const t = S.tag && S.tag.d === heute() ? S.tag : { kcal: 0, p: 0, src: null }, z = S.ziel, r = { kcal: Math.round(z.kcal - t.kcal), p: Math.round(z.p - t.p), kh: null, bekannt: !!t.src }; r.morgen = S.gek === heute(); r.znacht = r.bekannt && !r.morgen ? { kcal: Math.max(400, Math.min(1200, r.kcal)), p: Math.max(15, Math.min(90, r.p)) } : { kcal: Math.round(z.kcal * .42), p: Math.round(z.p * .42) }; return r; }
const PLUS = [['quark', 250, 'Magerquark'], ['skyr', 170, 'Skyr'], ['huettenk', 200, 'Hüttenkäse'], ['ei', 110, null], ['joghurt', 180, 'Naturjoghurt'], ['proteinp', 30, 'Proteinpulver'], ['milch', 300, null], ['thon', 140, null]];
function vorschlag(S, o) {
  o = o || {}; const of = offen(S), ziel = of.znacht, nein = new Set(S.nein || []), L = [], gs = geschmack(S); const alle = [...S.rez, ...g.REZ];
  const jit = s => { let h = o.seed || 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return ((h >>> 0) % 1000) / 1000; };
  const bew = (r, basis) => {
    if (nieR(S, r) || r.z.some(z => z.k && nein.has(z.k) && !z.opt)) return; if (o.zeit && r.t > o.zeit) return; if (o.vegi && !vegi(r)) return; if ((r.k || []).includes('suess')) return;
    let w = wert(r), f = 1; if (!r.gen) f = Math.max(.7, Math.min(1.4, ziel.kcal / Math.max(150, w[0]))); f = Math.round(f * 20) / 20; const fak = f * (o.p || 2) / (r.p || 2), c = pruef(S, r, fak); if (o.da === 0 && c.fehlt.length) return; if (o.da === 1 && c.fehlt.length > 1) return;
    w = wert(r, c).map(x => x * f); const why = []; let s = basis - 30 * c.fehlt.length - 3 * Object.keys(c.sub).length; const eilt = [];
    r.z.forEach((z, i) => { const e = ersetzt(z, c.sub); if (!e.k || !/da|statt/.test(c.z[i].st)) return; const b = bald(S, e.k); if (b != null && b <= 3) eilt.push([e.k, b]); }); s += Math.min(38, eilt.reduce((a, x) => a + (x[1] <= 1 ? 20 : 11), 0));
    s -= 26 * Math.min(1, Math.abs(w[0] - ziel.kcal) / ziel.kcal) + 26 * Math.max(0, ziel.p - w[1]) / Math.max(20, ziel.p); const h = S.hist.find(x => x.id === r.id || x.n === r.n), alt = h ? -tage(h.d) : 99; if (Object.keys(c.sub).some(k => P[k])) s -= 12; if (alt < 3) s -= 60; else if (alt < 8) s -= 22; if (S.fav[r.id]) s += 8; if (r.eigen) s += 6; if (S.note && (S.note[r.id] || {}).n > 1) s += 8; s += 9 * (gs.h[haupt(r)] || 0) + 7 * (gs.u[r.ku] || 0) + jit(r.id) * 5;
    L.push({ r, f, p: o.p || 2, chk: c, w, s, eilt });
  };
  alle.forEach(r => bew(r, 100)); baukasten(S, ziel, nein).forEach(r => bew(r, 86));
  L.sort((a, b) => b.s - a.s); const out = [], hz = {}, stil = {}; for (const x of L) { const m = x.r.z.find(z => z.k && P[z.k]) || x.r.z[0], key = (m && m.k) || x.r.id, sg = x.r.gen ? x.r.id.split(':').slice(1, 4).join() : ''; if ((hz[key] || 0) >= 3 && L.length > 12 && out.length < 12) continue; if (sg) { if (stil[sg]) continue; stil[sg] = 1; } hz[key] = (hz[key] || 0) + 1; out.push(x); if (out.length >= 40) break; }
  return out;
}
/* Titel, der auch stimmt, wenn das Fleisch ersetzt wurde */
const titel = (r, c) => { const h = c && (r.z.find(z => FLEISCH.has(z.k) && !z.opt && !/^(fischs|austern|speck|chorizo)$/.test(z.k)) || r.z.find(z => z.k && P[z.k] && !z.opt)), k = h && c.sub[h.k] && P[c.sub[h.k]] ? h.k : null; return k ? r.n + ' (mit ' + P[c.sub[k]][0] + ')' : r.n; };
const FISCH = new Set('lachs rauchlachs weissfisch crevetten thon fischst tintenf sardell'.split(' '));
const FLEISCH = new Set('poulet pouletsch pouleth lamm ente hack rind steak schwein speck schinken cervelat bratwurst wienerli chorizo buendner fischs austern'.split(' ').concat([...FISCH]));
const fisch = r => r.z.some(z => z.k && FISCH.has(z.k) && !z.opt);
const vegi = r => !r.z.some(z => z.k && FLEISCH.has(z.k) && !z.opt);
/* Was noch dazu passt, damit das Ziel erreicht wird */
function dazu(S, w) { const of = offen(S), z = of.znacht, dp = z.p - w[1], dk = z.kcal - w[0], nein = new Set(S.nein || []); if (dp > 9) for (const [k, gm] of PLUS) { if (nein.has(k)) continue; const h = hat(S, k), kz = K[k], v = kz.v; if (h < gm * .5) continue; const st = kz.u === 'g' ? 50 : kz.u === 'l' ? 100 : kz.g, x = Math.min(h, gm, Math.max(1, Math.ceil(dp / v[1] * 100 / st - .3)) * st); if (v[0] * x / 100 > Math.max(110, dk + 70)) continue; return { k, g: x, t: text({ k, n: kz.n, q: kz.u === 'g' ? x : x / kz.g, u: kz.u }), kcal: Math.round(v[0] * x / 100), p: Math.round(v[1] * x / 100) }; } if (dk > 180) for (const [k, gm] of [['brot', 90], ['banane', 120], ['nuesse', 30], ['apfel', 150]]) { if (nein.has(k) || hat(S, k) < gm * .9) continue; const v = K[k].v, kz = K[k]; return { k, g: gm, t: text({ k, n: kz.n, q: kz.u === 'g' ? gm : gm / kz.g, u: kz.u }), kcal: Math.round(v[0] * gm / 100), p: Math.round(v[1] * gm / 100) }; } return null; }

/* ---------- Einkaufszettel ---------- */
const kaufMenge = i => i.u === 'g' ? Math.max(i.k ? form(i.k, i.o).pk : 200, i.min - i.q) : Math.max(1, Math.ceil(i.min - zahl(i)), i.k && PACK[i.k] && i.u !== 'dl' ? (i.min > 1 ? 1 : 1) : 1) * (i.u === 'dl' ? 2 : 1);
function abgleich(S) { // hält «immer zu Hause» und den Zettel gleich, gibt neu Dazugekommenes zurück
  const neu = []; S.v.forEach(i => { const e = S.z.find(x => x.vid === i.id); if (knapp(i, S.v)) { if (!e && !(i.pause)) { S.z.push({ id: festId(S.z, 'a-' + i.id), vid: i.id, k: i.k, n: i.n, q: kaufMenge(i), u: i.u, g: i.g, o: i.o, src: 'auto', st: 0 }); neu.push(i); } } else { if (e && e.src === 'auto') S.z.splice(S.z.indexOf(e), 1); i.pause = 0; } });
  Object.keys(K).forEach(k => { if (K[k].o !== 'b') return; const e = S.z.find(x => x.k === k && x.src === 'basis'); if (S.b[k] === 0 && !e && !(S.bp || {})[k]) S.z.push({ id: festId(S.z, 'b-' + k), k, n: K[k].n, q: 1, u: '-', o: 'b', src: 'basis', st: 0 }); if (S.b[k] !== 0 && e) S.z.splice(S.z.indexOf(e), 1); }); S.z = S.z.filter(x => !x.vid || S.v.some(i => i.id === x.vid)); return neu;
}
const ortVon = (S, k, n) => (S.ort || {})[nk(k, n)] || (k ? K[k].o : 'v');
function aufZettel(S, z, von, o) { // Rezeptzutat, die fehlt. o: tiefgekühlt oder als Konserve, sonst wie gemerkt
  const kz = z.k && K[z.k]; if (kz && kz.o === 'b') { S.b[z.k] = 0; delete (S.bp || {})[z.k]; return; } const e = S.z.find(x => (z.k ? x.k === z.k : fold(x.n) === fold(z.n)) && x.st < 2); o = o || (e && e.o) || ortVon(S, z.k, z.n); const f = kz && form(z.k, o);
  let q = kz ? f.u === 'g' ? Math.ceil(z.g / 10) * 10 : Math.ceil(z.g / f.g - .15) || 1 : z.q || 1; if (f && f.u === 'g' && (o === 'g' || z.pack)) q = Math.max(q, f.pk); if (z.k === 'knobli') q = Math.max(10, Math.ceil(q / 10) * 10); if (z.k === 'rahm') q = Math.max(2, q); if (z.k === 'milch') q = 1; if (z.k === 'ei') q = Math.max(6, q); if (z.k === 'toast') q = 20; if (PACK[z.k] && /^(tortilla|burgerbr|fladen|nori|reispap)$/.test(z.k)) q = PACK[z.k] * Math.max(1, Math.ceil(q / PACK[z.k] - .1));
  if (e) { if (e.u === (f ? f.u : e.u)) e.q = Math.max(e.q, q); if ((e.nn || '') !== (z.nn || '')) delete e.nn; if (von && !(e.von || '').includes(von)) e.von = e.von ? e.von + ', ' + von : von; e.st = 0; return e; } const n = { id: neuId(), k: z.k || null, n: kz ? kz.n : z.n, q, u: kz ? f.u : z.u || 'Stk', g: kz ? f.g : null, o, src: 'rez', von, st: 0 }; if (z.nn) n.nn = z.nn; S.z.push(n); return n;
}
const NURTK = new Set('crevetten fischst gemuesetk pommes edamame'.split(' '));
function kaufText(x) { const ap = x.k && alsPack(x, 1); if (ap) return ap.replace(/ × (.*)/, (m, g) => { const P_ = pack(x.k, x.n), n = parseInt(ap); return ' ' + (n > 1 ? VIEL[P_.u] || P_.u : P_.u) + ' ' + x.n + ' (' + g + ')'; }); const tk = x.o === 'g' && !NURTK.has(x.k) && !/tiefgek/i.test(x.n) ? ' tiefgekühlt' : ''; if (x.u === '-') return x.n; if (x.k === 'knobli') return Math.max(1, Math.round(x.q / 10)) + ' Knolle Knoblauch'; if (x.k === 'toast' || x.k === 'brot') return '1 ' + K[x.k].n; if (x.k === 'nori' || x.k === 'reispap') return '1 Pack ' + K[x.k].n; if (x.k === 'ei') return (x.q <= 6 ? 6 : 10) + ' Eier'; const t = text(x, 1); return (x.u === 'Stk' && !x.k ? (x.q === 1 ? '' : br(x.q) + ' ') + x.n : t) + tk; }

/* ---------- Kauf-Ideen, Lager-Tipps, Koch-Tipp ---------- */
const GEM = new Set('okra sauerkr rueebli peperoni zucchetti aubergine tomate cherry gurke broccoli blumenk lauch sellerie spinat salat nuessli kabis champ fenchel kuerbis randen bohnen mais erbsen gemuesetk zwiebel rotzw fruehzw pelati tomsauce pakchoi radies rosenk spargel sprossen kimchi edamame'.split(' '));
const gemuese = r => r.z.reduce((s, z) => s + (z.k && GEM.has(z.k) && !z.opt ? z.g : 0), 0) / (r.p || 2);
const alleR = S => (S.rez || []).concat(g.REZ), nieR = (S, r) => !!(S.note && S.note[r.id] && S.note[r.id].n < 0), magNicht = S => { const n = new Set(S.nein || []); return r => nieR(S, r) || r.z.some(z => z.k && n.has(z.k) && !z.opt); };
/* Welche Gerichte fehlt nur wenig? → [{ r, f: [Zutaten] }] */
function offenR(S, p) { const x = magNicht(S), out = [], da = []; alleR(S).forEach(r => { if (x(r)) return; const c = pruef(S, r, p / (r.p || 2)); if (!c.fehlt.length) { da.push(r); return; } if (c.fehlt.some(z => !z.k)) return; const f = [...new Set(c.fehlt.map(z => z.k))]; out.push({ r, f, z: c.fehlt }); }); return { da, out }; }
const TIEF = 'poulet pouleth hack rind schwein lachs weissfisch crevetten spinat broccoli bohnen gemuesetk beerentk edamame rosenk tortilla brot fladen marroni reibk butter'.split(' ');
const ideenText = L => L.length > 1 ? 'gehen ' + L.length + ' Gerichte mehr' : 'geht 1 Gericht mehr';
/* Kleine Einkäufe, die am meisten Gerichte möglich machen: einzelne Zutaten und Gruppen bis vier */
function ideen(S, p, max) {
  p = p || 2; const { da, out } = offenR(S, p), kand = out.filter(x => x.f.length <= 4), n1 = {}; kand.forEach(x => x.f.forEach(y => { n1[y] = (n1[y] || 0) + 1 / x.f.length; }));
  const ks = Object.keys(n1).sort((a, b) => n1[b] - n1[a]).slice(0, 60), nr = {}; ks.forEach((k, i) => { nr[k] = i; }); const F = kand.filter(x => x.f.every(k => k in nr)).map(x => [x.f.map(k => nr[k]), x.r, Math.min(60, wert(x.r)[1])]), an = new Uint8Array(ks.length);
  const hol = a => { a.forEach(i => { an[i] = 1; }); const o = []; for (const f of F) { let ok = 1; for (const i of f[0]) if (!an[i]) { ok = 0; break; } if (ok) o.push(f); } a.forEach(i => { an[i] = 0; }); return o; };
  const L = [], nim = (a, vorher) => { const r = hol(a); if (r.length > (vorher || 0)) L.push({ i: a, r, n: r.length }); return r.length; }; const e1 = ks.map((_, i) => nim([i])), pa = [];
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const n = nim([i, j], e1[i] + e1[j] > 0 ? Math.max(e1[i], e1[j]) : 0); if (n) pa.push([[i, j], n]); }
  const weiter = (P, z) => { const o = [], s = new Set(); P.sort((a, b) => b[1] - a[1]).slice(0, z).forEach(([a, n0]) => ks.forEach((_, c) => { if (a.includes(c)) return; const b = a.concat(c).sort((x, y) => x - y), k = b.join(); if (s.has(k)) return; s.add(k); const n = nim(b, n0); if (n > n0) o.push([b, n]); })); return o; }; weiter(weiter(pa, 25), 12);
  // jede Zutat einer Gruppe muss etwas beitragen
  let P = L.filter(x => x.i.length === 1 || x.i.every(y => hol(x.i.filter(z => z !== y)).length < x.n)); const weg = new Set(), wahl = [], gen = {};
  while (wahl.length < (max || 7)) { let b = null, bs = 0; for (const x of P) { const neuR = x.r.filter(r => !weg.has(r[1].id)).length; if (!neuR || (wahl.length && neuR < x.n * .5)) continue; const s = (neuR + .25 * x.r.reduce((a, r) => a + r[2], 0) / x.n / 50) / Math.pow(x.i.length, .8) / (1 + x.i.reduce((a, i) => a + (gen[i] || 0), 0) * .6); if (s > bs) { bs = s; b = x; } } if (!b) break; wahl.push(b); b.r.forEach(r => weg.add(r[1].id)); b.i.forEach(i => { gen[i] = (gen[i] || 0) + 1; }); P = P.filter(x => x !== b); }
  let W = wahl.map(x => ({ k: x.i.map(i => ks[i]), r: x.r.sort((a, b) => b[2] - a[2]).map(r => r[1]) })).sort((a, b) => b.r.length - a.r.length || a.k.length - b.k.length); W = W.filter(x => !W.some(y => y !== x && y.k.length > x.k.length && x.k.every(k => y.k.includes(k)))); const eins = W.filter(x => x.r.length < 2); if (W.length - eins.length >= 2) W = W.filter(x => x.r.length > 1).concat(eins.filter(x => x.k.length < 3).slice(0, 2)); if (W.length < 4) out.filter(x => x.f.length <= 6 && !(x.r.k || []).includes('suess') && !W.some(w => w.r.includes(x.r))).sort((a, b) => a.f.length - b.f.length || wert(b.r)[1] - wert(a.r)[1]).slice(0, 4 - W.length).forEach(x => W.push({ k: x.f, r: [x.r] })); return { da: da.length, L: W };
}
/* Wie viel man von einer Zutat für diese Gerichte höchstens braucht */
const brauch = (S, k, L, p) => L.reduce((m, r) => Math.max(m, r.z.reduce((s, z) => s + (z.k === k ? z.g : 0), 0) * p / (r.p || 2)), 0);
/* Was sich gut lagern lässt, sortiert danach, wie viele Gerichte es mit dem jetzigen Vorrat zusätzlich möglich macht */
function lager(S, p) {
  p = p || 2; const { out } = offenR(S, p), al = alleR(S), nein = new Set(S.nein || []), L = [];
  Object.values(K).forEach(z => { if (z.o === 'b' || nein.has(z.id)) return; const o = (S.ort || {})[z.id] || (z.o === 'v' && (z.t >= 180 || DOSE[z.id] || z.abt === 'Gemüse' && z.t >= 14) ? 'v' : TIEF.includes(z.id) ? 'g' : null); if (!o || o === 'k') return; const mit = al.filter(r => r.z.some(x => x.k === z.id && !x.opt)); if (!mit.length) return; const r = out.filter(x => x.f.length === 1 && x.f[0] === z.id).map(x => x.r), bald = out.filter(x => x.f.length === 2 && x.f.includes(z.id)).length; const da = hat(S, z.id); if (da > 0 && !r.length) return; L.push({ k: z.id, o, r, bald, mit: mit.length, da, tage: o === 'g' ? z.tg || 90 : DOSE[z.id] || z.u === 'Dose' ? 730 : z.t }); });
  return L.sort((a, b) => b.r.length - a.r.length || b.bald - a.bald || b.mit - a.mit);
}
const FETTW = new Set('ente fondue mascarp speck cervelat bratwurst wienerli chorizo pommes fischst'.split(' '));
/* Gesund heisst hier: viel Protein, viel Gemüse, wenig Fett, keine Wurst, normale Kalorien */
function gesund(r) { if (r.f === 'suess' || (r.k || []).includes('fruehstueck') || r.z.some(z => FETTW.has(z.k) && !z.opt && z.g > 60)) return null; const w = wert(r), v = gemuese(r); if (w[1] < 33 || v < 140 || w[0] < 280 || w[0] > 820 || w[3] * 9 / w[0] > .4 || w[1] * 4 / w[0] < .24) return null; return { w, v }; }
function kochTipp(S, d, weg, p) { // jeden Tag einer. Welcher, hängt vom Datum, vom Vorrat und von den offenen Kalorien ab
  const ziel = offen(S).znacht, x = magNicht(S), nicht = new Set(weg || []), L = [], gs = geschmack(S); const jit = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  alleR(S).forEach(r => { if (nicht.has(r.id) || x(r)) return; const g0 = gesund(r); if (!g0) return; const h = S.hist.find(y => y.id === r.id), alt = h ? Math.round((new Date(d + 'T12:00:00') - new Date(h.d + 'T12:00:00')) / 864e5) : 99; if (alt < 5) return; const c0 = pruef(S, r, (p || 2) / (r.p || 2)), w0 = wert(r, c0), f = Math.round(Math.max(.7, Math.min(1.4, ziel.kcal / w0[0])) * 20) / 20, c = pruef(S, r, f * (p || 2) / (r.p || 2)), w = wert(r, c).map(y => y * f), v = g0.v * f; if (w[3] * 9 / w[0] > .42) return; const s = 100 - 70 * Math.abs(w[0] - ziel.kcal) / ziel.kcal - 35 * Math.max(0, ziel.p - w[1]) / Math.max(20, ziel.p) + Math.min(22, v / 16) + Math.min(14, (w[1] * 400 / w[0] - 24) * .7) - Math.min(18, c.fehlt.length * 4) - Object.keys(c.sub).filter(k => P[k]).length * 8 + (S.fav[r.id] ? 5 : 0) + 8 * (gs.h[haupt(r)] || 0) + 6 * (gs.u[r.ku] || 0) + jit(d + r.id) * 26; L.push({ r, f, w, v, c, s }); });
  L.sort((a, b) => b.s - a.s); return L[0] || null;
}

/* Das wichtigste Eiweiss eines Gerichts. Ähnliches zählt als gleich, damit es abwechselt */
const haupt = r => { const z = r.z.filter(z => z.k && P[z.k] && !z.opt).sort((a, b) => b.g - a.g)[0]; return z ? z.k.replace(/^pouletsch$|^pouleth$/, 'poulet').replace(/^hack$|^steak$/, 'rind') : ''; };
/* Was jemand mag: aus Bewertungen, Favoriten und dem, was oft gekocht wird. Werte zwischen -1 und 1 pro Eiweiss und Küche */
function geschmack(S) { const h = {}, u = {}, t = (id, w) => { const r = (S.rez || []).find(x => x.id === id) || BUCH[id]; if (!r) return; const a = haupt(r); if (a) h[a] = (h[a] || 0) + w; if (r.ku && r.ku !== 'alltag') u[r.ku] = (u[r.ku] || 0) + w; }; Object.keys(S.note || {}).forEach(id => t(id, { 2: 2, 1: .6, '-1': -1.6 }[S.note[id].n] || 0)); Object.keys(S.fav || {}).forEach(id => t(id, 1)); (S.hist || []).slice(0, 40).forEach(x => t(x.id, .25)); [h, u].forEach(o => Object.keys(o).forEach(k => { o[k] = Math.tanh(o[k] / 3); })); return { h, u }; }
/* Wie gut ein Gericht zu Ziel, Vorrat und Geschmack passt. o: { p, tag, saat, frei: auch was sonst nicht vorgeschlagen würde } */
function planNote(S, r, o, m) {
  if (m.nicht(r) || suess(r) || r.auto || !o.frei && r.t > 75) return null; const ge = gesund(r); if (!o.frei && !ge && !(r.eigen || S.fav[r.id] || m.note[r.id] > 1)) return null; const h = S.hist.find(y => y.id === r.id), alt = h ? -tage(h.d) + (o.tag || 0) : 99; if (!o.frei && alt < 6) return null; const g0 = (o.p || 2) / (r.p || 2), w0 = wert(r, pruef(S, r, g0)); if (!(w0[0] > 150)) return null; const f = Math.round(Math.max(.7, Math.min(1.4, m.ziel.kcal / w0[0])) * 20) / 20, c = pruef(S, r, f * g0), w = wert(r, c).map(y => y * f), a = haupt(r); let eilt = 0; r.z.forEach((z, i) => { const e = ersetzt(z, c.sub); if (!e.k || !/da|statt|knapp/.test(c.z[i].st)) return; const d = bald(S, e.k); if (d != null && d >= (o.tag || 0) - 1 && d <= (o.tag || 0) + 3) eilt += d <= (o.tag || 0) + 1 ? 14 : 7; });
  return { r, f, c, w, m: a, s: 100 - 60 * Math.abs(w[0] - m.ziel.kcal) / m.ziel.kcal - 35 * Math.max(0, m.ziel.p - w[1]) / Math.max(20, m.ziel.p) + Math.min(18, gemuese(r) * f / 18) - Math.min(o.tag ? 28 : 50, c.fehlt.length * (o.tag ? 5 : 11)) + Math.min(30, eilt) - Object.keys(c.sub).filter(k => P[k]).length * 8 + (S.fav[r.id] ? 9 : 0) + (m.note[r.id] > 1 ? 9 : 0) + (r.eigen ? 7 : 0) + 11 * (m.g.h[a] || 0) + 9 * (m.g.u[r.ku] || 0) - (r.t > 45 ? 8 : 0) - (alt < 14 ? 8 : 0) - (ge ? 0 : 6) + m.jit(o.saat + r.id) * 20 };
}
const planMass = S => ({ ziel: offen(S).znacht, nicht: magNicht(S), g: geschmack(S), note: Object.fromEntries(Object.keys(S.note || {}).map(k => [k, S.note[k].n])), jit: s => { let h = 11; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; } });
/* Das nächste Gericht für den Wochenplan. S ist der Vorrat, wie er an diesem Tag etwa aussieht. o: { p, tag, nach: schon geplant, vor: das Gericht davor, weg: Kennungen, saat } */
function planWahl(S, o) {
  const m = planMass(S), weg = new Set(o.weg), H = o.nach.map(haupt), v = o.vor && haupt(o.vor); let b = null;
  alleR(S).forEach(r => { if (weg.has(r.id)) return; const x = planNote(S, r, o, m); if (!x) return; x.s -= (x.m && H.includes(x.m) ? 16 : 0) + (x.m && v === x.m ? 14 : 0) + (r.ku !== 'alltag' && o.nach.some(y => y.ku === r.ku) ? 8 : 0) + (o.vor && o.vor.f === r.f ? 7 : 0); if (!b || x.s > b.s) b = x; }); return b;
}
/* Viele Gerichte zum Auswählen, gut gemischt. o: { p, n, frei, fn: Filter, weg: Kennungen, saat, ord: eigene Reihenfolge } */
function planListe(S, o) {
  const m = planMass(S), weg = new Set(o.weg || []), L = []; alleR(S).forEach(r => { if (weg.has(r.id)) return; const x = planNote(S, r, Object.assign({ tag: 1 }, o), m); if (x && (!o.fn || o.fn(x))) L.push(x); }); if (o.ord) return L.sort((a, b) => o.ord(a) - o.ord(b)).slice(0, o.n); L.sort((a, b) => b.s - a.s); const K_ = L.slice(0, Math.max(120, o.n * 4)), out = [], z = {}; while (out.length < o.n && K_.length) { let b = 0, bs = -1e9; K_.forEach((x, i) => { const s = x.s - 9 * (z[x.m || '-'] || 0) - (x.r.ku === 'alltag' ? 3 : 7) * (z['u' + x.r.ku] || 0) - 3 * (z['f' + x.r.f] || 0); if (s > bs) { bs = s; b = i; } }); const x = K_.splice(b, 1)[0]; out.push(x); [x.m || '-', 'u' + x.r.ku, 'f' + x.r.f].forEach(k => { z[k] = (z[k] || 0) + 1; }); } return out;
}

/* ---------- Umzug von Version 1 ---------- */
function umzug(o) { // tiefgekühlter Spinat ist jetzt einfach Spinat im Gefrierfach, Namen ohne «(tiefgekühlt)»
  if (!o || o.v2) return o; const na = x => { if (!x) return; if (x.k === 'spinattk') x.k = 'spinat'; if (x.k && K[x.k] && /\(tiefgekühlt\)$/.test(x.n || '')) x.n = K[x.k].n; }; (o.v || []).forEach(na); (o.z || []).forEach(na); (o.rez || []).forEach(r => (r.z || []).forEach(na)); if (Array.isArray(o.nein)) o.nein = [...new Set(o.nein.map(k => k === 'spinattk' ? 'spinat' : k))];
  if (Array.isArray(o.v)) { const V = []; o.v.forEach(i => { const e = i.k === 'spinat' && !i.rest && V.find(x => x.k === i.k && x.o === i.o && x.u === i.u && !x.rest); if (!e) { V.push(i); return; } e.q += i.q; e.min = Math.max(e.min || 0, i.min || 0); if (i.exp && (!e.exp || i.exp < e.exp)) e.exp = i.exp; (o.z || []).forEach(z => { if (z.vid === i.id) z.vid = e.id; }); }); o.v = V; const s = new Set(); if (o.z) o.z = o.z.filter(z => !z.vid || !s.has(z.vid) && s.add(z.vid)); } o.v2 = 1; return o;
}

/* ---------- Eigene Gerichte einlesen ---------- */
function zutat(t) { // Zeile eines eigenen Rezepts, unbekannte Sachen bekommen Werte aus der grossen Datenbank
  t = String(t).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim(); const m = menge(t), k = finde(m.rest), kz = k && K[k]; if (!m.rest) return null; const name = m.rest.replace(/^\s*(?:von|vom)\s+/i, ''); let o;
  if (kz) { let q = m.q, u = m.u, g0; if (q == null) o = { k, n: kz.n, q: null, u: '', g: 0 }; else { if (GEW[u]) g0 = q * GEW[u]; else if (u === 'EL' || u === 'TL') g0 = q * (EL[k] || 15) / (u === 'TL' ? 3 : 1); else if (u === 'Prise') { o = { k, n: kz.n, q: null, u: '', g: 0 }; } else g0 = q * (m.je || (kz.u === 'l' || kz.u === 'dl' ? kz.g * (PACK[k] || .25) : kz.g)); if (!o) o = u === 'EL' || u === 'TL' ? { k, n: kz.n, q, u, g: g0 } : u === 'dl' ? { k, n: kz.n, q, u, g: g0 } : { k, n: kz.n, q: kz.u === 'g' ? g0 : g0 / kz.g, u: kz.u, g: g0 }; } if (fold(name) !== fold(kz.n) && fold(name).length > fold(kz.n).length + 4) o.note = name; }
  else { const h = NW && NW.search(name, 1)[0]; let g0 = GEW[m.u] ? (m.q || 1) * GEW[m.u] : m.u === 'EL' ? (m.q || 1) * 15 : m.u === 'TL' ? (m.q || 1) * 5 : m.q == null ? 0 : m.q * (m.je || (h ? (h.u && h.u.st) || h.p || 80 : 0)); o = { k: null, n: name[0].toUpperCase() + name.slice(1), q: GEW[m.u] && !/dl|EL|TL/.test(m.u) ? g0 : m.q, u: GEW[m.u] && !/dl/.test(m.u) ? 'g' : m.u || (m.q == null ? '' : 'Stk'), g: g0 }; if (h && h.s > 5) { o.v = ausV(h.v); o.wie = h.label; } }
  if (/optional|nach belieben|evtl|zum garnieren/i.test(t)) o.opt = true; o.raw = t; return o;
}
const dauer = s => { const m = String(s || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/); return m ? (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const rein0 = s => { const d = typeof document !== 'undefined' && document.createElement('textarea'); s = String(s).replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').replace(/<[^>]+>/g, ''); if (d) { d.innerHTML = s; s = d.value; } return s.replace(/[ \t]+/g, ' ').trim(); };
function ausSeite(html, url) { // schema.org/Recipe, das fast jede Rezeptseite für Suchmaschinen mitliefert
  let best = null; const gut = r => [].concat(r.recipeIngredient || r.ingredients || []).length, lauf = (x, t) => { if (!x || t > 8 || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(y => lauf(y, t + 1)); return; } if ([].concat(x['@type'] || []).join().includes('Recipe') && gut(x) && (!best || gut(x) > gut(best))) best = x; for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item', 'hasPart']) if (x[k]) lauf(x[k], t + 1); };
  String(html).replace(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi, (_, j) => { for (const v of [j, j.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')]) try { lauf(JSON.parse(v.trim()), 0); break; } catch (e) {} return ''; }); if (!best) return null;
  const st = []; const li = x => { if (!x) return; if (typeof x === 'string') { rein0(x).split(/\n+/).forEach(y => y.trim() && st.push(y.trim())); return; } if (Array.isArray(x)) { x.forEach(li); return; } if (x.itemListElement) li(x.itemListElement); else li(x.text || x.name); }; li(best.recipeInstructions); const y = String([].concat(best.recipeYield || [])[0] || '').match(/\d+/);
  return { n: rein0(best.name || 'Neues Gericht'), t: dauer(best.totalTime) || dauer(best.prepTime) + dauer(best.cookTime) || 30, p: Math.min(20, Math.max(1, y ? +y[0] : 4)), z: [].concat(best.recipeIngredient || best.ingredients).map(x => zutat(rein0(x))).filter(Boolean), s: st, url };
}
function ausText(t) { // freier Text: Titel, dann Zeilen mit Mengen, dann Schritte
  const L = String(t).split(/\n+/).map(x => x.replace(/^[\s\-–•*]+/, '').trim()).filter(Boolean), z = [], s = []; let n = '', teil = 0, p = 2, min = 30;
  for (const l of L) { if (/^zutaten/i.test(l)) { teil = 1; const q = l.match(/(\d+)\s*(?:port|pers)/i); if (q) p = +q[1]; continue; } if (/^(zubereitung|anleitung|schritte|so geht)/i.test(l)) { teil = 2; continue; } const pe = l.match(/^(?:für\s*)?(\d+)\s*(?:portionen|personen)\b/i); if (pe) { p = +pe[1]; continue; } const mi = l.match(/^(?:zeit|dauer)?\D{0,12}(\d+)\s*min\w*\.?$/i); if (mi) { min = +mi[1]; continue; } if (!n && teil === 0) { n = l; continue; } const x = l.replace(/^\d+[.)]\s+/, ''); if (teil === 2 || (teil !== 1 && (l.length > 60 || /[.!]$/.test(l) || /^\d+[.)]\s/.test(l)))) s.push(x); else { const y = zutat(l); if (y) z.push(y); } }
  return { n: n || 'Neues Gericht', t: min, p, z, s };
}
/* ---------- Gegessenes: Vorrat und Gerichte ---------- */
/* Gegart gewogen → so viel roh. Trockenes nimmt Wasser auf, Fleisch verliert welches */
const ROH = { quinoa: .38, buchw: .38, griess: .2, lamm: 1.35, ente: 1.3, tintenf: 1.2, reis: .37, risotto: .35, couscous: .42, bulgur: .4, polenta: .25, gerste: .35, linsenrot: .4, poulet: 1.33, pouletsch: 1.3, pouleth: 1.33, hack: 1.35, rind: 1.35, steak: 1.3, schwein: 1.35, lachs: 1.2, weissfisch: 1.25, crevetten: 1.2, spinat: 1.2, champ: 1.3 }; ['spaghetti', 'penne', 'hoernli', 'nudeln', 'asianud', 'lasagne'].forEach(k => { ROH[k] = .45; });
const GAR = new Set('gebraten gebratene gebratener gebratenes gedampft gedampfter gedampfte gegrillt gegrillte gegrillter gebacken gebackene gebackener gekochtes gerostet gerostete warm warme kalt kalte roh rohe rohes pochiert gegart gegarte gedunstet gedunstete ruhr'.split(' '));
/* Zutat nur dann, wenn der ganze Text sie meint: «Poulet gebraten» ja, «Poulet-Curry» nein */
function fest(t) { const w = fold(String(t).replace(/\([^)]*\)/g, ' ')).split(' ').filter(x => x && !FUELL.has(x) && !GAR.has(x) && !/^\d+$/.test(x)); if (!w.length || w.length > 3) return null; const h = w.join(' '); for (const x of stamm(h)) if (IDX[x]) return IDX[x]; if (w.length === 2) for (const x of stamm(w.join(''))) if (IDX[x]) return IDX[x]; return null; }
const kurzN = k => (P[k] || G[k] || C[k] || [K[k].n.replace(/ \(.*/, '')])[0], istC = k => !!C[k] || /^(lasagne|tortellini|roesti|kartoffelst|pommes|toast|burgerbr|haferfl)$/.test(k);
/* Aus dem, was zusammen gegessen wurde, wird ein Gericht: L = [{ k, g }] roh in Gramm */
function gerichtAus(L) {
  const m = {}; L.forEach(x => { m[x.k] = (m[x.k] || 0) + x.g; }); const ks = Object.keys(m).filter(k => K[k] && K[k].o !== 'b' && m[k] >= 5); if (ks.length < 2) return null;
  const nach = (a, b) => m[b] - m[a], pr = ks.filter(k => P[k]).sort(nach), be = ks.filter(k => !P[k] && istC(k)).sort(nach), ge = ks.filter(k => G[k] && !P[k] && !istC(k)).sort(nach), re = ks.filter(k => !pr.includes(k) && !be.includes(k) && !ge.includes(k)).sort(nach);
  const h = (pr[0] ? [pr[0]] : be[0] ? [be[0]] : []), mit = pr.slice(1).concat(h[0] === be[0] ? be.slice(1) : be, ge, re), alle = h.concat(mit); const T = h.length ? h : [alle[0]], M = alle.filter(k => !T.includes(k)); let n = kurzN(T[0]) + ' mit ' + und(M.slice(0, 3).map(kurzN)); if (M.length > 3) n = kurzN(T[0]) + ' mit ' + M.slice(0, 2).map(kurzN).join(', ') + ' und mehr'; n = n[0].toUpperCase() + n.slice(1).replace(/ Geschnetzeltem/, ' Geschnetzeltem');
  return { n: n.replace(/^Geschnetzeltem /, 'Geschnetzeltes ').replace(/^Vegi-Geschnetzeltem /, 'Vegi-Geschnetzeltes '), key: ks.slice().sort().join('+'), z: ks.map(k => zMenge(k, m[k])), p: 1 };
}
const zMenge = (k, g0) => { const z = K[k]; return { k, n: z.n, q: z.u === 'g' ? Math.round(g0) : Math.round(g0 / z.g * 100) / 100, u: z.u, g: Math.round(g0) }; };
const keyVon = r => r.z.filter(z => z.k && K[z.k].o !== 'b').map(z => z.k).filter((k, i, a) => a.indexOf(k) === i).sort().join('+');
/* Zubereitung aus den Antworten zusammenstellen. a: { art, t, w: [Gewürze und Saucen] } */
const ARTEN = { pfanne: 'In der Pfanne', topf: 'Im Topf gekocht', ofen: 'Aus dem Ofen', air: 'Im Airfryer', grill: 'Vom Grill', kalt: 'Kalt, nichts gekocht' };
function schritteAus(r, a) {
  const ks = r.z.filter(z => z.k && K[z.k].o !== 'b').map(z => z.k), pr = ks.filter(k => P[k]), be = ks.filter(k => !P[k] && istC(k)), ge = ks.filter(k => G[k] && !P[k] && !istC(k)), re = ks.filter(k => !pr.includes(k) && !be.includes(k) && !ge.includes(k)), s = [], N = k => K[k].n.replace(/ \(.*/, ''), w = (a.w || []).filter(k => K[k]), fett = w.filter(k => /^(oel|butter|sesamoel)$/.test(k)), sauce = w.filter(k => /Saucen|Milch|Käse/.test(K[k].abt) && !fett.includes(k)), wuerz = w.filter(k => !fett.includes(k) && !sauce.includes(k)), heiss = a.art !== 'kalt', mw = wuerz.length ? ' mit ' + und(wuerz.map(N)) + ' würzen' : ' salzen und pfeffern', inF = fett.length ? 'In ' + und(fett.map(N)) : 'In wenig Öl';
  const wieC = { reis: 'Reis nach Packung kochen.', risotto: 'Risottoreis nach Packung kochen.', couscous: 'Couscous mit gleich viel kochendem Wasser übergiessen und zugedeckt 6 Minuten quellen lassen.', bulgur: 'Bulgur in doppelt so viel Wasser nach Packung garen.', polenta: 'Polenta in vier Mal so viel Salzwasser einrühren und nach Packung quellen lassen.', kartoffel: a.art === 'ofen' || a.art === 'air' ? 'Kartoffeln in Würfel schneiden.' : 'Kartoffeln in Würfel schneiden und in Salzwasser 12 Minuten weich kochen.', suesskart: 'Süsskartoffeln in Würfel schneiden.', gnocchi: 'Gnocchi in Salzwasser kochen, bis sie oben schwimmen.', brot: 'Brot aufschneiden.', tortilla: 'Tortillas kurz in der trockenen Pfanne erwärmen.', fladen: 'Fladenbrot kurz erwärmen.', haferfl: 'Haferflocken bereitstellen.' };
  if (heiss) be.forEach(k => s.push(wieC[k] || N(k) + ' in Salzwasser nach Packung kochen.')); else if (be.length) s.push(und(be.map(N)) + ' bereitstellen.');
  const sch = ge.filter(k => G[k][2]).map(k => N(k) + ' ' + (heiss ? G[k][2] : G[k][2].replace(/ und 10 Minuten vorkochen| und in Stücke schneiden/, ''))); if (sch.length) s.push(sch.join(', ') + '.');
  pr.forEach(k => { const x = P[k], rosa = x[5] ? ', bis nichts mehr rosa ist' : ''; if (k === 'ei') { s.push(a.art === 'pfanne' ? inF + ' die Eier braten, bis sie gestockt sind.' : heiss ? 'Eier 8 Minuten kochen, abschrecken und schälen.' : 'Eier bereitstellen.'); return; } const vor = N(k) + (x[2] && a.art !== 'ofen' && a.art !== 'grill' && a.art !== 'air' ? ' ' + x[2] + ' und' : '') + mw + '.'; if (!heiss || !x[3] && !x[4]) { s.push(N(k) + (x[2] ? ' ' + x[2] : ' bereitstellen') + '.'); return; }
    s.push(vor + ' ' + (a.art === 'pfanne' ? inF + ' ' + (x[3] || 5) + ' Minuten braten' + rosa + '.' : a.art === 'topf' ? 'Im Topf bei kleiner Hitze ' + Math.max(8, x[3] * 2) + ' Minuten garen' + rosa + '.' : a.art === 'ofen' ? 'Bei 200 Grad ' + (x[4] || 20) + ' Minuten im Ofen garen' + rosa + '.' : a.art === 'air' ? 'Im Airfryer bei 190 Grad ' + Math.max(8, Math.round((x[4] || 15) * .75)) + ' Minuten garen' + rosa + '.' : 'Auf dem Grill von beiden Seiten braten' + rosa + '.')); });
  const gh = ge.filter(k => G[k][3]); if (heiss && gh.length) { const t = Math.max(...gh.map(k => a.art === 'ofen' || a.art === 'air' ? G[k][4] || G[k][3] : G[k][3])); s.push(und(gh.map(N)) + (a.art === 'pfanne' ? ' dazugeben und ' + t + ' Minuten braten.' : a.art === 'topf' ? ' dazugeben und ' + t + ' Minuten garen.' : a.art === 'ofen' ? ' ' + t + ' Minuten mitbacken.' : a.art === 'air' ? ' ' + Math.max(6, Math.round(t * .7)) + ' Minuten im Airfryer garen.' : ' mitgrillen.')); } const roh = ge.filter(k => !heiss || !G[k][3]); if (re.length || roh.length && heiss) s.push(und(roh.filter(() => heiss).concat(re).map(N)) + ' dazugeben.'); s.push((sauce.length ? und(sauce.map(N)) + ' dazugeben, abschmecken und ' : 'Alles zusammen ') + 'anrichten.'); return s;
}

/* ---------- Rezepte anpassen ---------- */
/* Eine Anpassung ist { m: { Zutat: Gramm }, w: [weggelassen], n: [dazu] } und gilt für die Grundmenge. Das Original bleibt in r.z0 */
const zKey = (L, i) => { const f = z => z.k || 'n:' + fold(z.n), b = f(L[i]); let n = 1; for (let j = 0; j < i; j++) if (f(L[j]) === b) n++; return n > 1 ? b + '#' + n : b; };
const anpKey = (r, i) => { const z = r.z[i]; return z.s || (z.neu && !r.eigen ? '+' + z.neu : zKey(r.z, i)); };
const rd2 = x => Math.round(x * 100) / 100, mal_ = (z, x) => Object.assign({}, z, { g: rd2(z.g * x), q: z.q == null ? null : Math.round(z.q * x * 1000) / 1000 });
const anpLeer = A => !A || !Object.keys(A.m).length && !A.w.length && !A.n.length;
function anpSetz(r, A) {
  const o = r.z0 || r.z; delete r._t; delete r._w; if (anpLeer(A)) { if (r.z0) { r.z = r.z0; delete r.z0; delete r.weg; } return r; }
  r.z0 = o; r.z = []; r.weg = []; o.forEach((z, i) => { const s = zKey(o, i), g_ = A.m[s]; if (A.w.includes(s)) { r.weg.push(Object.assign({}, z, { s })); return; } r.z.push(g_ > 0 && z.g > 0 ? Object.assign(mal_(z, g_ / z.g), { s, opt: false, ex: 1 }) : Object.assign({}, z, { s })); }); A.n.forEach((z, i) => r.z.push(Object.assign({}, z, { opt: false, neu: i + 1 }))); return r;
}
/* Alle gespeicherten Anpassungen auf die mitgelieferten Rezepte legen */
function setAnp(o) { for (const r of g.REZ) if (r.z0) anpSetz(r, null); Object.keys(o || {}).forEach(id => { const r = BUCH[id], A = o[id]; if (!A || typeof A !== 'object') { delete o[id]; return; } A.m = A.m && typeof A.m === 'object' ? A.m : {}; A.w = Array.isArray(A.w) ? A.w : []; A.n = (Array.isArray(A.n) ? A.n : []).filter(z => z && z.n && (!z.k || K[z.k])); if (r) anpSetz(r, A); }); }
/* So viel nimmt man davon in den Rezepten normalerweise, für p Portionen */
let uebC = null; const rundM = (u, q, k) => { const st = u === 'g' ? (q >= 100 ? 10 : q >= 15 ? 5 : 1) : u === 'Stk' && GANZ.has(k) || /^(Scheibe|Zehe)$/.test(u) ? 1 : u === 'l' ? .05 : .5; return Math.max(st, Math.round(q / st) * st); };
const GANZ = new Set('ei tortilla burgerbr wienerli cervelat nori reispap bratwurst fischst toast'.split(' '));
function ueblich(k, p) {
  if (!uebC) { uebC = {}; g.REZ.forEach(r => (r.z0 || r.z).forEach(z => { if (z.k && z.q > 0 && z.g > 0 && !z.neu) (uebC[z.k] = uebC[z.k] || []).push([z.g / (r.p || 2), z.u]); })); }
  const kz = K[k], L = (uebC[k] || []).slice().sort((a, b) => a[0] - b[0]), m = L.length ? L[L.length >> 1] : [(P[k] || C[k] || G[k] || [])[1] || (kz.u === 'g' ? 50 : kz.u === 'Stk' ? kz.g : kz.g / 2), kz.u], u = m[1]; if (u === '-' || !u || /^(salz|muskat|lorbeer|pfeffer)$/.test(k)) return { k, n: kz.n, q: null, u: '', g: 0 }; const je = u === 'g' ? 1 : u === 'EL' ? EL[k] || 15 : u === 'TL' ? (EL[k] || 15) / 3 : u === 'dl' ? 100 : kz.g, q = rundM(u, m[0] * p / je, k); return { k, n: kz.n, q, u, g: rd2(q * je) };
}
/* Was zu diesem Gericht passt: steht oft in ähnlichen Rezepten, aber noch nicht in diesem */
function passtDazu(S, r) {
  const da = new Set(r.z.map(z => z.k)), nein = new Set((S && S.nein) || []), haupt = r.z.filter(z => z.k && K[z.k].o !== 'b' && !/^(zwiebel|knobli|rotzw)$/.test(z.k)).map(z => z.k), n = {}, s = {}; const suess = r.f === 'suess' || (r.k || []).some(x => /suess|fruehstueck/.test(x));
  g.REZ.forEach(x => (x.z0 || x.z).forEach(z => { n[z.k] = (n[z.k] || 0) + 1; })); g.REZ.forEach(x => { if (x.id === r.id) return; const su = x.f === 'suess' || (x.k || []).some(y => /suess|fruehstueck/.test(y)); if (su !== suess) return; const Z0 = x.z0 || x.z; let w = (x.ku === r.ku && r.ku && r.ku !== 'alltag' ? 1.2 : 0) + (x.f === r.f ? .5 : 0); Z0.forEach(z => { if (haupt.includes(z.k)) w += 2 / Math.sqrt(n[z.k]); }); if (w < .5) return; Z0.forEach(z => { if (!da.has(z.k)) s[z.k] = (s[z.k] || 0) + w; }); });
  return Object.keys(s).filter(k => K[k] && K[k].o !== 'b' && !nein.has(k)).map(k => [k, s[k] / Math.pow(n[k], .55)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
/* Wann eine zusätzliche Zutat in den Topf kommt: [wo, wie]. wo: a = am Anfang, k = beim Garen, s = am Schluss */
function wannDazu(z, r) {
  const k = z.k, x = k && K[k]; if (r.f === 'suess' || (r.k || []).includes('fruehstueck')) return ['s', 'Am Schluss dazugeben.']; if (!x) return ['s', 'Dazugeben, wann es passt.']; const pr = P[k], ge = G[k], text_ = r.s.join(' '), ofen = r.f === 'blech' || r.f === 'auflauf', warm = /brat|dünst|röst|köchel|schmor/i.test(text_), rosa = ', bis nichts mehr rosa ist';
  if (k === 'ei') return ['a', 'Separat 8 Minuten kochen und am Schluss dazugeben.'];
  if (pr && FLEISCH.has(k) && (pr[3] || pr[4])) { const r_ = pr[5] || k === 'bratwurst' ? rosa : ''; return ofen && pr[4] ? ['k', 'Etwa ' + pr[4] + ' Minuten im Ofen mitgaren' + r_ + '.'] : !pr[3] ? ['a', 'Separat im Ofen etwa ' + pr[4] + ' Minuten garen' + r_ + '.'] : ['k', (warm ? 'Etwa ' : 'Separat etwa ') + pr[3] + ' Minuten ' + (warm ? 'mitbraten' : 'braten') + r_ + '.']; }
  if (/^(wienerli|cervelat|chorizo)$/.test(k)) return ['s', 'In Scheiben schneiden und kurz mitwärmen.']; if (/^(pommes|roesti|fischst|edamame|stock|tortellini|lasagne|linsenrot|quinoa|buchw|griess|gerste|schupfn|kichm)$/.test(k)) return ['a', 'Separat nach Packung zubereiten und am Schluss dazugeben.']; if (/^(kartoffel|suesskart)$/.test(k)) return ofen ? ['k', 'In kleine Würfel schneiden und etwa 35 Minuten mitbacken.'] : ['a', 'Separat weich kochen und am Schluss dazugeben.']; if (/^(pelati|tomsauce|wein|rotwein|bier|kokos)$/.test(k) && warm) return ['k', 'Dazugeben und 5 Minuten köcheln lassen.']; if (/^(okra|sellerie)$/.test(k)) return ['k', 'In kleine Stücke schneiden und etwa 12 Minuten mitgaren.']; if (/^(pizzateig|blaetter)$/.test(k)) return ['s', 'Dazugeben, wann es passt.']; if (k === 'sauerkr') return ['s', 'Am Schluss mitwärmen.']; if (k === 'bohnen') return ['a', 'In Salzwasser 10 Minuten weich kochen und am Schluss dazugeben.']; if (/^(toast|burgerbr)$/.test(k)) return ['s', 'Dazu servieren.']; if (k === 'fruehzw') return ['s', 'In Ringe schneiden und am Schluss darüberstreuen.']; if (k === 'kochban') return ['a', 'Separat in Öl goldbraun braten und dazugeben.']; if (k === 'randen') return ['s', 'Gekocht am Schluss dazugeben.'];
  if (FLEISCH.has(k) && !/^(buendner|fischs|austern|sardell|thon|rauchlachs)$/.test(k)) return ['k', (warm ? 'Mitbraten' : 'Separat braten') + ', bis es ganz durch ist.'];
  if (C[k]) return /^(brot|fladen|tortilla)$/.test(k) ? ['s', 'Dazu servieren.'] : ['a', 'Separat nach Packung kochen und am Schluss dazugeben.'];
  if (/^(zwiebel|rotzw|knobli|ingwer)$/.test(k)) return warm ? ['k', 'Fein hacken und mitdünsten.'] : ['s', 'Fein hacken und dazugeben.'];
  if (/^(kicher|linsen|kidney|bohnenw|mais)$/.test(k)) return ['s', 'Abspülen, abtropfen lassen und kurz mitwärmen.'];
  if (pr && pr[3]) return ['k', warm ? 'Etwa ' + pr[3] + ' Minuten mitbraten.' : 'Separat etwa ' + pr[3] + ' Minuten braten.'];
  if (ge) return !ge[3] || r.f === 'salat' && ge[5] ? ['s', 'Roh am Schluss dazugeben.'] : ofen && ge[4] ? ['k', 'Etwa ' + ge[4] + ' Minuten mitbacken.'] : warm ? ['k', 'Etwa ' + ge[3] + ' Minuten mitgaren.'] : [ge[5] ? 's' : 'a', ge[5] ? 'Roh dazugeben.' : 'Separat etwa ' + ge[3] + ' Minuten garen.'];
  if (x.abt === 'Käse') return ['s', 'Am Schluss darübergeben.']; if (/^(mehl|zucker|backp)$/.test(k)) return ['k', 'Unterrühren.']; if (/^(oel|butter|sesamoel)$/.test(k)) return warm ? ['k', 'Zum Braten dazugeben.'] : ['s', 'Dazugeben.']; if (/Milch|Saucen/.test(x.abt)) return ['s', 'Am Schluss unterrühren.']; if (x.o === 'b') return ['k', 'Mitwürzen.']; if (/kraeuter|nuesse|sesam/.test(k)) return ['s', 'Am Schluss darüberstreuen.']; return ['s', 'Am Schluss dazugeben.'];
}
const KOCHT = /brat|dünst|röst|köchel|schmor|back|grill/i; function wannSchritt(r, wo) { const n = r.s.length; if (!n) return -1; if (wo === 'a') return 0; if (wo === 's') return n - 1; const i = r.s.findIndex(s => KOCHT.test(s.replace(/vorheizen|backpapier|backblech/gi, ''))); return i < 0 ? n - 1 : i; }
/* Die Menge so, wie man sie mit Plus und Minus verstellt: Zahl, Einheit und Schrittweite */
function stufe(z, f) { if (z.q == null) return null; let q = z.q * (f || 1), u = z.u || 'Stk'; if (u === 'l') { q *= 10; u = 'dl'; } const w = q; q = u === 'g' ? genau(z, q) ? Math.round(q) : q >= 60 ? Math.round(q / 10) * 10 : q >= 15 ? Math.round(q / 5) * 5 : Math.max(1, Math.round(q)) : u === 'Stk' && q > 1.2 ? Math.round(q * 2) / 2 : rd2(q); const st = u === 'g' ? (q >= 1000 ? 100 : q >= 600 ? 50 : q >= 200 ? 20 : q >= 60 ? 10 : q >= 15 ? 5 : 1) : GANZ.has(z.k) && u === 'Stk' || /^(Scheibe|Zehe|Portion|Blatt)$/.test(u) ? 1 : .5; return { q, w, u, st, t: u === 'g' ? 'g' : u === 'Stk' ? 'Stück' : WORT[z.k] && u === 'Stk' ? WORT[z.k][0] : u }; }
const naechste = (s, d) => { const st = d < 0 && s.u === 'g' && s.q > 1 ? stufe({ q: Math.ceil(s.q) - 1, u: 'g', ex: 1 }).st : s.st, n = d > 0 ? Math.floor(s.q / st + 1e-6) + 1 : Math.ceil(s.q / st - 1e-6) - 1; return rd2(Math.max(0, n * st)); };
/* Zutaten zu einem Suchwort, die besten zuerst: [[Zutat, Punkte]] */
function kSuche(t) { const w = fold(t).split(' ').filter(Boolean); if (!w.length) return []; const los = fn => Object.keys(K).map(k => { let b = 0; NAME[k].forEach((n, i) => { const p = w.map(x => fn(x, n)); if (p.every(x => x > 0)) b = Math.max(b, p.reduce((a, x) => a + x, 0) / p.length - (i ? 6 : 0)); }); return [k, b]; }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || K[a[0]].n.length - K[b[0]].n.length); const L = los(treffer); return L.length ? L : los(tippfehler); }
const PLUS_ = PLUS;
g.ZK = { pack, setPack, alsPack, suche, fest, ROH, gerichtAus, keyVon, zMenge, schritteAus, ARTEN, PLUS: PLUS_, teilBei, platz, datum, trenne, titel, K, finde, menge, posten, liste, text, schritt, ersetzt, wert, pruef, abbuchen, rein, hat, bald, tage, plus, heute, iso, haltbar, knapp, zahl, minStd, zeigMenge, vorschlag, dazu, offen, PG, vegi, abgleich, aufZettel, kaufText, kaufMenge, zutat, ausSeite, ausText, neuId, fold, BUCH, FRISCH, und, br, gr, SUB, BEH, PACK, EL, P, G, C, koche, baukasten, ST, DOSE, TKP, form, umform, abtO, nk, ortVon, sonst, fisch, gemuese, aufgetaut, ideen, ideenText, brauch, lager, gesund, kochTipp, umzug, alleR, offenR, zKey, anpKey, anpSetz, anpLeer, setAnp, ueblich, passtDazu, wannDazu, wannSchritt, xVon, ausV, rdW, planWahl, planListe, planNote, planMass, geschmack, haupt, kosten, nieR, kSuche, stufe, naechste, malZ: mal_, vonZ };
})(typeof window !== 'undefined' ? window : globalThis);
