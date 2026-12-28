import * as THREE from "three";
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), suave = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const de = (a, i, j) => j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i);   // serve também para atributo intercalado
const DIR = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [.6, -.6, .5], [-.6, -.6, .5], [.6, -.6, -.5], [-.6, -.6, -.5], [.6, .6, .5], [-.6, .6, .5], [.6, .6, -.5], [-.6, .6, -.5]];
export function preparaApoio(raiz) {
  raiz.updateMatrixWorld(true); const peles = []; raiz.traverse((o) => { if (o.isSkinnedMesh && o.geometry.attributes.skinIndex) peles.push(o); }); if (!peles.length) return null;
  const osso = (n) => { let r = null; for (const p of peles) r = r || p.skeleton.bones.find((b) => b.name === "mixamorig" + n); return r; }, lados = [];
  for (const S of ["Left", "Right"]) {
    const M = { arm: osso(S + "Arm"), fa: osso(S + "ForeArm"), mao: osso(S + "Hand"), pontos: [], guarda: null, leque: null }; if (!M.arm || !M.fa || !M.mao) continue;
    for (const pele of peles) { const g = pele.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, sk = pele.skeleton, daMao = sk.bones.map((b) => b.name.startsWith("mixamorig" + S + "Hand")), porOsso = new Map(), v = V(); if (!daMao.includes(true)) continue;
      for (let i = 0; i < P.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (de(W, i, j) > de(W, i, k)) k = j; const b = de(I, i, k); if (!daMao[b]) continue; if (!porOsso.has(b)) porOsso.set(b, []); porOsso.get(b).push(i); }
      for (const l of porOsso.values()) { const s = new Set(); for (const d of DIR) { let m = -1e9, q = -1; for (const i of l) { v.fromBufferAttribute(P, i); const x = v.x * d[0] + v.y * d[1] + v.z * d[2]; if (x > m) { m = x; q = i; } } s.add(q); }
        for (const i of s) { const o = []; for (let j = 0; j < 4; j++) { const w = de(W, i, j); if (w > .001) { const n = de(I, i, j); o.push([sk.bones[n], V().fromBufferAttribute(P, i).applyMatrix4(pele.bindMatrix).applyMatrix4(sk.boneInverses[n]), w]); } } M.pontos.push(o); } } }
    lados.push(M);
  }
  const lq = raiz.getObjectByName("LEQUE"); if (lq) { const q = []; const inv = lq.matrixWorld.clone().invert(); lq.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) q.push(V().set(x, y, b.min.z).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); });
    for (const M of lados) { let p = lq; while (p && p !== M.mao) p = p.parent; if (p) M.leque = { o: lq, q }; } }
  return { raiz, lados };
}
const _v = V();
export function mede(M, tampo) {
  let m = 1e9, mp = 1e9; M.agora = M.agora || M.pontos.map(V); M.baixo = null;
  M.pontos.forEach((o, i) => { const s = M.agora[i].set(0, 0, 0); for (const [b, p, w] of o) s.addScaledVector(_v.copy(p).applyMatrix4(b.matrixWorld), w); if (s.y < mp) { mp = s.y; M.baixo = s; } }); m = mp;
  M.quinas = null; if (M.leque && M.leque.o.visible) { M.quinas = M.leque.q.map((p) => p.clone().applyMatrix4(M.leque.o.matrixWorld)); for (const p of M.quinas) m = Math.min(m, p.y); }
  return m - tampo;
}
function plano(M, k, l, o, c) { const A = M[k] && M[k].length === l.length * 2 ? M[k] : (M[k] = new Float32Array(l.length * 2)); l.forEach((p, i) => { A[i * 2] = p.y - o.y; A[i * 2 + 1] = (p.x - o.x) * c.x + (p.z - o.z) * c.z; }); return A; }
function min(A, t) { const co = Math.cos(t), se = Math.sin(t); let m = 1e9; for (let i = 0; i < A.length; i += 2) m = Math.min(m, A[i] * co - A[i + 1] * se); return m; }
export function soltaApoio(A) { if (!A) return; for (const M of A.lados) if (M.guarda) { M.arm.quaternion.copy(M.guarda[0]); M.fa.quaternion.copy(M.guarda[1]); M.mao.quaternion.copy(M.guarda[2]); M.guarda = null; } }
export function assentaMaos(A, tampo, dt = 1 / 60, encosta = .001) {
  if (!A) return; A.tampo = tampo; A.raiz.updateMatrixWorld(true);
  for (const M of A.lados) {
    const f = mede(M, tampo) - encosta, perto = f <= 0 ? 1 : 1 - (M.leque ? suave(f, .045, .12) : suave(f, .016, .055)); let d = f, eixoT = null; M.folga = f;
    if (M.quinas && M.quinas.length) { const o = M.baixo, c = V(); for (const p of M.quinas) c.add(p); c.multiplyScalar(1 / M.quinas.length).sub(o).setY(0); let th = 0;
      if (c.length() > .015) { c.normalize(); eixoT = V().set(0, 1, 0).cross(c).normalize(); const pele = plano(M, "p", M.agora, o, c), cartas = plano(M, "c", M.quinas, o, c); let y0 = 1e9, y1 = -1e9; for (const p of M.quinas) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } const deitadas = 1 - suave(y1 - y0, .035, .075);   // cartas em pé na mão (escolhendo qual jogar): não inclina
        let a = 0, b = .26; if (min(cartas, 0) > min(pele, 0)) { for (let k = 0; k < 7; k++) { const t = (a + b) / 2; if (min(cartas, t) > min(pele, t)) a = t; else b = t; } th = b * perto * deitadas; }
        M.th = (M.th || 0) + (th - (M.th || 0)) * (1 - Math.exp(-dt * 14)); d = o.y + Math.min(min(cartas, M.th), min(pele, M.th)) - tampo - encosta; } }
    d *= perto; M.desceu = d; if (Math.abs(d) < 2e-4 && !(eixoT && M.th > .002)) continue; const qT = eixoT ? Q().setFromAxisAngle(eixoT, M.th) : Q();
    const a = M.arm.getWorldPosition(V()), e = M.fa.getWorldPosition(V()), h = M.mao.getWorldPosition(V()), alvo = h.clone(); if (eixoT) alvo.sub(M.baixo).applyQuaternion(qT).add(M.baixo); alvo.y -= d; const L1 = e.distanceTo(a), L2 = h.distanceTo(e), eixo = alvo.clone().sub(a); let D = eixo.length(); const mx = (L1 + L2) * .995; if (D > mx) { eixo.setLength(mx); alvo.copy(a).add(eixo); D = mx; } eixo.normalize();
    const c = Math.min(1, Math.max(-1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), polo = e.clone().sub(a); polo.addScaledVector(eixo, -polo.dot(eixo)).normalize(); const e2 = a.clone().addScaledVector(eixo, L1 * c).addScaledVector(polo, L1 * Math.sqrt(1 - c * c));
    M.guarda = [M.arm.quaternion.clone(), M.fa.quaternion.clone(), M.mao.quaternion.clone()]; const qm = qT.clone().multiply(M.mao.getWorldQuaternion(Q())), q1 = Q().setFromUnitVectors(e.clone().sub(a).normalize(), e2.clone().sub(a).normalize()), q2 = Q().setFromUnitVectors(h.clone().sub(e).normalize().applyQuaternion(q1), alvo.clone().sub(e2).normalize());
    const qa = q1.clone().multiply(M.arm.getWorldQuaternion(Q())), qf = q2.multiply(q1).multiply(M.fa.getWorldQuaternion(Q())), pai = M.arm.parent.getWorldQuaternion(Q()).invert();
    M.arm.quaternion.copy(pai.multiply(qa)); M.fa.quaternion.copy(qa.clone().invert().multiply(qf)); M.mao.quaternion.copy(qf.invert().multiply(qm)); M.arm.updateMatrixWorld(true);
  }
}
