---
name: publicacao
description: Prepara um vídeo pronto para publicar no YouTube Shorts e no TikTok - título (com alternativas para teste A/B), descrição, hashtags, tags, legenda do TikTok, comentário fixado, metadados (categoria, conteúdo para crianças, conteúdo sintético) e a capa/thumbnail gerada a partir de um frame do vídeo com texto grande, nos formatos vertical e horizontal. Valida tudo contra os limites das plataformas e entrega um publicacao.md pronto para copiar. Use quando o usuário pedir título, descrição, hashtags, thumbnail, capa, metadados ou "deixar pronto para postar" de um vídeo.
---

# Publicação: título, descrição, capa e metadados

Entrada: a pasta de um projeto das skills de vídeo (tem `out/<titulo>.mp4`, `work/script.txt` e, se o render foi local, `frames/`). Saída, em `<projeto>/publicacao/`:

```
publicacao.json        tudo em formato de máquina (o upload automático vai ler daqui no futuro)
publicacao.md          tudo pronto para copiar e colar no YouTube Studio e no TikTok
capa-vertical-A.jpg    1080x1920 (capa do Short / do TikTok), mais as variações -B, -C
capa-horizontal-A.jpg  1280x720 (reserva para playlist e vídeo longo)
candidatos.jpg         folha com os frames limpos candidatos a capa
previa.jpg             as variações como aparecem no YouTube e no TikTok
```

O upload e o agendamento ainda são manuais: o usuário usa o `publicacao.md`.

## Regras

- Título, descrição e capa cumprem o que o vídeo entrega. Curiosidade sim, mentira não: nada de prometer algo que não está no vídeo, nada de "REAL", "PROVA" ou chocante sobre coisa inventada.
- Nunca copie título ou capa de outro canal; use os **padrões** da pesquisa (`pesquisa/*-sintese.md`), não as frases.
- **Conteúdo para crianças** (YouTube, exigência legal/COPPA) é decisão do usuário: leia do `canal.md`. Se não estiver lá, pergunte uma vez com AskUserQuestion e salve no `canal.md`. Visual de desenho animado não torna o vídeo "para crianças" por si só: o que conta é o público-alvo. Nunca presuma.
- **Conteúdo alterado ou sintético** (YouTube): `false` para animação estilizada (cartoon, low-poly) e narração por voz sintética; `true` só se houver cena realista que possa ser confundida com pessoa, lugar ou evento real.
- Mantenha o usuário informado com a lista de tarefas.

## Ferramentas

Ache a pasta desta skill (`find / -name SKILL.md -path "*publicacao*" 2>/dev/null` se precisar). Precisam de Node 18+, ffmpeg/ffprobe e do Playwright que o `setup.mjs` do kit de vídeo já instalou no projeto.

- `node <skill>/tools/capa.mjs <projeto> --candidatos [--n 12]`: renderiza com o motor do projeto N frames **limpos** (sem legenda, rótulos nem onomatopeias) espaçados pelo vídeo e monta `publicacao/candidatos.jpg` (c01, c02… da esquerda para a direita, linha de cima e depois a de baixo), imprimindo o número do frame de cada um.
- `node <skill>/tools/capa.mjs <projeto> --frame <n|cNN> --texto "LINHA 1|LINHA 2" --nome A [opções]`: renderiza o frame limpo e gera `capa-vertical-A.jpg` (1080x1920) e `capa-horizontal-A.jpg` (1280x720). Opções: `--cam "x,y,z|tx,ty,tz|fov"` (câmera feita só para a capa, por exemplo um close no rosto; use as coordenadas do `story.js`), `--com-overlays` (mantém rótulos e onomatopeias), `--destaque "PALAVRA"`, `--estilo faixa|contorno` (padrão `faixa`), `--posicao topo|meio|base`, `--zoom 1.3 --foco 0.5,0.35`, `--cor "#FFD400"`. Sem `--destaque`, a última linha sai amarela.
- `node <skill>/tools/capa.mjs <projeto> --previa`: monta `publicacao/previa.jpg` com todas as `capa-vertical-*.jpg` lado a lado, como aparecem de verdade: na aba Shorts do canal do YouTube (com o título), na grade do perfil do TikTok (corte central 3:4) e bem pequenas (busca e sugeridos).
- A legenda **nunca** entra na capa. Projetos criados com uma versão antiga do kit (o `tools/render.mjs` não tem `RENDER_OPTS`) caem no frame do MP4, que tem legenda: copie `tools/render.mjs` e `web/main.js` do kit atual para o projeto antes de gerar a capa.
- `node <skill>/tools/validar.mjs <projeto>`: confere `publicacao.json` contra os limites (título ≤ 100, sem `<` `>`, descrição ≤ 5000 bytes, ≤ 15 hashtags, tags ≤ 500 caracteres, legenda do TikTok, duração ≤ 180 s, vídeo vertical, capas ≤ 2 MB) e gera o `publicacao.md`. Sai com erro se algo seria recusado.

