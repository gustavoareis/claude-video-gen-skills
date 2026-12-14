---
name: producao-em-serie
description: Produz vários shorts de uma vez para um canal dark (por exemplo, uma semana de posts) - escolhe as ideias da pauta, escreve todos os roteiros, junta todas as narrações num pedido só para o Voice Studio, monta os vídeos com as skills de vídeo (cartoon-short, low-poly-short-*), renderiza a fila em sequência, prepara título, descrição e capa de cada um (skill publicacao) e monta o calendário de postagem do YouTube Shorts e do TikTok. Retoma um lote parado de onde parou e mantém o histórico do canal (todo vídeo feito, com links, views e os MP4 finais numa pasta só). Use quando o usuário pedir vários vídeos, um lote, uma semana/mês de conteúdo, produção em série/em massa, calendário de postagem, "continuar o lote", histórico de vídeos ou marcar um vídeo como postado.
---

# Produção em série: pauta → N vídeos prontos para postar + calendário

Orquestra as outras skills; não substitui nenhuma. O trabalho criativo de cada vídeo (roteiro, plano, `story.js`, som) segue **exatamente** as regras da skill de vídeo daquele formato; leia o `SKILL.md` dela antes de começar. O que esta skill muda é a **ordem**: cada etapa é feita para o lote inteiro, para o usuário interagir poucas vezes (aprovar roteiros, gerar as vozes, aprovar o resultado).

## Regras

- Tudo das skills de vídeo vale aqui: ideias originais, legenda sempre, nunca alterar a voz, a voz só vem do Voice Studio (skill `free-voice`).
- **Variedade de verdade** dentro do lote: temas diferentes, ganchos com moldes diferentes, cenários diferentes. Canal que posta o mesmo vídeo com troca de palavra cai em "conteúdo repetitivo" e perde monetização.
- O lote pode ficar grande para uma conversa só: o estado vive em disco (`serie.json`, `status.md`). Atualize a cada etapa para poder retomar.
- Mantenha o usuário informado com a lista de tarefas (uma linha por etapa, não por vídeo).

## Estrutura

Na pasta do canal (convenção da skill `pesquisa-tendencias`, padrão `~/canais/<canal>/`, com `canal.md` e `pauta.md`):

```
historico.md / .json    todos os vídeos do canal, de todos os lotes (gerado pelo lote.mjs)
videos/                 só os finais: <lote>_<id>-<slug>.mp4 + .jpg (capa principal), prontos para subir
lotes/<AAAA-MM-DD>/
  serie.json            manifesto do lote (fonte da verdade)
  status.md             tabela gerada por lote.mjs status
  narracoes.md          todos os textos para o Voice Studio
  audios/               onde o usuário põe 01.wav, 02.wav…
  calendario.md         datas e horários de postagem
  lote.log              log do render em fila
  01-<slug>/            projeto completo do vídeo 01 (kit de vídeo + publicacao/)
  02-<slug>/ …
```

`serie.json`:

```json
{
  "canal": "Nome do canal",
  "criado": "2026-12-14",
  "videos": [
    { "id": "01", "slug": "geladeira-francesa", "skill": "low-poly-short-generico", "titulo": "A geladeira que fala francês", "pauta": 3, "status": "ideia" }
  ]
}
```

A pasta de cada vídeo é sempre `<id>-<slug>`. O `status` é recalculado pelo disco (`ideia → roteiro → aguardando-voz → voz-ok → timing-ok → stills-ok → renderizando → frames-ok → pronto → publicacao-ok → postado`; `erro` se o render falhar). Você marca à mão só `stills-ok` (o vídeo está aprovado para o render); `postado` vem do comando `postado`.

## Ferramenta (`tools/lote.mjs`)

Ache a pasta desta skill (`find / -name SKILL.md -path "*producao-em-serie*" 2>/dev/null`). Os comandos de lote recebem o caminho do `serie.json` (ou a pasta do lote):

