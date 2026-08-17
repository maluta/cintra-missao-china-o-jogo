# Missão China 2026 — O Jogo

Um jogo de exploração 2D em pixel art, inspirado no estilo de **Pokémon Yellow**
(Game Boy Color), que transforma o relatório de viagem
[`missao-china-2026.html`](missao-china-2026.html) — as notas de campo de
**Guilherme Cintra** na China (14 a 24 de julho de 2026) — em uma experiência
interativa.

## As duas experiências

O mesmo material vive em dois sites, e cada um leva ao outro:

| | onde | como se chega ao outro |
|---|---|---|
| **Jogo** | https://cintra-missao-china-o-jogo.netlify.app | link na tela de título e no fim da introdução |
| **Texto** | https://cintra-missao-china.netlify.app | nota no rodapé do relatório |

No jogo, o convite aparece só na **introdução** — o momento em que o jogador
ainda está decidindo como quer consumir a viagem — e na **tela de título**,
para quem voltar depois. No meio da partida o jogo não interrompe para
oferecer a saída. Os endereços ficam em `js/data.js` (`SITE_DOC`) e em
`index.html` (`#linkDoc`).

Além disso, cada capítulo concluído e cada ficha trazem um **"📖 Ler a tese
completa"** que abre o relatório direto na tese que originou aquele trecho —
no **Diário de Bordo** e na própria ficha, nunca no meio de uma conversa.

> As âncoras (`#t1`…`#t28`) vivem numa tabela única, `TESES` em `js/data.js`,
> e são **verificadas por teste**. Isso não é zelo excessivo, é rotina: já
> aconteceu duas vezes de o autor inserir teses no meio do documento e toda
> âncora dali para a frente mudar de dono.
>
> | | teses novas | estrago |
> |---|---|---|
> | v6.5.8 → v7.5.5 | 4 | `#t6` era "Como fazer uma megalópole funcionar" e virou "O terceiro vértice" |
> | v7.5.5 → v8.6.1 | 5 | 22 das 23 âncoras mudaram de dono; a bolsa de dados andou de `#t13` para `#t16` |
>
> Nos dois casos o link continuaria abrindo o relatório, sem erro nenhum, na
> tese errada. O `smoke` lê o HTML do relatório e falha se a âncora sumir **ou**
> se o título não bater mais — e desde a 8.6.1 ele roda como **portão do
> build**: `build-deploy.sh` se recusa a montar as pastas se a tabela estiver
> desatualizada.

Do lado do texto, a passagem é uma **linha no rodapé** — "estas notas também
existem como jogo" —, **injetada em tempo de build** (`doc-nota.html` +
`build-deploy.sh`) e não editada dentro de `missao-china-2026.html`. Aquele
arquivo é o do Guilherme e é substituído inteiro a cada versão nova; foi assim
que a ponte se perdeu uma vez. O build falha com erro se a injeção não
acontecer. Junto dela vai um `scroll-margin-top` nas seções de tese
(`doc-head.html`), para que um `#t16` vindo do jogo não aterrisse com o título
da tese escondido atrás da barra de navegação do relatório.

> **O relatório abre como o autor desenhou.** Até a 8.6.1 esta ponte era um
> banner de largura inteira acima da capa, com botão pílula — a primeira coisa
> que qualquer leitor via. Além do tom, disputava o topo com a navegação que o
> documento ganhou na 8.6.1. No rodapé, ela usa `foot-nota`, que é a classe do
> **próprio relatório** para observações discretas, e o idioma de link dele
> (cor de destaque com sublinhado translúcido). O convite fica para quem chegou
> ao fim.

## Como jogar

Abra o arquivo **`index.html`** em qualquer navegador moderno. Não precisa de
servidor, build nem conexão com a internet — o jogo é 100% autocontido.

Feito para **celular em primeiro lugar**: funciona em pé e deitado, com
controles de toque na tela. Em computador, o teclado continua valendo.

## Controles

