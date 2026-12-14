// Produção em série: controla um lote de vídeos descrito em serie.json.
//
//   node lote.mjs status     <serie.json>                        (em todos os comandos, pode passar a pasta do lote no lugar do serie.json)
//   node lote.mjs vozes      <serie.json> <pastaDosAudios>      01*.wav → 01-slug/voice.wav (converte para WAV se precisar)
//   node lote.mjs narrar     <serie.json> [--ids 01,02] [--voz <id>] [--estilo "..."]   gera as vozes no Voice Studio (API local) e já roda o "vozes"
//   node lote.mjs timing     <serie.json> [--ids 01,02]          roda tools/timing.mjs onde há voz + roteiro
//   node lote.mjs render     <serie.json> [--ids 01,02]          render → audio → mix → finish, um vídeo por vez (rode em background)
//   node lote.mjs calendario <serie.json> --inicio 2026-12-15 [--yt 18:00] [--tt 19:00] [--por-dia 1] [--pular sab,dom] [--fuso -03:00]
//   node lote.mjs postado    <serie.json> <id> [--yt <url>] [--tt <url>] [--data AAAA-MM-DD]   marca o vídeo como publicado
//   node lote.mjs enviar     <serie.json> [--ids 01,02]          sobe no YouTube (agendado) os vídeos com publicação pronta (skill publicacao, youtube.mjs)
//   node lote.mjs limpar     <serie.json | pastaDoCanal> [--apagar] [--incluir-agendados]
//                                                                 apaga frames/, stills/, node_modules/ e áudios intermediários dos vídeos já no ar
//   node lote.mjs historico  <pastaDoCanal>                       refaz o histórico do canal a partir de todos os lotes
//
// Histórico do canal (atualizado por todo comando acima): <canal>/historico.json + historico.md, um registro por vídeo
// de todos os lotes (título, formato, status, agendamento, links, views). Os finais vão para <canal>/videos/
// como <lote>_<id>-<slug>.mp4 + .jpg (capa principal), para subir sem entrar nas pastas de produção.
//
// serie.json fica em <canal>/lotes/<data>/ e cada vídeo é uma pasta de projeto ao lado dele:
// { "canal": "...", "videos": [ { "id": "01", "slug": "geladeira-francesa", "skill": "low-poly-short-generico",
//     "titulo": "...", "status": "roteiro", "agendamento": { "youtube": "...", "tiktok": "..." } } ] }
// A pasta de cada vídeo é "<id>-<slug>". O status é recalculado a partir dos arquivos em disco.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [cmd, arq, ...resto] = process.argv.slice(2);
const opts = {}, pos = [];
const FLAGS = new Set(['apagar', 'incluir-agendados']);
for (let i = 0; i < resto.length; i++) { const a = resto[i]; if (!a.startsWith('--')) pos.push(a); else if (FLAGS.has(a.slice(2))) opts[a.slice(2)] = true; else opts[a.slice(2)] = resto[++i]; }
if (!cmd || !arq) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0]); process.exit(cmd ? 1 : 0); }
let SERIE, LOTE, serie;
const usarLote = (f) => { SERIE = path.resolve(f); LOTE = path.dirname(SERIE); serie = JSON.parse(fs.readFileSync(SERIE, 'utf8')); };
const ehCanal = (f) => fs.existsSync(path.join(f, 'lotes')) && !fs.existsSync(path.join(f, 'serie.json'));
if (cmd !== 'historico' && !(cmd === 'limpar' && ehCanal(arq))) {
  usarLote(fs.existsSync(arq) && fs.statSync(arq).isDirectory() ? path.join(arq, 'serie.json') : arq); // aceita o serie.json ou a pasta do lote
}
const salvar = () => { fs.writeFileSync(SERIE, JSON.stringify(serie, null, 1) + '\n'); sincronizar(); };
const ids = opts.ids ? new Set(opts.ids.split(',').map((s) => s.trim())) : null;
const alvo = () => serie.videos.filter((v) => !ids || ids.has(v.id));
const dir = (v) => path.join(LOTE, `${v.id}-${v.slug}`);
const existe = (v, f) => fs.existsSync(path.join(dir(v), f));
const log = (m) => { const l = `[${new Date().toLocaleString('pt-BR')}] ${m}`; console.log(l); fs.appendFileSync(path.join(LOTE, 'lote.log'), l + '\n'); };
const dur = (f) => { try { return +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim(); } catch { return null; } };
const voz = (v) => ['voice.wav', 'voice.mp3'].find((f) => existe(v, f));
const total = (v) => { try { return +/TOTAL = (\d+)/.exec(fs.readFileSync(path.join(dir(v), 'web/timing.js'), 'utf8'))[1]; } catch { return null; } };
const nFrames = (v) => (existe(v, 'frames') ? fs.readdirSync(path.join(dir(v), 'frames')).filter((f) => /^f\d{4}\.jpg$/.test(f)).length : 0);
const mp4 = (v) => (existe(v, 'out') ? fs.readdirSync(path.join(dir(v), 'out')).find((f) => f.endsWith('.mp4')) : null);
const palavras = (v) => { try { return fs.readFileSync(path.join(dir(v), 'work/script.txt'), 'utf8').split('\n').filter((l) => !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean).length; } catch { return 0; } };

