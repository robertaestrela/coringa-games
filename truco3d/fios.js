import * as THREE from "three";
import { abreFios } from "./modelo.js";
import { luzes } from "./refino.js";
const ESC = .18, MOR = .03;

function leArquivo(b) {
  const h = new Uint32Array(b, 0, 6); if (h[0] !== 0x46494F53) throw new Error("fios: arquivo estranho"); let o = 24; const pega = (T, n) => { const a = new T(b, o, n); o += Math.ceil(n * T.BYTES_PER_ELEMENT / 4) * 4; return a; };
  const lote = (n) => ({ n, p: pega(Int16Array, n * 9), nor: pega(Int8Array, n * 4), u: pega(Uint8Array, n * 8) });
  const cab = lote(h[2]), ros = lote(h[3]); ros.mor = pega(Int16Array, h[3] * h[4] * 3); ros.nf = h[4]; return { cab, ros, fluxo: pega(Int8Array, h[5] * 4) };
}
export const BRILHO = `
vec3 gTan = vec3(0.0, 1.0, 0.0); float gFio = 0.0, gRnd = .5, gLustro = 1.0;
float faixa(vec3 T, vec3 H, float e){ float d = dot(T, H); return smoothstep(-1.0, 0.0, d) * pow(sqrt(max(0.0, 1.0 - d * d)), e); }
`;
export function luzDeFio(sh) {
  const a = THREE.ShaderChunk.lights_physical_pars_fragment, alvo = "reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );"; if (!a.includes(alvo)) console.error("fios: o brilho não entrou");
  return (txt) => txt.replace(alvo, `if (gFio > .5) { vec3 H = normalize(directLight.direction + geometryViewDir), Ta = normalize(gTan + geometryNormal * (-.10 + .10 * gRnd)), Tb = normalize(gTan + geometryNormal * (.12 + .16 * gRnd)); float at = smoothstep(-.25, .6, dot(geometryNormal, directLight.direction));
      reflectedLight.directSpecular += directLight.color * at * gLustro * (vec3(1.0, .90, .80) * faixa(Ta, H, 90.0) * .055 + (material.diffuseColor * 2.2 + .012) * faixa(Tb, H, 18.0) * .22); } else ` + alvo);
}
const VERT = `
attribute vec3 aP0, aP1, aP2; attribute vec4 aNor, aCor, aEx; uniform float uGrosso; varying vec3 vTan, vCorF; varying vec4 vFx;
#ifdef COM_FORMA
uniform highp sampler2D uMor; uniform float uInf[5];
#endif
`, VERT_N = `
  float ft = position.y, fx = position.x; 
  #ifdef SOLTO
  vec3 q0 = aP0, q1 = aP1, q2 = aP2, orig = vec3(0.0);
  #else
  vec3 q0 = aP0 * ${ESC}, q1 = aP1 * ${ESC}, q2 = aP2 * ${ESC}, orig = vec3(0.0, 1.55, 0.0);
  #endif
  q1 = q1 * 2.0 - (q0 + q2) * .5;
  vec3 fp = mix(mix(q0, q1, ft), mix(q1, q2, ft), ft) + orig, fT = normalize(mix(q1 - q0, q2 - q1, ft) + vec3(1e-7));
  #ifdef COM_FORMA
  for (int k = 0; k < 5; k++) if (abs(uInf[k]) > .001) fp += texelFetch(uMor, ivec2(k, gl_InstanceID), 0).xyz * uInf[k];
  #endif
  vec3 camO = (transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz)) / dot(modelMatrix[0].xyz, modelMatrix[0].xyz);
  vec3 fV = normalize(camO - fp), fS = normalize(cross(fT, fV)); float larg = aCor.w * ${(255 / 2e5).toFixed(8)} * uGrosso * mix(1.0, .22, ft * ft);
  fp += fS * fx * larg; vec3 objectNormal = normalize(aNor.xyz + fS * fx * .9 + fT * .15);
  #ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
  #endif
  vTan = normalize((modelViewMatrix * vec4(fT, 0.0)).xyz); vCorF = aCor.rgb; vFx = vec4(ft, aEx.y, aEx.z, aEx.x * 255.0);
`;
function material(env, forma, u, solto, nome = "", lustro = [1, .35, .30, .30, .50]) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, envMap: env, envMapIntensity: .55, side: THREE.DoubleSide }); m.name = "fio"; if (forma) m.defines.COM_FORMA = 1; if (solto) m.defines.SOLTO = 1;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); luzes(sh, { lampada: ".55", chave: .85, pele: false });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + VERT).replace("#include <beginnormal_vertex>", VERT_N).replace("#include <begin_vertex>", "vec3 transformed = fp;");
    const tr = luzDeFio(sh); sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("#include <common>", "#include <common>\nvarying vec3 vTan, vCorF; varying vec4 vFx;" + BRILHO).replace("#include <lights_physical_pars_fragment>", tr(THREE.ShaderChunk.lights_physical_pars_fragment))
      .replace("#include <color_fragment>", `gFio = 1.0; gTan = normalize(vTan); gRnd = vFx.z; { vec3 c = vCorF * vCorF * (vCorF * .3 + .7); float mecha = vFx.y, um = vFx.z; bool cima = vFx.w < .5, cab = vFx.w < 1.5; gLustro = cima ? ${lustro[0].toFixed(3)} : cab ? ${lustro[1].toFixed(3)} : vFx.w < 2.5 ? ${lustro[2].toFixed(3)} : vFx.w > 3.5 ? ${lustro[4].toFixed(3)} : ${lustro[3].toFixed(3)}; float tom = (cima ? mix(.78, 1.42, mecha) : mix(.92, 1.10, mecha)) * (cima ? mix(.72, 1.32, um) : mix(.70, 1.12, um)); vec3 ouro = mix(vec3(1.0), vec3(1.30, 1.12, .86), (cima ? .75 : .15) * smoothstep(.25, 1.0, vFx.x) * um); diffuseColor.rgb = c * tom * ouro * mix(cab ? .50 : vFx.w < 2.5 ? .80 : .70, cima ? 1.12 : 1.0, smoothstep(0.0, .75, vFx.x)); }`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); };
  m.customProgramCacheKey = () => "fio" + nome + (forma ? "F" : "") + (solto ? "S" : ""); return m;
}
const FITA = (() => { const p = [], i = [], n = 4; for (let k = 0; k < n; k++) p.push(-.5, k / n, 0, .5, k / n, 0); p.push(0, 1, 0); for (let k = 0; k < n - 1; k++) { const a = k * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } i.push(n * 2 - 2, n * 2 - 1, n * 2); return { p: new Float32Array(p), i }; })();