| Toque | Teclado | Ação |
|---|---|---|
| Direcional na tela | **Setas / WASD** | Andar |
| **A** | **ESPAÇO / ENTER** | Interagir · avançar diálogos |
| **B** (segurar) | **SHIFT / X** | Correr |
| **☰** | **J** | Diário de Bordo |
| tocar na caixa | **ESPAÇO** | Avançar a fala |
| **✕** na caixa | **ESC** | Sair da conversa e voltar a andar |
| **📋 Ver a ficha** | — | Abrir a ficha de dados do local |
| tocar no minimapa | — | Recolher/expandir o minimapa |

**ESC** fecha o Diário quando ele está aberto.

Som e paleta de cores (Game Boy monocromático ↔ colorida) ficam no Diário —
ou nas teclas **M** e **C**. A mesma tabela acima também fica dentro do jogo,
no **Diário de Bordo** (☰), para consulta no meio da partida — no computador
ela aparece só com a coluna do teclado, já que os botões de toque não estão lá.

> **Interagir exige posição.** Como nos RPGs 2D clássicos, a tecla de ação age
> sobre o tile imediatamente à frente: é preciso estar encostado no alvo *e*
> virado para ele. Quando isso acontece, um **distintivo amarelo salta sobre o
> alvo** — se ele não estiver na tela, a ação ainda não pega. Apertar no vazio
> dá um som de recusa (e, nas primeiras vezes, uma dica).

> **O nome do botão acompanha a plataforma.** No celular o jogo diz **A** e o
> botão na tela acende junto; no computador, onde os controles de toque ficam
> ocultos, ele diz **ESPAÇO** — no chip de objetivo, no distintivo, na dica de
> recusa, na tabela de controles e nas falas de tutorial da introdução. O
> rótulo vem do mesmo `isTouchDevice` que decide se os botões aparecem
> (`js/game.js`), então texto e tela não têm como divergir.

## O jogo

Você controla Guilherme Cintra e revive a missão em ordem cronológica, em
**14 capítulos**:

1. **Aeroporto de Pudong** — a chegada a Xangai
2. **WAIC** — a World AI Conference e a presença histórica de Xi Jinping
3. **Fórum de Minhang** — como uma prioridade nacional chega até a fábrica
4. **Pavilhão de Exposições** — economia do token, supernós Huawei e o ringue de humanoides
5. **Auditório paralelo** — custo, projetos zumbis e dados sensíveis
6. **Casa de chá** — empresários estrangeiros, shanzhai e o "zero a um, um a mil"
7. **Jiao Tong & Bolsa de Dados** — a universidade e o dato como infraestrutura
8. **Museu de C&T** — a exposição "Pioneiros da IA" e as crianças
9. **Trem-bala** — de Xangai a Pequim
10. **Grande Salão** — planos quinquenais e a regulação da IA afetiva
11. **Campus universitário** — o plano "IA + Educação"
12. **Academia de IA de Pequim (BAAI)** — o terceiro vértice, entre a
    universidade e a empresa: modelos de mundo, FlagOS e o professor-semente
13. **Seminário Brasil–China** — o que a China oferece ao mundo, e o que cada
    oferta cria de vínculo
14. **Hotel** — notas finais: o lugar do Brasil

### Fora do roteiro

A 8.6.1 do relatório trouxe cinco teses novas. Nenhuma delas virou capítulo:
elas entraram como **conversas opcionais**, fora da checklist, para quem sai da
linha reta. Não há tarefa nova, o roteiro segue com 14 capítulos, e um save
antigo continua valendo — o que muda é o contador de fichas, que passa a 21.

| tese nova | onde encontrar |
|---|---|
| Mao na cédula, Mercado na rua | o **vendedor** da rua de Xangai, ao dar o troco |
| O método e seus limites | o **guia** do fórum de Minhang |
| Como eles chegaram tão perto gastando tão menos | um **pôster** na praça do auditório |
| O que as placas dos carros explicam | uma **placa de trânsito** na avenida, ao lado do carro azul |
| O que Washington faz com um modelo que não pode proibir | um **pôster** na entrada do seminário, ao lado do huàyǔquán |

### Progressão

O jogo guia a exploração em vez de exigir que você adivinhe para onde ir:

- um **chip de objetivo** no topo mostra sempre a próxima tarefa, prefixada
  pelo verbo (*"Aperte A · ver o painel…"*, ou *"Aperte ESPAÇO · …"* no
  computador) e por onde ela fica;
- um **❗ amarelo** marca o alvo no mapa; se ele estiver fora da tela, uma
  **seta na borda** aponta a direção;