// status derivado do disco (o campo "status" do JSON só avança; "stills-ok" e "erro" vêm de quem conduz o lote)
function estado(v) {
  if (v.postado?.privado) return 'enviado-privado';
  if (v.postado) return v.postado.publicaEm && Date.parse(v.postado.publicaEm) > Date.now() ? 'agendado' : 'postado';
  if (existe(v, 'publicacao/publicacao.json') && mp4(v)) return 'publicacao-ok';
  if (mp4(v)) return 'pronto';
  const t = total(v);
  if (t && nFrames(v) >= t) return 'frames-ok';
  if (['stills-ok', 'renderizando', 'erro'].includes(v.status)) return v.status;
  if (voz(v) && existe(v, 'web/timing.js') && fs.statSync(path.join(dir(v), 'web/timing.js')).mtimeMs >= fs.statSync(path.join(dir(v), voz(v))).mtimeMs) return 'timing-ok';
  if (voz(v)) return 'voz-ok';
  if (existe(v, 'work/narracao.txt')) return 'aguardando-voz';
  if (existe(v, 'work/script.txt')) return 'roteiro';
  return 'ideia';
}

function status() {
  const linhas = serie.videos.map((v) => {
    const e = estado(v); v.status = e;
    const d = voz(v) ? dur(path.join(dir(v), voz(v))) : null, t = total(v), n = nFrames(v);
    const est = palavras(v) ? `${Math.round(palavras(v) / 2.9)} s` : '—';
    const ag = v.agendamento ? Object.entries(v.agendamento).map(([k, x]) => `${k === 'youtube' ? 'YT' : 'TT'} ${x.slice(5, 16).replace('T', ' ')}`).join(', ') : '—';
    return `| ${v.id} | ${v.slug} | ${v.skill} | ${e} | ${d ? d.toFixed(1) + ' s' : '—'} (est. ${est}) | ${t ? `${n}/${t}` : '—'} | ${mp4(v) || '—'} | ${ag} |`;
  });
  salvar();
  const md = [`# Lote ${path.basename(LOTE)} — ${serie.canal || ''}`, '', `Atualizado em ${new Date().toLocaleString('pt-BR')}`, '',
    '| # | Vídeo | Formato | Status | Voz | Frames | MP4 | Agendamento |', '|---|---|---|---|---|---|---|---|', ...linhas].join('\n');
  fs.writeFileSync(path.join(LOTE, 'status.md'), md + '\n');
  console.log(md);
}

