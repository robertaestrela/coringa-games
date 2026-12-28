import * as THREE from "three";
import palpebra from "../palpebra.js";
const G = Math.PI / 180, LADO = 19 * G, BAIXO = -9 * G, CIMA = 9 * G, FORA = 2.0 * G;      // macio: passa um pouco do limite, cada vez menos
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const macio = (v, l) => { const a = Math.abs(l), x = Math.abs(v); return x < a * .7 ? v : Math.sign(v) * (a * .7 + a * .3 * Math.tanh((x - a * .7) / (a * .3))); };
const junta = (m, nome, f) => { const antes = m.onBeforeCompile, ch = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); f(sh); }; m.customProgramCacheKey = () => ch.call(m) + "-" + nome; m.needsUpdate = true; };

const naCabeca = (raiz) => { let c = null; raiz.traverse((o) => { if (o.isSkinnedMesh && /cabeca_mat$/.test(o.material.name)) c = o; }); return c; }, cela = (R) => (x, y, z) => (Math.floor(x / R) + 256) * 1048576 + (Math.floor(y / R)) * 512 + Math.floor(z / R) + 256;   // número em vez de texto: mesmas casas, bem mais rápido
const ESC = .18 / 32767, ALTO = 1.55;
function prendeNaPele(cab, malhas) {
  const os = cab.skeleton.bones, ih = os.findIndex((b) => /Head$/.test(b.name)), ip = os.findIndex((b) => /Neck$/.test(b.name)), it = os.findIndex((b) => /Spine2$/.test(b.name)), P = cab.geometry.attributes.position, J = cab.geometry.attributes.skinIndex, W = cab.geometry.attributes.skinWeight, R = .006, ch = cela(R), cel = new Map();
  for (let i = 0; i < P.count; i++) { let n = 0, t = 0; for (const c of ["getX", "getY", "getZ", "getW"]) { const b = J[c](i), w = W[c](i); if (b === ip) n += w; else if (b !== ih) t += w; } const h = ch(P.getX(i), P.getY(i), P.getZ(i)); (cel.get(h) || cel.set(h, []).get(h)).push([P.getX(i), P.getY(i), P.getZ(i), n, t]); }
  const u = { uPesc: { value: new THREE.Matrix4() }, uTron: { value: new THREE.Matrix4() } }, inv = new THREE.Matrix4(), osso = (i, m) => m.multiplyMatrices(os[i].matrixWorld, cab.skeleton.boneInverses[i]).multiply(cab.bindMatrix);
  for (const f of malhas) {
    const ib = f.geometry.attributes.aP0.data, A = ib.array, w = new Float32Array(ib.count * 2);
    for (let i = 0; i < ib.count; i++) { const x = A[i * 9] * ESC, y = A[i * 9 + 1] * ESC + ALTO, z = A[i * 9 + 2] * ESC; let s = 1e-9, n = 0, t = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const v of cel.get(ch(x + a * R, y + b * R, z + c * R)) || []) { const q = 1 / ((v[0] - x) ** 2 + (v[1] - y) ** 2 + (v[2] - z) ** 2 + 4e-7) ** 1.5; s += q; n += q * v[3]; t += q * v[4]; } w[i * 2] = n / s; w[i * 2 + 1] = t / s; }
    f.geometry.setAttribute("aPeso", new THREE.InstancedBufferAttribute(w, 2));
    const m = f.material, antes = m.onBeforeCompile, chave = m.customProgramCacheKey, alvo = "q1 = q1 * 2.0 - (q0 + q2) * .5;", volta = f.onBeforeRender;
    m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); Object.assign(sh.uniforms, u); if (!sh.vertexShader.includes(alvo)) { console.error("coringa: os fios não foram presos à pele"); return; }
      sh.vertexShader = sh.vertexShader.replace(alvo, "q0 = naPele(q0, orig); q1 = naPele(q1, orig); q2 = naPele(q2, orig); " + alvo).replace("void main() {", "attribute vec2 aPeso; uniform mat4 uPesc, uTron;\nvec3 naPele(vec3 q, vec3 o) { vec4 p = vec4(q + o, 1.0); return q + aPeso.x * ((uPesc * p).xyz - p.xyz) + aPeso.y * ((uTron * p).xyz - p.xyz); }\nvoid main() {"); };
    m.customProgramCacheKey = () => chave.call(m) + "naPele"; m.needsUpdate = true;
    f.onBeforeRender = (...a) => { volta.apply(f, a); osso(ih, inv).invert(); osso(ip, u.uPesc.value).premultiply(inv); osso(it, u.uTron.value).premultiply(inv); }; }
}

