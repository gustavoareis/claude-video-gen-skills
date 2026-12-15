---
name: canal-painel
description: Central dos Canais (app local com botões, abas Ideias, Canais, Produção e Painel), painel e relatório da semana dos canais dark. O app caça ideias com outlier, edita o perfil do canal, mostra a produção com o progresso de cada vídeo, deixa revisar e aprovar roteiros, editar SEO e capa, subir no YouTube com contador de envios do dia e ver views, tempo de exibição, inscritos e receita estimada do AdSense por canal. Também gera uma página HTML com todos os canais (o que postar hoje no TikTok, o que vai ao ar nos próximos 14 dias, lotes em andamento com QA, moldes de gancho que seguram o público, melhores vídeos e os que morreram, pauta e disco a liberar) e um relatório semanal por canal que atualiza views e Analytics e diz o que repetir no próximo lote. Pode rodar sozinho toda semana pelo Agendador de Tarefas do Windows. Use quando o usuário pedir o app, a central, painel, dashboard, visão geral dos canais, "o que tenho pra postar hoje", relatório da semana, como foram os vídeos da semana, que gancho funciona, ou para agendar essa rotina.
---

# Central dos Canais, painel e relatório da semana

Fecha o ciclo **postou → mediu → o próximo lote fica melhor** sem o usuário precisar lembrar. Lê o que as outras skills já gravam (`historico.json`, `lotes/*/serie.json`, `out/qa.json`, `pauta.md`, `canal.md`) e chama as ferramentas delas. O relatório e o painel HTML só leem; o app tem botões que rodam as outras skills.

## Central dos Canais (app local)

`node <skill>/tools/app.mjs [<pastaDosCanais>] [--porta 3901]` abre `http://127.0.0.1:3901` no navegador. Roda só neste PC (o servidor escuta em 127.0.0.1 e exige o código da sessão, gerado a cada início); fecha com Ctrl+C. Quando o usuário pedir "abre o app/a central", rode em background e passe o endereço.

| Aba | O que tem |
|---|---|
| **Ideias** | "Caçar ideias" (roda `yt.mjs buscar` na pasta do canal): cartões com a miniatura, o **outlier** (views ÷ inscritos do canal; 5x ou mais fica em azul), views, views/dia, duração e idade. Caçadas salvas, ordem por outlier, views/dia, views ou mais recentes. "Pôr na pauta" grava uma linha na `pauta.md` com o vídeo de referência em "Padrão de origem": o título é o usuário que escreve (nunca o da referência). "Pesquisar tendências" chama o Claude com a `canal-pesquisa`. |
| **Canais** | Um cartão por canal (foto, inscritos, se o YouTube e a voz estão configurados). Editar o perfil (`canal.md`, com a lista de vozes do Voice Studio), criar canal novo, conectar/reconectar o YouTube (`youtube.mjs login`), atualizar números (`youtube.mjs diario` + `yt.mjs meus`), relatório da semana, abrir a pasta. |
| **Produção** | **Produção**: lotes com vídeos em andamento, a etapa e o % de cada um, QA, pendências que o Claude deixou e os botões Continuar com Claude, Narrar, Renderizar, QA, Calendário. **Revisar roteiros**: o texto de cada vídeo para ler, editar, escolher o molde do gancho e aprovar (grava `"roteiroAprovado": true` no `serie.json`). **Fila de upload**: capa, título, "Programado · sai sex 18/12 às 18h", Editar SEO (título com as alternativas, descrição, tags, legenda do TikTok, horários e a capa A/B/C; salva no `publicacao.json` e roda o `validar.mjs`) e **Subir** (`lote.mjs enviar --ids`). **Agendados**: o que vai ao ar e o que foi ao ar nos últimos 14 dias, com "Marcar postado" do TikTok. No topo, o contador de envios do dia (a cota do projeto do Google é de ~6 por dia, somando os canais, e zera à meia-noite do Pacífico). |
| **Painel** | Período de 7, 28, 90 ou 365 dias. Totais de todos os canais e um cartão por canal com visualizações, tempo de exibição, saldo de inscritos e **receita estimada** (AdSense, em R$), cada um comparado com o período anterior, o gráfico de views por dia (passe o mouse para ver o dia) e os moldes de gancho que seguram. Lê `pesquisa/canal-diario.json` (`youtube.mjs diario`). |

