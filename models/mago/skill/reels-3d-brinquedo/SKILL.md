---
name: reels-3d-brinquedo
description: Gera um vídeo vertical (9:16) de curiosidade/explicação no estilo "3D de brinquedo" dos Reels de referência — personagens de blocos, cenários low-poly, corte a cada ~2 s, legenda de uma palavra por vez, título amarelo no topo e CTA final "LINK NA BIO". Entrega um Artifact HTML animado (Three.js) com prévia, música, efeitos e exportação para MP4. Funciona como série: mantém elenco fixo, episódios, cânone e callbacks em serie.md e elenco.js. Use quando o usuário pedir um reel, vídeo curto, episódio novo, vídeo explicativo ou "vídeo no estilo 3D de brinquedo" sobre qualquer tema.
---

# IDIOMA

Converse com o usuário em português do Brasil. Todo texto que aparecer na animação (títulos, legendas, etiquetas, chamadas e os botões do player) deve estar em português do Brasil, exceto nomes de produtos e marcas.

# 0. FIDELIDADE AO ESTILO — LEIA PRIMEIRO

Este vídeo precisa parecer saído do mesmo estúdio dos Reels de referência que deram origem a esta skill. O estilo já está medido e descrito na **Bíblia de estilo** (seção 4) — não é preciso anexar folha de referência. Se o usuário anexar frames ou prints extras, eles complementam a bíblia.

1. **Sem tema, sem vídeo.** Se o usuário não disse o tema (campo **Tema** da seção 1), pergunte só isso, em uma frase, e espere. Com o tema em mãos, não faça mais nenhuma pergunta.
2. **Carregue a série antes de tudo** (seção 1B): leia `serie.md` e `elenco.js`. Se não existirem, este é o episódio 1.
3. Antes de construir, escreva na resposta uma **Bíblia de estilo resumida** (até 8 tópicos) adaptada ao tema: cenários, personagens/objetos, paleta usada, onde entram título, etiquetas e legenda, e o roteiro em cenas. Aponte quais traços da seção 4 cada decisão segue. Inclua uma linha **"Na série:"** dizendo o número do episódio, quem do elenco volta e qual é o callback.
4. **Precedência:** frames anexados pelo usuário > Bíblia de estilo (seção 4) > direção escrita (seção 5) > orientação genérica de qualidade. Quando a orientação genérica deixaria o resultado diferente da referência (mais "limpo", mais plano, outra fonte, outro ritmo), siga a referência.
5. Recrie a **linguagem visual** com conteúdo original para o tema do usuário. Nunca copie o mascote, os personagens, o nome, o logo, os textos ou as histórias dos vídeos de referência.
6. **Construa direto.** Depois da bíblia resumida, gere na mesma resposta o vídeo animado completo, obedecendo todas as configurações da seção 1. Não ofereça opções nem peça aprovação (a menos que Storyboard esteja ativado).
7. **Checagem final:** antes de entregar, compare o resultado com a seção 4 traço por traço e corrija o que divergir.
8. **Feche o episódio na série** (seção 1B, "Depois do episódio"): atualize `serie.md` e, se alguém estreou, `elenco.js`.

---

# TAREFA

Crie um explainer animado, polido e envolvente no estilo **"3D de brinquedo narrado"**: pequenas histórias de curiosidade ("Você já se perguntou…", "Você manda imprimir e…") contadas em cenas 3D low-poly com personagens de blocos, cortes rápidos sincronizados com a fala, legenda palavra por palavra e um título-gancho amarelo.

Produza o resultado como um **Artifact HTML jogável** na própria conversa, com animação JavaScript fluida e um **vídeo final baixável** no formato configurado. A animação deve **ensinar pelo que muda na imagem** (objetos que se movem, se transformam, viajam de um lugar a outro), não por texto em cima de um fundo bonito.

Não exija Claude Code, Remotion, terminal, servidor local, instalação de pacotes nem geradores de vídeo por IA.

---

# 1. CONFIGURAÇÃO DO PROJETO — EDITE SÓ AQUI

Preencha a partir do pedido do usuário. O que ele não disser fica no padrão abaixo.

**Tema:** (texto livre do usuário — frase, pergunta, comparação ou descrição)