const RAIO = .0065, ENCURTA = .30;
function barbaDaBochecha(cab, fios) {
  const k = cab.morphTargetDictionary.bochecha_lingua, P = cab.geometry.attributes.position, D = cab.geometry.morphAttributes.position[k], ch = cela(RAIO), cel = new Map(), vis = new Set();
  let a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < P.count; i++) if (Math.hypot(D.getX(i), D.getY(i), D.getZ(i)) > 1e-4) { const q = [P.getX(i), P.getY(i), P.getZ(i)]; a = a.map((v, c) => Math.min(v, q[c])); b = b.map((v, c) => Math.max(v, q[c])); }
  const dentro = (q, m) => q.every((v, c) => v > a[c] - m && v < b[c] + m);
  for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)]; if (!dentro(q, RAIO)) continue; const c = q.map((v) => Math.round(v * 2e4)).join(); if (vis.has(c)) continue; vis.add(c); const h = ch(...q); (cel.get(h) || cel.set(h, []).get(h)).push([...q, D.getX(i), D.getY(i), D.getZ(i)]); }
  const campo = (q) => { let s = 1e-9; const o = [0, 0, 0]; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const v of cel.get(ch(q[0] + x * RAIO, q[1] + y * RAIO, q[2] + z * RAIO)) || []) { const d = ((v[0] - q[0]) ** 2 + (v[1] - q[1]) ** 2 + (v[2] - q[2]) ** 2) / (RAIO * RAIO); if (d < 1) { const w = (1 - d) ** 2; s += w; for (let c = 0; c < 3; c++) o[c] += w * v[3 + c]; } } return o.map((v) => v / s); };
  const ib = fios.geometry.attributes.aP0.data, A = ib.array, le = (o) => [A[o] * ESC, A[o + 1] * ESC + ALTO, A[o + 2] * ESC], L = [];
  for (let i = 0; i < ib.count; i++) { const o = i * 9, q = [le(o), le(o + 3), le(o + 6)]; if (!dentro(q[0], .004)) continue; const d = q.map(campo), t = Math.hypot(...d[0]); if (t < 2e-4 && Math.hypot(...d[2]) < 2e-4) continue;
    const c = ENCURTA * Math.min(1, t / .004); for (let m = 0; m < 2; m++) for (let n = 0; n < 3; n++) L.push([o + 3 + m * 3 + n, A[o + 3 + m * 3 + n], (d[m + 1][n] - d[0][n]) / ESC, A[o + n], c]); }
  let era = 0; return (f) => { f = Math.min(1, Math.max(0, f)); if (f === era || (f && Math.abs(f - era) < .004)) return; era = f; for (const [e, v, anda, raizN, c] of L) A[e] = Math.round(raizN + (v + anda * f - raizN) * (1 - c * f)); ib.needsUpdate = true; };
}

async function materia(raiz) {
  const PORO = "ruido(vRep * 900.0) * .00010 + ruido(vRep * 430.0) * .00012", FINO = "ruido(vRep * 1500.0) * .000045 + ruido(vRep * 760.0) * .000055",
    DOBRA = "if (dot(nn, nn) > 1e-24) normal", FIRME = "if (dot(nn, nn) > 1e-24 && abs(dt) > .3 * length(cross(dpx, dpy)) && dot(nn, normal) > .35 * length(nn)) normal", vistos = new Set();
  const fio = await new THREE.TextureLoader().loadAsync("assets/trama_n.png"); fio.wrapS = fio.wrapT = THREE.RepeatWrapping; fio.anisotropy = 4;
  raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || vistos.has(m)) return; vistos.add(m); const n = m.name;
    if (/cabeca_mat$|^palpebra|^pele$|^pescoco$/.test(n)) junta(m, "fino", (sh) => { if (!sh.fragmentShader.includes(PORO) || !sh.fragmentShader.includes(DOBRA) && !sh.fragmentShader.includes(FIRME)) console.error("coringa: não achei o poro em", n); sh.fragmentShader = sh.fragmentShader.replace(PORO, FINO).replace(DOBRA, FIRME); });
    if (n === "casaco") { junta(m, "fio", (sh) => { if (sh.uniforms.uFio) sh.uniforms.uFio.value = fio; else console.error("coringa: moletom sem fio"); }); m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide; m.envMapIntensity = .7; }
    if (n === "pescoco") { m.specularIntensity = 1; m.needsUpdate = true; }          // o rosto brilha inteiro e o tubo vinha com metade: isso desenhava a emenda
    if (n === "m_fone_mat") { m.roughnessMap = m.metalnessMap = null; m.metalness = 0; m.roughness = .46; m.envMapIntensity = .85; if (m.normalScale) m.normalScale.set(.16, .16); m.needsUpdate = true; }
    if (/^m_(calca|pernas)_mat$/.test(n)) { m.roughnessMap = m.metalnessMap = null; m.metalness = 0; m.roughness = n === "m_calca_mat" ? .92 : .62; m.envMapIntensity = .75; m.needsUpdate = true; } });
}

function relevoFirme(raiz) {
  const c = THREE.ShaderChunk.normalmap_pars_fragment, de = /float scale = \( ?det == 0\.0 ?\) \? 0\.0 : inversesqrt\( ?det ?\);/, inc = "#include <normalmap_pars_fragment>", vistos = new Set(); if (!de.test(c)) return console.error("coringa: não achei a direção do relevo");
  raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || !m.isMeshStandardMaterial || vistos.has(m)) return; vistos.add(m); junta(m, "firme", (sh) => { if (sh.fragmentShader.includes("det > 1e-26")) return; if (!sh.fragmentShader.includes(inc)) return console.error("coringa: o relevo firme não entrou em", m.name); sh.fragmentShader = sh.fragmentShader.replace(inc, c.replace(de, "float scale = det > 1e-26 ? inversesqrt( det ) : 0.0;")); }); });
}

