// Capa (thumbnail) feita com o motor 3D do próprio projeto: frame LIMPO (sem legenda nem overlays), câmera opcional
// só para a capa, texto grande por cima, variações A/B/C e uma prévia de como cada uma aparece nas plataformas.
//
//   node capa.mjs <projeto> --candidatos [--n 12]
//       renderiza N frames limpos espaçados em publicacao/candidatos/ (c01…) e monta publicacao/candidatos.jpg
//   node capa.mjs <projeto> --frame <n|cNN> --texto "LINHA 1|LINHA 2" [opções] [--nome A]
//       gera publicacao/capa-vertical[-A].jpg (1080x1920) e capa-horizontal[-A].jpg (1280x720)
//   node capa.mjs <projeto> --previa
//       monta publicacao/previa.jpg com todas as capas verticais no tamanho real de canal do YouTube, grade do TikTok e busca
//
// Opções da capa:
//   --cam "x,y,z|tx,ty,tz|fov"    câmera própria para a capa (posição | alvo | fov); padrão = a câmera do vídeo naquele frame
//   --com-overlays                mantém rótulos/onomatopeias do frame (a legenda nunca entra)
//   --destaque "PALAVRA,OUTRA"    palavras em amarelo (sem isso, a última linha sai amarela)
//   --estilo faixa|contorno       faixa (padrão) = cada linha numa tarja branca/amarela; contorno = letra com borda preta
//   --posicao topo|meio|base      dentro da zona segura (centro 3:4 que a grade do TikTok mostra)
//   --zoom 1.3 --foco 0.5,0.4     aproxima a imagem num ponto (frações da largura e altura)
//   --cor "#FFD400"               cor de destaque (padrão: a principal da marca do canal, <canal>/marca/cores.json,
//                                 a mesma do modo desenhado; sem marca, amarelo). --sem-marca ignora as cores do canal
//   --imagem <arquivo>            usa esta imagem como base (ex.: quadro limpo de outro motor: still.mjs, review/)
//   --segundo <s>                 com --frame ausente, tira a base do MP4 neste segundo (qualquer fps)
// Projetos sem o motor do kit (video-animado: desenhado, estilos, 3D, avatarzinho) usam --imagem ou --segundo,
// com o MP4 em out/ ou renders/final.mp4. Base 16:9 (vídeo longo) vira capa horizontal de tela cheia.
// Projetos criados antes desta versão do kit (sem RENDER_OPTS no tools/render.mjs) caem no frame do MP4, com legenda.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const FLAGS = new Set(['candidatos', 'previa', 'com-overlays', 'sem-marca']);
const opts = {}, pos = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith('--')) { pos.push(a); continue; }
  const k = a.slice(2); opts[k] = FLAGS.has(k) ? true : args[++i];
}
const projeto = path.resolve(pos[0] || '.');
const pub = path.join(projeto, 'publicacao');
fs.mkdirSync(pub, { recursive: true });
const fail = (m) => { console.error(m); process.exit(1); };
const ff = (a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error('ffmpeg: ' + r.stderr); };
const pad4 = (n) => String(n).padStart(4, '0');

