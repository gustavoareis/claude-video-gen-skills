// =====================================================================
//  CENAS: "Você não precisa aparecer pra postar todo dia" (cut-paper, 5 frases, corte seco).
//  Cada cena: mundo de parede cheia, o avatar falando (boca no VOICE), 3+ detalhes de vida, tag no alto e legenda.
// =====================================================================
const EU = { chave: 'eu', cabelo: 'curto', corCabelo: '#3a2a20', barba: 'cheia', roupa: 'moletom', corRoupa: PAL.green, pele: PAL.skin1 };
const VERM = PAL.destaque;   // vermelho de sempre; com cores da marca, a principal legível (herois/marca.js)
const X = (x, y, r, t, key) => {   // um X vermelho riscado à mão, aparece em t
  ink([[x - r, y - r], [x + r, y + r]], { w: 14, color: VERM, frac: ev(t, 0.12), key: key + 'a' });
  ink([[x + r, y - r], [x - r, y + r]], { w: 14, color: VERM, frac: ev(t + 0.1, 0.12), key: key + 'b' });
};
function parede(c, p, key) { cut(rect(-30, -30, W + 60, H + 60, 0), c, { key, shadow: false, tear: 0, shade: false, pat: p }); }
function bandeirinhas(y, key) {
  ink([[-20, y], [300, y + 40], [620, y + 20], [1100, y + 50]], { w: 3, color: PAL.ink, key: key + 'f' });
  const cores = [PAL.pink, PAL.yellow, PAL.teal, PAL.purple, PAL.mint];
  for (let i = 0; i < 9; i++) { const x = 40 + i * 120, yy = y + 18 + Math.sin(i * 1.3) * 12, sw = Math.sin(TT * 3 + i) * 4; cut([[x - 30, yy], [x + 30, yy], [x + sw, yy + 60]], cores[i % 5], { key: key + i, sb: 4 }); }
}

// 1. GANCHO: o celular apontado, a luz de gravando, ele envergonhado
function cenaGancho() {
  parede(PAL.pinkL, pat.dots('rgba(255,255,255,0.35)', 6, 60), 'p1');
  clock(840, 470, 70, 10, 10, 'ck1');
  [[110, 360, PAL.yellow], [240, 400, PAL.mint]].forEach(([x, y, c], i) => cut(rect(x, y, 100, 100, 3), c, { key: 'nota' + i, sb: 5 }));
  cut(rect(-30, 1330, W + 60, 700, 0), PAL.wood, { key: 'mesa1', tear: 0, pat: pat.grainWood('rgba(120,60,20,0.18)'), sy: -6 });
  mug(150, 1250, 0.9, PAL.blue, 'mug1');
  // o celular com a câmera (entra ao "mostrar")
  const k = popS(VW('gancho', 'mostrar') - 0.15);
  if (k > 0) {
    ctx.save(); ctx.translate(320, 780); ctx.rotate(-0.12); ctx.scale(k, k);
    [[-20, -150], [0, 0], [20, 150]].forEach(([dx, sp], i) => ink([[dx, 270], [sp, 520]], { w: 12, color: PAL.ink, key: 'tri' + i }));   // tripé
    cut(rect(-150, -270, 300, 540, 40), PAL.charcoal, { key: 'cel' });
    cut(rect(-130, -230, 260, 460, 18), PAL.sky, { key: 'tela', shadow: false, pat: pat.stripes('rgba(255,255,255,0.3)', 14, 60, 0.6) });
    cut(ellipsePts(0, -10, 70, 70, 0, 30), PAL.ink, { key: 'lente' });
    cut(ellipsePts(0, -10, 36, 36, 0, 24), PAL.blue, { key: 'lente2', shadow: false });
    if (B % 10 < 6) dot(-80, -190, 18, VERM);
    handText('REC', -50, -176, 48, VERM, { key: 'rec' });
    ctx.restore();
  }
  avatar(690, 1240, 1.15, { ...EU, humor: 'sad' });
  if (TT >= VW('gancho', 'cara')) sparkle(560, 960, 26 * popS(VW('gancho', 'cara')), PAL.ink);
  yearTag('todo dia?');
  legenda('sem mostrar a cara');
}

// 2. VIRADA: o bonequinho desenhado aparece grande e fala
function cenaVirada() {
  parede(PAL.teal, pat.stripes('rgba(255,255,255,0.12)', 30, 80), 'p2');
  bandeirinhas(270, 'bd2');
  plant(140, 1290, 1.0, PAL.mustard, 'pl2');
  mug(830, 1300, 0.9, PAL.pink, 'mug2');
  cut(rect(-30, 1360, W + 60, 700, 0), PAL.woodL, { key: 'mesa2', tear: 0, pat: pat.grainWood('rgba(120,60,20,0.15)'), sy: -6 });
  const tb = VW('virada', 'bonequinho');
  const s = 0.6 + 0.85 * popS(tb - 0.1);
  avatar(470, 1330, s, { ...EU, humor: 'happy' });
  const td = VW('virada', 'desenhado');
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, k = popS(td + i * 0.06); if (k > 0) sparkle(470 + Math.cos(a) * 330, 930 + Math.sin(a) * 300, 30 * k, '#fff8dc'); }
  // o balão de fala (entra no "fala")
  const tf = VW('virada', 'fala');
  if (TT >= tf - 0.1) tag('eu falo por você', 470, 560, 62, { s: popS(tf - 0.1), rot: -0.03 });
  yearTag('desenhado');
  legenda('ele fala por você');
}

