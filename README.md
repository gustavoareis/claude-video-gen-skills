# claude-video-gen-skills

Skills para o Claude que transformam uma ideia em vídeo curto vertical (1080x1920) narrado em pt-BR: o Claude sugere ideias, escreve o roteiro e monta o MP4 final com animação, música, efeitos sonoros e legendas.

## Skills

### Vídeo (`modelos/video/`)

| Skill | O que faz |
|---|---|
| [cartoon-short](modelos/video/cartoon-short/SKILL.md) | Short de cartoon: personagens 2D com cabeça de feijão num mundo 3D colorido com contorno de nanquim. Bom para histórias reais curiosas. |
| [low-poly-short-generico](modelos/video/low-poly-short-generico/SKILL.md) | "Tutorial absurdo" em 2ª pessoa num mundo 3D low-poly, com legenda palavra por palavra, rótulos amarelos e um CTA em loop. A persona e o CTA do canal são configuráveis. |
| [low-poly-short-mago](modelos/video/low-poly-short-mago/SKILL.md) | O mesmo formato low-poly, já configurado com a persona do mago. |

Requisitos: Node 18+ (o cartoon-short pede 20+), ffmpeg e ffprobe no PATH e acesso ao npm na primeira execução. O setup de cada kit instala o Playwright e o Chromium se faltarem.

**Narração:** na hora da narração, as três perguntam se você vai gravar/enviar o áudio ou se ele deve ser **gerado com a free-voice**. Nesse caso o Claude pergunta qual das suas vozes usar, gera o `voice.wav` a partir do roteiro e segue direto para a montagem. Isso funciona no Claude Code, com a free-voice instalada em `~/.claude/skills/`.

### Áudio (`modelos/audio/`)

| Skill | O que faz |
|---|---|
| [free-voice](modelos/audio/free-voice/SKILL.md) | Narração grátis com o TTS do Google Gemini: dezenas de vozes, criação de vozes sob medida a partir de uma descrição e troca automática entre 4 modelos quando a cota diária grátis de um acaba. |

Requisitos: Python 3 e uma chave grátis do [Google AI Studio](https://aistudio.google.com/apikey). No plano gratuito, o Google pode usar o texto enviado para melhorar os produtos dele, então não mande nada privado.

## Instalação

**Claude Code:** copie a pasta da skill para `~/.claude/skills/`.

```powershell
Copy-Item -Recurse modelos\video\cartoon-short $HOME\.claude\skills\
```

**claude.ai (app ou web):** gere os zips e suba em *Settings → Capabilities → Skills*.

```powershell
python scripts/empacotar.py
```

Os zips vão para `dist/`, um por skill. Para gerar só alguns, passe os nomes: `python scripts/empacotar.py cartoon-short free-voice`. A free-voice precisa chamar a API do Google a partir da sua máquina, então use-a pelo Claude Code.

## Estrutura

```
modelos/
  audio/free-voice/          voice.py + SKILL.md
  video/<skill>/             SKILL.md + kit/ (engine, tools e exemplo pronto)
scripts/empacotar.py         gera dist/<skill>.zip
```

Cada pasta com um `SKILL.md` é uma skill. Os arquivos pessoais da free-voice (chave, cota, vozes, favoritas) ficam fora do git e dos zips.
