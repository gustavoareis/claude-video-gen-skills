// Valida <projeto>/publicacao/publicacao.json contra os limites do YouTube e do TikTok e gera publicacao.md
// (tudo pronto para copiar e colar na hora de subir).
//
//   node validar.mjs <projeto>
//
// Sai com código 1 se houver erro (algo que a plataforma recusaria), 0 com ou sem avisos.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const projeto = path.resolve(process.argv[2] || '.');
const arq = path.join(projeto, 'publicacao', 'publicacao.json');
if (!fs.existsSync(arq)) { console.error('Não achei ' + arq); process.exit(1); }
let p;
try { p = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch (e) { console.error('publicacao.json inválido: ' + e.message); process.exit(1); }
const erros = [], avisos = [];
const yt = p.youtube || {}, tt = p.tiktok || {};
const len = (s) => [...(s || '')].length;
const CATEGORIAS = { 1: 'Filmes e animação', 22: 'Pessoas e blogs', 23: 'Comédia', 24: 'Entretenimento', 27: 'Educação', 28: 'Ciência e tecnologia' };

// ---------- formato: Short (vertical, até 180 s) ou vídeo longo (horizontal 16:9) ----------
const abs = (f) => (f ? path.resolve(projeto, f) : null);
const probe = (f) => { try { const [w, h, d] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0:s=,', f]).toString().trim().split(/[,\n]/).filter(Boolean); return { w: +w, h: +h, d: +d }; } catch { return null; } };
const vid = abs(p.video), info = vid && fs.existsSync(vid) ? probe(vid) : null;
const longo = p.formato === 'longo' || (info ? info.w > info.h : false);

// ---------- YouTube ----------
if (!yt.titulo) erros.push('youtube.titulo vazio');
else {
  if (len(yt.titulo) > 100) erros.push(`youtube.titulo tem ${len(yt.titulo)} caracteres (máx. 100)`);
  else if (len(yt.titulo) > (longo ? 70 : 60)) avisos.push(`youtube.titulo tem ${len(yt.titulo)} caracteres: ${longo ? 'na busca e nos sugeridos só ~60-70 aparecem' : 'no feed de Shorts só ~40-60 aparecem'}`);
  if (/[<>]/.test(yt.titulo)) erros.push('youtube.titulo não pode ter < ou >');
}
const desc = yt.descricao || '';
if (Buffer.byteLength(desc) > 5000) erros.push(`youtube.descricao tem ${Buffer.byteLength(desc)} bytes (máx. 5000)`);
if (/[<>]/.test(desc)) erros.push('youtube.descricao não pode ter < ou >');
if (!desc.trim()) avisos.push('youtube.descricao vazia');
// capítulos (vídeo longo): linhas "00:00 Título" na descrição; o YouTube só mostra se forem válidos
const caps = desc.split('\n').map((l) => /^\s*((?:\d+:)?\d{1,2}:\d{2})\s+\S/.exec(l)?.[1]).filter(Boolean).map((t) => t.split(':').map(Number).reduce((a, b) => a * 60 + b, 0));
if (caps.length) {
  if (caps[0] !== 0) erros.push('capítulos: o primeiro tem que ser 00:00');
  if (caps.length < 3) avisos.push(`capítulos: só ${caps.length} (o YouTube pede pelo menos 3)`);
  if (caps.some((t, i) => i && t - caps[i - 1] < 10)) avisos.push('capítulos: cada um precisa ter 10 s ou mais, e em ordem');
  if (info && caps[caps.length - 1] >= info.d) erros.push('capítulos: o último começa depois do fim do vídeo');
} else if (longo && info && info.d > 180) avisos.push('vídeo longo sem capítulos na descrição (cole o capitulos.txt: "00:00 Introdução" ...)');
const hashDesc = desc.match(/#[\p{L}\p{N}_]+/gu) || [];
if (hashDesc.length > 15) erros.push(`a descrição tem ${hashDesc.length} hashtags: acima de 15 o YouTube ignora todas`);
else if (hashDesc.length > 5) avisos.push(`${hashDesc.length} hashtags na descrição: use 3-5 (as 3 primeiras aparecem acima do título)`);
const tags = yt.tags || [];
const tagsChars = tags.reduce((s, t) => s + len(t) + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);
if (tagsChars > 500) erros.push(`youtube.tags somam ${tagsChars} caracteres (máx. 500)`);
if (tags.some((t) => /[<>,]/.test(t))) erros.push('youtube.tags não podem ter < > ou vírgula');
if (typeof yt.paraCriancas !== 'boolean') erros.push('youtube.paraCriancas precisa ser true ou false (decisão do usuário, fica no canal.md)');
if (typeof yt.conteudoSintetico !== 'boolean') avisos.push('youtube.conteudoSintetico não definido (true só se houver cena realista que pareça real: pessoa, lugar ou evento)');
if (yt.categoriaId && !CATEGORIAS[yt.categoriaId]) avisos.push(`youtube.categoriaId ${yt.categoriaId} fora das usuais (${Object.entries(CATEGORIAS).map(([k, v]) => k + '=' + v).join(', ')})`);

// ---------- TikTok ----------
const legenda = tt.legenda || '';
if (!legenda.trim() && !longo) erros.push('tiktok.legenda vazia');
if (len(legenda) > 4000) erros.push(`tiktok.legenda tem ${len(legenda)} caracteres (máx. 4000)`);
else if (len(legenda) > 2200) avisos.push(`tiktok.legenda tem ${len(legenda)} caracteres: acima de 2200 não passa por ferramentas de agendamento/API`);
const hashTt = legenda.match(/#[\p{L}\p{N}_]+/gu) || [];
if (hashTt.length > 8) avisos.push(`${hashTt.length} hashtags no TikTok: 3-6 relevantes funcionam melhor`);

// ---------- arquivos ----------
if (!vid || !fs.existsSync(vid)) erros.push(`vídeo não encontrado: ${p.video || '(campo video vazio)'}`);
else if (info) {
  if (!longo && info.h <= info.w) avisos.push(`vídeo ${info.w}x${info.h} não é vertical: não entra como Short`);
  if (!longo && info.d > 180) erros.push(`vídeo tem ${info.d.toFixed(1)} s: Shorts aceitam até 180 s`);
  if (longo && info.d > 15 * 60) avisos.push(`vídeo tem ${Math.round(info.d / 60)} min: acima de 15 min o canal precisa estar verificado (telefone)`);
}
for (const [k, wh] of [['vertical', [1080, 1920]], ['horizontal', [1280, 720]]]) {
  const f = abs(p.capa?.[k]);
  if (!f || !fs.existsSync(f)) {
    if (longo && k === 'horizontal') erros.push(`vídeo longo sem capa horizontal 1280x720 (${p.capa?.[k] || 'sem campo'}): é ela que vende o vídeo`);
    else if (!longo) avisos.push(`capa ${k} não encontrada (${p.capa?.[k] || 'sem campo'})`);
    continue;
  }
  const i = probe(f);
  if (i && (i.w !== wh[0] || i.h !== wh[1])) avisos.push(`capa ${k} tem ${i.w}x${i.h} (esperado ${wh.join('x')})`);
  if (fs.statSync(f).size > 2e6) erros.push(`capa ${k} passa de 2 MB (limite do YouTube)`);
}

for (const v of p.capa?.variantes || []) if (!fs.existsSync(abs(v))) avisos.push(`variação de capa não encontrada: ${v}`);

// ---------- publicacao.md ----------
const bloco = (s) => '```\n' + (s || '') + '\n```';
const md = [
  `# Publicação: ${p.titulo || yt.titulo || path.basename(projeto)}`, '',
  `- Vídeo: \`${p.video || '—'}\``,
  `- Formato: ${longo ? 'vídeo longo (16:9)' : 'Short (vertical)'}`,
  `- Capa vertical (Shorts/TikTok): \`${p.capa?.vertical || '—'}\` · horizontal (YouTube): \`${p.capa?.horizontal || '—'}\``,
  p.capa?.variantes?.length ? `- Outras capas (teste A/B): ${p.capa.variantes.map((v) => '`' + v + '`').join(', ')}` : null,
  p.agendamento ? `- Agendamento: ${Object.entries(p.agendamento).map(([k, v]) => `${k} ${v}`).join(' · ')}` : null,
  '', longo ? '## YouTube' : '## YouTube Shorts', '', '**Título**', bloco(yt.titulo), '**Descrição**', bloco(desc), '**Tags**', bloco(tags.join(', ')),
  `- Categoria: ${yt.categoriaId ? `${yt.categoriaId} (${CATEGORIAS[yt.categoriaId] || '?'})` : '—'} · Idioma: ${yt.idioma || 'pt-BR'}`,
  `- Conteúdo para crianças: **${yt.paraCriancas === true ? 'Sim' : yt.paraCriancas === false ? 'Não' : 'DEFINIR'}** · Conteúdo alterado/sintético realista: **${yt.conteudoSintetico ? 'Sim' : 'Não'}**`,
  yt.playlist ? `- Playlist: ${yt.playlist}` : null,
  yt.comentarioFixado ? `\n**Comentário fixado**\n${bloco(yt.comentarioFixado)}` : null,
  ...(legenda.trim() ? ['', '## TikTok', '', '**Legenda**', bloco(legenda), tt.comentarioFixado ? `**Comentário fixado**\n${bloco(tt.comentarioFixado)}` : null] : []),
  p.titulosAlternativos?.length ? `\n## Títulos alternativos (teste A/B)\n\n${p.titulosAlternativos.map((t) => `- ${t}`).join('\n')}` : null,
].filter((l) => l !== null).join('\n');
fs.writeFileSync(path.join(projeto, 'publicacao', 'publicacao.md'), md + '\n');

for (const e of erros) console.log('ERRO: ' + e);
for (const a of avisos) console.log('aviso: ' + a);
console.log(`${erros.length ? 'Corrija os erros acima.' : 'OK.'} ${path.join(projeto, 'publicacao', 'publicacao.md')} atualizado.`);
process.exit(erros.length ? 1 : 0);
