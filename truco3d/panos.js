import * as THREE from "three";
const G = {}, abre = (u, cor) => G[u] ||= new THREE.TextureLoader().loadAsync(u).then((t) => { t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; });
export async function preparaPanos(raiz, panos) {
  const R = {}; await Promise.all(Object.entries(panos).map(async ([k, p]) => { const [rel, cor] = await Promise.all([p.relevo ? abre(p.relevo) : null, p.cor ? abre(p.cor, true) : null]); R[k] = { metros: 1, forca: 1, fio: .8, trama: .5, ...p, rel, cor }; }));
  raiz.traverse((o) => { if (!o.isMesh) return; const p = R[o.material.name]; if (!p) return; const m = o.material;
    if (p.plano && !o.geometry.userData.plano) { const g = o.geometry = o.geometry.clone(), P = g.attributes.position, f = new Float32Array(P.count * 2), [x0, y0, l] = p.plano; for (let i = 0; i < P.count; i++) { f[i * 2] = (P.getX(i) - x0) / l; f[i * 2 + 1] = (y0 - P.getY(i)) / l; } g.setAttribute("uv", new THREE.BufferAttribute(f, 2)); g.userData = { ...g.userData, plano: 1 }; }
    p.fino = m.normalMap; if (p.rel) { m.normalMap = p.rel; m.normalScale.setScalar(p.forca); } if (p.cor) { m.map = p.cor; m.color.setRGB(1, 1, 1); } if (p.base) m.color.setRGB(...p.base); m.roughness = p.aspero || .9; m.needsUpdate = true; });
  return R;
}
export function vestePano(sh, p) {
  const rep = [].concat(p.metros, p.metros).slice(0, 2).map((x) => (x * 1000 / (p.fio * 8)).toFixed(2)); sh.uniforms.uFio = { value: p.fino };
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uFio; float gDobra = 1.0;")
    .replace("#include <normal_fragment_maps>", `vec3 rp = texture2D(normalMap, vNormalMapUv).rgb; gDobra = rp.b; vec3 mapN; mapN.xy = (rp.rg * 2.0 - 1.0) * normalScale; mapN.z = sqrt(max(.05, 1.0 - dot(mapN.xy, mapN.xy)));
      vec2 uf = vNormalMapUv * vec2(${rep.join(', ')}); float pf = max(length(dFdx(uf)), length(dFdy(uf))) * 8.0, vis = 1.0 - smoothstep(.16, .40, pf); if (vis > .01) { vec3 fi = texture2D(uFio, uf).xyz * 2.0 - 1.0; mapN.xy += fi.xy * ${p.trama.toFixed(2)} * vis; } normal = normalize(tbn * normalize(mapN));`)
    .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.45, 1.0, gDobra); reflectedLight.directDiffuse *= mix(.72, 1.0, gDobra); reflectedLight.indirectSpecular *= gDobra;");
}