const MEDIDA = "{ vec3 ra = dFdx(vRep), rb = dFdy(vRep), va = dFdx(vViewPosition), vb = dFdy(vViewPosition); ra *= 1e3; rb *= 1e3; va *= 1e3; vb *= 1e3; float g11 = dot(ra, ra), g12 = dot(ra, rb), g22 = dot(rb, rb), m11 = dot(va, va), m12 = dot(va, vb), m22 = dot(vb, vb), dm = max(m11 * m22 - m12 * m12, 1e-12), tr = (g11 * m22 - 2.0 * g12 * m12 + g22 * m11) / dm, raizQ = sqrt(max(tr * tr * .25 - (g11 * g22 - g12 * g12) / dm, 0.0)), maior = sqrt(max(tr * .5 + raizQ, 0.0)), menor = sqrt(max(tr * .5 - raizQ, 0.0));";
function poroSoltoDoAperto(raiz) {
  const de = "{ float passo = length(fwidth(vRep)), some = smoothstep(.0009, .00025, passo) * gPele;", vistos = new Set(); raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || vistos.has(m) || !(m.name === "pescoco" || /cabeca_mat$/.test(m.name))) return; vistos.add(m);
    const antes = m.onBeforeCompile, chave = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); if (!sh.fragmentShader.includes(de)) { console.error("coringa: não achei o poro da pele"); return; }
      sh.fragmentShader = sh.fragmentShader.replace(de, MEDIDA + de.slice(1).replace("gPele;", "gPele * smoothstep(2.6, 1.7, maior / max(menor, 1e-4)) * smoothstep(1.9, 1.3, maior);")); };
    m.customProgramCacheKey = () => chave.call(m) + "aperto"; m.needsUpdate = true;
    for (const t of [m.map, m.normalMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; } });          // de raspão (têmpora, contorno do cabelo) a textura borrava e a sombra pintada virava lasca clara
}

function cantoEscuro(raiz) {
  const vistos = new Set(); raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || vistos.has(m) || !/^boca_(dentes|carne)$/.test(m.name)) return; vistos.add(m); const antes = m.onBeforeCompile, chave = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace("void main() {", "varying float vCanto;\nvoid main() { vCanto = abs(position.x - .0018);"); sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying float vCanto;\nvoid main() {").replace("#include <opaque_fragment>", `${/dentes/.test(m.name) ? "outgoingLight = max(outgoingLight, diffuseColor.rgb * vec3(.30, .235, .205));\n" : ""}outgoingLight *= mix(1.0, ${/dentes/.test(m.name) ? ".42" : ".10"}, smoothstep(.0185, .0285, vCanto));\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => chave.call(m) + "canto" + m.name; m.needsUpdate = true; });
}
function fundoDaBoca(raiz) {
  let d = null; raiz.traverse((o) => { if (o.isSkinnedMesh && o.material.name === "boca_dentes") d = o; }); const i = d ? d.skeleton.bones.findIndex((b) => /Head$/.test(b.name)) : -1; if (i < 0) { console.error("coringa: não achei o osso da cabeça para o fundo da boca"); return; }
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.020, .006, .005), side: THREE.BackSide })); m.name = "fundo_boca"; m.matrixAutoUpdate = false; m.frustumCulled = false;
  m.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 fundoB = projectionMatrix * vec4(mvPosition.xyz * (1.0 + .030 * (1.0 - smoothstep(.52, .78, abs(position.x))) / length(mvPosition.xyz)), 1.0); gl_Position.z = fundoB.z / fundoB.w * gl_Position.w; }"); };          // no meio da boca vale como se estivesse 3 cm atrás (nos cantos não, senão o fone aparece por ali): tapa o vazio da cabeça, mas nunca passa na frente dos dentes de baixo e da língua
  const inv = d.skeleton.boneInverses[i], D = d.morphTargetDictionary, I = d.morphTargetInfluences, p = new THREE.Vector3(.0018, 1.4735, .050), q0 = new THREE.Quaternion(), t = new THREE.Vector3(), M = new THREE.Matrix4(); let era = -1; d.skeleton.bones[i].add(m);
  return () => { const cai = Math.min(1, Math.max(0, -Math.min(I[D.sorriso_d], I[D.sorriso_e])) * 2.4); if (cai === era) return; era = cai; m.visible = cai < .98; m.matrix.copy(inv).multiply(M.compose(p, q0, t.set(.048 - .016 * cai, .026 - .006 * cai, .032 - .006 * cai))); m.matrixWorldNeedsUpdate = true; };          // canto da boca caindo (Lamenta): a bochecha entra e a casca, mais larga, atravessava a pele dos dois lados
}

