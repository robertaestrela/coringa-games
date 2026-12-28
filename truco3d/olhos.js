import * as THREE from "three";
import { luzes } from "./refino.js";
import { fitaSolta } from "./fios.js";
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function curva(pts) { const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0]; for (const p of pts) { const l = [1, p.x * 100, p.x * p.x * 1e4]; for (let i = 0; i < 3; i++) { b[i] += l[i] * p.y; for (let j = 0; j < 3; j++) A[i][j] += l[i] * l[j]; } }
  const m = new THREE.Matrix3().set(...A[0], ...A[1], ...A[2]).invert(), v = V3(...b).applyMatrix3(m); return V3(v.x, v.y * 100, v.z * 1e4); }
const afinaPts = (P, k, ponta) => { const e = espinha(P, 40), n = e.length - 1, meio = (e[0].x + e[n].x) / 2, vao = e[n].x - e[0].x; return P.map((p) => { let d = 9, c = e[0]; for (let j = 0; j < n; j++) { const s = V3().subVectors(e[j + 1], e[j]), t = Math.max(0, Math.min(1, V3().subVectors(p, e[j]).dot(s) / s.lengthSq())), q = e[j].clone().addScaledVector(s, t), dd = q.distanceTo(p); if (dd < d) { d = dd; c = q; } } const u = Math.min(1, Math.abs((c.x - meio) / vao * 2)); return c.clone().lerp(p, k * (1 + (ponta - 1) * u * u * u)); }); };
const afina = (o, k, ponta = 1) => { const p = o.geometry.attributes.position, P = Array.from({ length: p.count }, (_, i) => V3().fromBufferAttribute(p, i)), N = afinaPts(P, k, ponta), rel = o.geometry.morphTargetsRelative;
  for (const m of o.geometry.morphAttributes.position || []) { const F = afinaPts(P.map((v, i) => { const d = V3().fromBufferAttribute(m, i); return rel ? d.add(v) : d; }), k, ponta); F.forEach((v, i) => { if (rel) v.sub(N[i]); m.setXYZ(i, v.x, v.y, v.z); }); m.needsUpdate = true; }   // fechado também fica fino
  N.forEach((v, i) => p.setXYZ(i, v.x, v.y, v.z)); p.needsUpdate = true; };
function espinha(pts, n) { const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), s = Array.from({ length: n }, () => [V3(), 0]); for (const p of pts) { const k = Math.min(n - 1, Math.floor((p.x - x0) / (x1 - x0) * n)); s[k][0].add(p); s[k][1]++; } return s.filter((q) => q[1]).map((q) => q[0].divideScalar(q[1])); }