function vozes() {
  const pasta = path.resolve(pos[0] || LOTE);
  const arquivos = fs.readdirSync(pasta).filter((f) => /\.(wav|mp3|m4a|ogg|flac|aac|webm)$/i.test(f));
  for (const v of alvo()) {
    const cand = arquivos.filter((f) => f.startsWith(v.id) || f.toLowerCase().includes(v.slug)).sort();
    if (!cand.length) { console.log(`${v.id}: nenhum áudio (esperado ${v.id}.wav ou ${v.id}-*.wav em ${pasta})`); continue; }
    const destino = path.join(dir(v), 'voice.wav');
    if (cand.length === 1 && /\.wav$/i.test(cand[0])) fs.copyFileSync(path.join(pasta, cand[0]), destino);
    else { // converte e/ou junta as partes em ordem, sem mexer na voz
      const lista = path.join(dir(v), 'work', 'partes.txt');
      fs.writeFileSync(lista, cand.map((f) => `file '${path.join(pasta, f).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
      const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-c:a', 'pcm_s16le', destino], { encoding: 'utf8' });
      if (r.status) { console.log(`${v.id}: falhou ao converter (${r.stderr.trim()})`); continue; }
    }
    const d = dur(destino), est = palavras(v) / 2.9;
    const alerta = est && d > est * 1.2 ? `  ATENÇÃO: ${Math.round((d / est - 1) * 100)} % mais longa que a estimativa` : '';
    console.log(`${v.id}: ${cand.join(' + ')} → ${path.relative(LOTE, destino)} (${d?.toFixed(1)} s, estimado ${est.toFixed(0)} s)${alerta}`);
  }
  status();
}

// ---------- narração automática (voz.mjs da skill free-voice → API local do Voice Studio) ----------
function configVoz() { // --voz/--estilo > serie.json (voz, estiloVoz) > canal.md ("- Voz (Voice Studio): <id>", "- Estilo da voz: ...")
  const canal = canalDe(LOTE), cm = canal && path.join(canal, 'canal.md'), txt = cm && fs.existsSync(cm) ? fs.readFileSync(cm, 'utf8') : '';
  const linha = (re) => re.exec(txt)?.[1]?.trim().replace(/^`|`$/g, '') || null;
  return { voz: opts.voz || serie.voz || linha(/^-\s*Voz[^:\n]*:\s*(.+)$/im), estilo: opts.estilo || serie.estiloVoz || linha(/^-\s*Estilo da voz:\s*(.+)$/im), modelo: opts.modelo || serie.modeloVoz || linha(/^-\s*Engine da voz:\s*(.+)$/im) };
}

function narrar() {
  const vz = opts['voz-mjs'] ? path.resolve(opts['voz-mjs']) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../audio/free-voice/tools/voz.mjs');
  const alt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../free-voice/tools/voz.mjs'); // instalado em ~/.claude/skills/
  const script = fs.existsSync(vz) ? vz : fs.existsSync(alt) ? alt : null;
  if (!script) { console.log(`Não achei voz.mjs (skill free-voice). Passe --voz-mjs <caminho>.`); process.exit(1); }
  const cfg = configVoz();
  if (!cfg.voz) { console.log('Falta a voz: rode "voz.mjs vozes", peça ao usuário para escolher e grave "- Voz (Voice Studio): <id>" no canal.md (ou passe --voz).'); process.exit(1); }
  const pasta = path.join(LOTE, 'audios'); fs.mkdirSync(pasta, { recursive: true });
  for (const v of alvo()) {
    const txt = path.join(dir(v), 'work', 'narracao.txt');
    if (!fs.existsSync(txt)) { if (ids) console.log(`${v.id}: sem work/narracao.txt`); continue; }
    if (voz(v) && !ids) continue; // já tem voz; para refazer, passe --ids
    const destino = path.join(pasta, `${v.id}.wav`);
    const a = [script, 'gerar', txt, destino, '--voz', cfg.voz, ...(v.estiloVoz || cfg.estilo ? ['--estilo', v.estiloVoz || cfg.estilo] : []), ...(cfg.modelo ? ['--modelo', cfg.modelo] : [])];
    log(`${v.id}: gerando voz no Voice Studio (${cfg.voz})`);
    const r = spawnSync(process.execPath, a, { stdio: 'inherit' });
    if (r.status === 4) { log('Voice Studio fechado: abra o app e rode de novo'); process.exit(4); }
    if (r.status) log(`${v.id}: voz FALHOU`);
  }
  pos[0] = pasta; vozes();
}

function rodar(v, a, extraEnv = {}) { // roda "node <a...>" dentro da pasta do vídeo
  log(`${v.id} $ node ${a.join(' ')}`);
  const r = spawnSync(process.execPath, a, { cwd: dir(v), encoding: 'utf8', env: { ...process.env, ...extraEnv }, maxBuffer: 1 << 28 });
  const saida = (r.stdout || '') + (r.stderr || '');
  fs.appendFileSync(path.join(LOTE, 'lote.log'), saida.split('\n').slice(-25).join('\n') + '\n');
  return { ok: r.status === 0 || (a[0].endsWith('finish.mjs') && r.status === 2), status: r.status, saida };
}

function timing() {
  for (const v of alvo()) {
    const vz = voz(v);
    if (!vz || !existe(v, 'work/script.txt')) { console.log(`${v.id}: falta ${vz ? 'work/script.txt' : 'voice.wav'}`); continue; }
    const r = rodar(v, ['tools/timing.mjs', vz, 'work/script.txt']);
    console.log(`${v.id}: ${r.ok ? 'timing ok' : 'timing FALHOU (veja lote.log)'}`);
  }
  status();
}

function render() {
  const fila = alvo().filter((v) => (ids ? true : ['stills-ok', 'frames-ok', 'renderizando', 'erro'].includes(estado(v))));
  if (!fila.length) { console.log('Nada para renderizar: marque os vídeos aprovados com "status": "stills-ok" no serie.json (ou passe --ids).'); return; }
  log(`render do lote: ${fila.map((v) => v.id).join(', ')}`);
  for (const v of fila) {
    const t = total(v), vz = voz(v);
    if (!t || !vz) { log(`${v.id}: sem timing ou sem voz, pulando`); continue; }
    v.status = 'renderizando'; salvar();
    const passos = [
      [['tools/render.mjs', 'frames', `0-${t - 1}`], { RESUME: '1' }],
      [['tools/audio.mjs']],
      [['tools/mix.mjs', vz]],
      [['tools/finish.mjs', v.titulo || v.slug]],
    ];
    let ok = true;
    for (const [a, env] of passos) {
      const r = rodar(v, a, env);
      if (!r.ok) { ok = false; log(`${v.id}: FALHOU em ${a[0]} (código ${r.status})`); break; }
      if (a[0].endsWith('finish.mjs')) { const qa = r.saida.split('\n').filter((l) => /^(video|QA|audio)/.test(l)).join(' | '); log(`${v.id}: ${qa}`); if (r.status === 2) log(`${v.id}: QA achou trechos congelados ou pretos, confira out/qa_sheet.jpg`); }
    }
    v.status = ok ? 'pronto' : 'erro'; salvar();
    log(`${v.id}: ${v.status}`);
  }
  status();
}

function calendario() {
  if (!opts.inicio) { console.log('Falta --inicio AAAA-MM-DD'); process.exit(1); }
  const yt = (opts.yt || '18:00').split(','), tt = (opts.tt || opts.yt || '19:00').split(','), porDia = +(opts['por-dia'] || Math.max(yt.length, 1));
  const fuso = opts.fuso || '-03:00';
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  const pular = new Set((opts.pular || '').split(',').map((s) => s.trim().slice(0, 3).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')).filter(Boolean));
  let dia = new Date(opts.inicio + 'T12:00:00Z'), slot = 0;
  const linhas = [];
  for (const v of serie.videos) {
    while (pular.has(DIAS[dia.getUTCDay()])) dia = new Date(dia.getTime() + 864e5);
    const data = dia.toISOString().slice(0, 10);
    v.agendamento = { youtube: `${data}T${yt[slot % yt.length]}:00${fuso}`, tiktok: `${data}T${tt[slot % tt.length]}:00${fuso}` };
    linhas.push(`| ${DIAS[dia.getUTCDay()]} ${data.split('-').reverse().join('/')} | ${yt[slot % yt.length]} | ${tt[slot % tt.length]} | ${v.id} | ${v.titulo || v.slug} | \`${v.id}-${v.slug}/publicacao/publicacao.md\` |`);
    const pj = path.join(dir(v), 'publicacao', 'publicacao.json');
    if (fs.existsSync(pj)) { const p = JSON.parse(fs.readFileSync(pj, 'utf8')); p.agendamento = v.agendamento; fs.writeFileSync(pj, JSON.stringify(p, null, 2) + '\n'); }
    if (++slot >= porDia) { slot = 0; dia = new Date(dia.getTime() + 864e5); }
  }
  salvar();
  const md = [`# Calendário de postagem — ${serie.canal || path.basename(LOTE)}`, '', `Fuso ${fuso}. YouTube: "lote.mjs enviar" sobe e agenda tudo. TikTok: manual, abra o publicacao.md de cada vídeo e use "Programar".`, '',
    '| Dia | YouTube | TikTok | # | Vídeo | Textos |', '|---|---|---|---|---|---|', ...linhas, '', '- [ ] marque aqui o que já foi agendado'].join('\n');
  fs.writeFileSync(path.join(LOTE, 'calendario.md'), md + '\n');
  console.log(md);
}

// ---------- histórico do canal ----------
const canalDe = (lote) => (path.basename(path.dirname(lote)) === 'lotes' ? path.dirname(path.dirname(lote)) : null);
const lerJSON = (f, def) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; } };
function copiar(de, para) { // copia só se mudou
  if (!fs.existsSync(de)) return false;
  if (fs.existsSync(para)) { const a = fs.statSync(de), b = fs.statSync(para); if (a.size === b.size && b.mtimeMs >= a.mtimeMs) return true; }
  fs.copyFileSync(de, para); return true;
}
const ytId = (u) => /(?:shorts\/|[?&]v=|youtu\.be\/|live\/)([\w-]{11})/.exec(u || '')?.[1] || null;