**Tarefas**: cada botão vira uma tarefa numa fila (produção, rede, envio e Claude andam em filas separadas), com o log ao vivo na gaveta "Tarefas" e botão de parar. Os logs ficam em `<pastaDosCanais>/.painel/tarefas/`.

**O que o Claude faz pelo app**: "+ Novo lote", "Continuar com Claude", "Preparar publicação" e "Pesquisar tendências" rodam `claude -p` na pasta do canal, sem ninguém olhando, com as ferramentas limitadas (ler e escrever arquivos, skills e comandos como node, python, ffmpeg) e as regras: não usar AskUserQuestion (a dúvida vai para `pendencias.md` do lote, que aparece no app), nunca enviar nem marcar como postado. O novo lote para nos roteiros; o "Continuar" só pega os vídeos com roteiro aprovado e para em "publicacao-ok". Subir é sempre um clique do usuário. Se o comando `claude` não estiver no PATH, o app mostra o pedido pronto para colar.

**Quando rodar em modo `-p` pelo app** (o pedido termina com "Regras desta execução"): siga as regras do pedido acima das da skill que for usar; no lugar de cada pergunta ao usuário, escolha a opção mais segura e anote a pergunta e a escolha em `pendencias.md`.

**Atalho na área de trabalho**: `node <skill>/tools/atalho.mjs [<pastaDosCanais>]` cria "Central dos Canais" na área de trabalho (Windows: `.lnk` com o ícone do app, que roda o node numa janela minimizada, e fechar essa janela fecha o app; Mac: `.command`; Linux: `.desktop`). Rode a cópia instalada em `~/.claude/skills/`, porque o atalho aponta para a pasta de onde o script rodou. `--remover` apaga o atalho. Quando o usuário pedir o atalho, rode você mesmo, se estiver no PC dele.

Configuração opcional em `<pastaDosCanais>/.painel/config.json`: `{"porta": 3901, "limiteUploads": 6, "claude": "claude", "voiceStudio": "http://127.0.0.1:3900"}`.

**Receita (AdSense)**: o `diario` pede a receita estimada à YouTube Analytics API. Precisa da permissão `yt-analytics-monetary.readonly`, que entrou no login depois: canais conectados antes aparecem como "sem receita" até o usuário clicar em "Reconectar (ver receita)". Canal ainda não monetizado também fica sem receita. Os números do Analytics fecham com 2 a 3 dias de atraso.

## Ferramentas de linha de comando (`tools/`)

Ache a pasta desta skill (`find / -name SKILL.md -path "*canal-painel*" 2>/dev/null` se precisar). Precisa de Node 18+ e das skills `canal-producao`, `canal-pesquisa` e `canal-publicacao` na pasta vizinha (como ficam em `~/.claude/skills/`).

- `node <skill>/tools/semana.mjs [<pastaDosCanais | pastaDoCanal>] [--sem-rede] [--dias 90]`: padrão `~/canais`, todos os canais. Para cada um: `lote.mjs historico` → `yt.mjs meus` (views; precisa da chave da `canal-pesquisa`) → `youtube.mjs metricas` (retenção e % assistido) e `youtube.mjs diario` (série diária do canal para o app), os dois só se o canal tem login em `.youtube/token.json` → grava `pesquisa/<data>-semana.md` e `.json`. No fim, refaz o painel. Falta de chave, login ou internet vira aviso no relatório, sem parar. `--sem-rede` usa só os números já salvos.
- `node <skill>/tools/painel.mjs [<pastaDosCanais>] [--abrir]`: grava `~/canais/painel.html` (uma página, sem servidor; as capas vêm de `<canal>/videos/`). O `lote.mjs` refaz o painel sozinho depois de `status`, `postado`, `enviar`, `calendario` e `historico`, então ele quase sempre está em dia.
- `tools/app.mjs` + `app/` (index.html, app.js, app.css, ícone): a Central dos Canais, acima. `tools/atalho.mjs`: o atalho dela na área de trabalho.
- `tools/dados.mjs`: a leitura e as contas que o app, o relatório e o painel usam (moldes, formatos, vídeos que morreram, pendências, disco).

