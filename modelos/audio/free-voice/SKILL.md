---
name: free-voice
description: Prepara narrações, locuções e áudios falados para o usuário gerar no Voice Studio (voicestudio.sh), que roda em outro PC dele, e depois deixa o áudio recebido pronto (voice.wav). Use sempre que o usuário pedir voz, voiceover, narração, locução, áudio falado ou TTS.
---

# free-voice (Voice Studio)

A narração é gerada **só no Voice Studio** (https://voicestudio.sh), o app gratuito de voz local do usuário.
Ele roda **em outro PC**, então o Claude não gera áudio. Ele prepara o texto, o usuário gera lá e manda o arquivo de volta.

Regras fixas:
- Nunca gere voz de outro jeito: nada de API de TTS (Gemini, ElevenLabs, OpenAI…), nada de script de síntese, nada de TTS do sistema.
- Não tente acessar o Voice Studio pela rede nem pela API local dele (`localhost:3900`): ele fica em outra máquina.
- A escolha da voz é do usuário, dentro do Voice Studio. O Claude não lista nem escolhe vozes. Se o usuário disser qual voz vai usar, só ajuste a sugestão de estilo a ela.

## 1. Preparar o texto

Salve o texto falado em `narracao.txt` (na pasta do projeto, ou em `work/narracao.txt` nas skills de vídeo):
- Só o que vai ser falado: sem títulos, rubricas, `#`, `*asteriscos*`, emojis ou marcações.
- Números, datas, siglas e símbolos por extenso ("dois mil e vinte e seis", não "2026"; "por cento", não "%").
- Sem tags como `<laugh>` ou `[pausa]`: o Voice Studio não usa tags no texto e pode lê-las em voz alta. A pontuação cria as pausas (vírgula = curta, ponto = média, parágrafo = longa).
- Não mude palavras de um roteiro já aprovado: as skills de vídeo alinham o roteiro à voz.
- Texto longo: se passar de ~4.000 caracteres, divida em partes (`narracao-01.txt`, `narracao-02.txt`…) sempre no fim de um parágrafo ou frase.

## 2. Passar para o usuário

Como o Voice Studio está em outro PC, **mostre o texto no chat** num bloco de código (uma parte por bloco), pronto para copiar, e diga onde salvou o arquivo. Junto, em poucas linhas:
1. No Voice Studio, abra **Voice** (ou **Voice clone**, se for uma voz clonada) e escolha a voz.
2. Cole o texto em **Script**. Idioma: **Português** (ou Auto).
3. Se a engine aceitar instrução de estilo, use: `<sugestão de estilo em poucas palavras, ex.: "narrador firme e caloroso, ritmo animado">`.
4. Clique em **Synthesize Audio**, ouça e exporte em **WAV** (mp3 também serve).
5. Mande o arquivo de volta: anexe aqui ou coloque na pasta do projeto e diga o nome.

Depois **pare e espere o áudio**. Não siga adiante sem ele.

## 3. Receber o áudio

Quando o arquivo chegar (caminho que o usuário indicar ou arquivo na pasta do projeto):
- Confira com `ffprobe -v error -show_entries format=duration:stream=codec_name,sample_rate,channels -of default=nw=1 "<arquivo>"`.
- Deixe como `voice.wav` na pasta do projeto (a menos que o usuário peça outro nome):
  - WAV: só copie/renomeie. Outro formato: `ffmpeg -y -i "<arquivo>" voice.wav`.
  - Várias partes, em ordem: crie `partes.txt` com uma linha `file 'parte.wav'` por arquivo e rode `ffmpeg -y -f concat -safe 0 -i partes.txt voice.wav`.
  - Nunca mude a voz (sem filtro, sem mudar velocidade ou tom).
- Compare a duração com a estimativa do roteiro (~2,8 palavras/s). Se ficou mais de 20 % mais longa ou mais curta, avise em uma linha e sugira ajustar a velocidade ou o estilo no Voice Studio, ou enxugar o roteiro.
- Diga em uma linha o arquivo final e a duração.

Se o usuário quiser trocar a voz depois, volte ao passo 2 com o mesmo texto.