// ---------- motor do projeto ----------
const renderTool = path.join(projeto, 'tools', 'render.mjs');
const motorLimpo = fs.existsSync(renderTool) && fs.readFileSync(renderTool, 'utf8').includes('RENDER_OPTS') && fs.existsSync(path.join(projeto, 'web', 'timing.js'));
const TOTAL = (() => { try { return +/TOTAL = (\d+)/.exec(fs.readFileSync(path.join(projeto, 'web', 'timing.js'), 'utf8'))[1]; } catch { return null; } })();
function renderLimpo(dir, frames, extra = {}) {
  const o = { legenda: false, ...(opts['com-overlays'] ? {} : { overlays: false }), ...extra };
  const r = spawnSync(process.execPath, ['tools/render.mjs', dir, frames.join(',')], { cwd: projeto, encoding: 'utf8', env: { ...process.env, RENDER_OPTS: JSON.stringify(o) } });
  if (r.status) fail('render falhou: ' + (r.stderr || r.stdout).slice(-800));
}
function video() {
  const out = path.join(projeto, 'out'), fin = path.join(projeto, 'renders', 'final.mp4');
  return (fs.existsSync(out) ? fs.readdirSync(out).filter((f) => f.endsWith('.mp4')).map((f) => path.join(out, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs) : [])[0] || (fs.existsSync(fin) ? fin : null);
}
const duracao = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();

async function browser() {
  // o Playwright do projeto (kit) ou o da skill video-animado (~/.video-skills/desenhado); PLAYWRIGHT_CHROME = outro Chrome
  const home = process.env.USERPROFILE || process.env.HOME || '';
  for (const base of [projeto, process.env.PLAYWRIGHT_DIR, path.join(home, '.video-skills', 'desenhado')].filter(Boolean)) {
    try {
      const pw = await import(pathToFileURL(createRequire(path.join(base, 'package.json')).resolve('playwright')).href);
      const cr = pw.chromium || pw.default.chromium;
      if (process.env.PLAYWRIGHT_CHROME) return cr.launch({ executablePath: process.env.PLAYWRIGHT_CHROME });
      try { return await cr.launch(); } catch (e) { // sem o Chromium do Playwright: Chrome ou Edge do computador
        for (const channel of ['chrome', 'msedge']) { try { return await cr.launch({ channel }); } catch {} }
        throw e;
      }
    } catch {}
  }
  fail(`Playwright não encontrado em ${projeto} nem em ~/.video-skills/desenhado. Rode o setup.mjs do kit (ou o preparar da video-animado).`);
}
async function shot(b, html, w, h, file) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; if (window.ajustar) window.ajustar(); });
  let q = 92;
  do { await page.screenshot({ path: file, type: 'jpeg', quality: q }); q -= 8; } while (fs.statSync(file).size > 1.9e6 && q > 50); // YouTube: até 2 MB
  await page.close();
}
const b64 = (f) => fs.readFileSync(f).toString('base64');

// ---------- candidatos ----------
if (opts.candidatos) {
  const n = Math.max(4, Math.min(+(opts.n || 12), 24)), dir = path.join(pub, 'candidatos');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let lista;
  if (motorLimpo) {
    const frames = Array.from({ length: n }, (_, i) => Math.round((TOTAL - 1) * (i + 0.5) / n));
    renderLimpo('publicacao/candidatos', frames);
    lista = frames.map((f, i) => { const c = `c${String(i + 1).padStart(2, '0')}`; fs.renameSync(path.join(dir, `f${pad4(f)}.jpg`), path.join(dir, c + '.jpg')); return `${c}: frame ${f} (${(f / 30).toFixed(1)} s)`; });
  } else {
    const mp4 = video(); if (!mp4) fail('Sem motor do projeto e sem MP4 em out/.');
    console.log('Aviso: kit antigo, candidatos tirados do MP4 (com legenda). Atualize tools/render.mjs e web/main.js do kit para frames limpos.');
    const dur = duracao(mp4);
    ff(['-i', mp4, '-vf', `fps=${n}/${dur.toFixed(3)}`, '-frames:v', String(n), '-q:v', '2', path.join(dir, 'c%02d.jpg')]);
    lista = fs.readdirSync(dir).sort().map((f, i) => `${f.slice(0, -4)}: frame ${Math.round(dur * i / n * 30)} (${(dur * i / n).toFixed(1)} s)`);
  }
  const cols = Math.ceil(n / 2);
  ff(['-framerate', '1', '-i', path.join(dir, 'c%02d.jpg'), '-vf', `scale=270:480,tile=${cols}x2:padding=6:color=white`, '-frames:v', '1', path.join(pub, 'candidatos.jpg')]);
  console.log(`Folha: ${path.join(pub, 'candidatos.jpg')} (esquerda→direita, linha de cima e depois a de baixo)\n${lista.join('\n')}`);
  process.exit(0);
}

