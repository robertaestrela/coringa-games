import * as THREE from "three";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PERTO = .05, OITAVAS = 12;                        // distância guardada em escala log2, de 5 cm a 200 m, em 16 bits (dois canais de 8)
const GUARDA = `vec2 guarda(float r){ float v = clamp(log2(r / ${PERTO}) / ${OITAVAS}.0, 0.0, .9999) * 255.0; return vec2(floor(v) / 255.0, fract(v)); } `;
const PROJ = `uniform vec3 uOlho; uniform sampler2D fFr, fBx, fEs, fDi; uniform samplerCube uProf;
float dist(vec3 d){ vec2 q = textureCube(uProf, d).rg; float v = (floor(q.x * 255.0 + .5) + q.y) / 255.0; return v > .998 ? 1e4 : ${PERTO} * exp2(v * ${OITAVAS}.0); }
vec4 face(vec3 d){ vec3 a = abs(d), c; vec2 g;
  if (d.y < 0.0 && a.y >= max(a.x, a.z)) { g = vec2(-d.x, d.z) / a.y; c = texture2D(fBx, g * .5 + .5).rgb; }
  else if (a.z >= a.x && d.z > 0.0) { g = vec2(-d.x, d.y) / a.z; c = texture2D(fFr, g * .5 + .5).rgb; }
  else if (d.x < 0.0) { g = vec2(-d.z, d.y) / a.x; c = texture2D(fEs, g * .5 + .5).rgb; }
  else { g = vec2(d.z, d.y) / a.x; c = texture2D(fDi, g * .5 + .5).rgb; }
  return vec4(c, step(max(abs(g.x), abs(g.y)), 1.0)); }
uniform vec4 uGen[4]; uniform vec4 uGf, uGd; uniform float uGp;
vec2 noFace(vec3 d, out float k){ vec3 a = abs(d); vec2 g; if (d.y < 0.0 && a.y >= max(a.x, a.z)) { k = 0.0; return vec2(0.0); } if (a.z >= a.x && d.z > 0.0) { g = vec2(-d.x, d.y) / a.z; k = 1.0; } else if (d.x < 0.0) { g = vec2(-d.z, d.y) / a.x; k = 2.0; } else { g = vec2(d.z, d.y) / a.x; k = 3.0; } return g * .5 + .5; }
float cabe(vec2 g, vec4 r){ vec2 a = smoothstep(vec2(0.0), vec2(.012), g - r.xy) * smoothstep(vec2(0.0), vec2(.012), r.zw - g); return a.x * a.y; }
vec4 gente(vec3 p){ vec3 d0 = p - uOlho; if (length(d0) < uGp) return vec4(d0, 0.0); vec3 o = cameraPosition - uOlho, v = normalize(p - cameraPosition), q = normalize(d0), m = q; float b = dot(o, v), c = dot(o, o), k, w = 0.0;
  for (int i = 0; i < 4; i++) { float D = i == 0 ? uGd.x : i == 1 ? uGd.y : i == 2 ? uGd.z : uGd.w, f = i == 0 ? uGf.x : i == 1 ? uGf.y : i == 2 ? uGf.z : uGf.w; if (f < .5) continue; vec3 e = normalize(o + v * (-b + sqrt(max(b * b - c + D * D, 0.0)))); vec2 g = noFace(e, k); float x = k == f ? cabe(g, uGen[i]) : 0.0; if (x > w) { w = x; m = e; } }
  if (w <= 0.0) return vec4(d0, 0.0); m = mix(q, m, w); return dist(m) < uGp ? vec4(d0, 0.0) : vec4(m, 1.0); }
float alcanca(vec3 p){ vec3 d = p - uOlho; float r = length(d); vec3 n = normalize(cross(dFdx(p), dFdy(p))); float ct = max(abs(dot(n, d / r)), .08);
  float tol = r * (.005 + .006 * sqrt(1.0 - ct * ct) / ct); return 1.0 - smoothstep(tol, tol * 2.0, r - dist(d)); } `;
const VS = "varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(position, 1.0); vP = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }";
const VS_LONGE = "uniform vec3 uOlho; varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 m = modelMatrix * vec4(position, 1.0); vP = m.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(m.xyz - uOlho + cameraPosition, 1.0); }";
const LIN_FIM = "if (uLin > .5) c = pow(c, vec3(2.2)); gl_FragColor = vec4(c, 1.0); }";