export function fitaSolta(n, ex, { env, cor }) {
  const q = new THREE.InstancedBufferGeometry(), ib = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 9), 9); ib.setUsage(THREE.DynamicDrawUsage); q.setAttribute("position", new THREE.BufferAttribute(FITA.p, 3)); q.setIndex(FITA.i); for (let c = 0; c < 3; c++) q.setAttribute("aP" + c, new THREE.InterleavedBufferAttribute(ib, 3, c * 3));
  const no = new Float32Array(n * 4), co = new Float32Array(n * 4), e = new Float32Array(n * 4); for (let i = 0; i < n; i++) { no.set([0, .35, -.94, 0], i * 4); co.set([...cor.map((v) => Math.sqrt(v)), ex[i * 2] * 2e5 / 255], i * 4); e.set([4 / 255, .5, ex[i * 2 + 1], 1], i * 4); }
  q.setAttribute("aNor", new THREE.InstancedBufferAttribute(no, 4)); q.setAttribute("aCor", new THREE.InstancedBufferAttribute(co, 4)); q.setAttribute("aEx", new THREE.InstancedBufferAttribute(e, 4)); q.instanceCount = n;
  const m = new THREE.Mesh(q, material(env, false, { uGrosso: { value: 1 } }, true)); m.frustumCulled = false; return { malha: m, pontos: ib };
}

export async function plantaFios(raiz, { env, arquivo, nome, ajuste = {} }) {
  const D = leArquivo(await abreFios(await (await fetch(arquivo)).json())); let cab; raiz.traverse((o) => { if (o.isMesh && /cabeca_mat$/.test(o.material.name)) cab = o; });
  const k = cab.skeleton.bones.findIndex((b) => /Head$/.test(b.name)), g = new THREE.Group(); g.name = "FIOS"; g.matrixAutoUpdate = false; g.matrix.multiplyMatrices(cab.skeleton.boneInverses[k], cab.bindMatrix); cab.skeleton.bones[k].add(g);
  const us = [], ms = []; for (const [nome, L] of [["cabelo", D.cab], ["rosto", D.ros]]) {
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(FITA.p, 3)); q.setIndex(FITA.i); const ib = new THREE.InstancedInterleavedBuffer(L.p, 9), u8 = new THREE.InstancedInterleavedBuffer(L.u, 8);
    for (let c = 0; c < 3; c++) q.setAttribute("aP" + c, new THREE.InterleavedBufferAttribute(ib, 3, c * 3, true)); q.setAttribute("aNor", new THREE.InstancedBufferAttribute(L.nor, 4, true)); q.setAttribute("aCor", new THREE.InterleavedBufferAttribute(u8, 4, 0, true)); q.setAttribute("aEx", new THREE.InterleavedBufferAttribute(u8, 4, 4, true)); q.instanceCount = L.n;
    const u = { uGrosso: { value: 1 } }; if (L.mor) { const t = new Float32Array(L.n * L.nf * 4), M = L.mor; for (let i = 0, s = 0, d = 0; i < L.n * L.nf; i++, s += 3, d += 4) { t[d] = M[s] / 32767 * MOR; t[d + 1] = M[s + 1] / 32767 * MOR; t[d + 2] = M[s + 2] / 32767 * MOR; } const x = new THREE.DataTexture(t, L.nf, L.n, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; u.uMor = { value: x }; u.uInf = { value: new Array(5).fill(0) }; }
    const m = new THREE.Mesh(q, material(env, !!L.mor, u, false, nome, ajuste.lustro)); m.name = "fios_" + nome; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; g.add(m); us.push(u); ms.push([m, L.n]);
    if (L.mor) m.onBeforeRender = () => { const d = cab.morphTargetDictionary, v = cab.morphTargetInfluences; ["boca_abre", "sobrancelha_sobe", "bochecha_lingua", "sorriso_d", "sorriso_e"].forEach((f, i) => { u.uInf.value[i] = v[d[f]] || 0; }); }; }
  let era; const perto = (sim) => { if (sim === era) return; era = sim; for (const [m, n] of ms) m.geometry.instanceCount = sim ? n : Math.round(n * .34); for (const u of us) u.uGrosso.value = sim ? 1 : 1.9; }; perto(true);
  return { grupo: g, perto, total: D.cab.n + D.ros.n, fluxo: D.fluxo };
}
