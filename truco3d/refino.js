import * as THREE from "three";
import { preparaMaos, CABECA_MAO, COR_MAO, RUGOSO_MAO, NORMAL_MAO } from "./maos.js";
import { preparaPanos, vestePano } from "./panos.js";
const lerp = (a, b, t) => a + (b - a) * t;

const plana = (a) => { const e = a.itemSize; if (!a.isInterleavedBufferAttribute && !a.normalized) return { e, v: a.array instanceof Float32Array ? a.array : Float32Array.from(a.array) }; const o = new Float32Array(a.count * e), le = ["getX", "getY", "getZ", "getW"]; for (let k = 0; k < e; k++) for (let i = 0; i < a.count; i++) o[i * e + k] = a[le[k]](i); return { e, v: o }; };
export function adensa(g, minimo, prendeBorda) {
  const at = g.attributes, n = at.position.count, I = g.index.array, nI = I.length, nomes = Object.keys(at).filter((k) => k !== "skinIndex" && k !== "skinWeight");
  const A = {}; for (const k of nomes) A[k] = plana(at[k]); const Mp = (g.morphAttributes.position || []).map(plana), Mn = (g.morphAttributes.normal || []).map(plana);
  const J = at.skinIndex ? plana(at.skinIndex).v : null, S = at.skinWeight ? plana(at.skinWeight).v : null, P = A.position.v, N = A.normal.v;
  const id = new Int32Array(n), tam = 1 << (32 - Math.clz32(n * 2)), dono = new Int32Array(tam).fill(-1), X = new Int32Array(n * 3); let nid = 0;
  for (let i = 0; i < n; i++) { const x = Math.round(P[i * 3] * 5e4), y = Math.round(P[i * 3 + 1] * 5e4), z = Math.round(P[i * 3 + 2] * 5e4); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (tam - 1), j;
    while ((j = dono[h]) >= 0 && (X[j * 3] !== x || X[j * 3 + 1] !== y || X[j * 3 + 2] !== z)) h = (h + 1) & (tam - 1); if (j < 0) { dono[h] = j = nid++; X[j * 3] = x; X[j * 3 + 1] = y; X[j * 3 + 2] = z; } id[i] = j; }
  const Ns = new Float32Array(nid * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) Ns[id[i] * 3 + c] += N[i * 3 + c];
  for (let i = 0; i < nid; i++) { const l = Math.hypot(Ns[i * 3], Ns[i * 3 + 1], Ns[i * 3 + 2]); for (let c = 0; c < 3; c++) Ns[i * 3 + c] = l > .3 ? Ns[i * 3 + c] / l : 0; }
  const tA = 1 << (32 - Math.clz32(nI * 2)), tabela = () => { const a = new Int32Array(tA).fill(-1), b = new Int32Array(tA), v = new Int32Array(tA); return { v, acha(p, q) { if (p > q) { const s = p; p = q; q = s; } let h = (Math.imul(p, 73856093) ^ Math.imul(q, 19349663)) >>> 0 & (tA - 1); while (a[h] >= 0 && (a[h] !== p || b[h] !== q)) h = (h + 1) & (tA - 1); if (a[h] < 0) { a[h] = p; b[h] = q; v[h] = 0; } return h; } }; };
  const uso = prendeBorda ? tabela() : null; if (uso) for (let t = 0; t < nI; t += 3) for (let c = 0; c < 3; c++) uso.v[uso.acha(id[I[t + c]], id[I[t + (c + 1) % 3]])]++;
  const meio = tabela(), PA = new Uint32Array(nI), PB = new Uint32Array(nI), Q = new Float64Array(nI * 3); let tot = n;
  const parte = (a, b) => { const m = meio.acha(a, b); if (meio.v[m]) return meio.v[m];      // 0 = ainda não visto, -1 = não parte
    const d0 = P[b * 3] - P[a * 3], d1 = P[b * 3 + 1] - P[a * 3 + 1], d2 = P[b * 3 + 2] - P[a * 3 + 2], L = Math.hypot(d0, d1, d2); if (L < minimo || uso && uso.v[uso.acha(id[a], id[b])] === 1) return meio.v[m] = -1;
    const na = id[a] * 3, nb = id[b] * 3, sa = d0 * Ns[na] + d1 * Ns[na + 1] + d2 * Ns[na + 2], sb = -(d0 * Ns[nb] + d1 * Ns[nb + 1] + d2 * Ns[nb + 2]), q0 = -(sa * Ns[na] + sb * Ns[nb]) / 8, q1 = -(sa * Ns[na + 1] + sb * Ns[nb + 1]) / 8, q2 = -(sa * Ns[na + 2] + sb * Ns[nb + 2]) / 8, f = Math.min(1, .12 * L / (Math.hypot(q0, q1, q2) || 1)), k = tot - n;
    PA[k] = a; PB[k] = b; Q[k * 3] = q0 * f; Q[k * 3 + 1] = q1 * f; Q[k * 3 + 2] = q2 * f; return meio.v[m] = tot++; };
  const O = new Uint32Array(nI * 4); let no = 0; const poe = (a, b, c) => { O[no++] = a; O[no++] = b; O[no++] = c; };
  for (let t = 0; t < nI; t += 3) { let v0 = I[t], v1 = I[t + 1], v2 = I[t + 2], m0 = parte(v0, v1), m1 = parte(v1, v2), m2 = parte(v2, v0), s; const c = (m0 >= 0) + (m1 >= 0) + (m2 >= 0);
    if (c === 3) { poe(v0, m0, m2); poe(m0, v1, m1); poe(m2, m1, v2); poe(m0, m1, m2); }
    else if (c === 0) poe(v0, v1, v2);
    else if (c === 1) { while (m0 < 0) { s = v0; v0 = v1; v1 = v2; v2 = s; s = m0; m0 = m1; m1 = m2; m2 = s; } poe(v0, m0, v2); poe(m0, v1, v2); }
    else { while (m2 >= 0) { s = v0; v0 = v1; v1 = v2; v2 = s; s = m0; m0 = m1; m1 = m2; m2 = s; } poe(v0, m0, v2); poe(m0, m1, v2); poe(m0, v1, m1); } }
  const nv = tot - n, estica = ({ e, v }) => { const o = new Float32Array(tot * e); o.set(v.length === n * e ? v : v.subarray(0, n * e)); for (let k = 0, p = n * e; k < nv; k++) { const a = PA[k] * e, b = PB[k] * e; for (let c = 0; c < e; c++) o[p++] = (v[a + c] + v[b + c]) / 2; } return o; };
  const r = new THREE.BufferGeometry(); for (const s of nomes) { const e = A[s].e, v = A[s].v, o = estica(A[s]);
    if (s === "position") for (let k = 0; k < nv; k++) for (let c = 0; c < 3; c++) o[(n + k) * 3 + c] = (P[PA[k] * 3 + c] + P[PB[k] * 3 + c]) / 2 + Q[k * 3 + c];
    if (s === "normal") for (let k = 0; k < nv; k++) { const a = PA[k] * 3, b = PB[k] * 3, x = (v[a] + v[b]) / 2 + 0, y = (v[a + 1] + v[b + 1]) / 2 + 0, z = (v[a + 2] + v[b + 2]) / 2 + 0, l = Math.hypot(x, y, z) || 1, p = (n + k) * 3; o[p] = x / l; o[p + 1] = y / l; o[p + 2] = z / l; }
    r.setAttribute(s, new THREE.BufferAttribute(o, e)); }
  if (J) { const j = new Uint16Array(tot * 4), w = new Float32Array(tot * 4), kj = new Float64Array(8), kw = new Float64Array(8); for (let i = 0; i < n * 4; i++) { j[i] = J[i]; w[i] = S[i]; }
    for (let k = 0; k < nv; k++) { let m = 0; for (let z = 0; z < 8; z++) { const i = (z < 4 ? PA[k] : PB[k]) * 4 + (z & 3); if (!S[i]) continue; let q = 0; while (q < m && kj[q] !== J[i]) q++; if (q === m) { kj[m] = J[i]; kw[m++] = 0; } kw[q] += S[i]; }
      for (let x = 1; x < m; x++) { const a = kj[x], b = kw[x]; let y = x - 1; while (y >= 0 && kw[y] < b) { kj[y + 1] = kj[y]; kw[y + 1] = kw[y]; y--; } kj[y + 1] = a; kw[y + 1] = b; }
      if (m > 4) m = 4; let t = 0; for (let c = 0; c < m; c++) t += kw[c]; t ||= 1; for (let c = 0; c < m; c++) { j[(n + k) * 4 + c] = kj[c]; w[(n + k) * 4 + c] = kw[c] / t; } }
    r.setAttribute("skinIndex", new THREE.BufferAttribute(j, 4)); r.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4)); }
  if (Mp.length) r.morphAttributes.position = Mp.map((m) => new THREE.BufferAttribute(estica(m), 3)); if (Mn.length) r.morphAttributes.normal = Mn.map((m) => new THREE.BufferAttribute(estica(m), 3));
  r.morphTargetsRelative = g.morphTargetsRelative; r.setIndex(new THREE.BufferAttribute(tot < 65536 ? new Uint16Array(O.subarray(0, no)) : O.slice(0, no), 1)); r.userData = g.userData; return r;
}

