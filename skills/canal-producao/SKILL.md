---
name: canal-producao
description: Produz vários vídeos de uma vez para um canal dark (por exemplo, uma semana de posts; shorts e também vídeo longo 16:9) - escolhe as ideias da pauta, escreve todos os roteiros, gera todas as narrações no Voice Studio deste PC, monta os vídeos com as skills de vídeo (video-cartoon, video-low-poly, video-animado), renderiza a fila em sequência, prepara título, descrição e capa de cada um (skill canal-publicacao) monta o calendário de postagem, sobe e agenda tudo no YouTube e limpa o disco depois de postar. Retoma um lote parado de onde parou e mantém o histórico do canal (todo vídeo feito, com links, views e os MP4 finais numa pasta só). Use quando o usuário pedir vários vídeos, um lote, uma semana/mês de conteúdo, produção em série/em massa, calendário de postagem, "continuar o lote", histórico de vídeos, subir/agendar no YouTube, limpar espaço ou marcar um vídeo como postado.
---

# Produção em série: pauta → N vídeos prontos para postar + calendário

Orquestra as outras skills; não substitui nenhuma. O trabalho criativo de cada vídeo (roteiro, plano, `story.js`, som) segue **exatamente** as regras da skill de vídeo daquele formato; leia o `SKILL.md` dela antes de começar. O que esta skill muda é a **ordem**: cada etapa é feita para o lote inteiro, para o usuário interagir poucas vezes (aprovar os roteiros e aprovar o resultado). Voz, render, upload e agendamento rodam sem ele.

## Regras

- Tudo das skills de vídeo vale aqui: ideias originais, legenda sempre, nunca alterar a voz, a voz só vem do Voice Studio deste PC (skill `voz`).
- Subir vídeo é publicar: só envie o que o usuário aprovou (roteiros no passo 2, títulos e capas no passo 7).
- **Variedade de verdade** dentro do lote: temas diferentes, ganchos com moldes diferentes, cenários diferentes. Canal que posta o mesmo vídeo com troca de palavra cai em "conteúdo repetitivo" e perde monetização.
- O lote pode ficar grande para uma conversa só: o estado vive em disco (`serie.json`, `status.md`). Atualize a cada etapa para poder retomar.
- Mantenha o usuário informado com a lista de tarefas (uma linha por etapa, não por vídeo).

## Estrutura

Na pasta do canal (convenção da skill `canal-pesquisa`, padrão `~/canais/<canal>/`, com `canal.md` e `pauta.md`):

```
historico.md / .json    todos os vídeos do canal, de todos os lotes (gerado pelo lote.mjs)
videos/                 só os finais: <lote>_<id>-<slug>.mp4 + .jpg (capa principal), prontos para subir
lotes/<AAAA-MM-DD>/
  serie.json            manifesto do lote (fonte da verdade)
  status.md             tabela gerada por lote.mjs status
  audios/               01.wav, 02.wav… gerados pelo lote.mjs narrar (ou enviados pelo usuário)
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
    { "id": "01", "slug": "geladeira-francesa", "skill": "video-low-poly", "titulo": "A geladeira que fala francês", "pauta": 3, "molde": "erro-comum", "status": "ideia" }
  ]
}
```

**`molde`** = o tipo do gancho (1ª frase falada), um destes: `pergunta`, `numero` (número exato), `e-se`, `erro-comum` (a maioria erra), `segredo` (ninguém te conta), `contraste` (parece X, mas é Y), `historia` (história real), `afirmacao` (fato absurdo). Lista e exemplos em `tools/moldes.mjs`. Você escolhe no passo 2; o `lote.mjs` grava o molde e a 1ª frase no histórico, e o relatório da semana (skill `canal-painel`) compara os moldes pela retenção. Sem o campo, o molde é adivinhado pela frase.

