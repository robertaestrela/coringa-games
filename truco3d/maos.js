import * as THREE from "three";
import { bytes64 } from "./modelo.js";
const bytes = (t, T) => { const b = bytes64(t); return new T(b.buffer); }, GUARDA = {};
const textura = (u) => GUARDA[u] ||= new THREE.TextureLoader().loadAsync(u).then((t) => { t.flipY = false; t.anisotropy = 8; return t; });

function poeUV(g, D) {
  const uv = bytes(D.uv, Uint16Array), or = bytes(D.origem, Uint16Array), tr = bytes(D.troca, Uint32Array), n = D.n, tot = n + or.length; if (g.attributes.position.count !== n) { console.error("maos: a malha mudou, refaça o mapa", g.attributes.position.count, n); return false; }
  const le = ["getX", "getY", "getZ", "getW"], copia = (a) => { const e = a.itemSize, inteiro = /^(Uint8|Uint16|Uint32)Array$/.test(a.array.constructor.name) && !a.normalized, o = new (inteiro ? Uint16Array : Float32Array)(tot * e); if (!a.isInterleavedBufferAttribute && !a.normalized && a.array.length === n * e) { const v = a.array; o.set(v); for (let i = n; i < tot; i++) for (let c = 0; c < e; c++) o[i * e + c] = v[or[i - n] * e + c]; } else for (let i = 0; i < tot; i++) { const v = i < n ? i : or[i - n]; for (let c = 0; c < e; c++) o[i * e + c] = a[le[c]](v); } return new THREE.BufferAttribute(o, e); };
  for (const k of Object.keys(g.attributes)) g.setAttribute(k, copia(g.attributes[k])); for (const k of Object.keys(g.morphAttributes)) g.morphAttributes[k] = g.morphAttributes[k].map(copia);
  const f = new Float32Array(tot * 2); for (let i = 0; i < f.length; i++) f[i] = uv[i] / 65535; g.setAttribute("uv", new THREE.BufferAttribute(f, 2)); const I = Uint32Array.from(g.index.array); for (let i = 0; i < tr.length; i += 2) I[tr[i]] = tr[i + 1]; g.setIndex(new THREE.BufferAttribute(I, 1)); return true;
}
function limpaUnha(pele, unha) {
  const k = (p, i) => Math.round(p.getX(i) * 2e4) + "," + Math.round(p.getY(i) * 2e4) + "," + Math.round(p.getZ(i) * 2e4), s = new Set(), U = unha.attributes.position; for (let i = 0; i < U.count; i++) s.add(k(U, i));
  for (const g of [pele, unha]) { const P = g.attributes.position, c = g.attributes.color; if (!c) continue; for (let i = 0; i < c.count; i++) if (g === unha || s.has(k(P, i))) c.setXYZ(i, c.getX(i) / 1.10, c.getY(i) / 1.06, c.getZ(i) / 1.12); }
}
export async function preparaMaos(raiz, maos) {
  const { uv, tipo = "assets/maos/mao-", relevo = 1.35 } = maos, [D, rel, mapa] = await Promise.all([fetch(uv).then((r) => r.json()), textura(tipo + "relevo.jpg"), textura(tipo + "mapa.jpg")]); let pele, unha;
  raiz.traverse((o) => { if (o.isMesh && o.material.name === "pele") pele = o; if (o.isMesh && o.material.name === "unha") unha = o; }); if (!pele || !unha) { console.error("maos: não achei a pele"); return null; }
  for (const [o, k] of [[pele, "pele"], [unha, "unha"]]) { o.geometry = o.geometry.clone(); if (!poeUV(o.geometry, D[k])) return null; } limpaUnha(pele.geometry, unha.geometry); unha.material = pele.material; pele.material.normalMap = rel; pele.material.normalScale.setScalar(relevo); return { ...maos, mapa };
}
export const CABECA_MAO = "\nuniform sampler2D uMao; float gUnha = 0.0;";
export const COR_MAO = ({ palma = "vec3(1.10, .985, .95)", veia = "vec3(.84, .90, 1.0)", unha = "vec3(1.10, .97, .98)", ponta = "vec3(.80, .70, .60)", esmalte = 0 }) => `
vec3 rm = texture2D(normalMap, vNormalMapUv).rgb, mm = texture2D(uMao, vNormalMapUv).rgb; gUnha = smoothstep(.26, .42, rm.b); float lua = smoothstep(.58, .66, rm.b) * (1.0 - smoothstep(.70, .76, rm.b)), pt = smoothstep(.80, .94, rm.b), pv = (mm.g - .5) * 2.0;
gSangue = mm.b; gPele = 1.0 - gUnha; float oc = mm.r; diffuseColor.rgb *= mix(vec3(1.0), ${palma}, clamp(pv, 0.0, 1.0)) * mix(vec3(1.0), ${veia}, clamp(-pv * 1.3, 0.0, 1.0));
${esmalte ? `diffuseColor.rgb = mix(diffuseColor.rgb, ${unha}, gUnha);` : `diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(diffuseColor.rgb * ${unha} + .035, diffuseColor.rgb + .10, lua), ${ponta}, pt * .85), gUnha);`}`;
export const RUGOSO_MAO = ({ brilho = .34 }) => `roughnessFactor = mix(mix(.62, .54, clamp(gSangue * 1.2, 0.0, 1.0)), ${brilho.toFixed(3)}, gUnha);`;
export const NORMAL_MAO = THREE.ShaderChunk.normal_fragment_maps.replace("mapN.xy *= normalScale;", "mapN.z = sqrt(max(.04, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale;");
export async function vesteMaosJogador(raiz, { uv = "assets/maos/pov.json", tipo = "assets/maos/fina-", relevo = 1.5 } = {}) {
  try { const [D, rel, mapa] = await Promise.all([fetch(uv).then((r) => r.json()), textura(tipo + "relevo.jpg"), textura(tipo + "mapa.jpg")]); let o; raiz.traverse((x) => { if (x.isMesh && x.material.name === "pele_pov") o = x; }); if (!o || !poeUV(o.geometry, D.pele_pov)) return null;
    o.material.normalMap = rel; o.material.normalScale.setScalar(relevo); return mapa; } catch (e) { console.error("maos do jogador: " + e.message); return null; }
}
export const COR_JOGADOR = `
vec3 mm = texture2D(uMao, vNormalMapUv).rgb; gSangue = mm.b; gPele = 1.0; float pv = (mm.g - .5) * 2.0, un = smoothstep(.26, .42, texture2D(normalMap, vNormalMapUv).b);
diffuseColor.rgb *= mix(vec3(1.0), vec3(1.07, .985, .96), clamp(pv, 0.0, 1.0)) * mix(vec3(1.0), vec3(.88, .92, 1.0), clamp(-pv * 1.3, 0.0, 1.0)) * mix(vec3(1.0), vec3(1.05, .93, .90), clamp(mm.b * 1.1, 0.0, 1.0)) * mix(mix(.62, 1.0, mm.r), 1.0, un) * vec3(.955, 1.0, 1.02) * uPele;
if (uUnha > .5) { float ub = texture2D(normalMap, vNormalMapUv).b, lu = smoothstep(.58, .66, ub) * (1.0 - smoothstep(.70, .76, ub)), pt = smoothstep(.80, .94, ub); diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(diffuseColor.rgb * vec3(1.10, .97, .98) + .035, diffuseColor.rgb + .10, lu), vec3(.80, .70, .60), pt * .85), un); }`;
export const EU_MAO = { uPele: { value: new THREE.Vector3(1, 1, 1) }, uUnha: { value: 0 }, unhas: [] };
const TOM = { taina: [[.914, .990, .778], 1], purpurina: [[1, 1, 1], 0], malandra: [[1.04, 1.12, 1.02], 1], lucia: [[1.144, .994, .733], 1], ivone: [[.63, .49, .36], 1] };
export const QUEM_POSSO_SER = Object.keys(TOM);
export function vesteEu(p) { const [c, u] = TOM[p] || TOM.taina; EU_MAO.uPele.value.set(...c); EU_MAO.uUnha.value = u; for (const m of EU_MAO.unhas) m.visible = !u; }
