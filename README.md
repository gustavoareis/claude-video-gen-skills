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

**Narração:** na hora da narração, as três perguntam se você vai gravar/enviar o áudio ou se ele deve ser **gerado no Voice Studio** (via free-voice). Nesse caso o Claude prepara o texto falado, você gera o áudio no Voice Studio e manda de volta, e ele deixa o `voice.wav` pronto e segue direto para a montagem.

### Áudio (`modelos/audio/`)

| Skill | O que faz |
|---|---|
| [free-voice](modelos/audio/free-voice/SKILL.md) | Narração com o [Voice Studio](https://voicestudio.sh/pt-BR/), app de voz gratuito que roda localmente (aqui, em outro PC): o Claude prepara o texto e o passo a passo, você gera o áudio lá e ele confere e converte o arquivo para `voice.wav`. Sem APIs nem chaves. |

Requisitos: o Voice Studio instalado no PC onde você gera a voz e ffmpeg/ffprobe no PATH (para converter ou juntar o áudio recebido).

### Canal (`modelos/canal/`)

Do nicho ao vídeo pronto para postar, para operar um canal dark de shorts no YouTube e no TikTok.

| Skill | O que faz |
|---|---|
| [pesquisa-tendencias](modelos/canal/pesquisa-tendencias/SKILL.md) | Pesquisa de nicho e tendências com dados reais da YouTube Data API: views/dia, outliers (views muito acima do tamanho do canal), raio-X de concorrentes, palavras dos títulos e autocomplete. Gera uma síntese e a `pauta.md` priorizada que as skills de vídeo usam. |
| [publicacao](modelos/canal/publicacao/SKILL.md) | Título (com alternativas para teste A/B), descrição, hashtags, tags, legenda do TikTok, comentário fixado, metadados e a capa gerada de um frame do vídeo (vertical 1080x1920 e horizontal 1280x720). Valida os limites das plataformas e gera um `publicacao.md` pronto para copiar. |
| [producao-em-serie](modelos/canal/producao-em-serie/SKILL.md) | Vários vídeos de uma vez: roteiros aprovados juntos, todas as narrações num pedido só para o Voice Studio, render em fila, publicação de cada um e o calendário de postagem. Retoma um lote parado. |

Tudo de um canal fica em `~/canais/<canal>/`: `canal.md` (perfil, horários, conteúdo para crianças), `pauta.md`, `pesquisa/`, `lotes/<data>/` (produção), `videos/` (só os MP4 finais e capas, prontos para subir) e `historico.md` (todo vídeo já feito, com status, links e views, atualizado pelo `lote.mjs`).

Requisitos: Node 18+ e ffmpeg/ffprobe. A pesquisa precisa de uma chave gratuita da YouTube Data API v3 (só leitura), salva em `pesquisa-tendencias/key.txt` ou em `YOUTUBE_API_KEY`. O passo a passo está na skill. O upload e o agendamento ainda são manuais, usando o `publicacao.md` e o `calendario.md`.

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