## Fluxo

### 1. Contexto

Leia `work/script.txt` (o roteiro é a fonte da verdade do conteúdo), o `canal.md` e a síntese mais recente em `pesquisa/` (procure na pasta do canal, normalmente `~/canais/<canal>/`; no modo lote é `../../` a partir do projeto). Sem `canal.md`, pergunte o mínimo: nome do canal, hashtags fixas, conteúdo para crianças.

### 2. Título

Escreva **5 opções** e escolha uma (as outras vão em `titulosAlternativos`, para o "Testar e comparar" do YouTube):

- 30-60 caracteres; a ideia central cabe nos primeiros ~40 (é o que aparece no feed de Shorts).
- Palavra-chave do nicho no começo, se couber natural.
- Abre uma lacuna de curiosidade que o vídeo fecha: pergunta, número ridículo e exato, contraste ("parece X, mas é Y"), "e se…", consequência absurda.
- Conversa com o gancho falado nos primeiros 2 segundos, sem repetir palavra por palavra.
- Sem CAIXA ALTA inteira (no máximo 1-2 palavras), no máximo 1 emoji, sem hashtag no título.
- Varie os moldes entre as 5 opções (pergunta, afirmação, número, "e se", "por que").

### 3. Capa

O que importa (pesquisa de referências, dez/2026):
- No Shorts, a capa **não aparece no feed de deslizar**. Ela aparece na aba Shorts do canal, na busca, nos sugeridos e na grade do perfil do TikTok. Ou seja, ela vende o vídeo para quem já está curioso: precisa ser legível **pequena**.
- Título e capa são **um pacote**: pense nos dois juntos, como o time do MrBeast, que faz dezenas de conceitos de título + capa antes de escolher. A capa não repete o título, ela completa.
- Rosto ou objeto com **expressão forte e em close** chama mais atenção. Pouca coisa na cena e alto contraste entre o texto e o fundo.
- **2-5 palavras** no máximo. Acima disso, ninguém lê no tamanho do celular.
- **Zona segura**: a grade do TikTok mostra só o centro 3:4 (corta ~240 px em cima e embaixo de 1080x1920), e a interface cobre o rodapé e a lateral direita. O gerador já mantém o texto dentro dessa área; o assunto também precisa estar nela.
- Formato: o YouTube recomenda 9:16 para capa de Shorts (até 2 MB). A horizontal 1280x720 é de reserva, para playlists e vídeos longos.

Passo a passo:
1. `capa.mjs <projeto> --candidatos` e olhe `publicacao/candidatos.jpg` (Read).
2. Faça **3 variações com conceitos diferentes** (`--nome A`, `B`, `C`), por exemplo:
   - **A, a cena do gancho**: o frame que mostra o absurdo inteiro (personagem + objeto).
   - **B, o close na emoção**: um rosto ou objeto com expressão forte ocupando o quadro. Se nenhum frame tiver esse close, crie com `--cam` (aproxime a câmera do rosto, fov 25-35, olhando para o personagem do `story.js`).
   - **C, outro texto ou estilo**: outro ângulo da promessa, ou `--estilo contorno`.
3. Texto de cada uma: **2-5 palavras** em 1-3 linhas que completam o título. Ex.: título "Por que a geladeira começou a falar francês?" → capa "ELA FALA|FRANCÊS". Destaque a palavra mais forte em amarelo. Padrão da casa: **`faixa` no `topo`** (tarjas branca/amarela, legíveis até na miniatura de busca e longe do contador de views do TikTok). Se o rosto do frame está no topo e a faixa o cobre, não troque a posição: refaça com `--cam` mirando um pouco acima da cabeça, para o rosto descer para o meio do quadro, e confira na prévia. Use `contorno`, `meio` ou `base` só numa variante de teste.
4. `capa.mjs <projeto> --previa` e olhe `publicacao/previa.jpg` (Read). Corte as variações que falham em algum ponto: o texto tapa o rosto, fica ilegível no tamanho pequeno, o assunto some no corte do TikTok ou duas variações ficaram parecidas demais. Refaça e gere a prévia de novo.
5. Escolha a melhor como capa principal (vai em `capa.vertical`/`capa.horizontal` do JSON) e guarde as outras em `capa.variantes`, para o "Testar e comparar" do YouTube quando ele estiver disponível para Shorts no canal.
6. **TikTok**: o app às vezes só deixa escolher a capa entre os frames do vídeo. Por isso o frame 0 do vídeo (a imagem do gancho) já precisa funcionar como capa. Se o usuário puder subir imagem, use a `capa-vertical`.

