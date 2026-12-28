import * as THREE from "three";
import { bytes64 } from "../modelo.js";
import { luzes } from "../refino.js";
import { BRILHO, luzDeFio } from "../fios.js";
const SEG = 5;
const FITA = (() => { const p = [], i = []; for (let k = 0; k < SEG; k++) p.push(-.5, k / SEG, 0, .5, k / SEG, 0); p.push(0, 1, 0); for (let k = 0; k < SEG - 1; k++) { const a = k * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } i.push(SEG * 2 - 2, SEG * 2 - 1, SEG * 2); return { p: new Float32Array(p), i }; })();
const VERT = `
attribute vec3 aA, aB, aC, aD; attribute vec4 aOsso, aNor, aCor, aEx; uniform float uGrosso; uniform vec4 uCaixa; varying vec3 vTan, vCorF; varying vec4 vFx;
mat4 ossoEm(float v){ float i = floor(v), f = v - i; return getBoneMatrix(i) * (1.0 - f) + getBoneMatrix(f > 0.0 ? i + 1.0 : i) * f; }
vec3 poe(vec3 p, float v){ return (bindMatrixInverse * (ossoEm(v / 512.0) * (bindMatrix * vec4(p * uCaixa.w + uCaixa.xyz, 1.0)))).xyz; }
`, VERT_N = `
  float ft = position.y, fx = position.x; vec3 q0 = poe(aA, aOsso.x), q1 = poe(aB, aOsso.y), q2 = poe(aC, aOsso.z), q3 = poe(aD, aOsso.w);
  float a0 = ft, a1 = ft - 1.0 / 3.0, a2 = ft - 2.0 / 3.0, a3 = ft - 1.0;
  vec3 fp = q0 * (-4.5 * a1 * a2 * a3) + q1 * (13.5 * a0 * a2 * a3) + q2 * (-13.5 * a0 * a1 * a3) + q3 * (4.5 * a0 * a1 * a2);
  vec3 fT = normalize(q0 * (-4.5 * (a2 * a3 + a1 * a3 + a1 * a2)) + q1 * (13.5 * (a2 * a3 + a0 * a3 + a0 * a2)) + q2 * (-13.5 * (a1 * a3 + a0 * a3 + a0 * a1)) + q3 * (4.5 * (a1 * a2 + a0 * a2 + a0 * a1)) + vec3(1e-7));
  vec3 camO = (transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz)) / dot(modelMatrix[0].xyz, modelMatrix[0].xyz);
  vec3 fV = normalize(camO - fp), fS = normalize(cross(fT, fV)); float larg = aCor.w * ${(255 / 2e5).toFixed(8)} * uGrosso * mix(1.0, .25, ft * ft) * mix(.55, 1.0, smoothstep(0.0, .15, ft));
  fp += fS * fx * larg; vec3 nF = mat3(bindMatrixInverse) * (mat3(ossoEm(aOsso.y / 512.0)) * (mat3(bindMatrix) * aNor.xyz)); vec3 objectNormal = normalize(normalize(nF) + fS * fx * .9 + fT * .15);
  #ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
  #endif
  vTan = normalize((modelViewMatrix * vec4(fT, 0.0)).xyz); vCorF = aCor.rgb; vFx = vec4(ft, aEx.x, aEx.y, aEx.z);
`;
function materialDoFio(env, u) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, envMap: env, envMapIntensity: .55, side: THREE.DoubleSide }); m.name = "fio";
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); luzes(sh, { lampada: ".55", chave: .85, pele: false });
    sh.vertexShader = sh.vertexShader.replace("#include <skinning_pars_vertex>", "#include <skinning_pars_vertex>" + VERT).replace("#include <beginnormal_vertex>", VERT_N).replace("#include <begin_vertex>", "vec3 transformed = fp;").replace("#include <skinbase_vertex>", "").replace("#include <skinnormal_vertex>", "").replace("#include <skinning_vertex>", "");
    const tr = luzDeFio(sh); sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("#include <common>", "#include <common>\nuniform vec2 uGanho; varying vec3 vTan, vCorF; varying vec4 vFx;" + BRILHO).replace("#include <lights_physical_pars_fragment>", tr(THREE.ShaderChunk.lights_physical_pars_fragment))
      .replace("#include <color_fragment>", `gFio = 1.0; gTan = normalize(vTan); gRnd = vFx.z; gLustro = uGanho.y * vFx.w; { vec3 c = vCorF * vCorF * (vCorF * .3 + .7); diffuseColor.rgb = c * mix(.78, 1.42, vFx.y) * mix(.72, 1.32, vFx.z) * mix(vec3(1.0), vec3(1.30, 1.12, .86), .6 * smoothstep(.25, 1.0, vFx.x) * vFx.z) * mix(.62, 1.10, smoothstep(0.0, .6, vFx.x)) * mix(.50, 1.0, vFx.w) * uGanho.x; }`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
  m.customProgramCacheKey = () => "fio-rabo-lucia"; return m;
}
function juntaMechas(raiz, raio = .042, solta = .011) {
  const no = raiz.getObjectByName("CABELO"), { nos, nb, pontas } = no.userData, O = [], R = [], d = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let c = 0; c < nos; c++) { O.push([]); R.push([]); for (let k = 0; k < nb; k++) { const b = no.getObjectByName("mecha_" + c + "_" + k); O[c].push(b); R[c].push(b.position.clone()); } R[c].push(new THREE.Vector3(...pontas[c])); }
  const viz = Array.from({ length: nb + 1 }, (_, k) => R.map((r) => { const w = R.map((s) => Math.exp(-r[k].distanceToSquared(s[k]) / (raio * raio))), t = w.reduce((a, b) => a + b); return w.map((v) => v / t); })), P = R.map((r) => r.map(() => new THREE.Vector3())), U = R.map((r) => r.map(() => new THREE.Vector3())), L = R.map((r) => r.slice(1).map((p, i) => p.distanceTo(r[i]))), D = R.map((r) => r.slice(1).map((p, i) => p.clone().sub(r[i]).normalize())), m = new THREE.Vector3();
  return () => {
    for (let c = 0; c < nos; c++) for (let k = 0; k <= nb; k++) { const p = P[c][k]; if (k < nb) p.copy(O[c][k].position); else p.copy(D[c][nb - 1]).applyQuaternion(O[c][nb - 1].quaternion).multiplyScalar(L[c][nb - 1]).add(O[c][nb - 1].position); U[c][k].copy(p).sub(R[c][k]); }
    for (let c = 0; c < nos; c++) { for (let k = 2; k <= nb; k++) { m.set(0, 0, 0); const w = viz[k][c]; for (let j = 0; j < nos; j++) m.addScaledVector(U[j][k], w[j]); d.copy(U[c][k]).sub(m); const l = d.length(), lim = solta * (k - 1) / (nb - 1), novo = l > lim ? lim + (l - lim) * .18 : l; P[c][k].copy(R[c][k]).add(m).addScaledVector(d, l > 1e-6 ? novo / l : 0); d.copy(P[c][k]).sub(P[c][k - 1]); P[c][k].copy(P[c][k - 1]).addScaledVector(d, L[c][k - 1] / (d.length() || 1)); }
      for (let k = 1; k < nb; k++) { O[c][k].position.copy(P[c][k]); O[c][k].quaternion.copy(q.setFromUnitVectors(D[c][k], d.copy(P[c][k + 1]).sub(P[c][k]).normalize())); } }
  };
}
export default async function cabelo(raiz, { env }) {
  let cab, rabo; raiz.traverse((o) => { if (!o.isMesh) return; if (/cabeca_mat$/.test(o.material.name)) cab = o; if (o.material.name === "cabelo") rabo = o; });
  cab.geometry.setAttribute("aLivre", new THREE.BufferAttribute(new Float32Array(cab.geometry.attributes.position.count).fill(1), 1));
  const PORO = "ruido(vRep * 900.0) * .00010 + ruido(vRep * 430.0) * .00012", FINO = "ruido(vRep * 1500.0) * .000045 + ruido(vRep * 760.0) * .000055", vistos = new Set();
  raiz.traverse((o) => { const m = o.isMesh && o.material; if (!m || vistos.has(m) || !(/cabeca_mat$|^palpebra|^pele$/.test(m.name))) return; vistos.add(m); const antes = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { antes(sh, r); if (!sh.fragmentShader.includes(PORO)) console.error("lúcia: não achei o poro em", m.name); sh.fragmentShader = sh.fragmentShader.replace(PORO, FINO); }; m.needsUpdate = true; });

  const le = async (a) => (await fetch(a)).json(), [D, DP] = await Promise.all([le("assets/pele/lucia-rabo.json"), le("assets/pele/lucia-ponta.json")]), grupos = [];
  function planta(D, corpo, nome, ganho, umOsso) {
    const b = bytes64(D.fios).buffer, n = D.n; let p = 0; const pega = (T, k) => { const a = new T(b, p, n * k); p += a.byteLength; return a; };
    const pos = pega(Int16Array, 12), osso = pega(Uint16Array, 4), nor = pega(Int8Array, 4), cor = pega(Uint8Array, 4), ex = pega(Uint8Array, 4); if (umOsso !== undefined) osso.fill(umOsso * 512);
    const g = new THREE.InstancedBufferGeometry(), ib = new THREE.InstancedInterleavedBuffer(pos, 12); g.setAttribute("position", new THREE.BufferAttribute(FITA.p, 3)); g.setIndex(FITA.i); ["aA", "aB", "aC", "aD"].forEach((s, i) => g.setAttribute(s, new THREE.InterleavedBufferAttribute(ib, 3, i * 3, true)));
    g.setAttribute("aOsso", new THREE.InstancedBufferAttribute(osso, 4)); g.setAttribute("aNor", new THREE.InstancedBufferAttribute(nor, 4, true)); g.setAttribute("aCor", new THREE.InstancedBufferAttribute(cor, 4, true)); g.setAttribute("aEx", new THREE.InstancedBufferAttribute(ex, 4, true)); g.instanceCount = n;
    const u = { uGrosso: { value: 1 }, uGanho: { value: new THREE.Vector2(...ganho) }, uCaixa: { value: new THREE.Vector4(...D.origem, D.escala) } }, f = new THREE.SkinnedMesh(g, materialDoFio(env, u)); f.name = nome; f.frustumCulled = false; f.receiveShadow = true; f.castShadow = false;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...D.origem), .6); f.boundingSphere = g.boundingSphere.clone(); f.raycast = () => {}; f.position.copy(corpo.position); f.quaternion.copy(corpo.quaternion); f.scale.copy(corpo.scale); corpo.parent.add(f); f.bind(corpo.skeleton, corpo.bindMatrix); grupos.push([g, u, n]); return f;
  }
  const fios = planta(D, rabo, "fios_rabo", [1.22, 1.05]), ponta = planta(DP, cab, "fios_ponta", [1.0, 1.0], cab.skeleton.bones.findIndex((b) => /Head$/.test(b.name)));
  const I = rabo.geometry.index.array, fica = new Uint8Array(I.length / 3).fill(1); for (const [a, z] of D.tira) fica.fill(0, a, z); const novo = []; for (let t = 0; t < fica.length; t++) if (fica[t]) novo.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); rabo.geometry.setIndex(novo);
  { const p = rabo.geometry.attributes.position; for (const [i, x, y, z] of D.desce || []) p.setXYZ(i, p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); p.needsUpdate = true; }      // o anel da base não fura mais o couro quando ela abaixa a cabeça
  const mr = rabo.material, antesR = mr.onBeforeCompile; mr.color.setRGB(.92, .75, .68); mr.roughness = .95; mr.envMapIntensity = .5; rabo.receiveShadow = true;
  mr.onBeforeCompile = (sh, r) => { antesR(sh, r); luzes(sh, { lampada: ".55", chave: .85, pele: false }); sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("(.55 + .5 * fio); }", "(.55 + .5 * fio) * .30; }"); }; mr.customProgramCacheKey = () => "cabelo-lucia"; mr.needsUpdate = true;

  const junta = juntaMechas(raiz);
  let era; return { fios, ponta, perto(sim) {
    junta();
    if (sim === era) return; era = sim; for (const [g, u, n] of grupos) { g.instanceCount = sim ? n : Math.round(n * .34); u.uGrosso.value = sim ? 1 : 1.9; } } };
}