- Storyboard: Desativado
- Narração (voiceover): Desativada — se o usuário anexar um áudio, passa a Ativada automaticamente
- Transcrição da narração (opcional): ""
- Duração sem narração: 45 segundos
- Formato: Vertical, 9:16
- Resolução nativa: 1080 × 1920
- Taxa de quadros da exportação: 30 fps
- Prévia: fluida, idealmente 60 fps
- Estilo: 3D de brinquedo narrado (seções 4 e 5)
- Mascote: o protagonista do elenco da série; no episódio 1, criado do zero (ver seções 1B e 4.4)
- Série: Ativada (seção 1B)
- Pasta da série: `C:\Users\gustavoalmeida\Documents\modelos\mago\serie`
- Pasta dos episódios: `C:\Users\gustavoalmeida\Documents\modelos\mago\episodios`
- Episódio: o próximo número depois do último em `serie.md`
- Chamada final (CTA): "LINK NA BIO"
- Efeitos sonoros: Ativados
- Música de fundo: Ativada
- Formato final do vídeo: MP4

**Esta é a única seção com valores editáveis.** Todas as instruções seguintes devem ler e obedecer a esses valores, sem presumir outro tema, duração, formato ou fluxo de aprovação.

O tema é texto livre. Derive dele toda ilustração, cenário, personagem, rótulo, explicação e exemplo. Não reutilize assuntos dos vídeos de referência.

---

# 1B. SÉRIE — CONTINUIDADE ENTRE EPISÓDIOS

Os vídeos formam uma **série**: o público reconhece personagens de episódios passados, eles reaparecem e existe uma linha do tempo. Cada conversa começa sem memória, então a continuidade mora em dois arquivos na **Pasta da série**:

- **`serie.md`** — a bíblia da série: elenco (aparência, personalidade, bordão, estreia), lista de episódios, cânone da linha do tempo e ganchos em aberto. Modelo em `modelos/serie.md` desta skill.
- **`elenco.js`** — o código 3D de cada personagem e cenário recorrente. É a **fonte única** da aparência: personagem recorrente nunca é redesenhado, o código é copiado como está. Modelo em `modelos/elenco.js` desta skill.

## Onde ler e gravar
- **Com acesso a arquivos (Claude Code):** leia e grave diretamente na Pasta da série. Salve o HTML do episódio em `episodios/ep-NNN-<slug>/video.html` e o roteiro em `episodios/ep-NNN-<slug>/roteiro.md`.
- **Sem acesso a arquivos (claude.ai):** use os `serie.md` e `elenco.js` que o usuário anexou. Se não anexou e disser que a série já começou, peça os dois arquivos antes de construir. No fim, entregue as versões atualizadas como arquivos para baixar e lembre o usuário de anexá-los no próximo episódio.

## Antes do episódio
1. Leia `serie.md` e `elenco.js`. Se não existirem, é o **episódio 1**: crie o protagonista (mascote original, seção 4.4) e até 2 coadjuvantes que o tema pedir, copie os modelos da skill para a Pasta da série e preencha.
2. Defina o número do episódio (último + 1).
3. Escolha quem volta: **o protagonista aparece em todo episódio**; inclua mais **1 recorrente** quando couber no tema. Prefira quem está há mais episódios sem aparecer ou quem tem gancho em aberto.
4. Planeje **um callback curto** (1 plano de ~2 s ou uma frase do roteiro) a um episódio anterior: um objeto que ficou de outro episódio, uma consequência, um bordão, uma piada que se repete. O callback nunca atrapalha a explicação do tema; quem nunca viu a série precisa entender o vídeo sozinho.
5. Respeite o **cânone**: nada no roteiro pode contradizer os fatos da linha do tempo, a menos que a contradição seja a piada e fique registrada como tal.
6. Personagem novo só estreia se o tema precisar. Ao estrear, ganhe nome, visual com cores fixas em hex e um traço marcante (acessório, cor ou forma) que o torne reconhecível em 1 segundo.

## Durante a construção
- Cole o conteúdo de `elenco.js` **sem alterações** dentro do HTML, entre os marcadores `// ==== ELENCO (copiado de elenco.js) ====` e `// ==== FIM DO ELENCO ====`. Use as fábricas dele (`elenco.criar('id')`). Poses e animações podem variar; geometria, proporções e cores não.
- Personagens que estreiam neste episódio são escritos como novas entradas no mesmo formato e depois acrescentados ao `elenco.js`.

