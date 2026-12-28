import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
export const TOM = {
  1: { alto: 0xffffff, baixo: 0xe4d6ff, lado: 0x5a1fc8, veu: 0x7a3cf0, luz: 0xb894ff },
  2: { alto: 0xfffdf4, baixo: 0xffdf8a, lado: 0xe08600, veu: 0xf0a01e, luz: 0xffd277 },
  3: { alto: 0xfffaf2, baixo: 0xffc48f, lado: 0xdf4a12, veu: 0xf0642a, luz: 0xffa873 },
  4: { alto: 0xfff6f4, baixo: 0xffb3ae, lado: 0xc4142c, veu: 0xe02a3c, luz: 0xff8088 },
  run: { alto: 0xe6ecf3, baixo: 0x9fb0c4, lado: 0x3b4c62, veu: 0x5c7391, luz: 0xb4c4d8 },
};
export function montaGrito(C) {
  const { THREE, V, Q, clamp, D2R, MOV, scene, camera, LUZ, cv } = C, VEU = C.VEU, GEO = {}, palavras = [], cor = (h) => new THREE.Color(h);
  let F = null, tom = TOM[1], forca = 0, quer = 0; const pede = fetch("assets/grito.json").then((r) => r.json()).then((j) => { F = j; });
  const U0 = () => ({ uAlto: { value: cor(0xffffff) }, uBaixo: { value: cor(0xffffff) }, uLado: { value: cor(0x2352dd) }, uVarre: { value: -9 } });
  function material(U) {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, metalness: 0, clearcoat: 1, clearcoatRoughness: .16, envMap: C.ENVB, envMapIntensity: .55 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; varying vec3 vNo; varying float vX; uniform mat4 uLetra;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position; vNo = normal; vX = (uLetra * vec4(position, 1.0)).x;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; varying vec3 vNo; varying float vX; uniform vec3 uAlto, uBaixo, uLado; uniform float uVarre;")
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat fr = smoothstep(.45, .92, vNo.z); vec3 frente = mix(uBaixo, uAlto, smoothstep(.05, .8, vL.y)); vec3 lado = uLado * mix(.5, 1.12, smoothstep(-.2, .02, vL.z)); diffuseColor.rgb = mix(lado, frente, fr);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat br = exp(-pow((vX - uVarre + vL.y * .35) / .13, 2.0)); totalEmissiveRadiance += diffuseColor.rgb * mix(.6, .5, fr) + vec3(1.0) * br * mix(.35, .5, fr);");
    }; m.customProgramCacheKey = () => "grito"; return m;
  }
  function letra(c) {
    if (GEO[c]) return GEO[c]; const sp = new THREE.ShapePath(); for (const [o, a, b, d, e] of F[c].d) { if (o === "M") sp.moveTo(a, b); else if (o === "L") sp.lineTo(a, b); else if (o === "Q") sp.quadraticCurveTo(a, b, d, e); }
    const g = new THREE.ExtrudeGeometry(sp.toShapes(), { depth: .17, curveSegments: 7, bevelEnabled: true, bevelThickness: .032, bevelSize: .026, bevelOffset: -.012, bevelSegments: 4 }); g.translate(-F[c].a / 2, 0, -.202); return GEO[c] = toCreasedNormals(g, .62);
  }
  const naTela = (x, y, d, alvo = V()) => { const f = _f.set(0, 0, -1).applyQuaternion(camera.quaternion); alvo.set(x / cv.clientWidth * 2 - 1, 1 - y / cv.clientHeight * 2, .5).unproject(camera).sub(camera.position); return alvo.multiplyScalar(d / alvo.dot(f)).add(camera.position); }, _f = V(), _a = V(), _q = Q(), _e = new THREE.Euler();
  const mola = (t) => t <= 0 ? 0 : 1 - Math.exp(-9.5 * t) * Math.cos(15 * t);
  async function mostra(texto, qual, cabeca, caixa) {
    await pede; sai("voa"); tom = TOM[qual] || TOM[1]; quer = 1; const g = new THREE.Group(), U = U0(); U.uAlto.value.set(tom.alto); U.uBaixo.value.set(tom.baixo); U.uLado.value.set(tom.lado); let x = 0; const ls = [];
    for (const ch of texto) { const c = F[ch] ? ch : "!", a = F[c].a * 1.0; ls.push({ x: x + a / 2, c }); x += a + .012; }
    const pal = { g, U, t: palavras.length ? -.2 : 0, larg: x, caixa, cabeca, fim: 0, y: null, ls: ls.map((l, i) => { const m = new THREE.Mesh(letra(l.c), material(U)); m.frustumCulled = false; m.renderOrder = 2; const M = { value: new THREE.Matrix4() }, ob = m.material.onBeforeCompile; m.material.onBeforeCompile = (s) => { ob(s); s.uniforms.uLetra = M; }; g.add(m); return { m, M, x: l.x - x / 2, i, r1: Math.random() - .5, r2: Math.random() - .5, r3: Math.random() }; }) };
    scene.add(g); palavras.push(pal); poe(pal, 0); return pal;
  }
  function sai(como = "voa", alvo = null) { for (const p of palavras) if (!p.fim) { p.fim = p.t; p.como = como; p.alvo = alvo; } quer = 0; }
  function poe(p, dt) {
    const W = cv.clientWidth, H = cv.clientHeight, larg = Math.min(W - 40, p.caixa.larg), fs = Math.min(larg / p.larg / 1.02, p.caixa.alt), h = p.cabeca(), f = _f.set(0, 0, -1).applyQuaternion(camera.quaternion), d = Math.max(.35, _a.copy(h).sub(camera.position).dot(f)) + .2;
    const topoCab = (-(_a.copy(h).project(camera).y) * .5 + .5) * H, minimo = p.caixa.topo + fs, querY = clamp(topoCab + fs * .12, minimo, minimo + H * .2); p.y = p.y === null ? querY : p.y + (querY - p.y) * Math.min(1, dt * 5);
    const px = 2 * d / (camera.projectionMatrix.elements[5] * H), t = p.t; naTela(W * (.5 + (p.caixa.lado || -1) * .03), p.y, d, p.g.position); p.g.scale.setScalar(px * fs);
    const vento = MOV ? Math.sin(t * .8) * .035 : 0; p.g.quaternion.copy(camera.quaternion).multiply(_q.setFromEuler(_e.set(-.2, (p.caixa.lado || -1) * .2 + vento, .055, "YXZ"))); p.g.updateMatrixWorld(true);
    const alvo = p.fim && p.como === "voa" && p.alvo ? p.g.worldToLocal(naTela(p.alvo[0], p.alvo[1], d)) : null, tf = p.fim ? t - p.fim : 0;
    for (const l of p.ls) {
      const ti = t - l.i * .042, k = MOV ? mola(ti) : t > 0 ? 1 : 0, m = l.m, q = 1 - k, pouso = ti > .1 && ti < .5 ? Math.sin((ti - .1) / .4 * Math.PI) * .07 * Math.exp(-(ti - .1) * 4) : 0;
      m.position.set(l.x * (1 + q * .5), q * -.35, q * 3.4); m.rotation.set(q * -1.5, q * (l.r1 * 2.2), q * l.r2 * .9); let sx = 1 + pouso, sy = 1 - pouso * 1.5;
      if (MOV && ti > .5) { const v = Math.min(1, (ti - .5) * 2); m.position.y += Math.sin(t * 1.9 + l.i * .55) * .014 * v; m.rotation.y += Math.sin(t * 1.25 + l.i * .4) * .055 * v; }
      m.visible = ti > 0;
      if (p.fim) {
        if (p.como === "cai") { const u = Math.max(0, tf - l.r3 * .1); m.position.y -= u * u * 10; m.position.z += u * l.r1 * 2; m.rotation.x += u * (1.5 + l.r2 * 3); m.rotation.z += u * l.r1 * 5; }
        else { const u = clamp((tf - l.i * .018) / .24, 0, 1), e = u * u * (3 - 2 * u); if (alvo) m.position.lerp(alvo, e * e); else m.position.z -= e * 2; const s = 1 - e * .94; sx *= s; sy *= s; }
      }
      m.scale.set(sx, sy, Math.min(sx, 1)); m.updateMatrix(); l.M.value.copy(m.matrix);
    }
    p.U.uVarre.value = MOV ? -p.larg / 2 - .6 + ((t - .42) % 2.7) * (p.larg + 1.2) / .95 : -9;
  }
  const base = {}; let limpo = true;
  function passo(dt) {
    if (palavras.length) camera.updateMatrixWorld();
    for (let i = palavras.length - 1; i >= 0; i--) { const p = palavras[i]; p.t += dt; poe(p, dt); if (p.fim && p.t - p.fim > (p.como === "cai" ? .62 : .42)) { p.g.removeFromParent(); for (const l of p.ls) l.m.material.dispose(); palavras.splice(i, 1); } }
    forca += (quer - forca) * Math.min(1, dt * (quer ? 11 : 7)); if (forca < .004 && !quer) forca = 0; if (forca === 0 && limpo) return; limpo = forca === 0;
    VEU.k.value = forca; VEU.cor.value.lerp(_c.set(tom.veu), limpo ? 1 : Math.min(1, dt * 14)); const N = LUZ.nova; for (const n of ["sol", "ceu"]) { base[n] ||= [N[n].color.clone(), N[n].intensity]; N[n].color.copy(base[n][0]).lerp(_c.set(tom.luz), forca * .85); N[n].intensity = base[n][1] * (1 + forca * 1.5); }   // o recorte no cabelo e no ombro pega a cor da aposta
  }
  const _c = new THREE.Color();
  async function aquece() { await pede; for (const c of "TRUCOSEINVDZA!") letra(c); const p = await mostra("T", 1, () => camera.position.clone().add(V(0, 0, 1)), { larg: 1, alt: 1, topo: 0 }); quer = 0; forca = 0; setTimeout(() => { const i = palavras.indexOf(p); if (i >= 0) { p.g.removeFromParent(); palavras.splice(i, 1); } }, 400); }
  function limpa() { for (const p of palavras.splice(0)) p.g.removeFromParent(); quer = 0; }
  return { mostra, sai, passo, aquece, limpa, get ativa() { return palavras.some((p) => !p.fim); } };
}
