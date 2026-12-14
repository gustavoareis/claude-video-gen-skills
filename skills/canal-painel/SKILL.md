---
name: canal-painel
description: Painel e relatório da semana dos canais dark. Gera uma página HTML com todos os canais (o que postar hoje no TikTok, o que vai ao ar nos próximos 14 dias, lotes em andamento com QA, moldes de gancho que seguram o público, melhores vídeos e os que morreram, pauta e disco a liberar) e um relatório semanal por canal que atualiza views e Analytics e diz o que repetir no próximo lote. Pode rodar sozinho toda semana pelo Agendador de Tarefas do Windows. Use quando o usuário pedir painel, dashboard, visão geral dos canais, "o que tenho pra postar hoje", relatório da semana, como foram os vídeos da semana, que gancho funciona, ou para agendar essa rotina.
---

# Painel dos canais + relatório da semana

Fecha o ciclo **postou → mediu → o próximo lote fica melhor** sem o usuário precisar lembrar. Só lê o que as outras skills já gravam (`historico.json`, `lotes/*/serie.json`, `out/qa.json`, `pauta.md`) e chama as ferramentas delas para atualizar os números. Não muda roteiro, vídeo nem agenda.

## Ferramentas (`tools/`)

Ache a pasta desta skill (`find / -name SKILL.md -path "*canal-painel*" 2>/dev/null` se precisar). Precisa de Node 18+ e das skills `canal-producao`, `canal-pesquisa` e `canal-publicacao` na pasta vizinha (como ficam em `~/.claude/skills/`).

- `node <skill>/tools/semana.mjs [<pastaDosCanais | pastaDoCanal>] [--sem-rede] [--dias 90]`: padrão `~/canais`, todos os canais. Para cada um: `lote.mjs historico` → `yt.mjs meus` (views; precisa da chave da `canal-pesquisa`) → `youtube.mjs metricas` (retenção e % assistido; só se o canal tem login em `.youtube/token.json`) → grava `pesquisa/<data>-semana.md` e `.json`. No fim, refaz o painel. Falta de chave, login ou internet vira aviso no relatório, sem parar. `--sem-rede` usa só os números já salvos.
- `node <skill>/tools/painel.mjs [<pastaDosCanais>] [--abrir]`: grava `~/canais/painel.html` (uma página, sem servidor; as capas vêm de `<canal>/videos/`). O `lote.mjs` refaz o painel sozinho depois de `status`, `postado`, `enviar`, `calendario` e `historico`, então ele quase sempre está em dia.
- `tools/dados.mjs`: a leitura e as contas que os dois usam (moldes, formatos, vídeos que morreram, pendências, disco).

## Moldes de gancho

Cada vídeo tem um **molde**, o tipo da 1ª frase falada: `pergunta`, `numero` (número exato), `e-se`, `erro-comum` (a maioria erra), `segredo` (ninguém te conta), `contraste` (parece X, mas é Y), `historia` (história real) e `afirmacao` (fato absurdo). A lista e os exemplos ficam em `canal-producao/tools/moldes.mjs`. A `canal-producao` grava o molde no `serie.json` quando escreve os roteiros; vídeos sem ele, inclusive os antigos, têm o molde adivinhado pela frase (marcado com `*` no `historico.md`).

Comparar por molde, e não por frase, é o que permite somar vídeos diferentes: "molde Pergunta segura 75 % em ~3 s, Fato absurdo 50 %". Com menos de 2 vídeos num molde, o número aparece, mas como "pouco para concluir".

## Fluxo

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
