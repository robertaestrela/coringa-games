import * as THREE from "three";
import TABELA from "./encaixe-tabela.js"; import { mede } from "./apoio.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4(), UM = V(1, 1, 1);
export const suaveE = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const q4 = (l) => new THREE.Quaternion(l[0], l[1], l[2], l[3]).normalize(), v3 = (l) => V(l[0], l[1], l[2]);
export function preparaEncaixe(p, raiz, leque) {
  const t = TABELA[p]; if (!t || !leque || !leque.children[0]) return null; const osso = (n) => raiz.getObjectByName("mixamorig" + n), fr = leque.children[0], E = { esq: [], dir: [], abre: 0, fecha: 0, cot: 0, anel: 0, pol: 0, leva: 0, ergue: 0, vai: 0, y: 0, t: -1, r0: null, solta: null, pm: V(), qm: Q(), alvo: M4(), sobe: t.D.sobe, alto: 0, perto: 0, tirou: 0, leque: t.D.leque || null, fundo: t.D.fundo };
  fr.position.add(v3(t.E.leque.p).applyQuaternion(fr.quaternion)); fr.quaternion.multiply(q4(t.E.leque.q));
  for (const n in t.E.dedos) { const o = osso(n); if (o) E.esq.push({ o, q: q4(t.E.dedos[n]), a: n === "LeftHandThumb1" ? q4(t.E.aberto) : null }); }
  for (const n in t.D.dedos) { const o = osso(n); if (o) E.dir.push({ o, q: q4(t.D.dedos[n]), pol: /Thumb/.test(n), anel: /Ring|Pinky/.test(n), c: null }); }
  E.mao = M4().compose(v3(t.D.mao.p), q4(t.D.mao.q), UM); E.arm = osso("RightArm"); E.fa = osso("RightForeArm"); E.hd = osso("RightHand"); for (const d of E.esq) d.o.quaternion.copy(d.q); return E;
}
export function soltaEncaixe(E) { if (!E) return; for (const d of E.dir) if (d.c) { d.o.quaternion.copy(d.c); d.c = null; } }
export const PEGA_EM = .75, SOLTA_EM = 1.22; const CHEGA = .15, CHEGA0 = .1, SX = -Math.sin(Math.PI / 12), SY = Math.cos(Math.PI / 12), CX = .12, _i = Q(), _n = V();   // CX: chega um pouco por fora; pela direção de puxar, os nós dos dedos cortavam a beirada da carta
export function tempoEncaixe(E, B, dt) {
  if (!E) return; const a = B.agora, t = a && /joga_1/.test(a.getClip().name) ? a.time : -1, s = suaveE, cai = (v, k) => Math.max(0, v - dt * k); E.t = t;
  E.anel = t >= 0 ? Math.max((.45 * s(t, .02, .28) + .55 * s(t, .3, .46)) * (1 - s(t, 1.5, 1.85)), t < .46 ? cai(E.anel, 5) : 0) : cai(E.anel, 6);
  E.cot = t >= 0 && t < 1.5 ? Math.min(1, E.cot + dt * 3) : cai(E.cot, 3);   // a preferência do cotovelo entra e sai aos poucos
  if (t >= 0) { E.leva = Math.max(1 - s(t, 1.7, 1.95), 0); E.fecha = Math.max(s(t, .02, .34) * (1 - s(t, 1.5, 1.85)), t < .34 ? E.fecha : 0); E.pol = s(t, .28, .46) * (1 - s(t, 1.46, 1.7)); E.ergue = s(t, .02, .3) * (1 - s(t, 1.05, 1.3)); E.alto = Math.max(s(t, .04, .4) * (1 - s(t, 1.35, 1.8)), t < .4 ? E.alto : 0); }
  else { E.leva = cai(E.leva, 5); E.fecha = cai(E.fecha, 6); E.pol = cai(E.pol, 6); E.ergue = cai(E.ergue, 5); E.alto = cai(E.alto, 4); E.perto = cai(E.perto, .2); if (E.leva <= 0) E.r0 = null; }
  E.vai = E.jogo ? 0 : s(t, PEGA_EM, .95) * (1 - s(t, 1, 1.2)); if (!E.jogo && E.slot) { const c = E.slot.children[0]; E.y = E.ergue * E.sobe; if (c) { c.position.x = SX * E.vai * .06; c.position.y = E.y + SY * E.vai * .06; } }
  const ab = Math.max(E.abre, t > PEGA_EM - .06 && t < 1.05 ? .45 : 0); E.ab = (E.ab || 0) + (ab - (E.ab || 0)) * (1 - Math.exp(-dt * 26));
  for (const d of E.esq) { d.o.quaternion.copy(d.q); if (d.a && E.ab > .001) d.o.quaternion.slerp(d.a, E.ab); }
  if (E.fecha > .001) for (const d of E.dir) { d.c = d.o.quaternion.clone(); d.o.quaternion.slerp(d.q, d.pol ? E.fecha * (.55 + .45 * E.pol) : d.anel ? Math.min(E.fecha, E.anel) : E.fecha); }
}
function naCarta(E, x, y, z, pos, q) { const s_ = V(); E.alvo.makeTranslation(x, y, z).premultiply(E.slot.matrixWorld).multiply(E.mao).decompose(pos, q, s_); }
function fora(E, pm, k, alto, lado) { const l = V(0, 0, 0).applyMatrix4(E.slot.matrixWorld), d = E.r0.p.clone().sub(l).setY(0).normalize(); pm.addScaledVector(d, k * lado); pm.y += k * alto; }
function rumo(E, t, tampo) {
  const s = suaveE, pm = E.pm, qm = E.qm, y = (E.y || 0) + SY * E.vai * .06, x = SX * E.vai * .06, p = V(), q = _i;
  if (t < .65 || (!E.jogo && t > 1.2)) { // chegar (e, na vitrine, voltar pelo mesmo caminho)
    const k = t < .65 ? s(t, .47, .65) : 1 - s(t, 1.2, 1.42), v = t < .65 ? s(t, .08, .5) : 1 - s(t, 1.38, 1.8), ny = _n.set(CX, 1, 0).applyQuaternion(E.slot.getWorldQuaternion(q)).y; naCarta(E, x, y, 0, p, q);
    const f = (1 - k) * (ny < -.01 ? Math.min(CHEGA, Math.max(CHEGA0, (p.y + E.fundo - tampo - .004) / -ny)) : CHEGA); naCarta(E, x + CX * f, y + f, 0, p, q); pm.copy(E.r0.p).lerp(p, v); fora(E, pm, Math.sin(Math.PI * Math.pow(v, .6)), .06, .12 + (E.lado ? Math.max(0, Math.abs(E.lado) - .07) * 1.2 : 0)); qm.copy(E.r0.q).slerp(q, t < .65 ? s(t, .05, .36) : v); return; }
  if (!E.jogo || t < PEGA_EM || (!E.tirou && t <= SOLTA_EM)) { naCarta(E, x, y, 0, pm, qm); return; }   // só puxa quando a carta já está presa na pinça (E.tirou = a hora em que a partida a prendeu)
  naCarta(E, 0, y, 0, pm, qm); const n = V(SX, SY, 0).applyQuaternion(E.slot.getWorldQuaternion(Q())), carta = V(0, y, 0).applyMatrix4(E.slot.matrixWorld), t0 = Math.min(E.tirou || PEGA_EM, SOLTA_EM - .2), v = Math.min(1, Math.max(0, t - t0) / (SOLTA_EM - t0)), u = v * v * (2 - v), c1 = pm.clone().addScaledVector(n, .06), c2 = pm.clone().addScaledVector(n, .11), c3 = pm.clone().addScaledVector(n, .15); c3.y += .03;
  const fim = E.solta ? E.solta.clone() : carta.clone().addScaledVector(n, .2); fim.y = Math.max(fim.y, tampo + .018 - E.fundo + carta.y - pm.y); const w2 = pm.clone().add(fim).sub(carta);   // altura em que o dorso da mão ainda passa acima do tampo
  if (t <= SOLTA_EM) { const m = 1 - u, m2 = m * m, u2 = u * u; pm.multiplyScalar(m2 * m2).addScaledVector(c1, 4 * u * m2 * m).addScaledVector(c2, 6 * u2 * m2).addScaledVector(c3, 4 * u2 * u * m).addScaledVector(w2, u2 * u2); E.u = { p: pm.clone(), q: qm.clone() }; return; }
  const v2 = s(t, SOLTA_EM + .03, 1.78), d = E.u || { p: w2, q: qm.clone() }; pm.copy(d.p).lerp(E.r0.p, v2); fora(E, pm, Math.sin(Math.PI * Math.sqrt(v2)), .05, .03); qm.copy(d.q).slerp(E.r0.q, v2);
}
function leva(M, alvo, qm, firme, lado) { // firme: se o braço não alcança, encurta para o lado e mantém a altura
  const a = M.arm.getWorldPosition(V()), e = M.fa.getWorldPosition(V()), h = M.mao.getWorldPosition(V()), L1 = e.distanceTo(a), L2 = h.distanceTo(e), eixo = alvo.clone().sub(a); let D = eixo.length(); const mx = (L1 + L2) * .995, falta = Math.max(0, D - mx); if (D > mx) { if (firme && Math.abs(eixo.y) < mx) { const h = Math.sqrt((mx * mx - eixo.y * eixo.y) / (eixo.x * eixo.x + eixo.z * eixo.z)); eixo.x *= h; eixo.z *= h; } else eixo.setLength(mx); alvo = a.clone().add(eixo); D = mx; } eixo.normalize();
  const c = Math.min(1, Math.max(-1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), polo = e.clone().sub(a); if (lado) polo.add(lado); polo.addScaledVector(eixo, -polo.dot(eixo)).normalize(); const e2 = a.clone().addScaledVector(eixo, L1 * c).addScaledVector(polo, L1 * Math.sqrt(1 - c * c));
  if (!M.guarda) M.guarda = [M.arm.quaternion.clone(), M.fa.quaternion.clone(), M.mao.quaternion.clone()];
  const q1 = Q().setFromUnitVectors(e.clone().sub(a).normalize(), e2.clone().sub(a).normalize()), q2 = Q().setFromUnitVectors(h.clone().sub(e).normalize().applyQuaternion(q1), alvo.clone().sub(e2).normalize());
  const qa = q1.clone().multiply(M.arm.getWorldQuaternion(Q())), qf = q2.multiply(q1).multiply(M.fa.getWorldQuaternion(Q())); M.arm.quaternion.copy(M.arm.parent.getWorldQuaternion(Q()).invert().multiply(qa)); M.fa.quaternion.copy(qa.clone().invert().multiply(qf)); M.mao.quaternion.copy(qf.invert().multiply(qm)); M.arm.updateMatrixWorld(true); return falta;
}
export function levaDireita(E, A) {
  if (!E || !A || !E.slot) return; const D = A.lados.find((m) => !m.leque), C = A.lados.find((m) => m.leque); if (!D || !C || (E.leva < .001 && E.alto < .001)) return; const tampo = A.tampo || 0; D.arm.updateWorldMatrix(true, true); C.arm.updateWorldMatrix(true, true);
  if (E.alto > .001 && E.leque) { const o = D.arm.getWorldPosition(V()), l = C.arm.getWorldPosition(V()).sub(o).setY(0).normalize(), f = V(0, 1, 0).cross(l), k = E.alto, vem = E.perto > 0 ? o.sub(E.pm).normalize().multiplyScalar(E.perto * k) : V(); leva(C, C.mao.getWorldPosition(V()).addScaledVector(l, E.leque[0] * k).addScaledVector(f, E.leque[2] * k).add(V(0, E.leque[1] * k, 0)).add(vem), C.mao.getWorldQuaternion(Q())); }
  E.slot.updateWorldMatrix(true, false); if (E.leva < .001) return;
  if (E.t >= 0) { if (!E.r0) { E.r0 = { p: E.hd.getWorldPosition(V()), q: E.hd.getWorldQuaternion(Q()) }; E.u = null; E.tirou = 0; } rumo(E, E.t, tampo); } else if (!E.r0) return;
  const w = E.leva, cot = C.arm.getWorldPosition(V()).sub(D.arm.getWorldPosition(V())).setY(0).normalize().multiplyScalar(-1).setY(-.25).multiplyScalar(.4 * w * suaveE(E.cot, 0, 1)), alvo = E.hd.getWorldPosition(V()).lerp(E.pm, w), qm = E.hd.getWorldQuaternion(Q()).slerp(E.qm, w); E.falta = leva(D, alvo, qm, false, cot); if (E.t > .4 && E.t < PEGA_EM) E.perto = Math.min(.05, E.perto + E.falta * .6);   // braço curto: o leque é que chega mais perto
  if (tampo && !(E.t > .6 && E.t < .8)) { mede(D, tampo); let b = 1e9; for (const p of D.agora) if (Math.abs(p.x) < .46 && Math.abs(p.z) < .46) b = Math.min(b, p.y); if (b < tampo + .002) { alvo.y = E.hd.getWorldPosition(V()).y + tampo + .002 - b; leva(D, alvo, qm, true, cot); } }
}
