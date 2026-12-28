/* Coringa Games · Truco 3D: a mesa da família (truco3d/) dentro do app.
   Na fila do Truco a pessoa escolhe entre Truco 2D (js/games.js) e Truco 3D. No 3D ela é a Tainá, com o Coringa de dupla, contra Jeff e Lúcia, na Arena Coringa.
   O jogo roda num iframe em tela cheia: começa a baixar assim que a pessoa escolhe (escondido, atrás da fila) e só abre quando a contagem acaba.
   Conversa por postMessage: o jogo manda {source:'truco3d', type:'ouvindo'|'pronta'|'mesa'|'chat'|'sair'|'voz'|'result', placar, rodada};
   o app manda {type:'abre'|'fala'|'voz'} e cuida de saldo, chat, mesa, saída, resultado, treino, sala e torneio.
   A pasta truco3d/ é gerada: App/truco3d/claude-jogo/scripts/marca/coringa.py (não editar à mão). */
'use strict';
const T3 = {pick: null, on: false, tid: '', w: null, url: '', ouve: false, pronta: false, feito: false, espera: null, placar: [0, 0], rodada: 0, timer: 0, can: null};
const T3_V = 'coringa-12281800';
const T3_ME = ['coringa', 'ela'], T3_DUPLA = ['Coringa', 'coringa', 'ele'], T3_JEFF = ['Jeff', 'assalto', 'ele'], T3_LUCIA = ['Lúcia', 'assalto', 'ela'];
const t3One = () => ST.trucoMode === '1x1';
// aparelho sem WebGL 2 joga no 2D: o cartão do 3D aparece desligado e diz por quê
function t3Can() {
  if (T3.can === null) { try { const g = document.createElement('canvas').getContext('webgl2'); T3.can = !!g; const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { T3.can = false; } }
  return T3.can;
}

/* ---------- a escolha, na tela de carregamento ---------- */
function t3Cards() {
  const can = t3Can(), it = [['2d', 'Truco 2D', 'Mesa clássica'], ['3d', 'Truco 3D', can ? 'Arena Coringa' : 'Não abre neste aparelho']];
  return `<div class="vw" id="qVer" role="radiogroup" aria-label="Como você quer jogar">${it.map(([k, t, s]) => `<button class="vw-c ${T3.pick === k ? 'on' : ''}" role="radio" aria-checked="${T3.pick === k}" data-v="${k}" data-a="t3Pick:${k}" ${k === '3d' && !can ? 'disabled' : ''}><span class="im"><img src="assets/photo/truco-${k}.webp?v=${T3_V}" alt=""></span><span class="tx"><b>${t}</b><small>${s}</small></span><i class="ck">${svg('i-check')}</i></button>`).join('')}</div>`;
}
const t3Info = () => T3.pick === '3d' ? (t3One() ? 'Você é a Tainá, contra o Jeff. Vence quem fizer 12 pontos.' : 'Você é a Tainá, com o Coringa de dupla, contra Jeff e Lúcia. Vence quem fizer 12 pontos.') : queueRules();
const t3Slots = people => T3.pick !== '3d' ? people : t3One() ? [['Você', ...T3_ME], T3_JEFF] : [['Você', ...T3_ME], T3_DUPLA, T3_JEFF, T3_LUCIA];
// a fila acabou e ainda falta escolher: a contagem espera o toque
const t3Wait = () => T3.pick ? Promise.resolve() : new Promise(ok => { T3.espera = ok; const v = $('#qVer'); if (v) v.classList.add('pede'); });
ACT.t3Pick = k => {
  if (T3.on || (k === '3d' && !t3Can())) return;
  T3.pick = k; const v = $('#qVer') || $('#qHold #qVer');
  if (v) { v.classList.remove('pede'); v.querySelectorAll('.vw-c').forEach(b => { const on = b.dataset.v === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }
  const p = $('#qBody .qinfo'); if (p && !p.dataset.fixo) p.textContent = t3Info();
  if (k === '3d') t3Load(); else t3Drop();
  const go = T3.espera; T3.espera = null; if (go) go();
};
// partida sem fila (sala, link direto): a mesma escolha, numa folha
function t3Ask(tid) {
  T3.pick = null; t3Drop();
  openSheet(`<div class="mmq"><span class="mm-ic">${ic(GAME_ICON.truco)}</span><div class="mm-tt"><b>Como você quer jogar?</b><small>${matchLabel()} · ${/^Sala/.test(tid) ? '' : 'mesa '}${esc(tid)}</small></div>${t3Cards()}<div class="mm-body" id="qBody"></div></div>`, {dismiss: false, cls: 'mm'});
  t3Wait().then(() => setTimeout(() => { if (T3.pick) { $('#sheet').innerHTML = ''; startTruco(tid); } }, 350));
}
function startTruco(tid) {
  const k = T3.pick; if (!k) return t3Ask(tid);
  T3.pick = null; if (k === '3d' && t3Can()) startTruco3d(tid); else { t3Drop(); startMatch(tid); }
}
GAME_START.truco = startTruco;

/* ---------- o jogo ---------- */
// tamanho e formato que a mesa vai ter quando abrir (no computador o miolo só alarga na hora da partida)
function t3Box() {
  const a = DK.on ? $('.stage-wrap') : $('#app'), m = DK.on ? t3Gap() * 2 : 0;
  return [Math.max(320, Math.round(a.clientWidth - m)), Math.max(320, Math.round(a.clientHeight - m))];
}
const t3Gap = () => window.innerHeight <= 900 ? 16 : 32;
function t3Load() {
  const [w, h] = t3Box(), pr = ST.tourney ? ST.tourney.prize : prizeOf(ST.stake);
  const q = new URLSearchParams({v: T3_V, espera: '', truco: ST.variant === 'Paulista' ? 'paulista' : 'mineiro', modo: ST.trucoMode, forma: w > h ? 'deitado' : 'em-pe', premio: Number(pr).toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})});
  if (ST.training || (ST.room && ST.room.free)) q.set('treino', '');
  const url = `truco3d/index.html?${q}`;
  if (T3.w && T3.url === url) return;
  t3Drop(); T3.url = url;
  const s = document.createElement('section'); s.className = 'scr t3-scr espera'; s.id = 't3Wrap'; s.style.width = w + 'px'; s.style.height = h + 'px';
  s.innerHTML = `<iframe id="t3Frame" title="Truco 3D · Arena Coringa" allow="autoplay; fullscreen" src="${esc(url)}"></iframe>`;
  T3.w = s; $('#app').appendChild(s);
}
function t3Drop() { clearTimeout(T3.timer); if (T3.w) T3.w.remove(); Object.assign(T3, {w: null, url: '', ouve: false, pronta: false, on: false}); }
const t3Send = d => { const f = $('#t3Frame'); if (f && f.contentWindow) f.contentWindow.postMessage(d, location.origin); };
function startTruco3d(tid) {
  t3Load();
  Object.assign(T3, {on: true, tid, feito: false, placar: [0, 0], rodada: 0}); GAME_CHAT.length = 0; ST.mic = false;
  closeSheet(); closeNotifs(); pauseViewVideos();
  $('#view').hidden = true; $('#scr-game').hidden = true;
  T3.w.classList.remove('espera'); T3.w.removeAttribute('style');
  if (T3.ouve) t3Send({type: 'abre'});
  refreshChrome();
  T3.timer = setTimeout(() => { if (T3.on && !T3.pronta) t3Slow(); }, 25000);
}
function closeTruco3d() { t3Drop(); }
// internet lenta: a pessoa decide se espera ou se joga a mesma partida no 2D
function t3Slow() {
  openSheet(`${sheetHead(GAME_ICON.truco, 'A mesa 3D está demorando', 'A internet parece lenta agora.', false)}
    <div class="row" style="display:flex;gap:12px">${btn('Jogar no 2D', 'sec', 'm m44', 'data-a="t3To2d"', 'fill')}${btn('Esperar', 'pri', 'm m44', 'data-a="closeSheet"', 'fill')}</div>`, {cls: 'g16'});
}
ACT.t3To2d = () => { const tid = T3.tid; $('#sheet').innerHTML = ''; t3Drop(); startMatch(tid); };
window.addEventListener('message', e => {
  const d = e.data, f = $('#t3Frame');
  if (!d || d.source !== 'truco3d' || !f || e.source !== f.contentWindow || e.origin !== location.origin) return;
  if (d.type === 'ouvindo') { T3.ouve = true; if (T3.on) t3Send({type: 'abre'}); return; }
  if (!T3.on) return;
  if (Array.isArray(d.placar)) T3.placar = d.placar.map(Number); T3.rodada = d.rodada | 0;
  if (d.type === 'pronta') { T3.pronta = true; clearTimeout(T3.timer); if ($('#sheet [data-a="t3To2d"]')) closeSheet(); }
  else if (d.type === 'sair') leaveSheet();
  else if (d.type === 'chat') { if (!(DK.on && DK.chat && dkFocusChat())) gameChatSheet(); }
  else if (d.type === 'mesa') t3Table();
  else if (d.type === 'voz') { ST.mic = !!d.on; if (!ST.mic) gtoast('Voz desligada'); }
  else if (d.type === 'result' && !T3.feito) { T3.feito = true; setTimeout(() => { if (T3.on) t3Result(!!d.win); }, 1200); }
});
// quem está na mesa, na ordem dos lugares (0 eu · 1 direita · 2 dupla · 3 esquerda), para o chat, a folha Sair e o painel do computador
function t3Game() {
  const one = t3One(), p = one ? [[ST.nick, ...T3_ME], T3_JEFF] : [[ST.nick, ...T3_ME], T3_JEFF, T3_DUPLA, T3_LUCIA];
  return {id: 'truco', label: `Truco ${ST.variant} · ${ST.trucoMode}`, t: T3.tid, players: p, seats: p.map((_, i) => i), partner: one ? null : 2};
}
const t3Say = (seat, text, name) => t3Send({type: 'fala', quem: seat ? name : 'Você', texto: text});
function t3Table() {
  const a = t3Game(), one = t3One(), cell = (l, v) => `<div class="cell"><small>${l}</small><b>${v}</b></div>`, free = ST.training || (ST.room && ST.room.free);
  const lugar = one ? ['Você', 'Adversário'] : ['Você', 'Adversário', 'Sua dupla', 'Adversária'];
  openSheet(`${sheetHead(GAME_ICON.truco, ST.training ? 'Treino' : `Mesa ${a.t}`, `Truco 3D · ${ST.trucoMode} · Arena Coringa${ST.tourney ? ' · torneio ' + ST.tourney.name : ''}`, true)}
    <div class="room-info">${cell('Modo', ST.variant)}${cell('Entrada', free ? 'Grátis' : ST.tourney ? 'Torneio' : fmt(ST.stake))}${cell('Prêmio', free ? '—' : fmt(ST.tourney ? ST.tourney.prize : prizeOf(ST.stake)))}${cell('Placar', `${T3.placar[0]} × ${T3.placar[1]}`)}</div>
    <div class="room-h"><span>Jogadores</span><span>${a.players.length}/${a.players.length}</span></div>
    <div class="room-list">${a.players.map((p, k) => `<div class="pr" style="width:100%">${hex(p[1], p[2], 's', 0, false)}<b>${k ? esc(p[0]) : 'Você · Tainá'}</b><small class="${k % 2 ? '' : 'us'}">${lugar[k]}</small></div>`).join('')}</div>
    <button class="leave-btn" data-a="leaveAsk">${ST.training ? 'Desistir do treino' : 'Sair da mesa'}</button>`, {cls: 'g16'});
}
function t3Result(win) {
  const prize = prizeOf(ST.stake), tid = T3.tid, v = ST.variant, tm = ST.trucoMode, one = tm === '1x1', [n, e] = T3.placar, me = [ST.nick, ...T3_ME];
  ST.saldo = +(ST.saldo + (win ? prize : 0) - ST.stake).toFixed(2);
  t3Drop(); if ($('#sheet .veil')) $('#sheet').innerHTML = '';
  showResult({win, me: {crew: T3_ME[0], g: T3_ME[1]}, sub: win ? (one ? 'Você fechou os 12 pontos' : 'Você e Coringa fecharam os 12 pontos') : (one ? 'Jeff fechou os 12 pontos' : 'Jeff e Lúcia fecharam os 12 pontos'),
    value: win ? `+ ${fmt2(prize)}` : `− ${fmt2(ST.stake)}`, caption: win ? 'Prêmio já está no seu saldo' : 'Valor da entrada',
    ctx: `Mesa ${tid} · Truco ${v} 3D · ${tm}`, gameColor: v === 'Paulista' ? 'var(--game-paulista)' : 'var(--game-truco)',
    left: teamHTML(one ? [me] : [me, T3_DUPLA], one ? 'Você' : 'Nós', one ? `@${esc(ST.nick)}` : 'Você e Coringa'), score: `${n} × ${e}`,
    right: teamHTML(one ? [T3_JEFF] : [T3_JEFF, T3_LUCIA], one ? 'Jeff' : 'Eles', one ? 'adversário' : 'Jeff e Lúcia', true),
    hist: `Truco ${v} 3D`, vs: 'Jeff', delta: win ? prize - ST.stake : -ST.stake,
    againLabel: ST.training ? 'Treinar de novo' : `${win ? 'Jogar de novo' : 'Revanche'} · ${fmt(ST.stake)}`,
    again: () => { ST.game = 'truco'; ST.variant = v; ST.trucoMode = tm; startQueue(tid, {ver: '3d'}); }});
}