// 3. PROVA: a folha com o texto escrevendo; o desenho faz o resto
function cenaProva() {
  parede(PAL.wood, pat.grainWood('rgba(120,60,20,0.16)'), 'p3');
  cut(rect(90, 420, 620, 820, 6), PAL.paper, { key: 'folha', pat: pat.lines('rgba(76,111,181,0.35)', 70, 120) });
  cut(rect(90, 420, 620, 60, 2), 'rgba(243,163,191,0.6)', { key: 'margem', shadow: false, grain: false, shade: false });
  const te = VW('prova', 'escreve'), linhas = ['Você não precisa', 'mostrar a cara', 'pra postar', 'todo dia.'];
  linhas.forEach((l, i) => handText(l, 130, 600 + i * 140, 66, PAL.navy, { key: 'ln' + i, frac: ev(te + i * 0.28, 0.32) }));
  // o lápis segue a escrita
  const li = clamp(Math.floor((TT - te) / 0.28), 0, 3), fr = ev(te + li * 0.28, 0.32), lx = 130 + handW(linhas[li], 66) * fr, ly = 600 + li * 140;
  if (TT < te + 1.3) { ctx.save(); ctx.translate(lx + 40, ly - 60); ctx.rotate(0.7); cut(rect(-16, -150, 32, 150, 4), PAL.yellow, { key: 'lapis', sb: 6 }); cut([[-16, 0], [16, 0], [0, 40]], PAL.woodL, { key: 'ponta', shadow: false }); ctx.restore(); }
  mug(840, 560, 0.9, PAL.teal, 'mug3');
  cat(820, 1360, 0.9, PAL.charcoal, 'cat3');
  // o desenho entra no "desenho" e faz o resto
  const td = VW('prova', 'desenho');
  if (TT >= td - 0.1) {
    const k = popS(td - 0.1);
    ctx.save(); ctx.translate(780, 1260); ctx.scale(k, k);
    avatar(0, 0, 0.75, { ...EU, humor: 'happy', acena: true, chave: 'eu3' });
    ctx.restore();
    sparkle(640, 860, 24 * k); sparkle(900, 900, 18 * k);
  }
  yearTag('você só escreve');
  legenda('o desenho faz o resto');
}

// 4. SEM: três coisas riscadas, uma em cada "sem"
function cenaSem() {
  parede(PAL.navy, pat.dots('rgba(255,230,180,0.10)', 4, 70), 'p4');
  const R = RNG('estrelas4'); for (let i = 0; i < 18; i++) sparkle(R.r(60, 1000), R.r(260, 1500), R.r(5, 10) * (0.6 + 0.4 * ((B + i) % 2)));
  const itens = [['câmera', 300, 520], ['vergonha', 640, 800], ['desculpa', 330, 1080]];
  itens.forEach(([txt, x, y], i) => {
    const t = VW('sem', 'sem', i + 1), k = popS(t - 0.05);
    if (k <= 0) return;
    tag(txt, x, y, 80, { s: k, rot: i % 2 ? 0.05 : -0.05, fill: [PAL.yellow, PAL.pink, PAL.mint][i] });
    X(x, y, 120, t + 0.25, 'x' + i);
  });
  // a câmera de papel, riscada também
  const kc = popS(VW('sem', 'camera') - 0.1);
  if (kc > 0) { ctx.save(); ctx.translate(780, 470); ctx.scale(kc, kc); cut(rect(-90, -60, 180, 120, 14), PAL.charcoal, { key: 'cam4' }); cut(ellipsePts(0, 0, 40, 40, 0, 24), PAL.sky, { key: 'cam4l', shadow: false }); ctx.restore(); }
  avatar(760, 1330, 0.85, { ...EU, humor: 'smile', chave: 'eu4' });
  yearTag('sem...');
  legenda('sem câmera, sem desculpa');
}

// 5. CTA do canal: se inscreve, amanhã tem mais DESENHO, ele acena
function cenaCTA() {
  parede(PAL.yellow, (bb) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + TT * 0.1; ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : corA(PAL.mustard, 0.25); ctx.beginPath(); ctx.moveTo(470, 900); ctx.arc(470, 900, 2000, a, a + TAU / 16); ctx.fill(); } }, 'p5');
  bandeirinhas(250, 'bd5');
  avatar(470, 1330, 1.25, { ...EU, humor: 'happy', acena: true, chave: 'eu5' });
  // o balão do CTA
  const kb = popS(TIMELINE.cuts[TIMELINE.cuts.length - 1] + 0.05);
  ctx.save(); ctx.translate(470, 640); ctx.rotate(-0.03); ctx.scale(kb, kb);
  cut([[-330, -170], [330, -170], [330, 130], [-120, 130], [-190, 220], [-190, 130], [-330, 130]], '#ffffff', { key: 'balao', sb: 14 });
  handText('Se inscreve:', -260, -70, 64, PAL.charcoal, { key: 'cmt' });
  const kd = popS(VW('cta', 'desenho') - 0.05);
  if (kd > 0) { ctx.save(); ctx.translate(0, 70); ctx.scale(kd, kd); handText('DESENHO', -handW('DESENHO', 112, 700) / 2, 0, 112, VERM, { key: 'dsn', weight: 700 }); ctx.restore(); }
  ctx.restore();
  const R = RNG('confete5');
  const t0c = VW('cta', 'desenho');
  if (TT >= t0c) for (let i = 0; i < 24; i++) { const y = 250 + mod(R.r(0, 1250) + (TT - t0c) * 260, 1250); cut(rect(R.r(60, 940), y, 18, 26, 2), [PAL.pink, PAL.teal, PAL.purple, PAL.blue][i % 4], { key: 'cf' + i, sb: 3, tear: 0.4 }); }
  legenda('amanhã tem mais desenho');
}
