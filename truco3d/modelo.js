async function infla(z) {
  if (typeof DecompressionStream === "function") return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return (await import("https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js")).gunzipSync(z);   // iPhone antigo (antes do iOS 16.4)
}
export function bytes64(t) { const s = atob(t), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i); return z; }
export async function abreModelo(txt) {
  if (!txt.startsWith('{"gz":')) return txt;
  const g = JSON.parse(txt);
  const z = await infla(bytes64(g.gz)), partes = g.partes, BV = g.bufferViews; delete g.gz; delete g.partes; let p = 0;
  const b = new Uint8Array(BV.reduce((m, v) => Math.max(m, (v.byteOffset || 0) + v.byteLength), 0));
  BV.forEach((v, i) => { const h = partes[i], o = v.byteOffset || 0, L = v.byteLength;
    if (h.length) { const [t, c, q, w, d] = h, T = [Float32Array, Uint16Array, Uint32Array, Int16Array][t], S = new T(b.buffer, o, L / T.BYTES_PER_ELEMENT), m = S.length / c;
      for (let k = 0; k < c; k++) { const p1 = p + m, p2 = p1 + m, p3 = p2 + m; let a = 0; for (let j = 0, s = k; j < m; j++, s += c) { let r = z[p + j]; if (w > 1) { r |= z[p1 + j] << 8; if (w > 2) { r |= z[p2 + j] << 16; if (w > 3) r |= z[p3 + j] << 24; } } r = (r >>> 1) ^ -(r & 1); if (d) r = a = a + r | 0; S[s] = r * q; } p += m * w; } }
    else if (h < 2) { b.set(z.subarray(p, p + L), o); p += L; }
    else { const n = L / h; for (let k = 0; k < h; k++) { let a = 0; for (let j = 0, s = o + k; j < n; j++, p++, s += h) { a = (a + z[p]) & 255; b[s] = a; } } } });
  g.buffers = [{ byteLength: b.length }]; const j = new TextEncoder().encode(JSON.stringify(g)), nj = (j.length + 3) & ~3, nb = (b.length + 3) & ~3, u = new Uint8Array(28 + nj + nb), d = new DataView(u.buffer);
  d.setUint32(0, 0x46546C67, true); d.setUint32(4, 2, true); d.setUint32(8, u.length, true); d.setUint32(12, nj, true); d.setUint32(16, 0x4E4F534A, true); u.fill(32, 20, 20 + nj); u.set(j, 20); d.setUint32(20 + nj, nb, true); d.setUint32(24 + nj, 0x004E4942, true); u.set(b, 28 + nj);
  return u.buffer;
}

export async function abreFios(j) {
  if (j.fios) return bytes64(j.fios).buffer; const z = await infla(bytes64(j.gz)), h = j.cab, al = (n) => Math.ceil(n / 4) * 4, b = new ArrayBuffer(24 + [h[2], h[3]].reduce((s, n) => s + al(n * 18) + n * 12, 0) + al(h[3] * h[4] * 6) + al(h[5] * 4)); new Uint32Array(b, 0, 6).set(h); let p = 0, o = 24;
  const num = (n, c, w, q) => { const S = new Int16Array(b, o, n * c); o += al(n * c * 2); for (let k = 0; k < c; k++) { for (let i = 0, s = k; i < n; i++, s += c) { let r = z[p + i]; if (w > 1) { r |= z[p + n + i] << 8; if (w > 2) r |= z[p + 2 * n + i] << 16; } S[s] = ((r >>> 1) ^ -(r & 1)) * q; } p += n * w; } return S; };
  const cru = (n, c) => { const S = new Uint8Array(b, o, n * c); o += al(n * c); for (let k = 0; k < c; k++) for (let i = 0, s = k; i < n; i++, s += c) S[s] = z[p++]; };
  for (const [n, w] of [[h[2], j.w[0]], [h[3], j.w[1]]]) { const S = num(n, 9, w, 4); for (let i = 0; i < n * 9; i += 9) for (let c = 0; c < 3; c++) { S[i + 3 + c] += S[i + c]; S[i + 6 + c] += 2 * S[i + 3 + c] - S[i + c]; } cru(n, 4); cru(n, 8); }
  num(h[3], h[4] * 3, j.w[2], 16); cru(h[5], 4); return b;
}