// ---------- prévia nas plataformas ----------
if (opts.previa) {
  const caps = fs.readdirSync(pub).filter((f) => /^capa-vertical(-[\w]+)?\.jpg$/.test(f)).sort();
  if (!caps.length) fail('Nenhuma capa-vertical*.jpg em publicacao/.');
  let titulo = '';
  try { titulo = JSON.parse(fs.readFileSync(path.join(pub, 'publicacao.json'), 'utf8')).youtube.titulo; } catch {}
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const col = (f) => {
    const src = `data:image/jpeg;base64,${b64(path.join(pub, f))}`, nome = f.replace(/^capa-vertical-?|\.jpg$/g, '') || 'capa';
    return `<div class="col"><h2>${esc(nome)}</h2>
      <div class="lbl">Canal do YouTube (aba Shorts)</div>
      <div class="yt"><img src="${src}"><div class="t">${esc(titulo || 'Título do vídeo')}</div><div class="v">123 mil visualizações</div></div>
      <div class="lbl">Grade do perfil do TikTok (corte 3:4)</div>
      <div class="tt"><img src="${src}"><span>▷ 12,3K</span></div>
      <div class="lbl">Bem pequeno (busca / sugeridos)</div>
      <div class="mini"><img src="${src}"><div><b>${esc(titulo || 'Título do vídeo')}</b><br><small>Canal · 2 dias</small></div></div>
    </div>`;
  };
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#0f0f0f;color:#f1f1f1;font-family:Roboto,Arial,sans-serif;padding:24px;display:flex;gap:36px}
    h2{margin:0 0 10px;font-size:22px;color:#ffd400} .lbl{font-size:13px;color:#aaa;margin:14px 0 6px}
    .yt{width:210px} .yt img{width:210px;height:373px;object-fit:cover;border-radius:10px;display:block}
    .yt .t{font-size:14px;font-weight:500;margin-top:8px;line-height:1.3;max-height:2.6em;overflow:hidden} .yt .v{font-size:12px;color:#aaa;margin-top:3px}
    .tt{position:relative;width:150px;height:200px;overflow:hidden;background:#000} .tt img{width:150px;height:267px;object-fit:cover;margin-top:-33px;display:block}
    .tt span{position:absolute;left:6px;bottom:5px;font-size:13px;font-weight:700;text-shadow:0 1px 2px #000}
    .mini{display:flex;gap:10px;width:300px;font-size:13px} .mini img{width:72px;height:128px;object-fit:cover;border-radius:6px} small{color:#aaa}
  </style></head><body>${caps.map(col).join('')}</body></html>`;
  const b = await browser();
  const w = 24 * 2 + caps.length * 300 + (caps.length - 1) * 36, h = 860;
  await shot(b, html, w, h, path.join(pub, 'previa.jpg'));
  await b.close();
  console.log(`Prévia: ${path.join(pub, 'previa.jpg')} (${caps.join(', ')})`);
  process.exit(0);
}

// ---------- imagem base ----------
if (!opts.texto) fail('Falta --texto "LINHA 1|LINHA 2" (2 a 5 palavras no total).');
let base = opts.imagem ? path.resolve(opts.imagem) : null, fr = opts.frame;
if (!base && fr === undefined && opts.segundo !== undefined) {
  const mp4 = video(); if (!mp4) fail('Sem MP4 em out/ nem renders/final.mp4.');
  base = path.join(pub, 'base.jpg');
  ff(['-ss', String(+opts.segundo), '-i', mp4, '-frames:v', '1', '-q:v', '1', base]);
}
if (!base && fr && /^c\d+$/i.test(fr)) base = path.join(pub, 'candidatos', 'c' + fr.slice(1).padStart(2, '0') + '.jpg');
if (fr && /^c\d+$/i.test(fr) && opts.cam && motorLimpo) fail('Com --cam use --frame <número> (a folha de candidatos mostra o número de cada um).');
if (!base) {
  if (fr === undefined) fail('Diga o frame: --frame <n|cNN> (kit), --segundo <s> ou --imagem <arquivo>. No kit, rode antes com --candidatos.');
  fr = Math.max(0, Math.min(+fr, (TOTAL || 1e9) - 1));
  if (motorLimpo) {
    let cam;
    if (opts.cam) { const [p, t, fov] = String(opts.cam).split('|'); cam = { pos: p.split(',').map(Number), tgt: t.split(',').map(Number), ...(fov ? { fov: +fov } : {}) }; }
    fs.rmSync(path.join(pub, 'limpo'), { recursive: true, force: true });
    renderLimpo('publicacao/limpo', [fr], cam ? { cam } : {});
    base = path.join(pub, 'limpo', `f${pad4(fr)}.jpg`);
  } else {
    const mp4 = video(); if (!mp4) fail('Sem motor do projeto e sem MP4 em out/.');
    console.log('Aviso: kit antigo, a capa usa o frame do MP4 (com legenda). Corte com --zoom/--foco ou atualize o kit.');
    base = path.join(pub, 'base.jpg');
    ff(['-ss', String(fr / 30), '-i', mp4, '-frames:v', '1', '-q:v', '1', base]);
  }
}
if (!fs.existsSync(base)) fail('Imagem não encontrada: ' + base);

const linhas = String(opts.texto).split('|').map((s) => s.trim()).filter(Boolean);
const destaque = new Set(String(opts.destaque || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean));
// cores da marca: <canal>/marca/cores.json (skill video-animado, desenhado/scripts/cores.py com MASCOTE_PASTA = a pasta do canal)
function marcaDoCanal() {
  if (opts['sem-marca']) return null;
  const cands = [process.env.MASCOTE_PASTA].filter(Boolean);
  for (let d = projeto; ; d = path.dirname(d)) { if (fs.existsSync(path.join(d, 'canal.md'))) { cands.unshift(d); break; } if (path.dirname(d) === d) break; }
  for (const c of cands) { try { const j = JSON.parse(fs.readFileSync(path.join(c, 'marca', 'cores.json'), 'utf8')); if (/^#[0-9a-f]{6}$/i.test(j.principal)) return j; } catch {} }
  return null;
}
const marca = opts.cor ? null : marcaDoCanal();
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cor = opts.cor || marca?.principal || '#FFD400';
const corTxt = /^#[0-9a-f]{6}$/i.test(cor) && lum(cor) < 0.18 ? '#fff' : '#111'; // texto da tarja de destaque: claro em cor escura
if (marca) console.log(`cor de destaque da marca do canal: ${cor}`);
const posicao = opts.posicao || 'topo', estilo = opts.estilo || 'faixa', zoom = Math.max(1, +(opts.zoom || 1));
const [fx, fy] = String(opts.foco || '0.5,0.5').split(',').map(Number);
const img = `data:${/\.png$/i.test(base) ? 'image/png' : 'image/jpeg'};base64,${b64(base)}`;
const deitada = (() => { try { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', base]).toString().trim().split('x').map(Number); return w > h; } catch { return false; } })();
const ttf = ['Poppins-Black.ttf', 'Poppins-ExtraBold.ttf', 'Poppins-Bold.ttf'].map((f) => path.join(projeto, 'web', 'fonts', f)).find((f) => fs.existsSync(f));
const fontFace = ttf ? `@font-face{font-family:Capa;src:url(data:font/ttf;base64,${b64(ttf)})}` : '';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const contorno = (r) => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * 2 * Math.PI; return `${(r * Math.cos(a)).toFixed(1)}px ${(r * Math.sin(a)).toFixed(1)}px 0 #000`; }).join(',');
const amarela = (w, i) => (destaque.size ? destaque.has(w.replace(/[^\p{L}\p{N}]/gu, '')) : i === linhas.length - 1 && linhas.length > 1);
function linhaHtml(l, i) {
  const ws = l.toUpperCase().split(/\s+/);
  if (estilo === 'faixa') { const y = ws.some((w) => amarela(w, i)); return `<div class="l"><span class="fx" style="background:${y ? cor : '#fff'};color:${y ? corTxt : '#111'}">${esc(ws.join(' '))}</span></div>`; }
  return `<div class="l">${ws.map((w) => `<span style="color:${amarela(w, i) ? cor : '#fff'}">${esc(w)}</span>`).join(' ')}</div>`;
}

function html(w, h, vertical) {
  // zona segura vertical: a grade do TikTok mostra o centro 3:4 (corta ~240 px em cima e embaixo); o rodapé tem a interface
  const zona = vertical ? { top: 290, bottom: 300, left: 60, width: w - 120 } : { top: 50, bottom: 50, left: 56, width: 700 };
  const maxFont = vertical ? 190 : 128;
  const just = { topo: 'flex-start', meio: 'center', base: 'flex-end' }[posicao] || 'flex-start';
  const grad = { topo: 'linear-gradient(180deg,rgba(0,0,0,.55),transparent 42%)', base: 'linear-gradient(0deg,rgba(0,0,0,.55),transparent 42%)', meio: 'radial-gradient(ellipse at center,rgba(0,0,0,.35),transparent 65%)' }[posicao];
  const fundo = vertical
    ? `<div style="position:absolute;inset:0;background:url(${img}) ${fx * 100}% ${fy * 100}%/${deitada ? `auto ${h * zoom}px` : `${w * zoom}px auto`} no-repeat"></div>
       <div style="position:absolute;inset:0;background:${estilo === 'faixa' ? 'none' : grad}"></div>`
    : deitada // base 16:9 (vídeo longo): a imagem ocupa a capa toda, com sombra do lado do texto
    ? `<div style="position:absolute;inset:0;background:url(${img}) ${fx * 100}% ${fy * 100}%/${w * zoom}px auto no-repeat"></div>
       <div style="position:absolute;inset:0;background:${estilo === 'faixa' ? 'none' : 'linear-gradient(90deg,rgba(0,0,0,.6),transparent 60%)'}"></div>`
    : `<div style="position:absolute;inset:-60px;background:url(${img}) center/cover;filter:blur(28px) brightness(.5) saturate(1.3)"></div>
       <div style="position:absolute;right:70px;top:40px;width:360px;height:640px;border-radius:22px;overflow:hidden;border:8px solid #fff;box-shadow:0 16px 50px rgba(0,0,0,.6);transform:rotate(3deg);background:url(${img}) ${fx * 100}% ${fy * 100}%/${360 * zoom}px auto no-repeat"></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontFace}
    html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#111}
    #t{position:absolute;left:${zona.left}px;top:${zona.top}px;bottom:${zona.bottom}px;width:${zona.width}px;display:flex;flex-direction:column;justify-content:${vertical ? just : 'center'};
       align-items:${vertical ? 'center' : 'flex-start'};text-align:${vertical ? 'center' : 'left'};transform:rotate(-2deg);
       font-family:${ttf ? 'Capa,' : ''}'Arial Black',Impact,sans-serif;font-weight:900;line-height:1.02;letter-spacing:-1px}
    .l{white-space:nowrap;${estilo === 'faixa' ? 'margin:6px 0' : `text-shadow:${contorno(vertical ? 11 : 8)},0 ${vertical ? 18 : 12}px 28px rgba(0,0,0,.65)`}}
    .fx{display:inline-block;padding:.04em .22em .1em;border-radius:.12em;box-shadow:0 12px 30px rgba(0,0,0,.45)}
  </style></head><body>${fundo}<div id="t">${linhas.map(linhaHtml).join('')}</div>
  <script>window.ajustar = () => { for (const el of document.querySelectorAll('.l')) { let s = ${maxFont}; el.style.fontSize = s + 'px'; while (el.scrollWidth > ${zona.width} && s > 30) { s -= 4; el.style.fontSize = s + 'px'; } } };</script>
  </body></html>`;
}

const suf = opts.nome ? '-' + String(opts.nome).replace(/[^\w]/g, '') : '';
const b = await browser();
const saidas = [];
for (const [nome, w, h, v] of [[`capa-vertical${suf}.jpg`, 1080, 1920, true], [`capa-horizontal${suf}.jpg`, 1280, 720, false]]) {
  const f = path.join(pub, nome);
  await shot(b, html(w, h, v), w, h, f);
  saidas.push(`${f} (${w}x${h}, ${Math.round(fs.statSync(f).size / 1024)} KB)`);
}
await b.close();
if (!ttf) console.log('Aviso: sem Poppins em web/fonts; usei Arial Black/Impact.');
console.log(`Base: ${path.relative(projeto, base)}${motorLimpo ? ' (frame limpo do motor)' : ''}\n` + saidas.join('\n'));
