# claude-video-gen-skills

Skills para o Claude que transformam uma ideia em vídeo curto vertical (1080x1920) narrado em pt-BR: o Claude sugere ideias, escreve o roteiro e monta o MP4 final com animação, música, efeitos sonoros e legendas. As skills de canal cuidam do resto: pesquisa de nicho e tendências, título, descrição, capa, produção em série e calendário de postagem.

## Skills

### Vídeo (`modelos/video/`)

| Skill | O que faz |
|---|---|
| [cartoon-short](modelos/video/cartoon-short/SKILL.md) | Short de cartoon: personagens 2D com cabeça de feijão num mundo 3D colorido com contorno de nanquim. Bom para histórias reais curiosas. |
| [low-poly-short-generico](modelos/video/low-poly-short-generico/SKILL.md) | "Tutorial absurdo" em 2ª pessoa num mundo 3D low-poly, com legenda palavra por palavra, rótulos amarelos e um CTA em loop. A persona e o CTA do canal são configuráveis. |
| [low-poly-short-mago](modelos/video/low-poly-short-mago/SKILL.md) | O mesmo formato low-poly, já configurado com a persona do mago. |

Requisitos: Node 18+ (o cartoon-short pede 20+), ffmpeg e ffprobe no PATH e acesso ao npm na primeira execução. O setup de cada kit instala o Playwright e o Chromium se faltarem.

**Narração:** na hora da narração, as três perguntam se você vai gravar/enviar o áudio ou se ele deve ser **gerado no Voice Studio** (via free-voice). Nesse caso o próprio Claude gera o áudio no Voice Studio deste PC, pela API local do app, deixa o `voice.wav` pronto e segue direto para a montagem.

### Áudio (`modelos/audio/`)

| Skill | O que faz |
|---|---|
| [free-voice](modelos/audio/free-voice/SKILL.md) | Narração com o [Voice Studio](https://voicestudio.sh/pt-BR/), app de voz gratuito que roda neste PC: o Claude prepara o texto e gera o áudio sozinho pela API local do app (`localhost:3900`), com a voz escolhida para o canal, e deixa o `voice.wav` pronto. Sem APIs na nuvem nem chaves. |

Requisitos: o Voice Studio instalado e **aberto** no mesmo PC onde os vídeos são montados (a API local só existe com o app aberto) e ffmpeg/ffprobe no PATH.

### Canal (`modelos/canal/`)

Do nicho ao vídeo pronto para postar, para operar um canal dark de shorts no YouTube e no TikTok.

| Skill | O que faz |
|---|---|
| [pesquisa-tendencias](modelos/canal/pesquisa-tendencias/SKILL.md) | Pesquisa de nicho e tendências com dados reais da YouTube Data API: views/dia, outliers (views muito acima do tamanho do canal), raio-X de concorrentes, palavras dos títulos e autocomplete. Gera uma síntese e a `pauta.md` priorizada que as skills de vídeo usam. |
| [publicacao](modelos/canal/publicacao/SKILL.md) | Título (com alternativas para teste A/B), descrição, hashtags, tags, legenda do TikTok, comentário fixado, metadados e a capa gerada de um frame do vídeo (vertical 1080x1920 e horizontal 1280x720). Valida os limites das plataformas e gera um `publicacao.md` pronto para copiar. Sobe e agenda no YouTube pela API (login do canal) e puxa as métricas do YouTube Analytics: retenção, % assistido, views engajadas, feed de Shorts e CTR, cruzados com o gancho de cada vídeo. |
| [producao-em-serie](modelos/canal/producao-em-serie/SKILL.md) | Vários vídeos de uma vez: roteiros aprovados juntos, todas as narrações geradas no Voice Studio, render em fila, publicação de cada um, calendário, upload agendado no YouTube e limpeza do disco (`frames/`, `stills/`…) dos vídeos já no ar. Retoma um lote parado. |

Tudo de um canal fica em `~/canais/<canal>/`: `canal.md` (perfil, horários, conteúdo para crianças), `pauta.md`, `pesquisa/`, `lotes/<data>/` (produção), `videos/` (só os MP4 finais e capas, prontos para subir) e `historico.md` (todo vídeo já feito, com status, links e views, atualizado pelo `lote.mjs`).

Requisitos: Node 18+ e ffmpeg/ffprobe. A pesquisa precisa de uma chave gratuita da YouTube Data API v3 (só leitura), salva em `pesquisa-tendencias/key.txt` ou em `YOUTUBE_API_KEY`. O upload e as métricas usam um cliente OAuth do Google Cloud (`publicacao/client_secret.json`) e o login de cada canal (`<canal>/.youtube/token.json`); o passo a passo está na skill `publicacao`. Enquanto o projeto do Google Cloud não passar na auditoria da YouTube API, os vídeos enviados pela API ficam privados. O TikTok continua manual, pelo `publicacao.md` e o `calendario.md`.

## Instalação

**Claude Code:** copie a pasta da skill para `~/.claude/skills/`.

```powershell
Copy-Item -Recurse modelos\video\cartoon-short $HOME\.claude\skills\
```

**claude.ai (app ou web):** gere os zips e suba em *Settings → Capabilities → Skills*.

```powershell
python scripts/empacotar.py
```

Os zips vão para `dist/`, um por skill. Para gerar só alguns, passe os nomes: `python scripts/empacotar.py cartoon-short free-voice`.

## Estrutura

```
modelos/
  audio/free-voice/          SKILL.md
  video/<skill>/             SKILL.md + kit/ (engine, tools e exemplo pronto)
  canal/<skill>/             SKILL.md + tools/ (scripts Node sem dependências)
scripts/empacotar.py         gera dist/<skill>.zip
```

Cada pasta com um `SKILL.md` é uma skill. Chaves e arquivos de segredo ficam fora do git e dos zips.