**Vídeos da skill `video-animado`** (desenhado, estilos de cinema, 3D, avatarzinho; inclusive vídeo longo 16:9): `"skill": "video-animado"`, `"modo": "desenhado|estilos|3d|avatarzinho"` e `"projeto"` = a pasta do projeto do modo (relativa ao lote ou absoluta; com `MASCOTE_PASTA` = pasta do canal ela fica em `desenhados/`, `estilos/`, `3d/` ou `reels/` do canal). O `narrar` e o `render` do lote chamam os scripts do próprio modo (com `MASCOTE_PASTA` = a pasta do canal) e copiam o final para `<id>-<slug>/out/<id>-<slug>.mp4`; daí em diante QA, publicação, calendário, envio e histórico são iguais. Campos opcionais: `"voz"` e `"estiloVoz"` (senão os do `canal.md`), `"formatos": "9:16,16:9"` (desenhado em mais de um formato). **Estilos de cinema** não têm um comando de render fixo (fps e grão mudam com o estilo): grave no vídeo `"render": ["<comando 1>", "<comando 2>"]` (os do `estilos/MODO.md`, passo 4, rodados na pasta do projeto) e `"final": "<caminho do mp4, relativo ao projeto>"`; o mesmo par serve para qualquer modo fora do padrão.

```json
{ "id": "04", "slug": "porque-o-ceu-e-azul", "skill": "video-animado", "modo": "desenhado", "projeto": "../../desenhados/04-ceu-azul", "status": "stills-ok" }
```

A pasta de cada vídeo é sempre `<id>-<slug>`. O `status` é recalculado pelo disco (`ideia → roteiro → aguardando-voz → voz-ok → timing-ok → stills-ok → renderizando → frames-ok → pronto → publicacao-ok → agendado → postado`; `erro` se o render falhar; `enviado-privado` se subiu sem agendamento). Você marca à mão só `stills-ok` (o vídeo está aprovado para o render); `agendado`/`postado` vêm do `enviar` (vira `postado` sozinho quando passa a hora) ou do comando `postado`.

## Ferramenta (`tools/lote.mjs`)

Ache a pasta desta skill (`find / -name SKILL.md -path "*canal-producao*" 2>/dev/null`). Os comandos de lote recebem o caminho do `serie.json` (ou a pasta do lote):

