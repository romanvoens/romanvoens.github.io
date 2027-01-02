/* «Womit kochen?»: Gerichte zu gewählten Zutaten, eigene Kombinationen, Rezepte von einer KI-App und aus dem Internet */
(function (g) {
'use strict';
const Z = g.ZK, K = Z.K, fold = Z.fold;
/* Ganze Gruppen: «Fisch» meint jeden Fisch */
const GRP = {
  'g-fisch': ['Fisch', 'lachs rauchlachs weissfisch crevetten thon fischst tintenf sardell', 'fisch meeresfruchte fischfilet'],
  'g-fleisch': ['Fleisch', 'poulet pouletsch pouleth hack rind steak schwein lamm ente', 'fleisch'],
  'g-wurst': ['Wurst', 'cervelat bratwurst wienerli chorizo', 'wurst wurste wurst'],
  'g-pasta': ['Teigwaren', 'spaghetti penne hoernli nudeln asianud lasagne tortellini', 'teigwaren pasta nudeln nudle'],
  'g-kaese': ['Käse', 'reibk parm mozz feta raclette fondue halloumi frischk ricotta', 'kase chas'],
  'g-huelsen': ['Hülsenfrüchte', 'linsen linsenrot kicher kidney bohnenw', 'hulsenfruchte hulsenfrucht'],
  'g-gemuese': ['Irgendein Gemüse', 'broccoli peperoni zucchetti aubergine rueebli champ lauch spinat blumenk kabis fenchel kuerbis rosenk spargel bohnen erbsen gemuesetk pakchoi tomate cherry', 'gemuse'],
};
/* Was statt der Zutat auch zählt, aber weiter hinten */
const NAH = { poulet: 'pouletsch pouleth', pouletsch: 'poulet', pouleth: 'hack', hack: 'pouleth', rind: 'steak', steak: 'rind', tomate: 'cherry pelati', cherry: 'tomate', pelati: 'tomsauce tomate', tomsauce: 'pelati', zwiebel: 'rotzw fruehzw', rotzw: 'zwiebel', reis: 'risotto', risotto: 'reis', linsen: 'linsenrot', linsenrot: 'linsen', kicher: 'kidney bohnenw', kidney: 'bohnenw', bohnenw: 'kidney', joghurt: 'skyr quark', skyr: 'joghurt quark', quark: 'skyr joghurt', rahm: 'sauerrahm', sauerrahm: 'rahm', salat: 'nuessli', nuessli: 'salat', brot: 'toast', toast: 'brot', reibk: 'raclette parm', parm: 'reibk', mozz: 'feta', feta: 'mozz halloumi', spaghetti: 'penne hoernli nudeln', penne: 'spaghetti hoernli nudeln', hoernli: 'penne spaghetti nudeln', nudeln: 'penne spaghetti hoernli', lachs: 'weissfisch', weissfisch: 'lachs', kartoffel: 'stock pommes roesti', stock: 'kartoffel', spinat: '', nuesse: 'erdnussb', schinken: 'speck', speck: 'schinken', tofu: 'quorn', quorn: 'tofu', broccoli: 'blumenk', blumenk: 'broccoli', bohnen: '', erbsen: '' };
Object.keys(NAH).forEach(k => { NAH[k] = NAH[k].split(' ').filter(x => K[x]); });
const grpS = {}; Object.keys(GRP).forEach(k => { grpS[k] = new Set(GRP[k][1].split(' ').filter(x => K[x])); });
const pickN = p => p.k ? GRP[p.k] ? GRP[p.k][0] : K[p.k].n.replace(/ \(.*/, '') : p.n;
const grpVon = f => Object.keys(GRP).find(k => GRP[k][2].split(' ').includes(f));

/* Liest Zutaten aus einem Satz: «ich möchte chicken oder kartoffeln verwenden» */
const LEER = new Set('ich mochte will mit und oder auch noch etwas was kochen koche verwenden nehmen brauchen habe hab da zu hause mir bitte machen mache essen heute aus von dem der die das ein eine einen wenig viel paar rest reste resten noch gerne gern wir haben im kuhlschrank mocht wurde wott ha no muss musste weg aufbrauchen verbrauchen sowie plus dazu kann man gibt es rezept rezepte fur ideen idee irgendwas irgendetwas am abend znacht zmittag'.split(' '));
function lesePicks(t) {
  const o = [], dazu = p => { const id = p.k || fold(p.n); if (!o.some(x => (x.k || fold(x.n)) === id)) o.push(p); };
  String(t).replace(/(\d+(?:[.,]\d+)?)\s*(?:g|kg|dl|l|ml|stück|stk|dosen?|päckli|pack)(?![a-zäöü])/gi, ' ').split(/[,;\n/&+]|\s(?:und|oder|mit|sowie|plus)\s/i).forEach(teil => {
    const w = fold(teil).split(' ').filter(x => x && !LEER.has(x) && !/^\d+$/.test(x)); let i = 0; const roh = [];
    while (i < w.length) { let n = 0; for (let l = Math.min(3, w.length - i); l > 0 && !n; l--) { const s = w.slice(i, i + l).join(' '), gr = grpVon(s), k = Z.fest(s); if (gr && !(k && l > 1)) { dazu({ k: gr }); n = l; } else if (k) { dazu({ k }); n = l; } } if (n) { i += n; continue; } roh.push(w[i]); i++; }
    if (roh.length && roh.join('').length > 2) { const s = roh.join(' '), b = Z.kSuche(s)[0]; if (b && b[1] >= 40) dazu({ k: b[0] }); else { const wort = teil.trim().split(/\s+/).filter(x => roh.includes(fold(x))).join(' '); if (wort) dazu({ n: wort[0].toUpperCase() + wort.slice(1) }); } }
  }); return o.slice(0, 8);
}
/* Vorschläge beim Tippen: Zutaten und Gruppen */
function pickSuche(t, schon) {
  const q = fold(t); if (q.length < 2) return []; const o = [], hat = new Set(schon.map(p => p.k).filter(Boolean)); Object.keys(GRP).forEach(k => { if (!hat.has(k) && (fold(GRP[k][0]).includes(q) || GRP[k][2].split(' ').some(x => x.startsWith(q)))) o.push({ k }); });
  Z.kSuche(t).filter(x => x[1] > 20 && !hat.has(x[0]) && !/^(salz|backp)$/.test(x[0])).slice(0, 7).forEach(x => o.push({ k: x[0] })); return o.slice(0, 8);
}
const wn = p => p.w || (p.w = WIKI[p.k] ? WIKI[p.k].split(' ').map(fold).filter(x => x.length > 3) : []);
/* Wie gut eine Auswahl im Rezept vorkommt: 1 genau, .7 etwas Ähnliches, 0 gar nicht. i: welche Zeile */
function kommtVor(r, p) {
  let b = 0, bi = -1; const nah = p.k && !GRP[p.k] ? NAH[p.k] || [] : [], gr = p.k && grpS[p.k], f = p.k ? null : fold(p.n);
  r.z.forEach((z, i) => { let x = 0; if (gr) x = z.k && gr.has(z.k) ? 1 : 0; else if (p.k) x = z.k === p.k ? 1 : nah.includes(z.k) ? .7 : !z.k && wn(p).some(y => (' ' + fold(z.n)).includes(' ' + y)) ? 1 : 0; else if (f.length > 2 && fold((z.nn || '') + ' ' + z.n + ' ' + (z.note || '')).includes(f)) x = 1; if (z.opt) x *= .5; if (x > b) { b = x; bi = i; } });
  if (!b && f && fold(r.n).includes(f)) b = 1; return { b, i: bi };
}
/* Alle Gerichte zur Auswahl. o: { zeit, vegi, p }. Zurück: voll = alles Gewählte drin, teil = ein Teil davon */
function womit(S, picks, o) {
  o = o || {}; const nein = new Set((S.nein || []).filter(k => !picks.some(p => p.k === k))), voll = [], teil = []; if (!picks.length) return { voll, teil };
  Z.alleR(S).forEach(r => {
    if (Z.nieR(S, r) || o.zeit && r.t > o.zeit || o.vegi && !Z.vegi(r) || r.z.some(z => z.k && nein.has(z.k) && !z.opt)) return;
    const V = picks.map(p => kommtVor(r, p)), m = V.filter(x => x.b >= .5).length; if (!m) return; const c = Z.pruef(S, r, (o.p || 2) / (r.p || 2)), dr = new Set(V.filter(x => x.i >= 0).map(x => x.i)); const fehlt = c.fehlt.filter(z => !dr.has(r.z.indexOf(z)));
    const g0 = V.reduce((s, x) => s + (x.i >= 0 ? Math.min(1, (r.z[x.i].g || 0) / (r.p || 2) / 110) : 0), 0); // viel davon drin zählt mehr als eine Prise
    const s = V.reduce((a, x) => a + x.b, 0) * 10 + g0 * 5 - Math.min(9, fehlt.length) * 1.4 - r.t / 30 + (S.fav[r.id] ? 2 : 0) + (r.eigen ? 1.5 : 0) + ((S.note || {})[r.id] && S.note[r.id].n > 1 ? 1.5 : 0) - (r.f === 'suess' && !picks.every(p => p.k && /Früchte|Milch/.test((K[p.k] || {}).abt)) ? 6 : 0);
    (m === picks.length ? voll : teil).push({ r, c, fehlt, m, s, drin: picks.filter((_, i) => V[i].b >= .5) });
  }); const so = (a, b) => b.m - a.m || b.s - a.s; voll.sort(so); teil.sort(so); return { voll, teil };
}
/* Eigene Kombinationen: der Baukasten der App, mit dem Gewählten als Pflicht und dem Üblichen dazu */
const UEBL = 'zwiebel knobli rahm pelati soja joghurt reis penne kartoffel curry pesto kokos couscous tortilla'.split(' ');
function kombi(S, picks, o) {
  o = o || {}; const ks = [].concat(...picks.map(p => p.k ? GRP[p.k] ? [...grpS[p.k]].filter(k => Z.hat(S, k) > 50).slice(0, 2).concat([...grpS[p.k]][0]).slice(0, 2) : [p.k] : [])).filter(k => K[k]); if (!ks.length) return [];
  const pr = ks.filter(k => Z.P[k]), ca = ks.filter(k => Z.C[k] && !Z.P[k]), ge = ks.filter(k => Z.G[k]); if (!pr.length && !ca.length && !ge.length) return [];
  const S2 = { v: [], b: {}, rez: [], hist: [], nein: [], tag: S.tag, ziel: S.ziel, gek: S.gek }; const da = new Set(); const rein = (k, n) => { if (da.has(k) || K[k].o === 'b') return; da.add(k); const z = K[k]; S2.v.push({ id: 'x' + k, k, n: z.n, q: n / (z.g || 1), u: z.u, g: z.g || 1, o: z.o, exp: ks.includes(k) ? Z.heute() : null }); };
  ks.forEach(k => rein(k, 2000)); S.v.forEach(i => { if (i.k && K[i.k] && i.q > 0 && (Z.P[i.k] || Z.C[i.k] || Z.G[i.k] || /Saucen|Milch|Konserven/.test(K[i.k].abt))) rein(i.k, 1200); }); UEBL.forEach(k => rein(k, 1200)); ['broccoli', 'peperoni', 'rueebli', 'zucchetti', 'salat', 'gurke'].forEach(k => { if (ge.length < 1) rein(k, 900); });
  if (!pr.length) ['poulet', 'ei', 'kicher', 'feta'].forEach(k => rein(k, 900));
  const nein = new Set(S.nein || []); ks.forEach(k => nein.delete(k)); if (pr.length) Object.keys(Z.P).forEach(k => { if (!pr.includes(k)) nein.add(k); }); if (ca.length) Object.keys(Z.C).forEach(k => { if (!ca.includes(k) && !Z.G[k]) nein.add(k); }); if (o.vegi) Object.keys(Z.P).forEach(k => { if (!Z.vegi({ z: [{ k }] })) nein.add(k); });
  let L = []; try { L = Z.baukasten(S2, Z.offen(S).znacht, nein); } catch (e) { return []; }
  const n0 = picks.filter(p => p.k).length, aus = L.map(r => { const m = picks.filter(p => kommtVor(r, p).b === 1).length, c = Z.pruef(S, r, (o.p || 2) / 2), fehlt = c.fehlt.filter(z => !picks.some(p => p.k === z.k || grpS[p.k] && grpS[p.k].has(z.k))); return { r, c, fehlt, m, s: m * 20 - fehlt.length * 3 - r.t / 30, drin: picks }; }).filter(x => x.m >= n0 && (!o.zeit || x.r.t <= o.zeit)).sort((a, b) => b.s - a.s);
  const st = {}, out = []; aus.forEach(x => { const a = x.r.id.split(':')[1]; if (st[a] || out.length >= 5) return; st[a] = 1; out.push(x); }); return out;
}

/* ---------- KI-App ---------- */
/* Die Frage, die an Claude, ChatGPT oder Gemini geht, und das Format, das die App wieder lesen kann */
const KIFORM = 'Antworte genau in diesem Format, ohne Einleitung, ohne Tabellen und ohne Schluss:\n\nREZEPT: Name des Gerichts\nZEIT: 35\nPORTIONEN: 2\nZUTATEN:\n- 300 g Pouletbrust\n- 2 EL Olivenöl\nSCHRITTE:\n- Poulet anbraten | Hier steht der ganze Schritt in zwei bis vier Sätzen.\nTIPP: Ein kurzer Tipp';
const ERKL = 'Erkläre jeden Schritt so, dass ihn auch ein Anfänger schafft: wie gross schneiden, welche Hitze auf einem Herd von 1 bis 9, wie viele Minuten und woran man sieht, dass es fertig ist. Gib auch an, wie viel Wasser und Salz. Poulet und Hackfleisch immer ganz durchgaren. Mengen in g, dl, EL, TL oder Stück. Schweizer Rechtschreibung mit ss.';
function kiFrage(S, picks, o) {
  o = o || {}; const p = o.p || 2, vor = S.v.filter(i => i.q > 0 && !i.rest && !picks.some(x => x.k && x.k === i.k)).map(i => i.n.replace(/ \(.*/, '')).filter((x, i, a) => a.indexOf(x) === i).slice(0, 30), nein = (S.nein || []).filter(k => K[k]).map(k => K[k].n.replace(/ \(.*/, ''));
  return 'Du bist ein guter Koch und hast Zugriff auf viele Rezepte. ' + (picks.length ? 'Ich möchte mit diesen Zutaten kochen: ' + picks.map(pickN).join(', ') + '.' : 'Schlag mir etwas zum Kochen vor.') + '\nFür ' + p + (p === 1 ? ' Person' : ' Personen') + (o.zeit ? ', höchstens ' + o.zeit + ' Minuten' : '') + (o.vegi ? ', vegetarisch' : '') + '.' + (vor.length ? '\nDas habe ich auch noch da und darf es brauchen: ' + vor.join(', ') + '.' : '') + (nein.length ? '\nDas mag ich nicht: ' + nein.join(', ') + '.' : '') + (o.wunsch ? '\nMein Wunsch: ' + o.wunsch : '') + '\n\nGib mir 3 Rezepte, die sich klar voneinander unterscheiden. ' + ERKL + '\n\n' + KIFORM;
}
const KIREZ = /(?:^|\n)[^\S\n]*[#*_>\-\d.)\s]*REZEPT\s*\d*\s*[*_]*\s*:/gi, nackt = s => String(s).replace(/\*\*|__|`/g, '').replace(/^\s*#+\s*/, '').trim();
/* Liest die Antwort. Verzeiht Sternchen, Nummern und fehlende Titel */
function kiRezepte(t) {
  t = String(t || '').replace(/\r/g, ''); const an = [...t.matchAll(KIREZ)].map(m => m.index); if (!an.length) return []; const out = [];
  an.forEach((a, i) => {
    const L = t.slice(a, an[i + 1]).split('\n').map(nackt).filter(Boolean), r = { n: '', t: 30, p: 2, z: [], s: [] }; let teil = 0, tipp = [];
    L.forEach(l => { const k = l.replace(/^[-•*>\s]+/, '').match(/^(REZEPT\s*\d*|ZEIT|DAUER|PORTIONEN|PERSONEN|ZUTATEN|SCHRITTE|ZUBEREITUNG|ANLEITUNG|TIPPS?)\b[^:\n]{0,24}:\s*(.*)$/i);
      if (k) { const w = k[1].toUpperCase().replace(/\s*\d+$/, ''), v = k[2].trim(); if (w === 'REZEPT') { r.n = v.slice(0, 90); return; } if (w === 'ZEIT' || w === 'DAUER') { const h = v.match(/(\d+)\s*(?:h|std|stunde)/i), m = v.match(/(\d+)\s*(?:min|$)/i); r.t = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) || (v.match(/\d+/) || [30])[0] * 1; return; } if (/^P/.test(w)) { r.p = Math.max(1, Math.min(20, +(v.match(/\d+/) || [2])[0])); return; } if (w === 'ZUTATEN') { teil = 1; if (v) v.split(/,\s+/).forEach(x => { const y = Z.zutat(x); if (y) r.z.push(y); }); return; } if (/^T/.test(w)) { teil = 3; if (v) tipp.push(v); return; } teil = 2; if (v) r.s.push(v); return; }
      const x = l.replace(/^(?:[-•*–]\s*|\d+[.)]\s+)/, '').trim(); if (!x) return; if (!r.n) { r.n = x.slice(0, 90); return; } if (teil === 1) { const y = Z.zutat(x); if (y) r.z.push(y); } else if (teil === 2) { if (/^-{3,}$/.test(x)) return; r.s.push(x.replace(/^([^|:.]{3,40}):\s+(?=[A-ZÄÖÜ])/, '$1 | ')); } else if (teil === 3 && !/^-{2,}$/.test(x)) tipp.push(x); });
    r.t = Math.max(1, Math.min(600, Math.round(r.t) || 30)); if (tipp.length) r.s.push('Tipp | ' + tipp.join(' ').slice(0, 400)); if (r.n && r.z.length > 1 && r.s.length) out.push(r);
  }); return out.slice(0, 6);
}
/* Nachfrage zu einem Rezept oder Schritt, als fertiger Text für die KI-App */
function kiHilfe(r, f, s) { return 'Ich koche gerade «' + r.n + '» für ' + Math.round((r.p || 2) * f) + ' Personen.\n\nZutaten:\n' + r.z.map(z => '- ' + Z.text(z, f)).join('\n') + '\n\n' + (s ? 'Ich bin bei diesem Schritt:\n' + s + '\n\nErkläre mir diesen Schritt ganz genau, wie für jemanden, der das zum ersten Mal macht: was ich in welcher Reihenfolge tue, welche Hitze, wie lange, woran ich sehe, dass es gut ist, und was ich tun kann, wenn es schiefgeht.' : 'Meine Frage dazu: '); }

/* ---------- Wikibooks-Kochbuch ---------- */
/* Andere Namen, unter denen die Zutat in deutschen Rezepten steht */
const WIKI = { poulet: 'Hähnchen Huhn Hühner Hühnchen Poulet Hähnchenbrust Hühnerbrust', pouletsch: 'Hähnchen Huhn Hähnchenschenkel', pouleth: 'Geflügelhack Hackfleisch', hack: 'Hackfleisch Hack Gehacktes Rinderhack', rind: 'Rindfleisch Rind Rinderbraten', steak: 'Steak Rindersteak Rindfleisch', schwein: 'Schweinefleisch Schwein Schnitzel Schweinefilet', kartoffel: 'Kartoffeln Kartoffel', rueebli: 'Möhren Karotten Möhre Karotte Rüebli', peperoni: 'Paprika Paprikaschote Paprikaschoten', zucchetti: 'Zucchini', lauch: 'Lauch Porree', rahm: 'Sahne Rahm', quark: 'Quark', kabis: 'Weißkohl Kohl Kabis', nuessli: 'Feldsalat', champ: 'Champignons Pilze', randen: 'Rote-Bete Beete Bete Randen', cervelat: 'Cervelat Fleischwurst', speck: 'Speck', ei: 'Eier Ei', zwiebel: 'Zwiebeln Zwiebel', knobli: 'Knoblauch', tomate: 'Tomaten Tomate', pelati: 'Tomaten Dosentomaten', spaghetti: 'Spaghetti Nudeln', penne: 'Penne Nudeln', hoernli: 'Hörnchen Nudeln Hörnli', nudeln: 'Nudeln', crevetten: 'Garnelen Shrimps Krabben', thon: 'Thunfisch', weissfisch: 'Fischfilet Kabeljau Seelachs Scholle', lachs: 'Lachs', reibk: 'Käse', kicher: 'Kichererbsen', linsen: 'Linsen', bohnen: 'Bohnen', erbsen: 'Erbsen', mais: 'Mais', spinat: 'Spinat', blumenk: 'Blumenkohl', broccoli: 'Brokkoli Broccoli', kuerbis: 'Kürbis', reis: 'Reis', lamm: 'Lamm Lammfleisch', apfel: 'Äpfel Apfel', 'g-fisch': 'Fisch Fischfilet Lachs Thunfisch', 'g-fleisch': 'Rindfleisch Schweinefleisch Hähnchen Hackfleisch', 'g-pasta': 'Nudeln Spaghetti Penne', 'g-kaese': 'Käse Parmesan Mozzarella Gouda', 'g-huelsen': 'Linsen Kichererbsen Bohnen', 'g-wurst': 'Wurst Würstchen', 'g-gemuese': 'Gemüse' };
const wikiW = p => p.k && WIKI[p.k] ? WIKI[p.k].split(' ') : [pickN(p).split(' ')[0]];
const wikiUrl = (picks, alle) => 'https://de.wikibooks.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=0&gsrlimit=20&prop=revisions&rvprop=content&rvslots=main&gsrsearch=' + encodeURIComponent('intitle:Kochbuch -intitle:Druckversion Zutaten ' + picks.map(p => '(' + wikiW(p).join(' OR ') + ')').join(alle ? ' ' : ' OR '));
const wikiRein = s => String(s).replace(/<!--[\s\S]*?-->|<gallery[\s\S]*?<\/gallery>/gi, '').replace(/&#(\d+);/g, (_, c) => +c === 189 ? '½' : +c === 188 ? '¼' : +c === 190 ? '¾' : ' ').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/gi, '').replace(/\[\[(?:Datei|Bild|File|Image|Kategorie)[^\]]*(?:\[\[[^\]]*\]\][^\]]*)*\]\]/gi, '').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, (m, a) => a.replace(/^.*\/\s*/, '')).replace(/\[https?:\S+\s?([^\]]*)\]/g, '$1').replace(/\{\{(?:Bruch|B)\|(\d+)\|(\d+)\}\}/g, '$1/$2').replace(/\{\{[^{}]*\}\}/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/&frac12;/g, '½').replace(/&frac14;/g, '¼').replace(/&[a-z]+;/g, ' ').replace(/ß/g, 'ss');
/* Aus dem Wikitext wird ein Rezept, sonst null */
function wikiRez(titel, w) {
  w = String(w || ''); const kopf = w.slice(0, 1500), zahl = re => { const m = kopf.match(re); return m ? m[1] : ''; }; const por = zahl(/(?:Menge|Portionen|Personen|Anzahl)[^|=\n]*=\s*[^\d\n]{0,12}(\d+)/i), ze = zahl(/Zeit\w*\s*=\s*([^|\n}]{1,40})/i), zt = (ze.match(/\d+/g) || []).map(Number), std = /h|std|stunde/i.test(ze) && !/min/i.test(ze);
  const t = wikiRein(w), r = { n: titel.replace(/^Kochbuch\/\s*/, '').replace(/ß/g, 'ss'), t: zt.length ? Math.max(5, Math.min(600, Math.max(...zt) * (std ? 60 : 1))) : 0, p: por ? Math.max(1, Math.min(20, +por)) : 4, z: [], s: [], url: 'https://de.wikibooks.org/wiki/' + encodeURIComponent(titel.replace(/ /g, '_')) }; let teil = 0;
  t.split('\n').forEach(l => { l = l.trim(); const h = l.match(/^(=+)\s*(.*?)\s*=+$/); if (h) { const x = h[2]; if (/zutat/i.test(x)) { teil = 1; const q = x.match(/(\d+)\s*(?:port|pers)/i); if (q) r.p = +q[1]; } else if (/zubereitung|anleitung|vorgehen|herstellung/i.test(x)) teil = 2; else if (h[1].length <= 2) teil = 0; return; } if (!l || /^[|{!]|^(?:Datei|Bild|File|Image):/i.test(l)) return;
    const li = l.match(/^[*#:;]+\s*(.*)$/), x = (li ? li[1] : l).trim(); if (!x) return; if (teil === 1) { if (!li || /:$/.test(x) || x.length > 90) return; const y = Z.zutat(x.replace(/^(?:ca\.?|etwa)\s+/i, '')); if (y) r.z.push(y); } else if (teil === 2 && x.length > 6 && !/^(siehe|bild)/i.test(x)) { if (!li && x.length > 380) x.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g).reduce((a, s_) => { if (a.length && (a[a.length - 1] + s_).length < 260) a[a.length - 1] += s_; else a.push(s_); return a; }, []).forEach(y => r.s.push(y.trim())); else r.s.push(x); } });
  if (!r.t || r.t > 300) { const m = r.s.join(' ').match(/\d+(?=\s*(?:bis\s*\d+\s*)?Min)/gi) || []; r.t = Math.max(20, Math.min(240, Math.round((m.reduce((a, x) => a + +x, 0) + 15) / 5) * 5)); r.ca = 1; } // ohne Angabe aus den Schritten geschätzt
  return r.z.length > 1 && r.z.length < 32 && r.s.length ? r : null;
}
/* Antwort der Suche: Rezepte, die wirklich etwas vom Gewählten brauchen, die besten zuerst */
function wikiLesen(body, picks) { let j; try { j = JSON.parse(body); } catch (e) { return []; } const P = ((j.query || {}).pages || []); return P.map(p => { const c = ((((p.revisions || [])[0] || {}).slots || {}).main || {}).content, r = c && wikiRez(p.title, c); if (!r) return null; const m = picks.filter(x => kommtVor(r, x).b >= .5).length; const n = fold(r.n), ti = picks.some(x => wikiW(x).some(w => n.includes(fold(w)))) ? 1 : 0; return m ? { r, m, ti, i: p.index || 99 } : null; }).filter(Boolean).sort((a, b) => b.m - a.m || b.ti - a.ti || a.i - b.i); }

/* Ganze Seiten im eingebauten Browser. {q} ist die Suche */
const SEITEN = [['Ganzes Internet', ''], ['Swissmilk', 'swissmilk.ch'], ['Betty Bossi', 'bettybossi.ch'], ['Fooby', 'fooby.ch'], ['Migusto', 'migusto.migros.ch'], ['Chefkoch', 'chefkoch.de']];
const KURZ = { poulet: 'Poulet', hack: 'Hackfleisch', rind: 'Rindfleisch', schwein: 'Schweinefleisch', lachs: 'Lachs', weissfisch: 'Fischfilet', steak: 'Rindssteak', kraeuter: 'Kräuter', ei: 'Eier', reibk: 'Käse', stock: 'Kartoffelstock', quorn: 'Vegi-Geschnetzeltes' };
const suchT = (picks, o) => picks.map(p => KURZ[p.k] || pickN(p)).join(' ') + (o && o.vegi ? ' vegetarisch' : '') + (o && o.zeit ? ' schnell' : '') + ' Rezept';
const netzUrl = (i, t) => 'https://duckduckgo.com/?kl=ch-de&q=' + encodeURIComponent((SEITEN[i][1] ? 'site:' + SEITEN[i][1] + ' ' : '') + t);
/* Ein Schritt kann einen Titel haben: «Poulet anbraten | In der Pfanne …» */
const teilS = (r, i) => { const s = r.s[i]; if (r.st && r.st[i]) return [r.st[i], s]; const k = s.indexOf(' | '); return k > 1 && k < 60 ? [s.slice(0, k).trim(), s.slice(k + 3).trim()] : ['', s]; };
Object.assign(Z, { GRP, grpS, pickN, lesePicks, pickSuche, kommtVor, womit, kombi, kiFrage, kiRezepte, kiHilfe, KIFORM, wikiUrl, wikiRez, wikiLesen, SEITEN, suchT, netzUrl, teilS });
})(typeof window !== 'undefined' ? window : globalThis);
