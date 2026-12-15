// Dark Shark (app.mjs) de ponta a ponta: sobe o app numa pasta temporária, com um "claude" falso, e usa a API.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { criarCanal, gravarJSON, APP } from './ajuda.mjs';

const WIN = process.platform === 'win32'; // o claude falso é um script sh
let app, base, codigo, c;

const api = async (metodo, rota, corpo) => {
  const r = await fetch(base + rota, { method: metodo, headers: { 'x-painel': codigo }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { status: r.status, json: await r.json() };
};
const esperar = async (cond, ms = 8000) => { const fim = Date.now() + ms; while (Date.now() < fim) { const x = await cond(); if (x) return x; await new Promise((ok) => setTimeout(ok, 100)); } throw new Error('tempo esgotado'); };

before(async () => {
  if (WIN) return;
  const ids = ['01', '02', '03', '04', '05', '06', '07'];
  c = criarCanal({ lote: 'l1', videos: ids.map((id) => ({ id, slug: 'v', roteiroAprovado: true })) });
  for (const id of ids) { // 7 vídeos prontos para subir (MP4 + publicacao.json)
    const d = c.video(`${id}-v`);
    fs.mkdirSync(path.join(d, 'out'), { recursive: true }); fs.writeFileSync(path.join(d, 'out', `${id}-v.mp4`), '');
    gravarJSON(path.join(d, 'publicacao', 'publicacao.json'), { titulo: 'x' });
  }
  // claude falso: devolve stream-json com a variável da trava e um comando negado
  const falso = path.join(c.raiz, 'claude-falso.sh');
  fs.writeFileSync(falso, `#!/bin/sh
cat > /dev/null
echo '{"type":"system","subtype":"init"}'
echo "{\\"type\\":\\"assistant\\",\\"message\\":{\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"trava=$DARK_SHARK_SEM_ENVIO\\"},{\\"type\\":\\"tool_use\\",\\"name\\":\\"Bash\\",\\"input\\":{\\"command\\":\\"curl x\\"}}]}}"
echo '{"type":"result","subtype":"success","is_error":false,"result":"feito","permission_denials":[{"tool_name":"Bash","tool_input":{"command":"curl x"}}]}'
`);
  fs.chmodSync(falso, 0o755);
  gravarJSON(path.join(c.canais, '.painel', 'config.json'), { claude: falso, voiceStudio: 'http://127.0.0.1:9/' });
  const porta = 40000 + Math.floor(Math.random() * 20000);
  base = `http://127.0.0.1:${porta}`;
  app = spawn(process.execPath, [APP, c.canais, '--porta', String(porta), '--nao-abrir'], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, DARK_SHARK_COTA: '', VOICESTUDIO_URL: '' } });
  await new Promise((ok, falha) => { app.stdout.on('data', (b) => { if (/Dark Shark em/.test(b)) ok(); }); app.on('exit', (code) => falha(new Error('app saiu: ' + code))); });
  codigo = /[0-9a-f]{36}/.exec(await (await fetch(base + '/')).text())[0];
});
after(() => app?.kill());

test('app: sem o código da sessão, a API recusa', { skip: WIN }, async () => {
  const r = await fetch(base + '/api/estado');
  assert.equal(r.status, 403);
});

test('app: "Subir" no lote todo conta todos os vídeos prontos no limite do dia', { skip: WIN }, async () => {
  const r = await api('POST', '/api/lote/acao', { canal: 'teste', lote: 'l1', acao: 'enviar' });
  assert.equal(r.status, 429);
  assert.match(r.json.erro, /este (envio )?tem 7/);
});

test('app: mostra a cota do Google e barra o envio que não cabe nela', { skip: WIN }, async () => {
  gravarJSON(path.join(c.canais, '.painel', 'cota.json'), { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()), unidades: 9000, porTipo: { search: 9000 } });
  const e = await api('GET', '/api/estado');
  assert.equal(e.json.uploads.unidades, 9000);
  assert.equal(e.json.uploads.cabem, 0);
  const r = await api('POST', '/api/lote/acao', { canal: 'teste', lote: 'l1', acao: 'enviar', ids: ['01'] });
  assert.equal(r.status, 429);
  assert.match(r.json.erro, /cota do Google/);
  fs.rmSync(path.join(c.canais, '.painel', 'cota.json'));
});

test('app: um só endereço do Voice Studio (config.json) para o app e o verificador', { skip: WIN }, async () => {
  const v = await api('GET', '/api/verificar');
  const vs = JSON.stringify(v.json).match(/não respondeu em ([^"]+)/)?.[1];
  assert.equal(vs, 'http://127.0.0.1:9');
});

test('app: tarefa do Claude roda com a trava de envio, log legível e permissões negadas no pendencias.md', { skip: WIN }, async () => {
  const r = await api('POST', '/api/claude', { canal: 'teste', lote: 'l1', tipo: 'livre', extra: 'teste' });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  const t = await esperar(async () => { const x = (await api('GET', `/api/tarefa?id=${r.json.id}`)).json; return x.estado !== 'rodando' && x.estado !== 'na-fila' && x; });
  assert.equal(t.estado, 'ok', t.log);
  assert.match(t.log, /trava=1/);
  assert.match(t.log, /→ Bash: curl x/);
  assert.match(t.log, /\[permissão negada\]/);
  assert.match(fs.readFileSync(path.join(c.lote, 'pendencias.md'), 'utf8'), /- Bash: curl x/);
  const p = await api('GET', '/api/producao?canal=teste');
  assert.match(p.json.lotes[0].pendencias, /curl x/); // aparece no lote, no app
});

test('app: aprovar roteiro grava no serie.json sem deixar arquivo temporário', { skip: WIN }, async () => {
  const r = await api('POST', '/api/roteiro/aprovar', { canal: 'teste', lote: 'l1', ids: ['01'], aprovado: false });
  assert.equal(r.json.n, 1);
  const s = JSON.parse(fs.readFileSync(c.serie, 'utf8'));
  assert.equal(s.videos[0].roteiroAprovado, undefined);
  assert.deepEqual(fs.readdirSync(c.lote).filter((f) => f.endsWith('.tmp')), []);
});