function sincronizar() {
  const canal = canalDe(LOTE); if (!canal) return;
  const fh = path.join(canal, 'historico.json'), h = lerJSON(fh, { videos: [] }), nomeLote = path.basename(LOTE);
  for (const v of serie.videos) {
    const chave = `${nomeLote}/${v.id}-${v.slug}`;
    let e = h.videos.find((x) => x.chave === chave);
    if (!e) { e = { chave, criadoEm: new Date().toISOString().slice(0, 10) }; h.videos.push(e); }
    const pub = lerJSON(path.join(dir(v), 'publicacao', 'publicacao.json'), null);
    if (v.postado) e.postado = v.postado; else if (e.postado) v.postado = e.postado;
    Object.assign(e, { lote: nomeLote, id: v.id, slug: v.slug, titulo: pub?.titulo || v.titulo || v.slug, formato: v.skill, status: estado(v),
      agendamento: v.agendamento || pub?.agendamento || null, projeto: path.relative(canal, dir(v)).replace(/\\/g, '/') });
    const m = mp4(v);
    if (m) {
      const vd = path.join(canal, 'videos'), base = `${nomeLote}_${v.id}-${v.slug}`; fs.mkdirSync(vd, { recursive: true });
      const de = path.join(dir(v), 'out', m);
      if (copiar(de, path.join(vd, base + '.mp4'))) { e.arquivo = `videos/${base}.mp4`; e.duracaoS = Math.round(dur(de) || 0) || e.duracaoS; }
      if (pub?.capa?.vertical && copiar(path.join(dir(v), pub.capa.vertical), path.join(vd, base + '.jpg'))) e.capa = `videos/${base}.jpg`;
    }
  }
  h.videos.sort((a, b) => b.chave.localeCompare(a.chave));
  fs.writeFileSync(fh, JSON.stringify(h, null, 1) + '\n');
  fs.writeFileSync(path.join(canal, 'historico.md'), historicoMd(h, canal));
}