- `node <skill>/tools/lote.mjs status <serie.json>`: recalcula o estado de cada vídeo pelos arquivos, mostra voz (real vs estimada), frames, MP4 e agendamento, e grava `status.md`.
- `node <skill>/tools/lote.mjs narrar <serie.json> [--ids 01,02] [--voz <id>] [--estilo "..."]`: gera a voz de cada vídeo que tem `work/narracao.txt` e ainda não tem voz, no Voice Studio deste PC (`voz/tools/voz.mjs`, API local), em `<lote>/audios/<id>.wav`, e já roda o `vozes`. Vídeos `video-animado`: chama o script de voz do modo (desenhado `voz.py`, estilos `estilos/voz.py`, avatarzinho `voz.py falar`, 3D `modo3d.py vozes`), uma fala por linha com o tempo de cada palavra pelo Whisper; `--ids` refaz. A voz vem do `canal.md` (`- Voz (Voice Studio): <id>`, `- Estilo da voz: ...`); um vídeo pode ter `"estiloVoz"` próprio no `serie.json`. Para refazer um, passe `--ids`. Sai com código 4 se o Voice Studio estiver fechado.
- `node <skill>/tools/lote.mjs vozes <serie.json> <pasta>`: pega `01.wav`, `01-parte2.wav`… (ou arquivos com o slug no nome) e deixa `voice.wav` em cada projeto. Converte e junta as partes em ordem sem mexer na voz e avisa se a voz ficou mais de 20 % mais longa que o roteiro.
- `node <skill>/tools/lote.mjs timing <serie.json> [--ids 01,02]`: roda o `tools/timing.mjs` de cada projeto. Com a `video-animado` preparada (Whisper local em `~/.video-skills`), as palavras e frases saem no tempo exato da voz; sem ela, pelo alinhamento das pausas.
- `node <skill>/tools/lote.mjs render <serie.json> [--ids 01,02]`: fila sequencial dos vídeos `stills-ok` (ou dos `--ids`): render dos frames (`RESUME=1`, continua se cair) → `audio.mjs` → `mix.mjs` → `finish.mjs`. Vídeos `video-animado`: desenhado `build.mjs` → `export.mjs` → `review.mjs` (resumo do review no log); avatarzinho `montar.py` → `render.py final`; 3D `modo3d.py video`; estilos os comandos de `"render"`. Cada final passa pelo `qa`. Registra tudo em `lote.log`. Demora: rode com `run_in_background`.
- `node <skill>/tools/lote.mjs qa <serie.json> [--ids 01,02]`: checagem automática do MP4 final de cada vídeo, gravada em `<id>-<slug>/out/qa.json` e na coluna QA do `status.md`. **Falha** (trava o `enviar`): sem áudio, tela preta de 0,5 s ou mais no meio, resolução fora de 1080x1920 / 1920x1080 / 1280x720, short vertical com mais de 3 min. **Aviso**: imagem parada 4 s ou mais (fora o cartão final), silêncio de 2 s ou mais no meio, volume longe de −14 LUFS, pico acima de −0,5 dBTP. O `render` já roda no fim; rode à mão depois de trocar um MP4.
- `node <skill>/tools/lote.mjs calendario <serie.json> --inicio AAAA-MM-DD [--yt 18:00] [--tt 19:00] [--por-dia 1] [--pular dom] [--fuso -03:00]`: distribui os vídeos nos dias e horários, grava em `serie.json`, no `publicacao.json` de cada vídeo e em `calendario.md`. Vários horários: `--yt 12:00,18:00 --por-dia 2`.
- `node <skill>/tools/lote.mjs postado <serie.json> <id> --yt <url> --tt <url> [--data AAAA-MM-DD]`: marca o vídeo como publicado, com os links (a data padrão é hoje).
- `node <skill>/tools/lote.mjs enviar <serie.json> [--ids 01,02] [--forcar]`: sobe no YouTube cada vídeo em `publicacao-ok` com o QA ok (roda o `qa` se faltar ou estiver velho; `--forcar` só depois de você conferir o vídeo e o usuário aceitar o aviso), **agendado** para a data do calendário (`publicacao/youtube.mjs enviar` da skill `canal-publicacao`; precisa do login do canal, veja lá). Registra o link no `serie.json` e no histórico. Rodar de novo é seguro: o que já subiu não sobe de novo, e os comentários que esperavam o vídeo ir ao ar são publicados. Para no primeiro erro de login, cota ou limite de uploads.
- `node <skill>/tools/lote.mjs limpar <serie.json | pastaDoCanal> [--apagar] [--incluir-agendados]`: libera disco dos vídeos que **já estão no ar** e cujo MP4 final está guardado (mesmo tamanho) em `<canal>/videos/`: apaga `frames/`, `stills/`, `node_modules/` e os áudios intermediários de `out/`. Mantém roteiro, `voice.wav`, `story.js`, `publicacao/` e o MP4, então dá para renderizar de novo (rodando o `setup.mjs` do kit para reinstalar o Playwright). Sem `--apagar` só mostra o que sairia e quanto libera.
- `node <skill>/tools/lote.mjs historico <pastaDoCanal>`: refaz o histórico a partir de todos os `lotes/*/serie.json` (use na primeira vez, depois de apagar/mover lotes, ou para atualizar as views no `historico.md`).

Depois de `status`, `postado`, `enviar`, `calendario` e `historico`, o `lote.mjs` refaz em silêncio o painel de todos os canais (`~/canais/painel.html`, skill `canal-painel`), se ela estiver instalada ao lado.

### Histórico do canal

Todo comando acima também atualiza `<canal>/historico.json` e `historico.md`: um registro por vídeo já feito (lote, título, formato, status, data de agendamento ou publicação, links do YouTube e do TikTok, views) e copia o MP4 final e a capa principal para `<canal>/videos/`, só quando mudaram. É o lugar para achar qualquer vídeo antigo e para subir os arquivos: as pastas dos lotes são de produção (pesadas, com frames) e podem ser limpas depois de postar sem perder o histórico. As views vêm da skill `canal-pesquisa` (`yt.mjs meus <canal>`), que lê os links do histórico. Não edite o `historico.md` à mão; correções vão no `serie.json` e rodam de novo.

## Fluxo

### 0. Retomar ou começar

Se o usuário pediu para continuar um lote, ache o `serie.json` mais recente em `lotes/`, rode `status` e siga da etapa em que os vídeos estão. Senão, comece na 1.

### 1. Planejar o lote