const TRACO = [[0, .10, .30, .60, 1], [.5, .8, 1.1, 1.3, 1.3]], PRETO = [30, 18, 15].map((v) => Math.pow(v / 255, 1.2));      // do canto de dentro ao de fora; largura em mm
function delineado(raiz) {
  const larg = (t) => { const [X, Y] = TRACO; let i = 0; while (i < X.length - 2 && t > X[i + 1]) i++; return (Y[i] + (Y[i + 1] - Y[i]) * (t - X[i]) / (X[i + 1] - X[i])) * 1e-3; };
  const L = ["D", "E"].map((s) => ({ a: raiz.getObjectByName("palpebra_viva_" + s).geometry.attributes, sup: raiz.getObjectByName("cilio_" + s), era: -1 })), nc = 41;
  return () => { for (const q of L) { const c = q.a.aCorP, P = q.a.position.array, C = c.array, nr = P.length / 3 / nc, f = ss(.10, .55, q.sup.morphTargetInfluences[0]); if (c.version === q.era || !f) continue;
    for (let j = 0; j < nc; j++) { const w = larg(j / (nc - 1)) * f; let d = 0; for (let i = nr - 1; i >= 0; i--) { const o = (j * nr + i) * 3; if (i < nr - 1) d += Math.hypot(P[o] - P[o + 3], P[o + 1] - P[o + 4], P[o + 2] - P[o + 5]); const b = 1 - ss(w - .0004, w + .0006, d); if (b <= 0) break; for (let e = 0; e < 3; e++) C[o + e] += (PRETO[e] - C[o + e]) * b; } }
    c.needsUpdate = true; q.era = c.version; } };
}