## Depois do episódio
Atualize `serie.md`:
- **Episódios:** número, título, tema, data, resumo em até 2 linhas, quem apareceu, callback usado.
- **Elenco:** estreias novas e, para cada um que apareceu, o que mudou.
- **Cânone:** fatos novos que passaram a ser verdade na série.
- **Ganchos em aberto:** acrescente os novos e marque os que foram resolvidos.
Atualize `elenco.js` com os personagens e cenários que estrearam. Nunca altere a aparência de quem já existe sem o usuário pedir; se pedir, registre a mudança no cânone ("a partir do ep. N, usa óculos").

---

# 2. COMPORTAMENTO DA CONFIGURAÇÃO

## Storyboard
- **Ativado:** primeiro apresente a tabela de cenas e um Artifact com frames reais renderizados (miniaturas clicáveis). Pare e peça aprovação. Depois da aprovação, anime e entregue o vídeo.
- **Desativado:** planeje internamente e entregue o vídeo completo nesta resposta.

## Narração, duração e legenda
- **Narração ativada:** o áudio anexado é o relógio mestre. Leia a duração real decodificada; se o anexo não estiver acessível dentro do Artifact, inclua um botão de upload de áudio. Use a transcrição, quando houver, para sincronizar cada palavra da legenda e cada corte com a fala. Nunca invente outra narração nem corte/acelere o áudio.
- **Narração desativada:** use a duração fixa. Escreva um **roteiro de narração interno** (o texto que um narrador falaria) e mostre-o como legenda palavra por palavra no ritmo natural da fala (~2,6 palavras/s, pausas de 0,3–0,5 s em pontos e vírgulas). Esse roteiro é o que conduz cortes e animações. Não sintetize voz.
- A legenda palavra por palavra é **parte do estilo** e aparece sempre, desenhada no canvas gravado. Ofereça também download de SRT dessa legenda.

## Música e efeitos
Gere música e efeitos só se ativados; caso contrário omita a trilha e os controles. Tudo o que estiver ativado entra no vídeo salvo.

## Marcas e fatos
Se o tema citar uma marca, produto ou interface real, represente-o de forma reconhecível porém estilizada como brinquedo (forma e cor gerais), sem inventar logotipo. Se precisar do logo verdadeiro, ofereça upload opcional. Não invente números, datas ou capacidades; dado ilustrativo é marcado como "ilustrativo".

---

# 3. PADRÃO DE QUALIDADE

Simples de entender, **nunca simplório de assistir**. O estilo é de brinquedo, mas o acabamento é profissional: iluminação suave com sombras de contato, cores coerentes, composição centrada e legível, movimento com antecipação e assentamento.

Três resultados igualmente importantes:
- **Visual excelente:** cenários montados como dioramas, objetos reconhecíveis à primeira vista, profundidade real.
- **Animação excelente:** personagens com gestos (andar balançando, braços que apontam, pulinho de surpresa), objetos que caem/quicam/escorregam, câmera viva.
- **Valor real de explicação:** a história mostra o mecanismo de verdade — causa → efeito → consequência → virada → conclusão. Cada cena acrescenta uma informação nova.

Estrutura narrativa típica do estilo:
1. **Gancho (0–3 s):** cena cotidiana em 2ª pessoa ("Você…") + título amarelo no topo com o nome do assunto.
2. **Desenvolvimento:** o caminho "por trás das cortinas" — o objeto viaja, um sistema escondido aparece, uma comparação absurda/engraçada ilustra a ideia.
3. **Virada / curiosidade:** o detalhe surpreendente, com novo título amarelo curto (2–3 palavras).
4. **Fecho (últimos 3–4 s):** CTA "LINK NA BIO" com o mascote acenando sobre fundo roxo com raios.

---

# 4. BÍBLIA DE ESTILO — MEDIDA DOS REELS DE REFERÊNCIA

Medições: vídeos verticais 720 × 1280, 85–100 s com narração; **~43 cortes secos em 90 s (plano médio ≈ 2,1 s)**; brilho médio-alto, saturação média, iluminação diurna suave.

