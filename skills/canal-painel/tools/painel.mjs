// Painel de todos os canais: uma página HTML (sem servidor) com o que postar hoje, o calendário, os lotes em
// andamento, os moldes de gancho que seguram e o desempenho. Lê só os arquivos que as outras skills gravam.
//
//   node painel.mjs [<pastaDosCanais | pastaDoCanal>] [--abrir] [--quieto]
//
// Padrão: ~/canais → grava ~/canais/painel.html. As capas vêm de <canal>/videos/*.jpg (caminho relativo, então
// abra o arquivo dali mesmo). O lote.mjs refaz o painel sozinho depois de status, postado, enviar, calendario e
// historico; o semana.mjs refaz no fim. --abrir abre no navegador.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { canaisEm, ehCanal, lerCanal, ultimoRelatorio, MOLDES } from './dados.mjs';

const args = process.argv.slice(2), pos = args.filter((a) => !a.startsWith('--')), flag = (f) => args.includes('--' + f);
let raiz = path.resolve(pos[0] || path.join(os.homedir(), 'canais'));
if (ehCanal(raiz) && !canaisEm(raiz).some((c) => c !== raiz)) raiz = path.dirname(raiz); // passou um canal: o painel fica na pasta de cima
const canais = canaisEm(raiz);
if (!canais.length) { if (!flag('quieto')) console.log(`Nenhum canal em ${raiz}.`); process.exit(1); }

