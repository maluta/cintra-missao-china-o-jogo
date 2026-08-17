/* ============================================================
 * maps.js — Construção dos mapas (grades de tiles + objetos)
 * Mapas: xangai, pequim (overworld) + pavilhao, museu (interiores)
 * ============================================================ */
(function () {
  'use strict';

  // Tiles sólidos (bloqueiam movimento). 'door' é sólido a menos que
  // exista um warp na mesma posição — o warp tem prioridade.
  var SOLID = {
    water: 1, tree: 1, pine: 1, bush: 1, hedge: 1, rock: 1, fence: 1,
    sign: 1, bench: 1, lantern: 1, monument: 1,
    roofTR: 1, roofBR: 1, roofTB: 1, roofBB: 1, roofTG: 1, roofBG: 1,
    roofTY: 1, roofBY: 1, roofTP: 1, roofBP: 1, roofTK: 1, roofBK: 1,
    wall: 1, wallB: 1, window: 1, windowB: 1, door: 1, doorB: 1,
    pillar: 1, gate: 1, wallI: 1, exhibit: 1, screen: 1, server: 1,
    booth: 1, ringT: 1, table: 1, plant: 1, counter: 1
  };

  // ============================================================
  // Categorias de tile para o minimapa.
  //
  // Amostrar a cor média do sprite não funciona: todo tile começa com
  // um p.rect() de fundo, então árvore/arbusto são pintados SOBRE grama
  // e a média fica indistinguível dela (distância RGB 17–27). No modo
  // Game Boy é pior — floorB e wallB dão exatamente a mesma cor.
  //
  // A tabela abaixo só precisa listar as exceções: o que não estiver
  // aqui cai na regra de `kindOf` — sólido vira 'wall', o resto 'floor'.
  // Assim um tile novo já entra no minimapa com o sinal certo.
  // ============================================================
  var KIND = {
    grass: 'ground', grass2: 'ground', flower: 'ground',
    path: 'road', plaza: 'road', road: 'road', tarmac: 'road',
    runway: 'road', track: 'road', platform: 'road',
    water: 'water',
    tree: 'veg', pine: 'veg', bush: 'veg', hedge: 'veg', rock: 'veg',
    door: 'door', doorB: 'door', gate: 'door',
    floor: 'floor', floorB: 'floor', carpet: 'floor'
  };

  // Categorias por onde se anda — usado pelos testes de contraste.
  var WALKABLE_KIND = { ground: 1, road: 1, floor: 1, door: 1 };

  function kindOf(t) {
    return KIND[t] || (SOLID[t] ? 'wall' : 'floor');
  }

  function mkGrid(w, h, fill) {
    var g = [];
    for (var y = 0; y < h; y++) {
      var row = [];
      for (var x = 0; x < w; x++) row.push(fill);
      g.push(row);
    }
    return g;
  }
  function fill(g, x, y, w, h, t) {
    for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++)
      if (g[j] && g[j][i] !== undefined) g[j][i] = t;
  }
  function set(g, x, y, t) { if (g[y] && g[y][x] !== undefined) g[y][x] = t; }

  // Prédio: 2 linhas de telhado, paredes com janelas, porta na base.
  function building(g, x, y, w, h, roofT, roofB, wall, win, door, doorX) {
    var i, j;
    for (i = 0; i < w; i++) { set(g, x + i, y, roofT); set(g, x + i, y + 1, roofB); }
    for (j = y + 2; j < y + h; j++) {
      for (i = 0; i < w; i++) {
        var gx = x + i;
        if (j === y + h - 1 && gx === doorX) { set(g, gx, j, door); continue; }
        if (i === 0 || i === w - 1) { set(g, gx, j, wall); continue; }
        set(g, gx, j, (i % 3 === 2 && j < y + h - 1) ? win : wall);
      }
    }
  }

  function scatter(g, tiles, n, seed, avoid) {
    var placed = 0, tries = 0;
    while (placed < n && tries < n * 60) {
      tries++;
      var x = (seed * 7 + tries * 13 + 5) % g[0].length;
      var y = (seed * 3 + tries * 29 + 7) % g.length;
      if (avoid(x, y)) continue;
      if (g[y][x] !== 'grass' && g[y][x] !== 'grass2') continue;
      g[y][x] = tiles[(seed + tries) % tiles.length];
      placed++;
    }
  }

  // ============================================================
  // XANGAI (52 × 36)
  // ============================================================
  function buildXangai() {
    var W = 52, H = 36;
    var g = mkGrid(W, H, 'grass');
    var x, y;

    // gramado variado
    for (y = 0; y < H; y++) for (x = 0; x < W; x++)
      if ((x * 7 + y * 13) % 5 === 0) g[y][x] = 'grass2';

    // ruas
    fill(g, 1, 15, 50, 2, 'road');
    fill(g, 25, 1, 2, 33, 'road');
    fill(g, 1, 30, 50, 2, 'road');

    // --- aeroporto (noroeste) ---
    fill(g, 2, 2, 11, 8, 'tarmac');
    fill(g, 2, 7, 11, 2, 'runway');
    building(g, 7, 3, 6, 4, 'roofTB', 'roofBB', 'wallB', 'windowB', 'doorB', 9);
    fill(g, 9, 10, 2, 5, 'path'); // ligação à rua
    // placa na fileira de baixo da fachada: a de cima é cercada de parede
    // por todos os lados e o jogador nunca conseguiria encostar nela
    set(g, 11, 6, 'sign');

    // --- WAIC (centro-norte) ---
    building(g, 18, 3, 14, 7, 'roofTK', 'roofBK', 'wallB', 'windowB', 'doorB', 24);
    fill(g, 20, 10, 10, 4, 'plaza');
    fill(g, 24, 10, 2, 5, 'plaza');
    set(g, 20, 11, 'sign');   // painel "dois arranjos": WAICO e Pax Silica

    // --- Fórum de Minhang (nordeste) ---
    building(g, 34, 3, 9, 6, 'roofTB', 'roofBB', 'wallB', 'windowB', 'doorB', 38);
    fill(g, 37, 9, 3, 5, 'path');

    // --- Museu (nordeste, canto) ---
    building(g, 44, 2, 7, 6, 'roofTY', 'roofBY', 'wall', 'window', 'door', 47);
    fill(g, 46, 8, 3, 6, 'path');

    // --- Pavilhão de exposições (centro-sul) ---
    building(g, 19, 22, 12, 7, 'roofTP', 'roofBP', 'wallB', 'windowB', 'doorB', 24);
    fill(g, 24, 29, 2, 1, 'path');

    // --- Auditório (sudoeste) ---
    building(g, 5, 22, 9, 7, 'roofTG', 'roofBG', 'wall', 'window', 'door', 9);
    set(g, 6, 21, 'sign'); set(g, 12, 21, 'sign');

    // --- Casa de chá (sudeste) ---
    building(g, 38, 22, 9, 7, 'roofTR', 'roofBR', 'wall', 'window', 'door', 42);
    set(g, 37, 21, 'sign');
    set(g, 39, 20, 'table'); set(g, 43, 20, 'table');

    // --- praça central ---
    fill(g, 19, 17, 6, 4, 'plaza');
    set(g, 20, 19, 'bench'); set(g, 23, 19, 'bench');
    set(g, 19, 17, 'lantern'); set(g, 24, 17, 'lantern');
    set(g, 21, 18, 'monument');
    set(g, 21, 19, 'flower'); set(g, 22, 18, 'flower');

    // --- lago ---
    fill(g, 14, 18, 4, 4, 'water');
    fill(g, 13, 17, 6, 1, 'hedge'); fill(g, 13, 22, 6, 1, 'hedge');
    set(g, 13, 18, 'hedge'); set(g, 13, 21, 'hedge');
    set(g, 18, 18, 'hedge'); set(g, 18, 21, 'hedge');

    // --- estação (leste) ---
    fill(g, 44, 12, 4, 6, 'platform');
    fill(g, 48, 10, 2, 10, 'track');
    building(g, 44, 9, 4, 4, 'roofTK', 'roofBK', 'wall', 'window', 'door', 45);
    set(g, 44, 13, 'sign');

    // vegetação decorativa
    scatter(g, ['tree', 'flower', 'bush'], 46, 11, function (x, y) {
      return (x >= 12 && x <= 19 && y >= 16 && y <= 23) || // lago
        (x >= 4 && x <= 14 && y <= 11) ||                    // aeroporto
        (y >= 14 && y <= 17) || (x >= 24 && x <= 27);        // ruas
    });

    // Postos DEPOIS do scatter, para nenhuma árvore sorteada ocupar o
    // lugar: o poste com os banners da Unitree, encostado na avenida, e a
    // placa do aeroporto sobre a troca de stack digital.
    set(g, 27, 18, 'sign');
    set(g, 8, 10, 'sign');
    // v8.6.1 — placa de trânsito na beira da avenida (as cores das placas
    // dos carros) e um terceiro pôster na praça do auditório (o custo de
    // chegar perto gastando menos).
    set(g, 29, 14, 'sign');
    set(g, 4, 21, 'sign');

    // borda de árvores
    for (x = 0; x < W; x++) { g[0][x] = 'tree'; g[H - 1][x] = 'tree'; }
    for (y = 0; y < H; y++) { g[y][0] = 'tree'; g[y][W - 1] = 'tree'; }

    return {
      id: 'xangai', name: 'XANGAI', song: 'shanghai', grid: g,
      start: { x: 9, y: 8, dir: 'down' },
      decors: [
        { name: 'plane', tx: 2, ty: 2, solid: { x: 2, y: 2, w: 3, h: 2 } },
        { name: 'train', tx: 44, ty: 13, solid: { x: 45, y: 13, w: 5, h: 2 } },
        { name: 'carB', tx: 30, ty: 15, solid: { x: 30, y: 15, w: 1, h: 1 } },
        { name: 'carR', tx: 33, ty: 30, solid: { x: 33, y: 30, w: 1, h: 1 } }
      ],
      npcs: [
        { id: 'guiaAeroporto', char: 'official', x: 11, y: 8, dir: 'left', dlg: 'guiaAeroporto' },
        { id: 'dweck', char: 'minister', x: 26, y: 11, dir: 'down', dlg: 'dweck' },
        { id: 'guardaWaic', char: 'guard', x: 22, y: 11, dir: 'down', dlg: 'guardaSalao' },
        { id: 'guiaMinhang', char: 'official', x: 40, y: 10, dir: 'down', dlg: ['minhangNumeros', 'dengMetodo'] },
        { id: 'guiaStic', char: 'official', x: 41, y: 11, dir: 'down', dlg: 'sticIntro', chapter: 'minhang' },
        { id: 'empresarioFx', char: 'business_fx', x: 39, y: 19, dir: 'down', dlg: 'chaShanzhai' },
        { id: 'empresarioCn', char: 'business_cn', x: 43, y: 19, dir: 'down', dlg: 'chaZeroUm' },
        { id: 'guiaMegalopole', char: 'official', x: 31, y: 17, dir: 'down', dlg: 'megalopoleFunciona' },
        { id: 'estudante', char: 'student', x: 21, y: 20, dir: 'up', dlg: 'npcEstudante' },
        { id: 'trabalhador', char: 'worker', x: 32, y: 15, dir: 'left', dlg: 'npcTrabalhador' },
        { id: 'vendedor', char: 'vendor', x: 35, y: 29, dir: 'down', dlg: ['npcVendedor', 'cedulaMao'] },
        { id: 'vendedorSim', char: 'vendor', x: 11, y: 10, dir: 'left', dlg: 'muroModelos' },
        { id: 'roboRua', char: 'robot', x: 22, y: 20, dir: 'down', dlg: 'npcRoboRua', box: { x: 19, y: 17, w: 6, h: 4 } },
        { id: 'roboCao', char: 'robotdog', x: 23, y: 18, dir: 'left', dlg: 'quadrupede', box: { x: 19, y: 17, w: 6, h: 4 } },
        { id: 'panda', char: 'panda', x: 49, y: 9, dir: 'left', dlg: 'npcPanda' }
      ],
      triggers: [
        // A introdução é um gatilho de pisada no próprio ponto de partida.
        // Ancorá-la no mundo (em vez de agendá-la solta) dá ao capítulo 1
        // um ❗ no mapa e permite reabri-la caso o jogador saia da conversa.
        { id: 'intro', x: 9, y: 8, dlg: 'intro', onStep: true, once: true, chapter: 'aeroporto' },
        { id: 'placaAeroporto', x: 11, y: 6, dlg: 'placaAeroporto' },
        { id: 'muroStack', x: 8, y: 10, dlg: 'muroStack' },
        { id: 'bannersUnitree', x: 27, y: 18, dlg: 'bannersUnitree' },
        // Placa de trânsito na beira da avenida, ao lado do carro azul.
        // O carro continua sendo decoração pura — quem explica as placas
        // é a placa, não o carro; a regra "o que não tem marcador não é
        // clicável" segue valendo para a decoração inteira.
        { id: 'placasCarros', x: 29, y: 14, dlg: 'placasCarros' },
        { id: 'waicDoisArranjos', x: 20, y: 11, dlg: 'waicDoisArranjos' },
        { id: 'waicDoor', x: 24, y: 9, dlg: ['waicEntrada', 'waicPalco'], chapter: 'waic' },
        { id: 'minhangDoor', x: 38, y: 8, dlg: ['minhangForum', 'minhangCadeia'], chapter: 'minhang' },
        { id: 'auditorioDoor', x: 9, y: 28, dlg: ['auditorio', 'painelCusto', 'painelZumbi'], chapter: 'auditorio' },
        { id: 'posterHardware', x: 6, y: 21, dlg: 'painelHardware' },
        { id: 'posterCusto', x: 4, y: 21, dlg: 'custoMenos' },
        { id: 'posterDados', x: 12, y: 21, dlg: 'painelDados' },
        { id: 'chadeDoor', x: 42, y: 28, dlg: ['chaUmaCoisaSo', 'chaHuawei'], chapter: 'chade' },
        { id: 'posterHuawei', x: 37, y: 21, dlg: 'chaHuawei' },
        { id: 'estacaoSign', x: 44, y: 13, dlg: 'estacao' }
      ],
      warps: [
        { id: 'warpMuseu', x: 47, y: 7, to: 'museu', tx: 10, ty: 13 },
        { id: 'warpJiaotong', x: 33, y: 17, to: 'jiaotong', tx: 12, ty: 13 },
        { id: 'warpPavilhao', x: 24, y: 28, to: 'pavilhao', tx: 11, ty: 15 },
        { id: 'tremWarp', x: 46, y: 15, to: 'pequim', tx: 21, ty: 26,
          requires: ['aeroporto', 'waic', 'minhang', 'pavilhao', 'auditorio', 'chade', 'jiaotong', 'museu'],
          lockedText: 'O trem para Pequim sai só no fim da etapa de Xangai. Ainda faltam paradas — confira o Diário de Bordo no botão ☰.',
          chapter: 'trem', arriveDlg: 'tremPainel', sfx: 'train' }
      ]
    };
  }

  // ============================================================
  // PEQUIM (44 × 32)
  // ============================================================
  function buildPequim() {
    var W = 44, H = 32;
    var g = mkGrid(W, H, 'grass');
    var x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++)
      if ((x * 5 + y * 11) % 6 === 0) g[y][x] = 'grass2';

    // ruas
    fill(g, 2, 15, 40, 2, 'road');
    fill(g, 21, 14, 2, 13, 'road');

    // --- Grande Salão do Povo (norte) ---
    building(g, 13, 2, 18, 7, 'roofTR', 'roofBR', 'wall', 'window', 'door', 21);
    for (x = 14; x < 30; x += 2) set(g, x, 9, 'pillar');
    fill(g, 13, 10, 18, 4, 'plaza');
    set(g, 21, 12, 'monument');
    set(g, 15, 11, 'sign'); set(g, 27, 11, 'sign');
    set(g, 13, 10, 'lantern'); set(g, 30, 10, 'lantern');
    set(g, 13, 13, 'lantern'); set(g, 30, 13, 'lantern');

    // --- campus universitário (leste) ---
    building(g, 32, 12, 10, 9, 'roofTB', 'roofBB', 'wallB', 'windowB', 'doorB', 36);
    fill(g, 33, 21, 8, 3, 'plaza');
    set(g, 33, 22, 'sign');
    set(g, 34, 21, 'tree'); set(g, 39, 21, 'tree');
    fill(g, 35, 21, 3, 3, 'plaza');

    // --- hutongs (oeste) ---
    building(g, 3, 12, 5, 4, 'roofTK', 'roofBK', 'wall', 'window', 'door', 5);
    building(g, 9, 12, 5, 4, 'roofTK', 'roofBK', 'wall', 'window', 'door', 11);
    building(g, 3, 18, 5, 4, 'roofTK', 'roofBK', 'wall', 'window', 'door', 5);

    // --- Seminário Brasil–China (noroeste) ---
    // O corredor desce pela coluna x=8, a única folga entre os dois
    // hutongs (x3-7 e x9-13), até a rua em y=15.
    building(g, 4, 3, 8, 6, 'roofTG', 'roofBG', 'wall', 'window', 'door', 7);
    fill(g, 7, 9, 2, 3, 'path');
    fill(g, 8, 12, 1, 3, 'path');
    set(g, 6, 9, 'sign');

    // --- BAAI · Academia de IA (nordeste) ---
    // O campus (x32-41, y12-20) fecha a descida pelo meio, então o
    // corredor contorna pela coluna x=42, livre de ponta a ponta.
    building(g, 33, 3, 9, 7, 'roofTY', 'roofBY', 'wallB', 'windowB', 'doorB', 37);
    fill(g, 37, 10, 6, 1, 'plaza');
    fill(g, 42, 11, 1, 5, 'path');

    // --- hotel (sudoeste) ---
    building(g, 3, 24, 8, 6, 'roofTP', 'roofBP', 'wallB', 'windowB', 'doorB', 6);
    set(g, 12, 25, 'sign');

    // --- estação de chegada (sul) ---
    fill(g, 18, 27, 8, 2, 'platform');
    fill(g, 18, 29, 8, 2, 'track');
    fill(g, 21, 25, 2, 2, 'path');

    // vegetação
    scatter(g, ['pine', 'flower', 'bush'], 30, 23, function (x, y) {
      return (y >= 14 && y <= 17) || (x >= 12 && x <= 31 && y <= 14) ||
        (x >= 30 && y >= 11 && y <= 25) ||
        // corredores dos dois locais novos: um pinheiro aqui isolaria
        // o capítulo inteiro (o smoke test reprova, mas melhor não criar)
        (x >= 32 && y <= 12) || (x >= 41) || (x <= 13 && y <= 12) || (x === 8);
    });

    // Pôster do motor econômico, ao lado da plataforma de chegada — posto
    // DEPOIS do scatter para nenhuma árvore sorteada tomar o lugar dele.
    set(g, 26, 27, 'sign');
    // v8.6.1 — o contracampo do seminário: o que Washington faz com um
    // modelo que não pode proibir. Fica ao lado do pôster do huàyǔquán,
    // na entrada do prédio, para os dois lados da oferta ficarem juntos.
    set(g, 9, 9, 'sign');

    for (x = 0; x < W; x++) { g[0][x] = 'pine'; g[H - 1][x] = 'pine'; }
    for (y = 0; y < H; y++) { g[y][0] = 'pine'; g[y][W - 1] = 'pine'; }

    return {
      id: 'pequim', name: 'PEQUIM', song: 'beijing', grid: g,
      start: { x: 21, y: 26, dir: 'up' },
      decors: [
        { name: 'train', tx: 18, ty: 28, solid: { x: 18, y: 28, w: 5, h: 2 } }
      ],
      npcs: [
        { id: 'guarda1', char: 'guard', x: 14, y: 10, dir: 'down', dlg: 'guardaSalao' },
        { id: 'guarda2', char: 'guard', x: 28, y: 10, dir: 'down', dlg: 'guardaSalao' },
        { id: 'professor', char: 'teacher', x: 34, y: 22, dir: 'down', dlg: 'professor' },
        { id: 'pesquisador', char: 'researcher', x: 38, y: 22, dir: 'down', dlg: 'pesquisador' },
        { id: 'empresarioVisita', char: 'business_fx', x: 8, y: 15, dir: 'right', dlg: 'creditoSocial' },
        { id: 'estudanteBj', char: 'student', x: 36, y: 24, dir: 'up', dlg: 'npcEstudante' },
        { id: 'idoso', char: 'elder', x: 12, y: 17, dir: 'right', dlg: 'npcIdoso' },
        { id: 'delegadoBr', char: 'official', x: 9, y: 10, dir: 'left', dlg: 'seminarioTresVias' },
        { id: 'empresarioModelo', char: 'business_cn', x: 9, y: 11, dir: 'left', dlg: 'seminarioModelo' }
      ],
      triggers: [
        { id: 'pequimDoor', x: 21, y: 8, dlg: 'grandeSalao', chapter: 'pequim' },
        { id: 'seminarioDoor', x: 7, y: 8, dlg: ['seminarioMesas', 'seminarioOferta'], chapter: 'seminario' },
        { id: 'posterHuayu', x: 6, y: 9, dlg: 'seminarioHuayu' },
        { id: 'posterWashington', x: 9, y: 9, dlg: 'washington' },
        { id: 'motorImobiliario', x: 26, y: 27, dlg: 'motorImobiliario' },
        { id: 'posterRegulacao', x: 15, y: 11, dlg: 'regulacao' },
        { id: 'posterComparacao', x: 27, y: 11, dlg: 'comparacao' },
        { id: 'campusDoor', x: 36, y: 20, dlg: 'campusPlano', chapter: 'campus' },
        { id: 'posterCamadas', x: 33, y: 22, dlg: 'campusTresCamadas' },
        { id: 'hotelDoor', x: 6, y: 29, dlg: 'hotel', chapter: 'hotel',
          requires: ['aeroporto', 'waic', 'minhang', 'pavilhao', 'auditorio', 'chade', 'jiaotong', 'museu', 'trem', 'pequim', 'campus', 'baai', 'seminario'],
          lockedText: 'Ainda não é hora de escrever as notas finais — a viagem continua! Veja o Diário de Bordo no botão ☰.' },
        { id: 'hotelSign', x: 12, y: 25, dlg: 'placaHotel' }
      ],
      warps: [
        { id: 'warpBaai', x: 37, y: 9, to: 'baai', tx: 12, ty: 13 }
      ]
    };
  }

  // ============================================================
  // PAVILHÃO DE EXPOSIÇÕES — interior (24 × 18)
  // ============================================================
  function buildPavilhao() {
    var W = 24, H = 18;
    var g = mkGrid(W, H, 'floorB');
    var x, y;
    for (x = 0; x < W; x++) { g[0][x] = 'wallI'; g[H - 1][x] = 'wallI'; }
    for (y = 0; y < H; y++) { g[y][0] = 'wallI'; g[y][W - 1] = 'wallI'; }
    set(g, 11, 17, 'doorB'); set(g, 12, 17, 'wallI');
    fill(g, 10, 15, 3, 2, 'carpet');
    fill(g, 11, 6, 1, 9, 'carpet');

    // estande Huawei (noroeste)
    fill(g, 3, 1, 3, 2, 'booth'); set(g, 4, 1, 'screen');
    // supernós (norte, centro)
    fill(g, 8, 1, 4, 2, 'server');
    // painel SJTU (nordeste)
    fill(g, 18, 1, 3, 2, 'screen');
    // ringue central
    fill(g, 8, 8, 8, 1, 'ringT');
    fill(g, 8, 9, 8, 3, 'ringF');
    // vitrines e plantas
    set(g, 2, 8, 'exhibit'); set(g, 3, 8, 'exhibit');
    set(g, 20, 8, 'exhibit'); set(g, 21, 8, 'exhibit');
    set(g, 2, 15, 'plant'); set(g, 21, 15, 'plant');
    set(g, 2, 3, 'plant'); set(g, 21, 3, 'plant');

    return {
      id: 'pavilhao', name: 'PAVILHÃO WAIC', song: 'interior', grid: g,
      start: { x: 11, y: 15, dir: 'up' },
      decors: [],
      npcs: [
        { id: 'roboLuta1', char: 'robot', x: 10, y: 10, dir: 'right', dlg: 'ringueNpc', box: { x: 8, y: 9, w: 4, h: 3 } },
        { id: 'roboLuta2', char: 'robot', x: 13, y: 10, dir: 'left', dlg: 'ringueNpc', box: { x: 12, y: 9, w: 4, h: 3 } },
        { id: 'roboCaoPv', char: 'robotdog', x: 18, y: 12, dir: 'left', dlg: 'quadrupede', box: { x: 17, y: 11, w: 4, h: 4 } },
        { id: 'engenheiro', char: 'engineer', x: 6, y: 4, dir: 'down', dlg: 'engenheiroHuawei' },
        { id: 'visitante1', char: 'business_cn', x: 14, y: 5, dir: 'up', dlg: 'painelZumbi' }
      ],
      triggers: [
        { id: 'pvEntrada', x: 11, y: 15, dlg: 'pavilhaoEntrada', onStep: true, once: true },
        { id: 'huaweiPainel', x: 4, y: 2, dlg: 'huaweiPainel', chapter: 'pavilhao' },
        { id: 'supernos', x: 9, y: 2, dlg: 'supernos', chapter: 'pavilhao' },
        { id: 'sjtuPainel', x: 19, y: 2, dlg: 'sjtuPainel', chapter: 'pavilhao' },
        { id: 'ringue', x: 11, y: 8, dlg: 'ringue', chapter: 'pavilhao' }
      ],
      warps: [
        { id: 'pvSair', x: 11, y: 17, to: 'xangai', tx: 24, ty: 29 }
      ]
    };
  }

  // ============================================================
  // BAAI — ACADEMIA DE IA DE PEQUIM · interior (24 × 16)
  //
  // O "terceiro vértice" do relatório: nem universidade, nem empresa.
  // O laboratório é o cenário — robôs errando tarefas domésticas para
  // gerar o dado de física que não existe na internet.
  // ============================================================
  function buildBaai() {
    var W = 24, H = 16;
    var g = mkGrid(W, H, 'floor');
    var x, y;
    for (x = 0; x < W; x++) { g[0][x] = 'wallI'; g[H - 1][x] = 'wallI'; }
    for (y = 0; y < H; y++) { g[y][0] = 'wallI'; g[y][W - 1] = 'wallI'; }
    set(g, 12, 15, 'doorB'); set(g, 13, 15, 'wallI');
    fill(g, 11, 13, 3, 2, 'carpet');

    // Painel institucional (oeste) e painel do FlagOS (leste). Mesma regra
    // do Pavilhão e da Jiao Tong: o gatilho fica na LINHA DE BAIXO do
    // bloco, com piso livre encostado — no meio do bloco o A não alcança.
    fill(g, 2, 1, 4, 3, 'exhibit');
    fill(g, 17, 1, 5, 3, 'screen');

    // bancadas do laboratório
    fill(g, 8, 4, 2, 1, 'counter');
    fill(g, 14, 4, 2, 1, 'counter');
    set(g, 11, 8, 'table'); set(g, 12, 8, 'table');
    set(g, 6, 11, 'table'); set(g, 17, 11, 'table');
    // prateleiras que os robôs arrumam
    fill(g, 3, 8, 2, 1, 'exhibit');
    fill(g, 19, 8, 2, 1, 'exhibit');
    set(g, 2, 13, 'plant'); set(g, 21, 13, 'plant');

    return {
      id: 'baai', name: 'ACADEMIA DE IA DE PEQUIM', song: 'interior', grid: g,
      start: { x: 12, y: 13, dir: 'up' },
      decors: [],
      npcs: [
        { id: 'pesquisadorBaai', char: 'researcher', x: 7, y: 3, dir: 'left', dlg: 'baaiEtapas' },
        { id: 'pesquisadoraBaai', char: 'researcher', x: 15, y: 3, dir: 'right', dlg: 'baaiSemente' },
        { id: 'engenheiroBaai', char: 'engineer', x: 5, y: 11, dir: 'right', dlg: 'baaiEquipe' },
        { id: 'roboCafe', char: 'robot', x: 11, y: 7, dir: 'down', dlg: 'baaiRobo' },
        { id: 'roboPrateleira', char: 'robot', x: 4, y: 9, dir: 'up', dlg: 'baaiRobo' },
        { id: 'roboCaoBaai', char: 'robotdog', x: 18, y: 12, dir: 'left', dlg: 'quadrupede' }
      ],
      triggers: [
        { id: 'baaiEntrada', x: 12, y: 13, dlg: 'baaiEntrada', onStep: true, once: true },
        { id: 'baaiArranjo', x: 4, y: 3, dlg: 'baaiArranjo', chapter: 'baai' },
        { id: 'baaiFlagOS', x: 19, y: 3, dlg: 'baaiFlagOS', chapter: 'baai' },
        { id: 'baaiEmbedding', x: 20, y: 8, dlg: 'baaiEmbedding' }
      ],
      warps: [
        { id: 'baaiSair', x: 12, y: 15, to: 'pequim', tx: 37, ty: 10 }
      ]
    };
  }

  // ============================================================
  // JIAO TONG / BOLSA DE DADOS — interior (24 × 16)
  // ============================================================
  function buildJiaotong() {
    var W = 24, H = 16;
    var g = mkGrid(W, H, 'floor');
    var x, y;
    for (x = 0; x < W; x++) { g[0][x] = 'wallI'; g[H - 1][x] = 'wallI'; }
    for (y = 0; y < H; y++) { g[y][0] = 'wallI'; g[y][W - 1] = 'wallI'; }
    set(g, 12, 15, 'doorB'); set(g, 13, 15, 'wallI');
    fill(g, 11, 13, 3, 2, 'carpet');

    // Jiao Tong (oeste): centro de computação com racks.
    // O gatilho fica na LINHA DE BAIXO do bloco, com piso livre encostado —
    // mesmo padrão do Pavilhão. No meio do bloco ele seria inalcançável.
    fill(g, 2, 1, 4, 3, 'server');
    fill(g, 2, 6, 3, 1, 'exhibit');
    // parede vermelha com dados (leste): Bolsa de Dados
    fill(g, 16, 1, 6, 3, 'screen');
    fill(g, 17, 6, 4, 1, 'exhibit');
    // decoração
    set(g, 8, 9, 'table'); set(g, 15, 9, 'table');
    set(g, 5, 13, 'plant'); set(g, 21, 13, 'plant');

    return {
      id: 'jiaotong', name: 'JIAO TONG & BOLSA DE DADOS', song: 'interior', grid: g,
      start: { x: 12, y: 13, dir: 'up' },
      decors: [],
      npcs: [
        { id: 'pesquisador', char: 'researcher', x: 7, y: 3, dir: 'left', dlg: 'sjtuGoodhart' },
        { id: 'empresarioData', char: 'business_cn', x: 14, y: 3, dir: 'right', dlg: 'bolsaNumeros' }
      ],
      triggers: [
        { id: 'jiaotongEntrada', x: 12, y: 13, dlg: 'jiaotongEntrada', onStep: true, once: true },
        { id: 'sjtuCampus', x: 4, y: 3, dlg: 'sjtuCampus', chapter: 'jiaotong' },
        { id: 'bolsaDados', x: 19, y: 3, dlg: 'bolsaDados', chapter: 'jiaotong' }
      ],
      warps: [
        { id: 'jiaotongSair', x: 12, y: 15, to: 'xangai', tx: 33, ty: 18 }
      ]
    };
  }

  // ============================================================
  // MUSEU DE CIÊNCIA E TECNOLOGIA — interior (22 × 16)
  // ============================================================
  function buildMuseu() {
    var W = 22, H = 16;
    var g = mkGrid(W, H, 'floor');
    var x, y;
    for (x = 0; x < W; x++) { g[0][x] = 'wallI'; g[H - 1][x] = 'wallI'; }
    for (y = 0; y < H; y++) { g[y][0] = 'wallI'; g[y][W - 1] = 'wallI'; }
    set(g, 10, 15, 'door'); set(g, 11, 15, 'wallI');
    fill(g, 9, 13, 3, 2, 'carpet');
    fill(g, 10, 4, 1, 9, 'carpet');

    // exposição (parede norte): Turing, computadores, telas
    fill(g, 2, 1, 3, 1, 'screen');
    fill(g, 6, 1, 3, 1, 'exhibit');
    set(g, 12, 1, 'screen'); set(g, 13, 1, 'screen');
    // palco do show (leste)
    fill(g, 14, 8, 6, 3, 'stage');
    // cartaz da regulação (oeste)
    set(g, 2, 11, 'sign');
    // decoração
    set(g, 2, 5, 'plant'); set(g, 19, 5, 'plant');
    set(g, 6, 12, 'table'); set(g, 8, 12, 'table');
    set(g, 19, 13, 'plant');

    return {
      id: 'museu', name: 'MUSEU DE C&T', song: 'interior', grid: g,
      start: { x: 10, y: 13, dir: 'up' },
      decors: [],
      npcs: [
        { id: 'roboPalco', char: 'robot', x: 16, y: 11, dir: 'down', dlg: 'museuShow', chapter: 'museu' },
        { id: 'roboFourier', char: 'robot', x: 18, y: 3, dir: 'down', dlg: 'museuFourier', chapter: 'museu' },
        { id: 'crianca1', char: 'child', x: 13, y: 11, dir: 'right', dlg: 'criancaMuseu' },
        { id: 'crianca2', char: 'child', x: 15, y: 12, dir: 'up', dlg: 'criancaMuseu' },
        { id: 'crianca3', char: 'child', x: 18, y: 12, dir: 'up', dlg: 'criancaMuseu' }
      ],
      triggers: [
        { id: 'museuEntrada', x: 10, y: 13, dlg: 'museuEntrada', onStep: true, once: true },
        { id: 'museuTuring', x: 3, y: 1, dlg: 'museuTuring', chapter: 'museu' },
        { id: 'museuComputadores', x: 7, y: 1, dlg: 'museuComputadores', chapter: 'museu' },
        { id: 'museuRegulacao', x: 2, y: 11, dlg: 'museuRegulacao' }
      ],
      warps: [
        { id: 'museuSair', x: 10, y: 15, to: 'xangai', tx: 47, ty: 8 }
      ]
    };
  }

  var MAPS = {
    xangai: buildXangai(),
    pequim: buildPequim(),
    pavilhao: buildPavilhao(),
    jiaotong: buildJiaotong(),
    museu: buildMuseu(),
    baai: buildBaai()
  };

  window.WORLD = {
    MAPS: MAPS, SOLID: SOLID,
    KIND: KIND, WALKABLE_KIND: WALKABLE_KIND, kindOf: kindOf
  };
})();