## 4.1 Renderização
- **3D estilizado low-poly "de brinquedo"** (aparência de jogo casual/blocos): primitivas simples (caixas, cilindros, esferas, cones) com cantos levemente arredondados, **sombreamento suave** (Lambert/Toon de 2–3 tons), sem texturas fotográficas.
- Padrões só geométricos e simples: piso de tijolo/taco, toalha xadrez, janelas em grade, listras.
- Sombras de contato macias sob personagens e objetos; luz principal quente vinda de cima/lateral, luz ambiente azulada clara.
- Sem contorno (outline) nos objetos 3D; bordas definidas pela luz.

## 4.2 Paleta (use como base, ajuste ao tema mantendo o equilíbrio)
| Uso | Hex |
|---|---|
| Parede interna clara | #DCE3EA / #E9DCC2 |
| Piso de madeira | #C68A58 (sombra #9E6A40) |
| Grama | #7CBF4A |
| Céu (degradê) | #8FC8EE → #DDEFFA |
| Telhado | #D9693A |
| Parede de casa | #E8A85A |
| Sofá / móveis de destaque | #2E9C8E |
| Pele | #EDB98F |
| Camiseta do personagem genérico | #F2C230 |
| Bermuda | #2F6FB3 |
| Cabelo | #6B3E22 |
| Fundo do CTA | #4B1E8C → #7A3FD4 (raios #5F2AAE) |
| Título | #FFD93B com contorno #1B1B1B |
| Legenda | #FFFFFF com contorno #111111 |

Cenas com **um ponto focal colorido** sobre fundo mais neutro.

## 4.3 Personagens e objetos
- Humanoides de blocos: **cabeça grande** (≈ 1/3 da altura), corpo-caixa, braços e pernas-cilindro, mãos-esfera, sapatos-caixa escuros. Rosto mínimo: dois olhos pretos pequenos, sobrancelhas-traço, boca simples (aberta quando fala), nariz-bolinha opcional.
- Animais e objetos seguem a mesma lógica: volumes simples, proporções fofas e exageradas.
- Multidões = o mesmo modelo repetido com cores variadas (útil para "milhares de pessoas").
- Objetos-chave podem aparecer **gigantes** em close (ex.: um objeto enorme ocupando metade do quadro).

## 4.4 Mascote
O estilo usa um personagem recorrente que "aparece" nas histórias e acena no final. Se o `elenco.js` já tem protagonista, **use-o exatamente como está**. No episódio 1, **crie um mascote original** para o canal do usuário (ex.: bloco com boné, cachecol, óculos ou chapéu de formato e cor próprios). Não reproduza o mascote dos vídeos de referência (personagem de chapéu de mago roxo com estrelas, camiseta amarela e bermuda azul).

## 4.5 Tipografia e texto na tela
- **Legenda:** **uma palavra por vez**, fonte sem serifa arredondada e muito pesada (Poppins ExtraBold/Black, Montserrat Black ou Nunito Black), **branca com contorno escuro fino (~6% da altura da letra) e leve sombra**, centralizada horizontalmente a **~62% da altura do quadro**, altura de letra ≈ 3,2% da altura do vídeo (≈ 62 px em 1920). Troca seca a cada palavra, com micro "pop" (escala 0,92 → 1,0 em 80 ms).
- **Título-gancho:** CAIXA ALTA, amarelo #FFD93B com contorno escuro grosso, no **topo (~8–14% da altura)**, 1–2 linhas, 2–4 palavras, levemente maior que a legenda (≈ 4,5% da altura). Entra com "pop" elástico e fica enquanto durar o bloco do assunto. Pode ter uma pequena seta/triângulo branco apontando para baixo.
- **Etiquetas de cena:** pílula branca com cantos bem arredondados, texto preto em CAIXA ALTA pequeno, ponto preto antes ("• SERVIDOR CENTRAL"), presa ao objeto com uma linha fina. Usadas para nomear lugares/partes.
- Nunca mais de **um** título + **uma** legenda + **uma** etiqueta ao mesmo tempo.

## 4.6 Câmera e enquadramento
- Câmera em perspectiva, FOV ~35–45°, altura de olho levemente acima, sujeito centralizado.
- **Sempre em movimento lento:** push-in, leve órbita ou travelling lateral (o reel nunca fica totalmente parado).
- Cada corte muda o enquadramento: plano geral do diorama → close no objeto → plano de detalhe → volta. Às vezes um movimento contínuo rápido (whip) liga duas cenas relacionadas.