Leia `canal.md` e `pauta.md` (se não existirem, ofereça rodar a `canal-pesquisa` primeiro; sem pesquisa, use as 10 ideias da skill do formato). Pergunte com uma AskUserQuestion o que faltar:
- **Quantos vídeos** (padrão: uma semana na frequência do `canal.md`, ex.: 7).
- **Quando começa** a postagem e se mantém os horários do `canal.md`.

**Relatório da semana:** se existe `pesquisa/*-semana.md` (skill `canal-painel`), leia o mais recente e siga a seção "Para o próximo lote": repita os moldes de gancho que seguram, evite o que perde gente, ponha 1 ou 2 vídeos num molde ainda sem dados e prefira o formato que o algoritmo mais empurrou. Se o relatório tem mais de 10 dias e o canal tem vídeos no ar, rode antes `node <canal-painel>/tools/semana.mjs <canal>` (1 a 3 min). Pendências dele (TikTok atrasado, QA falhando, lote parado) você menciona em uma linha antes de começar.

Escolha as ideias (prioridade alta primeiro, variando tema e formato), crie `lotes/<hoje>/serie.json` e marque essas ideias na `pauta.md` como "em produção (lote <data>)".

### 2. Roteiros (uma aprovação)

Escreva todos os roteiros seguindo a Etapa 3 da skill de cada formato (duração do formato ou a duração-alvo da pesquisa). Escolha o **molde do gancho** de cada um (pela recomendação do relatório da semana, se houver) e grave em `"molde"` no `serie.json`. Variedade: no máximo 2 vídeos com o mesmo molde a cada 7, a não ser que o relatório mostre um molde muito acima dos outros (aí até 3), e a 1ª frase precisa mesmo ser daquele tipo. Mostre tudo numa resposta: para cada vídeo, título, molde, roteiro num bloco, palavras e duração estimada. Pergunte se aprova ou o que mudar (o usuário pode citar pelo número). Ajuste só os pedidos. Quando aprovar, grave `"roteiroAprovado": true` em cada vídeo do `serie.json`.

**Pelo app (Central dos Canais, skill `canal-painel`):** o usuário revisa, edita e aprova os roteiros na aba Produção → Revisar roteiros, que grava `"roteiroAprovado": true`. Chamado pelo app com "+ Novo lote", você para depois de escrever os roteiros (sem mostrar nem perguntar). Chamado com "Continuar", siga do passo 3 em diante só com os vídeos de `roteiroAprovado: true` e não reescreva o texto aprovado. Pelo app, o passo 7 não tem aprovação na conversa: o usuário confere título e capa em Fila de upload → Editar SEO, e só ele sobe (botão Subir).

### 3. Projetos + narrações (Voice Studio, sem o usuário)

1. Para cada vídeo: `node <skill-do-formato>/kit/tools/setup.mjs <lote>/<id>-<slug>`, salve `work/script.txt` (roteiro final) e `work/narracao.txt` (regras da `voz`: sem `#` e `*`, números por extenso, mesmas palavras). Formatos low-poly: preencha a persona/`BRAND` pelo `universo.md` daquela skill.
2. Confira a voz do canal: se o `canal.md` não tem `- Voz (Voice Studio): <id>`, rode `voz.mjs vozes` (skill `voz`), mostre as opções e pergunte uma vez; grave a escolha no `canal.md`.
3. `node <skill>/tools/lote.mjs narrar <serie.json>` (pode demorar: rode com `run_in_background`). Se sair com código 4, o Voice Studio está fechado: abra o app (Menu Iniciar) ou peça ao usuário para abrir, e rode de novo; ele continua de onde parou.

**Vídeos `video-animado`:** no passo 1, crie o projeto pelo `MODO.md` do modo (com `MASCOTE_PASTA` = a pasta do canal: `novo.py` no desenhado, `modo3d.py novo` no 3D, a pasta `reels/NN-...` no avatarzinho, o projeto da biblioteca nos estilos) com o roteiro aprovado no lote, e ponha `"projeto"` no `serie.json`. A voz sai no mesmo `lote.mjs narrar` do passo 3. O passo 4 (timing) não vale para eles; no passo 5, a revisão é a do modo (storyboard, prévia ou folha de quadros) e, aprovada, marque `"stills-ok"`; o passo 6 renderiza com os demais. Vídeo longo de estilos: um de cada vez.