## Moldes de gancho

Cada vídeo tem um **molde**, o tipo da 1ª frase falada: `pergunta`, `numero` (número exato), `e-se`, `erro-comum` (a maioria erra), `segredo` (ninguém te conta), `contraste` (parece X, mas é Y), `historia` (história real) e `afirmacao` (fato absurdo). A lista e os exemplos ficam em `canal-producao/tools/moldes.mjs`. A `canal-producao` grava o molde no `serie.json` quando escreve os roteiros; vídeos sem ele, inclusive os antigos, têm o molde adivinhado pela frase (marcado com `*` no `historico.md`).

Comparar por molde, e não por frase, é o que permite somar vídeos diferentes: "molde Pergunta segura 75 % em ~3 s, Fato absurdo 50 %". Com menos de 2 vídeos num molde, o número aparece, mas como "pouco para concluir".

## Fluxo

### Quando o usuário pede o app ("abre a central", "quero clicar em vez de pedir")
1. Rode `node <skill>/tools/app.mjs` em background (com a pasta dos canais, se não for `~/canais`). Ele abre o navegador sozinho; passe o endereço `http://127.0.0.1:3901`.
2. Na primeira vez, diga o caminho: Canais (perfil e YouTube) → Ideias (caçar e pôr na pauta) → Produção (+ Novo lote, revisar roteiros, Continuar com Claude, Fila de upload) → Painel.

### Quando o usuário pede o painel ou "o que posto hoje"
1. `node <skill>/tools/painel.mjs --abrir` (ou com a pasta dos canais, se não for `~/canais`).
2. Responda em 3 ou 4 linhas: o que vai para o TikTok hoje (e o que está atrasado), o que vai ao ar no YouTube, lote parado ou com QA falhando. O resto está na página.

### Quando pede o relatório da semana ("como foram os vídeos")
1. `node <skill>/tools/semana.mjs` (com rede; leva 1 a 3 min por canal). Se o usuário só quer ver o que já tem, `--sem-rede`.
2. Leia o `pesquisa/<data>-semana.md` de cada canal e responda com: as recomendações para o próximo lote, o melhor e o pior molde (com os números), os vídeos que morreram e as pendências (TikTok atrasado, QA, pauta curta, disco). Dados antes de opinião: cite os números.
3. Avisos do relatório (sem chave, sem login) viram o próximo passo: o passo a passo de cada um está na `canal-pesquisa` (chave) e na `canal-publicacao` (login).
4. Ofereça o próximo lote (skill `canal-producao`): ela lê o relatório mais recente no planejamento.

### Rodar sozinho toda semana (Agendador de Tarefas do Windows)
Quando o usuário pedir, crie a tarefa você mesmo, no PowerShell (sem janela de administrador; roda com o usuário logado):

```powershell
$a = New-ScheduledTaskAction -Execute (Get-Command node).Source -Argument "`"$HOME\.claude\skills\canal-painel\tools\semana.mjs`" `"$HOME\canais`""
$t = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 8:47am
$c = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2)
Register-ScheduledTask -TaskName "Canais - relatorio da semana" -Action $a -Trigger $t -Settings $c -Force
```

- Ajuste os caminhos se a skill ou os canais estiverem em outro lugar, e o dia e a hora se o usuário pedir.
- `-StartWhenAvailable`: se o PC estava desligado no horário, roda assim que ligar.
- Testar agora: `Start-ScheduledTask -TaskName "Canais - relatorio da semana"` e, um minuto depois, confira o `pesquisa/<data>-semana.md`. Remover: `Unregister-ScheduledTask -TaskName "Canais - relatorio da semana" -Confirm:$false`.
- Mac/Linux: uma linha no `crontab -e` (`47 8 * * 1 node <skill>/tools/semana.mjs ~/canais`).

O token do YouTube se renova sozinho (refresh token), então a tarefa não pede login. Se o app OAuth ainda estiver em modo "Teste" no Google Cloud, o login expira a cada 7 dias e o relatório avisa.