const dados = canais.map((c) => {
  const d = lerCanal(c), r = ultimoRelatorio(c);
  return { ...d, relatorio: r ? { gerado: r.gerado, disco: r.disco, avisos: r.avisos || [] } : null };
});
const payload = { gerado: new Date().toISOString(), moldes: Object.fromEntries(Object.entries(MOLDES).map(([k, m]) => [k, m.nome])), canais: dados };
const json = JSON.stringify(payload).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel dos canais</title>
<style>
:root {
  color-scheme: light;
  --bg: #f5f5f3; --surface-1: #ffffff; --surface-2: #f0f0ee; --line: #e2e2df;
  --text-primary: #191919; --text-secondary: #666666; --text-tertiary: #8a8a8a;
  --series-1: #257de0; --track: #ececea;
  --good: #0aac23; --warning: #fbb315; --critical: #dc3c3d; --good-text: #006c10; --critical-text: #b42324; --warning-text: #8a5a00;
  --radius: 12px;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) {
    color-scheme: dark;
    --bg: #111111; --surface-1: #191919; --surface-2: #222222; --line: #2e2e2e;
    --text-primary: #efefef; --text-secondary: #9c9c9c; --text-tertiary: #7a7a7a;
    --series-1: #338ced; --track: #2a2a2a; --good-text: #3fcf55; --critical-text: #f07778; --warning-text: #fbc64a;
  }
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; background: var(--bg); color: var(--text-primary); font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
header { position: sticky; top: 0; z-index: 5; background: var(--bg); border-bottom: 1px solid var(--line); }
.topo { max-width: 1240px; margin: 0 auto; padding: 14px 20px; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
h1 { font-size: 18px; margin: 0; letter-spacing: -0.01em; }
.sub { color: var(--text-secondary); font-size: 12px; }
.filtros { display: flex; gap: 6px; flex-wrap: wrap; margin-left: auto; }
.chip { border: 1px solid var(--line); background: var(--surface-1); color: var(--text-primary); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 13px; cursor: pointer; }
.chip[aria-pressed="true"] { background: var(--text-primary); color: var(--surface-1); border-color: var(--text-primary); }
main { max-width: 1240px; margin: 0 auto; padding: 18px 20px 60px; display: grid; gap: 16px; grid-template-columns: repeat(12, 1fr); }
.card { align-self: start; background: var(--surface-1); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px 18px; min-width: 0; }
.card h2 { font-size: 14px; margin: 0 0 12px; display: flex; align-items: baseline; gap: 8px; }
.card h2 .sub { font-weight: 400; }
.s12 { grid-column: span 12; } .s8 { grid-column: span 8; } .s6 { grid-column: span 6; } .s4 { grid-column: span 4; }
@media (max-width: 900px) { .s8, .s6, .s4 { grid-column: span 12; } }
.tiles { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; grid-column: span 12; }
@media (max-width: 700px) { .tiles { grid-template-columns: repeat(2, 1fr); } }
.tile { background: var(--surface-1); border: 1px solid var(--line); border-radius: var(--radius); padding: 14px 16px; }
.tile .v { font-size: 28px; font-weight: 650; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.tile .k { color: var(--text-secondary); font-size: 12px; }
.lista { list-style: none; margin: 0; padding: 0; }
.lista li { display: flex; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid var(--line); }
.lista li:first-child { border-top: 0; }
.thumb { width: 34px; height: 60px; border-radius: 6px; object-fit: cover; background: var(--surface-2); flex: none; }
.thumb.vazio { display: grid; place-items: center; color: var(--text-tertiary); font-size: 11px; }
.grow { flex: 1; min-width: 0; }
.t { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta { color: var(--text-secondary); font-size: 12px; }
.tag { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--surface-2); color: var(--text-secondary); white-space: nowrap; }
.st { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; white-space: nowrap; }
.st i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.st.ok { color: var(--good-text); } .st.ok i { background: var(--good); }
.st.aviso { color: var(--warning-text); } .st.aviso i { background: var(--warning); }
.st.falhou { color: var(--critical-text); } .st.falhou i { background: var(--critical); }
.dia { font-size: 12px; font-weight: 600; color: var(--text-secondary); margin: 12px 0 2px; text-transform: capitalize; }
.dia:first-child { margin-top: 0; }
.feito { text-decoration: line-through; color: var(--text-tertiary); }
.lote { border-top: 1px solid var(--line); padding: 10px 0; } .lote:first-of-type { border-top: 0; padding-top: 0; }
.vid { display: grid; grid-template-columns: 38px 1fr 160px 90px; gap: 10px; align-items: center; padding: 5px 0; }
@media (max-width: 700px) { .vid { grid-template-columns: 30px 1fr 90px; } .vid .st { display: none; } }
.prog { height: 6px; background: var(--track); border-radius: 3px; overflow: hidden; }
.prog b { display: block; height: 100%; background: var(--series-1); border-radius: 3px; }
.barras { display: grid; gap: 8px; }
.barra { display: grid; grid-template-columns: 150px 1fr 54px; gap: 10px; align-items: center; position: relative; }
.barra .nome { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.barra .n { color: var(--text-tertiary); font-size: 11px; }
.barra .trilho { height: 18px; background: var(--track); border-radius: 4px; position: relative; }
.barra .trilho b { position: absolute; inset: 0 auto 0 0; background: var(--series-1); border-radius: 0 4px 4px 0; }
.barra .trilho b.fraco { opacity: .45; }
.barra .trilho .med { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--text-primary); opacity: .55; }
.barra .val { font-variant-numeric: tabular-nums; text-align: right; font-size: 13px; }
.barra:hover .trilho b { filter: brightness(1.1); }
.dica { position: fixed; pointer-events: none; z-index: 20; background: var(--text-primary); color: var(--surface-1); font-size: 12px; padding: 8px 10px; border-radius: 8px; max-width: 280px; display: none; }
.legenda { color: var(--text-secondary); font-size: 12px; margin-top: 10px; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
.legenda .medk { width: 2px; height: 12px; background: var(--text-primary); opacity: .55; display: inline-block; vertical-align: middle; margin-right: 4px; }
.tabwrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th.num, td.num { white-space: nowrap; }
th { text-align: left; font-weight: 600; color: var(--text-secondary); font-size: 12px; padding: 6px 8px; border-bottom: 1px solid var(--line); }
td { padding: 7px 8px; border-bottom: 1px solid var(--line); vertical-align: middle; }
td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
.recs { margin: 0; padding-left: 18px; } .recs li { margin: 4px 0; }
.btn { border: 1px solid var(--line); background: var(--surface-1); color: var(--text-secondary); border-radius: 8px; padding: 3px 9px; font: inherit; font-size: 12px; cursor: pointer; margin-left: auto; }
.vazio-txt { color: var(--text-tertiary); font-size: 13px; }
.canal-h { grid-column: span 12; display: flex; align-items: baseline; gap: 10px; margin-top: 10px; }
.canal-h h3 { margin: 0; font-size: 16px; }
.aviso-box { border-left: 3px solid var(--warning); padding: 6px 10px; background: var(--surface-2); border-radius: 4px; font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; }
a { color: inherit; }
</style>
</head>
<body>
<header><div class="topo">
  <div><h1>Painel dos canais</h1><div class="sub" id="gerado"></div></div>
  <div class="filtros" id="filtros" role="group" aria-label="Canal"></div>
</div></header>
<main id="app"></main>
<div class="dica" id="dica" role="tooltip"></div>
<script id="dados" type="application/json">${json}</script>
<script>
const D = JSON.parse(document.getElementById('dados').textContent);
const ETAPAS = ['ideia','roteiro','aguardando-voz','voz-ok','timing-ok','stills-ok','renderizando','frames-ok','pronto','publicacao-ok','enviado-privado','agendado','postado'];
const NOME_ETAPA = { 'ideia':'ideia','roteiro':'roteiro','aguardando-voz':'aguardando voz','voz-ok':'voz pronta','timing-ok':'timing pronto','stills-ok':'stills aprovados','renderizando':'renderizando','frames-ok':'frames prontos','pronto':'MP4 pronto','publicacao-ok':'pronto p/ subir','enviado-privado':'subiu privado','agendado':'agendado','postado':'no ar','erro':'erro no render' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const pct = (x) => x == null ? '—' : Math.round(x) + ' %';
const num = (x) => x == null ? '—' : x >= 1e6 ? (x/1e6).toFixed(1).replace('.',',') + ' mi' : x >= 1e3 ? (x/1e3).toFixed(1).replace('.',',') + ' mil' : String(Math.round(x));
const hojeISO = (() => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,10); })();
const diaNome = (iso) => { if (iso === hojeISO) return 'hoje'; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }); };
const capa = (c, v) => v.capa ? '<img class="thumb" loading="lazy" alt="" src="' + esc(encodeURI(c.canal + '/' + v.capa)) + '">' : '<span class="thumb vazio">sem capa</span>';
const qaTag = (q, falhas) => !q ? '' : '<span class="st ' + q + '" title="' + esc((falhas||[]).join('; ')) + '"><i></i>QA ' + (q === 'ok' ? 'ok' : q === 'aviso' ? 'com aviso' : 'falhou') + '</span>';
const vazio = (t) => '<p class="vazio-txt">' + t + '</p>';

