/* ============================================================
 * data.js — Conteúdo narrativo extraído do relatório
 * "Missão China 2026 · Caderno de viagem" (Guilherme Cintra, v8.6.1)
 * Capítulos preservam a cronologia da viagem (14–24 jul 2026).
 *
 * Ao chegar uma versão nova do relatório, comece por `node test/smoke.js`:
 * ele confere as âncoras das teses (TESES) contra o HTML e diz o que se
 * moveu antes que qualquer link passe a apontar para o lugar errado.
 * ============================================================ */
(function () {
  'use strict';

  var PH = 'assets/photos/';

  var PHOTOS = {
    huawei: { src: PH + 'huawei-token-economy.jpg', cap: 'Painel da Huawei na WAIC: “Efficient Compute for Token Economy”.' },
    supernos: { src: PH + 'supernos-servidores.jpg', cap: 'Armários de supernós: o núcleo econômico da IA que quase ninguém fotografa.' },
    ringue: { src: PH + 'robos-humanoides-ringue.jpg', cap: 'Combate de humanoides no ringue montado dentro do pavilhão.' },
    turing: { src: PH + 'turing-pixels.jpg', cap: 'O rosto de Alan Turing decomposto em pixels e numa matriz de números.' },
    computadores: { src: PH + 'computadores-educacionais-1980.jpg', cap: 'Anos 1980: os primeiros computadores educacionais da China, sob o olhar da liderança.' },
    show: { src: PH + 'show-robos-criancas.jpg', cap: 'O show ao fim da exposição: crianças criam laço com o robô.' },
    fourier: { src: PH + 'robo-fourier.jpg', cap: 'Humanoide da Fourier, descrito como “companhia empática”.' },
    bolsaDados: { src: PH + 'bolsa-dados-xi-citacoes.jpg', cap: 'Parede vermelha na Shanghai Data Exchange: três citações de Xi Jinping (2017, 2021, 2022) tratando o dado como fator crítico da economia digital.' },
    unitree: { src: PH + 'unitree-templo-jingan.jpg', cap: 'Banners da Unitree (G1 e H2) num poste de rua, diante do Templo Jing’an: a primeira loja-experiência de robótica da Ásia.' }
  };

  // Capítulos = marcos da viagem. Cada um vira "visitado" ao completar
  // a interação principal do local correspondente.
  var CHAPTERS = [
    { id: 'aeroporto', num: 1, place: 'Xangai', title: 'Chegada — Aeroporto de Pudong', date: '14 jul 2026',
      summary: '”Se você passa um dia na China, escreve um livro; uma semana, um artigo; anos, nada.” Início da imersão.' },
    { id: 'waic', num: 2, place: 'Xangai', title: 'WAIC — World AI Conference', date: 'jul 2026',
      summary: 'Xi Jinping presente pela 1ª vez; nasce a WAICO, com o Brasil signatário.' },
    { id: 'minhang', num: 3, place: 'Xangai', title: 'Fórum Global de IA Industrial — Minhang', date: 'jul 2026',
      summary: 'Como uma prioridade nacional chega até a fábrica: Pequim → Xangai → distrito.' },
    { id: 'pavilhao', num: 4, place: 'Xangai', title: 'Pavilhão de Exposições da WAIC', date: 'jul 2026',
      summary: 'Do servidor ao humanoide: economia do token, supernós e robôs no ringue.' },
    { id: 'auditorio', num: 5, place: 'Xangai', title: 'Auditório paralelo — empresários chineses', date: 'jul 2026',
      summary: 'Custo, escala e dados sensíveis: a conversa que não sobe ao palco internacional.' },
    { id: 'chade', num: 6, place: 'Xangai', title: 'Casa de chá — empresários estrangeiros', date: 'jul 2026',
      summary: '”A gente faz uma coisa só”: sensores, câmeras e chips. Shanzhai e o zero a um / um a mil.' },
    { id: 'jiaotong', num: 7, place: 'Xangai', title: 'Jiao Tong University & Bolsa de Dados', date: 'jul 2026',
      summary: 'A universidade como infraestrutura de Estado, e o dado como mercadoria: duas engrenagens do mesmo projeto.' },
    { id: 'museu', num: 8, place: 'Xangai', title: 'Museu de C&T — “Pioneiros da IA”', date: 'sábado, jul 2026',
      summary: 'Crianças, robôs e afeto — e a regulação que proíbe companheiros de IA para menores.' },
    { id: 'trem', num: 9, place: 'Xangai → Pequim', title: 'Trem-bala para Pequim', date: 'jul 2026',
      summary: 'Da vitrine tecnológica ao centro político do país.' },
    { id: 'pequim', num: 10, place: 'Pequim', title: 'Grande Salão — o Estado escolhe o setor', date: 'jul 2026',
      summary: 'Plano Quinquenal, AI+, regulação por camadas e as regras sobre IA afetiva.' },
    { id: 'campus', num: 11, place: 'Pequim', title: 'Campus universitário — IA + Educação', date: 'jul 2026',
      summary: 'Formando quem constrói, quem trabalha e quem convive com a IA.' },
    { id: 'baai', num: 12, place: 'Pequim', title: 'Academia de IA de Pequim (BAAI)', date: 'jul 2026',
      summary: 'O terceiro vértice: a instituição que ocupa o espaço entre a universidade e a empresa.' },
    { id: 'seminario', num: 13, place: 'Pequim', title: 'Seminário Brasil–China', date: 'jul 2026',
      summary: 'O que a China oferece ao mundo — e o que cada oferta cria de vínculo.' },
    { id: 'hotel', num: 14, place: 'Pequim', title: 'Hotel — Notas finais: o lugar do Brasil', date: '24 jul 2026',
      summary: 'Soberania como preservação de escolhas.' }
  ];

  // Diálogos: id → páginas {who, text, foto?}
  var DLG = {
    // ---------- 1 · AEROPORTO ----------
    // ATENÇÃO à ordem: as falas de controle PRECISAM caber nas 5 primeiras
    // falas fatiadas (o `core`). Antes elas ficavam no fim e o fatiador as
    // empurrava para o ramo opcional "Saber mais" — resultado: quem tocava
    // "Seguir viagem" (o padrão) jamais descobria que o botão A existia.
    // Ao mexer aqui, confira com DATA.conversation(['intro']).
    //
    // O campo `teclado` é a versão usada quando não há controles de toque na
    // tela (ver setControles). Ele NÃO é enfeite: no desktop os botões A/B e o
    // direcional ficam ocultos, e mandar "tocar no botão A" instrui sobre algo
    // que não existe. As duas versões precisam fatiar no MESMO número de falas,
    // senão uma linha de controle cai fora do `core` só num dos modos — é a
    // mesma regressão descrita acima, entrando pela outra porta. O smoke test
    // verifica isso nos dois modos.
    intro: [
      { who: 'NARRADOR', text: 'Xangai, 14 de julho de 2026. Guilherme Cintra desembarca no Aeroporto de Pudong.' },
      { who: 'GUILHERME', text: 'Meu objetivo: entender o protagonismo chinês em IA — e o que isso exige do Brasil.' },
      { who: 'NARRADOR', text: 'Ande com o direcional na tela ou as setas do teclado.',
        teclado: 'Ande com as setas do teclado, ou com WASD.' },
      { who: 'NARRADOR', text: 'Toque no botão A (ou ESPAÇO) para falar e entrar em lugares. Segure B para correr.',
        teclado: 'Aperte ESPAÇO para falar e entrar em lugares. Segure SHIFT para correr.' },
      { who: 'NARRADOR', text: 'O ☰ abre o Diário de Bordo, com seus objetivos. Siga o ❗ amarelo no mapa!',
        teclado: 'A tecla J abre o Diário de Bordo, com seus objetivos. Siga o ❗ amarelo no mapa!' },
      { who: 'GUILHERME', text: 'Logo na chegada ouvi uma frase que não saiu da minha cabeça...' },
      { who: 'GUILHERME', text: '“Se você passa um dia na China, escreve um livro. Se passa uma semana, escreve um artigo. Se passa anos, não escreve nada.”' },
      { who: 'GUILHERME', text: 'Vou ficar pouco mais de uma semana. Escrevo, portanto, um pouco mais do que um artigo — com consciência do que isso significa.' },
      { who: 'NARRADOR', text: 'Estas são notas de campo e percepções, não a análise de um especialista. Leia com curiosidade — e com crítica.' }
    ],
    guiaAeroporto: [
      { who: 'FUNCIONÁRIO', text: 'Bem-vindo a Xangai! A WAIC — a maior conferência de IA do país — está acontecendo esta semana. O centro de convenções fica ao leste.' },
      { who: 'FUNCIONÁRIO', text: 'Xangai tem nível administrativo de província. Só o distrito de Pudong já reunia 600 empresas de IA ainda em 2020.' }
    ],
    placaAeroporto: [
      { who: 'PLACA', text: 'AEROPORTO INTERNACIONAL DE PUDONG · 上海浦东国际机场 — Rota da missão: XANGAI · PEQUIM, 14 a 24 de julho de 2026.' }
    ],
    // ATENÇÃO ao que entra nas 5 primeiras falas: o fatiador empurra o
    // resto para o ramo opcional "Saber mais". A TESE precisa caber no
    // fluxo principal — a ambientação é que vai para o aprofundamento.
    muroStack: [
      { who: 'GUILHERME', text: 'Preparar esta viagem exigiu trocar de stack inteiro: VPN, WeChat, Alipay, Amap, Didi, Meituan.' },
      { who: 'GUILHERME', text: 'O muro que separa a internet chinesa é censura — essa é a função declarada. Mas tem uma segunda, menos comentada e economicamente mais relevante.' },
      { who: 'GUILHERME', text: 'Ao bloquear as gigantes globais, ele criou um mercado cativo de centenas de milhões de usuários. Foi dentro dele que Alibaba, Tencent e Baidu viraram gigantes.' },
      { who: 'NARRADOR', text: 'O sistema é conhecido fora da China como Grande Firewall. Começou em 1998, com o Projeto Escudo Dourado, e hoje usa IA para reconhecer novas formas de contorno.' },
      { who: 'GUILHERME', text: 'E mesmo assim a fricção veio. A VPN caía. Vários serviços exigiam confirmação por SMS, e eu não tinha número local. Cada tarefa simples virava uma negociação com o sistema.' },
      { who: 'GUILHERME', text: 'Passados os primeiros dias, a integração por dentro é maior que a nossa. Peguei baterias portáteis num ponto e devolvi em outro, de empresas diferentes: sem cadastro, sem caução, um QR code dentro do super app.' },
      { who: 'GUILHERME', text: 'Baidu no lugar do Google, WeChat no lugar do WhatsApp, Youku no lugar do YouTube. Analistas descrevem isso como uma forma lucrativa de protecionismo comercial.' },
      { who: 'GUILHERME', text: 'E o muro cobra um preço dos dois lados: a mesma barreira que protegeu as empresas domésticas também as separa de ferramentas, talento e clientes globais.' }
    ],
    muroModelos: [
      { who: 'GUILHERME', text: 'As mesmas regras valem para a IA, e nesse caso são públicas: o conteúdo gerado precisa sustentar os valores centrais socialistas e não pôr em risco a segurança nacional.' },
      { who: 'GUILHERME', text: 'O efeito é observável: os modelos chineses mais populares recusam perguntas sobre 1989 e a Praça da Paz Celestial.' },
      { who: 'GUILHERME', text: 'Há até procedimento padronizado — para obter aprovação de lançamento, os provedores submetem um conjunto de duas mil perguntas cobrindo as categorias de risco.' },
      { who: 'GUILHERME', text: 'O que não é público é o critério. A regra está escrita; a fiscalização, não. Uma empresa relatou ao Financial Times que reprovou por razões que não ficaram claras, e passou depois de adivinhar e ajustar.' },
      { who: 'GUILHERME', text: 'Mas a restrição não é exclusividade chinesa. O Oversight Board testou dez modelos comerciais de seis empresas: recusaram 34% dos pedidos críticos sobre países de legislação restritiva, contra 14% sobre países com proteção à expressão.' },
      { who: 'GUILHERME', text: 'Chamam isso de censura por procuração. Todo modelo carrega restrições — o que muda é a origem. Na China vêm de norma estatal explícita; nos modelos americanos, de política de empresa que raramente é publicada.' },
      { who: 'GUILHERME', text: 'Nos dois casos, o usuário recebe uma fronteira que não escolheu e nem sempre consegue enxergar.' }
    ],

    // ---------- 2 · WAIC ----------
    waicEntrada: [
      { who: 'PLACA', text: 'WORLD AI CONFERENCE 2026 · 世界人工智能大会 — “Era da IA, capítulo da cooperação global”.' },
      { who: 'NARRADOR', text: 'Pela primeira vez desde a criação da WAIC, em 2017, o presidente Xi Jinping marcou presença — sua primeira aparição presencial no evento.' },
      { who: 'GUILHERME', text: 'A presença sinaliza uma mudança de posicionamento. Tive a sorte de estar na cidade vivendo a atmosfera de entusiasmo em torno desse momento.' }
    ],
    waicPalco: [
      { who: 'NARRADOR', text: 'A trajetória da conferência conta a história: de feira de novidades, a WAIC virou cenário do posicionamento da China como alternativa aos EUA — inclusive na governança de IA.' },
      { who: 'GUILHERME', text: '2024: reunião de alto nível sobre governança global. 2025: proposta de uma organização internacional. 2026: nasce a WAICO — a Organização Mundial de Cooperação em IA.' },
      { who: 'GUILHERME', text: 'A WAIC é co-organizada por vários ministérios e pelo governo de Xangai. É um instrumento de Estado, vitrine do plano nacional de IA de julho de 2017.' },
      { who: 'GUILHERME', text: 'Mais de mil empresas e delegações de mais de cem países. Xangai é referência em modelos fundacionais; Shenzhen, em indústria; Wuhan, em educação. A conferência é a vitrine; o país inteiro é a fábrica.' }
    ],
    dweck: [
      { who: 'MINISTRA ESTHER DWECK', text: 'O Brasil é signatário da WAICO, a organização de cooperação em IA criada aqui em 2026. Presença importa: governança global também se faz ocupando assento à mesa.' },
      { who: 'GUILHERME', text: 'Um movimento com duas décadas de arquitetura institucional, que acelera a partir de 2017, encontra em 2026 seu momento de afirmação pública como segundo polo global.' }
    ],
    waicDoisArranjos: [
      { who: 'GUILHERME', text: 'Isso não significa que os Estados Unidos estejam parados. Sete meses antes, em dezembro de 2025, o Departamento de Estado lançou a Pax Silica.' },
      { who: 'GUILHERME', text: 'É uma iniciativa própria de coordenação em IA e cadeias de suprimento. No segundo encontro, em junho de 2026, contava 24 signatários — entre eles União Europeia, Japão, Coreia do Sul, Índia e Reino Unido.' },
      { who: 'GUILHERME', text: 'Os dois arranjos falam de coisas diferentes. A WAICO fala de governança e cooperação; a Pax Silica, de minerais críticos, energia, manufatura avançada, semicondutores e logística.' },
      { who: 'GUILHERME', text: 'O nome vem do latim, na linhagem de Pax Romana e Pax Americana, combinado com sílica — o elemento dos chips.' },
      { who: 'GUILHERME', text: 'A filosofia foi resumida ao Congresso americano: a nação que controla os fundamentos industriais da IA vai liderar este século, e a que não controla vai depender de quem controla.' }
    ],

    // ---------- 3 · MINHANG ----------
    minhangForum: [
      { who: 'PLACA', text: 'GLOBAL FORUM ON INTERNATIONAL COOPERATION FOR INDUSTRIAL AI — Distrito de Minhang, Xangai.' },
      { who: 'NARRADOR', text: 'A programação reunia Nações Unidas, ministros, embaixadores e executivos. Eu esperava uma ordem protocolar pela hierarquia dos cargos...' },
      { who: 'VICE-CHEFE DE MINHANG', text: 'Declaro aberto o fórum. Sejam bem-vindos ao nosso distrito!' },
      { who: 'GUILHERME', text: 'A abertura coube ao vice-chefe de Minhang, o distrito anfitrião. Para um brasileiro, “distrito” soa pequeno. Minhang tem 2,7 milhões de habitantes e PIB acima de 400 bilhões de yuans.' },
      { who: 'GUILHERME', text: 'É mais gente que Curitiba, com economia cerca de duas vezes e meia maior. E Xangai tem outros quinze distritos assim.' }
    ],
    minhangCadeia: [
      { who: 'GUILHERME', text: 'A cadeia funciona assim: Pequim define prioridades nacionais. Xangai transforma em programas, fundos e infraestrutura. Minhang articula empresas, universidades, terrenos e casos reais de aplicação.' },
      { who: 'GUILHERME', text: 'A política de AI+ ilustra o percurso: nasce no governo central em 2024, ganha diretrizes em 2025, vira plano municipal de IA+manufatura em Xangai... e chega a Minhang como 40 cenários de aplicação industrial.' },
      { who: 'GUILHERME', text: 'Um “cenário de aplicação” é um problema delimitado: detectar defeitos numa linha, prever falhas em motores. O distrito organiza a demanda e transforma o que funciona em referência replicável.' },
      { who: 'GUILHERME', text: 'O motor é a competição: Minhang disputa com Pudong, Zhangjiang e Jiading. Xangai disputa com Pequim e Shenzhen. E dirigentes constroem carreira avaliados pelo desempenho do próprio território.' },
      { who: 'GUILHERME', text: 'Empresas competem por mercados; territórios, por empresas; governos locais, por recursos. É assim que prioridade nacional vira missão local — com uma velocidade que sistemas fragmentados raramente alcançam.' }
    ],
    minhangNumeros: [
      { who: 'GUIA LOCAL', text: 'Minhang em números: 373 km², duas universidades de elite — o campus principal da Shanghai Jiao Tong fica aqui —, 14 laboratórios nacionais estratégicos e 8% do PIB investido em P&D.' },
      { who: 'GUIA LOCAL', text: 'Só o parque industrial de Xinzhuang concentra cerca de 600 empresas estrangeiras, 57 delas da Fortune Global 500.' }
    ],
    // v8.6.1 — a tese "O método e seus limites" explica o distrito que o
    // jogador está pisando: Minhang É o método em operação — testar num
    // perímetro, avaliar, generalizar o que funcionou.
    dengMetodo: [
      { who: 'GUIA LOCAL', text: 'Nada disso aqui é improviso. O método tem data: a reforma iniciada em dezembro de 1978.' },
      { who: 'GUIA LOCAL', text: 'Ele instalou uma forma de decidir — testar em território delimitado, avaliar, e generalizar só o que funcionou.' },
      { who: 'GUIA LOCAL', text: 'As zonas econômicas especiais, com Shenzhen à frente em 1980, eram esses laboratórios: regras próprias valendo dentro de um perímetro fechado.' },
      { who: 'GUILHERME', text: 'Hoje se chamaria de sandbox regulatório. E a imagem que ficou do período é atravessar o rio tateando as pedras — de Chen Yun, popularizada por Deng em 1984.' },
      { who: 'GUILHERME', text: 'Em 1986, quando a China importava quase toda a tecnologia que usava, quatro cientistas veteranos escreveram ao governo pedindo que o país entrasse na corrida tecnológica.' },
      { who: 'GUILHERME', text: 'Deng autorizou um programa nacional de alta tecnologia em dois dias. Dois anos depois formulou a doutrina: ciência e tecnologia como força produtiva primária.' },
      { who: 'GUILHERME', text: 'Tratar capacidade própria como questão de soberania antecede em três décadas a capacidade de exercê-la.' },
      { who: 'GUILHERME', text: 'O caso mais claro é o carro elétrico. Em 2000, Wan Gang — engenheiro chinês vindo da Audi — propôs trocar de pista: a China nunca alcançaria os outros no motor a combustão.' },
      { who: 'GUILHERME', text: 'A proposta atravessou vinte e cinco anos, três mudanças de comando e uma crise financeira mundial sem perder verba nem equipe.' },
      { who: 'GUILHERME', text: 'Em 2026, mais de 60% dos carros novos vendidos na China são elétricos ou híbridos que se recarregam na tomada.' }
    ],
    sticIntro: [
      { who: 'GUIA LOCAL', text: 'O STIC — Centro de Inovação Tecnológica — foi fundado em abril de 1988, absorvendo o Programa Tocha local. É um dos primeiros incubadores da China.' },
      { who: 'GUIA LOCAL', text: 'A "escada de seis degraus" das empresas: idea, protótipo, produção, massificação, aplicação e exportação. Cada passo exige capital, tempo e risco distintos.' },
      { who: 'GUIA LOCAL', text: 'O STIC organiza isso numa "pirâmide de capital": 91% das empresas em estágio inicial recebem até 5 milhões de yuans; 8% recebem 5-50 milhões; menos de 1% avança para escala industrial real.' }
    ],
    sticNumeros: [
      { who: 'GUIA LOCAL', text: 'Em 1988 eram 118 incubadoras na China. Hoje, 500+. O STIC avalia 345 por ano — 5.433 empresas certificadas em 1988 viraram 24 mil em 2025.' },
      { who: 'GUIA LOCAL', text: 'Exemplos: UNISOC (processadores para smartphones), MicroPort (stents cardiovasculares com IA). E desde 2021, um programa com Brasil: o Brazil Acceleration Camp, com ~100 candidaturas por ciclo para 3 vagas.' }
    ],

    // ---------- 4 · PAVILHÃO ----------
    pavilhaoEntrada: [
      { who: 'NARRADOR', text: 'Passei um dia na área de exposições da WAIC. O que ficou foi a impressão de uma cadeia inteira exposta: do rack de servidor ao caminhão autônomo, passando por sensores, mãos robóticas e agentes industriais.' },
      { who: 'GUILHERME', text: 'É uma feira de infraestrutura. Uma feira é um retrato do que uma indústria acha que vale exibir.' }
    ],
    huaweiPainel: [
      { who: 'GUILHERME', text: 'Num dos painéis da Huawei, em letras grandes: “Efficient Compute for Token Economy”. Economia do token.', foto: 'huawei' },
      { who: 'GUILHERME', text: 'O token — unidade mínima de texto que um modelo processa — passou a ser tratado como unidade produtiva, na lógica do quilowatt-hora na energia.' },
      { who: 'GUILHERME', text: 'A competição muda de lugar: custo por milhão de tokens, tokens por segundo, latência, tempo até a primeira resposta.' },
      { who: 'GUILHERME', text: 'E a inferência — rodar o modelo todo dia, para milhões de consultas — tende a virar um mercado tão importante quanto o treinamento. Treinar é investimento único; servir é gasto contínuo, para sempre.' }
    ],
    supernos: [
      { who: 'GUILHERME', text: 'Sem o melhor chip individual, compete-se no sistema completo: interconexão, refrigeração, memória, software.', foto: 'supernos' },
      { who: 'GUILHERME', text: 'A Huawei expõe o “supernó”: centenas de processadores ligados por redes de altíssima velocidade, comportando-se como uma máquina única.' },
      { who: 'GUILHERME', text: 'Um painel celebra: o refinamento final do DeepSeek-V4-Pro rodou inteiramente em máquinas Ascend — sem nenhum chip estrangeiro — em 30 dias, sem falhas.' },
      { who: 'GUILHERME', text: 'Os processadores chineses ainda entregam cerca de um terço do desempenho americano. Mas boa parte do valor econômico da IA está nestes armários — muito menos fotogênicos que os humanoides.' }
    ],
    ringue: [
      { who: 'NARRADOR', text: 'Num ringue montado no meio da feira, dois humanoides trocam golpes e saltos diante de uma plateia que não se dispersa.', foto: 'ringue' },
      { who: 'GUILHERME', text: 'É a imagem que circula, que vira vídeo. Mas o mercado real: 542 mil robôs industriais instalados no mundo em 2024 — contra cerca de 18 mil humanoides.' },
      { who: 'GUILHERME', text: 'E só cerca de 10% dos humanoides produzidos até 2025 chegaram a operar de fato em ambiente real.' },
      { who: 'GUILHERME', text: 'A defesa séria do formato: o mundo foi construído para o corpo humano — portas, escadas, ferramentas. E se o dado de treinamento vem de humanos, um corpo igual ao nosso perde menos na transferência.' },
      { who: 'GUILHERME', text: 'Aposta de longo prazo com vitrine desproporcional ao presente. Os chineses respondem por ~90% do volume mundial de humanoides. A aposta mira a próxima década.' }
    ],
    sjtuPainel: [
      { who: 'GUILHERME', text: 'Painel da Shanghai Jiao Tong University com a Ascend: a maior plataforma de computação inteligente universitária da China — 633 petaflops, um supercomputador de porte nacional.' },
      { who: 'GUILHERME', text: 'Serve 50 mil estudantes e professores: treino de modelos, física quântica, bioinformática... e assistentes de IA em 229 disciplinas. Infraestrutura pública de computação como bem comum, construída em casa.' }
    ],
    engenheiroHuawei: [
      { who: 'ENGENHEIRO', text: 'Viu os estandes de captura? Capacetes com câmeras, luvas com sensores, exoesqueletos vestíveis. Servem para registrar humanos executando tarefas — e virar dado de treinamento.' },
      { who: 'ENGENHEIRO', text: 'Modelos de linguagem aprenderam com a internet inteira. Robôs precisam de dados inéditos: pressão, força, trajetória. Um operador registra de 5 a 50 demonstrações por hora.' }
    ],
    quadrupede: [
      { who: 'GUILHERME', text: 'Quadrúpedes aguardam a próxima demonstração ao lado do ringue. O retorno econômico de hoje está no braço parafusado ao chão de fábrica, no veículo autônomo de pátio, no drone de inspeção.' }
    ],

    // ---------- 5 · AUDITÓRIO ----------
    auditorio: [
      { who: 'NARRADOR', text: 'A conferência tem um evento oficial e dezenas de paralelos. Num deles, num auditório onde eu era o único não chinês, assisti a três painéis: economia de produtos de IA, memória de sistemas e hardware.' },
      { who: 'GUILHERME', text: 'Era uma conversa entre empresários chineses, de negócios, uns com os outros. E o que se diz nessas condições difere do que se anuncia num palco internacional.' }
    ],
    painelCusto: [
      { who: 'EMPRESÁRIO', text: 'Depois que um produto de IA ganha escala, o custo de processar cada consulta vira a variável dominante — e come a margem.' },
      { who: 'EMPRESÁRIO', text: 'As respostas são pragmáticas: rotear a tarefa — modelo caro só quando exige — e arbitrar gerações: quando sai processador novo, o anterior cai ~80% de preço.' },
      { who: 'EMPRESÁRIO', text: 'E atenção: para operar como fornecedor de IA, dentro e fora da China, o custo de conformidade vem ANTES do custo de operação. E precisa ser pago adiantado.' }
    ],
    painelZumbi: [
      { who: 'EXECUTIVO', text: 'A pergunta que segue sem resposta: a IA melhora o negócio de forma significativa? Meses de campanhas e demonstrações, e a resposta permanece incerta.' },
      { who: 'EXECUTIVO', text: 'Os “projetos zumbis” — agentes que morrem antes da produção — não morrem por técnica nem por orçamento. Morrem porque o líder da área de negócio não participou pessoalmente.' },
      { who: 'EXECUTIVO', text: 'O resultado é uma demonstração impressionante que ninguém usa. E cobrar por resultado esbarra em contrato, não em tecnologia.' }
    ],
    painelHardware: [
      { who: 'FABRICANTE', text: 'Por que a China é a fábrica de hardware do mundo? Shenzhen era uma vila de pescadores nos anos 1970. Hoje, no delta do Rio das Pérolas, toda a cadeia está a menos de duas horas.' },
      { who: 'FABRICANTE', text: 'É como se o comércio de componentes de São Paulo e as fábricas de Manaus coubessem num pedaço da mesma cidade. Qualquer componente no mesmo dia; protótipo em dois.' },
      { who: 'FABRICANTE', text: 'Todos compram dos mesmos fornecedores, então criar uma variação de produto custa +20%, não +100%. Se lançar cinco custa quase o mesmo que um... lança-se vários e as vendas revelam qual funciona.' },
      { who: 'FABRICANTE', text: 'O mercado vira o teste, no lugar da pesquisa prévia. É o hardware se aproximando da economia do software.' }
    ],
    // v8.6.1 — "Como eles chegaram tão perto gastando tão menos" mora no
    // capítulo do auditório, que já é o do custo: o mesmo raciocínio de
    // cadeia barata, agora aplicado ao treino de modelos.
    custoMenos: [
      { who: 'GUILHERME', text: 'No dia 16 de julho, com a viagem em andamento, a Moonshot lançou o Kimi K3.' },
      { who: 'GUILHERME', text: 'No índice de inteligência da Artificial Analysis ele apareceu entre os três primeiros: 57,1 pontos, contra 59,9 do Claude Fable 5 e 58,9 do GPT-5.6.' },
      { who: 'GUILHERME', text: 'Num placar cego de programação de interface, subiu do 18º ao primeiro lugar em horas. É o primeiro modelo de pesos abertos a chegar tão alto em medição de terceiros.' },
      { who: 'GUILHERME', text: 'O índice da Universidade Stanford deste ano registra que a diferença entre o melhor modelo americano e o melhor chinês caiu para 2,7%.' },
      { who: 'GUILHERME', text: 'No mesmo período, o investimento privado em IA na China foi de 12,4 bilhões de dólares, contra 285,9 bilhões nos Estados Unidos.' },
      { who: 'GUILHERME', text: 'Essa comparação, sozinha, engana: ela mede apenas capital privado, e aqui uma fatia substancial do esforço é pública.' },
      { who: 'GUILHERME', text: 'Só em data centers o país programa cerca de 2 trilhões de yuans em cinco anos, com meta de usar ao menos 80% de tecnologia local.' },
      { who: 'GUILHERME', text: 'Somando o dinheiro público, a assimetria é bem menor do que a razão de 23 vezes sugere. Ainda assim ela existe — e é o que a tese tenta explicar.' }
    ],
    painelDados: [
      { who: 'GUILHERME', text: 'Dois momentos me fizeram parar. Uma empresa de robôs educacionais — 30 mil escolas parceiras — declarou: “o ativo mais valioso são os dados de sete anos de jovens usando tecnologia”.' },
      { who: 'GUILHERME', text: 'No painel de interface cérebro-computador: sensores detectam queda de atenção. “Também estamos tentando ler os problemas de atenção de estudantes e adolescentes” — dito como oportunidade de mercado, com naturalidade.' },
      { who: 'GUILHERME', text: 'O moderador perguntou sobre menores e limites. A resposta ignorou a pergunta e voltou a falar de qualidade de dados.' },
      { who: 'GUILHERME', text: 'O palco principal é a China falando para o mundo. Aqui, a conversa é margem e custo. As duas são verdadeiras — camadas diferentes da mesma indústria.' }
    ],

    // ---------- 6 · CASA DE CHÁ ----------
    chaUmaCoisaSo: [
      { who: 'EMPRESÁRIO ESTRANGEIRO', text: 'Visitei uma empresa em Shenzhen: centenas de equipamentos diferentes, cobrindo uma cadeia inteira. Perguntei à executiva se não era complexo ofertar tudo aquilo.' },
      { who: 'EMPRESÁRIO ESTRANGEIRO', text: 'A resposta: “A gente faz uma coisa só.” São sensores, câmeras e chips. Onde eu via um catálogo, ela via um único negócio decomposto em três componentes.' },
      { who: 'GUILHERME', text: 'E a China adotou o OPC UA — padrão de interoperabilidade industrial — como norma nacional. Se cada equipamento falasse um dialeto, montar cadeias seria um pesadelo de integração.' }
    ],
    chaHuawei: [
      { who: 'GUILHERME', text: 'Na loja da Huawei, celulares e tablets expostos ao lado de carros, com uma naturalidade que me causou estranhamento.' },
      { who: 'GUILHERME', text: 'Para a empresa não há salto de categoria: motor, sensor e tela recombinados. E o movimento foi puxado por política industrial: ao menos US$ 230 bilhões para veículos de “nova energia” entre 2009 e 2023.' }
    ],
    chaShanzhai: [
      { who: 'EMPRESÁRIO ESTRANGEIRO', text: 'Aqui a pergunta é feita na mesa: “a tecnologia que você traz é segura o bastante para não ser replicada?” Você será meu parceiro, não meu vendedor.' },
      { who: 'GUILHERME', text: 'Shanzhai — “fortaleza na montanha” — nomeava grupos à margem do poder imperial. Nos anos 2000 virou o modelo da cópia: compartilhar projetos, melhorar e devolver ao circuito.' },
      { who: 'GUILHERME', text: 'Cooperativo não quer dizer cordial: a mesma rede que compartilha compete de forma brutal. Num ambiente onde proteger não funciona, circular rápido rende mais que guardar.' },
      { who: 'GUILHERME', text: 'Há quem argumente que Motorola e Nokia não foram mortas pela Apple, e sim pelo shanzhai — celulares abaixo de US$ 100 para o mundo inteiro. Huawei e Xiaomi têm raízes nessa cultura.' }
    ],
    chaZeroUm: [
      { who: 'GUILHERME', text: 'A formulação mais útil que ouvi: a China ainda tem dificuldade no ZERO A UM — a invenção original — e capacidade incomparável no UM A MIL: escalar, derrubar custo, ocupar mercado.' },
      { who: 'GUILHERME', text: 'O “ainda” importa: a China já lidera publicações de IA (23% do mundo) e registra quase 70% das patentes de IA do planeta.' },
      { who: 'GUILHERME', text: 'A ressalva também importa: são medidas de volume. Nos artigos entre os cem mais citados e nas patentes de maior impacto comercial, os Estados Unidos seguem à frente.' },
      { who: 'GUILHERME', text: 'A China chegou primeiro em quantidade, e a disputa por influência ainda está aberta.' },
      { who: 'EMPRESÁRIO DE HARDWARE', text: 'Não é preciso querer mudar o mundo como a Apple. Dá para querer ser a Huawei: alavancar a cadeia, a nuvem e os modelos existentes — e ganhar sendo rápido, eficiente e barato. A Xiaomi nunca foi a primeira em nada.' }
    ],
    // v8.6.1 — política industrial vista da calçada. O carro azul parado
    // na avenida já existia como decoração; virou o gancho da tese "O que
    // as placas dos carros explicam".
    placasCarros: [
      { who: 'GUILHERME', text: 'Andando por Xangai e por Pequim, notei que os carros têm placas de duas cores. Umas azuis, outras verdes.' },
      { who: 'GUIA LOCAL', text: 'Verde é veículo de nova energia: o elétrico puro e o híbrido que se recarrega na tomada. Azul é motor a combustão.' },
      { who: 'GUIA LOCAL', text: 'Em Xangai, a placa azul só sai em leilão. O preço ronda os 90 a 110 mil yuans, cerca de R$ 82 mil, e a taxa de sucesso fica em torno de 5%.' },
      { who: 'GUIA LOCAL', text: 'Em Pequim sai por sorteio, com chance abaixo de 0,2% e espera de anos. A placa verde é gratuita e sai em uma ou duas semanas.' },
      { who: 'GUIA LOCAL', text: 'E há restrição de circulação parecida com o rodízio de São Paulo. O veículo de nova energia tem prioridade nessas regras.' },
      { who: 'GUILHERME', text: 'Nas cores das placas está a política industrial inteira. O Estado não proibiu o carro a combustão: encareceu o direito de rodar com ele.' },
      { who: 'GUILHERME', text: 'O carro em si continuou disponível — e comprar um virou sinal de status justamente porque a licença é cara.' }
    ],
    megalopoleFunciona: [
      { who: 'NARRADOR', text: 'Antes de ir, uma observação sobre Xangai mesma. A megalópole que roda 24 horas — e como uma engrenagem particular a faz funcionar.' },
      { who: 'GUILHERME', text: 'Entramos em duas das engrenagens que fazem a cidade funcionar: infraestrutura de conhecimento (Jiao Tong) e infraestrutura de dados (Bolsa de Dados). Duas máquinas de Estado operando como produção em larga escala.' }
    ],

    // ---------- Rua de Xangai: as quatro chaves ----------
    // A foto dos banners da Unitree diante do Templo Jing'an abre o
    // relatório. Aqui ela puxa a primeira tese — o arcabouço com que o
    // autor pede que o resto da viagem seja lido.
    bannersUnitree: [
      { who: 'GUILHERME', text: 'Banners da Unitree anunciam a primeira loja-experiência de robótica da Ásia — diante do Templo Jing’an.', foto: 'unitree' },
      { who: 'GUILHERME', text: 'Fundado em 247, arrasado na Revolução Cultural, reerguido nos anos 1980: ruptura e reconstrução, como o país.' },
      { who: 'GUILHERME', text: 'Quatro chaves explicam a China antes da tecnologia: cultura e história, demografia, desigualdade e educação.' },
      { who: 'GUILHERME', text: 'A tradição confucionista organizou por séculos a relação entre indivíduo, família e Estado. Os exames imperiais selecionavam funcionários por mérito aferido em prova, e duraram mais de mil anos.' },
      { who: 'GUILHERME', text: 'O Partido nasceu com um ideário anticonfuciano, e a Revolução Cultural levou o ataque ao extremo. Décadas depois o movimento se inverteu: o confucionismo voltou como cimento de estabilidade e identidade nacional.' },
      { who: 'GUILHERME', text: 'Um brasileiro tende a ler o arranjo de hoje como contradição — mercado sem democracia liberal. Vista de dentro da trajetória chinesa, é continuidade: o que mudou foram os instrumentos.' }
    ],

    // ---------- 7 · JIAO TONG / BOLSA DE DADOS ----------
    jiaotongEntrada: [
      { who: 'NARRADOR', text: 'Guilherme visitou a Shanghai Jiao Tong University e a Shanghai Data Exchange — duas instituições onde a China trata conhecimento e dado como bens públicos de produção.' }
    ],
    sjtuCampus: [
      { who: 'PESQUISADOR', text: 'Somos a Shanghai Jiao Tong University — 50 mil estudantes e professores. O centro de redes e informação aqui funciona como infraestrutura pública, com uma Ascend capaz de 633 petaflops de computação.' },
      { who: 'PESQUISADOR', text: 'Treinamos modelos, rodamos física quântica, bioinformática. E em 229 disciplinas, assistentes de IA ajudam ensino e pesquisa. Não é ferramenta — é infraestrutura pública de computação.' },
      { who: 'PESQUISADOR', text: 'Visitaria a Jiao Tong poucos dias depois de ver o painel no pavilhão — a diferença é a escala e a permanência: aqui não vira foto de feira, é operação contínua.' },
      { who: 'PESQUISADOR', text: 'Em ciência da computação, o CSRankings de janeiro de 2026 nos colocou em primeiro lugar do mundo, empatados com Tsinghua. Um ano antes, aparecíamos em terceiro.' },
      { who: 'GUILHERME', text: 'Vale saber como cada régua é construída: contando apenas as três conferências mais seletivas de aprendizado de máquina, as universidades americanas voltam a ocupar treze das vinte primeiras posições.' },
      { who: 'GUILHERME', text: 'As duas leituras são verdadeiras. A produção chinesa de fronteira cresceu de forma extraordinária, e a posição exata depende do que cada ranking decide contar.' }
    ],
    sjtuGoodhart: [
      { who: 'PESQUISADOR', text: '"Quando uma medida se torna meta, deixa de ser boa medida" — Lei de Goodhart. O desafio das universidades é calibrar: a IA ajuda a medir tudo, mas nem tudo que é mensurável vale otimizar.' },
      { who: 'PESQUISADOR', text: 'A fábrica de artigos científicos é real: métricas de publicação criam incentivos que distorcem a pesquisa. Aqui discutimos métricas qualitativas ao lado de números.' }
    ],
    bolsaDados: [
      { who: 'EMPRESÁRIO', text: 'A Shanghai Data Exchange é um pregão: 2.700+ produtos, dados estruturados e sem dono claro. Quatro pilares regulam o mercado: a PIPL (China), GDPR (Europa), LGPD (Brasil) e leis de EUA.', foto: 'bolsaDados' },
      { who: 'EMPRESÁRIO', text: 'E naquela parede vermelha ali? Três citações de Xi Jinping: 2017 — dado é fator de produção; 2021 — economia de dados é fronteira; 2022 — segurança de dados é segurança nacional.' },
      { who: 'EMPRESÁRIO', text: 'A política de Estado que dá lastro à bolsa. O dado virou mercadoria, mas regulado como bem estratégico, não como commodity.' }
    ],
    bolsaNumeros: [
      { who: 'EMPRESÁRIO', text: 'Volume atual: cerca de 1 bilhão de yuans por ano. Projeção para 2030: 500 bilhões. A consolidação de "ilhas de dados" corporativas é o gargalo. A Bolsa ajuda — mas em ritmo estatal, não de mercado.' },
      { who: 'EMPRESÁRIO', text: 'Como nos sustentamos? Quem vende dado paga 2,5% do valor negociado; quem compra paga uma taxa fixa de 9.980 yuans, cerca de R$ 7,5 mil. E prestamos serviço a outras bolsas chinesas que querem montar a própria plataforma.' }
    ],

    // ---------- 8 · MUSEU ----------
    museuEntrada: [
      { who: 'NARRADOR', text: 'Numa manhã de sábado, Museu de Ciência e Tecnologia de Xangai: a exposição permanente “Pioneiros da IA”. Absolutamente lotada.' },
      { who: 'GUILHERME', text: 'A exposição abre com Turing e outros nomes europeus e americanos, e reconhece o papel decisivo desses pesquisadores. Mas o fio que ela conta é outro...' }
    ],
    museuTuring: [
      { who: 'GUILHERME', text: '...como a China construiu a própria indústria a partir das interações com empresas estrangeiras — IBM, Apple, Toshiba — absorvendo a tecnologia e seguindo adiante com linhagem própria.', foto: 'turing' },
      { who: 'GUILHERME', text: 'O rosto de Turing decomposto em pixels e numa matriz de números: a exposição explica, a partir dos pioneiros, como a máquina “vê”.' }
    ],
    museuComputadores: [
      { who: 'GUILHERME', text: 'Já na década de 1980, os primeiros computadores educacionais da China em destaque, sob o olhar da liderança do país.', foto: 'computadores' },
      { who: 'GUILHERME', text: 'Enquanto os EUA difundiam o Apple II e o Japão liderava a manufatura, a China era majoritariamente agrária. Apostar em computação para crianças era decisão de país olhando décadas à frente.' }
    ],
    museuShow: [
      { who: 'NARRADOR', text: 'No fim da exposição, um show de robôs com narrativa. Um robô veio do futuro, onde uma explosão solar apagou dados essenciais: empatia, colaboração, harmonia.', foto: 'show' },
      { who: 'GUILHERME', text: 'Para recuperá-los, o robô recorre às crianças. E elas respondem, interagem, criam vínculo com o personagem.' },
      { who: 'GUILHERME', text: 'A robótica aqui é encarnada: a IA não como software abstrato, mas com corpo, sensor, presença física. Crianças aprendem tocando e testando com as próprias mãos.' }
    ],
    museuFourier: [
      { who: 'GUILHERME', text: 'O painel ao lado deste humanoide da Fourier o descreve, sem constrangimento, como “companhia empática”: responde a emoções e transmite calor e afeto para aliviar dor e ansiedade.', foto: 'fourier' },
      { who: 'GUILHERME', text: 'Admiro quanto preparam as crianças, tão cedo. E me incomoda o conforto delas com máquinas afetivas — consciente de que boa parte desse desconforto é a cultura de onde eu venho falando por mim.' }
    ],
    museuRegulacao: [
      { who: 'GUILHERME', text: 'Três dias antes daquela manhã de sábado, em 15/07/2026, entrou em vigor a regulação mais restritiva do mundo sobre vínculo afetivo com IA.' },
      { who: 'GUILHERME', text: 'As Medidas Provisórias proíbem companheiros virtuais e “parentes artificiais” para menores de 18 anos. Doubao, Qwen e Yuanbao suspenderam suas funções de companheiro na véspera do prazo.' },
      { who: 'GUILHERME', text: 'O Estado que forma crianças para conviver com máquinas afetivas é o mesmo que proíbe vender vínculo íntimo artificial a elas. Exposição pedagógica e produto comercial recebem tratamentos opostos.' }
    ],
    criancaMuseu: [
      { who: 'CRIANÇA', text: 'O robô veio do futuro! Uma explosão solar apagou os dados de empatia dele. A gente está ensinando ele a colaborar de novo!' },
      { who: 'GUILHERME', text: 'Um estudo na Frontiers in Robotics and AI comparou participantes da Alemanha e dos EUA com participantes da Coreia e do Japão: os segundos tendem a atribuir estados mentais próprios ao robô.' },
      { who: 'GUILHERME', text: 'Mas o campo não é conclusivo — uma revisão de 2025 na Acta Psychologica mostra que a evidência varia bastante entre os trabalhos. Talvez o meu estranhamento diga mais sobre mim do que sobre elas.' }
    ],

    // ---------- 8 · ESTAÇÃO / TREM ----------
    estacao: [
      { who: 'PLACA', text: 'ESTAÇÃO HONGQIAO · 虹桥站 — Trens de alta velocidade para PEQUIM.' },
      { who: 'NARRADOR', text: 'Primeira parte da missão concluída. De Xangai — a vitrine tecnológica — para Pequim, onde as prioridades nacionais são definidas.' },
      { who: 'GUILHERME', text: 'A conferência é a vitrine; o país inteiro é a fábrica. E é em Pequim que a engrenagem começa.' }
    ],
    tremPainel: [
      { who: 'NARRADOR', text: 'A bordo do trem-bala. Lá fora, o leste industrial: redes de ultra-alta tensão levando eletricidade do oeste, fábricas com 5G privado — mais de quatro mil, em 41 setores.' },
      { who: 'GUILHERME', text: 'Para empresários que operam aqui, energia e conectividade nem entram na lista de riscos. Só em 2024 a China adicionou 373 GW de capacidade renovável — mais da metade do solar e eólico do mundo.' },
      { who: 'GUILHERME', text: 'O 5G industrial entrega latência abaixo de um milissegundo. É o que permite a um braço robótico reagir em tempo real. Infraestrutura que em outros lugares é variável de decisão, aqui é pressuposto.' }
    ],

    motorImobiliario: [
      { who: 'NARRADOR', text: 'Perto da estação, quarteirões de prédios prontos e vazios. O motor anterior da economia chinesa aparece pela ausência.' },
      { who: 'GUILHERME', text: 'Por décadas o crescimento veio de construir. Em 2025 o investimento em propriedades caiu 17,2%, e sobram cerca de 80 milhões de imóveis vazios.' },
      { who: 'GUILHERME', text: 'Mas o mecanismo que erguia prédios não parou quando eles pararam: mudou de alvo. O mesmo crédito dirigido migrou para a manufatura avançada — e a IA.' },
      { who: 'GUILHERME', text: 'Esse mecanismo tem nome: repressão financeira. As famílias depositam, os juros pagos a elas são baixos, e o dinheiro barato é canalizado para os setores que o Estado prioriza.' },
      { who: 'GUILHERME', text: 'O investimento em ativos fixos registrou em 2025 a primeira queda anual em quase três décadas. O ciclo não está encerrado, mas já não puxa a economia como puxava.' },
      { who: 'GUILHERME', text: 'A escala é considerável: em setembro de 2025 os depósitos das famílias somavam cerca de 165 trilhões de yuans — equivalentes a 122% do PIB do país.' },
      { who: 'GUILHERME', text: 'Quando o imobiliário entrou em colapso, o mecanismo não parou: mudou de alvo. O capital migrou para a manufatura avançada, com o mesmo crédito dirigido e a mesma lógica de escolher setores.' },
      { who: 'GUILHERME', text: 'O caso mais documentado é o polissilício dos painéis solares: em menos de quatro anos os quatro maiores produtores chineses somaram dois terços de toda a capacidade global. O resultado é o dobro da demanda mundial.' },
      { who: 'GUILHERME', text: 'A utilização das fábricas caiu abaixo de 40% em 2025, e passaram a vender abaixo do custo variável. É o neijuan em escala macroeconômica: o problema mudou de lugar em vez de desaparecer.' }
    ],

    // ---------- 9 · PEQUIM / GRANDE SALÃO ----------
    grandeSalao: [
      { who: 'NARRADOR', text: 'Pequim. Se Xangai é a vitrine, aqui é o centro: o lugar onde o Estado escolhe o setor.' },
      { who: 'GUILHERME', text: 'O 15º Plano Quinquenal (2026–2030) menciona IA 52 vezes — quatro vezes o ciclo anterior — e mira integrar IA a 90% da economia até o fim da década.' },
      { who: 'GUILHERME', text: 'Cerca de 2 trilhões de yuans em cinco anos para data centers, com meta de ao menos 80% de tecnologia local. É a aposta em capacidade de substituição: resiliência, não autossuficiência.' }
    ],
    regulacao: [
      { who: 'GUILHERME', text: 'A China não tem lei geral de IA: regula por camadas. Registro de algoritmos, identidade real para conteúdo sintético, rotulagem obrigatória de tudo que é gerado por IA desde set/2025.' },
      { who: 'GUILHERME', text: 'O que se protege é a estabilidade da informação. Até fev/2026: 796 serviços de IA generativa registrados e mais de 2.800 algoritmos de síntese profunda.' },
      { who: 'GUILHERME', text: 'E desde 15/07/2026 vigoram as Medidas para Interação Antropomórfica: a primeira regulação do mundo específica para IA que simula vínculos românticos ou familiares.' },
      { who: 'GUILHERME', text: 'O custo foi cobrado do mercado, não adiado: um setor de humanos digitais de 4,1 bilhões de yuans, crescendo 85% ao ano, se reorganizou na véspera. É o mesmo padrão das EdTechs em 2021.' },
      { who: 'GUILHERME', text: 'Eu esperava encontrar a China como a mais permissiva nesse terreno. É hoje a jurisdição mais restritiva do mundo: mais aberta à presença de máquinas afetivas no cotidiano — e mais dura sobre o que uma empresa pode fazer com esse vínculo.' }
    ],
    comparacao: [
      { who: 'GUILHERME', text: 'Três teorias sobre o papel do Estado: a China dirige o mercado. Os EUA removem barreiras para o mercado avançar. O Brasil aposta em especialização por vantagem comparativa.' },
      { who: 'GUILHERME', text: 'Nos palcos: a China criou o seu do zero — a WAIC. Os EUA comparecem às cúpulas alheias como competidores. O Brasil se insere de forma difusa, por foros multilaterais.' },
      { who: 'GUILHERME', text: 'A presença de Xi Jinping na abertura da WAIC não era protocolo: era a última peça visível de uma engrenagem que começa em condições estruturais e termina num palco montado para o mundo assistir.' }
    ],
    guardaSalao: [
      { who: 'GUARDA', text: 'Grande Salão do Povo. A Praça da Paz Celestial fica logo adiante. Pequim define as prioridades; os territórios competem para executá-las.' }
    ],

    // ---------- 10 · CAMPUS ----------
    campusPlano: [
      { who: 'GUILHERME', text: 'Em abril de 2026, o Ministério da Educação anunciou o plano “IA + Educação”: da escola primária à universidade, com implementação plena até 2030.' },
      { who: 'GUILHERME', text: 'Currículo obrigatório de IA a partir dos seis anos. Duas diretrizes do ministério, de maio de 2025, fixam o piso de 8 horas anuais de aula de IA; Hangzhou fixa 10 horas. Professores de computação: 120 horas de formação até 2028.' },
      { who: 'GUILHERME', text: 'E um detalhe que contraria a imagem de fora: nenhuma avaliação padronizada de IA até pelo menos 2030 — e crianças da primária não usam IA generativa de forma independente.' }
    ],
    campusTresCamadas: [
      { who: 'GUILHERME', text: 'Educação para IA não é uma coisa só. São três agendas distintas: formar QUEM CONSTRÓI (pesquisadores, engenheiros — política seletiva de topo)...' },
      { who: 'GUILHERME', text: '...formar QUEM TRABALHA com IA (médicos, professores, operadores — qualificação em escala; a China quer treinar 30 milhões de trabalhadores em 2025–27)...' },
      { who: 'GUILHERME', text: '...e preparar QUEM CONVIVE: toda a população, para viver num mundo onde a tecnologia media informação e decisões. É política de cidadania, não de ranking.' },
      { who: 'GUILHERME', text: 'A terceira não tem métrica consolidada em lugar nenhum — e é por isso que escorre com mais facilidade. No PBIA brasileiro, de R$ 23 bilhões, só R$ 100 milhões sobram para a difusão ao público geral.' }
    ],
    professor: [
      { who: 'PROFESSOR', text: 'Sobre o PISA: a China nunca participou como país. Entra por províncias selecionadas do leste próspero — cerca de 13% da população.' },
      { who: 'PROFESSOR', text: 'Comparar “o Brasil” com “a China” do PISA é comparar a média de um país inteiro com as quatro melhores províncias do outro.' }
    ],
    pesquisador: [
      { who: 'PESQUISADOR', text: 'Cerca de 70% dos principais pesquisadores de IA nos EUA nasceram ou se formaram fora de lá. E a migração de pesquisadores para os EUA caiu 89% desde 2017.' },
      { who: 'PESQUISADOR', text: 'Boa parte desse talento simplesmente permanece na China. A liderança na fronteira nunca dependeu só do sistema educacional próprio.' }
    ],

    // ---------- 12 · BAAI — A ACADEMIA DE IA DE PEQUIM ----------
    baaiEntrada: [
      { who: 'NARRADOR', text: 'Academia de Inteligência Artificial de Pequim. Ao entrar no laboratório, havia robôs por toda parte.' },
      { who: 'GUILHERME', text: 'Um arrumava objetos numa prateleira. Outro organizava um quarto. Um terceiro preparava café. Num canto, um estava preparado para uma partida de tênis de mesa.' },
      { who: 'GUILHERME', text: 'Faziam tudo isso ainda mal para padrões humanos: devagar, com movimentos duros, por vezes errando algo que minha filha de um ano e meio acertaria.' },
      { who: 'GUILHERME', text: 'Mas após pouco mais de uma semana no país, o caminho de evolução começava a ficar evidente.' }
    ],
    baaiArranjo: [
      { who: 'GUILHERME', text: 'Universidades exploram, empresas comercializam. Entre as duas há um espaço que nenhuma ocupa bem — e é ele que esta instituição existe para ocupar.' },
      { who: 'PESQUISADOR', text: 'Somos a BAAI, sem fins lucrativos, criada em 2018 pelo governo de Pequim com o Ministério de Ciência e Tecnologia. Tsinghua e a Academia Chinesa de Ciências fundaram junto.' },
      { who: 'PESQUISADOR', text: 'E também Baidu, Alibaba, Tencent, ByteDance e Xiaomi — empresas que disputam ferozmente o mesmo mercado.' },
      { who: 'GUILHERME', text: 'Rivais fundando juntas uma instituição sem fins lucrativos. E o Estado entra com duas coisas: dinheiro e dados públicos.' },
      { who: 'GUILHERME', text: 'O espaço que elas ocupam é o da pesquisa de fronteira que exige recursos de escala industrial mas não tem prazo de produto — cara demais para a universidade, lenta demais para a empresa.' },
      { who: 'GUILHERME', text: 'O arranjo existe fora da China: no Canadá, institutos como o Mila e o Vector, também sem fins lucrativos e com financiamento público.' },
      { who: 'GUILHERME', text: 'O que distingue o caso chinês é a escala — e o fato de as empresas serem fundadoras, e não apenas parceiras.' }
    ],
    baaiEtapas: [
      { who: 'PESQUISADOR', text: 'O caminho que apresentamos até uma Inteligência Artificial Geral tem quatro etapas. Começa com modelos de linguagem, que aprendem com texto.' },
      { who: 'PESQUISADOR', text: 'Depois os multimodais, que acrescentam imagem, áudio e vídeo. Em seguida os modelos de mundo, que incorporam tempo, espaço, física e causalidade. E ao fim, uma inteligência que opera no mundo físico.' },
      { who: 'GUILHERME', text: 'Um modelo de linguagem aprende probabilidades de palavras. Um modelo de mundo aprende como as coisas se comportam: se soltar, cai; se empurrar, desliza; se aquecer, expande.' },
      { who: 'GUILHERME', text: 'Peça a um modelo de linguagem que descreva como atravessar uma sala cheia de obstáculos e ele escreve um texto convincente. Um robô que tente executar aquele texto bate em tudo.' },
      { who: 'GUILHERME', text: 'Os dados que ensinam física não estão na internet. Precisam ser gerados — e é para isso que servem os robôs errando o café no laboratório.' },
      { who: 'PESQUISADOR', text: 'Pelos critérios mais exigentes, não estamos perto de chegar lá, e isso foi dito. É uma direção de pesquisa. O prazo é indefinido.' }
    ],
    baaiFlagOS: [
      { who: 'GUILHERME', text: 'Entre o modelo e o processador há uma camada de software feita para um fabricante específico. Ter chip alternativo resolve pouco se ela não acompanha.' },
      { who: 'PESQUISADOR', text: 'Nossa resposta se chama FlagOS: faz o mesmo modelo rodar em chips de fabricantes diferentes, sem reescrever tudo a cada troca.' },
      { who: 'PESQUISADOR', text: 'Já foi aprovada como padrão pela União Internacional de Telecomunicações — a agência da ONU onde se escrevem as regras técnicas do mundo inteiro.' },
      { who: 'GUILHERME', text: 'Enquanto os Estados Unidos controlam o hardware de ponta, a China trabalha para controlar a camada que torna o hardware interoperável.' },
      { who: 'PESQUISADOR', text: 'O ponto de partida é que a computação de ponta está concentrada em poucas regiões, o que deixa a maior parte do mundo fora da fronteira. É o mesmo problema que enfrentamos desde as restrições a semicondutores.' },
      { who: 'GUILHERME', text: 'E é aí que está boa parte do poder de um fabricante dominante: quem escreve um modelo pensando nos chips de uma marca usa as ferramentas dela, e migrar aquilo dá um trabalho enorme.' }
    ],
    baaiSemente: [
      { who: 'PESQUISADOR', text: 'Há uma frente educacional, ainda inicial. Com a União Africana, trouxemos dez professores de universidades africanas para dez dias de treinamento em Pequim.' },
      { who: 'PESQUISADOR', text: 'Eles voltaram para abrir cursos em seus países. Chamamos o modelo de professor-semente: plantar o conhecimento aqui, cultivar o futuro lá.' },
      { who: 'PESQUISADOR', text: 'A meta declarada é chegar a mil estudantes formados por esses professores ainda em 2026. Já há aulas na Etiópia e nos Camarões, com chancela da União Africana e da UNESCO.' },
      { who: 'GUILHERME', text: 'E o acesso à computação continua vindo da China depois que o professor volta para casa.' },
      { who: 'GUILHERME', text: 'Não me surpreenderia se em breve víssemos parcerias semelhantes no Brasil e no restante da América Latina.' }
    ],
    baaiEquipe: [
      { who: 'PESQUISADOR', text: 'Uma informação que costuma surpreender quem nos visita: a idade média da equipe é de trinta anos, e sessenta por cento têm doutorado.' },
      { who: 'GUILHERME', text: 'Os responsáveis por cada frente de pesquisa tinham entre vinte e dois e trinta e cinco anos — todos com sólidas credenciais acadêmicas.' },
      { who: 'GUILHERME', text: 'Há algo aparentemente contraditório nisso. A mesma cultura que entrega uma linha de pesquisa de fronteira a alguém de vinte e dois anos convive com uma inflação de credenciais documentada.' },
      { who: 'GUILHERME', text: 'Um estudo publicado na Nature analisou quase 160 mil currículos de universidades chinesas: as exigências de titulação subiram muito além do que as funções pedem. Diploma como filtro de entrada, desempenho como critério de ascensão.' }
    ],
    baaiEmbedding: [
      { who: 'PESQUISADOR', text: 'Produzimos infraestrutura que roda por baixo de muita coisa. O caso mais claro é uma família de modelos de embedding — a peça que transforma texto em números capazes de representar significado.' },
      { who: 'PESQUISADOR', text: 'É o componente invisível de quase todo mecanismo de busca inteligente, e a nossa família está entre as mais baixadas do mundo.' },
      { who: 'GUILHERME', text: 'O alcance tem limites claros. Uma análise da RAND observa que os modelos chineses mais avançados saíram de empresas privadas, e não dos laboratórios estatais.' },
      { who: 'GUILHERME', text: 'A função desses institutos é outra: incubar talento que depois abastece o setor privado, e executar prioridades públicas como segurança, padrões e ciência básica.' }
    ],
    baaiRobo: [
      { who: 'ROBÔ', text: '* ergue uma xícara com precisão hesitante, entorna metade e recomeça * Cada tentativa minha vira dado de física. Esse tipo de dado não existe na internet.' }
    ],

    // ---------- 13 · SEMINÁRIO BRASIL–CHINA ----------
    seminarioMesas: [
      { who: 'NARRADOR', text: 'Duas fileiras de mesas frente a frente em Pequim: de um lado a delegação brasileira, do outro uma estrutura montada para levar IA chinesa ao Sul Global.' },
      { who: 'GUILHERME', text: 'Do lado brasileiro: a embaixada, estatais de tecnologia, agências reguladoras, universidades, uma associação setorial, startups e capital de risco.' },
      { who: 'GUILHERME', text: 'Do outro, os departamentos de cooperação internacional do instituto estatal de telecomunicações e um centro público de cooperação em IA.' },
      { who: 'GUILHERME', text: 'O título da sessão: “IA chinesa impulsionando o desenvolvimento inteligente do Sul Global”. O objetivo declarado: aumentar a voz da China no cenário global de IA.' }
    ],
    seminarioOferta: [
      { who: 'GUILHERME', text: 'O que dá coerência à oferta é que ela cobre o problema inteiro: chips, capacidade computacional, dados que não saem do país, e gente que saiba operar aquilo.' },
      { who: 'GUILHERME', text: 'Faltando qualquer peça, o resto vira dependência com outro nome. A oferta entrega as quatro — e chama isso de IA soberana.' },
      { who: 'GUILHERME', text: 'A proposta era direta: conectar as principais empresas chinesas de IA a mercados do Sul Global. Saúde, educação, cuidado de idosos, transporte, segurança pública, serviços governamentais.' },
      { who: 'GUILHERME', text: 'A formação é parte fundamental, e vai muito além de treinar operadores. São quatro públicos: quem governa, quem empreende, quem trabalha nas empresas e a população em geral.' },
      { who: 'GUILHERME', text: 'Há convênios de diploma com universidades chinesas, e entre elas uma de ciência política e direito. Formar o jurista que vai escrever a regulação de IA de um país é um tipo diferente de exportação.' }
    ],
    seminarioHuayu: [
      { who: 'GUILHERME', text: 'Em chinês há um termo para o que estava em jogo ali: huàyǔquán — poder de discurso, ou direito de voz.' },
      { who: 'GUILHERME', text: 'É a capacidade de influenciar como um tema é definido e discutido: autoridade, legitimidade e alcance para fazer a própria interpretação prevalecer.' },
      { who: 'GUILHERME', text: 'A disputa é por escrever a regra que define o que conta como aceitável. E o caminho passa por foros como a União Internacional de Telecomunicações e o IEEE.' },
      { who: 'GUILHERME', text: 'Havia ainda a camada invisível: uma aliança de centros de estudos do Sul Global, criada para construir consenso sobre governança de IA. Consenso é a palavra deles.' },
      { who: 'GUILHERME', text: 'Quem define os termos do debate limita as respostas que cabem nele.' }
    ],
    seminarioTresVias: [
      { who: 'GUILHERME', text: 'A China não está sozinha nessa disputa, e comparar as ofertas ajuda a entender o que cada uma cria de vínculo.' },
      { who: 'GUILHERME', text: 'Os Estados Unidos entraram mais tarde: o plano de ação de julho de 2025 tornou política federal exportar o stack americano completo. Funciona como pacote fechado de ponta, com acesso condicionado a alinhamento.' },
      { who: 'GUILHERME', text: 'A Índia oferece um terceiro caminho — infraestrutura pública digital: o Estado provê o trilho, o mercado provê os trens. A plataforma de identidade dela já soma 29 acordos assinados.' },
      { who: 'GUILHERME', text: 'O modelo indiano transfere código e conhecimento, e o anfitrião opera sozinho depois. A chinesa entrega o sistema inteiro e permanece como suporte — mais confortável para quem recebe, e vínculo mais duradouro.' },
      { who: 'GUILHERME', text: 'Nenhuma das três é neutra. Em todos os casos, adotar uma tecnologia é herdar as decisões de quem a projetou.' }
    ],
    seminarioModelo: [
      { who: 'EMPRESÁRIO', text: 'Mostramos nosso lançamento mais recente e dissemos abertamente o que queríamos: parceiros. O argumento tem três partes — custo, desempenho e abertura.' },
      { who: 'EMPRESÁRIO', text: 'Nosso modelo lidera várias das avaliações que mais importam para programação e uso autônomo de ferramentas, por cerca de um quinto do preço por token. E os pesos são abertos.' },
      { who: 'GUILHERME', text: 'O quadro comporta ressalva: nos índices de inteligência geral e em raciocínio puro, os modelos americanos seguem à frente. O chinês alcançou a fronteira em áreas específicas, não em todas.' },
      { who: 'GUILHERME', text: 'Mas essas áreas específicas são justamente onde a maior parte do trabalho acontece. E a validação vinha de clientes americanos citados na própria apresentação.' },
      { who: 'GUILHERME', text: 'Uma sala em Pequim, uma delegação brasileira de um lado, uma máquina institucional do outro, ouvindo uma empresa chinesa argumentar com números de clientes americanos.' },
      { who: 'GUILHERME', text: 'A oferta chega assim: técnica, barata, verificável — e com a política embutida na infraestrutura.' }
    ],
    // v8.6.1 — o contracampo da oferta. O seminário mostra o que a China
    // propõe ao mundo; esta tese mostra o que Washington tenta fazer com
    // uma proposta que não consegue proibir.
    washington: [
      { who: 'GUILHERME', text: 'Do outro lado do balcão, a reação. Em abril de 2026, duas comissões da Câmara americana abriram investigação conjunta sobre o uso de modelos chineses por empresas americanas.' },
      { who: 'GUILHERME', text: 'Em julho enviaram cartas à Airbnb e à Anysphere, dona do Cursor, pedindo explicações. O alvo das cartas são empresas do próprio país.' },
      { who: 'GUILHERME', text: 'Washington chegou a um impasse: atribui riscos concretos a esses modelos, mas não tem como proibi-los.' },
      { who: 'GUILHERME', text: 'São quatro riscos, como eles os formulam. O primeiro é censura embutida: os limites que valem lá viajam para dentro de aplicações de outros países.' },
      { who: 'GUILHERME', text: 'O segundo é segurança, em duas frentes — dados sensíveis transitando por infraestrutura chinesa, e código gerado com falhas exploráveis.' },
      { who: 'GUILHERME', text: 'O terceiro é capacidade extraída dos laboratórios americanos por destilação e devolvida ao mundo de graça, com as travas de segurança removidas.' },
      { who: 'GUILHERME', text: 'O quarto é dumping: distribuir de graça um modelo caro de construir empurra o concorrente a abrir o próprio modelo ou a sustentar preço alto contra uma alternativa boa o bastante e gratuita.' },
      { who: 'GUILHERME', text: 'O impasse é que pesos abertos circulam. Publicado uma vez, o arquivo está em milhares de máquinas — e nos EUA código publicado é tratado como discurso, com proteção constitucional.' },
      { who: 'GUILHERME', text: 'Sobra a compra pública: proibir órgãos de governo, e quem presta serviço a eles, de usar modelo chinês. O efeito prático é encarecer a escolha por atrito.' }
    ],

    // ---------- 14 · HOTEL / FINAL ----------
    hotel: [
      { who: 'NARRADOR', text: 'Última noite em Pequim, 24 de julho. Hora de organizar as notas de campo.' },
      { who: 'GUILHERME', text: 'A consolidação de dois polos amplia as possibilidades do Brasil — e aumenta a complexidade das escolhas. Modelos chineses de pesos abertos reduzem custos; empresas americanas seguem na fronteira.' },
      { who: 'GUILHERME', text: 'O Brasil tem dois ativos: o Estado como usuário de referência — saúde, educação, tributação em grande escala — e a matriz elétrica de baixo carbono, escassez valiosa num mundo que disputa megawatts.' },
      { who: 'GUILHERME', text: 'Capacidade própria é uma cadeia de verbos: avaliar, organizar e proteger dados, adaptar, operar, integrar, substituir, produzir conhecimento. A pergunta que fica: teremos coragem de construir isso?' }
    ],

    // ---------- Diálogos auxiliares ----------
    ringueNpc: [
      { who: 'ROBÔ LUTADOR', text: '* executa um gancho no ar e faz uma reverência * A plateia adora. Mas lembre: 30× mais robôs industriais foram instalados no mundo do que humanoides como eu.' }
    ],
    placaHotel: [
      { who: 'PLACA', text: 'HOTEL · 北京宾馆 — Quarto 2026. É aqui que Guilherme organiza as notas de campo todas as noites.' }
    ],

    // ---------- NPCs secundários (sabor do mundo) ----------
    npcEstudante: [
      { who: 'ESTUDANTE', text: 'A natalidade chinesa está em torno de 1 filho por mulher — a menor desde 1949. Quando a mão de obra encolhe e envelhece, automação deixa de ser escolha e vira necessidade.' }
    ],
    npcTrabalhador: [
      { who: 'TRABALHADOR', text: 'Já ouviu falar do 996? Das 9h às 21h, 6 dias por semana. Foi declarado ilegal em 2021, mas a prática persiste. Chamam de neijuan: todo mundo corre mais e ninguém sai do lugar.' },
      { who: 'TRABALHADOR', text: 'Em 2019 uma campanha de programadores contra o 996 virou o projeto mais popular do GitHub em poucos dias — e foi bloqueada pelos navegadores das próprias empresas de tecnologia.' },
      { who: 'TRABALHADOR', text: 'Em 2021 o “deitar-se” viralizou como recusa individual à corrida, e a mídia estatal tratou o termo como vergonhoso. Nenhum dos dois mudou a prática nas empresas.' },
      { who: 'GUILHERME', text: 'A contradição está no próprio Estado, que declarou a jornada ilegal em 2021 e censurou quem propôs parar de correr. Em 2025, Xi Jinping falou em combater a corrida de ratos.' }
    ],
    npcVendedor: [
      { who: 'VENDEDOR', text: 'Em Huaqiangbei, Shenzhen, um protótipo de óculos de IA sai em três dias e entra em produção em sete. Mais de 80% das empresas da cadeia global de óculos de IA são chinesas.' },
      { who: 'VENDEDOR', text: 'A mesma estrutura que torna barato lançar um produto torna improvável uma marca dominante: quem vence é a cadeia, não a marca.' }
    ],
    // v8.6.1 — o troco na mão é o gancho literal da tese "Mao na cédula,
    // Mercado na rua": o retrato do fundador circulando dentro de uma
    // economia que se parece com qualquer centro capitalista.
    cedulaMao: [
      { who: 'VENDEDOR', text: 'Seu troco. Repare nas notas: é o rosto de Mao Tsé-Tung em todas elas.' },
      { who: 'GUILHERME', text: 'Marcas de luxo, torres corporativas, aplicativo para tudo — e o fundador do Partido impresso em cada cédula. Minha cabeça demorou a se aclimatar a essa aparente ambiguidade.' },
      { who: 'GUILHERME', text: 'Mao fundou a República Popular em 1949 e governou até morrer, em 1976. É dele que vem a linhagem de autoridade que o Partido reivindica até hoje.' },
      { who: 'GUILHERME', text: 'Dois episódios marcam de forma traumática esse período. O Grande Salto Adiante, de 1958 a 1962, produziu fome com mortes na casa das dezenas de milhões.' },
      { who: 'GUILHERME', text: 'E a Revolução Cultural, de 1966 a 1976, atacou a tradição chinesa de frente: fechou universidades, mandou professores para o campo e suspendeu o exame nacional de admissão por onze anos.' },
      { who: 'GUILHERME', text: 'A permanência dele no dinheiro e na praça é arquitetura política, e a peça central é um documento de junho de 1981: os méritos de Mao são primários, os erros, secundários.' },
      { who: 'GUILHERME', text: 'Deng resumiu numa fórmula que passou a circular: 70% de acerto, 30% de erro. Declarar ilegítimo o que veio antes tiraria o tapete de baixo de quem governava agora.' },
      { who: 'GUILHERME', text: 'O mercado na rua é real: empresas privadas respondem por cerca de 60% do PIB e 80% do emprego urbano.' },
      { who: 'GUILHERME', text: 'Mas o topo da estrutura de capital é do Estado — o setor privado tem pouco mais de um terço do valor de mercado das cem maiores companhias listadas do país.' }
    ],
    npcPanda: [
      { who: 'PANDA', text: '...! (Ele parece ocupado demais mastigando bambu para discutir geopolítica.)' }
    ],
    npcRoboRua: [
      { who: 'ROBÔ', text: 'Olá, humano! Hardware barato torna robôs como eu parte do cotidiano. E cada passeio meu gera dados do mundo físico — dados que não existem na internet.' }
    ],
    npcIdoso: [
      { who: 'IDOSO', text: 'Quando eu era jovem, este bairro era bicicleta e fábrica estatal. Hoje são robôs de entrega e carros que dirigem sozinhos. A idade mediana do país já passa dos 41 anos...' },
      { who: 'IDOSO', text: 'E há o hukou, o registro domiciliar. Ele separa população urbana de rural e amarra o acesso a serviços ao lugar onde você está registrado.' },
      { who: 'GUILHERME', text: 'Hoje 68% da população chinesa vive em cidades, mas menos de 50% tem registro urbano. Cerca de 250 milhões de trabalhadores migrantes ficam sem seguridade social plena onde moram.' },
      { who: 'GUILHERME', text: 'É uma divisão social codificada em lei — e o custo aparece nas crianças “deixadas para trás”, criadas por avós na cidade natal porque não conseguem vaga na escola urbana onde os pais trabalham.' }
    ],
    creditoSocial: [
      { who: 'EMPRESÁRIO ESTRANGEIRO', text: 'Numa geladeira automática para pegar água, uma câmera me reconheceu. Achei que era só conforto — mas depois descobri que o Estado rastreava cada transação.' },
      { who: 'GUILHERME', text: 'Sistema de crédito social chinês: uma engenharia de confiança que mistura dados públicos (sentença judicial) com privados (score de app de pagamento). Sesame Credit, Ant Group — e sistema estatal paralelo.' },
      { who: 'GUILHERME', text: 'Behaviorismo aplicado à escala nacional. Os detalhes assustam e fascinam em partes iguais. A mesma engrenagem que faz a cidade funcionar — dados — também é o seu nó cego.' }
    ]
  };

  // ============================================================
  // Rosto de cada falante — mapeia o "who" das falas para um char
  // de sprite (js/sprites.js), usado como retrato na caixa de diálogo.
  //
  // Três vozes NÃO têm rosto, de propósito:
  //  · NARRADOR — a voz do mundo, não um personagem;
  //  · PLACA    — texto de sinalização;
  //  · DIÁRIO   — avisos do próprio jogo (área bloqueada).
  // Elas recebem tratamento visual distinto, sem retrato.
  // ============================================================
  var FACELESS = { NARRADOR: 1, PLACA: 1, DIÁRIO: 1 };

  var SPEAKER_FACE = {
    'GUILHERME': 'guilherme',
    'MINISTRA ESTHER DWECK': 'minister',
    'FUNCIONÁRIO': 'official',
    'GUIA LOCAL': 'official',
    'VICE-CHEFE DE MINHANG': 'official',
    'ENGENHEIRO': 'engineer',
    'EMPRESÁRIO': 'business_cn',
    'EXECUTIVO': 'business_cn',
    'FABRICANTE': 'business_cn',
    'EMPRESÁRIO DE HARDWARE': 'business_cn',
    'EMPRESÁRIO ESTRANGEIRO': 'business_fx',
    'ESTUDANTE': 'student',
    'TRABALHADOR': 'worker',
    'VENDEDOR': 'vendor',
    'PROFESSOR': 'teacher',
    'PESQUISADOR': 'researcher',
    'GUARDA': 'guard',
    'IDOSO': 'elder',
    'CRIANÇA': 'child',
    'ROBÔ': 'robot',
    'ROBÔ LUTADOR': 'robot',
    'PANDA': 'panda'
  };

  // Categoria visual da caixa a partir de quem fala.
  function speakerKind(who) {
    if (who === 'NARRADOR') return 'narrador';
    if (who === 'PLACA') return 'placa';
    if (who === 'DIÁRIO') return 'sistema';
    return 'fala';
  }

  // ============================================================
  // Objetivos por capítulo (checklist do Diário de Bordo).
  // A chave de cada tarefa é o id da interação que a conclui.
  // ============================================================
  var TASKS = {
    aeroporto: [{ id: 'intro', label: 'Desembarcar em Pudong' }],
    waic: [{ id: 'waicDoor', label: 'Entrar no centro de convenções da WAIC' }],
    minhang: [
      { id: 'minhangDoor', label: 'Assistir à abertura do fórum de Minhang' },
      { id: 'guiaStic', label: 'Conhecer o Centro de Inovação Tecnológica (STIC)' }
    ],
    pavilhao: [
      { id: 'huaweiPainel', label: 'Ver o painel “Token Economy”' },
      { id: 'supernos', label: 'Examinar os supernós da Huawei' },
      { id: 'sjtuPainel', label: 'Ver a plataforma da Jiao Tong' },
      { id: 'ringue', label: 'Assistir ao ringue de humanoides' }
    ],
    auditorio: [{ id: 'auditorioDoor', label: 'Entrar no auditório paralelo' }],
    chade: [{ id: 'chadeDoor', label: 'Sentar-se na casa de chá' }],
    jiaotong: [
      { id: 'sjtuCampus', label: 'Visitar o centro de computação da Jiao Tong' },
      { id: 'bolsaDados', label: 'Conhecer a Shanghai Data Exchange' }
    ],
    museu: [
      { id: 'museuTuring', label: 'Ver o retrato de Turing em pixels' },
      { id: 'museuComputadores', label: 'Ver os computadores de 1980' },
      { id: 'roboPalco', label: 'Falar com o robô do show' },
      { id: 'roboFourier', label: 'Conhecer o humanoide da Fourier' }
    ],
    trem: [{ id: 'tremWarp', label: 'Pegar o trem-bala para Pequim' }],
    pequim: [{ id: 'pequimDoor', label: 'Chegar ao Grande Salão do Povo' }],
    campus: [{ id: 'campusDoor', label: 'Visitar o campus universitário' }],
    baai: [
      { id: 'baaiArranjo', label: 'Entender o arranjo da Academia de IA' },
      { id: 'baaiFlagOS', label: 'Ver a oferta técnica ao mundo (FlagOS)' }
    ],
    seminario: [{ id: 'seminarioDoor', label: 'Sentar-se ao seminário Brasil–China' }],
    hotel: [{ id: 'hotelDoor', label: 'Escrever as notas finais no hotel' }]
  };

  // Álbum: cada foto vira um colecionável obtido ao vê-la em diálogo.
  var ALBUM_ORDER = ['unitree', 'huawei', 'supernos', 'ringue', 'turing', 'computadores', 'show', 'fourier', 'bolsaDados'];

  // ============================================================
  // Fichas — telas de dados no estilo dos RPGs 2D.
  //
  // Os textos do relatório são densos em números; lidos fala a fala,
  // o jogador se perde. A ficha reorganiza os MESMOS dados em forma de
  // tabela escaneável. Cada valor em `dados` é extraído literalmente
  // das falas de `DLG` — nada é inventado.
  //
  // `para` é o conjunto EXATO de ids de diálogo da conversa a que a
  // ficha pertence. Casar pelo conjunto (e não pelo "primeiro id")
  // evita colisões: ids como `painelZumbi` e `chaHuawei` são
  // reutilizados por conversas diferentes.
  // ============================================================
  var FICHAS = {
    ringue: {
      para: ['ringue'],
      titulo: 'Ringue de humanoides',
      local: 'Pavilhão da WAIC · Xangai',
      foto: 'ringue',
      dados: [
        ['Robôs industriais instalados (mundo, 2024)', '542 mil'],
        ['Humanoides, no mesmo período', '~18 mil'],
        ['Humanoides que operam em ambiente real', '~10%'],
        ['Fatia chinesa do volume mundial', '~90%']
      ],
      resumo: 'A imagem que circula é o combate no ringue; o mercado real ainda ' +
        'está no braço parafusado ao chão de fábrica. É aposta para a próxima década.'
    },
    auditorio: {
      para: ['auditorio', 'painelCusto', 'painelZumbi'],
      titulo: 'Auditório paralelo',
      local: 'WAIC · Xangai',
      dados: [
        ['Painéis assistidos', 'custo, memória e hardware'],
        ['Queda de preço ao sair processador novo', '~80%'],
        ['Custo de conformidade', 'vem ANTES da operação'],
        ['Por que os “projetos zumbis” morrem', 'ausência do líder de negócio']
      ],
      resumo: 'Conversa entre empresários chineses, sem plateia internacional. ' +
        'O que se diz aqui é margem e custo — a outra camada da mesma indústria.'
    },
    waic: {
      para: ['waicEntrada', 'waicPalco'],
      titulo: 'WAIC — World AI Conference',
      local: 'Xangai',
      dados: [
        ['1ª presença de Xi Jinping', '2026'],
        ['Nasce a WAICO (cooperação em IA)', '2026'],
        ['Empresas presentes', 'mais de mil'],
        ['Países com delegação', 'mais de cem'],
        ['Origem do plano nacional de IA', 'julho de 2017']
      ],
      resumo: 'De feira de novidades a instrumento de Estado: a WAIC é a vitrine ' +
        'do posicionamento da China como segundo polo global de IA.'
    },
    minhang: {
      para: ['minhangForum', 'minhangCadeia'],
      // os números do distrito também vêm da fala do guia local (NPC)
      fontes: ['minhangForum', 'minhangCadeia', 'minhangNumeros'],
      titulo: 'Distrito de Minhang',
      local: 'Xangai',
      dados: [
        ['População', '2,7 milhões'],
        ['PIB', '> 400 bilhões de yuans'],
        ['Área', '373 km²'],
        ['Laboratórios nacionais', '14'],
        ['PIB investido em P&D', '8%'],
        ['Cenários de aplicação industrial', '40']
      ],
      resumo: 'Pequim define, Xangai transforma, Minhang articula. É assim que ' +
        'uma prioridade nacional vira missão local — a competição é o motor.'
    },
    chade: {
      para: ['chaUmaCoisaSo', 'chaHuawei'],
      titulo: 'Casa de chá',
      local: 'Xangai',
      dados: [
        ['“A gente faz uma coisa só”', 'sensores, câmeras e chips'],
        ['Padrão nacional de interoperabilidade', 'OPC UA'],
        ['Investimento CN em “nova energia” (2009–23)', '≥ US$ 230 bi']
      ],
      resumo: 'Onde se via um catálogo, a executiva via um só negócio decomposto. ' +
        'A conversa com estrangeiros começa por confiança, não por venda.'
    },
    regulacao: {
      para: ['regulacao'],
      titulo: 'Regulação por camadas',
      local: 'Grande Salão do Povo · Pequim',
      dados: [
        ['Rotulagem obrigatória de conteúdo por IA', 'desde set/2025'],
        ['Serviços de IA generativa registrados', '796 (até fev/2026)'],
        ['Algoritmos de síntese profunda', '+2.800'],
        ['Medidas para Interação Antropomórfica', 'em vigor 15/07/2026'],
        ['Setor de humanos digitais afetado', '4,1 bi de yuans · +85%/ano']
      ],
      resumo: 'A China não tem lei geral de IA: regula por camadas, protegendo a ' +
        'estabilidade da informação. É hoje a jurisdição mais restritiva sobre IA afetiva.'
    },
    grandeSalao: {
      para: ['grandeSalao'],
      titulo: 'Grande Salão do Povo',
      local: 'Pequim',
      dados: [
        ['Menções a IA no 15º Plano Quinquenal', '52 · quatro vezes o ciclo anterior'],
        ['Meta de integração da IA à economia', '90% até 2030'],
        ['Investimento em data centers (5 anos)', '~2 trilhões de yuans'],
        ['Meta de tecnologia local', '≥ 80%']
      ],
      resumo: 'Se Xangai é a vitrine, Pequim é o centro: o lugar onde o Estado ' +
        'escolhe o setor. A aposta é resiliência — capacidade de substituição.'
    },
    campus: {
      para: ['campusPlano'],
      titulo: 'IA + Educação',
      local: 'Campus universitário · Pequim',
      dados: [
        ['Anúncio do plano', 'abril de 2026'],
        ['Currículo obrigatório de IA', 'a partir dos 6 anos'],
        ['Piso anual de aula de IA', '8 horas (diretrizes de maio de 2025)'],
        ['Piso anual em Hangzhou', '10 horas'],
        ['Formação de professores até 2028', '120 horas'],
        ['Avaliação padronizada de IA', 'nenhuma até 2030']
      ],
      resumo: 'Três agendas: formar quem constrói, quem trabalha e quem convive ' +
        'com a IA. A terceira é a que mais escorre — e a menos financiada.'
    },
    trem: {
      para: ['tremPainel'],
      titulo: 'A bordo do trem-bala',
      local: 'Xangai → Pequim',
      dados: [
        ['Fábricas com 5G privado', '+4 mil, em 41 setores'],
        ['Capacidade renovável adicionada (2024)', '373 GW'],
        ['Latência do 5G industrial', '< 1 milissegundo']
      ],
      resumo: 'Energia e conectividade nem entram na lista de riscos de quem ' +
        'opera aqui. Onde em outros lugares é decisão, aqui é pressuposto.'
    },
    stic: {
      para: ['sticIntro'],
      fontes: ['sticIntro', 'sticNumeros'],
      titulo: 'STIC — Centro de Inovação Tecnológica',
      local: 'Minhang · Xangai',
      dados: [
        ['Fundação', 'abril de 1988'],
        ['Incubadoras na China então', '118'],
        ['Incubadoras hoje', '500+'],
        ['Avaliadas anualmente pelo STIC', '345'],
        ['Empresas certificadas em 1988', '5.433'],
        ['Empresas certificadas em 2025', '24 mil'],
        ['Programa com Brasil (desde 2021)', 'Brazil Acceleration Camp']
      ],
      resumo: 'Primeira parada de empresas em escala nacional. A "pirâmide de ' +
        'capital": 91% recebem até 5M yuans; 8%, até 50M; menos de 1% avança.'
    },
    sjtu: {
      para: ['sjtuCampus'],
      fontes: ['sjtuCampus', 'sjtuGoodhart'],
      titulo: 'Shanghai Jiao Tong University',
      local: 'Xangai',
      dados: [
        ['Estudantes e professores', '50 mil'],
        ['Poder de computação (Ascend)', '633 petaflops'],
        ['Disciplinas com assistentes de IA', '229'],
        ['Lei de Goodhart', 'quando medida vira meta, deixa de ser boa medida']
      ],
      resumo: 'Infraestrutura pública de computação como bem comum. Desafio: ' +
        'calibrar métricas quantitativas sem deixar a pesquisa ser distorcida.'
    },
    bolsaDados: {
      para: ['bolsaDados'],
      fontes: ['bolsaDados', 'bolsaNumeros'],
      titulo: 'Shanghai Data Exchange',
      local: 'Xangai',
      foto: 'bolsaDados',
      dados: [
        ['Produtos em pregão', '2.700+'],
        ['Pilares regulatórios', 'PIPL (China), GDPR (Europa), LGPD (Brasil), EUA'],
        ['Volume anual hoje', '~1 bilhão de yuans'],
        ['Projeção para 2030', '500 bilhões de yuans'],
        ['Taxa paga por quem vende', '2,5% do valor negociado'],
        ['Taxa paga por quem compra', '9.980 yuans fixos (~R$ 7,5 mil)']
      ],
      resumo: 'O dado virou mercadoria, mas regulado como bem estratégico. Xi ' +
        'Jinping em 2017, 2021 e 2022: dado é fator de produção e segurança.'
    },
    muro: {
      para: ['muroStack'],
      fontes: ['muroStack', 'muroModelos'],
      titulo: 'O muro por dentro',
      local: 'Chegada a Xangai',
      dados: [
        ['Stack trocado antes de embarcar', 'VPN, WeChat, Alipay, Amap, Didi, Meituan'],
        ['Grande Firewall (Projeto Escudo Dourado)', 'desde 1998'],
        ['Segunda função, menos comentada', 'mercado cativo para Baidu, Tencent e Alibaba'],
        ['O que os modelos recusam discutir', 'Praça da Paz Celestial, 1989'],
        ['Recusa a pedidos críticos (10 modelos comerciais)', '34% × 14%']
      ],
      resumo: 'A censura é a função declarada; o mercado protegido é a função ' +
        'econômica. Todo modelo carrega restrições — o que muda é a origem delas.'
    },
    motor: {
      para: ['motorImobiliario'],
      titulo: 'O motor que perdeu força',
      local: 'Xangai → Pequim',
      dados: [
        ['Investimento em propriedades (2025)', 'queda de 17,2%'],
        ['Imóveis vazios ou não vendidos', 'cerca de 80 milhões'],
        ['Depósitos das famílias (set/2025)', '~165 trilhões de yuans'],
        ['Equivalente, em PIB do país', '122%'],
        ['Utilização das fábricas de polissilício', 'abaixo de 40%']
      ],
      resumo: 'O crédito dirigido que ergueu o imobiliário não parou quando ele ' +
        'caiu: mudou de alvo. O excesso de capacidade migrou junto.'
    },
    baai: {
      para: ['baaiArranjo'],
      fontes: ['baaiEntrada', 'baaiArranjo', 'baaiEtapas', 'baaiFlagOS',
        'baaiSemente', 'baaiEquipe', 'baaiEmbedding'],
      titulo: 'BAAI — Academia de IA de Pequim',
      local: 'Pequim',
      dados: [
        ['Fundação', 'novembro de 2018'],
        ['Fundadores acadêmicos', 'Tsinghua, Univ. de Pequim, Academia Chinesa de Ciências'],
        ['Fundadores empresariais', 'Baidu, Alibaba, Tencent, ByteDance, Xiaomi'],
        ['Caminho até a IA geral', 'linguagem → multimodal → mundo → físico'],
        ['Camada que roda em chips de fabricantes distintos', 'FlagOS, padrão na UIT'],
        ['Equipe', 'idade média de trinta anos; sessenta por cento com doutorado'],
        ['Currículos no estudo da Nature', 'quase 160 mil']
      ],
      resumo: 'O vértice que falta entre universidade e empresa: pesquisa de ' +
        'escala industrial sem prazo de produto — com as rivais como fundadoras.'
    },
    seminario: {
      para: ['seminarioMesas', 'seminarioOferta'],
      fontes: ['seminarioMesas', 'seminarioOferta', 'seminarioHuayu',
        'seminarioTresVias', 'seminarioModelo'],
      titulo: 'Seminário Brasil–China',
      local: 'Pequim',
      dados: [
        ['Objetivo declarado da sessão', 'aumentar a voz da China no cenário global'],
        ['O que a oferta cobre', 'chips, computação, dados que ficam e formação'],
        ['Rótulo comercial', '“IA soberana”'],
        ['Públicos da formação', 'quem governa, empreende, trabalha e a população'],
        ['Poder de discurso', 'huàyǔquán'],
        ['Acordos da plataforma de identidade indiana', '29']
      ],
      resumo: 'A oferta cobre o problema inteiro — e é aí que está a força dela. ' +
        'Adotar uma tecnologia é herdar as decisões de quem a projetou.'
    },

    // ---------- v8.6.1: as cinco teses novas do relatório ----------
    // Todas penduradas em conversas que já existiam, sem capítulo nem
    // mapa novo — o que entra aqui é profundidade opcional.
    maoMercado: {
      para: ['npcVendedor', 'cedulaMao'],
      titulo: 'Mao na cédula, Mercado na rua',
      local: 'Rua de Xangai',
      dados: [
        ['República Popular fundada em', '1949'],
        ['Grande Salto Adiante', '1958–1962'],
        ['Revolução Cultural', '1966–1976'],
        ['Documento que fixou a avaliação de Mao', 'junho de 1981'],
        ['A fórmula de Deng', '70% de acerto, 30% de erro'],
        ['Empresas privadas no PIB', 'cerca de 60%'],
        ['Empresas privadas no emprego urbano', '80%'],
        ['Setor privado nas cem maiores listadas', 'pouco mais de um terço do valor de mercado']
      ],
      resumo: 'O fundador segue na cédula porque removê-lo tiraria o tapete de ' +
        'quem governa. O símbolo permanece; o modelo econômico dele, não.'
    },
    metodo: {
      para: ['minhangNumeros', 'dengMetodo'],
      titulo: 'O método e seus limites',
      local: 'Fórum de Minhang · Xangai',
      dados: [
        ['Início da reforma', 'dezembro de 1978'],
        ['Primeira zona econômica especial', 'Shenzhen, 1980'],
        ['A imagem do método', 'atravessar o rio tateando as pedras'],
        ['De quem veio', 'Chen Yun — popularizada por Deng em 1984'],
        ['Carta dos quatro cientistas', '1986; programa autorizado em dois dias'],
        ['Proposta do carro elétrico (Wan Gang)', '2000'],
        ['Carros novos elétricos ou híbridos de tomada', 'mais de 60% em 2026']
      ],
      resumo: 'Testar num perímetro, avaliar, generalizar o que funcionou. ' +
        'Minhang não aplica o método: Minhang é o método, ainda em operação.'
    },
    custoMenos: {
      para: ['custoMenos'],
      titulo: 'Chegar perto gastando menos',
      local: 'Auditório paralelo · Xangai',
      dados: [
        ['Kimi K3 no índice da Artificial Analysis', '57,1 pontos'],
        ['Referências no mesmo índice', 'Claude Fable 5: 59,9 · GPT-5.6: 58,9'],
        ['Distância entre o melhor americano e o melhor chinês', '2,7%'],
        ['Investimento privado em IA — China', 'US$ 12,4 bilhões'],
        ['Investimento privado em IA — EUA', 'US$ 285,9 bilhões'],
        ['Programa público de data centers', '~2 trilhões de yuans em cinco anos'],
        ['Meta de tecnologia local nesses data centers', 'ao menos 80%']
      ],
      resumo: 'A razão de 23 vezes só existe porque a conta ignora o dinheiro ' +
        'público. A assimetria é menor do que parece — e continua existindo.'
    },
    placas: {
      para: ['placasCarros'],
      titulo: 'O que as placas explicam',
      local: 'Avenida · Xangai',
      dados: [
        ['Placa verde', 'nova energia — gratuita, em uma ou duas semanas'],
        ['Placa azul em Xangai', 'leilão de 90 a 110 mil yuans (~R$ 82 mil)'],
        ['Taxa de sucesso no leilão', 'em torno de 5%'],
        ['Placa azul em Pequim', 'sorteio, com chance abaixo de 0,2%'],
        ['O que o Estado encareceu', 'o direito de rodar com motor a combustão']
      ],
      resumo: 'A política industrial não proibiu nada: mexeu no preço da licença. ' +
        'O resultado se lê na cor da placa de cada carro que passa.'
    },
    washington: {
      para: ['washington'],
      titulo: 'Um modelo que não dá para proibir',
      local: 'Seminário Brasil–China · Pequim',
      dados: [
        ['Investigação conjunta na Câmara americana', 'abril de 2026'],
        ['Cartas enviadas em julho', 'Airbnb e Anysphere (dona do Cursor)'],
        ['Risco 1', 'censura embutida'],
        ['Risco 2', 'segurança: dados sensíveis e código com falhas'],
        ['Risco 3', 'capacidade destilada e devolvida sem travas'],
        ['Risco 4', 'dumping'],
        ['Por que a proibição não pega', 'código publicado é tratado como discurso'],
        ['Instrumento que sobra', 'a compra pública']
      ],
      resumo: 'O arquivo já está em milhares de máquinas. Sem poder proibir, ' +
        'resta encarecer a escolha por atrito — auditoria, exigência, papel.'
    }
  };

  // Casa uma conversa (conjunto de ids) com a ficha correspondente,
  // pelo conjunto EXATO de ids — não pelo primeiro.
  function fichaFor(ids) {
    if (!Array.isArray(ids)) ids = [ids];
    var chave = ids.slice().sort().join('|');
    for (var k in FICHAS) {
      if (FICHAS[k].para.slice().sort().join('|') === chave) return { id: k, ficha: FICHAS[k] };
    }
    return null;
  }

  // ============================================================
  // Fatiador de diálogos
  // Os textos do relatório são longos demais para uma caixa
  // pequena de RPG. Em vez de reescrevê-los (o que arriscaria
  // perder informação), quebramos cada página em "beats" curtos
  // nos limites naturais de sentença. O conteúdo é idêntico —
  // só o ritmo de leitura muda.
  // ============================================================
  // SOFT = alvo de empacotamento; HARD = teto absoluto de uma caixa.
  // A folga entre os dois evita cortar sentenças no meio só porque
  // passaram alguns caracteres do alvo.
  var SOFT_BEAT = 92;
  var HARD_BEAT = 128;

  function isUpper(ch) {
    return !!ch && ch !== ch.toLowerCase() && ch === ch.toUpperCase();
  }

  // Quebra em sentenças sem usar lookbehind (compatibilidade ampla).
  function sentences(text) {
    var out = [], start = 0, i, j, next;
    for (i = 0; i < text.length; i++) {
      if ('.!?…'.indexOf(text[i]) < 0) continue;
      j = i + 1;
      while (j < text.length && '”"’)'.indexOf(text[j]) >= 0) j++;
      if (j >= text.length) break;
      if (text[j] !== ' ') continue;
      next = text[j + 1] || '';
      // só corta se o que vem depois parece início de frase
      if (!(isUpper(next) || '“"—'.indexOf(next) >= 0)) continue;
      out.push(text.slice(start, j).trim());
      start = j + 1;
      i = j;
    }
    if (start < text.length) out.push(text.slice(start).trim());
    return out.filter(Boolean);
  }

  // Divide uma sentença longa demais em pedaços menores, preferindo
  // limites de oração (travessão, ponto-e-vírgula, dois-pontos, vírgula).
  // Escolhe o separador mais próximo do MEIO da frase, não o mais à
  // direita: cortar no último ponto possível deixaria uma caixa cheia
  // seguida de um fragmento solto de três palavras.
  function splitLong(s) {
    if (s.length <= HARD_BEAT) return [s];
    var seps = [' — ', '; ', ': ', ', '], k, idx, best = -1, bestLen = 0;
    var alvo = s.length / 2, melhor = Infinity, score;
    for (k = 0; k < seps.length; k++) {
      idx = -1;
      while ((idx = s.indexOf(seps[k], idx + 1)) >= 0) {
        if (idx + seps[k].length > HARD_BEAT) break;  // 1º pedaço estouraria
        if (idx < HARD_BEAT * 0.3) continue;          // corte cedo demais
        score = Math.abs(idx - alvo);
        if (score < melhor) { melhor = score; best = idx; bestLen = seps[k].length; }
      }
    }
    if (best > 0)
      return [s.slice(0, best + bestLen).trim()].concat(splitLong(s.slice(best + bestLen).trim()));

    // sem limite de oração: quebra por palavras
    var words = s.split(' '), line = '', outw = [];
    words.forEach(function (w) {
      if (line && (line + ' ' + w).length > HARD_BEAT) { outw.push(line); line = w; }
      else line = line ? line + ' ' + w : w;
    });
    if (line) outw.push(line);
    return outw;
  }

  // Empacota sentenças em caixas curtas, juntando as vizinhas curtas
  // até o alvo e evitando deixar um fragmento órfão no fim.
  function beatsOf(text) {
    var out = [], buf = '';
    sentences(text).forEach(function (s) {
      splitLong(s).forEach(function (piece) {
        if (buf && (buf + ' ' + piece).length > SOFT_BEAT) { out.push(buf); buf = piece; }
        else buf = buf ? buf + ' ' + piece : piece;
      });
    });
    if (buf) out.push(buf);
    // costura o último pedaço se ele ficou curto demais para valer uma caixa
    if (out.length > 1) {
      var last = out[out.length - 1], prev = out[out.length - 2];
      if (last.length < 36 && (prev + ' ' + last).length <= HARD_BEAT)
        out.splice(out.length - 2, 2, prev + ' ' + last);
    }
    return out.length ? out : [text];
  }

  // O relatório completo em texto vive num site irmão. Só a introdução
  // oferece o caminho de volta a ele: é onde o jogador ainda está
  // decidindo como quer consumir esta viagem. Depois disso o jogo não
  // volta a interromper — quem quiser o texto acha na tela de título.
  var SITE_DOC = 'https://cintra-missao-china.netlify.app/';
  var DLG_LINK = {
    intro: { href: SITE_DOC, label: '📖 Prefiro ler o relatório completo' }
  };

  // ============================================================
  // Âncoras das teses do relatório (v8.6.1 — 28 teses).
  //
  // O `titulo` NÃO é decorativo: o smoke test lê missao-china-2026.html
  // e falha se a âncora sumir OU se ela passar a apontar para outra
  // tese. Isso não é hipótese, é rotina — já aconteceu duas vezes:
  //
  //   6.5.8 → 7.5.5   quatro teses novas no meio; #t6 deixou de ser
  //                   "Como fazer uma megalópole funcionar" e virou
  //                   "O terceiro vértice".
  //   7.5.5 → 8.6.1   cinco teses novas no meio (t2, t3, t13, t19, t26);
  //                   22 das 23 âncoras mudaram de dono. A tese da bolsa
  //                   de dados andou de #t13 para #t16, e a âncora #t13
  //                   passou a pertencer a uma tese que nem existia.
  //
  // Nos dois casos os links continuariam funcionando — abrindo o
  // relatório, sem erro nenhum, na tese errada. Por isso a tabela é
  // conferida por teste em vez de revisada no olho.
  //
  // A ordem aqui espelha a do relatório, de t1 a t28, para que ler a
  // tabela seja ler o sumário.
  //
  // Ao receber uma versão nova do relatório: rode `node test/smoke.js`
  // ANTES de qualquer outra coisa. Ele diz exatamente o que se moveu.
  // ============================================================
  var TESES = {
    quatroChaves:    { anchor: 't1',  titulo: 'Quatro chaves para entender a China' },
    maoMercado:      { anchor: 't2',  titulo: 'Mao na cédula, Mercado na rua' },
    metodo:          { anchor: 't3',  titulo: 'O método e seus limites' },
    waic:            { anchor: 't4',  titulo: 'Quando um evento sinaliza uma mudança estrutural' },
    minhang:         { anchor: 't5',  titulo: 'Como uma prioridade nacional chega até a fábrica' },
    stic:            { anchor: 't6',  titulo: 'Da diretriz nacional à inovação empresarial' },
    universidade:    { anchor: 't7',  titulo: 'A universidade como infraestrutura de Estado' },
    terceiroVertice: { anchor: 't8',  titulo: 'O terceiro vértice: uma instituição entre a universidade e a empresa' },
    megalopole:      { anchor: 't9',  titulo: 'Como fazer uma megalópole funcionar' },
    motor:           { anchor: 't10', titulo: 'O motor que perdeu força' },
    muro:            { anchor: 't11', titulo: 'O muro por dentro: internet, apps e os limites da expressão' },
    ecossistemas:    { anchor: 't12', titulo: 'A disputa se dá entre ecossistemas, não entre modelos isolados' },
    custoMenos:      { anchor: 't13', titulo: 'Como eles chegaram tão perto gastando tão menos' },
    feira:           { anchor: 't14', titulo: 'O que a China mostra: do servidor ao humanoide' },
    empresarios:     { anchor: 't15', titulo: 'Sobre o que os empresários chineses conversam: custo, escala e dados sensíveis' },
    bolsaDados:      { anchor: 't16', titulo: 'O dado vira mercadoria: a bolsa de dados de Xangai' },
    deFora:          { anchor: 't17', titulo: 'Vendo a China de fora: como se compete' },
    copia:           { anchor: 't18', titulo: 'Da cópia à fábrica, da fábrica à patente' },
    placas:          { anchor: 't19', titulo: 'O que as placas dos carros explicam' },
    oferta:          { anchor: 't20', titulo: 'O que a China oferece ao mundo' },
    edtechs:         { anchor: 't21', titulo: 'EdTechs: a China que se reinventa sob pressão' },
    robosAfeto:      { anchor: 't22', titulo: 'Robôs e afeto' },
    confianca:       { anchor: 't23', titulo: 'A engenharia de confiança: crédito social e a economia de dados' },
    condicoes:       { anchor: 't24', titulo: 'O que cada país tem antes de escolher' },
    estado:          { anchor: 't25', titulo: 'Três teorias sobre o papel do Estado' },
    washington:      { anchor: 't26', titulo: 'O que Washington faz com um modelo que não pode proibir' },
    formacao:        { anchor: 't27', titulo: 'Formando quem constrói, quem trabalha e quem convive com a IA' },
    brasil:          { anchor: 't28', titulo: 'O lugar do Brasil: soberania como preservação de escolhas' }
  };

  // Qual tese do relatório originou cada capítulo do jogo.
  var CHAPTER_TESE = {
    aeroporto: 'muro',        waic: 'waic',           minhang: 'minhang',
    pavilhao: 'feira',        auditorio: 'empresarios', chade: 'deFora',
    jiaotong: 'universidade', museu: 'robosAfeto',    trem: 'condicoes',
    pequim: 'estado',         campus: 'formacao',     baai: 'terceiroVertice',
    seminario: 'oferta',      hotel: 'brasil'
  };

  // Idem para as fichas — a ficha é o ponto natural de "quero a íntegra".
  var FICHA_TESE = {
    ringue: 'feira',        auditorio: 'empresarios', waic: 'waic',
    minhang: 'minhang',     chade: 'deFora',          regulacao: 'estado',
    grandeSalao: 'estado',  campus: 'formacao',       trem: 'condicoes',
    stic: 'stic',           sjtu: 'universidade',     bolsaDados: 'bolsaDados',
    muro: 'muro',           motor: 'motor',           baai: 'terceiroVertice',
    seminario: 'oferta',
    // v8.6.1
    maoMercado: 'maoMercado', metodo: 'metodo',       custoMenos: 'custoMenos',
    placas: 'placas',         washington: 'washington'
  };

  // Monta o link para uma tese. Devolve null para chave desconhecida,
  // para que a interface simplesmente não mostre o link em vez de
  // gerar uma URL quebrada.
  function tese(chave) {
    var t = TESES[chave];
    return t ? { href: SITE_DOC + '#' + t.anchor, titulo: t.titulo } : null;
  }
  function teseDoCapitulo(id) { return tese(CHAPTER_TESE[id]); }
  function teseDaFicha(id) { return tese(FICHA_TESE[id]); }

  // Quantas páginas originais entram na sequência principal.
  // O resto vira aprofundamento opcional ("Saber mais"), sempre
  // acessível — nada é descartado.
  var CORE = {
    intro: 5, waicPalco: 2, minhangForum: 3, minhangCadeia: 2,
    huaweiPainel: 2, supernos: 2, ringue: 2, painelDados: 2,
    chaShanzhai: 2, chaZeroUm: 2, regulacao: 2, comparacao: 2,
    campusTresCamadas: 3, hotel: 3, painelHardware: 2, painelCusto: 2,
    museuShow: 2, tremPainel: 2, grandeSalao: 2, campusPlano: 2,
    museuRegulacao: 2, painelZumbi: 2,
    // v7.5.5 — teses novas e diálogos que cresceram
    muroStack: 3, muroModelos: 2, bannersUnitree: 3, motorImobiliario: 3,
    waicDoisArranjos: 2, sjtuCampus: 2, criancaMuseu: 2,
    npcTrabalhador: 2, npcIdoso: 2,
    baaiEntrada: 2, baaiArranjo: 3, baaiEtapas: 2, baaiFlagOS: 3,
    baaiSemente: 2, baaiEquipe: 2, baaiEmbedding: 2,
    seminarioMesas: 1, seminarioOferta: 2, seminarioHuayu: 2,
    seminarioTresVias: 2, seminarioModelo: 2,
    // v8.6.1 — as teses novas.
    //
    // Duas delas se penduram em conversas que já existiam (o vendedor da
    // rua e o guia de Minhang). Isso só é seguro porque essas duas não
    // tinham nenhuma fala em `extra`: numa conversa COM ficha o segundo
    // botão vira "Ver a ficha" e o "Saber mais" some, então pendurar uma
    // ficha numa conversa que já guardava aprofundamento esconderia o
    // que hoje o jogador consegue ler. Foi por isso que o custo e o
    // Washington ganharam pôster próprio em vez de entrar no pôster de
    // hardware e no empresário do seminário, que têm extras.
    cedulaMao: 3, dengMetodo: 3,
    custoMenos: 3, placasCarros: 3, washington: 3
  };

  // ============================================================
  // Modo de controle: decide qual redação das falas de tutorial vale.
  //
  // 'toque'   → há botões A/B e direcional na tela (padrão: o jogo é
  //             mobile-first, e é o modo certo se ninguém disser nada).
  // 'teclado' → os controles de toque estão ocultos (css/style.css:481),
  //             então falar em "tocar no botão A" instrui sobre um botão
  //             que não está lá.
  //
  // Quem manda é o js/game.js, a partir do MESMO isTouchDevice que aplica
  // body.touch — amarrar os dois é o que garante que texto e tela nunca
  // divirjam.
  // ============================================================
  var modoControle = 'toque';

  function setControles(modo) {
    modo = (modo === 'teclado') ? 'teclado' : 'toque';
    if (modo === modoControle) return;
    modoControle = modo;
    cache = {};      // o fatiamento depende do texto: o cache não vale mais
  }
  function getControles() { return modoControle; }

  function textoDaPagina(p) {
    return (modoControle === 'teclado' && p.teclado) ? p.teclado : p.text;
  }

  // Converte um id de diálogo em { core: [beats], extra: [beats] }.
  var cache = {};
  function beatsFor(id) {
    if (cache[id]) return cache[id];
    var pages = DLG[id] || [];
    var limit = CORE[id] !== undefined ? CORE[id] : (pages.length > 3 ? 3 : pages.length);
    var core = [], extra = [];
    pages.forEach(function (page, pi) {
      var target = pi < limit ? core : extra;
      beatsOf(textoDaPagina(page)).forEach(function (t, bi) {
        var beat = { who: page.who, text: t };
        if (bi === 0 && page.foto) beat.foto = page.foto;   // foto acompanha o 1º beat
        target.push(beat);
      });
    });
    cache[id] = { core: core, extra: extra };
    return cache[id];
  }

  // Teto de falas no fluxo principal de UMA conversa (a soma dos ids
  // que um gatilho encadeia). Acima disso, o excedente vai para o
  // aprofundamento — que numa conversa com ficha vira a própria ficha.
  // Aplicado na conversa montada, não no id isolado: assim reduzir uma
  // conversa longa não trunca outra que reutiliza o mesmo id de diálogo.
  var MAX_FALAS = 5;

  // Monta a conversa inteira a partir dos ids: concatena os beats,
  // aplica o teto e anexa a ficha, se houver.
  function conversation(ids) {
    if (!Array.isArray(ids)) ids = [ids];
    var core = [], extra = [], link = null;
    ids.forEach(function (id) {
      var b = beatsFor(id);
      core = core.concat(b.core);
      extra = extra.concat(b.extra);
      if (!link && DLG_LINK[id]) link = DLG_LINK[id];
    });
    if (core.length > MAX_FALAS) {
      extra = core.slice(MAX_FALAS).concat(extra);
      core = core.slice(0, MAX_FALAS);
    }
    return { core: core, extra: extra, ficha: fichaFor(ids), link: link };
  }

  window.DATA = {
    PHOTOS: PHOTOS, CHAPTERS: CHAPTERS, DLG: DLG,
    TASKS: TASKS, ALBUM_ORDER: ALBUM_ORDER, FICHAS: FICHAS,
    SPEAKER_FACE: SPEAKER_FACE, FACELESS: FACELESS,
    TESES: TESES, CHAPTER_TESE: CHAPTER_TESE, FICHA_TESE: FICHA_TESE,
    tese: tese, teseDoCapitulo: teseDoCapitulo, teseDaFicha: teseDaFicha,
    setControles: setControles, getControles: getControles,
    textoDaPagina: textoDaPagina,
    beatsFor: beatsFor, beatsOf: beatsOf,
    conversation: conversation, fichaFor: fichaFor,
    speakerKind: speakerKind, speakerFace: function (who) { return SPEAKER_FACE[who] || null; }
  };
})();