### 4. Descrição, hashtags, tags, TikTok

- **Descrição YouTube**: linha 1 = o gancho + palavra-chave (é o que aparece no preview); 1-3 linhas expandindo sem dar o final; uma linha de CTA do canal ("Segue o canal pra mais ___"); por fim **3-5 hashtags** (as fixas do `canal.md` + 1-2 do tema). Sem links externos sem o usuário pedir.
- **Tags YouTube**: 8-15, do específico ao geral, termos que as pessoas buscam (use o `sugestoes` da pesquisa se houver). Peso baixo no algoritmo, mas ajudam em erros de digitação e variações.
- **Categoria**: 24 Entretenimento (padrão), 27 Educação (explicador/curiosidade), 1 Filmes e animação, 23 Comédia.
- **Legenda TikTok**: 1-2 frases curtas com palavra-chave (o TikTok indexa a legenda para busca), terminando numa pergunta que puxa comentário; depois 3-6 hashtags (nicho + tema; evite só #fyp/#viral).
- **Comentário fixado** (as duas plataformas): uma pergunta ou enquete ligada ao vídeo, para puxar respostas.

### 5. JSON + validação

Grave `<projeto>/publicacao/publicacao.json` (caminhos relativos ao projeto):

```json
{
  "titulo": "Título escolhido",
  "titulosAlternativos": ["Opção 2", "Opção 3", "Opção 4", "Opção 5"],
  "video": "out/Titulo.mp4",
  "capa": { "vertical": "publicacao/capa-vertical-A.jpg", "horizontal": "publicacao/capa-horizontal-A.jpg", "frame": 412, "texto": "ELA FALA|FRANCÊS", "variantes": ["publicacao/capa-vertical-B.jpg", "publicacao/capa-vertical-C.jpg"] },
  "youtube": {
    "titulo": "Título escolhido",
    "descricao": "Linha 1...\n\nSegue o canal...\n\n#tag1 #tag2 #tag3",
    "tags": ["tag 1", "tag 2"],
    "categoriaId": "24",
    "idioma": "pt-BR",
    "paraCriancas": false,
    "conteudoSintetico": false,
    "comentarioFixado": "Pergunta?",
    "playlist": ""
  },
  "tiktok": { "legenda": "Frase com palavra-chave. Pergunta? #nicho #tema", "comentarioFixado": "Pergunta?" },
  "agendamento": { "youtube": "2026-12-15T18:00:00-03:00", "tiktok": "2026-12-15T19:00:00-03:00" }
}
```

`agendamento` é opcional (a `producao-em-serie` preenche pelo calendário). Rode `validar.mjs <projeto>` e corrija até sair sem ERRO; trate os avisos quando fizer sentido.

### 6. Entrega

Mande as duas capas com SendUserFile e, no texto: o título escolhido (+ as alternativas numa linha), a descrição e a legenda do TikTok em blocos copiáveis e o caminho do `publicacao.md`. Se existir `pauta.md`, marque a ideia como "pronto para publicar". Pergunte se quer ajustar algo (título, capa) antes de dar como fechado. Se o vídeo é de um lote, o MP4 e a capa principal também vão para `<canal>/videos/` (a `producao-em-serie` cuida disso); depois que o usuário postar, registre os links com `lote.mjs postado` para entrarem no histórico do canal.

**Modo lote** (chamado pela `producao-em-serie`): faça os passos 1-5 para cada vídeo sem perguntar nada (só a pergunta de "conteúdo para crianças", uma vez, se faltar), escolha você os títulos e frames, e no fim mostre uma tabela única (vídeo, título, texto da capa) e a `previa.jpg` de cada vídeo (pode ser só a variação principal de cada um, para caber numa folha), para o usuário aprovar tudo de uma vez.