document.getElementById('gerado').textContent = 'Atualizado em ' + new Date(D.gerado).toLocaleString('pt-BR') + ' · ' + D.canais.length + ' canal(is)';
let filtro = new URLSearchParams(location.hash.slice(1)).get('canal') || 'todos';
if (filtro !== 'todos' && !D.canais.some((c) => c.canal === filtro)) filtro = 'todos';

function filtros() {
  const ops = [['todos','Todos']].concat(D.canais.map((c) => [c.canal, c.nome]));
  document.getElementById('filtros').innerHTML = ops.length > 2 ? ops.map(([k,n]) => '<button class="chip" data-c="' + esc(k) + '" aria-pressed="' + (k === filtro) + '">' + esc(n) + '</button>').join('') : '';
}
document.getElementById('filtros').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; filtro = b.dataset.c; location.hash = filtro === 'todos' ? '' : 'canal=' + encodeURIComponent(filtro); filtros(); render(); });

function tiles(cs) {
  const s = (k) => cs.reduce((a, c) => a + c.totais[k], 0);
  const t = [['noAr','No ar'],['agendados','Agendados'],['prontos','Prontos para postar'],['producao','Em produção'],['erros','Com erro']];
  return '<section class="tiles">' + t.map(([k,n]) => '<div class="tile"><div class="v">' + s(k) + '</div><div class="k">' + (k === 'erros' && s(k) ? '<span class="st falhou"><i></i>' + n + '</span>' : n) + '</div></div>').join('') + '</section>';
}

