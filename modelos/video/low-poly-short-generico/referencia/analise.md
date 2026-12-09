# Análise dos 12 vídeos de referência

Fonte: 12 vídeos de um canal pt-BR do formato (os arquivos não vão junto com a skill). Medido com ffprobe/ffmpeg (cortes por `select=scene`, níveis por RMS em janelas de 0,1 s) e transcrição Whisper small. Serve de base para os números da `SKILL.md`. Os roteiros, a persona e os personagens do canal de referência **não** são para copiar: só a estrutura e os números.

## Métricas

| # | Tema (resumo) | Variante | Duração | Palavras | Pal/s | Cortes | Mediana do plano |
|---|---|---|---|---|---|---|---|
| 01 | usina nuclear miniatura em casa | cadeia absurda | 78,9 s | 286 | 3,6 | 28 | 2,5 s |
| 02 | vizinho com parque de diversões | cadeia absurda | 83,3 s | 267 | 3,2 | 24 | 2,4 s |
| 03 | agradecer 60 mil seguidores | meta + vocabulário | 86,9 s | 187 | 2,2 | 28 | 2,7 s |
| 04 | banheiro com privada "cyberpunk" | cadeia absurda | 87,1 s | 235 | 2,7 | 27 | 2,7 s |
| 05 | dirigir de Crocs ("primeiro você precisa") | cadeia de pré-requisitos | 86,4 s | 229 | 2,7 | 16 | 5,0 s |
| 06 | livro achado na calçada | escalada de vocabulário | 108,7 s | 416 | 3,8 | 51 | 1,8 s |
| 07 | atingir a "gnose" | místico com palavras inventadas | 98,3 s | 268 | 2,7 | 24 | 2,6 s |
| 08 | ler com dicionário do lado | escalada de vocabulário | 100,7 s | 212 | 2,1 | 38 | 2,0 s |
| 09 | programador e a impressora | observação/estereótipo | 100,7 s | 295 | 2,9 | 17 | 3,7 s |
| 10 | café especial | observação/estereótipo | 95,6 s | 293 | 3,1 | 27 | 2,6 s |
| 11 | energia de uma pedrinha (reator) | explicador "científico" | 128,5 s | 410 | 3,2 | 63 | 1,7 s |
| 12 | assistir ao próprio vídeo do canal | meta/recursivo | 98,3 s | 335 | 3,4 | 27 | 3,0 s |

- Todos: 720x1280, 30 fps, vertical. Duração 79-129 s (mediana ~97 s).
- Planos (370 medidos): p10 0,8 s · p25 1,6 s · **mediana 2,3 s** · p75 3,7 s · p90 5,7 s. Cortes secos, sem transição.
- Ritmo de fala: 2,1-3,8 palavras/s, típico ~3.
- Áudio: a cama musical nas pausas fica ~10-13 dB abaixo do nível da fala; a música não para (exceto 1 vídeo); voz seca e próxima.

## Visual

- 3D low-poly flat-shaded, cores saturadas, sombras suaves, céu/fundo limpo. Personagem em bloco (cabeça grande, camiseta lisa), objetos e animais com olhos e boca.
- Todo plano com push-in lento (ou órbita/subida lenta). Câmera quase sempre na altura do personagem ou um pouco acima.
- **Legenda**: uma palavra por vez, Title Case, Poppins Bold branca com contorno preto, centralizada a ~68,75 % da altura; palavras-chave em amarelo.
- **Rótulos**: texto amarelo em caixa alta, levemente inclinado, com pop, no terço superior — nomeia cada conceito ("Esse é o ___", números, nomes de personagens).
- Onomatopeias, balões de fala, etiquetas, "?"/"!", brilhos, confete, ícone ⏩, molduras de celular/REC/barra de progresso/banner como apoio.
- Final: "PARABÉNS!" com confete → recapitulação → CTA com a persona do canal (acessório na cabeça), "SEGUE O [CANAL]"/"LINK NA BIO" + seta sobre fundo colorido com zigue-zague → "porque..." que volta ao frame inicial (loop).

## Roteiro

- **Ganchos** (10 de 12 abrem com "Se..."): "Se [absurdo], a maioria das pessoas [banal]. Isso é um erro." / "Se você quiser X, primeiro você precisa Y." / "Se você [situação comum], [observação]."
- **Motor**: "Mas [tão X que Y]... Então você [solução pior]..." repetido 3-6 vezes, cada elo batizado com um nome pomposo ("Esse é o ...").
- **Universo recorrente**: personagens e números que voltam entre vídeos (callbacks) — cria fidelidade. Para o canal do usuário: `universo.md`.
- **Fechamento**: volta ao começo ou explode tudo; "Parabéns! Você [estado final com 2-3 consequências]".
- **CTA**: ameaça/insulto cômico ("Me segue agora, ou...", "Se você não seguir o [canal], ...") ou "o link do treinamento tá na bio, porque..." — o "porque..." emenda no gancho.
