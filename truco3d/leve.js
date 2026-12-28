import * as THREE from "three";
export const LEVE = { liga: true, jogo: false, zoom: false };
const SIMPLES = new WeakMap();   // malha -> onde começa cada versão. Fora do userData: malha clonada divide o mesmo userData
const a = new THREE.Vector3(), b = new THREE.Vector3(), PERNA = /UpLeg|Leg$|Foot|Toe/, DENTRO = /^boca_|^olho_mat|lingua|dente|gengiva|forro_boca/, BAIXO = /calca|pernas|tenis|sapato|bota_/, CABECA = /Head|Neck/;
function escala(o) {
  const P = o.geometry.attributes.position, n = P.count; let j = 0, m = 0; a.fromBufferAttribute(P, 0); for (let i = 1; i < n; i += Math.max(1, n >> 6)) { const d = b.fromBufferAttribute(P, i).distanceToSquared(a); if (d > m) { m = d; j = i; } }
  if (!m) return 1; o.getVertexPosition(0, a).applyMatrix4(o.matrixWorld); o.getVertexPosition(j, b).applyMatrix4(o.matrixWorld); return a.distanceTo(b) / Math.sqrt(m);
}
function junta(g, lado) {
  const P = g.attributes.position, I = g.index.array, N = I.length, n = P.count, tam = 1 << (32 - Math.clz32(n * 2)), dono = new Int32Array(tam).fill(-1), X = new Int32Array(n * 3), rep = new Uint32Array(n);
  const A = P.isInterleavedBufferAttribute || P.normalized ? null : P.array;
  for (let i = 0; i < n; i++) { const x = X[i * 3] = Math.floor((A ? A[i * 3] : P.getX(i)) / lado), y = X[i * 3 + 1] = Math.floor((A ? A[i * 3 + 1] : P.getY(i)) / lado), z = X[i * 3 + 2] = Math.floor((A ? A[i * 3 + 2] : P.getZ(i)) / lado); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (tam - 1), j;
    while ((j = dono[h]) >= 0 && (X[j * 3] !== x || X[j * 3 + 1] !== y || X[j * 3 + 2] !== z)) h = (h + 1) & (tam - 1); if (j < 0) dono[h] = j = i; rep[i] = j; }
  const S = new I.constructor(N); let k = 0; for (let i = 0; i < N; i += 3) { const p = rep[I[i]], q = rep[I[i + 1]], r = rep[I[i + 2]]; if (p !== q && q !== r && p !== r) { S[k++] = p; S[k++] = q; S[k++] = r; } } return S.subarray(0, k);
}
function prepara(g, m) {   // a versão simples mora no fim da mesma lista de triângulos: nenhum ponto a mais na memória
  if (SIMPLES.has(g) || !g.index || g.index.count < 900 || g.groups.length > 1) return; const I = g.index.array, N = I.length, L = junta(g, .008 / m), P = junta(g, .0025 / m), cheia = [0, N], longe = L.length < N * .8 ? L : null, perto = P.length < N * .8 ? P : null;
  if (!longe) return; const T = new I.constructor(N + longe.length + (perto ? perto.length : 0)); T.set(I); T.set(longe, N); if (perto) T.set(perto, N + longe.length); g.setIndex(new THREE.BufferAttribute(T, 1)); g.setDrawRange(0, N);
  SIMPLES.set(g, { cheia, longe: [N, longe.length], perto: perto ? [N + longe.length, perto.length] : cheia });
}
function parte(o) {   // de que parte do corpo é a peça: pelo osso que mais puxa cada ponto
  if (!o.isSkinnedMesh) { for (let p = o.parent; p; p = p.parent) if (p.isBone) { if (/Head$|Neck$/.test(p.name)) return "cabeca"; if (PERNA.test(p.name)) return "perna"; if (/Spine|Hips|Arm|Hand/.test(p.name)) return ""; } return ""; }
  const J = o.geometry.attributes.skinIndex, W = o.geometry.attributes.skinWeight; if (!J || !W) return ""; const B = o.skeleton.bones, tipo = B.map((q) => { for (; q && q.isBone; q = q.parent) { if (CABECA.test(q.name)) return 1; if (PERNA.test(q.name)) return 2; if (/Spine|Hips|Arm|Hand|Shoulder/.test(q.name)) return 0; } return 0; }), c = [0, 0, 0], n = J.count, p = Math.max(1, n >> 11); let t = 0;
  for (let i = 0; i < n; i += p) { let m = -1, q = 0; for (const k of ["getX", "getY", "getZ", "getW"]) { const w = W[k](i); if (w > m) { m = w; q = J[k](i); } } c[tipo[q]]++; t++; } return c[1] > t * .97 ? "cabeca" : c[2] > t * .9 ? "perna" : "";
}
export function alivia(raiz, X = null) {
  raiz.updateMatrixWorld(true); const cab = [], voltas = X && X.malha ? [false, true] : [true], vistos = new Map();
  for (const v of voltas) { if (X && X.malha) X.malha.perto(v); raiz.traverse((o) => { if (!o.isMesh) return; if (!vistos.has(o)) vistos.set(o, BAIXO.test(o.material.name) ? "perna" : parte(o)); if (o.castShadow && o.geometry.attributes.position && (!o.isSkinnedMesh || o.geometry.attributes.skinIndex) && !o.geometry.isInstancedBufferGeometry && !SIMPLES.has(o.geometry)) prepara(o.geometry, escala(o)); }); }
  for (const [o, p] of vistos) { if (p === "cabeca") cab.push(o); if (!o.castShadow) continue;
    if (p === "cabeca") { const a0 = o.onBeforeRender, d0 = o.onAfterRender; o.onBeforeRender = function (r, c, k, g, m, q) { if (X.leve.fora) g.setDrawRange(0, 0); else a0.call(this, r, c, k, g, m, q); }; o.onAfterRender = function (r, c, k, g, m, q) { if (X.leve.fora) { const L = SIMPLES.get(g); g.setDrawRange(0, L ? L.cheia[1] : Infinity); } else d0.call(this, r, c, k, g, m, q); }; }
    o.onBeforeShadow = (r, ob, c, s, g) => { if (!LEVE.liga) return; const L = SIMPLES.get(g); if (p === "perna" && LEVE.jogo || DENTRO.test(ob.material.name)) g.setDrawRange(0, 0); else if (L) g.setDrawRange(...(LEVE.zoom && p === "cabeca" && !X.leve.fora ? L.perto : L.longe)); };
    o.onAfterShadow = (r, ob, c, s, g) => { const L = SIMPLES.get(g); g.setDrawRange(0, L ? L.cheia[1] : Infinity); }; }
  if (X) { let r = .1, alto = .2, baixo = .1; const c = X.cabB.getWorldPosition(new THREE.Vector3()); for (const o of cab) { const P = o.geometry.attributes.position; if (o.geometry.isInstancedBufferGeometry || !o.isSkinnedMesh || !o.geometry.attributes.skinIndex) continue; for (let i = 0; i < P.count; i += 7) { o.getVertexPosition(i, a).applyMatrix4(o.matrixWorld).sub(c); r = Math.max(r, Math.hypot(a.x, a.z)); alto = Math.max(alto, a.y); baixo = Math.max(baixo, -a.y); } } X.leve = { cab, raio: r + .03, alto: alto + .04, baixo: baixo + .04, fora: false, quente: 2 }; }
}
const F = new THREE.Frustum(), M = new THREE.Matrix4();
export function olhaTela(X, camera) {
  const L = X.leve; if (!L) return; let fora = false; if (LEVE.liga && !L.quente && X.cabB) { F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); X.cabB.getWorldPosition(a); fora = F.planes.some((p) => { const n = p.normal; return n.dot(a) + p.constant + L.raio * Math.hypot(n.x, n.z) + (n.y > 0 ? L.alto : L.baixo) * Math.abs(n.y) < 0; }); }   // cilindro em pé em volta da cabeça
  if (fora !== L.fora) { L.fora = fora; for (const o of L.cab) if (!o.castShadow) o.layers.mask = fora ? 0 : 1; }
}