- todo elemento interativo ganha um marcador discreto: **▾** sobre com quem/com
  o que dá para interagir e **⬇** sobre as entradas de locais. A decoração
  (carros, bancos…) fica sem marca — o que não tem indicador não é clicável;
- chegando ao lado do alvo e virado para ele, um **distintivo amarelo salta
  sobre o alvo** — um **A** redondo no celular, onde o botão A acende junto na
  tela, ou uma cápsula **ESPAÇO** no computador;
- o **Diário de Bordo** (☰) traz o roteiro completo com as tarefas do capítulo
  atual em forma de checklist, além de três contadores: **capítulos**,
  **fotos** e **conversas**;
- as **9 fotos** do relatório original viram um **álbum** — cada uma entra na
  coleção quando aparece pela primeira vez em um diálogo;
- áreas se abrem conforme a cronologia avança: o trem para Pequim só parte
  quando Xangai termina, e as notas finais só depois de tudo.

### Minimapa

Um minimapa no canto superior direito mostra o local inteiro: por onde dá para
andar (tons claros), os obstáculos (tons escuros), as **saídas** em amarelo, o
**objetivo** em vermelho e **você** em branco. Se o objetivo estiver em outro
mapa, o marcador vermelho aponta a saída que leva até lá.

Um toque recolhe o minimapa; o Diário de Bordo traz a mesma planta em tamanho
grande.

> As cores vêm de uma tabela de categorias em `js/maps.js`, e não da média de
> cor do sprite: medindo, grama e árvore ficam a distância 27 uma da outra — e
> na paleta Game Boy o piso e a parede de interior ficam a distância **zero**.
> Um teste falha se qualquer categoria caminhável chegar perto demais de um
> obstáculo, em qualquer das duas paletas.

### Diálogos

Os textos do relatório são longos; o jogo os apresenta em **falas curtas**
(≈ 76 caracteres em média), numa caixa pequena no rodapé que deixa o mapa
visível. Um toque avança.

Ao fim de cada conversa mais densa, o jogo oferece **"📖 Saber mais"**: o
essencial fica no caminho principal, e o aprofundamento (números, contexto,
comparações) fica a um toque de distância — sem nunca ser descartado.

Dá para **sair de qualquer conversa** a qualquer momento (✕ ou ESC) e voltar a
andar. Sair no meio não conclui a tarefa: o ❗ continua no mapa e basta
interagir de novo para retomar a leitura do começo.

### Quem está falando

A caixa de diálogo muda conforme quem fala:

- **Guilherme** e os personagens têm **retrato** em pixel art e caixa clara;
- o **narrador** — a voz do mundo — usa caixa escura e itálico, sem retrato;
- as **placas** têm cara de sinalização (centralizado, versalete).

### Fichas

As conversas mais densas em números (o ringue de humanoides, a regulação, os
planos quinquenais…) terminam oferecendo **"📋 Ver a ficha"**: uma tela única
e escaneável, com os dados em tabela em vez de um texto que rola. Nenhuma delas
passa de **5 falas** no fluxo — o excedente vai para a ficha.

Cada número da ficha é **extraído das próprias falas** do relatório (um teste
falha se qualquer valor não aparecer no texto de origem). As fichas vistas ficam
arquivadas no Diário de Bordo, com contador, e podem ser reabertas.

> **Ficha e "Saber mais" não convivem.** O segundo botão da caixa é um só: com
> ficha ele vira "📋 Ver a ficha", sem ficha ele é "📖 Saber mais". Então
> pendurar uma ficha numa conversa que já guardava falas em `extra` **esconde**
> o que hoje o jogador consegue ler. É por isso que as teses novas da 8.6.1 só
> foram penduradas em conversas com `extra` vazio (o vendedor da rua, o guia de
> Minhang); as outras três ganharam pôster próprio.

> O fatiamento é feito em tempo de execução, nos limites naturais de frase.
> O conteúdo do relatório é preservado caractere por caractere — e há um teste
> automatizado que falha se qualquer trecho se perder.

O progresso é salvo automaticamente no navegador (`localStorage`): na tela de
título, **CONTINUAR** já vem selecionado.

## Estrutura do projeto