function hoje(cs) {
  const tt = cs.flatMap((c) => c.tiktok.map((v) => ({ c, v })));
  const yt = cs.flatMap((c) => c.calendario.filter((x) => x.data === hojeISO && x.rede === 'YouTube').map((x) => ({ c, x })));
  const varios = cs.length > 1;
  let h = '<div class="card s4"><h2>Hoje</h2>';
  h += '<div class="meta" style="margin-bottom:6px">TikTok para postar à mão</div>';
  h += tt.length ? '<ul class="lista">' + tt.map(({c,v}) => '<li>' + capa(c, v) + '<div class="grow"><div class="t">' + esc(v.titulo) + '</div><div class="meta t">' + (varios ? esc(c.nome) + ' · ' : '') + (v.data < hojeISO ? '<span class="st falhou"><i></i>atrasado desde ' + v.data.split('-').reverse().join('/') + '</span>' : 'hoje') + '</div><div class="meta t" title="' + esc(v.arquivo) + '">' + esc(v.arquivo) + '</div></div></li>').join('') + '</ul>' : vazio('Nada para o TikTok hoje.');
  h += '<div class="meta" style="margin:14px 0 6px">YouTube vai ao ar hoje (agendado)</div>';
  h += yt.length ? '<ul class="lista">' + yt.map(({c,x}) => '<li>' + capa(c, x) + '<div class="grow"><div class="t">' + esc(x.titulo) + '</div><div class="meta">' + (varios ? esc(c.nome) : '') + '</div></div></li>').join('') + '</ul>' : vazio('Nada agendado para hoje.');
  return h + '</div>';
}

function calendario(cs) {
  const itens = cs.flatMap((c) => c.calendario.map((x) => ({ c, x }))).sort((a, b) => a.x.data.localeCompare(b.x.data) || a.c.nome.localeCompare(b.c.nome));
  let h = '<div class="card s8"><h2>Próximos 14 dias <span class="sub">' + itens.length + ' post(s)</span></h2>';
  if (!itens.length) return h + vazio('Nada agendado. Rode o calendário do lote (lote.mjs calendario).') + '</div>';
  let ult = '';
  h += '<div>';
  for (const { c, x } of itens) {
    if (x.data !== ult) { if (ult) h += '</ul>'; h += '<div class="dia">' + diaNome(x.data) + '</div><ul class="lista">'; ult = x.data; }
    h += '<li>' + capa(c, x) + '<div class="grow"><div class="t' + (x.feito && x.rede === 'TikTok' ? ' feito' : '') + '">' + esc(x.titulo) + '</div><div class="meta">' + (cs.length > 1 ? esc(c.nome) + ' · ' : '') + x.rede + (x.link ? ' · <a href="' + esc(x.link) + '" target="_blank" rel="noopener">link</a>' : '') + '</div></div><span class="tag">' + x.rede + '</span></li>';
  }
  return h + '</ul></div></div>';
}

function lotes(cs) {
  const ls = cs.flatMap((c) => c.lotes.map((l) => ({ c, l })));
  let h = '<div class="card s12"><h2>Lotes em andamento <span class="sub">' + ls.length + '</span></h2>';
  if (!ls.length) return h + vazio('Nenhum lote em produção.') + '</div>';
  for (const { c, l } of ls) {
    h += '<div class="lote"><div class="meta" style="margin-bottom:4px"><b style="color:var(--text-primary)">' + esc(l.lote) + '</b>' + (cs.length > 1 ? ' · ' + esc(c.nome) : '') + '</div>';
    for (const v of l.videos) {
      const i = ETAPAS.indexOf(v.status), p = v.status === 'erro' ? 1 : Math.max(0.04, (i + 1) / ETAPAS.length);
      h += '<div class="vid"><span class="meta">' + esc(v.id) + '</span><div class="grow"><div class="t">' + esc(v.titulo) + '</div><div class="meta t">' + esc(v.formato) + (v.molde ? ' · ' + esc(D.moldes[v.molde] || v.molde) : '') + '</div></div>'
        + '<div><div class="meta" style="margin-bottom:3px">' + (v.status === 'erro' ? '<span class="st falhou"><i></i>erro no render</span>' : esc(NOME_ETAPA[v.status] || v.status)) + '</div><div class="prog" role="img" aria-label="' + esc(NOME_ETAPA[v.status] || v.status) + '"><b style="width:' + Math.round(p * 100) + '%"></b></div></div>'
        + (qaTag(v.qa, v.qaFalhas) || '<span></span>') + '</div>';
    }
    h += '</div>';
  }
  return h + '</div>';
}