- `node <skill>/tools/lote.mjs status <serie.json>`: recalcula o estado de cada vídeo pelos arquivos, mostra voz (real vs estimada), frames, MP4 e agendamento, e grava `status.md`.
- `node <skill>/tools/lote.mjs vozes <serie.json> <pasta>`: pega `01.wav`, `01-parte2.wav`… (ou arquivos com o slug no nome) e deixa `voice.wav` em cada projeto. Converte e junta as partes em ordem sem mexer na voz e avisa se a voz ficou mais de 20 % mais longa que o roteiro.
- `node <skill>/tools/lote.mjs timing <serie.json> [--ids 01,02]`: roda o `tools/timing.mjs` de cada projeto.
- `node <skill>/tools/lote.mjs render <serie.json> [--ids 01,02]`: fila sequencial dos vídeos `stills-ok` (ou dos `--ids`): render dos frames (`RESUME=1`, continua se cair) → `audio.mjs` → `mix.mjs` → `finish.mjs`. Registra tudo em `lote.log`. Demora: rode com `run_in_background`.
- `node <skill>/tools/lote.mjs calendario <serie.json> --inicio AAAA-MM-DD [--yt 18:00] [--tt 19:00] [--por-dia 1] [--pular dom] [--fuso -03:00]`: distribui os vídeos nos dias e horários, grava em `serie.json`, no `publicacao.json` de cada vídeo e em `calendario.md`. Vários horários: `--yt 12:00,18:00 --por-dia 2`.
- `node <skill>/tools/lote.mjs postado <serie.json> <id> --yt <url> --tt <url> [--data AAAA-MM-DD]`: marca o vídeo como publicado, com os links (a data padrão é hoje).
- `node <skill>/tools/lote.mjs historico <pastaDoCanal>`: refaz o histórico a partir de todos os `lotes/*/serie.json` (use na primeira vez, depois de apagar/mover lotes, ou para atualizar as views no `historico.md`).

### Histórico do canal

Todo comando acima também atualiza `<canal>/historico.json` e `historico.md`: um registro por vídeo já feito (lote, título, formato, status, data de agendamento ou publicação, links do YouTube e do TikTok, views) e copia o MP4 final e a capa principal para `<canal>/videos/`, só quando mudaram. É o lugar para achar qualquer vídeo antigo e para subir os arquivos: as pastas dos lotes são de produção (pesadas, com frames) e podem ser limpas depois de postar sem perder o histórico. As views vêm da skill `pesquisa-tendencias` (`yt.mjs meus <canal>`), que lê os links do histórico. Não edite o `historico.md` à mão; correções vão no `serie.json` e rodam de novo.

## Fluxo

### 0. Retomar ou começar

Se o usuário pediu para continuar um lote, ache o `serie.json` mais recente em `lotes/`, rode `status` e siga da etapa em que os vídeos estão. Senão, comece na 1.

### 1. Planejar o lote

Leia `canal.md` e `pauta.md` (se não existirem, ofereça rodar a `pesquisa-tendencias` primeiro; sem pesquisa, use as 10 ideias da skill do formato). Pergunte com uma AskUserQuestion o que faltar:
- **Quantos vídeos** (padrão: uma semana na frequência do `canal.md`, ex.: 7).
- **Quando começa** a postagem e se mantém os horários do `canal.md`.

Escolha as ideias (prioridade alta primeiro, variando tema e formato), crie `lotes/<hoje>/serie.json` e marque essas ideias na `pauta.md` como "em produção (lote <data>)".

### 2. Roteiros (uma aprovação)

Escreva todos os roteiros seguindo a Etapa 3 da skill de cada formato (duração do formato ou a duração-alvo da pesquisa). Mostre tudo numa resposta: para cada vídeo, título, roteiro num bloco, palavras e duração estimada. Pergunte se aprova ou o que mudar (o usuário pode citar pelo número). Ajuste só os pedidos.

### 3. Projetos + narrações (uma ida ao Voice Studio)