const imagem = (url) => new Promise((ok, falha) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; ok(t); }, undefined, falha));
export const NOMES = ["frente", "baixo", "esquerda", "direita"];
export function carregaImagens(pasta) {
  return Promise.all([...NOMES.map((k) => imagem(`${pasta}olho-${k}.jpg`)), ...["frente", "esquerda", "direita"].map((k) => imagem(`${pasta}longe-${k}.jpg`))])
    .then((l) => ({ olho: NOMES.map((k, i) => ({ k, t: l[i] })), longe: ["frente", "esquerda", "direita"].map((k, i) => ({ k, t: l[4 + i] })) }));
}
export const carregaAtras = (url) => imagem(url);
const ATRAS = `uniform sampler2D fAt; vec3 atras(vec3 d){ vec3 a = abs(d); vec2 g, c;
  if (d.y < 0.0 && a.y >= max(a.x, a.z)) { g = vec2(-d.x, d.z) / a.y; c = vec2(.5, .5); } else if (a.z >= a.x && d.z > 0.0) { g = vec2(-d.x, d.y) / a.z; c = vec2(0.0, .5); }
  else if (d.x < 0.0) { g = vec2(-d.z, d.y) / a.x; c = vec2(0.0); } else { g = vec2(d.z, d.y) / a.x; c = vec2(.5, 0.0); }
  return texture2D(fAt, c + clamp(g * .5 + .5, .002, .998) * .5).rgb; } `;
const SOLTAS = new Set(["tampo", "mesa", "cadeiras"]);

export function montaCenario({ renderer, raiz, imagens, F, LIN, materialSolto, comSoltas = false }) {
  const cena = new THREE.Scene(), perto = new THREE.Group(), u = { uOlho: { value: V(...F.cam) }, uProf: { value: null }, uGen: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(2, 2, 2, 2)) }, uGf: { value: new THREE.Vector4() }, uGd: { value: new THREE.Vector4(6, 6, 6, 6) }, uGp: { value: (F.gente && F.gente.perto) || 4.5 } }, malhas = [];
  if (F.gente) F.gente.recortes.slice(0, 4).forEach((r, i) => { const L = F.gente.lado; u.uGen.value[i].set(r.x / L, 1 - (r.y + r.h) / L, (r.x + r.w) / L, 1 - r.y / L); u.uGd.value.setComponent(i, r.d || 6); u.uGf.value.setComponent(i, { frente: 1, esquerda: 2, direita: 3 }[r.face]); });
  for (const [n, k] of [["fFr", "frente"], ["fBx", "baixo"], ["fEs", "esquerda"], ["fDi", "direita"]]) u[n] = { value: imagens.olho.find((x) => x.k === k).t };
  raiz.updateMatrixWorld(true); raiz.traverse((o) => { if (o.isMesh) malhas.push(o); });
  for (const o of malhas) {
    const nm = o.material.name, t = o.material.map;
    if (!t) {   // só a forma: a cor vem dos dois renders
      o.name = nm; o.material = new THREE.ShaderMaterial({ name: nm, uniforms: { uLin: LIN, fAt: { value: imagens.atras }, ...u }, side: THREE.DoubleSide, toneMapped: false, vertexShader: VS,
        fragmentShader: PROJ + ATRAS + "uniform float uLin; varying vec2 vUv; varying vec3 vP; void main(){ vec3 c = atras(vP - uOlho); float al = alcanca(vP); vec4 q = gente(vP), f = face(q.xyz); c = mix(c, f.rgb, f.a * max(q.w, al)); " + LIN_FIM }); continue; }
    t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; o.name = nm;
    if (SOLTAS.has(nm) && !comSoltas) { o.material = materialSolto(nm, t); if (nm !== "cadeiras") { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); perto.add(o); } continue; }
    o.material = new THREE.ShaderMaterial({ name: nm, uniforms: { map: { value: t }, uLin: LIN, ...u }, side: THREE.DoubleSide, toneMapped: false, vertexShader: VS,
      fragmentShader: PROJ + "uniform sampler2D map; uniform float uLin; varying vec2 vUv; varying vec3 vP; void main(){ vec3 c = texture2D(map, vUv).rgb; float al = alcanca(vP); vec4 q = gente(vP), f = face(q.xyz); c = mix(c, f.rgb, f.a * max(q.w, al)); " + LIN_FIM });
  }
  cena.add(raiz);
  for (const { k, t } of imagens.longe) {
    const f = F.faces[k], fw = V(...f.frente), up = V(...f.cima), dir = fw.clone().cross(up).normalize();
    const m = new THREE.ShaderMaterial({ uniforms: { map: { value: t }, uLin: LIN, ...u }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS_LONGE,
      fragmentShader: PROJ + "uniform sampler2D map; uniform float uLin; varying vec2 vUv; varying vec3 vP; void main(){ vec4 q = gente(cameraPosition + normalize(vP - uOlho) * 60.0); vec3 d = q.xyz; vec3 c = q.w > .5 || dist(d) > 1e3 ? face(d).rgb : texture2D(map, vUv).rgb; " + LIN_FIM });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; q.renderOrder = -10; q.matrixAutoUpdate = false;
    q.matrix.makeBasis(dir, up, fw.clone().negate()).setPosition(V(...F.cam).add(fw)); q.matrixWorldNeedsUpdate = true; cena.add(q);
  }
  {
    const novo = () => new THREE.WebGLCubeRenderTarget(1024, { format: THREE.RGFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    const crua = novo(), rt = novo(), c = new THREE.Scene(), some = [], tom = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    const foto = (alvo) => { const cc = new THREE.CubeCamera(PERTO, 200, alvo); cc.position.set(...F.cam); c.add(cc); cc.update(renderer, c); c.remove(cc); };
    c.background = new THREE.Color(1, 1, 1);
    c.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { uOlho: u.uOlho }, vertexShader: "varying vec3 w; void main(){ vec4 m = modelMatrix * vec4(position, 1.0); w = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }",
      fragmentShader: GUARDA + "uniform vec3 uOlho; varying vec3 w; void main(){ gl_FragColor = vec4(guarda(length(w - uOlho)), 0.0, 1.0); }" });
    raiz.traverse((o) => { if (o.isMesh && SOLTAS.has(o.name) && o.visible && !comSoltas) { o.visible = false; some.push(o); } });
    c.add(raiz); foto(crua); cena.add(raiz); for (const o of some) o.visible = true; c.overrideMaterial.dispose(); c.overrideMaterial = null; c.background = null;
    const cx = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, toneMapped: false, uniforms: { uProf: { value: crua.texture } }, vertexShader: "varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform samplerCube uProf; varying vec3 w; void main(){ vec3 d = normalize(w), x = normalize(cross(d, abs(d.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), y = cross(d, x); vec2 m = textureCube(uProf, d).rg; for (int i = 0; i < 12; i++) { float a = float(i) * 1.0472, r = i < 6 ? .0015 : .0031; vec2 q = textureCube(uProf, d + (x * cos(a) + y * sin(a)) * r).rg; if (floor(q.x * 255.0 + .5) + q.y < floor(m.x * 255.0 + .5) + m.y) m = q; } gl_FragColor = vec4(m, 0.0, 1.0); }" }));
    cx.position.set(...F.cam); cx.frustumCulled = false; c.add(cx); foto(rt); cx.geometry.dispose(); cx.material.dispose(); crua.dispose(); renderer.toneMapping = tom; u.uProf.value = rt.texture;
  }
  return { cena, perto, raiz, u, imagens, malhas };
}