function moldes(c) {
  const g = c.moldes.filter((m) => m.ret3 != null);
  const metrica = g.length ? 'ret3' : 'vdia', rot = g.length ? 'retenção em ~3 s' : 'views/dia';
  const ms = (g.length ? g : c.moldes.filter((m) => m.vdia != null));
  let h = '<div class="card s6"><h2>Moldes de gancho <span class="sub">' + (ms.length ? rot + ', mediana por molde' : '') + '</span>' + (ms.length ? '<button class="btn" data-tab="m-' + esc(c.canal) + '">ver tabela</button>' : '') + '</h2>';
  if (!ms.length) return h + vazio('Sem métricas ainda. Elas aparecem quando os vídeos passarem alguns dias no ar e o relatório da semana rodar.') + '</div>';
  const max = Math.max(...ms.map((m) => m[metrica])) || 1, med = c.geral[metrica];
  h += '<div class="barras" id="m-' + esc(c.canal) + '-g">' + ms.map((m) => {
    const w = Math.max(1.5, (m[metrica] / max) * 100), dica = esc(m.nome + ' · ' + m.n + ' vídeo(s) · ' + pct(m.ret3) + ' em ~3 s · ' + pct(m.assist) + ' assistido · ' + num(m.vdia) + ' views/dia' + (m.n < 2 ? ' · pouco para concluir' : ''));
    return '<div class="barra" data-dica="' + dica + '"><div class="nome">' + esc(m.nome) + ' <span class="n">' + m.n + (m.n < 2 ? ' (pouco)' : '') + '</span></div><div class="trilho"><b class="' + (m.n < 2 ? 'fraco' : '') + '" style="width:' + w + '%"></b>' + (med != null ? '<span class="med" style="left:' + Math.min(100, (med / max) * 100) + '%"></span>' : '') + '</div><div class="val">' + (metrica === 'ret3' ? pct(m[metrica]) : num(m[metrica])) + '</div></div>';
  }).join('') + '</div>';
  h += '<div class="legenda"><span><span class="medk"></span>mediana do canal (' + (metrica === 'ret3' ? pct(med) : num(med)) + ')</span><span>barra clara = menos de 2 vídeos, pouco para concluir</span></div>';
  h += '<div id="m-' + esc(c.canal) + '-t" hidden><table><thead><tr><th>Molde</th><th class="num">Vídeos</th><th class="num">Ret. 3 s</th><th class="num">% assistido</th><th class="num">Views/dia</th><th class="num">Feed Shorts</th></tr></thead><tbody>'
    + c.moldes.map((m) => '<tr><td>' + esc(m.nome) + '</td><td class="num">' + m.n + '</td><td class="num">' + pct(m.ret3) + '</td><td class="num">' + pct(m.assist) + '</td><td class="num">' + num(m.vdia) + '</td><td class="num">' + pct(m.feed) + '</td></tr>').join('') + '</tbody></table></div>';
  return h + '</div>';
}

function recs(c) {
  const r = c.relatorio;
  let h = '<div class="card s6"><h2>Para o próximo lote <span class="sub">' + (r ? 'relatório de ' + new Date(r.gerado).toLocaleDateString('pt-BR') : 'sem relatório da semana ainda') + '</span></h2>';
  if (r && r.avisos && r.avisos.length) h += '<div class="aviso-box">' + r.avisos.map(esc).join('<br>') + '</div>';
  h += '<ul class="recs">' + c.recomendacoes.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const disco = r && r.disco && r.disco.bytes ? (r.disco.bytes >= 1e9 ? (r.disco.bytes/1e9).toFixed(1).replace('.',',') + ' GB' : Math.round(r.disco.bytes/1e6) + ' MB') : null;
  h += '<div class="legenda" style="margin-top:14px"><span>Pauta: <b style="color:var(--text-primary)">' + c.pauta.ideias + '</b> ideia(s), ' + c.pauta.altas + ' alta(s)' + (c.pauta.altas < 7 ? ' · <span class="st aviso"><i></i>pouca coisa: rode a pesquisa</span>' : '') + '</span><span>Disco a liberar: ' + (disco ? '<b style="color:var(--text-primary)">' + disco + '</b> (lote.mjs limpar)' : (r ? 'nada' : '—')) + '</span></div>';
  return h + '</div>';
}