const LINHA = [[0, .08, .30, .55, .82, .95, 1], [.45, 1.0, 1.75, 2.05, 2.05, 1.5, .7]], DESCE = .00042;      // do canto de dentro ao de fora; altura em mm. DESCE: cobre a tira de pele entre a linha e o globo
const GLOBO = .0195, PONTO = [.38, .19, .21];      // brilho: quanto para o lado, quanto para cima e o raio, em raios da íris (medidos na folha T e na Rara)
function olhoDaArte(raiz) {
  const tab = ([X, Y], t) => { let i = 0; while (i < X.length - 2 && t > X[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * ss(0, 1, (t - X[i]) / (X[i + 1] - X[i])); };
  for (const s of ["D", "E"]) {
    const sup = raiz.getObjectByName("cilio_" + s), p = sup.geometry.attributes.position, n = p.count, P = Array.from({ length: n }, (_, i) => V().fromBufferAttribute(p, i)), ax = P.map((v) => Math.abs(v.x)), x0 = Math.min(...ax), x1 = Math.max(...ax), K = 40, E = Array.from({ length: K }, () => [V(), 0]);
    P.forEach((v, i) => { const k = Math.min(K - 1, Math.floor((ax[i] - x0) / (x1 - x0) * K)); E[k][0].add(v); E[k][1]++; }); const e = E.filter((q) => q[1]).map((q) => q[0].divideScalar(q[1])), a = V(), b = V();
    const meio = P.map((v) => { let d = 9; const c = V(); for (let j = 0; j < e.length - 1; j++) { a.copy(e[j + 1]).sub(e[j]); const t = Math.max(0, Math.min(1, b.copy(v).sub(e[j]).dot(a) / a.lengthSq())); b.copy(e[j]).addScaledVector(a, t); const q = b.distanceTo(v); if (q < d) { d = q; c.copy(b); } } return c; });
    const raio = P.map((v, i) => v.distanceTo(meio[i])).sort((x, y) => x - y)[Math.floor(n * .7)];
    P.forEach((v, i) => { const c = meio[i], u = (Math.abs(c.x) - x0) / (x1 - x0), k = tab(LINHA, u) * .5e-3 / raio, d = v.sub(c), sg = Math.sign(c.x); p.setXYZ(i, c.x + d.x * Math.min(k, 1.2) + sg * .0006 * ss(.9, 1, u), c.y + d.y * k - DESCE * ss(0, .25, u) * ss(1.02, .85, u), c.z + d.z * Math.min(k, 1.25)); }); p.needsUpdate = true; sup.geometry.computeVertexNormals();
    sup.material.color.setRGB(.017, .0105, .010); sup.material.roughness = .9; sup.material.envMapIntensity = .12;
    const m = raiz.getObjectByName("olho_" + s).material; junta(m, "coringa", (sh) => { const antes = sh.fragmentShader, tr = (x, y) => { if (!sh.fragmentShader.includes(x)) console.error("coringa: mudou o olho comum, não achei", x.slice(0, 50)); sh.fragmentShader = sh.fragmentShader.replace(x, y); };
      tr("mix(vec3(.80, .765, .73), vec3(.70, .42, .36), canto * .42)", "mix(vec3(.90, .885, .87), vec3(.80, .56, .50), canto * .30)"); tr("mix(vec3(.26, .17, .155), vec3(1.0), sS) * mix(vec3(.60, .43, .38), vec3(1.0), sI)", "mix(vec3(.40, .31, .30), vec3(1.0), sS) * mix(vec3(.72, .58, .54), vec3(1.0), sI)");
      sh.fragmentShader = sh.fragmentShader.replaceAll(", 0.70) : vec3(1.0)", ", 0.30) : vec3(1.0)");
      tr("vec3 normal = normalize(normalMatrix * nL);", "nL = normalize(mix(nL, vec3(0.0, 0.0, -1.0), .50 * (1.0 - gIris))); vec3 normal = normalize(normalMatrix * nL);"); tr("float ac = mix(.35, 1.0, gAO);", "float ac = mix(.35, 1.0, gAO); totalEmissiveRadiance += diffuseColor.rgb * vec3(.035, .045, .055) * (1.0 - gIris);");
      tr("totalEmissiveRadiance += vec3(1.0, .95, .88) * (jan * .80 + reb * .10) * ac", `vec3 nl0 = normalize(normalMatrix * normalize(vOl)), eI = normalize(mix(E, normalize(normalMatrix * vec3(0.0, 0.0, -1.0)), .75)); vec2 qb = (nl0 - normalize(eI + vec3(${PONTO[0]}, ${PONTO[1]}, 0.0) * uRi / ${GLOBO.toFixed(4)})).xy * ${GLOBO.toFixed(4)} / uRi; float lb = length(qb), fb = fwidth(lb) + .02;
          totalEmissiveRadiance += vec3(1.0, .985, .96) * (1.0 - smoothstep(${PONTO[2]} - fb, ${PONTO[2]} + fb, lb)) * 1.25 * step(.0, nl0.z) * smoothstep(.1, .5, gAO)`);
      tr("reflectedLight.directSpecular *= gAO;", "reflectedLight.directSpecular *= gAO * .03; reflectedLight.indirectSpecular *= mix(1.0, .35, gIris);"); if (antes === sh.fragmentShader) console.error("coringa: olho sem mudança"); });
  }
}

function pontaDaSobrancelha(raiz) {
  junta(naCabeca(raiz).material, "sobr", (sh) => { const x = "#include <roughnessmap_fragment>", y = "#include <aomap_fragment>"; if (!sh.fragmentShader.includes(x) || !sh.fragmentShader.includes(y) || !sh.fragmentShader.includes("vRep")) console.error("coringa: a pele comum mudou, a ponta da sobrancelha não entrou");
    sh.fragmentShader = sh.fragmentShader.replace(x, `{ float a = abs(vRep.x), k = clamp((a - .0118) / .0142, 0.0, 1.0), dx = a - .0118, dy = min(1.5630 + .0010 * k - vRep.y, vRep.y - (1.5514 + .0008 * k)), d = (dx < .0022 || dy < .0022) ? .0022 - length(max(vec2(.0022) - vec2(dx, dy), 0.0)) : min(dx, dy);
      float g = max(fwidth(d), .00022), s = smoothstep(-g, g, d) * step(.06, vRep.z) * (1.0 - smoothstep(.0252, .0258, a)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SOBR.map((v) => Math.pow(v / 255, 2.2).toFixed(4)).join(", ")}), s); gPele *= 1.0 - .55 * s; }\n` + x)
      .replace(y, y + "\nreflectedLight.directSpecular *= mix(vec3(.52, .54, .64), vec3(1.0), gPele); reflectedLight.indirectSpecular *= mix(vec3(.70, .72, .84), vec3(1.0), gPele);"); });
}
const SOBR = [40, 31, 30];          // a mesma cor SOBR do base.py

function sorrisoDoTruco(raiz) {
  const L = [], boca = []; raiz.traverse((o) => { const d = o.morphTargetDictionary; if (!d || !("sorriso_e" in d) || !("boca_abre" in d)) return; L.push([o.morphTargetInfluences, d]); if (/^boca_/.test(o.material.name)) boca.push(o); }); let t0 = -9, antes = false;
  return () => { const [w, d] = L[0], so = w[d.sobrancelha_sobe], di = w[d.sorriso_d], es = w[d.sorriso_e], agora = performance.now() / 1000; const grita = so > .30 && Math.abs(so - di * 1.4) < .004 && es < .13; if (grita && !antes) t0 = agora - .37; else if (di < -.02) t0 = -9; antes = grita;          // perdeu a mão: sem sorriso
    const t = agora - t0; if (t > 2.6) return; const k = ss(.80, 1.02, t) * (1 - ss(2.1, 2.6, t)); if (k < .01) return;
    for (const [v, q] of L) { v[q.sorriso_d] = Math.max(v[q.sorriso_d], .95 * k); v[q.sorriso_e] = Math.max(v[q.sorriso_e], .95 * k); v[q.boca_abre] = Math.max(v[q.boca_abre], .46 * k); v[q.sobrancelha_sobe] = Math.max(v[q.sobrancelha_sobe], .30 * k); } for (const o of boca) o.visible = true; };
}

const NOS = 13, GROSSO = .0053, PASSO = 1 / 150, LADOS = 10, FATIAS = 40, PONTA = { E: 1.232, D: 1.216 }, ROXO = 0x7442bb;      // PONTA = altura em que o cordão acaba na pose de base; dali para baixo vem a ponteira
function trancado() {          // relevo da trança: duas famílias de fios em diagonal
  const n = 64, h = (x, y) => Math.max(Math.cos((x * 3 + y * 2) * 2 * Math.PI), Math.cos((x * 3 - y * 2) * 2 * Math.PI)), d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n, y = j / n, e = 1 / n, gx = (h(x + e, y) - h(x - e, y)) * .55, gy = (h(x, y + e) - h(x, y - e)) * .55, l = Math.hypot(gx, gy, 1), o = (j * n + i) * 4; d[o] = (-gx / l * .5 + .5) * 255; d[o + 1] = (-gy / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function cordoes(raiz, env) {
  const no = raiz.getObjectByName("CORDOES"); let c = null; raiz.traverse((o) => { if (o.isSkinnedMesh && o.material.name === "casaco") c = o; }); if (!no || !c || !no.userData.E) { console.error("coringa: sem cordões"); return Object.assign(() => {}, { mede: () => null }); }
  const g0 = c.geometry, P0 = g0.attributes.position, prova = Object.create(c); Object.defineProperty(prova, "geometry", { value: g0 });      // a página troca a malha de longe e de perto; a prova fica sempre com a mesma
  const acha = (q) => { let b = 9, j = 0; for (let i = 0; i < P0.count; i++) { const d = (P0.getX(i) - q[0]) ** 2 + (P0.getY(i) - q[1]) ** 2 + (P0.getZ(i) - q[2]) ** 2; if (d < b) { b = d; j = i; } } if (b > 4e-6) console.error("coringa: ponto do cordão longe do moletom", Math.sqrt(b)); return j; };
  const mapaTr = trancado(), pano = new THREE.MeshStandardMaterial({ color: ROXO, roughness: .78, metalness: 0, normalMap: mapaTr, normalScale: new THREE.Vector2(.55, .55), envMap: env, envMapIntensity: .6 }), metal = new THREE.MeshStandardMaterial({ color: 0xb4b6bf, roughness: .30, metalness: .92, envMap: env, envMapIntensity: 1.25 }), aro = new THREE.MeshStandardMaterial({ color: 0xa9abb5, roughness: .30, metalness: .92, envMap: env, envMapIntensity: 1.2 });
  const perfil = [[0, .0008], [.0052, 0], [.0062, -.0008], [.0063, -.0040], [.0068, -.0050], [.0070, -.0200], [.0079, -.0212], [.0082, -.0246], [.0076, -.0258], [0, -.0262]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), gPont = new THREE.LatheGeometry(perfil, 24), gAro = new THREE.TorusGeometry(.0076, .0019, 10, 28);
  const L = ["E", "D"].map((s) => {
    const linhas = no.userData[s], ii = linhas.map((q) => q.map(acha)), nl = linhas.length, S = { s, ii, nl, W: ii.map(() => [V(), V(), V()]), C: ii.map(() => V()), N: ii.map(() => V()), T: ii.map(() => V()), alto: new Float32Array(nl) };
    const y = linhas.map((q) => q[1][1]); let kf = 1; while (kf < nl - 2 && y[kf] > PONTA[s]) kf++; S.fim = kf - (PONTA[s] - y[kf]) / (y[kf - 1] - y[kf]); let comp = 0; for (let k = 0; k < S.fim; k++) { const a = linhas[k][1], b = linhas[k + 1][1], f = Math.min(1, S.fim - k); comp += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * f; } S.comp = comp; S.l0 = comp / (NOS - 1);
    S.X = Array.from({ length: NOS + 1 }, () => V()); S.O = S.X.map(() => V());          // o último nó é o peso da ponteira
    const g = new THREE.BufferGeometry(), nv = (FATIAS + 1) * (LADOS + 1), uv = new Float32Array(nv * 2), I = []; for (let i = 0; i <= FATIAS; i++) for (let j = 0; j <= LADOS; j++) { uv[(i * (LADOS + 1) + j) * 2] = j / LADOS; uv[(i * (LADOS + 1) + j) * 2 + 1] = i / FATIAS * Math.round(comp / .011); if (i < FATIAS && j < LADOS) { const a = i * (LADOS + 1) + j, b = a + LADOS + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    for (const k of ["position", "normal"]) { const q = new THREE.BufferAttribute(new Float32Array(nv * 3), 3); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
    S.tubo = new THREE.Mesh(g, pano); S.pont = new THREE.Mesh(gPont, metal); S.aro = new THREE.Mesh(gAro, aro); S.tubo.name = "CORDAO_" + s; S.pont.name = "PONTEIRA_" + s; S.aro.name = "ILHOS_" + s; for (const m of [S.tubo, S.pont, S.aro]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; raiz.add(m); } S.pont.matrixAutoUpdate = S.aro.matrixAutoUpdate = false; return S; });
  const t = V(), a = V(), n = V(), b = V(), p = V(), M = new THREE.Matrix4(), inv = new THREE.Matrix4(); let t0 = 0, folga = 0, solto = 0;
  const peito = (S) => { inv.copy(raiz.matrixWorld).invert().multiply(c.matrixWorld);
    S.ii.forEach((q, k) => q.forEach((i, e) => { prova.getVertexPosition(i, S.W[k][e]); S.W[k][e].applyMatrix4(inv); }));
    const nl = S.nl; for (let k = 0; k < nl; k++) { const u = Math.max(0, k - 1), d = Math.min(nl - 1, k + 1); S.C[k].copy(S.W[k][1]).multiplyScalar(.5).addScaledVector(S.W[u][1], .25).addScaledVector(S.W[d][1], .25); S.T[k].copy(S.W[k][2]).sub(S.W[k][0]).addScaledVector(S.W[u][2], .5).addScaledVector(S.W[u][0], -.5).addScaledVector(S.W[d][2], .5).addScaledVector(S.W[d][0], -.5).normalize(); }
    for (let k = 0; k < nl; k++) { a.copy(S.C[Math.max(0, k - 1)]).sub(S.C[Math.min(nl - 1, k + 1)]); S.N[k].crossVectors(S.T[k], a).normalize(); let h = 0; for (const w of S.W[k]) h = Math.max(h, t.copy(w).sub(S.C[k]).dot(S.N[k])); S.alto[k] = h * .75; }
    S.C[0].copy(S.W[0][1]).lerp(S.W[1][1], .38); S.N[0].copy(S.N[1]).lerp(S.N[2], .4).normalize(); };          // o ilhós fica 7 mm abaixo do vinco do capuz: em cima dele a argola ficava em pé, metade dentro do pano
  const aqui = (S, i) => { const r = Math.min(S.nl - 1.001, i / (NOS - 1) * S.fim), k = Math.floor(r), u = r - k; p.copy(S.C[k]).lerp(S.C[k + 1], u); n.copy(S.N[k]).lerp(S.N[k + 1], u).normalize(); return S.alto[k] * (1 - u) + S.alto[k + 1] * u + GROSSO + (i >= NOS - 1 ? .0026 : .0004); };          // lugar do nó i no peito (p), para fora (n) e altura do meio do cordão
  const comeca = (S) => { for (let i = 0; i <= NOS; i++) { const h = aqui(S, i); S.X[i].copy(p).addScaledVector(n, h); S.O[i].copy(S.X[i]); } };
  const anda = (S, dt) => { const X = S.X, O = S.O, UL = .020;
    for (let i = 1; i <= NOS; i++) { t.copy(X[i]).sub(O[i]).multiplyScalar(.965); const v = t.length(); if (v > .012) t.multiplyScalar(.012 / v); O[i].copy(X[i]); X[i].add(t); X[i].y -= 9.8 * dt * dt; }
    for (let r = 0; r < 12; r++) { aqui(S, 0); X[0].copy(p).addScaledVector(n, .0008); t.copy(S.C[1]).sub(S.C[0]).normalize(); X[1].copy(X[0]).addScaledVector(n, GROSSO * .95).addScaledVector(t, S.l0 * .85);
      for (let i = 1; i < NOS; i++) { const l = i === NOS - 1 ? UL : S.l0; t.copy(X[i + 1]).sub(X[i]); const d = t.length() || 1e-6, e = (d - l) / d, wa = i < 2 ? 0 : i === NOS - 1 ? .7 : .5; X[i].addScaledVector(t, e * wa); X[i + 1].addScaledVector(t, -e * (1 - wa)); }
      for (let i = 2; i < NOS; i++) { t.copy(X[i - 1]).add(X[i + 1]).multiplyScalar(.5).sub(X[i]); X[i].addScaledVector(t, .10); }
      for (let i = 2; i <= NOS; i++) { const h = aqui(S, i), f = h - t.copy(X[i]).sub(p).dot(n); if (f > 0) { X[i].addScaledVector(n, f); O[i].lerp(X[i], .12); } const la = S.T[Math.min(S.nl - 1, Math.round(Math.min(1, i / (NOS - 1)) * S.fim))]; X[i].addScaledVector(la, -t.copy(X[i]).sub(p).dot(la) * .025); } } };
  const desenha = (S) => { const curva = new THREE.CatmullRomCurve3(S.X.slice(0, NOS), false, "centripetal"), A = S.tubo.geometry.attributes, Pp = A.position.array, Nn = A.normal.array, C = [], T = []; for (let i = 0; i <= FATIAS; i++) C.push(curva.getPoint(i / FATIAS)); for (let i = 0; i <= FATIAS; i++) T.push(C[Math.min(FATIAS, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize());
    aqui(S, 0); const eN = n.clone(); for (let i = 0, k = 0; i <= FATIAS; i++) { eN.addScaledVector(T[i], -eN.dot(T[i])).normalize(); b.crossVectors(T[i], eN); for (let j = 0; j <= LADOS; j++, k += 3) { const w = j / LADOS * 2 * Math.PI, co = Math.cos(w), si = Math.sin(w); for (const [e, x] of [[0, "x"], [1, "y"], [2, "z"]]) { Nn[k + e] = eN[x] * co + b[x] * si; Pp[k + e] = C[i][x] + Nn[k + e] * GROSSO; } } }
    A.position.needsUpdate = A.normal.needsUpdate = true; const y = S.X[NOS - 1].clone().sub(S.X[NOS]).normalize(), z = eN.clone().addScaledVector(y, -eN.dot(y)).normalize(), x = V().crossVectors(y, z); S.pont.matrix.makeBasis(x, y, z).setPosition(t.copy(C[FATIAS]).addScaledVector(y, .0012)); S.pont.matrixWorldNeedsUpdate = true;
    aqui(S, 0); a.set(0, 1, 0).addScaledVector(n, -n.y).normalize(); b.crossVectors(a, n); S.aro.matrix.makeBasis(b, a, n.clone()).setPosition(t.copy(p).addScaledVector(n, .0010)); S.aro.matrixWorldNeedsUpdate = true; };
  let novo = true, resto = 0; const antes = [V(9, 9, 9), V(9, 9, 9)];
  const roda = () => { const agora = performance.now() / 1000, dt = Math.min(.05, agora - t0); t0 = agora; c.updateWorldMatrix(true, false); resto = Math.min(resto + dt, .05); const passos = Math.floor(resto / PASSO); resto -= passos * PASSO; folga = 9; solto = 0;
    L.forEach((S, q) => { peito(S); const pulo = antes[q].distanceTo(S.C[5]); antes[q].copy(S.C[5]); if (novo || pulo > .05) { comeca(S); for (let i = 0; i < 240; i++) anda(S, PASSO); } else for (let i = 0; i < passos; i++) anda(S, PASSO); desenha(S);
      for (let i = 2; i <= NOS; i++) { const h = aqui(S, i), f = t.copy(S.X[i]).sub(p).dot(n) - h; folga = Math.min(folga, f); solto = Math.max(solto, f); } }); novo = false; };
  roda.mede = () => ({ entra_mm: +(Math.min(0, folga) * 1000).toFixed(2), solta_mm: +(solto * 1000).toFixed(1) }); return roda;
}

function brinco(raiz, env) {
  const cab = naCabeca(raiz), i = cab ? cab.skeleton.bones.findIndex((b) => /Head$/.test(b.name)) : -1; if (i < 0) { console.error("coringa: não achei o osso da cabeça para o brinco"); return; }
  const m = new THREE.Mesh(new THREE.TorusGeometry(.0056, .0015, 14, 40), new THREE.MeshStandardMaterial({ color: 0xc9ccd6, roughness: .20, metalness: .95, envMap: env, envMapIntensity: 1.5 })); m.name = "BRINCO"; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true;
  m.matrix.copy(cab.skeleton.boneInverses[i]).multiply(new THREE.Matrix4().compose(V(...ORELHA), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 52 * G, 0)), V(1, 1, 1))); cab.skeleton.bones[i].add(m);
}
const ORELHA = [.0812, 1.4834, -.0185];

export default async function extra(raiz, cx) {
  await materia(raiz); poroSoltoDoAperto(raiz); relevoFirme(raiz); const fundo = fundoDaBoca(raiz) || (() => {}); cantoEscuro(raiz); pontaDaSobrancelha(raiz); brinco(raiz, cx.env);
  const lid = await palpebra(raiz, cx, { dados: "assets/pele/coringa-palpebra.json", cilios: [1, 0], comprido: .05, cor: [.017, .0105, .010] }), cord = cordoes(raiz, cx.env); raiz.userData.mede = () => cord.mede();
  const olhos = ["olho_E", "olho_D"].map((n) => raiz.getObjectByName(n)).map((o) => ({ o, q0: o.quaternion.clone(), i0: o.quaternion.clone().invert(), feito: null })), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YXZ"), traco = delineado(raiz); let barba = null, cab = null, arte = false, riso = null;
  const prende = () => { const m = ["fios_cabelo", "fios_rosto"].map((n) => raiz.getObjectByName(n)); cab = naCabeca(raiz); if (!cab || !m[0] || !m[1]) return; prendeNaPele(cab, m); barba = barbaDaBochecha(cab, m[1]); };          // os fios são plantados ao mesmo tempo que este arquivo carrega: espera a 1ª vez que existirem
  return { perto(sim) { if (!arte) { olhoDaArte(raiz); riso = sorrisoDoTruco(raiz); arte = true; } riso(); lid.perto(sim);          // antes da 1ª volta da pálpebra: é nela que o traço é medido
    traco(); cord(); fundo(); if (!barba) prende();
    if (barba) barba(cab.morphTargetInfluences[cab.morphTargetDictionary.bochecha_lingua] || 0);
    for (const x of olhos) { if (x.feito && x.feito.equals(x.o.quaternion)) continue; e.setFromQuaternion(q.copy(x.i0).multiply(x.o.quaternion), "YXZ"); e.set(macio(e.x, e.x < 0 ? BAIXO : CIMA), macio(e.y, LADO) + (/_E/.test(x.o.name) ? FORA : -FORA), 0, "YXZ"); x.o.quaternion.copy(x.q0).multiply(q.setFromEuler(e)); x.feito = x.o.quaternion.clone(); } } };
}