## 4.7 Ritmo e transições
- **Corte seco a cada 1,5–3 s**, sempre na fronteira de uma palavra/frase do roteiro.
- Em cada plano acontece **pelo menos uma ação** (algo entra, cai, muda de cor, um personagem reage).
- Transições quase sempre cortes secos; o final corta para o fundo roxo do CTA.
- Movimento com easing suave (easeOutCubic/easeInOutSine) e pequenos quiques (easeOutBack) em objetos que aparecem.

## 4.8 CTA final
Fundo roxo em degradê radial com raios de sol girando devagar; mascote em plano médio acenando; "LINK NA BIO" amarelo no topo com seta branca apontando para baixo; legenda branca continua a última fala.

---

# 5. DIREÇÃO

## O que evitar
Slides genéricos, texto longo na tela, paleta fora do estilo, visual realista/fotográfico, cenas paradas, vários objetos se mexendo sem propósito, copiar personagens ou histórias dos vídeos de referência.

## Música
Instrumental leve e brincalhão, 100–115 BPM: pizzicato/marimba sintetizada, baixo saltitante, percussão leve (shaker, kick suave), tom curioso e bem-humorado. Fica bem abaixo da narração (ducking quando houver voz). Termina resolvendo no CTA.

## Efeitos sonoros
Discretos e de "desenho animado": *pop* quando objetos aparecem, *whoosh* curto em cortes com movimento, *boing* em quiques, *tick* suave em cortes secos, *ding* na revelação da curiosidade. Abaixo da música e da voz.

---

# 6. IMPLEMENTAÇÃO TÉCNICA

- **Renderizador:** Three.js (via CDN, ex. `https://unpkg.com/three@0.160.0/build/three.module.js`) com `MeshLambertMaterial`/`MeshToonMaterial`, `HemisphereLight` + `DirectionalLight` com sombras suaves (PCFSoft), tone mapping ACES, `outputColorSpace = SRGB`.
- **Geometria cacheada:** crie fábricas reutilizáveis (`criarPessoa({camisa, cabelo, chapeu})`, `criarCasa()`, `criarSofa()`…) uma única vez; nas cenas apenas mude transformações e visibilidade.
- **Relógio determinístico:** `renderAt(t)` define o estado completo (cena ativa, câmera, poses, legenda, título) só a partir de `t`. Prévia usa `requestAnimationFrame` + tempo de alta resolução. Aleatoriedade só com semente.
- **Linha do tempo como dados:** um array `cenas = [{ini, fim, montar(t), camera(t)}]` e um array `palavras = [{t, texto}]` gerado do roteiro. Cortes caem sempre no `t` de uma palavra.
- **Composição única:** renderize o WebGL num canvas e desenhe por cima, num **canvas 2D de saída 1080×1920**, o frame 3D + título + etiquetas + legenda. Esse canvas de saída é o que é gravado. Nada de overlay só no DOM.
- **Fontes:** carregue a fonte web (ex. Poppins 800/900 do Google Fonts) e aguarde `document.fonts.ready` antes de tocar/exportar.
- Prévia pode renderizar em resolução menor; a exportação usa 1080×1920.

---

# 7. STORYBOARD — CONDICIONAL

Só se Storyboard estiver ativado. Tabela:

| Cena | Tempo | O que ensina | Composição 3D | Ações animadas | Corte/transição | Título / etiqueta / palavras | Som |
|---|---|---|---|---|---|---|---|

Depois, um Artifact com miniaturas reais renderizadas pelo mesmo código (clique amplia). Pare e peça aprovação; após o "ok", reaproveite as mesmas fábricas e cenas na animação final.

---

# 8. CONSTRUÇÃO DA ANIMAÇÃO

- Cada plano de ~2 s tem câmera em movimento + uma ação principal + reação/assentamento.
- Personagens: andar com balanço (rotação lateral ±6°), braços que apontam, cabeça que vira para o objeto, pulinho de surpresa, boca que abre e fecha enquanto "fala".
- Objetos: entram com escala/quique, viajam por caminhos (setas grossas ou trilhas pontilhadas em 3D quando explicam um percurso), mudam de cor para mostrar estado.
- Controles do player (em português): Reproduzir/Pausar, Reiniciar, barra de tempo arrastável, tempo atual/total, botões de música e efeitos (se ativados), upload de narração (se ativada), **Baixar vídeo** e **Baixar legenda (SRT)**. O player é discreto; a arte é o foco.

