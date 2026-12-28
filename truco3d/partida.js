import { montaGrito } from "./grito.js";
export function montaPartida(C) {
  const { THREE, V, Q, rnd, clamp, suave, D2R, MOV, som, audio, LADOS, AUTO, OLHAR, ARR, MAO, LQ, cv, scene, camera, PESSOAS, CW, CH, PE } = C;
  const $ = (i) => document.getElementById(i), Y = V(0, 1, 0), Z = V(0, 0, 1), QS = new URLSearchParams(location.search);
  let EU = "taina"; const naipe = { P: "♣", C: "♥", E: "♠", O: "♦" }, rosto = (p) => `assets/ui/perfil/${p}.webp`, nome = (p) => (p === 0 ? "Você" : PESSOAS[P[p].quem].nome);
  const CFG = { modo: QS.get("modo") === "1x1" ? "1x1" : "2x2", dupla: "coringa", dir: "jeff", esq: "lucia", adv: "jeff", mudo: false, giro: false, espelho: false, auto: false, avs: true, trato: { zap: "4P", copas: "7C", espadilha: "AE", picafumo: "7O" }, truco: "mineiro" };
  try { Object.assign(CFG, JSON.parse(sessionStorage.getItem("coringa.truco3d") || "{}"), { giro: false, espelho: false }); } catch (e) {}
  for (const k of ["eu", "dupla", "dir", "esq", "adv"]) { const q = QS.get(k); if (q && PESSOAS[q]) CFG[k] = q; if (!PESSOAS[CFG[k]]) CFG[k] = { eu: "taina", dupla: "coringa", dir: "jeff", esq: "lucia", adv: "jeff" }[k]; }
  if (QS.get("truco")) CFG.truco = QS.get("truco"); if (CFG.truco !== "paulista") CFG.truco = "mineiro";
  if (!C.QUEM_POSSO_SER.includes(CFG.eu)) CFG.eu = "taina"; CFG.cena = C.CENA; CFG.baralho = C.BARALHO; EU = CFG.eu; C.vesteEu(EU);
  const guarda = () => { try { sessionStorage.setItem("coringa.truco3d", JSON.stringify(CFG)); } catch (e) {} };
  const APP = parent !== window ? (type, d) => parent.postMessage({ source: "truco3d", type, placar: G ? [...G.pts] : [0, 0], rodada: G ? G.rod : 0, ...d }, location.origin) : null, PREMIO = QS.has("treino") ? "" : /^[\d.,]{1,12}$/.test(QS.get("premio") || "") ? QS.get("premio") : "1,80";
  if (APP) addEventListener("message", (e) => { if (e.source !== parent || e.origin !== location.origin || !e.data) return; if (e.data.type === "fala" && ligado) aviso(`${e.data.quem}: ${String(e.data.texto).slice(0, 80)}`, "", 3000); if (e.data.type === "voz") poeVoz(!!e.data.on); });
  const poeVoz = (on) => { CFG.voz = on; $("nVoz").querySelector("img").src = `assets/ui/hud/microphone${on ? "" : "-off"}.webp`; $("nVoz").lastElementChild.textContent = on ? "Voz ligada" : "Voz"; };
  let NJ = 4, GIRO = [0, 0, 0, 0], P = [], G = null, rel = 0, ligado = false, S0 = null;
  const time = (p) => p % 2, gira = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];

  const V_JOGA = 1.7, PEGA = .75, SOLTA = 1.22, T_VAZA = 750, T_MAO = 1000, T_RESP = 1000;   // velocidade do gesto, quando a mão pega e solta a carta (s do clipe) e as pausas (ms)
  const tarefas = [], agenda = (f, ms) => tarefas.push({ t: rel + ms / 1000, f }), wait = (ms) => new Promise((ok) => agenda(ok, ms));
  function passaTarefas() { for (const x of tarefas.filter((x) => rel >= x.t)) { const i = tarefas.indexOf(x); if (i < 0) continue; tarefas.splice(i, 1); try { x.f(); } catch (e) { console.error(e); } } }

  const RANKS = ["4", "5", "6", "7", "Q", "J", "K", "A", "2", "3"], NAIPES = ["P", "C", "E", "O"], MANILHA = { "4P": 14, "7C": 13, AE: 12, "7O": 11 };
  const REGRA = { mineiro: { nome: "Truco Mineiro", vale: [2, 4, 8, 10, 12], esp: 10, valeEsp: 4 }, paulista: { nome: "Truco Paulista", vale: [1, 3, 6, 9, 12], esp: 11, valeEsp: 3 } }; let R = REGRA.mineiro;
  const paulista = () => R === REGRA.paulista, GRITO = ["", "Truco", "Seis", "Nove", "Doze"], NAIPE_F = { P: 14, C: 13, E: 12, O: 11 };
  const forcaDe = (c) => c.down ? -1 : (paulista() ? G && c.r === G.mani && NAIPE_F[c.s] : MANILHA[c.r + c.s]) || RANKS.indexOf(c.r) + 1;
  const valor = () => G.fixo ?? R.vale[G.vi];
  const SINAIS = false;
  const GESTOS = ["zap", "copas", "espadilha", "picafumo"], DIZ = { zap: "Piscar", copas: "Levantar a sobrancelha", espadilha: "Encher a bochecha", picafumo: "Mostrar a língua" };
  const MANI = [["4P", "4♣"], ["7C", "7♥"], ["AE", "A♠"], ["7O", "7♦"]], daChave = (k) => ({ r: k.slice(0, -1), s: k.slice(-1) });
  const gestoDe = (p, c) => GESTOS.find((g) => CFG.trato[g] === c.r + c.s);
  const baralho = () => { const d = []; for (const s of NAIPES) for (const r of RANKS) d.push({ r, s }); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const quemResponde = (p, de) => { const l = NJ === 4 ? [(p + 1) % 4, (p + 3) % 4] : [(p + 1) % 2]; return paulista() && l.includes(0) ? 0 : de ?? l[0]; };
  const podePedir = (t) => G && !G.pend && !G.fim && G.fixo === null && G.vi < 4 && G.ult !== t;
  const podeVirar = () => G && G.rod > 0 && !G.cega && (paulista() || G.fixo === null);   // carta virada: da 2ª rodada em diante, nunca às cegas

  const K_MESA = 1.5, K_POTE = 1.1, ABRE = 17, AFASTA = 5;
  const CIMA = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0))), BAIXO = Q().setFromAxisAngle(Z, Math.PI).multiply(CIMA);
  const ANEL = (() => { const fm = (b) => { const w = CW / 2 + b, h = CH / 2 + b, r = Math.max(.002, .0118 + b), s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
    const f = fm(.0042); f.holes.push(new THREE.Path(fm(-.001).getPoints(8).reverse())); return new THREE.ShapeGeometry(f, 8); })();
  function face(c) { const m = C.carta(c, true).children[0].material; m.emissive.set(0xffc841); m.emissiveIntensity = 0; return m; }
  function novaCarta(c, oculta, minha = !oculta) {
    const g = C.carta(null); g.userData = { c, oculta, s: 0, sobe: 0, frente: g.children[0] }; if (!oculta) g.children[0].material = face(c);
    if (minha) { const a = new THREE.Mesh(ANEL, new THREE.MeshBasicMaterial({ color: 0x2b7bff, transparent: true, opacity: 0, toneMapped: false })); a.position.z = .0004; a.visible = false; g.add(a); g.userData.anel = a; }
    vivas.add(g); return g;
  }
  const revela = (g) => { const u = g.userData; if (u.oculta) { u.oculta = false; u.frente.material = face(u.c); } };
  const vivas = new Set(), some = (g) => { vivas.delete(g); g.removeFromParent(); const u = g.userData; if (u.frente && u.frente.material.emissiveIntensity !== undefined && !u.oculta) u.frente.material.dispose(); if (u.anel) u.anel.material.dispose(); };
  const voos = [], marcas = [], brilhos = []; let naMesa = [], nPote = 0, monte = null;
  const _p = V(), _q = Q(), _s = V(), _n = V(), _c = V();
  function voa(carta, alvo, dur = .32, arco = .05, revelar, via) { const de = via === "sai" && carta.parent && carta.parent !== scene ? { o: carta.parent, p: carta.position.clone(), q: carta.quaternion.clone() } : null; scene.attach(carta); return new Promise((ok) => voos.push({ carta, alvo, p0: carta.position.clone(), q0: carta.quaternion.clone(), s0: carta.scale.clone(), t: 0, dur, arco, ok, revelar, via, de })); }
  const DESLIZA = .15, _w = V(), _m0 = V(), _m1 = V(), herm = (o, a, ma, b, mb, u) => { const u2 = u * u, u3 = u2 * u; return o.set(0, 0, 0).addScaledVector(a, 2 * u3 - 3 * u2 + 1).addScaledVector(ma, u3 - 2 * u2 + u).addScaledVector(b, 3 * u2 - 2 * u3).addScaledVector(mb, u3 - u2); };
  function caminho(v, e) {
    if (v.via === "solta") e = 1 - Math.pow(1 - Math.min(1, v.t / v.dur), 2.4);   // sai da pinça já com velocidade
    const s = .5, pos = v.carta.position, q = v.carta.quaternion;
    if (v.via === "entra") { _n.set(0, 1, 0).applyQuaternion(_q); _w.copy(_p).addScaledVector(_n, DESLIZA).addScaledVector(_m1.set(0, 0, .007).applyQuaternion(_q), 1); if (e >= s) { pos.lerpVectors(_w, _p, (e - s) / (1 - s)); q.copy(_q); return; } const u = e / s; herm(pos, v.p0, _m0.set(0, .05, 0), _w, _m1.copy(_n).multiplyScalar(-DESLIZA * s / (1 - s)), u); q.slerpQuaternions(v.q0, _q, suave(Math.min(1, u * 1.6))); return; }
    if (v.de && e < s) { v.de.o.updateWorldMatrix(true, false); v.p0.copy(v.de.p).applyMatrix4(v.de.o.matrixWorld); v.de.o.getWorldQuaternion(v.q0).multiply(v.de.q); }   // a mão pode estar comemorando: a carta desliza junto com ela até sair
    _n.set(v.via === "sai" ? 0 : -.6, v.via === "sai" ? 1 : -.8, 0).applyQuaternion(v.q0); const d = v.via === "sai" ? DESLIZA : .05, s2 = v.via === "sai" ? s : .26; _w.copy(v.p0).addScaledVector(_n, d); if (v.de) _w.add(_m1.set(0, 0, .007).applyQuaternion(v.q0));
    if (e < s2) { pos.lerpVectors(v.p0, _w, e / s2); q.copy(v.q0); return; } const u = (e - s2) / (1 - s2); herm(pos, _w, _m0.copy(_n).multiplyScalar(d * (1 - s2) / s2 * .8), _p, _m1.set(0, -.05, 0), u); q.slerpQuaternions(v.q0, _q, suave(u));
  }
  function passaVoos(dt) {
    for (let i = voos.length - 1; i >= 0; i--) { const v = voos[i]; v.t += dt; const k = Math.min(1, v.t / v.dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      v.alvo.updateWorldMatrix(true, false); v.alvo.matrixWorld.decompose(_p, _q, _s); if (v.via) caminho(v, e); else { v.carta.position.lerpVectors(v.p0, _p, e); v.carta.position.y += Math.sin(Math.PI * e) * v.arco; v.carta.quaternion.slerpQuaternions(v.q0, _q, e); } v.carta.scale.lerpVectors(v.s0, _s, e);
      if (v.revelar) { _n.set(0, 0, 1).applyQuaternion(v.carta.quaternion); if (k >= .5 || _n.dot(_c.subVectors(camera.position, v.carta.position)) < 0) { revela(v.carta); v.revelar = false; } }   // a frente só aparece no voo, com a carta de costas para mim
      if (k >= 1) { v.alvo.add(v.carta); v.carta.position.set(0, 0, 0); v.carta.quaternion.identity(); v.carta.scale.set(1, 1, 1); voos.splice(i, 1); v.ok(); } }
  }
  const marca = (x, y, z, q, k = 1) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.quaternion.copy(q); o.scale.setScalar(k); scene.add(o); marcas.push(o); return o; }, giro = (a, q) => Q().setFromAxisAngle(Y, a).multiply(q);
  function lugarMesa(p, coberta) { let [x, z] = p === 0 ? [-.11 + rnd(-.006, .006), -.21 + rnd(-.004, .004)] : gira(rnd(-.006, .006), .14 + rnd(-.004, .004), GIRO[p]); if (NJ === 4 && p === 1) { x -= .002; z += .004; }
    return marca(x, C.TOPO + .0012 + Math.max(0, G.mesa.length - 1) * .0008, z, giro(rnd(-.07, .07), coberta ? BAIXO : CIMA), K_MESA); }
  const lugarPote = () => marca(.385 + rnd(-.01, .01), C.TOPO + .0012 + nPote++ * .0007, .385 + rnd(-.01, .01), giro(rnd(-.3, .3), BAIXO), K_POTE);
  function lugarFrente(p, k) { const D = C.F.mesa.assento - .58, [x, z] = p === 0 ? [-.04 - (k - 1) * .062, -.088 - D] : gira((k - 1) * .055 + ladoEsq(p), .17 + D, GIRO[p]); return marca(x + rnd(-.004, .004), C.TOPO + .0012 + k * .0004, z + rnd(-.004, .004), giro(rnd(-.12, .12) + (p === 0 ? 0 : Math.PI + GIRO[p]), BAIXO)); }
  function ladoEsq(p) { const X = P[p] && P[p].X, E = X && X.B.encaixe; if (!E) return 0; if (E.lado !== undefined) return E.lado; const la = (o) => gira(o.x, o.z, -GIRO[p])[0], sg = Math.sign(la(X.leque.children[0].getWorldPosition(V()))), M = X.B.apoio && X.B.apoio.lados.find((m) => !m.leque); if (!M || !M.agora) return sg * .07; let d = -1; for (const o of M.agora) d = Math.max(d, la(o) * sg); return E.lado = sg * clamp(d + .106, .045, .14); }
  const CANTO = () => paulista() ? V(...VIRA.monte) : V(.25, C.TOPO + .0012, .27), MEIO = () => V(0, C.TOPO + .0012, .008), N_MONTE = 7;
  const VIRA = { k: 1.3, monte: [.232, C.TOPO + .0026, .165], carta: [.226, C.TOPO + .0012, .238] }, cantoA = () => paulista() ? .2 : .35;
  const lugarVira = () => marca(...VIRA.carta, giro(.06, CIMA), VIRA.k);
  function lugarMonte(i) { const o = new THREE.Object3D(); o.position.set(0, (N_MONTE + i * .4) * .0009, 0); o.quaternion.copy(BAIXO); monte.add(o); marcas.push(o); return o; }
  function montaMonte() { monte = new THREE.Group(); monte.position.copy(CANTO()); monte.rotation.y = cantoA(); scene.add(monte); for (let i = 0; i < N_MONTE; i++) { const g = C.carta(null); g.position.set(rnd(-.002, .002), i * .0009, rnd(-.002, .002)); g.quaternion.copy(giro(rnd(-.04, .04), BAIXO)); monte.add(g); } }
  function anda(dur, f) { return new Promise((ok) => { const t0 = rel; anda.l.push(() => { const k = Math.min(1, (rel - t0) / dur); f(suave(k), k); if (k >= 1) ok(); return k >= 1; }); }); } anda.l = [];
  const moveMonte = (pos, a, dur = .42) => { if (monte.position.distanceTo(pos) < .001) return Promise.resolve(); const p0 = monte.position.clone(), a0 = monte.rotation.y; return anda(dur, (e) => { monte.position.lerpVectors(p0, pos, e); monte.position.y += Math.sin(Math.PI * e) * .025; monte.rotation.y = a0 + (a - a0) * e; }); };
  function arrumaLeque(p, dt) {
    const E = p > 0 && P[p].X && P[p].X.B.encaixe, sai = P[p].sai, cs = sai ? [...P[p].cartas, sai] : P[p].cartas, n = cs.length, iS = p === 0 ? cs.findIndex((c) => c.g === escolhida) : -1;
    cs.forEach((c, i) => { const s = c.slot, u = s.userData, alvo = -(i - (n - 1) / 2) * ABRE + (iS < 0 ? 0 : i < iS ? AFASTA : i > iS ? -AFASTA : 0); u.a = u.a === undefined ? alvo : u.a + (alvo - u.a) * Math.min(1, dt * 12);
      s.quaternion.setFromAxisAngle(Z, u.a * D2R); s.position.set(0, CH / 2 - PE, .0007 * i).applyAxisAngle(Z, u.a * D2R);
      if (p === 0 && c.g.parent === s) { const g = c.g, v = g.userData; v.s += ((g === escolhida ? 1 : 0) - v.s) * Math.min(1, dt * 14); g.position.set(0, v.s * .022, v.s * .003); v.anel.visible = v.s > .02; v.anel.material.opacity = Math.min(1, v.s * 1.2); v.frente.material.emissiveIntensity = v.s * .05; }
      if (E && c.g.parent === s) { u.s = (u.s || 0) + ((P[p].erg === c ? 1 : 0) - (u.s || 0)) * Math.min(1, dt * 12); c.g.position.y = u.s * E.sobe; if (P[p].erg === c) E.y = c.g.position.y; } });
  }
  function passaBrilho(dt) { for (let i = brilhos.length - 1; i >= 0; i--) { const b = brilhos[i]; b.t += dt; b.m.emissiveIntensity = Math.sin(Math.min(1, b.t / 1.3) * Math.PI) * .55; if (b.t > 1.3) { b.m.emissiveIntensity = 0; brilhos.splice(i, 1); } }
    for (const g of naMesa) { const u = g.userData; if (u.pulo) { u.py = (u.py || 0) + dt * 6; g.position.z = Math.sin(Math.min(1, u.py) * Math.PI) * u.pulo; if (u.py >= 1) { u.pulo = u.py = 0; g.position.z = 0; } } } }

  const clipe = (p, n, marcas = [], vel = 1) => { const s = P[p]; if (!s || !s.X) return 0; const d = C.comPessoa(s, () => C.faz(s.X.B, n, vel)); for (const [t, f] of marcas) agenda(f, t / vel * 1000); return d / vel; };
  const falar = (p, l) => { if (CFG.mudo) return; const q = p === 0 ? EU : P[p].quem, tem = { truco: q === "purpurina" ? ["01-truco-ladrao"] : ["02-e-truco", "04-entao-e-truco"], seis: ["06-e-seis"], nove: ["09-nove-so"], doze: ["11-entao-vem-e-doze"], aceita: q === "purpurina" ? ["15-cai-pra-dentro"] : q === "risquinho" ? ["15-cai-pra-dentro", "16-ta-aceito"] : [] }[l] || [];
    const f = tem.filter((x) => q === "purpurina" || q === "risquinho" ? /^(01|02|04|06|15|16)/.test(x) : true); if (!f.length) return; const a = f[Math.floor(Math.random() * f.length)]; if (p === 0) som(`vozes/${EU}/${a}.mp3`, .9); else C.comPessoa(P[p], () => C.fala(a)); };
  const sfx = (n, v) => { if (!CFG.mudo) som("sfx/" + n + ".mp3", v); }, umDe = (...l) => l[Math.floor(Math.random() * l.length)];
  const somDar = () => sfx("card-slide-" + umDe(2, 4), .32), somCarta = () => sfx("card-place-" + umDe(1, 3), .55);
  function abaixaMao(s) {
    const k = s.desce || 0; if (k < .002) return; const M = s.X.B.apoio && s.X.B.apoio.lados.find((m) => m.leque); if (!M) return; const E = s.X.B.encaixe, c0 = E && s.X.leque.children[0].localToWorld(V(0, CH / 2 - PE, 0)), [x, z] = gira(ladoEsq(s.p), (E ? .17 + DESLIZA : .25) + C.F.mesa.assento - .58, GIRO[s.p]);
    const a = M.arm.getWorldPosition(V()), e = M.fa.getWorldPosition(V()), h = M.mao.getWorldPosition(V()), alvo = E ? h.clone().add(V(x - c0.x, 0, z - c0.z).multiplyScalar(k)).add(V(0, k * .035 + Math.sin(Math.PI * k) * .01, 0)) : h.clone().lerp(V(x, C.TOPO + .055, z), k * .8), L1 = e.distanceTo(a), L2 = h.distanceTo(e), eixo = alvo.clone().sub(a); let D = eixo.length(); const mx = (L1 + L2) * .99; if (D > mx) { eixo.setLength(mx); alvo.copy(a).add(eixo); D = mx; } eixo.normalize();
    const c = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), polo = e.clone().sub(a); polo.addScaledVector(eixo, -polo.dot(eixo)).normalize(); const e2 = a.clone().addScaledVector(eixo, L1 * c).addScaledVector(polo, L1 * Math.sqrt(1 - c * c));
    if (!M.guarda) M.guarda = [M.arm.quaternion.clone(), M.fa.quaternion.clone(), M.mao.quaternion.clone()]; const qm = M.mao.getWorldQuaternion(Q()), q1 = Q().setFromUnitVectors(e.clone().sub(a).normalize(), e2.clone().sub(a).normalize()), q2 = Q().setFromUnitVectors(h.clone().sub(e).normalize().applyQuaternion(q1), alvo.clone().sub(e2).normalize());
    const qa = q1.clone().multiply(M.arm.getWorldQuaternion(Q())), qf = q2.multiply(q1).multiply(M.fa.getWorldQuaternion(Q())); M.arm.quaternion.copy(M.arm.parent.getWorldQuaternion(Q()).invert().multiply(qa)); M.fa.quaternion.copy(qa.clone().invert().multiply(qf)); M.mao.quaternion.copy(qf.invert().multiply(qm)); M.arm.updateMatrixWorld(true);
  }
  const encaixa = (p) => p === 0 || !!(P[p].X && P[p].X.B.encaixe), polegar = (p, v) => { const E = p > 0 && P[p].X && P[p].X.B.encaixe; if (E) E.abre = v; };
  const mexeMao = (p, de, ate, dur) => anda(dur, (e) => { const v = de + (ate - de) * e; if (p === 0) LQ.baixa = v; else P[p].desce = v; });

  const cabecaDe = (p) => p === 0 ? camera.position.clone() : P[p].X.cabB.getWorldPosition(V()).add(V(0, .06, 0));
  const frenteDe = (p) => p === 0 ? V(0, 0, -1).applyQuaternion(camera.quaternion) : P[p].r.frente.clone().applyQuaternion(P[p].X.cabB.getWorldQuaternion(Q()));
  const vendo = (p, q) => p !== q && P[p] && P[q] && (p === 0 || P[p].olhar.alvo === q) && frenteDe(p).angleTo(cabecaDe(q).sub(cabecaDe(p))) < (p === 0 ? 22 : 17) * D2R;
  const olhaAgora = (p, alvo, seg) => { if (P[p] && P[p].olhar) Object.assign(P[p].olhar, { alvo, ate: rel + seg }); };
  function escolheOlhar(p) {
    const o = P[p].olhar; if (rel < o.ate) return; const l = [["mesa", 24], ["cartas", P[p].cartas.length ? 16 : 0]]; for (let q = 0; q < NJ; q++) if (q !== p) l.push([q, (G && G.vez === q ? 26 : 9) + (time(q) === time(p) ? 5 : 0)]);
    if (G && G.vez === p) { l[0][1] = 40; l[1][1] = 46; } if (sinal.aberta && rel - sinal.t0 > 2.2 && time(p) === 1) l.push([0, 18]); if (G && G.pend) { const r = G.pend.r, al = p === G.pend.p ? r : G.pend.p; if (al !== p) l.push([al, p === G.pend.p ? 400 : 120]); }   // demorou com a roda aberta: os adversários desconfiam
    let x = Math.random() * l.reduce((a, b) => a + b[1], 0); for (const [a, w] of l) if ((x -= w) <= 0) { o.alvo = a; break; } o.ate = rel + rnd(1.1, 2.7);
  }
  const miraDe = (p) => (olha) => {
    const o = P[p].olhar; let a = o.alvo; const dupla = NJ === 4 ? (p + 2) % 4 : 0; if (olha === "mesa" || olha === "cartas") a = olha; else if (olha === "eu") a = P[p].r.sinal ? dupla : P[p].desafia ?? (typeof a === "number" ? a : dupla);
    if (a === "mesa") return { p: V(0, C.TOPO, 0), qual: "mesa", peso: .4 }; if (a === "cartas") return { p: P[p].X.leque.getWorldPosition(V()), qual: "cartas", peso: .32 }; return { p: cabecaDe(a), qual: a === 0 ? "eu" : "outro", peso: .84 };
  };

  const QUER = { yaw: 0, pitch: 0, fov: 0, k: 3 };
  function olhaPara(p, close) {
    QUER.segue = close && typeof p === "number" && p > 0 ? p : 0;
    if (typeof p !== "number" || p === 0) { Object.assign(QUER, { yaw: 0, pitch: p === "centro" ? -.03 : 0, fov: 0, k: 3.4 }); return; } const a = GIRO[p], S = C.F.mesa.assento, [x, z] = gira(0, S, a), dx = x - C.F.cam[0], dz = z - C.F.cam[2], yaw = Math.atan2(dx, dz), larg = C.LIVRE.w / C.LIVRE.h > 1.1;
    if (close) { const h = cabecaDe(p), d = h.sub(V(...C.F.cam)), sobra = larg ? 0 : (CACHO[P[p].quem] || 0) * .55; Object.assign(QUER, { yaw: yaw, pitch: Math.atan2(d.y - .05 + sobra, Math.hypot(d.x, d.z)) - C.PITCHM + (larg ? .12 : paulista() ? .14 : .1), fov: larg ? 44 : 51, k: 5.5 }); if (close && larg) { const t = cabG(p)().sub(V(...C.F.cam)), K = caixaG(), y = (K.topo + K.alt * .88 - C.LIVRE.cab) / C.LIVRE.h; QUER.pitch = Math.max(QUER.pitch, Math.atan2(t.y, Math.hypot(t.x, t.z)) + Math.atan((y - .5) * 2 * Math.tan(22 * C.D2R)) - C.PITCHM); } } else Object.assign(QUER, { yaw: yaw * (larg ? .22 : .58), pitch: Math.abs(a) < .1 ? .05 : larg ? .03 : .11, fov: 0, k: 3 });
  }

  const NOVA = () => ({ pts: [0, 0], deu: NJ - 1, mao: 0, res: [], mesa: [], vi: 0, ult: null, pend: null, vez: -1, fim: true, fixo: null, esp: null, cega: false, decide: -1, vira: null, mani: null, rod: 0, sabe: { nos: 0, eles: 0 }, prazo: 0, total: 20 });
  function novaPartida() { limpaMesa(); R = REGRA[CFG.truco]; G = NOVA(); monte.scale.setScalar(paulista() ? VIRA.k : 1); if (C.TESTE && C.TESTE.pts) G.pts = [...C.TESTE.pts]; pintaMani(); hud(); novaMao(); }
  function limpaMesa() { tarefas.length = voos.length = anda.l.length = brilhos.length = 0; for (const g of [...vivas]) some(g);   // inclusive as que ainda estavam sendo dadas ou recolhidas
    for (const s of P) { for (const c of s.cartas) some(c.g); s.cartas = []; s.desce = 0; } for (const g of naMesa) some(g); naMesa = []; if (gVira) { some(gVira); gVira = null; } for (const o of marcas.splice(0)) { for (const g of [...o.children]) some(g); o.removeFromParent(); } nPote = 0; ARR.c = null; ARR.auto = null; MAO.preso = null; MAO.estado = "descanso"; LQ.baixa = 0; LQ.solta = true; escolhida = null; for (const s of P) { s.arma = s.erg = s.sai = null; const E = s.X && s.X.B.encaixe; if (E) { E.abre = E.leva = E.fecha = E.ergue = E.y = 0; E.r0 = null; } } GRITO3.limpa(); fechaRoda(); $("chamada").innerHTML = ""; }
  async function novaMao() {
    G.fim = true; G.vez = -1; hud(); olhaPara("mesa"); await recolhe();
    const d = baralho(); Object.assign(G, { espera: false, res: [], mesa: [], vi: 0, ult: null, pend: null, rod: 0, pediu: {}, sabe: { nos: 0, eles: 0 }, mao: G.mao + 1, deu: (G.deu + 1) % NJ, tb: 0, vira: null, mani: null, decide: -1 });
    const e = G.pts.map((n) => n >= R.esp); G.esp = e[0] && e[1] ? "x" : e[0] ? 0 : e[1] ? 1 : null; G.cega = G.esp === "x" && paulista(); G.fixo = G.esp === null ? null : G.cega ? R.vale[0] : R.valeEsp;   // onze a onze no Paulista é a mão de ferro: às cegas, vale 1. Dez a dez no Mineiro vale 4, sem truco
    G.maos = Array.from({ length: NJ }, () => []); for (let k = 0; k < 3; k++) for (let p = 0; p < NJ; p++) G.maos[p].push(d.pop());
    if (C.TESTE && C.TESTE.maos) G.maos = C.TESTE.maos.map((l) => l.map((t) => ({ r: t.slice(0, -1), s: t.slice(-1) })));
    if (paulista()) { const tem = (c) => G.maos.some((m) => m.some((x) => x.r === c.r && x.s === c.s)); G.vira = C.TESTE && C.TESTE.vira ? { r: C.TESTE.vira.slice(0, -1), s: C.TESTE.vira.slice(-1) } : d.reverse().find((c) => !tem(c)); G.mani = RANKS[(RANKS.indexOf(G.vira.r) + 1) % RANKS.length]; }
    if (!G.cega) G.maos[0].sort((a, b) => forcaDe(a) - forcaDe(b)); hud(); const J = G; await distribui(); if (G !== J) return; G.fim = false; G.abre = (G.deu + 1) % NJ;
    if (G.esp === 0 || G.esp === 1) { if (!(await decideMao())) return; } else if (G.esp === "x") aviso(G.cega ? "Mão de ferro: ninguém vê as próprias cartas" : "Dez a dez: vale 4, sem truco", "", 2600);
    G.vez = G.abre; combinaSinais(); proximaVez();
  }
  async function decideMao() {
    const J = G, t = G.esp, ordem = Array.from({ length: NJ }, (_, i) => (G.abre + i) % NJ).filter((p) => time(p) === t), quem = paulista() ? ordem.slice(0, 1) : ordem.sort((a, b) => a - b), fraca = () => Math.max(...ordem.map(forcaMao)) < 13 && Math.random() > .1; let vai = false, ult = 0;
    for (const p of quem) {
      G.decide = ult = p; contaTempo(); hud(); if (p === 0) vai = await perguntaMao(); else { olhaPara(p); olhaAgora(p, "cartas", 1.6); aviso(`${nome(p)} decide a mão de ${R.esp}`, "", 2400); await wait(rnd(1300, 2000)); vai = !fraca(); if (!vai && p !== quem[quem.length - 1]) { aviso(`${nome(p)} quer correr`, "", 1400); await wait(900); } }
      if (G !== J) return false; if (vai) break;
    }
    G.decide = -1; if (!vai) { if (ult) { clipe(ult, "corre"); olhaPara(ult, true); } sfx("card-slide-4", .5); fimDaMao(1 - t, R.vale[0], ult); return false; }
    if (ult) { clipe(ult, "aceita"); falar(ult, "aceita"); } aviso(t === 0 ? `Valendo ${valor()}` : `${NJ === 4 ? "Eles jogam" : nome(1) + " joga"} a mão de ${R.esp}: vale ${valor()}`, t === 0 ? "ok" : "", 2200); hud(); if (ult) await wait(700); return G === J;
  }
  const cartinha = (c) => `<span class="kt${"CO".includes(c.s) ? " v" : ""}">${c.r}<i>${naipe[c.s]}</i></span>`;
  function perguntaMao() {
    fechaTudo(); olhaPara("mesa"); const du = NJ === 4 ? G.maos[2] : null, el = document.createElement("div"); el.className = "call t1 dec";
    el.innerHTML = `<div class="quem">${avatar(EU, "s")}<b>Mão de ${R.esp}</b><em>vale ${R.valeEsp}</em></div><div class="resp">${du ? `<div class="dupla"><span><b>Cartas da sua dupla</b><small>Se correr, eles fazem ${R.vale[0]}</small></span><span class="cs">${[...du].sort((a, b) => forcaDe(b) - forcaDe(a)).map(cartinha).join("")}</span></div>` : ""}<i class="tempo"><i></i></i><button class="bg s l" data-t id="cCorre">Correr</button><button class="bg p l" data-t id="cOk">Jogar</button></div>`;
    $("chamada").replaceChildren(el); sfx("turn", .3); return new Promise((ok) => { const f = (v) => () => { if (!G || G.decide !== 0) return; el.classList.add("sai"); setTimeout(() => el.remove(), 280); G.responde = null; ok(v); }; G.responde = f(false); $("cCorre").onclick = f(false); $("cOk").onclick = f(true); });
  }
  let gVira = null;
  async function abreVira() {
    const g = gVira = novaCarta(G.vira, true, false), m = lugarMonte(1); m.updateWorldMatrix(true, false); m.matrixWorld.decompose(g.position, g.quaternion, _s); g.scale.copy(_s); scene.add(g); m.removeFromParent(); marcas.splice(marcas.indexOf(m), 1);
    somDar(); await voa(g, lugarVira(), .44, .11, true); if (gVira !== g) return; somCarta(); pintaMani(true);
  }
  async function distribui() {
    sfx("card-slide-2", .3); await moveMonte(MEIO(), 0); const roda = Array.from({ length: NJ }, (_, i) => (G.deu + 1 + i) % NJ);
    let n = 0; for (let k = 0; k < 3; k++) for (const p of roda) wait(n++ * 60).then(() => { const c = G.maos[p][k], g = novaCarta(c, p !== 0 || G.cega, p === 0), m = lugarMonte(1); c.g = g; m.updateWorldMatrix(true, false); m.matrixWorld.decompose(g.position, g.quaternion, _s); scene.add(g); m.removeFromParent(); marcas.splice(marcas.indexOf(m), 1); somDar(); voa(g, lugarFrente(p, k), .24, .05); });
    await wait(n * 60 - 60); LQ.solta = false; await wait(200); if (G.vira) abreVira().then(() => moveMonte(CANTO(), cantoA(), .5)); else moveMonte(CANTO(), cantoA(), .5);
    const pega = async (p) => { polegar(p, 1); await mexeMao(p, 0, 1, .2); somDar(); P[p].cartas = G.maos[p].map((c, k) => { const s = P[p].slots[k]; s.userData.a = undefined; return Object.assign(c, { slot: s }); }); if (p) P[p].X.leque.visible = true; const v = P[p].cartas.map((c, k) => wait(k * 25).then(() => voa(c.g, c.slot, .24, .03, false, encaixa(p) && "entra"))); await Promise.all(v); polegar(p, 0); mexeMao(p, 1, 0, .3); };
    roda.slice(1).forEach((p, i) => wait((i + 1) * 60).then(() => pega(p))); await pega(roda[0]);   // quem abre já pode jogar; os outros terminam de pegar as cartas enquanto isso
  }
  async function recolhe() {
    const sobra = P.map((s) => s.cartas), todas = [...naMesa]; if (!todas.length && !sobra.some((l) => l.length)) return; naMesa = []; const vem = moveMonte(MEIO(), 0); if (gVira) { todas.push(gVira); gVira = null; pintaMani(); }
    await Promise.all(sobra.map(async (l, p) => { if (!l.length) return; polegar(p, 1); await mexeMao(p, 0, 1, .18); somDar(); P[p].cartas = []; await Promise.all(l.map((c, k) => { todas.push(c.g); return voa(c.g, lugarFrente(p, k), .24, .03, false, encaixa(p) && "sai"); })); polegar(p, 0); mexeMao(p, 1, 0, .24); if (!p) LQ.solta = true; })); await vem;
    await Promise.all(todas.map((g, j) => wait(j * 14).then(() => voa(g, lugarMonte(j), .24, .05)).then(() => some(g)))); for (const o of marcas.splice(0)) o.removeFromParent(); nPote = 0;
  }
  const dicas = {};
  function contaTempo(seg = 20) { G.total = seg; if (C.TESTE && C.TESTE.seg && G.vez === 0) { seg = C.TESTE.seg; C.TESTE.seg = 0; } G.prazo = rel + seg; }
  function proximaVez() {
    if (!G || G.fim || G.vez < 0) return; G.espera = false; contaTempo(); hud(); const p = G.vez, foco = p === 0 ? "mesa" : p; if (G.mesa.length) agenda(() => { if (G && G.vez === p && !G.pend && !G.fim) olhaPara(foco); }, 300); else olhaPara(foco); if (p === 0) { sfx("turn", .3); if (!dicas.carta) { dicas.carta = 1; aviso("Toque 2 vezes na carta para jogar", "", 3400); } return; }
    olhaAgora(p, "cartas", .6); const pensa = Math.random() < .08 && G.rod > 0, pedir = querPedir(p); if (!pensa && !pedir) agenda(() => { if (G && G.vez === p && !G.pend) arma(p); }, G.rod > 0 && G.abre === p && !GIRO[p] ? 340 : 120); if (pensa) { clipe(p, "pensa"); agenda(() => { if (G.vez === p) { P[p].tb = rel + 2.2; } }, 900); }   // de vez em quando alguém também usa o timebank, e todo mundo vê
    const chave = G.mao * 100 + G.rod * 10 + G.mesa.length; agenda(() => { if (G && !G.fim && !G.pend && !G.espera && G.vez === p && G.mao * 100 + G.rod * 10 + G.mesa.length === chave) robo(p, pedir); }, pensa ? 2600 : rnd(700, 1100));
  }
  const forcaMao = (p) => { const f = G.maos[p].map(forcaDe).sort((a, b) => b - a), t = time(p); return (f[0] || 0) + (f[1] || 0) + 4 * (G.res.filter((r) => r === t).length - G.res.filter((r) => r === 1 - t).length); };
  function querPedir(p) { if (!podePedir(time(p)) || G.pediu[p]) return false; if (C.TESTE && C.TESTE.pede === p) { C.TESTE.pede = null; return G.pediu[p] = true; } const s = forcaMao(p), m = G.maos[p].filter((c) => forcaDe(c) >= 11).length; let k = s >= 24 ? .5 : s >= 20 ? .28 : s >= 16 ? .1 : .03; if (m > 1) k = Math.max(k, .55); if (G.rod === 0) k *= .6; if (G.vi) k *= .5; if (time(p) === 1 && G.sabe.eles) k *= .5; return Math.random() < k ? (G.pediu[p] = true) : false; }
  function escolheCarta(p) {
    if (G.cega) return Math.floor(Math.random() * G.maos[p].length);
    const m = G.maos[p].map((c, i) => ({ i, f: forcaDe(c) })).sort((a, b) => a.f - b.f); if (!G.mesa.length) return G.rod === 0 ? m[Math.floor((m.length - 1) / 2)].i : m[m.length - 1].i;
    const melhor = Math.max(...G.mesa.map((t) => forcaDe(t.c))), dela = G.mesa.filter((t) => forcaDe(t.c) === melhor); if (dela.every((t) => time(t.p) === time(p))) return m[0].i;
    if (p === 2 && G.sabe.nos > melhor && !G.mesa.some((t) => t.p === 0) && G.maos[0].some((c) => forcaDe(c) === G.sabe.nos)) return m[0].i;   // minha dupla viu o meu sinal: guarda a carta boa e deixa comigo
    const g = m.find((c) => c.f > melhor); if (g) return g.i; const e = m.find((c) => c.f === melhor); return e && G.rod > 0 && G.res[0] === time(p) ? e.i : m[0].i;
  }
  function robo(p, pedir) { if (!G.maos[p].length) return; if (pedir) { pede(p); return; } joga(p, escolheCarta(p), podeVirar() && !G.mesa.length && Math.random() < .06); }
  function ergue(s) { const E = s.X.B.encaixe, c = s.cartas[s.cartas.length - 1]; if (!E || !c) return; if (s.erg !== c) { if (!s.erg || E.slot !== c.slot) { E.y = E.tirou = 0; c.slot.userData.s = 0; } s.erg = c; } E.slot = c.slot; }
  function daPonta(p, c) { const s = P[p], r = s.cartas[s.cartas.length - 1]; if (!s.X || !s.X.B.encaixe || !r) return; if (r !== c && r.g.parent === r.slot && c.g.parent === c.slot) { const i = s.cartas.indexOf(c), g = c.g, l = c.slot; c.g = r.g; c.slot = r.slot; r.g = g; r.slot = l; c.g.userData.c = c; r.g.userData.c = r; s.cartas[i] = r; s.cartas[s.cartas.length - 1] = c; } ergue(s); s.erg = s.sai = c; }
  function arma(p) { const s = P[p]; if (!s || !s.X || s.arma) return; ergue(s); clipe(p, "joga_1", [], V_JOGA); s.arma = { a: s.X.B.agora, t: rel, seg: false }; }
  function passaArma() { for (const s of P) { const m = s.arma; if (!m) continue; const B = s.X.B; if (B.agora !== m.a) { s.arma = null; if (!s.sai) s.erg = null; continue; } if (m.seg || m.a.time >= PEGA - .1) { if (!m.seg) { m.seg = true; m.t = rel; } m.a.timeScale = 0; m.a.time = PEGA - .1 + Math.sin((rel - m.t) * 2.4) * .035; B.fim = B.mixer.time + 9; } } }
  function dispara(p, pega) { const s = P[p]; if (!s.arma || s.X.B.agora !== s.arma.a) { s.arma = null; clipe(p, "joga_1", [[PEGA, pega]], V_JOGA); return SOLTA / V_JOGA; } const a = s.arma.a, B = s.X.B; s.arma = null; a.timeScale = V_JOGA; B.fim = B.mixer.time + (a.getClip().duration - a.time) / V_JOGA - .3; agenda(pega, Math.max(0, PEGA - a.time) / V_JOGA * 1000); return Math.max(0, SOLTA - a.time) / V_JOGA; }
  let escolhida = null;
  function joga(p, i, coberta, jaNaMao) {
    if (!G || G.fim || G.pend || G.espera || G.vez !== p || !G.maos[p].length) return; if (G.limpa) G.limpa(); const J = G, c = G.maos[p].splice(i, 1)[0]; if (p) daPonta(p, c); P[p].cartas = P[p].cartas.filter((x) => x !== c); G.mesa.push({ p, c: Object.assign(c, { down: !!coberta }) }); G.vez = -1; escolhe(null); J.ar = (J.ar || 0) + 1;
    poeNaMesa(p, c.g, lugarMesa(p, coberta), coberta, jaNaMao).then(() => { somCarta(); naMesa.push(c.g); J.ar--; }); if (G.mesa.length === NJ) { hud(); resolve(); } else { G.vez = (p + 1) % NJ; proximaVez(); }
  }
  async function poeNaMesa(p, g, dest, coberta, jaNaMao) {
    const dp = dest.position;
    if (p === 0) {
      const u = g.userData; u.anel.visible = false; u.s = 0; u.frente.material.emissiveIntensity = 0; if (S0) C.comPessoa(S0, () => C.faz(S0.X.B, "joga_1", 1.5));
      if (!jaNaMao) { scene.attach(g); ARR.c = { g, a: 0, estado: "arrasta" }; MAO.estado = "arrasta"; sfx("card-slide-2", .35); const de = g.position.clone(), ate = V(dp.x, C.TOPO + .05, dp.z), t0 = rel; const n0 = V(0, 0, 1).applyQuaternion(g.quaternion); ARR.alvo.copy(de); ARR.c.gira = 0; ARR.auto = () => { const k = clamp((rel - t0 - .06) / .22, 0, 1); ARR.alvo.lerpVectors(de, ate, suave(k)); ARR.alvo.y += Math.sin(k * Math.PI) * .02; ARR.alvo.addScaledVector(n0, Math.sin(Math.min(1, k * 1.3) * Math.PI) * .04); if (ARR.c) ARR.c.gira = suave(k * 1.6 - .45); }; await wait(300); }
      ARR.auto = null; MAO.preso = g; ARR.c = null; if (u.oculta && !coberta) { MAO.preso = null; MAO.estado = "descanso"; await voa(g, marca(dp.x, dp.y, dp.z, BAIXO, K_MESA), .2, .01); await voa(g, dest, .34, .09, true); } else await voa(g, dest, .18, .01); if (MAO.preso === g) { MAO.preso = null; MAO.estado = "descanso"; } if (!P[0].cartas.length) LQ.solta = true; return;
    }
    const s = P[p], E = s.X.B.encaixe, hd = E && (E.r0 ? E.r0.p : E.hd.getWorldPosition(V())); if (E) { const eixoX = Math.abs(s.X.B.raiz.getWorldPosition(V()).x) > .3; E.solta = V(dp.x + (hd.x - dp.x) * (eixoX ? .35 : .75), C.TOPO + .105, dp.z + (hd.z - dp.z) * (eixoX ? .75 : .35)); } const falta = dispara(p, () => { const c = s.sai; s.erg = null; if (c) agenda(() => { if (s.sai === c) s.sai = null; }, 420); if (s.pinca) s.pinca.attach(g); else scene.attach(g); const E = s.X.B.encaixe; if (E) E.tirou = Math.max(PEGA, E.t); }); for (let q = 1; q < NJ; q++) if (q !== p) agenda(() => olhaAgora(q, "mesa", rnd(.6, 1.2)), rnd(300, 700)); await wait(falta * 1000); if (!s.cartas.length) s.X.leque.visible = false; await voa(g, dest, .28, .035, !coberta, s.X.B.encaixe && "solta");
  }
  async function resolve() {
    const J = G; while (J.ar) await wait(30); const m = Math.max(...G.mesa.map((t) => forcaDe(t.c))), topo = G.mesa.filter((t) => forcaDe(t.c) === m), res = new Set(topo.map((t) => time(t.p))).size > 1 ? "x" : time(topo[0].p), q = topo[0].p; G.res.push(res); const v = ganhou(); hud(); if (res !== "x") brilhos.push({ m: topo[0].c.g.userData.frente.material, t: 0 }); if (v !== null) { olhaPara("centro"); fimDaMao(v, valor()); return; }
    const c = topo[0].c, ord = ["1ª", "2ª", "3ª"][G.rod]; if (res !== "x") aviso(q === 0 ? `Seu ${c.r}${naipe[c.s]} levou a ${ord} rodada` : `${c.r}${naipe[c.s]} de ${nome(q)} levou a ${ord} rodada`, res === 0 ? "ok" : "mal", 1500); else aviso(`A ${ord} rodada empatou`, "", 1500);
    const meu = G.mesa.find((t) => t.p === 0).c.g, usadas = naMesa.slice(-NJ).sort((a, b) => (b === meu) - (a === meu)), vai = res !== "x" ? q : abreEmpate(topo); J.limpa = () => { J.limpa = null; usadas.forEach((g, i) => wait(i * 40).then(() => { somDar(); return voa(g, lugarPote(), .3, .2); })); };
    const segue = () => { G.rod++; G.tb = 0; G.mesa = []; G.vez = G.abre = vai; proximaVez(); }; if (vai === 0) { segue(); await wait(T_VAZA); if (J.limpa) J.limpa(); } else { olhaPara("centro"); await wait(T_VAZA); J.limpa(); segue(); }
  }
  function abreEmpate(topo) { if (paulista()) return G.abre; const i = G.mesa.findIndex((t, k) => k > 0 && topo.includes(t)); return i < 1 ? G.abre : G.mesa[i - 1].p; }
  function ganhou() { const r = G.res, a = r.filter((x) => x === 0).length, b = r.filter((x) => x === 1).length; if (a > 1) return 0; if (b > 1) return 1; if (r.length > 1) { if (r[0] === "x" && r[1] !== "x") return r[1]; if (r[0] !== "x" && r[1] === "x") return r[0]; } if (r.length === 3) return r[2] === "x" ? (r[0] !== "x" ? r[0] : r[1] !== "x" ? r[1] : "x") : r[0] === "x" && r[1] === "x" ? r[2] : a > b ? 0 : 1; return null; }
  async function fimDaMao(t, pts, r = -1) {
    if (!G || G.fim) return; G.fim = true; G.vez = -1; if (t !== "x") G.pts[t] = Math.min(12, G.pts[t] + pts); hud(t); if (r >= 0); else if (t === "x") aviso("Mão empatada. Ninguém pontua", "", 1500); else aviso(`${t === 0 ? NJ === 4 ? "Vocês fizeram" : "Você fez" : NJ === 4 ? "Eles fizeram" : nome(1) + " fez"} ${pts} ponto${pts > 1 ? "s" : ""}`, t === 0 ? "ok" : "mal", 1700);
    if (t !== "x") for (let p = 1; p < NJ; p++) if (p !== r) clipe(p, time(p) === t ? "comemora" : "lamenta"); if (r >= 0) { await resposta("run", r, pts, t); saiChamada(true); olhaPara("mesa"); } else await wait(T_MAO); if (G.pts[0] >= 12 || G.pts[1] >= 12) { acabou(); return; } novaMao();
  }
  function acabou() { G.acabou = true; G.vez = -1; olhaPara("mesa"); hud(); dispatchEvent(new CustomEvent("truco3d:fim", { detail: { ganhei: G.pts[0] > G.pts[1], placar: [...G.pts] } })); if (APP) APP("result", { win: G.pts[0] > G.pts[1] }); }
  const tapa = () => { C.treme(); sfx("knock-2", .9); sfx("knock-1", .6); if (navigator.vibrate) try { navigator.vibrate([30, 40, 90]); } catch (e) {} for (const g of naMesa) g.userData.pulo = .012; };
  async function pede(p, de) {
    const t = time(p), idx = G.vi + 1, r = quemResponde(p, de); G.espera = false; const pd = G.pend = { t, p, idx, r }, libera = () => { if (G && G.pend === pd && !G.resp) { contaTempo(); G.resp = true; hud(); } }; G.ult = t; fechaTudo(); hud(); const voz = GRITO[idx].toLowerCase(); for (let q = 1; q < NJ; q++) if (q !== p) olhaAgora(q, p, 2.6);
    if (p === 0) { MAO.estado = "truco"; MAO.t0 = performance.now() / 1000; if (S0) C.comPessoa(S0, () => C.faz(S0.X.B, "truco")); falar(0, voz); agenda(tapa, 360); agenda(() => chamada(p, idx, r), 300); olhaPara(r, true); olhaAgora(r, 0, 2.6); await wait(1200); }
    else { P[p].desafia = r; olhaAgora(p, r, 3); olhaPara(p, true); falar(p, voz); clipe(p, "truco", [[.78, () => { tapa(); chamada(p, idx, r); if (r === 0) libera(); }]]); await wait(1300); P[p].desafia = undefined; }
    if (r === 0) libera(); else { contaTempo(); await wait(rnd(400, 900)); roboResponde(r); }
  }
  function roboResponde(r) {
    if (!G || !G.pend) return; const t = time(r), idx = G.pend.idx, s = Math.max(...P.map((_, q) => q).filter((q) => time(q) === t).map(forcaMao)) + (t === 0 && G.sabe.nos ? 4 : 0), precisa = [0, 15, 18, 21, 23][idx] + (t === 1 && G.sabe.eles ? 4 : 0);   // quem viu o sinal do outro lado corre mais
    if (C.TESTE && C.TESTE.resp && C.TESTE.resp[r]) { responde(C.TESTE.resp[r], r); return; } if (C.TESTE && C.TESTE.aceita) { responde("aceita", r); return; } if (s >= precisa + 5 && idx < 4 && Math.random() < .45) responde("sobe", r); else if (s >= precisa || (s >= precisa - 3 && Math.random() < .5)) responde("aceita", r); else responde("corre", r);
  }
  async function responde(o, r) {
    if (!G || !G.pend) return; const pd = G.pend; G.resp = false;
    if (o === "corre") { G.pend = null; G.espera = true; const pts = valor(); if (r) { clipe(r, "corre"); olhaPara(r, true); } sfx("card-slide-4", .5); fimDaMao(pd.t, pts, r); return; }
    G.vi = pd.idx; G.pend = null; G.espera = true; if (o === "sobe" && G.vi < 4) { saiChamada(); hud(); agenda(() => pede(r, pd.p), 350); return; }
    if (r) { clipe(r, "aceita"); olhaPara(r, true); } falar(r, "aceita"); await resposta("acc", r, valor()); saiChamada(); olhaPara("mesa"); hud(); agenda(proximaVez, 60);
  }

  const sinal = { aberta: false, t0: 0, ult: -9, sel: null };
  function combinaSinais() { if (!SINAIS || NJ < 4) return; const mao = G.mao; for (let p = 1; p < 4; p++) { const m = G.maos[p].map((c) => ({ s: gestoDe(p, c), f: forcaDe(c) })).filter((x) => x.s).sort((a, b) => b.f - a.f)[0]; if (m && Math.random() < (p === 2 ? .85 : .7)) agenda(() => tentaSinal(p, m, mao, 0), rnd(700, 3800)); } }
  function tentaSinal(p, m, mao, n) {
    if (!G || G.mao !== mao || G.fim || n > 40) return; const d = (p + 2) % 4, rivais = [(p + 1) % 4, (p + 3) % 4]; if (G.pend || G.vez === p || rivais.some((q) => vendo(q, p)) || P[p].r.sinal) { agenda(() => tentaSinal(p, m, mao, n + 1), 350); return; }
    olhaAgora(p, d, 2.4); if (d) olhaAgora(d, p, 2.2); agenda(() => { if (!G || G.mao !== mao || G.fim || G.pend) return; const s = P[p]; s.r.gesto = null; s.r.sinal = m.s; s.r.t0 = performance.now() / 1000; }, 750);
  }
  function mandaSinal(s) {
    fechaRoda(); if (!G || G.fim || rel - sinal.ult < 2.4) return; sinal.ult = rel; if (S0) { S0.r.gesto = null; S0.r.sinal = s; S0.r.t0 = performance.now() / 1000; } const b = $("fazSinal"); b.innerHTML = emo(s); b.className = "on"; agenda(() => (b.className = ""), 1500);   // só eu vejo a minha carinha; os outros precisam estar olhando para o meu rosto
    if (!SINAIS) return; const viu = new Set(), f = forcaDe(daChave(CFG.trato[s])), tenho = G.maos[0].some((c) => c.r + c.s === CFG.trato[s]); for (let k = 0; k < 9; k++) agenda(() => { for (let p = 1; p < NJ; p++) if (vendo(p, 0)) viu.add(p); }, 120 + k * 100);
    agenda(() => { if (!G) return; if (viu.has(2)) { G.sabe.nos = Math.max(G.sabe.nos, tenho ? f : 0); if (!P[2].r.sinal) clipe(2, "aceita"); } if (viu.has(1) || viu.has(3)) G.sabe.eles = 12; }, 1080);   // a dupla responde com a cabeça; o rival que viu não entrega, só passa a jogar com mais cuidado
  }

  const X_ = '<svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>', H_ = (i) => `assets/ui/hud/${i}.webp`;
  const COR = { iniciante: "#8fa3b8", bronze: "#cd8a55", prata: "#c3cfdb", ouro: "#ffb000", platina: "#7fe0d4", diamante: "#7cc4ff" }, TAM = { s: [28, 33, 26, 14, 12, 6, 4, 3], m: [38, 46, 26, 14, 12, 7, 4, 3], l: [48, 57, 34, 18, 14, 9, 6, 4] };
  const NIVEL = { purpurina: "ouro-7", risquinho: "prata-4", jeff: "platina-3", lucia: "bronze-8", malandra: "ouro-2", malandro: "prata-9", espadilha: "bronze-5", zapinho: "ouro-5", rainha: "platina-6", rei: "ouro-9", zeca: "iniciante-8", mestre: "diamante-1", mestra: "platina-8", ivone: "prata-2", dama: "ouro-4", reicopas: "bronze-3", rayane: "prata-7", lanzinho: "iniciante-5", coringa: "diamante-1", taina: "platina-9" };
  function hexa(w, h, e = 0, t = .2) { const pts = [[.5, 0], [1, .25], [1, .75], [.5, 1], [0, .75], [0, .25]].map(([x, y]) => [e / 2 + x * (w - e), e / 2 + y * (h - e)]); return pts.map((p, i) => { const a = pts[(i + 5) % 6], b = pts[(i + 1) % 6], m = (q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t].map((n) => n.toFixed(2)).join(" "); return `${i ? "L" : "M"}${m(a)}Q${p.map((n) => n.toFixed(2)).join(" ")} ${m(b)}`; }).join("") + "Z"; }
  function avatar(q, tam = "s") {
    const [t, n] = (NIVEL[q] || "iniciante-1").split("-"), [w, h, pw, ph, fs, sobe, g, e] = TAM[tam], py = h - sobe, aw = w + 2 * g, ah = h + 2 * g, d = hexa(aw, ah, e);
    return `<span class="pav" style="width:${w}px;height:${py + ph}px"><svg class="anel" style="left:${-g}px;top:${-g}px" width="${aw}" height="${ah}" fill="none" stroke-width="${e}"><path d="${d}"/><path class="r" d="${d}" pathLength="100"/></svg><img class="hx" src="${rosto(q)}" alt="" style="width:${w}px;height:${h}px"><svg class="bd" width="${w}" height="${h}" fill="none" stroke="${COR[t]}" stroke-width="2"><path d="${hexa(w, h, 2)}"/></svg><span class="pl ${t}" style="left:${(w - pw) / 2}px;top:${py}px;width:${pw}px;height:${ph}px;font-size:${fs}px"><img src="assets/ui/hud/placa-${t}.svg" alt="">${t === "diamante" ? `<img class="cr" src="${H_("cristal")}" alt="">` : `<b>${n}</b>`}</span></span>`;
  }
  const emo = (s) => `<img class="emo" src="assets/ui/emojis/${s}.webp" alt="" draggable="false">`, btGlass = (id, t, c = "") => `<button class="bg ${c}" id="${id}" data-t>${t}</button>`;

  $("jogo").innerHTML = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="hexclip" clipPathUnits="objectBoundingBox"><path d="${hexa(1, 1)}"/></clipPath></defs></svg>
  <div id="lados"></div>
  <div id="hudTopo">
    <div class="placar"><button class="lado n" id="ladoNos" data-t aria-label="Ver quem está na mesa"><span class="avs" id="avNos"></span><span class="pts"><small id="rNos">Nós</small><b id="pNos">0</b></span></button>
      <div class="tempo" id="tempo" role="timer"><span><img src="${H_("timer")}" alt=""><b id="relo">00:20</b></span><small id="vezDe">Nova mão</small></div>
      <button class="lado e" id="ladoEles" data-t aria-label="Ver quem está na mesa"><span class="pts"><small id="rEles">Eles</small><b id="pEles">0</b></span><span class="avs" id="avEles"></span></button></div>
    <div class="info"><span class="game"><img src="${H_("truco")}" alt=""><b id="nomeT">Truco Mineiro</b><small id="vale">· mão vale 2</small></span>
      <span class="dir"><span class="rod" id="rod" aria-label="Rodadas"><i></i><i></i><i></i></span><button id="btMani" data-t aria-label="Ver as manilhas" aria-expanded="false"><span class="leqm"></span></button><span class="prize">${PREMIO ? `<img src="${H_("fichas")}" alt="Prêmio em fichas"><b>${PREMIO}</b>` : "<b>Treino</b>"}</span></span></div>
  </div>
  <div id="manilhas" hidden></div><div id="cartasDu" hidden></div>
  <div id="aviso" role="status"></div><div id="espelho" hidden><span>Como a mesa me vê</span></div>
  <div id="sel">${btGlass("btVira", "Virada", "s")}${btGlass("btJogar", "Jogar", "p")}</div>
  <div id="hudBaixo"><div id="eu"><span id="euAv"></span><span class="seg" hidden></span><span id="fazSinal"></span></div>
    <button class="bp" id="btMochila" data-t aria-label="Abrir a mochila" aria-expanded="false"><span><img src="assets/ui/mochila.webp" alt=""></span><b>13</b></button><button class="bp" id="btSinal" data-t aria-label="Fazer um sinal" aria-expanded="false"><span>${emo("zap")}</span></button>
    <button class="bg p l" id="btTruco" data-t disabled>Pedir truco</button></div>
  <button class="bg v" id="mais15" data-t hidden><img src="assets/ui/timebank.webp" alt="">Usar +15 s</button>
  <div id="painelM" data-t hidden role="dialog" aria-label="Mochila"></div><div id="roda" hidden></div><div id="chamada"></div>
  <nav id="navMesa">${[["nVoltar", "Voltar", ""], ["nChat", "Chat", "chat"], ["nMesa", "Mesa", "friends"], ["nVoz", "Voz", "microphone-off"], ["nAjustes", "Ajustes", "gear"]].map(([i, t, g]) => `<button id="${i}" data-t>${g ? `<img src="${H_(g)}" alt="">` : '<svg width="32" height="32" viewBox="-6 -6 32 32" fill="#dab682"><path d="M6.300 9.300a1 1 0 0 0 0 1.400l6 6a1 1 0 0 0 1.400-1.400L8.400 10l5.300-5.300a1 1 0 0 0-1.400-1.400l-6 6Z"/></svg>'}<span>${t}</span></button>`).join("")}</nav>
  <div id="menu" data-t hidden></div>`;
  for (const i of ["ui/timebank", "ui/consumiveis", "ui/hud/microphone", ...GESTOS.map((g) => "ui/emojis/" + g)]) new Image().src = `assets/${i}.webp`;
  const ITENS = { tb: 12, rake: 1, rakeOn: false };
  let avT = 0; function aviso(t, tipo = "", ms = 1800, img) { const a = $("aviso"); a.className = "on " + tipo; a.innerHTML = (img ? `<img src="${img}" alt="">` : "") + "<span></span>"; a.lastChild.textContent = t; avT = rel + ms / 1000; }
  function hud(quemFez) {
    if (!G) return; for (const [id, t] of [["pNos", 0], ["pEles", 1]]) { const e = $(id); if (e.textContent !== String(G.pts[t])) { e.textContent = G.pts[t]; if (quemFez === t) { e.classList.remove("mais"); void e.offsetWidth; e.classList.add("mais"); } } } $("rNos").textContent = NJ === 4 ? "Nós" : "Você"; $("rEles").textContent = NJ === 4 ? "Eles" : nome(1); $("nomeT").textContent = R.nome; $("vale").textContent = `· mão vale ${valor()}`; $("vale").classList.toggle("alta", G.vi > 0 || G.fixo !== null);
    [...$("rod").children].forEach((e, i) => (e.className = G.res[i] === 0 ? "a" : G.res[i] === 1 ? "b" : G.res[i] === "x" ? "x" : !G.fim && i === G.rod ? "v" : "")); const b = $("btTruco"), minha = G.vez === 0 && !G.pend && !G.fim && !G.espera; b.hidden = G.fixo !== null && !G.acabou; b.disabled = !((G.acabou && !APP) || (minha && podePedir(0))); b.textContent = G.acabou ? (APP ? "Fim de jogo" : "Jogar de novo") : G.vi === 0 ? "Pedir truco" : G.vi < 4 ? "Pedir " + GRITO[G.vi + 1].toLowerCase() : "Vale 12"; $("btSinal").hidden = NJ < 4; $("btMochila").querySelector("b").textContent = ITENS.tb + ITENS.rake; if (!$("painelM").hidden) pintaMochila();
  }
  function pintaMani(nova) {
    const m = $("manilhas"), pa = paulista(), k = pa && G && G.mani; $("jogo").classList.toggle("pau", pa); $("btMani").firstElementChild.innerHTML = (k ? [k, k, k] : pa ? ["", "", ""] : ["7", "A", "4"]).map((x) => `<i>${x}</i>`).join("");
    if (!pa) { m.className = ""; m.hidden = true; m.innerHTML = `<small>Manilhas, da mais forte para a mais fraca</small><div>${MANI.map(([c]) => cartinha(daChave(c))).join("")}</div>`; return; }
    m.hidden = false; const aberta = !!nova && gVira !== null; m.classList.toggle("on", aberta); if (!aberta) return;   // sem vira na mesa, o quadro espera a próxima
    m.innerHTML = `<div>${NAIPES.map((s, i) => cartinha({ r: k, s }).replace("<span ", `<span style="--i:${i}" `)).join("")}</div><small class="et">Manilha ${k}</small><small class="ord">Depois delas<b>${[...RANKS].reverse().filter((r) => r !== k).join(" ")}</b></small>`; void m.offsetWidth; m.classList.remove("nova"); void m.offsetWidth; m.classList.add("nova");
  }
  function fechaMani() { const m = $("manilhas"); if (paulista()) m.classList.remove("tudo"); else m.hidden = true; $("btMani").setAttribute("aria-expanded", "false"); }
  function abreMani() { const m = $("manilhas"), on = $("btMani").getAttribute("aria-expanded") !== "true"; if (paulista()) m.classList.toggle("tudo", on); else m.hidden = !on; $("btMani").setAttribute("aria-expanded", on); }
  function pintaMochila() {
    const pode = G && (G.vez === 0 || G.resp || G.decide === 0) && ITENS.tb > 0 && G.tb < 2, item = (img, n, q, tx, fim) => `<div class="it"><img src="assets/ui/${img}.webp" alt=""><span><b>${n}${q ? ` <em>${q}</em>` : ""}</b><small>${tx}</small></span>${fim}</div>`;
    $("painelM").innerHTML = `<h2><img src="assets/ui/mochila.webp" alt="">Mochila</h2><small class="sec">Pra usar agora</small>${item("timebank", "Timebank", "x" + ITENS.tb, G && G.tb > 1 ? "Já usou 2 nesta rodada" : "+15 s na sua jogada", `<button class="bg v xs" id="iTb"${pode ? "" : " disabled"}>Usar</button>`)}
      <button class="it au" id="iAu" role="switch" aria-checked="${CFG.auto}"><span><b>Timebank automático</b><small>Entra sozinho quando seu tempo acaba</small></span><i class="sw"></i></button>${ITENS.rakeOn ? '<small class="sec">Ativos</small>' : ""}${item("consumiveis", "Rakeback +5%", ITENS.rakeOn ? "" : "x" + ITENS.rake, "Vale para esta mesa", ITENS.rakeOn ? '<span class="tag">ativo</span>' : '<button class="bg v xs" id="iRk">Usar</button>')}`;
    $("iTb").onclick = () => usaTempo(); if ($("iRk")) $("iRk").onclick = () => { ITENS.rake--; ITENS.rakeOn = true; hud(); }; $("iAu").onclick = () => { CFG.auto = !CFG.auto; guarda(); pintaMochila(); };
  }
  function mochila(abre = $("painelM").hidden) { fechaRoda(); $("painelM").hidden = !abre; $("btMochila").setAttribute("aria-expanded", abre); if (abre) { escolhe(null); fechaMani(); pintaMochila(); } }
  function usaTempo(sozinho) { if (!G || !(G.vez === 0 || G.resp || G.decide === 0) || ITENS.tb < 1 || G.tb > 1) return; ITENS.tb--; G.tb++; G.prazo += 15; G.total = Math.max(G.total, G.prazo - rel); mochila(false); aviso(sozinho ? "Timebank entrou sozinho: +15 s" : "+15 s para você", "ok", 1600); hud(); }
  const RT = 132, RR = 132, Ri = 40, RC = 86, pol = (r, a) => [RT + r * Math.cos(a * D2R), RT + r * Math.sin(a * D2R)].map((x) => x.toFixed(1)).join(" ");
  function abreRoda() {
    if (NJ < 4 || !G || G.fim || G.pend || G.decide >= 0) { if (G) aviso("Espere a mão começar", "", 1500); return; } if (rel - sinal.ult < 2.4) return; mochila(false); escolhe(null); fechaMani(); sinal.aberta = true; sinal.t0 = rel; sinal.sel = null;
    $("roda").innerHTML = `<i class="som"></i><i class="vidro"></i><i class="luz"></i><i class="fio"></i><i class="aro"></i><svg class="disco" viewBox="0 0 ${2 * RT} ${2 * RT}">${GESTOS.map((s, i) => { const a = -90 + i * 90; return `<path data-s="${s}" role="button" aria-label="${DIZ[s]}" d="M${pol(RR, a - 45)}A${RR} ${RR} 0 0 1 ${pol(RR, a + 45)}L${pol(Ri, a + 45)}A${Ri} ${Ri} 0 0 0 ${pol(Ri, a - 45)}Z"/>`; }).join("")}</svg>${GESTOS.map((s, i) => { const a = (-90 + i * 90) * D2R; return `<div class="g" data-g="${s}" style="left:${RT + RC * Math.cos(a)}px;top:${RT + RC * Math.sin(a)}px;--i:${i}">${emo(s)}</div>`; }).join("")}<button class="meio" id="rFecha" data-t aria-label="Fechar">${X_}</button>`;
    roda0 = null; $("roda").hidden = false; $("btSinal").setAttribute("aria-expanded", "true"); $("rFecha").onclick = fechaRoda; for (const e of $("roda").querySelectorAll("path")) { e.onpointerenter = e.onpointerdown = () => marcaRoda(e.dataset.s); e.onpointerleave = () => marcaRoda(null); e.onclick = () => mandaSinal(e.dataset.s); }
  }
  let roda0 = null;
  function marcaRoda(s) {
    if (sinal.sel === s) return; sinal.sel = s; for (const e of $("roda").querySelectorAll("[data-g]")) e.classList.toggle("sel", e.dataset.g === s); const l = $("roda").querySelector(".luz"); if (!l) return; l.classList.toggle("on", !!s); if (!s) return;
    const a = GESTOS.indexOf(s) * 90; if (roda0 === null) { l.style.transition = "opacity .16s"; roda0 = a; l.style.rotate = a + "deg"; void l.offsetWidth; l.style.transition = ""; } else { roda0 += ((a - roda0) % 360 + 540) % 360 - 180; l.style.rotate = roda0 + "deg"; } if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}   // a luz sempre vai pelo caminho mais curto
  }
  function fechaRoda() { sinal.aberta = false; const r = $("roda"); if (r) r.hidden = true; const b = $("btSinal"); if (b) b.setAttribute("aria-expanded", "false"); }
  $("btSinal").onclick = () => { audio(); sinal.aberta ? fechaRoda() : abreRoda(); };
  const GRITO3 = montaGrito(C); let focoG = 1;
  const caixaG = (lado) => ({ larg: innerWidth - 40, alt: clamp(innerHeight * (innerWidth < innerHeight ? .142 : .18), 72, 190), topo: $("hudTopo").getBoundingClientRect().bottom + (paulista() && innerWidth < innerHeight ? 96 : 72), lado });
  const CACHO = { ivone: .11 };   // o cabelo da Ivone é largo e vem para a frente: na tela ele sobe mais que a cabeça
  const altoCab = new Map(); function altoDe(X) { if (altoCab.has(X)) return altoCab.get(X); let y = -9, c = 0; X.B.raiz.traverse((o) => { if (!o.isSkinnedMesh) return; const i = o.skeleton.bones.indexOf(X.cabB); if (i < 0) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const m = o.skeleton.boneInverses[i].clone().invert(), b = o.geometry.boundingBox.clone().applyMatrix4(o.bindMatrix); if (b.max.y > y) { y = b.max.y; c = m.elements[13]; } }); const a = (clamp(y - c, .16, .5) || .25) + (CACHO[(P.find((s) => s.X === X) || {}).quem] || 0); altoCab.set(X, a); return a; }
  const cabG = (q) => () => P[q] && P[q].X && P[q].X.cabB ? P[q].X.cabB.getWorldPosition(V()).add(V(0, altoDe(P[q].X), 0)) : V(0, 1.4, 0);
  function casca(tom, p, quem, val, palavra, resto = "") { const q = p || focoG; $("chamada").innerHTML = `<div class="call t${tom}"><div class="quem">${avatar(P[p].quem, "s")}<b>${quem.replace(" pediu", " <u>pediu</u>")}</b><em>${val}</em></div>${resto}</div>`; GRITO3.mostra(palavra, tom, cabG(q), caixaG(NJ === 4 && q === 3 ? 1 : -1)); return $("chamada").firstChild; }
  function chamada(p, idx, r) {
    const euRespondo = r === 0; focoG = p || r; const c = casca(idx, p, p === 0 ? "Você pediu" : nome(p) + " pediu", `vale ${R.vale[idx]}`, GRITO[idx].toUpperCase() + "!", euRespondo ? `<div class="resp"><i class="tempo"><i></i></i>${idx < 4 ? `<button class="bg s l mais" data-t id="cSobe">Pedir ${GRITO[idx + 1].toLowerCase()}</button>` : ""}<button class="bg s l" data-t id="cCorre">Correr</button><button class="bg p l" data-t id="cOk">Aceitar</button></div>` : `<span class="esp">Esperando ${nome(r)} responder</span>`);
    if (euRespondo) { const f = (o) => () => { if (!G || !G.resp) return; c.querySelector(".resp").remove(); responde(o, 0); }; $("cCorre").onclick = f("corre"); $("cOk").onclick = f("aceita"); if ($("cSobe")) $("cSobe").onclick = f("sobe"); }
  }
  async function resposta(tipo, r, pts, ganha) { if (r === 0) olhaAgora(focoG, 0, 1.6); if (tipo !== "acc") GRITO3.sai("cai"); casca(tipo === "acc" ? Math.max(1, G.vi) : "run", r, r === 0 ? "Você" : nome(r), tipo === "acc" ? `${paulista() ? "" : "a mão "}vale ${pts}` : `${ganha === 0 ? NJ === 4 ? "nós" : "você" : NJ === 4 ? "eles" : nome(1)} +${pts}`, tipo === "acc" ? "ACEITOU!" : "CORREU"); await wait(T_RESP); }
  function saiChamada(cai) { const c = $("chamada").firstChild, v = $("vale").getBoundingClientRect(); GRITO3.sai(cai ? "cai" : "voa", [v.left + v.width / 2, v.top + v.height / 2]); if (c) { c.classList.add("sai"); setTimeout(() => c.remove(), 280); } if (!cai) setTimeout(() => { const e = $("vale"); e.classList.remove("chega"); void e.offsetWidth; e.classList.add("chega"); }, 260); }
  function fechaTudo() { fechaRoda(); mochila(false); fechaMani(); $("menu").hidden = true; escolhe(null); }
  function folha(titulo, html) { fechaTudo(); $("menu").innerHTML = `<div class="cx" role="dialog" aria-label="${titulo}"><h2>${titulo}<button id="mX" aria-label="Fechar">${X_}</button></h2>${html}</div>`; $("menu").hidden = false; const fecha = () => { $("menu").hidden = true; guarda(); }; $("mX").onclick = fecha; $("menu").onclick = (e) => { if (e.target === $("menu")) $("mX").onclick(); }; return fecha; }
  const linha = (id, l, d) => `<button class="li" id="${id}"><span>${l}<small>${d}</small></span></button>`, chave = (id, l, d, on) => `<button class="li" id="${id}" role="switch" aria-checked="${on}"><span>${l}<small>${d}</small></span><i class="sw"></i></button>`;
  function voltar() { if (APP) { fechaTudo(); APP("sair"); return; } const f = folha("Sair da mesa?", `<p>Se sair agora, ${NJ === 4 ? "a sua dupla perde" : "você perde"} a partida.</p><button class="bg p l" id="mFica">Continuar jogando</button><button class="bg s l" id="mSai">Sair da mesa</button>`); $("mFica").onclick = f; $("mSai").onclick = () => { f(); aviso("Você está vendo só a mesa. Volte pelo Coringa Games", "", 2400); }; }
  function mesa() {
    if (APP) { fechaTudo(); APP("mesa"); return; } const l = NJ === 4 ? [[0, "Você"], [2, "Sua dupla"], [1, "Adversário, à direita"], [3, "Adversária, à esquerda"]] : [[0, "Você"], [1, "Adversário"]];
    const f = folha("Quem está na mesa", `${l.map(([p, t]) => `<div class="li gente"><span>${avatar(P[p].quem, "m")}</span><span>${PESSOAS[P[p].quem].nome}<small>${t}</small></span></div>`).join("")}<button class="bg p l" id="mOk">Voltar para a partida</button>`); $("mOk").onclick = f;
  }
  function ajustes() {
    folha("Ajustes", `${chave("mSom", "Som", "Vozes e cartas", !CFG.mudo)}${chave("mGiro", "Olhar girando o celular", "Sua cabeça vira junto, e a mesa vê", CFG.giro)}${chave("mEsp", "Espelho", "Mostra como a mesa vê você", CFG.espelho)}${chave("mLad", "Avatares na mesa", NJ === 4 ? "Sua dupla em cima e os adversários dos lados" : "O adversário em cima", CFG.avs)}`);
    const liga = (e, v) => e.currentTarget.setAttribute("aria-checked", v); $("mSom").onclick = (e) => { CFG.mudo = !CFG.mudo; liga(e, !CFG.mudo); }; $("mGiro").onclick = async (e) => { const b = e.currentTarget; await ligaGiro(!CFG.giro); b.setAttribute("aria-checked", CFG.giro); }; $("mEsp").onclick = (e) => { CFG.espelho = !CFG.espelho; liga(e, CFG.espelho); espelho(); }; $("mLad").onclick = (e) => { CFG.avs = !CFG.avs; liga(e, CFG.avs); montaAvatares(); };
  }

  const slot = (p) => `<span class="slot" data-av="${p}">${avatar(P[p].quem, "s")}</span>`;
  function montaAvatares() {
    $("avNos").innerHTML = (NJ === 4 ? [0, 2] : [0]).map(slot).join(""); $("avEles").innerHTML = (NJ === 4 ? [3, 1] : [1]).map(slot).join(""); $("euAv").innerHTML = avatar(EU, "l"); $("euAv").dataset.av = 0;
    $("lados").innerHTML = CFG.avs ? (NJ === 4 ? [[2, "c"], [3, "e"], [1, "d"]] : [[1, "c"]]).map(([p, l]) => `<div class="lat ${l}" data-av="${p}">${avatar(P[p].quem, "m")}<small>${nome(p)}</small></div>`).join("") : "";
    P.aneis = Array.from({ length: NJ }, (_, p) => [...document.querySelectorAll(`#jogo [data-av="${p}"]`)].filter((e) => !e.closest("#menu")).map((e) => ({ e, r: e.querySelector(".r") })));
  }
  const vezDe = () => !G ? -1 : G.decide >= 0 ? G.decide : G.pend ? (G.pend.r || (G.resp ? 0 : -1)) : G.fim || G.espera ? -1 : G.vez;
  const curto = (t, p) => t.length > 16 ? nome(p) : t;   // nome comprido não empurra o placar: o aro aceso já diz de quem é a vez
  function passaTela() {
    const v = vezDe(), minha = v === 0, seg = v < 0 ? 0 : Math.max(0, G.prazo - rel), k = v < 0 ? 0 : clamp(seg / G.total, 0, 1), W = cv.clientWidth, H = cv.clientHeight;
    for (let p = 0; p < NJ; p++) for (const { e, r } of P.aneis[p]) { const on = p === v, c = `${on} ${on && seg <= 5}`; if (e.dataset.c !== c) { e.dataset.c = c; e.classList.toggle("vez", on); e.classList.toggle("fim", on && seg <= 5); } if (on) r.style.strokeDashoffset = (100 - k * 100).toFixed(1); }
    const tx = v < 0 ? (G && G.fim ? (Math.max(...G.pts) >= 12 ? "Fim de jogo" : "Nova mão") : G && G.pend ? curto(`${nome(G.pend.p)} pediu`, G.pend.p) : G && G.espera ? `Vale ${valor()}` : "") : G.decide >= 0 ? (minha ? "Você decide" : curto(`${nome(v)} decide`, v)) : G.pend ? (minha ? "Sua resposta" : curto(`${nome(v)} responde`, v)) : minha ? "Sua vez" : curto(`Vez de ${nome(v)}`, v), rl = "00:" + String(Math.ceil(v < 0 ? 20 : Math.min(59, seg))).padStart(2, "0"); if (tx && $("vezDe").textContent !== tx) $("vezDe").textContent = tx; $("jogo").classList.toggle("perto", !!(G && G.pend) || !!$("chamada").firstChild); if ($("relo").textContent !== rl) $("relo").textContent = rl; $("tempo").className = "tempo" + (minha ? " eu" : "") + (minha && seg <= 5 ? " fim" : "");
    const sg = $("eu").querySelector(".seg"); sg.hidden = !(minha && seg <= 10); if (!sg.hidden) { const s = Math.ceil(seg) + "s"; if (sg.textContent !== s) sg.textContent = s; } $("mais15").hidden = !(minha && seg <= 10 && ITENS.tb > 0 && G.tb < 2 && $("painelM").hidden && !sinal.aberta); if (G && (G.resp || G.decide === 0)) { const b = document.querySelector(".resp .tempo i"); if (b) { b.style.transform = `scaleX(${k.toFixed(3)})`; b.className = seg <= 5 ? "fim" : ""; } }
    if (minha && seg <= 3 && CFG.auto && ITENS.tb > 0 && G.tb < 2) usaTempo(true); else if (minha && seg <= 0) { if (G.resp) { aviso("Tempo esgotado: você correu", "", 1800); responde("corre", 0); } else if (G.decide === 0) { aviso("Tempo esgotado: você correu", "", 1800); if (G.responde) G.responde(); } else { aviso("Tempo esgotado: joguei a menor carta por você", "", 2200); const i = G.cega ? 0 : G.maos[0].reduce((a, c, j, l) => forcaDe(c) < forcaDe(l[a]) ? j : a, 0); joga(0, i, false); } }
    if (rel > avT) $("aviso").classList.remove("on");
    if (escolhida) { const q = escolhida.localToWorld(V(CW / 2 + .006, -.004, 0)).project(camera), sx = clamp((q.x * .5 + .5) * W + 8, 8, W - 116), sy = (-q.y * .5 + .5) * H; $("sel").style.left = sx + "px"; $("sel").style.top = sy + "px"; }
  }

  let giroOuve = null, giroBase = null;
  async function ligaGiro(sim) {
    if (giroOuve) { removeEventListener("deviceorientation", giroOuve); giroOuve = null; } CFG.giro = false; giroBase = null; OLHAR.gy = OLHAR.gp = 0; if (!sim) return; const falta = () => aviso("Este navegador não liberou o sensor. Arraste a tela para olhar", "", 3200);
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== "granted") { falta(); return; } } catch (e) { falta(); return; } const e0 = new THREE.Euler(), q = Q(), q1 = Q().set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), q2 = Q(); let veio = false;
    giroOuve = (e) => { if (e.beta === null) return; veio = true; const or = ((screen.orientation && screen.orientation.angle) || 0) * D2R; e0.set(e.beta * D2R, e.alpha * D2R, -e.gamma * D2R, "YXZ"); q.setFromEuler(e0).multiply(q1).multiply(q2.setFromAxisAngle(Z, -or)); const f = V(0, 0, -1).applyQuaternion(q), y = Math.atan2(-f.x, -f.z), p = Math.asin(clamp(f.y, -1, 1)); if (!giroBase) giroBase = { y, p }; const d = Math.atan2(Math.sin(y - giroBase.y), Math.cos(y - giroBase.y)); OLHAR.gy = clamp(d, -1.3, 1.3); OLHAR.gp = clamp(p - giroBase.p, -.5, .7); };
    addEventListener("deviceorientation", giroOuve); CFG.giro = true; setTimeout(() => { if (!veio && giroOuve) { ligaGiro(false); falta(); const b = $("mGiro"); if (b) b.setAttribute("aria-checked", false); } }, 1200);
  }
  async function espelho() { const e = $("espelho"); if (!CFG.espelho) { if (S0) { C.tiraLado(S0); S0 = null; } e.hidden = true; return; } aviso("Chamando seu personagem…", "", 9e3); const X = await C.preparaPessoa(EU, 4); if (!CFG.espelho || !ligado) return; S0 = C.sentaLado(EU, X, Math.PI, true); S0.X.leque.visible = true; S0.r.mira = () => ({ p: camera.position.clone().addScaledVector(V(0, 0, -1).applyQuaternion(camera.quaternion), 3), qual: "outro", peso: .92 }); const w = innerWidth < 900 ? 112 : 200; e.style.width = w + "px"; e.style.height = w * 1.2 + "px"; e.hidden = false; aviso("Arraste a tela: sua cabeça vira junto", "ok", 2600); }
  const camE = new THREE.PerspectiveCamera(30, 1 / 1.2, .05, 60);
  function desenhaEspelho(renderer, esconde) { if (!S0 || $("espelho").hidden) return; const r = $("espelho").getBoundingClientRect(), H = cv.clientHeight, a = S0.X.cabB.getWorldPosition(V()); camE.position.set(0, a.y + .04, C.F.mesa.assento * .55); camE.lookAt(0, a.y - .02, a.z); camE.updateMatrixWorld(); esconde(true); S0.X.B.raiz.visible = true; renderer.setScissorTest(true); renderer.setViewport(r.left, H - r.bottom, r.width, r.height); renderer.setScissor(r.left, H - r.bottom, r.width, r.height); renderer.render(scene, camE); S0.X.B.raiz.visible = false; esconde(false); }

  const minhaVez = () => ligado && G && G.vez === 0 && !G.pend && !G.fim && !G.espera, rc = new THREE.Raycaster(), nd = new THREE.Vector2(); let tq = null;
  const raio = (e) => { const r = cv.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); rc.setFromCamera(nd, camera); return rc; };
  const cartaEm = (e) => { const h = raio(e).intersectObjects(P[0].cartas.map((c) => c.g.userData.frente), false)[0]; return h ? P[0].cartas.find((c) => c.g.userData.frente === h.object) : null; };
  function escolhe(g) { escolhida = g; $("sel").classList.toggle("on", !!g); $("btVira").hidden = !(g && podeVirar()); if (g) sfx("card-slide-4", .2); }
  const jogaG = (g, cob) => { const i = G.maos[0].findIndex((c) => c.g === g); if (i >= 0) joga(0, i, cob); };
  const toque = {
    baixa(e) { if (sinal.aberta) { fechaRoda(); return true; } if (!P[0]) return false; if ($("btMani").getAttribute("aria-expanded") === "true") fechaMani(); if (!$("painelM").hidden) mochila(false); const c = P[0].cartas.length ? cartaEm(e) : null; if (!c) { if (escolhida) escolhe(null); return false; } audio(); tq = { c, x: e.clientX, y: e.clientY, id: e.pointerId, arr: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} return true; },
    move(e) { if (!tq || e.pointerId !== tq.id) return false; if (!tq.arr && minhaVez() && Math.hypot(e.clientX - tq.x, e.clientY - tq.y) > 14) { tq.arr = true; if (G.limpa) G.limpa(); escolhe(null); const g = tq.c.g; scene.attach(g); g.userData.anel.visible = false; ARR.c = { g, a: 0, estado: "arrasta" }; ARR.alvo.copy(g.position); MAO.estado = "arrasta"; sfx("card-slide-2", .35); }
      if (tq.arr) { const r = raio(e).ray, t = (C.TOPO + .05 - r.origin.y) / r.direction.y; if (t > 0) { const p = r.origin.clone().addScaledVector(r.direction, t); ARR.alvo.set(clamp(p.x, -.34, .34), p.y, clamp(p.z, -.42, .12)); } } return true; },
    solta(e) { if (!tq || e.pointerId !== tq.id) return false; const t = tq; tq = null; if (t.arr) { const g = t.c.g; if (minhaVez() && ARR.alvo.z > -.33) { const i = G.maos[0].indexOf(t.c); joga(0, i, false, true); } else { ARR.c = null; MAO.estado = "descanso"; voa(g, t.c.slot, .25, .03); } return true; }
      if (!minhaVez()) { if (G && !G.fim) aviso(G.vez > 0 ? `Vez de ${nome(G.vez)}` : "Espere a sua vez", "", 1100); return true; } if (t.c.g === escolhida) { const g = escolhida; escolhe(null); jogaG(g, false); } else escolhe(t.c.g); return true; },
  };
  $("btJogar").onclick = () => { const g = escolhida; if (g && minhaVez()) { escolhe(null); jogaG(g, false); } }; $("btVira").onclick = () => { const g = escolhida; if (g && minhaVez()) { escolhe(null); jogaG(g, true); } };
  $("btTruco").onclick = () => { audio(); if (G && G.acabou) novaPartida(); else if (minhaVez() && podePedir(0)) pede(0); }; $("btMochila").onclick = () => { audio(); mochila(); }; $("mais15").onclick = () => usaTempo(); for (const [i, f] of [["nVoltar", voltar], ["nMesa", mesa], ["nAjustes", ajustes], ["ladoNos", mesa], ["ladoEles", mesa]]) $(i).onclick = () => { audio(); f(); }; $("nChat").onclick = () => { if (APP) { fechaTudo(); APP("chat"); } else aviso("O chat abre pelo Coringa Games", "", 2400); }; $("nVoz").onclick = () => { poeVoz(!CFG.voz); if (APP) APP("voz", { on: CFG.voz }); }; $("btMani").onclick = abreMani;
  addEventListener("keydown", (e) => { if (!ligado || e.target.closest("select,button,input")) return; const k = e.key.toLowerCase(); if (k === "s") sinal.aberta ? fechaRoda() : abreRoda(); else if (k === "escape") fechaTudo(); else if (sinal.aberta && "1234".includes(k)) mandaSinal(GESTOS[+k - 1]); else if (k === "t") $("btTruco").click(); else if (k === "m") mochila(); });

  async function entra() {
    ligado = false; limpaTudo(); NJ = CFG.modo === "2x2" ? 4 : 2; GIRO = NJ === 4 ? [0, -Math.PI / 2, 0, Math.PI / 2] : [0, 0]; const quem = NJ === 4 ? [EU, CFG.dir, CFG.dupla, CFG.esq] : [EU, CFG.adv], frente = NJ === 4 ? 2 : 1, falta = quem.slice(1).filter((p) => !C.pronto(p)); const eu = ++entradas, chama = () => { if (!ligado && eu === entradas && falta.length) aviso(`Chamando ${falta.map((p) => PESSOAS[p].nome).join(" e ")} para a mesa…`, "", 6e4); }; if (!$("carga")) chama(); else C.aberta.then(() => setTimeout(chama, 60));      // só aparece se a mesa abriu antes de todo mundo chegar
    const X = []; await Promise.all(quem.map(async (p, i) => { if (i) { X[i] = await C.preparaPessoa(p, i !== frente && Math.min(innerWidth, innerHeight) < 600 ? 2 : 1); if (i !== frente) C.passoFeito(); } })); if (eu !== entradas) return; C.poeModo("jogo"); C.senta(quem[frente], X[frente]); meusSlots = meusSlots || C.slots(C.leque);
    P = quem.map((q, p) => ({ p, quem: q, cartas: [], slots: p ? X[p].slots : meusSlots, desce: 0, olhar: { alvo: "mesa", ate: 0 } })); for (let p = 1; p < NJ; p++) { const s = p === frente ? { quem: quem[p], X: X[p], r: C.R0() } : C.sentaLado(quem[p], X[p], GIRO[p]); Object.assign(P[p], { X: s.X, r: s.r, s, pinca: X[p].B.raiz.getObjectByName("PINCA") }); s.r.mira = miraDe(p); s.r.pesc = X[p].B.raiz.getObjectByName("mixamorigNeck"); s.r.qdir = null; for (const sl of X[p].slots) sl.children[0].visible = false; X[p].leque.visible = false; s.X.B.depois = () => abaixaMao(P[p]); if (s.X.B.encaixe) { s.X.B.encaixe.lado = undefined; s.X.B.encaixe.jogo = true; for (const sl of X[p].slots) sl.children[0].position.y = 0; } }
    if (!monte) montaMonte(); monte.visible = true; montaAvatares(); if (!quente) { quente = true; ABERTURA.marca("sentados"); await Promise.race([GRITO3.aquece(), new Promise((o) => setTimeout(o, 1500))]).catch((e) => console.error(e)); } C.medeLivre(); await C.mostraMesa(); if (eu !== entradas) return; ligado = true; if (APP) APP("pronta"); avT = 0; if (CFG.espelho) espelho(); novaPartida();
  }
  let meusSlots = null, quente = false, entradas = 0;
  function limpaTudo() { if (P.length) { limpaMesa(); fechaTudo(); } for (const s of P) if (s.X) { s.r.mira = null; s.r.pesc = null; s.X.leque.visible = true; s.X.B.depois = null; if (s.X.B.encaixe) { s.X.B.encaixe.jogo = false; s.X.B.encaixe.slot = s.X.slots[2]; } for (const sl of s.X.slots) sl.children[0].visible = true; } C.limpaLados(); S0 = null; $("espelho").hidden = true; if (monte) monte.visible = false; P = []; G = null; AUTO.yaw = AUTO.pitch = AUTO.fov = 0; OLHAR.gy = OLHAR.gp = 0; }
  function passo(dt) {
    if (!ligado) return; if (!$("menu").hidden) dt = 0; if (C.TESTE && C.TESTE.vel) dt *= C.TESTE.vel; rel += dt; passaTarefas(); for (let i = anda.l.length - 1; i >= 0; i--) if (anda.l[i]()) anda.l.splice(i, 1);
    for (let p = 1; p < NJ; p++) escolheOlhar(p); for (let p = 0; p < NJ; p++) arrumaLeque(p, dt); passaVoos(dt); passaBrilho(dt); if (ARR.c) ARR.c.g.scale.lerp(_s.setScalar(1.3), 1 - Math.exp(-dt * 8));
    if (QUER.segue && P[QUER.segue] && P[QUER.segue].X) { const h = cabecaDe(QUER.segue); QUER.yaw = Math.atan2(h.x - C.F.cam[0], h.z - C.F.cam[2]); }
    const k = 1 - Math.exp(-dt * QUER.k); AUTO.yaw += (QUER.yaw - AUTO.yaw) * k; AUTO.pitch += (QUER.pitch - AUTO.pitch) * k; AUTO.fov = QUER.fov;
    const f = V(0, 0, -1).applyQuaternion(camera.quaternion), y = Math.atan2(f.x, f.z), meia = Math.atan(Math.tan(camera.fov * D2R / 2) * camera.aspect); let perto = 0; for (const s of LADOS) { if (s.so) continue; const [x, z] = gira(0, C.F.mesa.assento, s.giro), d = Math.atan2(x - camera.position.x, z - camera.position.z) - y, a = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); s.visivel = a < meia + .42; if (a < .4) perto = s.giro; } C.LUZ.giro = perto; passaArma(); GRITO3.passo(dt); passaTela();
  }
  return { entra, passo, toque, desenhaEspelho, CFG, limpaTudo, get G() { return G; }, get P() { return P; }, get S0() { return S0; }, vendo, pede, joga, novaPartida, cartaEm, alto: (p) => altoDe(P[p].X), abreRoda, mandaSinal, mochila, mesa, ajustes, voltar, montaAvatares, hud, usaTempo, olhaAgora, tarefas, get ligado() { return ligado; }, set prazo(s) { G.prazo = rel + s; }, sai() { ligado = false; limpaTudo(); } };
}