### 4. Timing

`lote.mjs timing <serie.json>`. Confira os alertas de duração do `narrar`; se algum ficou muito longo, gere de novo só aquele (`narrar --ids 03 --estilo "...ritmo mais rápido"`, ou `"estiloVoz"` no `serie.json`) antes do timing.

### 5. Montagem (vídeo a vídeo, sem render completo)

Para cada vídeo, dentro da pasta dele, siga a Etapa 4 da skill do formato **até a checagem de stills**, incluindo o som (no low-poly: `STORY.cues` e `STORY.music`; no cartoon: a seção de música e cues do `tools/audio.mjs`, mais `build-toon.mjs` se mexer no elenco):
- `work/PLAN.md` → `web/story.js` (e `world.js`/`castx.js` no cartoon) → stills + folha → corrija.
- Quando a folha estiver boa e o som escrito, marque `"status": "stills-ok"` no `serie.json`.

Faça um vídeo de cada vez até o fim desta etapa antes de passar ao próximo (o contexto fica mais limpo). Depois do último, mande as folhas de stills juntas (SendUserFile) com uma linha por vídeo e comece o render sem esperar; o usuário pode interromper.

### 6. Render em fila

`node <skill>/tools/lote.mjs render <serie.json>` com `run_in_background` (você é avisado quando terminar; não fique consultando). No fim, rode `status` (coluna QA), olhe o `out/qa_sheet.jpg` de cada vídeo dos kits, o resumo do review dos desenhados e o `lote.log`. Corrija os que deram `erro` ou QA `FALHOU` e rode de novo só eles com `--ids`. Avisos do QA (imagem parada, silêncio, volume) você confere no vídeo antes de seguir.

### 7. Publicação

Siga a skill `canal-publicacao` em **modo lote** para cada vídeo pronto (vídeo longo 16:9: capa horizontal e capítulos na descrição, ver a skill): títulos, capas, descrição, legenda do TikTok, `publicacao.json` validado. Uma aprovação no fim, com a tabela de títulos e a folha de capas.

### 8. Calendário e entrega

1. `lote.mjs calendario <serie.json> --inicio <data> --yt <hh:mm> --tt <hh:mm>` com a frequência e os horários do `canal.md` (fuso de Brasília `-03:00`).
2. `lote.mjs status <serie.json>` final.
3. Atualize a `pauta.md` (essas ideias viram "pronto para publicar") e, se nasceram personagens novos, o `universo.md`.
4. **YouTube**: `lote.mjs enviar <serie.json>` sobe e agenda todos (o usuário já aprovou títulos e capas no passo 7; se ele pediu para revisar antes de subir, espere o OK). Sem login do canal, passe o passo a passo da skill `canal-publicacao` (seção *Login do YouTube*) e espere. Se o app OAuth ainda não passou na auditoria do YouTube, os vídeos ficam travados como privados: avise e não agende o lote inteiro assim.
5. Entregue: o `calendario.md` (tabela no chat) com os links do YouTube, a pasta do lote e a folha de capas. **TikTok** continua manual: em cada data, abrir o `publicacao.md` do vídeo e subir o arquivo de `<canal>/videos/` com **Programar**. Mande um MP4 só se o usuário pedir (são vários arquivos grandes).

### 9. Depois de postar

Os links do YouTube já entram pelo `enviar`. Quando o usuário postar no TikTok (ou colar links), rode `lote.mjs postado <serie.json> <id> --tt <url>` e marque na `pauta.md` como "publicado". Rode `lote.mjs enviar <serie.json>` de novo depois que os vídeos forem ao ar, para publicar os comentários pendentes.

Uma semana depois (ou antes do próximo lote): `semana.mjs <canal>` da skill `canal-painel`. Ele atualiza views e Analytics (retenção, % assistido, feed de Shorts), refaz o histórico e grava o relatório com os moldes de gancho e formatos que seguraram melhor, que o passo 1 do próximo lote lê. Se o usuário quiser que isso rode sozinho toda semana, a `canal-painel` cria a tarefa no Agendador do Windows. Depois, `lote.mjs limpar <canal>` (mostra o que sairia) e `--apagar` para liberar o disco dos vídeos já no ar.