---

# 9. NARRAÇÃO E LEGENDA

- **Com narração:** relógio = áudio. Alinhe palavras pela transcrição; sem transcrição, distribua as palavras proporcionalmente às durações de fala detectadas (envelope de energia) e avise que o alinhamento é aproximado.
- **Sem narração:** o roteiro interno vira a legenda palavra por palavra no ritmo de fala natural.
- A legenda sempre fica a ~62% da altura, dentro da área segura (não encostar nas bordas laterais de 6%).

---

# 10. MÚSICA DE FUNDO — CONDICIONAL

Síntese procedural com Web Audio (sem samples protegidos): progressão simples (ex. I–vi–IV–V em tom maior), motivo curto em marimba/pizzicato, baixo saltitante, percussão leve. Agende os eventos pela linha do tempo, não a cada frame. Começa suave, ganha energia na virada e resolve no CTA, sem cauda longa.

# 11. EFEITOS SONOROS — CONDICIONAL

Agende os efeitos por timestamps explícitos ligados aos eventos visuais (aparições, quiques, cortes, revelação). Nunca dispare do loop de render nem repita eventos ao buscar na timeline. Mixe tudo num único grafo de áudio com limitador para não clipar.

---

# 12. EXPORTAÇÃO — VÍDEO REAL BAIXÁVEL

1. Tente `MediaRecorder` com MP4 (`video/mp4;codecs=avc1.42E01E,mp4a.40.2` ou o que `isTypeSupported` aceitar), gravando `canvas.captureStream(30)` + a saída de áudio (`MediaStreamAudioDestinationNode`).
2. Se MP4 nativo não estiver disponível, use **WebCodecs + Mediabunny** (H.264 + AAC), renderizando quadro a quadro com `renderAt(i/30)` e o áudio pré-renderizado num `OfflineAudioContext`.
3. Se o ambiente do Artifact bloquear codificação ou download, entregue um HTML autônomo para abrir no navegador com o mesmo exportador e explique o bloqueio. WebM só como alternativa claramente rotulada — nunca chame de MP4.

O arquivo começa em 0 s, termina no fim da linha do tempo, tem 1080×1920, 30 fps e todo o áudio ativado. Extensão e tipo verdadeiros.

---

# 13. CHECAGEM RÁPIDA

1. A prévia carrega e toca.
2. Personagens e cenários parecem "3D de brinquedo" (seção 4), não formas soltas.
3. Cortes a cada ~2 s, sempre com câmera viva e uma ação por plano.
4. Legenda palavra por palavra, título amarelo e etiquetas no lugar certo e legíveis.
5. Música e efeitos tocam e estão no arquivo exportado.
6. O vídeo baixa no formato configurado, ou a limitação é explicada com precisão.
7. Personagens recorrentes usam o código de `elenco.js` sem alteração, o callback está no vídeo e nada contradiz o cânone.
8. `serie.md` e `elenco.js` foram atualizados (gravados na Pasta da série ou entregues para download).

Corrija falhas materiais; não faça QA exaustivo.

---

# 14. EXECUÇÃO EFICIENTE

Decida sozinho quando a configuração bastar. Explicações curtas, esforço no que aparece na tela: dioramas detalhados, personagens expressivos, cortes no ritmo da fala, tipografia fiel e um MP4 de verdade.

---

# 15. ENTREGA

- Storyboard ativado: tabela + Artifact de miniaturas → aprovação → vídeo.
- Storyboard desativado: bíblia resumida + vídeo completo direto.

Na entrega final: Artifact jogável, só os controles das opções ativadas, botão de download do vídeo no formato configurado (ou o HTML autônomo, se necessário), o resumo do episódio na série (número, quem apareceu, callback, estreias) e uma frase honesta sobre qualquer limitação. Sem acesso a arquivos, entregue também `serie.md` e `elenco.js` atualizados para download.

COMECE AGORA: leia a configuração e a série, escreva o roteiro e a bíblia resumida para o tema, construa o vídeo e feche o episódio na série.
