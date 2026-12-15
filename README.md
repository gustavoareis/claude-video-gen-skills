# claude-video-gen-skills

Skills do Claude Code para tocar um canal dark no YouTube (e no TikTok) do começo ao fim: pesquisar o nicho, escrever os roteiros, narrar no Voice Studio deste PC, montar os vídeos animados (short vertical 1080x1920 ou vídeo longo 1920x1080, sempre com legenda) e publicar com título, capa e agendamento.

## Como as skills se encaixam

```
                          ┌──────── relatório da semana ────────┐
                          ↓                                     │
canal-pesquisa  →  canal-producao  →  canal-publicacao  →  canal-painel
 (nicho, pauta)    (lote de vídeos)   (título, capa,       (painel + relatório
                          │          YouTube)              da semana)
             ┌────────────┼──────────────┐
       video-cartoon  video-low-poly  video-animado      ← montam cada vídeo
                          │
                         voz                              ← narração no Voice Studio
```

Dá para usar qualquer uma sozinha ("faz um vídeo desenhado sobre X"); a `canal-producao` é quem junta tudo num lote. O ciclo fecha na `canal-painel`: o relatório da semana mede que **molde de gancho** e que formato seguraram o público, e o próximo lote começa por ele.

## Skills

Todas ficam em [`skills/`](skills/). O prefixo diz a área: `video-` monta vídeo, `canal-` cuida do canal.

