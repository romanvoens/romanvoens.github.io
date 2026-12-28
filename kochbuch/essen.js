/* Erkennt Gerichte auf einem Foto, läuft neben der App her.
   Modell: Google AIY Vision Food V1 (MobileNet V1, Apache-Lizenz 2.0), Gewichte auf 8 Bit verkleinert */
let X = null, ein = 0;
onmessage = async e => {
  const d = e.data;
  try {
    if (d.b) { let r; try { r = await WebAssembly.instantiate(d.w, {}); } catch (x) { r = await WebAssembly.instantiate(d.w0, {}); } X = r.instance.exports; const p = X.platz(d.b.byteLength); new Uint8Array(X.memory.buffer).set(new Uint8Array(d.b), p); ein = X.laden(p); if (!ein) throw new Error('Speicher'); postMessage({ bereit: 1 }); return; }
    const S = new Float32Array(2024); for (const b of d.B) { const q = new Uint8ClampedArray(b), a = new Float32Array(X.memory.buffer, ein, 192 * 192 * 3); for (let i = 0, j = 0; i < q.length; i += 4) { a[j++] = (q[i] - 128) / 128; a[j++] = (q[i + 1] - 128) / 128; a[j++] = (q[i + 2] - 128) / 128; }
      const l = new Float32Array(X.memory.buffer, X.rechne(), 2024); let m = -1e9, s = 0; for (const v of l) if (v > m) m = v; const o = l.map(v => { const y = Math.exp(v - m); s += y; return y; }); o.forEach((v, i) => { S[i] += v / s / d.B.length; }); }
    postMessage({ id: d.id, p: [...S].map(v => Math.round(v * 1e4) / 1e4) });
  } catch (x) { postMessage({ id: d.id, fehler: String(x && x.message || x) }); }
};
