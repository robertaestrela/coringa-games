import * as THREE from "three";
function sombraDeDentro(o) {
  const m = o.material, P = o.geometry.attributes.position; if (m.userData.dentro) return; m.userData.dentro = true; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const antes = m.onBeforeCompile, chave = m.customProgramCacheKey.bind(m), n = (v) => v.toFixed(6), dente = m.name === "boca_dentes" ? 1 : 0;
  m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); if (!sh.fragmentShader.includes("#include <opaque_fragment>")) console.error("forro da boca: não achei a saída de luz em", m.name);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vDentro;").replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec2 cBoca = vec2(${n((x0 + x1) / 2)}, ${n(z0 + (z1 - z0) * .25)}), pB = position.xz - cBoca; vDentro = vec2((position.z - ${n(z0)}) / ${n(z1 - z0)}, dot(normalize(pB + 1e-6), normal.xz)); }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vDentro;").replace("#include <opaque_fragment>", `{ float claro = mix(${dente ? ".16" : ".30"}, 1.0, smoothstep(.22, .86, vDentro.x))${dente ? " * mix(.26, 1.0, smoothstep(.02, .60, vDentro.y))" : ""}; outgoingLight = min(outgoingLight, vec3(mix(.5, 8.0, claro * claro * claro))) * claro * mix(vec3(1.0, .66, .56), vec3(1.0), claro); }
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => chave() + "-dentro" + o.geometry.uuid; m.needsUpdate = true;
}
export default function forroBoca(raiz, { cor = 0x3a100c, folga = .022 } = {}) {
  raiz.updateMatrixWorld(true); let cab; const bocas = [], v = new THREE.Vector3(); raiz.traverse((o) => { if (!o.isSkinnedMesh) return; if (/cabeca_mat$/.test(o.material.name)) cab = o; else if (/^boca_/.test(o.material.name)) bocas.push(o); }); if (!cab || !bocas.length || !cab.geometry.index) return null;
  const onde = (o, i) => o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld), cx = new THREE.Box3(); for (const b of bocas) for (let i = 0; i < b.geometry.attributes.position.count; i += 3) cx.expandByPoint(onde(b, i)); cx.expandByScalar(folga);
  bocas.forEach(sombraDeDentro);
  const g0 = cab.geometry, n = g0.attributes.position.count, dentro = new Uint8Array(n); for (let i = 0; i < n; i++) dentro[i] = cx.containsPoint(onde(cab, i)) ? 1 : 0;
  const I = g0.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (dentro[I[i]] && dentro[I[i + 1]] && dentro[I[i + 2]]) J.push(I[i], I[i + 1], I[i + 2]);
  const g = new THREE.BufferGeometry(); for (const k of ["position", "normal", "skinIndex", "skinWeight"]) if (g0.attributes[k]) g.setAttribute(k, g0.attributes[k]); g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; g.setIndex(J);
  const m = new THREE.MeshBasicMaterial({ color: cor, side: THREE.BackSide }); m.name = "forro_boca"; const f = new THREE.SkinnedMesh(g, m); f.name = "forro_boca"; f.frustumCulled = false; f.castShadow = f.receiveShadow = false;
  f.position.copy(cab.position); f.quaternion.copy(cab.quaternion); f.scale.copy(cab.scale); f.bindMode = cab.bindMode; f.bind(cab.skeleton, cab.bindMatrix); f.morphTargetInfluences = cab.morphTargetInfluences; f.morphTargetDictionary = cab.morphTargetDictionary; cab.parent.add(f); return { faces: J.length / 3, malha: f };
}
