// Módulos sem efeito colateral: moldes de gancho, conta da cota do Google e leitura da saída do Claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { moldeDaFrase, primeiraFrase } from '../skills/canal-producao/tools/moldes.mjs';
import { registrarCota, lerCota, custoDe, diaPacifico, zeraEm, CUSTO_ENVIO } from '../skills/canal-painel/tools/cota.mjs';
import { criarLeitor, textoNegadas, resumoFerramenta } from '../skills/canal-painel/tools/claude-saida.mjs';

test('moldes: o tipo do gancho pela 1ª frase', () => {
  const casos = {
    'E se a Lua sumisse amanhã?': 'e-se',
    'Por que o céu é azul?': 'pergunta',
    'Ninguém te conta o que tem embaixo do Louvre.': 'segredo',
    'A maioria das pessoas lava o arroz errado.': 'erro-comum',
    'Em mil novecentos e vinte e cinco, um homem vendeu a Torre Eiffel.': 'historia',
    'Parece uma pedra, mas está vivo.': 'contraste',
    'Esse cara ficou 29 anos escondido na selva.': 'numero',
    'Os polvos sonham enquanto dormem.': 'afirmacao',
  };
  for (const [frase, molde] of Object.entries(casos)) assert.equal(moldeDaFrase(frase), molde, frase);
  assert.equal(moldeDaFrase(''), null);
  assert.equal(primeiraFrase('Os polvos sonham. E muito.'), 'Os polvos sonham.');
});

test('cota: soma o gasto do dia e zera no dia seguinte (horário do Pacífico)', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cota-')), '.painel', 'cota.json');
  assert.equal(custoDe('search'), 100);
  assert.equal(custoDe('videos.insert'), 1600);
  assert.equal(custoDe('channels.list'), 1);
  assert.equal(CUSTO_ENVIO, 1650);
  registrarCota('search', { arquivo: f });
  registrarCota('videos.insert', { arquivo: f });
  registrarCota('videos.list', { arquivo: f, unidades: 3 });
  const c = lerCota(f);
  assert.equal(c.unidades, 1703);
  assert.deepEqual(c.porTipo, { search: 100, 'videos.insert': 1600, 'videos.list': 3 });
  assert.equal(c.dia, diaPacifico());
  fs.writeFileSync(f, JSON.stringify({ dia: '2000-01-01', unidades: 9999, porTipo: {} }));
  assert.equal(lerCota(f).unidades, 0); // dia velho: zerou
  const z = Date.parse(zeraEm());
  assert.ok(z > Date.now() && z - Date.now() <= 25 * 3600e3);
});

test('cota: o arquivo segue DARK_SHARK_COTA ou a pasta dos canais', async () => {
  const { arquivoCota } = await import('../skills/canal-painel/tools/cota.mjs');
  const antes = process.env.DARK_SHARK_COTA;
  try {
    delete process.env.DARK_SHARK_COTA;
    assert.equal(arquivoCota({ canal: '/x/canais/meu' }), path.resolve('/x/canais/.painel/cota.json'));
    process.env.DARK_SHARK_COTA = '/y/cota.json';
    assert.equal(arquivoCota({ canal: '/x/canais/meu' }), path.resolve('/y/cota.json'));
  } finally { if (antes === undefined) delete process.env.DARK_SHARK_COTA; else process.env.DARK_SHARK_COTA = antes; }
});

test('saída do Claude: log legível, linhas quebradas entre pedaços e permissões negadas', () => {
  const ev = [
    { type: 'system', subtype: 'init' },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'Vou narrar o vídeo 01.' }, { type: 'tool_use', name: 'Bash', input: { command: 'curl https://x' } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', is_error: true, content: 'This command requires approval' }] } },
    { type: 'assistant', message: { content: [{ type: 'text', text: 'Não consegui.' }] } },
    { type: 'result', subtype: 'success', is_error: false, result: 'Não consegui.', permission_denials: [{ tool_name: 'Bash', tool_input: { command: 'curl https://x' } }, { tool_name: 'Bash', tool_input: { command: 'curl https://x' } }] },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n';
  const l = criarLeitor();
  const meio = Math.floor(ev.length / 2);
  const linhas = [...l.ler(ev.slice(0, meio)), ...l.ler(ev.slice(meio)), ...l.fim()];
  assert.deepEqual(linhas, ['Vou narrar o vídeo 01.\n→ Bash: curl https://x', '  ✗ This command requires approval', 'Não consegui.', '\n[resultado] (o texto acima)']);
  assert.equal(l.estado.resultado.erro, false);
  assert.equal(l.estado.resultado.negadas.length, 2);
  const txt = textoNegadas('Montar vídeo 01', l.estado.resultado.negadas);
  assert.equal(txt.match(/- Bash: curl https:\/\/x/g).length, 1); // repetido aparece uma vez
  assert.equal(textoNegadas('x', []), '');
  assert.equal(resumoFerramenta('Write', { file_path: 'a/b.json' }), 'Write: a/b.json');
});

test('saída do Claude: resultado com erro marca a tarefa como falha', () => {
  const l = criarLeitor();
  l.ler(JSON.stringify({ type: 'result', subtype: 'error_max_turns', is_error: true, result: '' }) + '\n');
  assert.equal(l.estado.resultado.erro, true);
});