function desempenho(c) {
  const linha = (v) => '<tr><td><div class="t" style="max-width:250px">' + (v.yt ? '<a href="' + esc(v.yt) + '" target="_blank" rel="noopener">' + esc(v.titulo) + '</a>' : esc(v.titulo)) + '</div><div class="meta t" style="max-width:250px">' + esc(v.gancho) + '</div></td><td style="white-space:nowrap">' + esc(v.moldeNome) + '</td><td class="num">' + num(v.vdia) + '</td><td class="num">' + pct(v.ret3) + '</td><td class="num">' + pct(v.assist) + '</td></tr>';
  const tab = (vs) => vs.length ? '<div class="tabwrap"><table><thead><tr><th>Vídeo e gancho</th><th>Molde</th><th class="num">Views/dia</th><th class="num">Ret. 3 s</th><th class="num">% assistido</th></tr></thead><tbody>' + vs.map(linha).join('') + '</tbody></table></div>' : vazio(c.totais.noAr ? 'Nada aqui por enquanto.' : 'Ainda sem vídeos no ar com números.');
  return '<div class="card s6"><h2>Melhores <span class="sub">views/dia</span></h2>' + tab(c.melhores) + '</div>'
    + '<div class="card s6"><h2>Morreram <span class="sub">5+ dias no ar, menos da metade da mediana</span></h2>' + tab(c.morreram) + '</div>';
}

function render() {
  const cs = filtro === 'todos' ? D.canais : D.canais.filter((c) => c.canal === filtro);
  let h = tiles(cs) + hoje(cs) + calendario(cs) + lotes(cs);
  for (const c of cs) {
    if (cs.length > 1) h += '<div class="canal-h"><h3>' + esc(c.nome) + '</h3><span class="sub">' + c.totais.noAr + ' no ar' + (c.geral.vdia != null ? ' · mediana ' + num(c.geral.vdia) + ' views/dia' : ' · sem métricas ainda') + (c.geral.ret3 != null ? ' · ' + pct(c.geral.ret3) + ' em ~3 s' : '') + '</span></div>';
    h += moldes(c) + recs(c) + desempenho(c);
  }
  document.getElementById('app').innerHTML = h;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  const g = document.getElementById(b.dataset.tab + '-g'), t = document.getElementById(b.dataset.tab + '-t');
  if (!g || !t) return; const tabela = t.hidden; t.hidden = !tabela; g.hidden = tabela; b.textContent = tabela ? 'ver gráfico' : 'ver tabela';
});
const dica = document.getElementById('dica');
document.addEventListener('mousemove', (e) => {
  const el = e.target.closest('[data-dica]');
  if (!el) { dica.style.display = 'none'; return; }
  dica.textContent = el.dataset.dica; dica.style.display = 'block';
  const x = Math.min(e.clientX + 14, innerWidth - dica.offsetWidth - 8), y = e.clientY + 16 + dica.offsetHeight > innerHeight ? e.clientY - dica.offsetHeight - 10 : e.clientY + 16;
  dica.style.left = x + 'px'; dica.style.top = y + 'px';
});
filtros(); render();
</script>
</body>
</html>
`;

const saida = path.join(raiz, 'painel.html');
fs.writeFileSync(saida, html);
if (!flag('quieto')) console.log(`Painel: ${saida} (${canais.length} canal(is))`);
if (flag('abrir')) {
  const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', saida]] : process.platform === 'darwin' ? ['open', [saida]] : ['xdg-open', [saida]];
  spawn(c, a, { detached: true, stdio: 'ignore' }).unref();
}