export async function refinaOlhos(raiz, { env, iris, ajuste = {}, chave = V3(.62, .60, -.66).normalize() }) {
  const { traco = [.34, .35], cilios: quantos = [64, 34], comprido = 1, raio: raioIris = .00806 } = ajuste.olhos || {};
  const tx = await new THREE.TextureLoader().loadAsync(iris); tx.anisotropy = 4; tx.colorSpace = THREE.SRGBColorSpace; raiz.updateMatrixWorld(true); const cilios = [];
  for (const s of ["D", "E"]) {
    const olho = raiz.getObjectByName("olho_" + s), sup = raiz.getObjectByName("cilio_" + s), inf = raiz.getObjectByName("contorno_olho_" + s), palp = raiz.getObjectByName("palpebra_" + s), q0 = olho.quaternion.clone(), inv = olho.matrixWorld.clone().invert();
    const pega = (o, forma) => { const p = o.geometry.attributes.position, d = forma ? o.geometry.morphAttributes.position[0] : null, m = inv.clone().multiply(o.matrixWorld), r = []; for (let i = 0; i < p.count; i++) { const v = V3().fromBufferAttribute(p, i); if (d) v.add(V3().fromBufferAttribute(d, i)); r.push(v.applyMatrix4(m)); } return r; };
    const pS = pega(sup), pI = pega(inf), pF = pega(sup, true), cS = curva(pS), cI = curva(pI), dentro = s === "E" ? 1 : -1, xs = pS.map((p) => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
    afina(sup, traco[0], traco[1]); afina(inf, .85); sup.material = sup.material.clone(); sup.material.color.setRGB(.050, .026, .018); sup.material.roughness = .8; sup.material.envMapIntensity = .3;
    inf.material = inf.material.clone(); inf.material.color.setRGB(.40, .175, .125); inf.material.roughness = .34; inf.material.envMapIntensity = .8;
    const u = { uIris: { value: tx }, uGira: { value: new THREE.Matrix3() }, uSup: { value: cS }, uBaixo: { value: cI }, uFecha: { value: 0 }, uRi: { value: raioIris }, uCantos: { value: V3(x0, x1, dentro) }, uChave: { value: chave } };
    const m = olho.material; m.map = null; m.roughness = .10; m.envMap = env; m.envMapIntensity = .75;
    olho.onBeforeRender = () => { u.uGira.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q0.clone().invert().multiply(olho.quaternion))); u.uFecha.value = Math.max(0, Math.min(1, sup.morphTargetInfluences[0])); };
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); luzes(sh, { lampada: ".35", chave: .7, pele: false });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat3 uGira; varying vec3 vOl, vOlV, vPr;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOl = position; vPr = uGira * position; vOlV = transpose(mat3(modelMatrix)) * (cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz);");
      sh.fragmentShader = sh.fragmentShader.replace("float gPele = 1.0", "float gPele = 0.0").replace("#include <common>", `#include <common>
        varying vec3 vOl, vOlV, vPr; uniform sampler2D uIris; uniform vec3 uSup, uBaixo, uCantos, uChave; uniform float uFecha, uRi; uniform mat3 normalMatrix; float gIris, gAO, gMolha;
        float hO(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 57.0); }
        float rO(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hO(i), hO(i + vec2(1, 0)), f.x), mix(hO(i + vec2(0, 1)), hO(i + vec2(1, 1)), f.x), f.y); }`)
        .replace("#include <color_fragment>", `
        vec2 dI = vOl.xy / uRi; float rr = length(dI); vec3 Vl = normalize(vOlV);
        vec2 dF = dI - Vl.xy / max(.45, -Vl.z) * .20 * smoothstep(1.02, .55, rr); float rf = length(dF); gIris = smoothstep(1.05, .93, rr) * step(vOl.z, 0.0);
        vec3 ir = texture2D(uIris, .5 + vec2(dF.x, dF.y) * .42).rgb; ir *= 1.05 + 1.05 * smoothstep(-.25, .95, -dF.y / max(rf, .2)) * smoothstep(.34, .72, rf);          // a luz que entra por cima acende a metade de baixo da íris
        float canto = smoothstep(.30, 1.0, abs((vPr.x - (uCantos.x + uCantos.y) * .5) / (uCantos.y - uCantos.x) * 2.0)), v1 = abs(rO(vPr.xy * vec2(620.0, 1900.0) + rO(vPr.xy * 900.0) * 3.0) - .5);
        vec3 br = mix(vec3(.80, .765, .73), vec3(.70, .42, .36), canto * .42); br = mix(br, vec3(.66, .22, .18), smoothstep(.045, .0, v1) * .30 * canto); br *= mix(.80, 1.0, smoothstep(1.0, 1.35, rr));
        float carun = smoothstep(.0052, .0022, abs(vPr.x - (uCantos.z > 0.0 ? uCantos.y : uCantos.x))); br = mix(br, vec3(.62, .27, .22), carun * .8);
        float yS = uSup.x + uSup.y * vPr.x + uSup.z * vPr.x * vPr.x, yI = uBaixo.x + uBaixo.y * vPr.x + uBaixo.z * vPr.x * vPr.x; yS = mix(yS, yI, uFecha); float sS = smoothstep(-.0002, .0052, yS - vPr.y), sI = smoothstep(-.0002, .0024, vPr.y - yI);
        vec3 som = mix(vec3(.26, .17, .155), vec3(1.0), sS) * mix(vec3(.60, .43, .38), vec3(1.0), sI); gAO = sS * mix(.5, 1.0, sI); gMolha = smoothstep(.0012, .0005, vPr.y - yI);
        diffuseColor.rgb = mix(br, ir, gIris) * som;`)
        .replace("#include <normal_fragment_begin>", "vec3 nL = normalize(vOl); nL = normalize(nL + vec3(dI * .30 * smoothstep(1.15, .70, rr), 0.0)); vec3 normal = normalize(normalMatrix * nL); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;")
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 E = normalize(vViewPosition), R = reflect(-E, normal), Lk = normalize(mix(normalize((viewMatrix * vec4(uChave, 0.0)).xyz), E + vec3(0.0, .42, 0.0), .45)), la = normalize(cross(Lk, vec3(0.0, 1.0, 0.0))), ci = cross(la, Lk);
          vec2 q = vec2(dot(R, la), dot(R, ci)); float fr = step(0.0, dot(R, Lk)), jan = smoothstep(.17, .11, abs(q.x)) * smoothstep(.22, .16, abs(q.y)) * fr; vec2 q2 = q + vec2(dot(Lk, E) > 0.0 ? .62 : -.62, .70); float reb = smoothstep(.30, .05, length(q2)) * fr;
          float ac = mix(.35, 1.0, gAO); totalEmissiveRadiance += vec3(1.0, .95, .88) * (jan * .80 + reb * .10) * ac + vec3(1.0, .82, .74) * gMolha * .10; }`)
        .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectSpecular *= gAO * gAO; reflectedLight.directSpecular *= gAO;"); };
    m.customProgramCacheKey = () => "olho-vivo"; m.needsUpdate = true;
    const eS = espinha(pS, 26), eF = espinha(pF, 26), eI = espinha(pI, 26), A = [], B = [], ex = []; let sd = s === "D" ? 11 : 29; const al = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const em = (e, t) => { const k = Math.min(e.length - 2, Math.floor(t * (e.length - 1))); return e[k].clone().lerp(e[k + 1], t * (e.length - 1) - k); };
    const poe = (L, p, d0, d1, c) => { const a = p.clone(), b = p.clone().addScaledVector(d0, c * .5), q = b.clone().addScaledVector(d1, c * .5); L.push(a, b, q); };
    const nS = quantos[0], nI = quantos[1]; for (let i = 0; i < nS + nI; i++) { const cima = i < nS, t = Math.min(.985, Math.max(.015, ((cima ? i : i - nS) + al()) / (cima ? nS : nI))), fora = dentro > 0 ? 1 - t : t, u1 = (fora - .5) * -dentro * 2, c = (cima ? .0030 + .0022 * fora : .0014 + .0008 * fora) * (.7 + .5 * al()) * comprido, ab = u1 * .55 + (al() - .5) * .35;
      const p = em(cima ? eS : eI, t), f = cima ? em(eF, t) : p; p.z -= .0002;
      if (cima) { poe(A, p, V3(ab, .10, -1).normalize(), V3(ab * 1.2, .95, -.7).normalize(), c); poe(B, f, V3(ab, -.35, -1).normalize(), V3(ab * 1.2, -.15, -1).normalize(), c); } else { poe(A, p, V3(ab, -.30, -1).normalize(), V3(ab * 1.3, -1, -.5).normalize(), c); poe(B, p, V3(ab, -.30, -1).normalize(), V3(ab * 1.3, -1, -.5).normalize(), c); }
      ex.push(cima ? .00030 : .00020, al()); }
    const F = fitaSolta(nS + nI, ex, { env, cor: [.055, .030, .022] }); F.malha.name = "fios_cilio_" + s; const base = new THREE.Group(); base.position.copy(olho.position); base.quaternion.copy(q0); base.scale.copy(olho.scale); base.add(F.malha); olho.parent.add(base); let era = -9; const poeK = (k) => { if (Math.abs(k - era) < .004) return; era = k; const a = F.pontos.array; for (let i = 0; i < A.length; i++) { a[i * 3] = A[i].x + (B[i].x - A[i].x) * k; a[i * 3 + 1] = A[i].y + (B[i].y - A[i].y) * k; a[i * 3 + 2] = A[i].z + (B[i].z - A[i].z) * k; } F.pontos.needsUpdate = true; }; poeK(0);
    F.malha.onBeforeRender = () => poeK(sup.morphTargetInfluences[0]); cilios.push(F.malha);
    const mp = palp.material = palp.material.clone(), antes = mp.onBeforeCompile, uP = { uGiraP: { value: new THREE.Matrix3() }, uSup: { value: cS }, uBaixo: { value: cI }, uCantos: { value: V3(x0, x1, dentro) } }; palp.onBeforeRender = () => uP.uGiraP.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q0.clone().invert().multiply(palp.quaternion)));
    mp.onBeforeCompile = (sh, r) => { antes(sh, r); Object.assign(sh.uniforms, uP); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat3 uGiraP; varying vec3 vPp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPp = uGiraP * position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vPp; uniform vec3 uSup, uBaixo, uCantos;
        float hP(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 57.0); }
        float rP(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hP(i), hP(i + vec2(1, 0)), f.x), mix(hP(i + vec2(0, 1)), hP(i + vec2(1, 1)), f.x), f.y); }
        float dobra(vec2 p){ float d = uSup.x + uSup.y * p.x + uSup.z * p.x * p.x - p.y, w = rP(p * 420.0) * .0009; return rP(vec2(p.x * 210.0, (d + w) * 1500.0)) * .62 + rP(p * 1900.0) * .38; }`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float e = .00018, d0 = dobra(vPp.xy); normal = normalize(normal + vec3(d0 - dobra(vPp.xy + vec2(e, 0.0)), dobra(vPp.xy + vec2(0.0, e)) - d0, 0.0) * vec3(.32, -.46, 0.0)); }`)
        .replace("#include <roughnessmap_fragment>", `{ float yS = uSup.x + uSup.y * vPp.x + uSup.z * vPp.x * vPp.x, yI = uBaixo.x + uBaixo.y * vPp.x + uBaixo.z * vPp.x * vPp.x, u = abs((vPp.x - (uCantos.x + uCantos.y) * .5) / (uCantos.y - uCantos.x) * 2.0);
        float sS = smoothstep(-.0012, .0046, yS - vPp.y), sI = smoothstep(-.0004, .0030, vPp.y - yI), sC = smoothstep(1.05, .55, u); diffuseColor.rgb *= mix(vec3(.60, .43, .37), vec3(1.17, 1.07, 1.02), sS) * mix(vec3(.86, .66, .61), vec3(1.0), sI) * mix(vec3(.80, .66, .61), vec3(1.0), sC) * mix(.93, 1.05, dobra(vPp.xy)); }
        #include <roughnessmap_fragment>`); };
    mp.customProgramCacheKey = () => "palpebra-viva"; mp.needsUpdate = true; }
  return { perto(sim) { for (const c of cilios) c.visible = sim; } };
}