function historicoMd(h, canal) {
  const cm = path.join(canal, 'canal.md');
  const nome = (/^#\s*(.+)/m.exec(fs.existsSync(cm) ? fs.readFileSync(cm, 'utf8') : '') || [])[1]?.trim() || path.basename(canal);
  const n = (k) => h.videos.filter((e) => e.status === k).length;
  const fmt = (x) => (x == null ? '—' : x >= 1e6 ? (x / 1e6).toFixed(1).replace('.', ',') + ' mi' : x >= 1e3 ? (x / 1e3).toFixed(1).replace('.', ',') + ' mil' : String(x));
  const dt = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');
  const linhas = h.videos.map((e) => {
    const yt = e.postado?.youtube ? `[YT](${e.postado.youtube})` : '', tt = e.postado?.tiktok ? `[TT](${e.postado.tiktok})` : '';
    const mt = e.metricas?.youtube, ya = e.metricas?.youtubeAnalytics;
    return `| ${dt(e.postado?.data || e.agendamento?.youtube)} | ${e.lote} #${e.id} | ${String(e.titulo).replace(/\|/g, '/')} | ${e.formato || '—'} | ${e.status} | ${[yt, tt].filter(Boolean).join(' ') || '—'} | ${mt ? `${fmt(mt.views)} (${fmt(mt.viewsDia)}/dia, ${dt(mt.em)})` : '—'}${ya?.assistidoPct != null ? ` · ${Math.round(ya.assistidoPct)} % assistido` : ''} | ${e.arquivo ? `[mp4](${e.arquivo})` : '—'} |`;
  });
  const comViews = h.videos.filter((e) => e.metricas?.youtube?.viewsDia != null).sort((a, b) => b.metricas.youtube.viewsDia - a.metricas.youtube.viewsDia);
  return [`# Histórico — ${nome}`, '', `${h.videos.length} vídeo(s): ${n('postado')} no ar, ${n('agendado')} agendado(s), ${n('publicacao-ok') + n('pronto') + n('enviado-privado')} pronto(s) para postar, ${h.videos.length - n('postado') - n('agendado') - n('publicacao-ok') - n('pronto') - n('enviado-privado')} em produção. Atualizado em ${new Date().toLocaleString('pt-BR')}.`, '',
    'Gerado pelo lote.mjs (não edite à mão). Data = publicação, ou agendamento se ainda não foi ao ar. Views: `yt.mjs meus <canal>`; % assistido: `youtube.mjs metricas <canal>`.', '',
    '| Data | Lote | Título | Formato | Status | Links | Views YT | Arquivo |', '|---|---|---|---|---|---|---|---|', ...linhas,
    ...(comViews.length ? ['', '## Melhores por views/dia', '', ...comViews.slice(0, 5).map((e, i) => `${i + 1}. ${e.titulo} — ${fmt(e.metricas.youtube.viewsDia)}/dia (${e.formato})`)] : []), ''].join('\n');
}

function postado() {
  const id = pos[0], v = serie.videos.find((x) => x.id === id || x.slug === id);
  if (!v) { console.log(`Vídeo "${id}" não está neste lote (ids: ${serie.videos.map((x) => x.id).join(', ')})`); process.exit(1); }
  if (opts.yt && !ytId(opts.yt)) { console.log('Link do YouTube não reconhecido: ' + opts.yt); process.exit(1); }
  v.postado = { ...(v.postado || {}), data: opts.data || v.postado?.data || new Date().toISOString().slice(0, 10) };
  if (opts.yt) { v.postado.youtube = opts.yt; v.postado.youtubeId = ytId(opts.yt); }
  if (opts.tt) v.postado.tiktok = opts.tt;
  console.log(`${v.id}: postado em ${v.postado.data}${opts.yt ? ' · YT ' + opts.yt : ''}${opts.tt ? ' · TT ' + opts.tt : ''}`);
  status();
}

function historico() {
  const canal = path.resolve(arq), pl = path.join(canal, 'lotes');
  if (!fs.existsSync(pl)) { console.log(`Não achei ${pl}. Passe a pasta do canal (a que tem canal.md e lotes/).`); process.exit(1); }
  const lotes = fs.readdirSync(pl).filter((d) => fs.existsSync(path.join(pl, d, 'serie.json'))).sort();
  for (const l of lotes) { usarLote(path.join(pl, l, 'serie.json')); for (const v of serie.videos) v.status = estado(v); salvar(); }
  console.log(fs.readFileSync(path.join(canal, 'historico.md'), 'utf8'));
}

// ---------- envio para o YouTube (youtube.mjs da skill publicacao) ----------
function registrar(v, reg) {
  const quando = v.agendamento?.youtube && reg.publicaEm && Date.parse(v.agendamento.youtube) === Date.parse(reg.publicaEm) ? v.agendamento.youtube : reg.publicaEm || reg.enviadoEm;
  v.postado = { ...(v.postado || {}), data: quando.slice(0, 10), youtube: reg.url, youtubeId: reg.id, publicaEm: reg.publicaEm || null };
  if (!reg.publicaEm) v.postado.privado = true; else delete v.postado.privado;
}

function enviar() {
  const yt = opts.youtube ? path.resolve(opts.youtube) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../publicacao/tools/youtube.mjs');
  if (!fs.existsSync(yt)) { console.log(`Não achei ${yt} (skill publicacao). Passe --youtube <caminho do youtube.mjs>.`); process.exit(1); }
  const canal = canalDe(LOTE), extra = canal ? ['--canal', canal] : [];
  for (const v of alvo()) {
    const fy = path.join(dir(v), 'publicacao', 'youtube.json'), ja = lerJSON(fy, null);
    if (ja?.id) { // já enviado: só registra e publica o comentário que estava esperando o vídeo ir ao ar
      registrar(v, ja);
      if (ja.comentarioPendente && !(ja.publicaEm && Date.parse(ja.publicaEm) > Date.now())) spawnSync(process.execPath, [yt, 'comentar', dir(v), ...extra], { stdio: 'inherit' });
      continue;
    }
    const e = estado(v);
    if (e !== 'publicacao-ok') { if (ids) console.log(`${v.id}: está em "${e}", precisa de publicacao-ok para enviar`); continue; }
    log(`${v.id}: enviando para o YouTube`);
    const r = spawnSync(process.execPath, [yt, 'enviar', dir(v), ...extra], { encoding: 'utf8', maxBuffer: 1 << 24 });
    const saida = (r.stdout || '') + (r.stderr || '');
    process.stdout.write(saida); fs.appendFileSync(path.join(LOTE, 'lote.log'), saida + '\n');
    const novo = lerJSON(fy, null);
    if (r.status || !novo?.id) {
      log(`${v.id}: envio FALHOU`);
      if (r.status === 3 || /cota|login|limite de uploads/i.test(saida)) { log('parando o envio: resolva o problema acima e rode de novo (os já enviados não sobem de novo)'); break; }
      continue;
    }
    registrar(v, novo); salvar();
    log(`${v.id}: ${novo.url}${novo.publicaEm ? ' · vai ao ar ' + (v.agendamento?.youtube || novo.publicaEm) : ' · PRIVADO (sem agendamento)'}`);
  }
  status();
}

// ---------- limpeza de disco ----------
const LIXO = ['frames', 'stills', 'node_modules', 'out/music.wav', 'out/sfx.wav', 'out/premix.wav', 'out/voice44.wav', 'out/mix_final.wav'];
function tamanho(f) {
  const st = fs.statSync(f);
  return st.isDirectory() ? fs.readdirSync(f).reduce((s, x) => s + tamanho(path.join(f, x)), 0) : st.size;
}
const mb = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB');

function limpar() {
  const series = SERIE ? [SERIE] : fs.readdirSync(path.join(arq, 'lotes')).sort().map((d) => path.join(arq, 'lotes', d, 'serie.json')).filter((f) => fs.existsSync(f));
  let total = 0, n = 0;
  for (const s of series) {
    usarLote(s);
    let mudou = false;
    for (const v of alvo()) {
      const e = estado(v);
      if (!(e === 'postado' || (opts['incluir-agendados'] && e === 'agendado'))) continue;
      // trava: só limpa se o MP4 final está guardado, igual, em <canal>/videos/
      const canal = canalDe(LOTE), m = mp4(v), guardado = canal && m && path.join(canal, 'videos', `${path.basename(LOTE)}_${v.id}-${v.slug}.mp4`);
      if (!guardado || !fs.existsSync(guardado) || fs.statSync(guardado).size !== fs.statSync(path.join(dir(v), 'out', m)).size) {
        console.log(`${path.basename(LOTE)} ${v.id}-${v.slug}: pulado, o MP4 final não está guardado em <canal>/videos/ (rode "lote.mjs status" para copiar)`); continue;
      }
      const itens = LIXO.map((f) => path.join(dir(v), f)).filter((f) => fs.existsSync(f)).map((f) => [f, tamanho(f)]).filter(([, t]) => t > 0);
      if (!itens.length) continue;
      const t = itens.reduce((x, [, b]) => x + b, 0); total += t; n++;
      console.log(`${path.basename(LOTE)} ${v.id}-${v.slug}: ${mb(t)} (${itens.map(([f]) => path.relative(dir(v), f).replace(/\\/g, '/')).join(', ')})`);
      if (opts.apagar) { for (const [f] of itens) fs.rmSync(f, { recursive: true, force: true }); v.limpo = new Date().toISOString().slice(0, 10); mudou = true; }
    }
    if (mudou) salvar();
  }
  if (!n) console.log('Nada para limpar (só entram vídeos já no ar, com o MP4 guardado em <canal>/videos/).');
  else console.log(opts.apagar ? `Apagado: ${mb(total)} de ${n} vídeo(s). Roteiro, voz, story.js, publicacao/ e o MP4 ficaram.` : `${n} vídeo(s), ${mb(total)} a liberar. Nada foi apagado: rode de novo com --apagar.`);
}

const cmds = { status, vozes, narrar, timing, render, calendario, postado, enviar, limpar, historico };
if (!cmds[cmd]) { console.log('Comando desconhecido: ' + cmd); process.exit(1); }
cmds[cmd]();