```
index.html          shell do jogo (canvas + interface)
css/style.css       interface mobile-first: HUD, diálogo, controles, diário
js/audio.js         trilha chiptune + efeitos (Web Audio, sem assets)
js/sprites.js       pixel art procedural (tiles, personagens, 2 paletas)
js/maps.js          os 6 mapas + colisão e categorias de tile (minimapa)
js/data.js          capítulos, diálogos, tarefas, fichas, teses, retratos e fatiador
js/game.js          engine: layout responsivo, movimento, câmera, diálogos, save
doc-nota.html       a nota do jogo, injetada no rodapé do relatório pelo build
doc-head.html       ícones e scroll-margin das teses, injetados no <head>
assets/photos/      as 9 fotos extraídas do HTML do relatório
test/               smoke · e2e (sem dependências) · touch · shots (Playwright)
```

## Testes

Sem dependências, direto no Node:

```bash
node test/smoke.js   # integridade de dados: diálogos, tarefas, mapas, conteúdo
node test/e2e.js     # partida completa headless, do título ao encerramento
```

O `smoke` garante, entre outras coisas, que o fatiamento das falas **não perde
uma vírgula sequer** do relatório. O `e2e` joga o jogo inteiro (14 capítulos,
warps, colisão, save/load, o "Saber mais") e verifica a responsividade — se o
canvas acompanha a proporção da tela em celular retrato, paisagem e desktop.

O `smoke` é também o **portão do `build-deploy.sh`**: o build roda o teste antes
de tocar em qualquer arquivo e se recusa a montar as pastas se ele falhar. A
razão é o modo como esse defeito se manifesta — os dois sites sobem
perfeitamente, e só quem clica num "Ler a tese completa" descobre que abriu a
tese vizinha.

Duas checagens do `smoke` olham para **fora** do código: ela lê
`missao-china-2026.html` e confere que toda âncora de tese ainda aponta para a
tese certa, e compara as fotos do álbum entre si para que nenhuma seja cópia de
outra — este segundo teste existe porque `bolsa-dados-xi-citacoes.jpg` já foi,
por engano de extração, uma cópia byte a byte do painel da Huawei.

O `smoke` também inunda cada mapa a partir de suas entradas e falha se **algum
alvo interativo não puder ser alcançado andando** — um gatilho cercado de tiles
sólidos é impossível de acionar e, se for tarefa de capítulo, deixa o jogo
invencível. O `e2e` complementa recusando teleportar o jogador para dentro de
paredes, e aciona o **botão A pelo caminho real do DOM** (não pelo atalho de
teclado), que é o que os jogadores usam no celular.

Os dois testes seguintes rodam num navegador real e são os únicos que
dependem de algo externo (**Playwright**, não incluído). O jogo em si não
depende de nada.

```bash
node test/touch.js          # direcional, botões, ✕, minimapa e Diário
node test/shots.js /tmp/shots   # capturas em viewports de celular e desktop
```

O `touch` inclui um teste de **sobreposição**: com o texto mais longo que o
jogo realmente produz (calculado a partir de `js/data.js`), verifica que
minimapa, chip de objetivo e toast não se cruzam — em retrato e em paisagem.

## Tecnologia

Sem engine nem dependências: HTML + CSS + JavaScript puro. Toda a arte é
gerada em runtime numa grade de pixels (com remapeamento opcional para as 4
tonalidades do Game Boy) e toda a música/efeitos são sintetizados via
Web Audio API.

A resolução interna do canvas é derivada do tamanho real da tela, então o jogo
preenche qualquer proporção sem distorcer — e o mapa é pré-renderizado num
canvas offscreen, de modo que cada quadro custa um único `drawImage`.

Conteúdo narrativo extraído e condensado do relatório
*Missão China 2026 · Caderno de viagem* (Guilherme Cintra, v8.6.1).

Adaptação e código: **Tiago Maluta**, com assistência de IA (Kimi K3 + Claude).

> Coincidência que vale registrar: a tese 13 da 8.6.1 — a que explica como a
> China chegou tão perto gastando tão menos — avalia justamente o **Kimi K3**,
> o mesmo modelo creditado nesta linha.
O crédito aparece na tela de título do jogo (`renderTitle()`, `js/game.js`).
