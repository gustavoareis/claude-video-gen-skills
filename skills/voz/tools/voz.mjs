// Gera narração pela API local do Voice Studio (http://localhost:3900, só com o app aberto neste PC).
//
//   node voz.mjs saude                                           o Voice Studio está respondendo?
//   node voz.mjs vozes                                           lista vozes e perfis (o usuário escolhe uma vez; vai no canal.md)
//   node voz.mjs gerar <texto.txt> <saida.wav> [--voz <id>] [--idioma pt] [--estilo "<instrução>"] [--modelo <engine>] [--velocidade 1]
//
// Endereço: variável VOICESTUDIO_URL (padrão http://localhost:3900; o app usa a porta de OMNIVOICE_PORT se ela foi mudada).
// Texto acima de ~3.500 caracteres é dividido no fim de frases e as partes são juntadas em ordem, sem mexer na voz.
// Sai com código 4 se o Voice Studio não estiver aberto.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const BASE = (process.env.VOICESTUDIO_URL || `http://localhost:${process.env.OMNIVOICE_PORT || 3900}`).replace(/\/$/, '');
const args = process.argv.slice(2), cmd = args[0], opts = {}, pos = [];
for (let i = 1; i < args.length; i++) { if (args[i].startsWith('--')) opts[args[i].slice(2)] = args[++i]; else pos.push(args[i]); }
const sair = (m, c = 1) => { console.error(m); process.exit(c); };
const FECHADO = `O Voice Studio não respondeu em ${BASE}. Abra o app neste PC (a API local só funciona com ele aberto) e rode de novo.`;

async function req(rota, init = {}, ms = 15e3) {
  try { return await fetch(BASE + rota, { ...init, signal: AbortSignal.timeout(ms) }); }
  catch (e) { if (/abort|timeout/i.test(e.name + e.message) && ms > 60e3) throw new Error(`a geração passou de ${Math.round(ms / 60e3)} min`); sair(FECHADO, 4); }
}

async function saude() {
  const r = await req('/v1/audio/voices');
  console.log(r.ok ? `Voice Studio respondendo em ${BASE}` : `Voice Studio respondeu ${r.status} em ${BASE}`);
  if (!r.ok) process.exit(1);
}

async function vozes() {
  for (const [titulo, rota] of [['Vozes', '/v1/audio/voices'], ['Perfis (clonadas/criadas)', '/profiles']]) {
    const r = await req(rota); if (!r.ok) { console.log(`${titulo}: ${r.status}`); continue; }
    const j = await r.json().catch(() => null), lista = Array.isArray(j) ? j : j?.voices || j?.profiles || j?.data || j?.items || [];
    console.log(`\n## ${titulo} (${lista.length})`);
    for (const v of lista) console.log(`- ${v.id ?? v.profile_id ?? v.name}${v.name && v.id ? ` — ${v.name}` : ''}${v.language || v.lang ? ` (${v.language || v.lang})` : ''}${v.engine ? ` [${v.engine}]` : ''}`);
  }
}

function partes(texto, max = 3500) {
  const out = []; let atual = '';
  for (const frase of texto.match(/[^.!?…\n]+[.!?…]*\s*|\n+/g) || [texto]) {
    if ((atual + frase).length > max && atual.trim()) { out.push(atual.trim()); atual = ''; }
    atual += frase;
  }
  if (atual.trim()) out.push(atual.trim());
  return out;
}

async function audioDaResposta(r) { // a doc não fixa o formato da resposta: aceita bytes de áudio ou JSON com base64/url/caminho
  const tipo = r.headers.get('content-type') || '';
  if (!/json/.test(tipo)) return Buffer.from(await r.arrayBuffer());
  const j = await r.json();
  const b64 = j.audio || j.data || j.audio_base64 || j.b64_json;
  if (typeof b64 === 'string' && b64.length > 100) return Buffer.from(b64.replace(/^data:[^,]+,/, ''), 'base64');
  const url = j.url || j.audio_url, arq = j.path || j.file || j.output_path;
  if (url) { const a = await req(url.startsWith('http') ? url.slice(BASE.length) : url, {}, 120e3); return Buffer.from(await a.arrayBuffer()); }
  if (arq && fs.existsSync(arq)) return fs.readFileSync(arq);
  throw new Error('resposta do Voice Studio em formato desconhecido: ' + JSON.stringify(j).slice(0, 300));
}

async function gerar() {
  const [entrada, saida] = pos;
  if (!entrada || !saida) sair('Uso: gerar <texto.txt> <saida.wav> [--voz <id>] [--idioma pt] [--estilo "..."]');
  const texto = fs.readFileSync(entrada, 'utf8').trim();
  if (!texto) sair(`${entrada} está vazio.`);
  if (/[#*<>\[\]]/.test(texto)) console.log('AVISO: o texto tem #, *, <, > ou colchetes; o Voice Studio pode ler isso em voz alta.');
  await saude();
  const blocos = partes(texto), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-')), arqs = [];
  for (const [i, b] of blocos.entries()) {
    const corpo = { model: opts.modelo || 'omnivoice', input: b, voice: opts.voz || 'default', response_format: 'wav', language: opts.idioma || 'pt' };
    if (opts.estilo) corpo.instruct = opts.estilo;
    if (opts.velocidade) corpo.speed = +opts.velocidade;
    process.stdout.write(`  parte ${i + 1}/${blocos.length} (${b.length} caracteres)... `);
    const t0 = Date.now();
    const r = await req('/v1/audio/speech', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer local' }, body: JSON.stringify(corpo) }, 30 * 60e3);
    if (!r.ok) { const e = await r.text().catch(() => ''); sair(`\nVoice Studio recusou (${r.status}): ${e.slice(0, 400)}`); }
    const f = path.join(tmp, `p${String(i).padStart(3, '0')}.wav`);
    fs.writeFileSync(f, await audioDaResposta(r)); arqs.push(f);
    console.log(`ok em ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  fs.mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
  const ff = (a) => spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8' });
  let r;
  if (arqs.length === 1) r = ff(['-i', arqs[0], '-c:a', 'pcm_s16le', saida]); // normaliza o contêiner (mp3/ogg disfarçado vira wav), sem filtro
  else {
    const lista = path.join(tmp, 'lista.txt');
    fs.writeFileSync(lista, arqs.map((a) => `file '${a.replace(/\\/g, '/')}'`).join('\n'));
    r = ff(['-f', 'concat', '-safe', '0', '-i', lista, '-c:a', 'pcm_s16le', saida]);
  }
  if (r.status) sair('ffmpeg falhou: ' + r.stderr);
  fs.rmSync(tmp, { recursive: true, force: true });
  const d = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', saida], { encoding: 'utf8' }).stdout.trim();
  const palavras = texto.split(/\s+/).length, est = palavras / 2.8;
  console.log(`${saida}: ${(+d).toFixed(1)} s (estimado ${est.toFixed(0)} s para ${palavras} palavras)${+d > est * 1.2 ? ' · ATENÇÃO: mais de 20 % mais longa' : +d < est * 0.8 ? ' · ATENÇÃO: mais de 20 % mais curta' : ''}`);
}

const cmds = { saude, vozes, gerar };
if (!cmds[cmd]) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0]); process.exit(cmd ? 1 : 0); }
cmds[cmd]().catch((e) => sair(e.message));