| Skill | O que faz |
|---|---|
| [voz](skills/voz/SKILL.md) | Narração pelo [Voice Studio](https://voicestudio.sh/pt-BR/), app de voz gratuito que roda neste PC. O Claude gera o áudio pela API local do app (`localhost:3900`) com a voz do canal e deixa o `voice.wav` pronto. Sem API na nuvem nem chave. |
| [video-cartoon](skills/video-cartoon/SKILL.md) | Short de cartoon: personagens 2D com cabeça de feijão num mundo 3D colorido, contorno de nanquim. Bom para histórias reais curiosas. |
| [video-low-poly](skills/video-low-poly/SKILL.md) | "Tutorial absurdo" em 2ª pessoa num mundo 3D low-poly, com legenda palavra por palavra, rótulos amarelos e CTA em loop. Persona do canal configurável, com personas prontas em `personas/` (o mago). |
| [video-animado](skills/video-animado/SKILL.md) | 4 modos animados em código: **avatarzinho** (um mascote que fala, com lip sync), **desenhado** (papel recortado, caderno, pixel, riso...), **3D** (bonequinho conversando com um ajudante e um holograma) e **estilos de cinema** (quadro branco, giz, aquarela, keynote, mapas... da biblioteca Lemo-Opuscar), em short ou **vídeo longo 16:9 com capítulos**. |
| [canal-pesquisa](skills/canal-pesquisa/SKILL.md) | Pesquisa de nicho e tendências com dados da YouTube Data API (views/dia, outliers, concorrentes, títulos, autocomplete) e a `pauta.md` priorizada. Transcreve os vídeos de referência que você salvar (`ganchos.mjs`) para comparar ritmo, gancho e fecho. |
| [canal-producao](skills/canal-producao/SKILL.md) | Vários vídeos de uma vez: roteiros aprovados juntos, narrações no Voice Studio, render em fila (inclusive dos 4 modos da `video-animado`), QA automático de cada MP4, calendário, upload agendado no YouTube, histórico do canal e limpeza do disco. Retoma um lote parado. |
| [canal-publicacao](skills/canal-publicacao/SKILL.md) | Título (com alternativas A/B), descrição, hashtags, tags, legenda do TikTok, comentário fixado e capa (vertical e horizontal, na cor da marca do canal). Valida os limites das plataformas, sobe e agenda no YouTube e puxa as métricas do YouTube Analytics. |
| [canal-painel](skills/canal-painel/SKILL.md) | **Central dos Canais**: app local com botões (`node skills/canal-painel/tools/app.mjs`, abre em `http://127.0.0.1:3901`). Abas **Ideias** (caçar vídeos outlier e pôr na pauta), **Canais** (perfil, voz, conectar YouTube), **Produção** (lotes com o % de cada vídeo, revisar e aprovar roteiros, editar SEO e capa, fila de upload com contador de envios do dia, agendados) e **Painel** (views, tempo de exibição, inscritos e receita estimada do AdSense por canal, com gráfico diário). Os botões de roteiro e publicação chamam o Claude Code sozinhos. Também: painel HTML de todos os canais (`~/canais/painel.html`): o que postar hoje no TikTok, os próximos 14 dias, lotes em andamento com QA, moldes de gancho que seguram, melhores vídeos e os que morreram, pauta e disco. O relatório da semana (`semana.mjs`) atualiza views e Analytics e diz o que repetir no próximo lote; pode rodar sozinho pelo Agendador de Tarefas do Windows. |

## Estrutura do repositório

```
skills/
  voz/                 SKILL.md + tools/voz.mjs
  video-cartoon/       SKILL.md + kit/ (web/ = motor, tools/ = setup, timing, render, som; example/)
  video-low-poly/      SKILL.md + kit/ (igual ao cartoon) + personas/<nome>/ + universo.md + referencia/
  video-animado/       SKILL.md + comum/ (scripts de todos os modos) + avatarzinho/ + desenhado/ + 3d/ + estilos/ + licencas/
  canal-pesquisa/      SKILL.md + tools/ (yt.mjs, ganchos.mjs)
  canal-producao/      SKILL.md + tools/lote.mjs
  canal-publicacao/    SKILL.md + tools/ (capa.mjs, validar.mjs, youtube.mjs)
  canal-painel/        SKILL.md + tools/ (app.mjs, atalho.mjs, semana.mjs, painel.mjs, dados.mjs) + app/ (interface da Central)
```

Cada pasta com um `SKILL.md` é uma skill. Dentro de cada uma, o `SKILL.md` é o guia que o Claude segue; `tools/`, `kit/` e `scripts/` são o código que ele roda. Chaves, cliente OAuth e tokens nunca vão para o git (veja o `.gitignore`).

## Instalação

Use no **Claude Code** neste PC: as skills dependem do Voice Studio aberto, do ffmpeg, do render com Playwright e do login do YouTube. Copie as skills para `~/.claude/skills/` (todas juntas, porque umas chamam as outras pela pasta vizinha):

```powershell
Get-ChildItem skills -Directory | Copy-Item -Destination $HOME\.claude\skills\ -Recurse -Force
```

**Vindo da versão antiga** (antes as skills se chamavam `free-voice`, `cartoon-short`, `low-poly-short-generico`, `low-poly-short-mago`, `videos-animados`, `pesquisa-tendencias`, `publicacao` e `producao-em-serie`): copie as novas e apague as antigas de `~/.claude/skills/`, senão o Claude vê as duas. Antes, mova a chave da pesquisa (`pesquisa-tendencias\key.txt`) e o cliente OAuth (`publicacao\client_secret.json`) para `canal-pesquisa\` e `canal-publicacao\`. Os seus dados não mudam de lugar, e os `serie.json` de lotes antigos continuam funcionando.

```powershell
$s = "$HOME\.claude\skills"; foreach ($n in 'free-voice','cartoon-short','low-poly-short-generico','low-poly-short-mago','videos-animados','pesquisa-tendencias','publicacao','producao-em-serie') { if (Test-Path "$s\$n") { Remove-Item -Recurse -Force "$s\$n" } }
```

## Requisitos

- **Todas:** Node 18+ (o `video-cartoon` pede 20+), ffmpeg e ffprobe no PATH e acesso ao npm na primeira execução (o setup de cada kit instala o Playwright e o Chromium; se a rede bloquear, usa o Chrome ou o Edge do PC).
- **voz:** o Voice Studio instalado e **aberto** no PC onde os vídeos são montados (a API local só existe com o app aberto).
- **video-animado:** Python 3.11+. O `comum/preparar.py` cria `~/.video-skills/venv` com o Whisper local, que tira o tempo de cada palavra da voz e confere a pronúncia. Com ela instalada, o timing do `video-cartoon` e do `video-low-poly` também usa o tempo real de cada palavra. Os estilos de cinema pedem Git, Node 20+ e ffmpeg 7+ (a biblioteca Lemo-Opuscar, com 100 estilos, vai para `~/lemo-opuscar`). Só o avatarzinho pode usar chave de API (imagens do mascote pelo OpenRouter, ~US$ 1,30 por mascote); sem chave, o mascote sai de graça pelo site do Gemini.
- **canal-pesquisa:** uma chave gratuita da YouTube Data API v3 (só leitura) em `skills/canal-pesquisa/key.txt` (ou `~/.claude/skills/canal-pesquisa/key.txt` depois de instalar) ou na variável `YOUTUBE_API_KEY`.
- **canal-publicacao:** um cliente OAuth do Google Cloud (`canal-publicacao/client_secret.json`) e o login de cada canal (`<canal>/.youtube/token.json`); o passo a passo está na skill. Enquanto o projeto do Google Cloud não passar na auditoria da YouTube API, os vídeos enviados pela API ficam privados. O TikTok continua manual, pelo `publicacao.md` e o `calendario.md`.

## Usar pelo app (Central dos Canais)

Em vez de pedir tudo no chat, dá para clicar. Depois de instalar as skills:

```powershell
node $HOME\.claude\skills\canal-painel\tools\app.mjs
```

Abre `http://127.0.0.1:3901` no navegador (só neste PC; feche com Ctrl+C no terminal). Para abrir com dois cliques, crie uma vez o atalho **Central dos Canais** na área de trabalho:

```powershell
node $HOME\.claude\skills\canal-painel\tools\atalho.mjs
```

O atalho deixa uma janela do Node minimizada na barra de tarefas enquanto o app roda: fechar essa janela fecha o app. Se os canais não estão em `~\canais`, passe a pasta no fim do comando (vale para os dois). O caminho de um lote: **Canais** (perfil, voz, conectar o YouTube) → **Ideias** (caçar e pôr na pauta) → **Produção** → "+ Novo lote" (o Claude escreve os roteiros e para) → **Revisar roteiros** (editar e aprovar) → "Continuar com Claude" (voz, render, QA, título e capa) → **Fila de upload** (conferir o SEO e clicar em Subir) → **Painel** (números e receita). Os botões que pedem criatividade rodam o Claude Code sozinho (`claude -p`), então ele precisa estar instalado e no PATH; sem ele, o app mostra o pedido pronto para colar. Para a receita do AdSense aparecer, reconecte o YouTube de cada canal uma vez pelo app (a permissão de receita é nova).

## Onde ficam os seus dados (fora do repositório)

| Pasta | O que tem |
|---|---|
| `~/canais/painel.html` | o painel de todos os canais (skill `canal-painel`); abra no navegador |
| `~/canais/.painel/` | configuração e logs das tarefas da Central dos Canais (o app) |
| `~/canais/<canal>/` | tudo de um canal: `canal.md` (perfil, voz, horários), `pauta.md`, `pesquisa/` (inclusive os relatórios da semana), `lotes/<data>/` (produção), `videos/` (MP4 finais e capas), `historico.md`, `marca/` (logo e cores) e, com a `video-animado`, `mascote/`, `desenhados/`, `3d/`, `estilos/` |
| `~/Documents/Mascote/` | pasta de trabalho da `video-animado` fora de um canal (`MASCOTE_PASTA` troca) |
| `~/.video-skills/` | ferramentas instaladas pela `video-animado`: Python com o Whisper, Playwright, motor 3D, chaves de imagem (`.env`) |
