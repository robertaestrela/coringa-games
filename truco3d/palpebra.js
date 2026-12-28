import * as THREE from "three";
import { bytes64 } from "./modelo.js";
import { fitaSolta } from "./fios.js";
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const abre64 = (T, t) => new T(bytes64(t).buffer);

function peleDaPalpebra(cab) {
  const o = cab.material, m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMap: o.envMap, envMapIntensity: o.envMapIntensity, side: THREE.DoubleSide }); m.name = "palpebra_viva"; m.color.copy(o.color);
  m.onBeforeCompile = (sh, r) => { o.onBeforeCompile(sh, r); const de = "texture2D(uPele, vMapUv).rgb"; if (!sh.fragmentShader.includes(de)) console.error("pálpebra: não achei o mapa de pele na pálpebra");
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aCorP, aMapaP; varying vec3 vCorP, vMapaP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCorP = aCorP * aCorP; vMapaP = aMapaP;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCorP, vMapaP;").replace("#include <map_fragment>", "diffuseColor.rgb *= vCorP;").replace(de, "vMapaP"); };
  m.customProgramCacheKey = () => "palpebra-pele"; return m;
}

export default async function palpebra(raiz, { env }, { dados: onde, cilios = [64, 34], comprido = 1, cor = [.055, .030, .022] }) {
  let cab; raiz.traverse((o) => { if (o.isMesh && /cabeca_mat$/.test(o.material.name)) cab = o; }); const dados = await (await fetch(onde)).json(), L = []; const mat = peleDaPalpebra(cab);
  for (const s of ["D", "E"]) {
    const D = dados[s], { nc, cobre, nl } = D, nr = cobre + nl - 1, c = D.centro, sg = s === "E" ? 1 : -1, pos = abre64(Int16Array, D.pos), nor = abre64(Int16Array, D.nor), tinta = abre64(Uint8Array, D.tinta), A = abre64(Int16Array, D.A), B = abre64(Int16Array, D.B);
    const sup = raiz.getObjectByName("cilio_" + s), inf = raiz.getObjectByName("contorno_olho_" + s), velha = raiz.getObjectByName("palpebra_" + s), casa = new THREE.Group(); casa.name = "casa_palpebra_" + s; casa.position.copy(sup.position); casa.quaternion.copy(sup.quaternion); casa.scale.copy(sup.scale); sup.parent.add(casa);
    const g = new THREE.BufferGeometry(), P = new Float32Array(nc * nr * 3), N = new Float32Array(nc * nr * 3), C = new Float32Array(nc * nr * 3), M = new Float32Array(nc * nr * 3), I = [];
    for (let j = 0; j < nc - 1; j++) for (let i = 0; i < nr - 1; i++) { const a = j * nr + i, b = a + nr; sg > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
    const at = (v, n) => { const a = new THREE.BufferAttribute(v, n); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute("position", at(P, 3)); g.setAttribute("normal", at(N, 3)); g.setAttribute("aCorP", at(C, 3)); g.setAttribute("aMapaP", at(M, 3)); g.setAttribute("aLivre", new THREE.BufferAttribute(new Float32Array(nc * nr).fill(1), 1)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V3(...c), .05);
    const chapa = new THREE.Mesh(g, mat); chapa.name = "palpebra_viva_" + s; chapa.receiveShadow = true; chapa.visible = false; casa.add(chapa);
    const [nS, nI] = cilios, ex = [], raizes = []; let sd = s === "D" ? 11 : 29; const al = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < nS + nI; i++) { const cima = i < nS, t = Math.min(.985, Math.max(.015, ((cima ? i : i - nS) + al()) / (cima ? nS : nI))), c1 = (cima ? .0030 + .0022 * t : .0014 + .0008 * t) * (.7 + .5 * al()) * comprido, ab = sg * ((t - .5) * 1.1 + (al() - .5) * .35); raizes.push({ cima, j: t * (nc - 1), c: c1, ab, a: al() }); ex.push(cima ? .00030 : .00020, al()); }
    const F = fitaSolta(nS + nI, ex, { env, cor }); F.malha.name = "cilio_vivo_" + s; casa.add(F.malha);
    const tp = sup.geometry.attributes.position; L.push({ D, s, sg, nc, nr, nl, cobre, c, pos, nor, tinta, A, B, sup, inf, velha, chapa, g, P, N, C, M, F, raizes, tp, tubo: null, era: -9 });
  }
  const borda = V3(), lerp = (a, b, k) => a + (b - a) * k;
  const pego = (q, j, r, e) => { const a = Math.min(q.nc - 2, Math.floor(j)), f = j - a, r0 = Math.min(q.nr - 2, Math.floor(r)), h = r - r0, p = (x, y) => q.pos[(x * q.nr + y) * 3 + e]; return lerp(lerp(p(a, r0), p(a, r0 + 1), h), lerp(p(a + 1, r0), p(a + 1, r0 + 1), h), f); };
  const linha = (q, V, j, e) => { const a = Math.min(q.nc - 2, Math.floor(j)), f = j - a; return lerp(V[a * 3 + e], V[(a + 1) * 3 + e], f); };
  function ondeBorda(q, j, k) { const kk = Math.max(0, k), r = q.cobre - 1 + kk * (q.nl - 1), v = [0, 1, 2].map((e) => (k < 0 ? linha(q, q.A, j, e) + k * (linha(q, q.B, j, e) - linha(q, q.A, j, e)) : pego(q, j, r, e) + (linha(q, q.A, j, e) - pego(q, j, q.cobre - 1, e)) * (1 - ss(0, .35, kk)) + (linha(q, q.B, j, e) - pego(q, j, q.nr - 1, e)) * ss(.65, 1, kk)) * 1e-6 + q.c[e]); return borda.set(...v); }
  function fecha(q, k) {
    const { nc, nr, nl, cobre, c, pos, nor, tinta, P, N, C, M } = q, kk = Math.max(0, k), sobe = ss(.02, .25, kk); q.chapa.visible = kk > .02; q.inf.visible = kk < .80;
    if (q.chapa.visible) { for (let j = 0; j < nc; j++) for (let i = 0; i < nr; i++) { const r = i < cobre ? i : cobre - 1 + (i - cobre + 1) * kk, r0 = Math.min(nr - 2, Math.floor(r)), h = r - r0, a = (j * nr + r0) * 3, o = (j * nr + i) * 3, alto = (i < cobre ? (i === 0 ? -.00012 : .00022 * sobe * Math.min(1, i / 2)) : .00022 * sobe * (1 - (i - cobre + 1) / (nl - 1))) - (q.D.pontas === 2 ? .00030 * Math.max(0, 1 - Math.min(j, nc - 1 - j) / 2) : 0); let l = 0;
        for (let e = 0; e < 3; e++) { N[o + e] = lerp(nor[a + e], nor[a + 3 + e], h); l += N[o + e] ** 2; } l = Math.sqrt(l); for (let e = 0; e < 3; e++) { N[o + e] /= l; P[o + e] = lerp(pos[a + e], pos[a + 3 + e], h) * 1e-6 + c[e] + N[o + e] * alto; }
        const u = (j * nr + r0) * 6; for (let e = 0; e < 3; e++) { C[o + e] = Math.pow(lerp(tinta[u + e], tinta[u + 6 + e], h) / 255, 1.1); M[o + e] = lerp(tinta[u + 3 + e], tinta[u + 9 + e], h) / 255; } }
      for (const n of ["position", "normal", "aCorP", "aMapaP"]) q.g.attributes[n].needsUpdate = true; }
    q.tubo.forEach((t, i) => { ondeBorda(q, t.j, k); q.tp.setXYZ(i, t.x + borda.x - lerp(t.a[0], t.b[0], k), t.y + borda.y - lerp(t.a[1], t.b[1], k), t.z + borda.z - lerp(t.a[2], t.b[2], k)); }); q.tp.needsUpdate = true;
    const a = q.F.pontos.array, d0 = V3(), d1 = V3(); q.raizes.forEach((f, i) => { if (f.cima) { ondeBorda(q, f.j, k); const y0 = lerp(.10, -.80 - .25 * f.a, kk); d0.set(f.ab, y0, 1).normalize(); /* a meio caminho o fio fica reto: raiz descendo com ponta subindo vira gancho de frente */ d1.set(f.ab * lerp(1.2, 1.9, kk), lerp(lerp(.95, -.42 + .20 * f.a, kk), y0 - .10, Math.pow(4 * kk * (1 - kk), .6)), lerp(.7, 1, kk)).normalize(); } else { if (q.era > -9 && !q.solta) return; borda.set(...[0, 1, 2].map((e) => linha(q, q.B, f.j, e) * 1e-6 + q.c[e])); d0.set(f.ab, -.30, 1).normalize(); d1.set(f.ab * 1.3, -1, .5).normalize(); }
      const w = [borda.x, borda.y, borda.z + .0002], m = [0, 1, 2].map((e) => w[e] + d0.getComponent(e) * f.c * .5); a.set([...w, ...m, ...m.map((v, e) => v + d1.getComponent(e) * f.c * .5)], i * 9); }); q.F.pontos.needsUpdate = true;
  }
  return { perto(sim) { for (const q of L) {
    if (!q.tubo) { const v = raiz.getObjectByName("fios_cilio_" + q.s); if (v) { v.parent.remove(v); v.geometry.dispose(); } q.velha.visible = false;      // saem a casca antiga e os cílios antigos
      const x0 = q.A[0], x1 = q.A[(q.nc - 1) * 3]; q.tubo = Array.from({ length: q.tp.count }, (_, i) => { const x = q.tp.getX(i), y = q.tp.getY(i), z = q.tp.getZ(i), j = Math.max(0, Math.min(q.nc - 1, ((x - q.c[0]) * 1e6 - x0) / (x1 - x0) * (q.nc - 1))), l = (V) => [0, 1, 2].map((e) => linha(q, V, j, e) * 1e-6 + q.c[e]); return { x, y, z, j, a: l(q.A), b: l(q.B) }; }); }
    q.F.malha.visible = sim; const k = Math.max(-.15, Math.min(1, q.sup.morphTargetInfluences[0])); if (Math.abs(k - q.era) < .003) continue; fecha(q, k); q.era = k; } } };
}
