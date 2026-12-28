(function (root) {
  const NAIPE = {
    E: 'M8 0C5 4 0 7.5 0 11.5C0 14 2 16 4.5 16C5.7 16 6.8 15.5 7.5 14.7C7.3 16.6 6.5 18.3 5 20H11C9.5 18.3 8.7 16.6 8.5 14.7C9.2 15.5 10.3 16 11.5 16C14 16 16 14 16 11.5C16 7.5 11 4 8 0Z',
    C: 'M10 18.35L8.55 17.03C3.4 12.36 0 9.28 0 5.5C0 2.42 2.42 0 5.5 0C7.24 0 8.91 0.81 10 2.09C11.09 0.81 12.76 0 14.5 0C17.58 0 20 2.42 20 5.5C20 9.28 16.6 12.36 11.45 17.04L10 18.35Z',
    O: 'M7.5 0L15 10L7.5 20L0 10L7.5 0Z',
    P: 'M9 0C11.3 0 13.2 1.9 13.2 4.2C13.2 5 13 5.7 12.6 6.3C13 6.2 13.4 6.1 13.8 6.1C16.1 6.1 18 8 18 10.3C18 12.6 16.1 14.5 13.8 14.5C12.5 14.5 11.3 13.9 10.5 12.9C10.7 14.9 11.6 16.8 13.1 18.5H4.9C6.4 16.8 7.3 14.9 7.5 12.9C6.7 13.9 5.5 14.5 4.2 14.5C1.9 14.5 0 12.6 0 10.3C0 8 1.9 6.1 4.2 6.1C4.6 6.1 5 6.2 5.4 6.3C5 5.7 4.8 5 4.8 4.2C4.8 1.9 6.7 0 9 0Z'
  };
  const VB = { E: [16, 20], C: [20, 18.4], O: [15, 20], P: [18, 18.5] };
  const RED = s => s === 'C' || s === 'O';
  const W = 512, H = 716, R = 72;

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function naipe(g, s, x, y, size, cor) {
    const [vw, vh] = VB[s], k = size / Math.max(vw, vh);
    g.save(); g.translate(x + (size - vw * k) / 2, y + (size - vh * k) / 2); g.scale(k, k);
    g.fillStyle = cor; g.fill(new Path2D(NAIPE[s])); g.restore();
  }

  let TEMA = null;
  const TEMAS = ['magia', 'repique', 'assalto', 'coringa'], pega = (u) => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('baralho: ' + u)); i.src = u; });
  async function tema(nome) {
    if (!TEMAS.includes(nome)) { TEMA = null; return; }
    const k = ['papel', 'J', 'Q', 'K', 'verso'], im = await Promise.all(k.map((x) => pega(`assets/baralho/${nome}-${x}.webp`)));
    TEMA = Object.fromEntries(k.map((x, i) => [x, im[i]])); TEMA.nome = nome;
  }
  function daFamilia(img) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); rr(g, 2, 2, W - 4, H - 4, R); g.save(); g.clip(); g.drawImage(img, 0, 0, W, H); g.restore(); return [cv, g]; }
  function frenteFamilia(c) {
    const fig = TEMA[c.r], [cv, g] = daFamilia(fig || TEMA.papel), cor = RED(c.s) ? '#c4212f' : '#141922';
    if (fig) { g.save(); rr(g, 2, 2, W - 4, H - 4, R); g.clip(); g.fillStyle = TEMA.nome === 'coringa' ? '#f3eefc' : '#fbf6ea'; rr(g, -60, -60, 252, 376, 56); g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(20,25,34,.16)'; g.stroke(); g.restore(); }   // orelha clara: o valor nunca briga com o retrato
    g.fillStyle = cor; g.font = '700 150px Sora, Inter, system-ui, sans-serif'; g.textBaseline = 'top'; g.fillText(c.r, 44, 34); naipe(g, c.s, 46, 196, 96, cor);
    if (!fig) naipe(g, c.s, W - 46 - 236, H - 46 - 236, 236, cor);
    g.lineWidth = 5; g.strokeStyle = 'rgba(60,50,40,.35)'; rr(g, 3, 3, W - 6, H - 6, R - 1); g.stroke(); return cv;
  }

  function frente(c) {
    if (TEMA) return frenteFamilia(c);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.clearRect(0, 0, W, H);
    rr(g, 2, 2, W - 4, H - 4, R); g.fillStyle = '#ffffff'; g.fill();
    const gr = g.createRadialGradient(W * .5, H * .45, H * .2, W * .5, H * .5, H * .75);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,110,95,.10)'); g.fillStyle = gr; g.fill();
    g.lineWidth = 6; g.strokeStyle = '#9ea2a4'; rr(g, 3, 3, W - 6, H - 6, R - 1); g.stroke();
    const cor = RED(c.s) ? '#c72c3d' : '#141922';
    g.fillStyle = cor; g.font = '700 150px Sora, Inter, system-ui, sans-serif'; g.textBaseline = 'top';
    g.fillText(c.r, 44, 34);
    naipe(g, c.s, 46, 196, 96, cor);
    naipe(g, c.s, W - 46 - 236, H - 46 - 236, 236, cor);
    return cv;
  }

  function verso() {
    if (TEMA) return daFamilia(TEMA.verso)[0];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    rr(g, 2, 2, W - 4, H - 4, R); g.save(); g.clip();
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#c9302a'); bg.addColorStop(1, '#8f1b18');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const q = 40;
    g.fillStyle = 'rgba(255,240,230,.16)';
    for (let x = 0; x < W; x += q * 2) g.fillRect(x, 0, q, H);
    for (let y = 0; y < H; y += q * 2) g.fillRect(0, y, W, q);
    g.fillStyle = 'rgba(255,240,230,.10)';
    for (let x = 0; x < W; x += q * 2) for (let y = 0; y < H; y += q * 2) g.fillRect(x, y, q, q);
    const rg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * .55);
    rg.addColorStop(0, 'rgba(255,190,150,.35)'); rg.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.6);
    const sg = g.createLinearGradient(-90, 0, 90, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(-90, -H, 180, H * 2); g.restore();
    g.restore();
    g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.34)'; rr(g, 26, 26, W - 52, H - 52, R - 18); g.stroke();
    const cx = W / 2, cy = H / 2, r = 92;
    g.save(); g.shadowColor = 'rgba(80,190,255,.9)'; g.shadowBlur = 46;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#0d0f14'; g.fill(); g.restore();
    const bl = g.createRadialGradient(cx - 34, cy - 40, 4, cx, cy, r);
    bl.addColorStop(0, 'rgba(255,255,255,.55)'); bl.addColorStop(.25, 'rgba(255,255,255,.08)'); bl.addColorStop(1, 'rgba(0,0,0,0)');
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = bl; g.fill();
    g.beginPath(); g.arc(cx, cy - 6, 38, 0, Math.PI * 2); g.fillStyle = '#f4efe6'; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx, cy, r - 2, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 6; g.strokeStyle = '#f3ece2'; rr(g, 3, 3, W - 6, H - 6, R - 1); g.stroke();
    return cv;
  }

  const VALORES = ['A', '2', '3', '4', '5', '6', '7', 'Q', 'J', 'K'];
  const NAIPES = ['E', 'C', 'O', 'P'];
  root.CARTAS = { frente, verso, tema, get qual() { return TEMA ? TEMA.nome : 'magia'; }, VALORES, NAIPES, W, H, RED };
})(typeof window !== 'undefined' ? window : globalThis);