const COMUM = `
float gPele = 1.0, gSangue = 0.0, gSombra = 1.0;
vec3 ombro(vec3 c){ float m = max(c.r, max(c.g, c.b)), k = .70; if (m <= k) return c; float n = k + (1.0 - k) * (1.0 - exp(-(m - k) / (1.0 - k))); vec3 r = c * n / m; return mix(r, vec3(n), .12 * smoothstep(k, 1.5, m)); }   // o claro dobra antes de estourar
`;
const SOMBRA = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float sombraMole(sampler2D m, vec2 tam, float b, float raio, vec4 c){ c.xyz /= c.w; c.z += b; if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, s = 0.0; for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + .5) * .1) * raio / tam.x, t = a + float(i) * 2.3999632; s += texture2DCompare(m, c.xy + vec2(cos(t), sin(t)) * r, c.z); } return s * .1; }
#endif
vec3 corSombra(float s, float f){ s = mix(1.0, s, f); return mix(vec3(s), vec3(pow(max(s, 1e-4), .78), s, s * (.97 + .03 * s)), gPele); }
`;
export function luzes(sh, { lampada, chave, pele, abre = "vec3(.24, .11, .07)" }) {
  let c = THREE.ShaderChunk.lights_fragment_begin; const a = c.length;
  c = c.replace(/getShadow\( directionalShadowMap\[ i \], directionalLightShadow\.shadowMapSize, directionalLightShadow\.shadowBias, directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \) : 1\.0/, `corSombra(sombraMole(directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ]), ${chave.toFixed(2)}) : vec3(1.0)`)
    .replace(/getShadow\( spotShadowMap\[ i \], spotLightShadow\.shadowMapSize, spotLightShadow\.shadowBias, spotLightShadow\.shadowRadius, vSpotLightCoord\[ i \] \) : 1\.0/, (s) => `corSombra(${s.replace(" : 1.0", "")}, ${lampada}) : vec3(1.0)`);
  if (c.length === a) console.error("refino: a sombra não entrou");
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>" + COMUM).replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>" + SOMBRA).replace("#include <lights_fragment_begin>", c)
    .replace("#include <opaque_fragment>", "outgoingLight = ombro(outgoingLight);\n#include <opaque_fragment>");
  if (pele) sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace("reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
    `vec3 abre = ${abre} * gPele; vec3 dif = clamp((dot(geometryNormal, directLight.direction) + abre) / (1.0 + abre), 0.0, 1.0); reflectedLight.directDiffuse += mix(vec3(dotNL), dif * dif * (3.0 - 2.0 * dif) * .35 + dif * .65, gPele) * directLight.color * BRDF_Lambert( material.diffuseColor );`));
}
const VREP = (sh, ruido) => { if (!/varying vec3 vRep;/.test(sh.vertexShader)) { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRep;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRep = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRep;" + ruido); } };
const TOM = `float m1 = ruido(vRep * 38.0) * .65 + ruido(vRep * 95.0) * .35; vec3 tomP = mix(vec3(.955, .985, 1.0), vec3(1.03, .955, .90), smoothstep(.3, .72, m1)) * mix(vec3(1.0), vec3(1.03, .84, .81), gSangue * .55); diffuseColor.rgb *= mix(vec3(1.0), tomP, gPele);`;
const PORO = `{ float passo = length(fwidth(vRep)), some = smoothstep(.0009, .00025, passo) * gPele; if (some > .01) { float h0 = (ruido(vRep * 900.0) * .00010 + ruido(vRep * 430.0) * .00012) * some; vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1); vec3 gr = sign(dt) * (dFdx(h0) * r1 + dFdy(h0) * r2); vec3 nn = abs(dt) * normal - gr; if (dot(nn, nn) > 1e-24 && abs(dt) > .3 * length(cross(dpx, dpy)) && dot(nn, normal) > .35 * length(nn)) normal = normalize(nn); } }`;

export async function refinaPessoa(raiz, { env, ruido, base, nome = "", ajuste = {}, maos = null, panos = null }) {
  const [mao, roupa] = await Promise.all([maos ? preparaMaos(raiz, maos) : null, panos ? preparaPanos(raiz, panos) : {}]);
  const L = new THREE.TextureLoader(), tx = async (n) => { const t = await L.loadAsync(base + n); t.flipY = false; t.anisotropy = 8; return t; }, [rel, mapa] = await Promise.all([tx("relevo.jpg"), tx("mapa.jpg")]), vistos = new Set();
  const MIN = { camisa: .0075, camiseta: .0075, regata: .0075, lenco: .006, pele: .0055, ...ajuste.malha }; const troca = []; let antes = 0, depois = 0;
  let cabO, pesO; raiz.traverse((o) => { if (o.isMesh && /cabeca_mat$/.test(o.material.name)) cabO = o; if (o.isMesh && o.material.name === "pescoco") pesO = o; }); if (cabO && pesO) emenda(cabO, pesO);
  raiz.traverse((o) => { if (!o.isMesh) return; const m = o.material, nm = m.name || "", t0 = o.geometry.index ? o.geometry.index.count / 3 : 0; antes += t0;
    if (MIN[nm]) { const longe = o.geometry, d = adensa(longe, MIN[nm], nm === "pele"); if (nm === "pele") for (const g of [longe, d]) { o.geometry = g; sangueDaMao(o); } o.geometry = d; troca.push({ o, longe, perto: d }); }
    depois += o.geometry.index ? o.geometry.index.count / 3 : 0;
    const cab = /cabeca_mat$/.test(nm), palp = /^palpebra/.test(nm), pesc = nm === "pescoco", pele = nm === "pele", pano = (ajuste.pano || /^(camisa|camiseta|regata|lenco)$/).test(nm), olho = /^olho_mat/.test(nm);
    if (!(cab || palp || pesc || pele || pano || olho || nm === "unha")) return; o.receiveShadow = true; if (vistos.has(m)) return; vistos.add(m); const ant = cab ? null : m.onBeforeCompile;
    if (cab) { m.normalMap = rel; m.normalScale.set(1, 1); m.roughness = 1; m.envMapIntensity = .8; } else if (pesc || palp) { m.roughness = .60; m.envMapIntensity = .8; } else if (pele) { m.roughness = .60; m.envMapIntensity = .82; } else if (pano) m.envMapIntensity = .85;
    m.onBeforeCompile = (sh, r) => {
      if (pele) VREP(sh, ruido); else if (ant) ant(sh, r);
      const carne = cab || palp || pesc || pele; luzes(sh, { lampada: olho ? ".35" : cab ? "mix(1.0, .30, vLivre)" : palp ? ".30" : "1.0", chave: olho ? .8 : 1, pele: carne, abre: ajuste.abre }); if (!carne) { sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0"); if (pano && roupa[nm]) vestePano(sh, roupa[nm]); return; }
      VREP(sh, ruido);
      if (pele) { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aSangue; varying float vSangue;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSangue = aSangue;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSangue;"); }
      if (pele && mao) { sh.uniforms.uMao = { value: mao.mapa }; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>" + CABECA_MAO); }
      if (cab) { sh.uniforms.uPele = { value: mapa }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aLivre; varying float vLivre;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLivre = aLivre;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uPele; varying float vLivre;"); if (ajuste.queixoClaro) queixoClaro(sh, m, ajuste.queixoClaro); }
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + (cab ? `vec3 mp = texture2D(uPele, vMapUv).rgb; mp = mix(vec3(1.0, .60, .40), mp, smoothstep(0.0, 1.0, vLivre)); gPele = smoothstep(.08, .36, mp.b); gSangue = clamp((mp.b - .4) / .6, 0.0, 1.0); float oc = mp.r;` : pele ? `${mao ? COR_MAO(mao) : "gSangue = vSangue; float oc = 1.0;"} diffuseColor.rgb *= ${ajuste.tomMao || "vec3(.85, .98, 1.03)"};` : "float oc = 1.0;")
          + TOM + "\nvec3 ocC = mix(vec3(oc), pow(vec3(max(oc, .02)), vec3(.80, .96, 1.04)), gPele); diffuseColor.rgb *= mix(vec3(1.0), ocC, " + (pele && mao ? ".85" : ".45") + ");")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + (cab ? "roughnessFactor = mp.g;" : pele && mao ? RUGOSO_MAO(mao) : ""))
        .replace("#include <normalmap_pars_fragment>", THREE.ShaderChunk.normalmap_pars_fragment.replace(/float scale = \( ?det == 0\.0 ?\) \? 0\.0 : inversesqrt\( ?det ?\);/, "float scale = det > 1e-26 ? inversesqrt( det ) : 0.0;"))   // conta inválida no relevo virava pontinho escuro na pele
        .replace("#include <normal_fragment_maps>", (cab ? THREE.ShaderChunk.normal_fragment_maps.replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale * mix(1.25, 1.0, gPele) * vLivre;") : pele && mao ? NORMAL_MAO : "#include <normal_fragment_maps>") + "\n" + PORO)
        .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= ocC; reflectedLight.indirectSpecular *= oc * oc; reflectedLight.directSpecular *= mix(.35, 1.0, oc);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{ float bd = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6); totalEmissiveRadiance += diffuseColor.rgb * " + (ajuste.contorno || "vec3(.20, .09, .045)") + " * bd * gPele; }"); };
    m.customProgramCacheKey = () => "refino-" + (mao ? "m-" : "") + (roupa[nm] ? "p-" : "") + nome + nm.replace(/_[DE]$/, ""); m.needsUpdate = true; });
  let era = true; const perto = (sim) => { if (sim === era) return; era = sim; for (const t of troca) t.o.geometry = sim ? t.perto : t.longe; };
  return { antes, depois, perto };
}
function queixoClaro(sh, m, forca) {
  const c = THREE.ShaderChunk.envmap_physical_pars_fragment, a = "vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );"; if (!c.includes(a)) return console.error("refino: o queixo claro não entrou");
  sh.uniforms.uQueixo = m.userData.queixo = { value: forca };
  sh.fragmentShader = sh.fragmentShader.replace("#include <envmap_physical_pars_fragment>", "uniform float uQueixo;\n" + c.replace(a, a + " if (worldNormal.y < 0.0) { worldNormal.y *= mix(1.0, smoothstep(.45, .92, -worldNormal.y), uQueixo * vLivre * gPele); worldNormal = normalize(worldNormal); }"));
}
function emenda(cab, pes) {
  const P = cab.geometry.attributes.position, Q = pes.geometry.attributes.position, k = (a, i) => Math.round(a.getX(i) * 2e4) + "," + Math.round(a.getY(i) * 2e4) + "," + Math.round(a.getZ(i) * 2e4), s = new Set(); for (let i = 0; i < P.count; i++) s.add(k(P, i));
  const v = []; for (let i = 0; i < Q.count; i++) if (s.has(k(Q, i))) v.push([Q.getX(i), Q.getY(i), Q.getZ(i)]); const o = new Float32Array(P.count).fill(1); if (v.length < 20) console.error("refino: não achei a emenda do pescoço", v.length);
  const topo = Math.max(...v.map((q) => q[1])) + .04; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > topo) continue; let d = 1; for (const q of v) d = Math.min(d, (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2); o[i] = Math.min(1, Math.sqrt(d) / .03); }
  cab.geometry.setAttribute("aLivre", new THREE.BufferAttribute(o, 1));
}
function sangueDaMao(o) {
  const sk = o.skeleton, g = o.geometry, n = g.attributes.position.count, s = new Float32Array(n), v = new THREE.Vector3(), J = [], m = new THREE.Matrix4();
  sk.bones.forEach((b, i) => { const r = /Hand(Thumb|Index|Middle|Ring|Pinky)([1-4])$/.exec(b.name), c = /ForeArm$/.test(b.name); if (r || c) J.push([new THREE.Vector3().setFromMatrixPosition(m.copy(sk.boneInverses[i]).invert()).applyMatrix4(new THREE.Matrix4().copy(o.bindMatrix).invert()), c ? .034 : r[2] === "1" ? .013 : r[2] === "4" ? .011 : .009, c ? .5 : r[2] === "1" ? .75 : r[2] === "4" ? .8 : .55]); });
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i); let x = 0; for (const [p, r, f] of J) x = Math.max(x, f * Math.exp(-v.distanceToSquared(p) / (2 * r * r))); s[i] = x; } g.setAttribute("aSangue", new THREE.BufferAttribute(s, 1));
}

export function montaLuzNova(scene, { chave = [0xffdfae, 2.25], sol = [0xffcb98, 1.4], ceu = [0xc4ccff, .8] } = {}) {   // cada cenário pode dar a sua cor de luz
  const dir = (cor, f, s) => { const d = new THREE.DirectionalLight(cor, f); d.visible = false; if (s) { d.castShadow = true; d.shadow.mapSize.set(1024, 1024); const c = d.shadow.camera; c.left = -.46; c.right = .46; c.bottom = -.62; c.top = .34; c.near = .2; c.far = 3; d.shadow.bias = -.0012; d.shadow.normalBias = .006; d.shadow.radius = 5.5; } scene.add(d, d.target); return d; };
  const K = { chave: dir(...chave, true), sol: dir(...sol), ceu: dir(...ceu), P: { chave: new THREE.Vector3(.62, .60, -.66), sol: new THREE.Vector3(-.78, .34, .60), ceu: new THREE.Vector3(.80, .30, .60) }, alvo: new THREE.Vector3(), ligada: false };
  K.liga = (sim, onde) => { K.ligada = sim; for (const k of ["chave", "sol", "ceu"]) { K[k].visible = sim; if (sim && onde) { K[k].target.position.copy(onde); K[k].position.copy(onde).addScaledVector(K.P[k], 1.5); } } }; return K;
}
