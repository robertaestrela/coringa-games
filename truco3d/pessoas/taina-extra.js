import * as THREE from "three";
import { bytes64 } from "../modelo.js";
import palpebra from "../palpebra.js";
import { luzes } from "../refino.js";
import { BRILHO, luzDeFio } from "../fios.js";
const cabelo = (() => {
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), G = Math.PI / 180, macio = (x, l) => x < l * .6 ? x : l * .6 + l * .4 * Math.tanh((x - l * .6) / (l * .4));
const COR = "vec3(.0122, .0106, .0108)";      // preto da arte: um nada quente, para a luz roxa da sala não virar cabelo azul

function brilho(sh, fora = ".016", dentro = ".0065") {
  const tr = luzDeFio(sh); return (txt) => { const a = tr(txt), b = a.replace("vec3(1.0, .90, .80) * faixa(Ta, H, 90.0) * .055", `vec3(.95, .93, 1.0) * faixa(Ta, H, 46.0) * ${fora}`).replace("(material.diffuseColor * 2.2 + .012) * faixa(Tb, H, 18.0) * .22", `vec3(.96, .92, 1.0) * faixa(Tb, H, 9.0) * ${dentro}`); if (b === a) console.error("taina: o brilho do cabelo não mudou"); return b; };
}
function materia(raiz) {
  const malhas = []; raiz.traverse((o) => { if (o.isMesh && /^pelo/.test(o.material.name)) malhas.push(o); });
  for (const o of malhas) { const m = o.material; o.receiveShadow = true; o.castShadow = true; if (m.userData.feito) continue; m.userData.feito = 1; m.color.setScalar(1); m.metalness = 0; m.roughness = .74; m.envMapIntensity = .22; m.metalnessMap = m.roughnessMap = null; for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8;
    m.onBeforeCompile = (sh) => { luzes(sh, { lampada: ".55", chave: .85, pele: false }); const alvo = "#include <map_fragment>", va = "#include <skinnormal_vertex>"; if (!sh.fragmentShader.includes(alvo) || !sh.vertexShader.includes(va)) console.error("taina: a cor do cabelo não entrou");
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTanF; varying float vSai;").replace("#include <color_vertex>", "").replace(va, va + "\nvSai = min(length(color.xyz * 2.0 - 1.0), 1.0); vTanF = normalize((modelViewMatrix * vec4((skinMatrix * vec4(color.xyz * 2.0 - 1.0, 0.0)).xyz, 0.0)).xyz + vec3(1e-6));");
      sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("#include <common>", "#include <common>\nvarying vec3 vTanF; varying float vSai;" + BRILHO).replace("#include <lights_physical_pars_fragment>", brilho(sh)(THREE.ShaderChunk.lights_physical_pars_fragment)).replace("#include <color_fragment>", "")
        .replace(alvo, `float fioT = pow(texture2D(map, vMapUv).g, 1.0 / 2.2); gFio = 1.0; gTan = normalize(vTanF); gRnd = clamp(fioT, 0.0, 1.0); gLustro = smoothstep(.10, .62, fioT) * mix(.55, 1.45, smoothstep(.35, .75, fioT)); diffuseColor.rgb = ${COR} * mix(.25, 1.0, smoothstep(.05, .45, fioT)) * mix(.75, 1.7, smoothstep(.40, .85, fioT)); ${o.material.name === "pelo_mecha" ? "gLustro *= vSai * vSai * vSai; diffuseColor.rgb *= vSai;" : ""}`)
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
float cantoF = smoothstep(.08, .42, fioT) * ${o.material.name === "pelo_mecha" ? "vSai" : "1.0"}; reflectedLight.indirectSpecular *= cantoF; reflectedLight.indirectDiffuse *= mix(.5, 1.0, cantoF);`); };
    m.customProgramCacheKey = () => "taina-" + m.name; m.needsUpdate = true; }
  return malhas;
}

const SEG = 5, FITA = (() => { const p = [], i = []; for (let k = 0; k < SEG; k++) p.push(-.5, k / SEG, 0, .5, k / SEG, 0); p.push(0, 1, 0); for (let k = 0; k < SEG - 1; k++) { const a = k * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } i.push(SEG * 2 - 2, SEG * 2 - 1, SEG * 2); return { p: new Float32Array(p), i }; })();
const VERT = (nb) => `
attribute vec3 aA, aB, aC, aD; attribute vec4 aO1, aO2, aNor, aCor, aEx; uniform float uGrosso; uniform vec4 uCaixa; varying vec3 vTan; varying vec4 vFx;
mat4 ossoEm(vec2 v){ v /= 4096.0; float c = floor(v.x), fc = v.x - c, b = min(floor(v.y), ${(nb - 2).toFixed(1)}), fb = v.y - b, i = c * ${nb.toFixed(1)} + b;
  return (getBoneMatrix(i) * (1.0 - fb) + getBoneMatrix(i + 1.0) * fb) * (1.0 - fc) + (getBoneMatrix(i + ${nb.toFixed(1)}) * (1.0 - fb) + getBoneMatrix(i + ${(nb + 1).toFixed(1)}) * fb) * fc; }
vec3 poe(vec3 p, vec2 v){ return (bindMatrixInverse * (ossoEm(v) * (bindMatrix * vec4(p * uCaixa.w + uCaixa.xyz, 1.0)))).xyz; }
`, VERT_N = `
  float ft = position.y, fx = position.x; vec3 q0 = poe(aA, aO1.xy), q1 = poe(aB, aO1.zw), q2 = poe(aC, aO2.xy), q3 = poe(aD, aO2.zw);
  float a0 = ft, a1 = ft - 1.0 / 3.0, a2 = ft - 2.0 / 3.0, a3 = ft - 1.0;
  vec3 fp = q0 * (-4.5 * a1 * a2 * a3) + q1 * (13.5 * a0 * a2 * a3) + q2 * (-13.5 * a0 * a1 * a3) + q3 * (4.5 * a0 * a1 * a2);
  vec3 fT = normalize(q0 * (-4.5 * (a2 * a3 + a1 * a3 + a1 * a2)) + q1 * (13.5 * (a2 * a3 + a0 * a3 + a0 * a2)) + q2 * (-13.5 * (a1 * a3 + a0 * a3 + a0 * a1)) + q3 * (4.5 * (a1 * a2 + a0 * a2 + a0 * a1)) + vec3(1e-7));
  vec3 camO = (transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz)) / dot(modelMatrix[0].xyz, modelMatrix[0].xyz);
  vec3 fV = normalize(camO - fp), fS = normalize(cross(fT, fV)); float larg = aCor.w * ${(255 / 2e5).toFixed(8)} * uGrosso * mix(1.0, .22, ft * ft) * mix(.35, 1.0, smoothstep(0.0, .20, ft));
  fp += fS * fx * larg; vec3 nF = mat3(bindMatrixInverse) * (mat3(ossoEm(aO1.zw)) * (mat3(bindMatrix) * aNor.xyz)); vec3 objectNormal = normalize(normalize(nF) + fS * fx * .7 + fT * .10);
  #ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
  #endif
  vTan = normalize((modelViewMatrix * vec4(fT, 0.0)).xyz); vFx = vec4(ft, aEx.x, aEx.y, aEx.z);
`;
async function plantaFios(corpo, env, nb) {
  const D = await (await fetch("assets/pele/taina-cabelo.json")).json(), b = bytes64(D.fios).buffer, n = D.n; let p = 0; const pega = (T, k) => { const a = new T(b, p, n * k); p += a.byteLength; return a; };
  const pos = pega(Int16Array, 12), osso = pega(Uint16Array, 8), nor = pega(Int8Array, 4), cor = pega(Uint8Array, 4), ex = pega(Uint8Array, 4), g = new THREE.InstancedBufferGeometry(), ib = new THREE.InstancedInterleavedBuffer(pos, 12), io = new THREE.InstancedInterleavedBuffer(osso, 8);
  g.setAttribute("position", new THREE.BufferAttribute(FITA.p, 3)); g.setIndex(FITA.i); ["aA", "aB", "aC", "aD"].forEach((s, i) => g.setAttribute(s, new THREE.InterleavedBufferAttribute(ib, 3, i * 3, true))); g.setAttribute("aO1", new THREE.InterleavedBufferAttribute(io, 4, 0)); g.setAttribute("aO2", new THREE.InterleavedBufferAttribute(io, 4, 4));
  g.setAttribute("aNor", new THREE.InstancedBufferAttribute(nor, 4, true)); g.setAttribute("aCor", new THREE.InstancedBufferAttribute(cor, 4, true)); g.setAttribute("aEx", new THREE.InstancedBufferAttribute(ex, 4, true)); g.instanceCount = n;
  const Qm = new THREE.Matrix4().setPosition(...D.no0).multiply(corpo.skeleton.boneInverses[0]), sq = Math.hypot(...Qm.elements.slice(0, 3)), orq = V(...D.origem).sub(V().setFromMatrixPosition(Qm)).divideScalar(sq);
  const u = { uGrosso: { value: 1 }, uCaixa: { value: new THREE.Vector4(orq.x, orq.y, orq.z, D.escala / sq) } }, m = new THREE.MeshStandardMaterial({ roughness: .66, metalness: 0, envMap: env, envMapIntensity: .22, side: THREE.DoubleSide }); m.name = "fio";
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); luzes(sh, { lampada: ".55", chave: .85, pele: false });
    sh.vertexShader = sh.vertexShader.replace("#include <skinning_pars_vertex>", "#include <skinning_pars_vertex>" + VERT(nb)).replace("#include <beginnormal_vertex>", VERT_N).replace("#include <begin_vertex>", "vec3 transformed = fp;").replace("#include <skinbase_vertex>", "").replace("#include <skinnormal_vertex>", "").replace("#include <skinning_vertex>", "");
    sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("#include <common>", "#include <common>\nvarying vec3 vTan; varying vec4 vFx;" + BRILHO).replace("#include <lights_physical_pars_fragment>", brilho(sh, ".017", ".0070")(THREE.ShaderChunk.lights_physical_pars_fragment))
      .replace("#include <color_fragment>", `gFio = 1.0; gTan = normalize(vTan); gRnd = vFx.z; gLustro = vFx.w * mix(.6, 1.4, vFx.z); diffuseColor.rgb = ${COR} * mix(.8, 1.35, vFx.y) * mix(.75, 1.35, vFx.z) * mix(.40, 1.0, vFx.w);`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
  m.customProgramCacheKey = () => "fio-taina"; const f = new THREE.SkinnedMesh(g, m); f.name = "fios_cabeleira"; f.frustumCulled = false; f.receiveShadow = true; f.castShadow = false; g.boundingSphere = new THREE.Sphere(V(...D.origem), .7); f.boundingSphere = g.boundingSphere.clone(); f.raycast = () => {};
  f.position.copy(corpo.position); f.quaternion.copy(corpo.quaternion); f.scale.copy(corpo.scale); corpo.parent.add(f); f.bind(corpo.skeleton, corpo.bindMatrix); return { g, u, n };
}

function corpo(raiz, passo = .024) {
  const S = [], feitos = new Set(); raiz.traverse((o) => { if (!o.isSkinnedMesh || !/^(pele|pescoco|top|alca|m_calca_mat)$/.test(o.material.name) || feitos.has(o.geometry)) return; feitos.add(o.geometry); const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, prova = Object.create(o), cel = new Set(), calca = o.material.name === "m_calca_mat"; Object.defineProperty(prova, "geometry", { value: g });      // a página troca a malha de longe e de perto; a prova fica sempre com a mesma
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(x) > .34 || y > 1.44 || y < (calca ? .93 : 1.0) || calca && z > -.02) continue; const k = [x, y, z].map((v) => Math.round(v / passo)).join(); if (cel.has(k)) continue; cel.add(k); S.push({ c: o, prova, P, N, i }); } });
  const p = S.map(() => V()), n = S.map(() => V()), a = V(), b = V(); let vez = -1;
  return { n: S.length, p, nor: n, anda(inv) { vez++; for (let j = 0; j < S.length; j++) { const { c, prova, P, N, i } = S[j]; if (vez > 0 && (j + vez) % 2) continue; a.fromBufferAttribute(P, i); b.fromBufferAttribute(N, i).multiplyScalar(.01).add(a); prova.applyBoneTransform(i, a); prova.applyBoneTransform(i, b); n[j].copy(b).sub(a).transformDirection(c.matrixWorld).transformDirection(inv); p[j].copy(a).applyMatrix4(c.matrixWorld).applyMatrix4(inv); } } };
}
const TAMPO = .796 + .012;      // altura do pano, em metros, mais a grossura da mecha
function limites(raiz, { giro = 15, vizinho = .085, solta = 3, teto = 48, folgaMin = .010 } = {}) {      // giro: quanto a mecha balança em graus; solta: quanto foge das vizinhas; teto: até onde o ombro pode levantar
  const no = raiz.getObjectByName("CABELO"), { nos, nb, pontas, tem, dentro } = no.userData, O = [], R = []; for (let c = 0; c < nos; c++) { O.push([]); R.push([]); for (let k = 0; k < nb; k++) { const b = no.getObjectByName("mecha_" + c + "_" + k); O[c].push(b); R[c].push(b.position.clone()); } R[c].push(V(...pontas[c])); }
  const L = R.map((r) => r.slice(1).map((p, i) => p.distanceTo(r[i]))), D = R.map((r) => r.slice(1).map((p, i) => p.clone().sub(r[i]).normalize())), FO = R.map((r, c) => r.map((_, k) => tem[c][k] ? Math.max(folgaMin, Math.min(.060, dentro[c][k])) : 0));
  const viz = Array.from({ length: nb }, (_, k) => R.map((r) => { const w = R.map((s) => Math.exp(-r[k + 1].distanceToSquared(s[k + 1]) / (vizinho * vizinho))), t = w.reduce((a, b) => a + b); return w.map((v) => v / t); }));
  const C = corpo(raiz), d = V(), e = V(), m = V(), a = V(), q = new THREE.Quaternion(), inv = new THREE.Matrix4(), novos = (f) => R.map((r) => r.map(f)), P = novos((p) => p.clone()), S = novos((p) => p.clone()), T = novos(() => V()), B = novos(() => V()), E = novos(() => V()), feito = R.map(() => V(9, 9, 9)); let toque = 0, entra = 0, quanto = 0, tempo = 0, onde = "";
  const batida = (p, f) => { let s = 0, w = 0, b = .07 * .07; e.set(0, 0, 0); for (let i = 0; i < C.n; i++) { const x = p.distanceToSquared(C.p[i]); if (x < b * 1.6 && x < .0049) { if (x < b) b = x; } } if (b >= .0049) return -1; const r2 = Math.pow(Math.sqrt(b) + .018, 2); for (let i = 0; i < C.n; i++) { const x = p.distanceToSquared(C.p[i]); if (x > r2) continue; const u = 1 / (Math.sqrt(x) + .004); d.copy(p).sub(C.p[i]); s += d.dot(C.nor[i]) * u; e.addScaledVector(C.nor[i], u); w += u; } e.normalize(); return f - s / w; };      // média de quem está perto: um ponto só faria a mecha pular de um lado para o outro
  const w3 = V(), cima = V(), sobeMesa = (p) => { w3.copy(p).applyMatrix4(no.matrixWorld); if (Math.abs(w3.x) < .47 && Math.abs(w3.z) < .47 && w3.y < TAMPO) p.addScaledVector(cima.set(0, 1, 0).transformDirection(inv), Math.min(.06, TAMPO - w3.y)); };
  const anda = () => {
    let novo = false; for (let c = 0; c < nos; c++) if (!O[c][nb - 1].position.equals(feito[c])) { novo = true; break; } if (!novo) return;
    const agora = performance.now() / 1000, dt = Math.min(.05, agora - tempo), salto = agora - tempo > .5; tempo = agora; no.updateWorldMatrix(true, false); C.anda(inv.copy(no.matrixWorld).invert()); toque = entra = quanto = 0;
    for (let c = 0; c < nos; c++) for (let k = 0; k <= nb; k++) if (k < nb) S[c][k].copy(O[c][k].position); else S[c][k].copy(D[c][nb - 1]).applyQuaternion(O[c][nb - 1].quaternion).multiplyScalar(L[c][nb - 1]).add(O[c][nb - 1].position);
    for (let c = 0; c < nos; c++) for (let k = 1; k < nb; k++) { d.copy(S[c][k + 1]).sub(S[c][k]).normalize(); T[c][k].crossVectors(D[c][k], d); const s = T[c][k].length(), an = Math.atan2(s, D[c][k].dot(d)); T[c][k].multiplyScalar(s > 1e-6 ? an / s : 0); }
    for (let c = 0; c < nos; c++) for (let k = 1; k < nb; k++) { m.set(0, 0, 0); const w = viz[k][c]; for (let j = 0; j < nos; j++) m.addScaledVector(T[j][k], w[j]); d.copy(T[c][k]).sub(m); const l = d.length(), f = solta * G; if (l > f) d.multiplyScalar((f + (l - f) * .12) / l); m.add(d); const g = m.length(); if (g > 1e-6) m.multiplyScalar(macio(g * .7, giro * G) / g);
      P[c][k + 1].copy(P[c][k]).addScaledVector(a.copy(D[c][k]).applyQuaternion(q.setFromAxisAngle(d.copy(m).normalize(), m.length())), L[c][k]); }
    for (let c = 0; c < nos; c++) for (let k = 2; k <= nb; k++) { E[c][k].set(0, 0, 0); const f = FO[c][k]; if (!f) continue; m.copy(P[c][k]); for (let v = 0; v < 3; v++) { const x = batida(m, f); if (x > 0) { m.addScaledVector(e, Math.min(x, .05)); if (!v) toque = Math.max(toque, x); } } sobeMesa(m); E[c][k].copy(m).sub(P[c][k]); }
    for (let k = 2; k <= nb; k++) for (let c = 0; c < nos; c++) { m.set(0, 0, 0); let t = 0; for (const [j, w] of [[c - 1, .5], [c, 1], [c + 1, .5]]) if (j >= 0 && j < nos && FO[j][k]) { m.addScaledVector(E[j][k], w); t += w; } if (t) m.divideScalar(t); if (m.lengthSq() < E[c][k].lengthSq()) m.copy(E[c][k]); B[c][k].lerp(m, salto ? 1 : Math.min(1, dt * 14)); }
    for (let c = 0; c < nos; c++) { for (let k = 2; k <= nb; k++) { const p = P[c][k]; p.add(B[c][k]); d.copy(p).sub(P[c][k - 1]).normalize(); const an = D[c][k - 1].angleTo(d); if (an > teto * G) d.copy(D[c][k - 1]).applyQuaternion(q.setFromAxisAngle(m.crossVectors(D[c][k - 1], a.copy(d)).normalize(), teto * G)); quanto = Math.max(quanto, Math.min(an, teto * G)); p.copy(P[c][k - 1]).addScaledVector(d, L[c][k - 1]); if (FO[c][k]) { const x = batida(p, FO[c][k]); if (x > entra) { entra = x; onde = c + ":" + k; } } }
      for (let k = 1; k < nb; k++) { O[c][k].position.copy(P[c][k]); O[c][k].quaternion.setFromUnitVectors(D[c][k], d.copy(P[c][k + 1]).sub(P[c][k]).normalize()); } feito[c].copy(O[c][nb - 1].position); }
  };
  anda.mede = () => ({ toque_mm: +(toque * 1000).toFixed(1), entra_mm: +(entra * 1000).toFixed(1), onde, giro: +(quanto / G).toFixed(1), pontos: C.n }); return anda;
}
async function cabelo(raiz, { env }) {
  const malhas = materia(raiz), nb = raiz.getObjectByName("CABELO").userData.nb, F = await plantaFios(malhas[0], env, nb), junta = limites(raiz); let era;
  return { mede: junta.mede, perto(sim) { junta(); if (sim === era) return; era = sim; F.g.instanceCount = sim ? F.n : Math.round(F.n * .34); F.u.uGrosso.value = sim ? 1 : 1.9; } };
}
return cabelo;
})();
const G = Math.PI / 180, LADO = 24 * G, BAIXO = -10 * G, CIMA = 12 * G, ABRE = 9 * G, SOBE = -1 * G, LADO_A = 1.5 * G;      // o olho para antes de a íris sumir atrás da borda; ABRE desfaz o vesgo de quem olha de perto
const macio = (v, l) => { const a = Math.abs(l), x = Math.abs(v); return x < a * .7 ? v : Math.sign(v) * (a * .7 + a * .3 * Math.tanh((x - a * .7) / (a * .3))); };

function materia(raiz) {
  const PORO = "ruido(vRep * 900.0) * .00010 + ruido(vRep * 430.0) * .00012", FINO = "ruido(vRep * 1500.0) * .000045 + ruido(vRep * 760.0) * .000055", vistos = new Set();
  raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || vistos.has(m)) return; vistos.add(m);
    if (/cabeca_mat$|^palpebra|^pele$|^pescoco$/.test(m.name)) { const antes = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); if (!sh.fragmentShader.includes(PORO)) console.error("taina: não achei o poro em", m.name); sh.fragmentShader = sh.fragmentShader.replace(PORO, FINO); }; const ch = m.customProgramCacheKey; m.customProgramCacheKey = () => ch.call(m) + "-fino"; m.needsUpdate = true; }
    if (/^(m_(pernas|calca)_mat|top|alca)$/.test(m.name)) { m.roughnessMap = m.metalnessMap = null; m.metalness = 0; m.roughness = m.name === "m_pernas_mat" ? .74 : m.name === "top" ? .86 : m.name === "alca" ? .70 : .90; m.envMapIntensity = m.name === "top" ? .55 : .85; if (m.map) m.map.anisotropy = 8; m.needsUpdate = true; }
    if (m.name === "acess_prata") { m.metalness = 1; m.color.setRGB(.82, .83, .86); m.roughness = .22; m.envMapIntensity = 1.5; m.needsUpdate = true; } });
}

async function tinta(raiz, pisca) {
  const T = new THREE.TextureLoader(), [tatu, logo] = await Promise.all(["assets/pele/taina-tatuagem.png", "assets/panos/taina-logo.png"].map((u) => T.loadAsync(u))); tatu.flipY = false; tatu.wrapT = THREE.RepeatWrapping; logo.colorSpace = THREE.SRGBColorSpace; for (const t of [tatu, logo]) { t.anisotropy = 16; t.needsUpdate = true; }
  const poe = (nome, u, corpo) => { const vistos = new Set(); raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || (nome === "cabeca_taina" ? !/cabeca_mat$/.test(m.name) : m.name !== nome) || vistos.has(m)) return; vistos.add(m); const antes = m.onBeforeCompile, ch = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); Object.assign(sh.uniforms, u); const a = "#include <normal_fragment_begin>"; if (!sh.fragmentShader.includes(a) || !sh.vertexShader.includes("#include <begin_vertex>")) console.error("taina: a tinta não entrou em", nome);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vParado;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvParado = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vParado; uniform sampler2D uTinta; uniform vec2 uPisca;").replace(a, corpo + a); };
    m.customProgramCacheKey = () => ch.call(m) + "-tinta"; m.needsUpdate = true; }); };
  poe("pele", { uTinta: { value: tatu } }, `{ vec3 p = vParado; float e1 = clamp((p.x - .1494) / .1595, 0.0, 1.0), e2 = clamp((p.x - .3089) / .1623, 0.0, 1.0), yc = mix(mix(1.3314, 1.3182, e1), 1.3126, e2), zc = mix(-.0299, -.0219, e2);
    vec2 uvT = vec2((p.x - .085) / .40, .5 - atan(p.y - yc, p.z - zc) / 6.2831853), dx = dFdx(uvT), dy = dFdy(uvT); dx.y -= floor(dx.y + .5); dy.y -= floor(dy.y + .5);      // onde a volta fecha, a conta pula de 1 para 0
    float t = p.x > .087 && p.x < .483 ? textureGrad(uTinta, uvT, dx, dy).r : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.050, .056, .080) + vec3(.0026, .0026, .0034), smoothstep(.06, .72, t) * .96); }      // a tinta fica dentro da pele: escurece o tom que já está ali, com um fundo azulado, nunca preto puro
    `);
  poe("cabeca_taina", { uPisca: { value: pisca } }, `{ vec3 p = vParado; vec2 q = vec2(abs(p.x), p.y), A = vec2(.0570, 1.5524), B = mix(vec2(.0528, 1.5592), vec2(.0567, 1.5530), p.x > 0.0 ? uPisca.x : uPisca.y), C = vec2(.0688, 1.5622), e0 = B - A, e1 = C - B, e2 = A - C, v0 = q - A, v1 = q - B, v2 = q - C;
    vec2 d0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0), d1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0), d2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0); float sg = sign(e0.x * e2.y - e0.y * e2.x);
    vec2 g = min(min(vec2(dot(d0, d0), sg * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(d1, d1), sg * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(d2, d2), sg * (v2.x * e2.y - v2.y * e2.x))); float dist = -sqrt(g.x) * sign(g.y) - .00022, ma = max(fwidth(dist), .00016);
    if (p.z > .030 && abs(q.x - .0605) < .0110 && abs(q.y - 1.5570) < .0090) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0085, .0045, .0040), (1.0 - smoothstep(-ma, ma, dist)) * .96); }
    `);
  poe("top", { uTinta: { value: logo } }, `{ vec3 p = vParado; bool fr = p.z > -.012; vec2 uvL = fr ? vec2((p.x - .0005) / .104 + .5, .5 - (p.y - 1.2930) / .0580) : vec2(.5 - (p.x + .0005) / .104, .5 - (p.y - 1.3330) / .0580); vec4 l = texture2D(uTinta, vec2(uvL.x, 1.0 - uvL.y));
    if (abs(p.x) < .053 && uvL.y > .002 && uvL.y < .998 && uvL.x > .002 && uvL.x < .998) diffuseColor.rgb = mix(diffuseColor.rgb, l.rgb * mix(.82, 1.0, clamp(diffuseColor.g * 60.0, 0.0, 1.0)), l.a * .97); }
    `);
}

function caixaDosFios(raiz) {
  const f = ["fios_cabelo", "fios_rosto"].map((n) => raiz.getObjectByName(n)); if (!f[0] || !f[1]) return false;
  for (const o of f) { const m = o.material, antes = m.onBeforeCompile, ch = m.customProgramCacheKey, alvo = "orig = vec3(0.0, 1.55, 0.0)"; m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); if (!sh.vertexShader.includes(alvo)) console.error("taina: a caixa dos fios não mudou"); sh.vertexShader = sh.vertexShader.replace(alvo, "orig = vec3(0.0, 1.55, 0.040)"); }; m.customProgramCacheKey = () => ch.call(m) + "-taina"; m.needsUpdate = true; } return true;
}

const TRACO = [[0, .06, .18, .42, .70, 1], [.5, 1.1, 2.1, 3.0, 3.6, 3.9]], PRETO = [26, 15, 13].map((v) => Math.pow(v / 255, 1.1));      // do canto de dentro ao de fora; largura em mm
function delineado(raiz) {
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, larg = (t) => { const [X, Y] = TRACO; let i = 0; while (i < X.length - 2 && t > X[i + 1]) i++; return (Y[i] + (Y[i + 1] - Y[i]) * (t - X[i]) / (X[i + 1] - X[i])) * 1e-3; };
  const L = ["D", "E"].map((s) => ({ a: raiz.getObjectByName("palpebra_viva_" + s).geometry.attributes, era: -1 })), nc = 41;
  return () => { for (const q of L) { const c = q.a.aCorP, P = q.a.position.array, C = c.array, nr = P.length / 3 / nc; if (c.version === q.era) continue;
    for (let j = 0; j < nc; j++) { const w = larg(j / (nc - 1)); let d = 0; for (let i = nr - 1; i >= 0; i--) { const o = (j * nr + i) * 3; if (i < nr - 1) d += Math.hypot(P[o] - P[o + 3], P[o + 1] - P[o + 4], P[o + 2] - P[o + 5]); const b = 1 - ss(w - .0006, w + .0006, d); if (b <= 0) break; for (let e = 0; e < 3; e++) C[o + e] += (PRETO[e] - C[o + e]) * b; } }
    c.needsUpdate = true; q.era = c.version; } };
}

export default async function extra(raiz, cx) {
  const pisca = new THREE.Vector2(), palps = ["palpebra_E", "palpebra_D"].map((n) => raiz.getObjectByName(n)).map((o) => ({ o, q0: o.quaternion.clone() }));      // quanto cada olho está fechado, de 0 a 1: a base do gatinho afina junto com a pálpebra, senão a ponta fica solta na piscada
  materia(raiz); await tinta(raiz, pisca); const junta = await cabelo(raiz, cx), lid = await palpebra(raiz, cx, { dados: "assets/pele/taina-palpebra.json", cilios: [92, 26], comprido: 1.6, cor: [.020, .011, .009] }); let caixa = caixaDosFios(raiz); const traco = delineado(raiz);
  const olhos = ["olho_E", "olho_D"].map((n) => raiz.getObjectByName(n)).map((o, i) => ({ o, sg: i ? -1 : 1, q0: o.quaternion.clone(), i0: o.quaternion.clone().invert(), feito: null })), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YXZ");
  return { mede: junta.mede, perto(sim) { if (!caixa) caixa = caixaDosFios(raiz); junta.perto(sim); lid.perto(sim); traco(); pisca.set(...palps.map((x) => Math.min(1, x.o.quaternion.angleTo(x.q0) / (44 * Math.PI / 180))));
    for (const x of olhos) { if (x.feito && x.feito.equals(x.o.quaternion)) continue; e.setFromQuaternion(q.copy(x.i0).multiply(x.o.quaternion), "YXZ"); e.x += SOBE; e.set(macio(e.x, e.x < 0 ? BAIXO : CIMA), macio(e.y + x.sg * ABRE + LADO_A, LADO), 0, "YXZ"); x.o.quaternion.copy(x.q0).multiply(q.setFromEuler(e)); x.feito = x.o.quaternion.clone(); } } };
}