1. Para cada vídeo: `node <skill-do-formato>/kit/tools/setup.mjs <lote>/<id>-<slug>`, salve `work/script.txt` (roteiro final) e `work/narracao.txt` (regras da `free-voice`: sem `#` e `*`, números por extenso, mesmas palavras). Formatos low-poly: preencha a persona/`BRAND` pelo `universo.md` daquela skill.
2. Monte `narracoes.md` com um bloco por vídeo, cada um com o nome do arquivo a exportar:

   ```
   ## 01.wav — A geladeira que fala francês (estilo: sério fingindo que é óbvio, ritmo rápido)
   <texto>
   ```

3. Mostre os blocos no chat (prontos para copiar), o passo a passo do Voice Studio uma vez só (da `free-voice`) e peça: **"Gere cada texto, exporte em WAV com o nome indicado (01.wav, 02.wav…) e coloque todos em `<lote>/audios/` ou anexe aqui."** Pare e espere.

### 4. Vozes e timing

`lote.mjs vozes <serie.json> <lote>/audios` e `lote.mjs timing <serie.json>`. Confira os alertas de duração; se algum ficou muito longo, avise o usuário (pode regenerar só aquele).

### 5. Montagem (vídeo a vídeo, sem render completo)

Para cada vídeo, dentro da pasta dele, siga a Etapa 4 da skill do formato **até a checagem de stills**, incluindo o som (no low-poly: `STORY.cues` e `STORY.music`; no cartoon: a seção de música e cues do `tools/audio.mjs`, mais `build-toon.mjs` se mexer no elenco):
- `work/PLAN.md` → `web/story.js` (e `world.js`/`castx.js` no cartoon) → stills + folha → corrija.
- Quando a folha estiver boa e o som escrito, marque `"status": "stills-ok"` no `serie.json`.

Faça um vídeo de cada vez até o fim desta etapa antes de passar ao próximo (o contexto fica mais limpo). Depois do último, mande as folhas de stills juntas (SendUserFile) com uma linha por vídeo e comece o render sem esperar; o usuário pode interromper.

### 6. Render em fila

`node <skill>/tools/lote.mjs render <serie.json>` com `run_in_background` (você é avisado quando terminar; não fique consultando). No fim, rode `status`, olhe o `out/qa_sheet.jpg` de cada vídeo e o `lote.log`. Corrija os que deram `erro` ou QA ruim (congelado/preto) e rode de novo só eles com `--ids`.

### 7. Publicação

Siga a skill `publicacao` em **modo lote** para cada vídeo pronto: títulos, capas, descrição, legenda do TikTok, `publicacao.json` validado. Uma aprovação no fim, com a tabela de títulos e a folha de capas.

### 8. Calendário e entrega

1. `lote.mjs calendario <serie.json> --inicio <data> --yt <hh:mm> --tt <hh:mm>` com a frequência e os horários do `canal.md` (fuso de Brasília `-03:00`).
2. `lote.mjs status <serie.json>` final.
3. Atualize a `pauta.md` (essas ideias viram "pronto para publicar") e, se nasceram personagens novos, o `universo.md`.
4. Entregue: o `calendario.md` (tabela no chat), a pasta do lote e a folha de capas. Diga que o agendamento ainda é manual: em cada data, abrir o `publicacao.md` do vídeo e subir o arquivo de `<canal>/videos/` com **Programar** no YouTube Studio e no TikTok. Mande um MP4 só se o usuário pedir (são vários arquivos grandes).

### 9. Depois de postar

Quando o usuário disser que postou (ou colar os links), rode `lote.mjs postado <serie.json> <id> --yt <url> --tt <url>` para cada vídeo e marque na `pauta.md` como "publicado". Uma semana depois (ou antes do próximo lote), sugira `yt.mjs meus <canal>` + `lote.mjs historico <canal>` para ver quais vídeos e formatos foram melhor, e use isso no planejamento do próximo lote.