export function montaGente({ renderer, cen, url, G }) {
  const v = document.createElement("video"); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", src: url }); v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
  const nomeU = { frente: "fFr", esquerda: "fEs", direita: "fDi" }, faces = [], cam = new THREE.Camera(); let tv = null, ult = -1, vivo = true;
  const monta = () => {
    v.width = v.videoWidth; v.height = v.videoHeight;   // sem isto a textura nasce 0 × 0 e o recorte fica preto
    tv = new THREE.Texture(v); tv.colorSpace = THREE.NoColorSpace; tv.generateMipmaps = false; tv.minFilter = tv.magFilter = THREE.LinearFilter;
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tv } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: "attribute vec2 borda; varying vec2 vUv, vB; void main(){ vUv = uv; vB = borda; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D map; varying vec2 vUv, vB; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }" });
    for (const k of Object.keys(nomeU)) {
      const rs = G.recortes.filter((r) => r.face === k); if (!rs.length) continue; const P = [], U = [], B = [], I = [], L = G.lado;
      rs.forEach((r, i) => { const x0 = r.x / L * 2 - 1, x1 = (r.x + r.w) / L * 2 - 1, y1 = 1 - r.y / L * 2, y0 = 1 - (r.y + r.h) / L * 2, a = r.ax / G.w, b = (r.ax + r.w) / G.w, d = 1 - r.ay / G.h, c = 1 - (r.ay + r.h) / G.h;
        P.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); U.push(a, c, b, c, b, d, a, d); B.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(...[0, 1, 2, 0, 2, 3].map((n) => n + i * 4)); });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("borda", new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const c = new THREE.Scene(); c.add(m);
      const u = cen.u[nomeU[k]], t0 = u.value, rt = new THREE.WebGLRenderTarget(t0.image.width, t0.image.height, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
      const cp = new THREE.Scene(), mc = new THREE.ShaderMaterial({ uniforms: { map: { value: t0 } }, depthTest: false, toneMapped: false, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }" });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mc); q.frustumCulled = false; cp.add(q); const al = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(cp, cam); renderer.setRenderTarget(al);
      mc.dispose(); q.geometry.dispose(); u.value = rt.texture; t0.dispose(); faces.push({ rt, c });
    }
  };
  v.play().catch(() => {});
  return { video: v, passo(ativo) {
    if (!vivo || !ativo) { if (!v.paused) v.pause(); return; } if (v.paused) { v.play().catch(() => {}); return; }
    if (v.readyState < 2 || v.currentTime === ult) return; if (!tv) monta(); ult = v.currentTime; tv.needsUpdate = true;
    const auto = renderer.autoClear, al = renderer.getRenderTarget(); renderer.autoClear = false; for (const f of faces) { renderer.setRenderTarget(f.rt); renderer.render(f.c, cam); } renderer.setRenderTarget(al); renderer.autoClear = auto;
  }, para() { vivo = false; v.pause(); } };
}
