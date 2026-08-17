/* Smoke test: carrega os módulos com stubs de browser e valida
 * referências cruzadas (diálogos, capítulos, warps, tiles). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = {
  window: { addEventListener() {} },
  document: {
    createElement() {
      return {
        width: 0, height: 0,
        getContext() {
          return {
            fillStyle: null, fillRect() {}, drawImage() {},
            measureText(t) { return { width: t.length * 8 }; },
            font: '', textAlign: '', strokeStyle: '', lineWidth: 0,
            strokeRect() {}, fillText() {}, strokeText() {},
            globalAlpha: 1
          };
        }
      };
    },
    getElementById() { return null; },
    addEventListener() {}
  },
  localStorage: { getItem() { return null; }, setItem() {}, },
  setTimeout, clearTimeout, console, Math, JSON, Date, requestAnimationFrame() {}
};
sandbox.window.DATA = undefined;
vm.createContext(sandbox);

for (const f of ['js/audio.js', 'js/sprites.js', 'js/data.js', 'js/maps.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
}

const { DATA, WORLD, SPR } = sandbox.window;
let errors = 0;
const err = (m) => { errors++; console.error('ERRO:', m); };

// 1. ids de diálogo referenciados existem
const dlgRefs = new Set();
for (const [mapId, m] of Object.entries(WORLD.MAPS)) {
  for (const t of m.triggers) {
    const ids = Array.isArray(t.dlg) ? t.dlg : [t.dlg];
    ids.forEach(id => dlgRefs.add(id));
  }
  // NPC também aceita lista de ids (openById passa direto para
  // DATA.conversation, que já encadeia): ler só a string deixaria de
  // conferir todo diálogo pendurado num NPC a partir do segundo.
  for (const n of m.npcs) {
    const ids = Array.isArray(n.dlg) ? n.dlg : [n.dlg];
    ids.forEach(id => dlgRefs.add(id));
  }
  for (const w of m.warps) if (w.arriveDlg) dlgRefs.add(w.arriveDlg);
}
for (const id of dlgRefs) if (!DATA.DLG[id]) err(`diálogo inexistente: ${id}`);

// 2. ids exigidos pelos capítulos são disparáveis (existem no mundo)
const fireable = new Set(['intro']);
for (const m of Object.values(WORLD.MAPS)) {
  m.triggers.forEach(t => fireable.add(t.id));
  m.npcs.forEach(n => fireable.add(n.id));
  m.warps.forEach(w => fireable.add(w.id));
}
const CHAPTER_REQS = {
  aeroporto: ['intro'], waic: ['waicDoor'], minhang: ['minhangDoor', 'guiaStic'],
  pavilhao: ['huaweiPainel', 'supernos', 'sjtuPainel', 'ringue'],
  auditorio: ['auditorioDoor'], chade: ['chadeDoor'],
  jiaotong: ['sjtuCampus', 'bolsaDados'],
  museu: ['museuTuring', 'museuComputadores', 'roboPalco', 'roboFourier'],
  trem: ['tremWarp'], pequim: ['pequimDoor'], campus: ['campusDoor'],
  baai: ['baaiArranjo', 'baaiFlagOS'], seminario: ['seminarioDoor'],
  hotel: ['hotelDoor']
};
for (const ch of DATA.CHAPTERS) {
  const reqs = CHAPTER_REQS[ch.id];
  if (!reqs) { err(`capítulo sem requisitos: ${ch.id}`); continue; }
  for (const r of reqs) if (!fireable.has(r)) err(`req não disparável: ${ch.id} → ${r}`);
}

// 3. capítulos de triggers/npcs existem na lista
const chIds = new Set(DATA.CHAPTERS.map(c => c.id));
for (const [mapId, m] of Object.entries(WORLD.MAPS)) {
  [...m.triggers, ...m.npcs, ...m.warps].forEach(o => {
    if (o.chapter && !chIds.has(o.chapter)) err(`${mapId}: capítulo desconhecido ${o.chapter}`);
  });
}

// 4. fotos referenciadas existem em disco
for (const [id, pages] of Object.entries(DATA.DLG)) {
  for (const p of pages) {
    if (p.foto) {
      const ph = DATA.PHOTOS[p.foto];
      if (!ph) { err(`foto chave desconhecida: ${p.foto} (dlg ${id})`); continue; }
      if (!fs.existsSync(ph.src)) err(`foto não encontrada: ${ph.src}`);
    }
  }
}

// 5. warps apontam para tiles caminháveis; starts idem
for (const [mapId, m] of Object.entries(WORLD.MAPS)) {
  const solid = WORLD.SOLID;
  const t = m.grid[m.start.y][m.start.x];
  if (solid[t]) err(`${mapId}: start em tile sólido (${t})`);
  for (const w of m.warps) {
    const target = WORLD.MAPS[w.to];
    if (!target) { err(`${mapId}: warp para mapa inexistente ${w.to}`); continue; }
    const tt = target.grid[w.ty] && target.grid[w.ty][w.tx];
    if (tt === undefined) { err(`${mapId}/${w.id}: alvo fora do mapa (${w.tx},${w.ty})`); continue; }
    if (solid[tt]) err(`${mapId}/${w.id}: alvo em tile sólido '${tt}' em ${w.to} (${w.tx},${w.ty})`);
  }
  // triggers em tiles existentes
  for (const tr of m.triggers)
    if (!m.grid[tr.y] || m.grid[tr.y][tr.x] === undefined)
      err(`${mapId}/${tr.id}: trigger fora do mapa`);
}

// 5b. ALCANÇABILIDADE — o jogador precisa conseguir chegar até o que o jogo pede.
//
// `interact()` só olha o tile imediatamente à frente: um gatilho cercado de
// tiles sólidos por todos os lados é impossível de acionar, e se ele estiver
// em DATA.TASKS o capítulo nunca fecha (e o jogo pode ficar invencível).
// Os teleportes de teste do e2e mascaram isso — só esta checagem pega.
{
  const VIZ = [[0, 1], [0, -1], [1, 0], [-1, 0]];

  // ids que alguma tarefa exige — falhar neles é bloqueio de progressão
  const idsDeTarefa = new Set();
  for (const lista of Object.values(DATA.TASKS)) lista.forEach(t => idsDeTarefa.add(t.id));

  for (const [mapId, m] of Object.entries(WORLD.MAPS)) {
    const temWarp = new Set(m.warps.map(w => `${w.x},${w.y}`));
    // porta é sólida, EXCETO onde há um warp em cima (regra do próprio jogo)
    const livre = (x, y) => {
      const row = m.grid[y];
      if (!row || row[x] === undefined) return false;
      return !WORLD.SOLID[row[x]] || temWarp.has(`${x},${y}`);
    };

    // Inunda o mapa a partir de toda entrada possível: o ponto de partida e
    // todo destino de warp que chega aqui.
    const vis = new Set();
    const fila = [[m.start.x, m.start.y]];
    for (const outro of Object.values(WORLD.MAPS))
      for (const w of outro.warps) if (w.to === mapId) fila.push([w.tx, w.ty]);
    fila.forEach(([x, y]) => vis.add(`${x},${y}`));
    while (fila.length) {
      const [cx, cy] = fila.shift();
      for (const [dx, dy] of VIZ) {
        const x = cx + dx, y = cy + dy, k = `${x},${y}`;
        if (vis.has(k) || !livre(x, y)) continue;
        vis.add(k); fila.push([x, y]);
      }
    }
    const daParaEncostar = (x, y) => VIZ.some(([dx, dy]) => vis.has(`${x + dx},${y + dy}`));

    for (const tr of m.triggers) {
      // onStep dispara ao pisar: o próprio tile precisa ser pisável.
      // Os demais exigem A, que só alcança o tile imediatamente à frente.
      const ok = tr.onStep ? vis.has(`${tr.x},${tr.y}`) : daParaEncostar(tr.x, tr.y);
      if (!ok)
        err(`${mapId}/${tr.id}: inalcançável andando desde a entrada (${tr.x},${tr.y})` +
            (idsDeTarefa.has(tr.id) ? ' [É TAREFA: trava o capítulo]' : ''));
    }
    for (const n of m.npcs)
      if (!daParaEncostar(n.x, n.y))
        err(`${mapId}/${n.id}: NPC inalcançável andando desde a entrada (${n.x},${n.y})`);
    for (const w of m.warps)
      if (!vis.has(`${w.x},${w.y}`))
        err(`${mapId}/${w.id}: warp inalcançável andando desde a entrada (${w.x},${w.y})`);
  }
}

// 6. tiles usados existem no catálogo
const used = new Set();
for (const m of Object.values(WORLD.MAPS))
  m.grid.forEach(row => row.forEach(t => used.add(t)));
for (const t of used) {
  try { SPR.tile(t); } catch (e) { err(`tile sem definição: ${t}`); }
}

// 7. chars usados existem
for (const m of Object.values(WORLD.MAPS))
  for (const n of m.npcs) {
    try { SPR.chr(n.char, 'down', 0); } catch (e) { err(`char inválido: ${n.char}`); }
  }
// chars realmente definidos:
const CHAR_KNOWN = ['guilherme','minister','official','business_cn','business_fx','engineer','student','worker','child','researcher','teacher','elder','vendor','guard','robot','robotdog','panda'];
for (const m of Object.values(WORLD.MAPS))
  for (const n of m.npcs)
    if (!CHAR_KNOWN.includes(n.char)) err(`char desconhecido: ${n.char}`);

// 8. decors usados existem
for (const m of Object.values(WORLD.MAPS))
  for (const d of m.decors) {
    try { SPR.decor(d.name); } catch (e) { err(`decor inválido: ${d.name}`); }
  }

// 9. o fatiamento em "beats" não pode perder NENHUM caractere do relatório.
//    Compara o texto original com o texto fatiado (core + extra), ignorando
//    apenas os espaços introduzidos pelas quebras.
//
//    Roda nos DOIS modos de controle: as falas de tutorial têm redação
//    própria quando não há botões de toque na tela, e uma variante longa
//    demais passaria despercebida se só o modo padrão fosse conferido.
let maiorBeat = 0, totalBeats = 0;
for (const modo of ['toque', 'teclado']) {
  DATA.setControles(modo);
  for (const [id, pages] of Object.entries(DATA.DLG)) {
    const b = DATA.beatsFor(id);
    const beats = [...b.core, ...b.extra];
    const orig = pages.map(p => DATA.textoDaPagina(p)).join(' ').replace(/\s+/g, '');
    const novo = beats.map(p => p.text).join(' ').replace(/\s+/g, '');
    if (orig !== novo) err(`diálogo ${id} [${modo}]: fatiamento alterou o conteúdo`);
    if (!b.core.length) err(`diálogo ${id} [${modo}]: sem falas principais`);
    for (const beat of beats) {
      totalBeats++;
      maiorBeat = Math.max(maiorBeat, beat.text.length);
      if (beat.text.length > 130) err(`beat longo demais (${beat.text.length}) em ${id} [${modo}]`);
      if (!beat.who) err(`beat sem interlocutor em ${id} [${modo}]`);
    }
    // as falas com foto continuam presentes depois do fatiamento
    for (const p of pages)
      if (p.foto && !beats.some(b2 => b2.foto === p.foto))
        err(`diálogo ${id} [${modo}]: foto ${p.foto} sumiu no fatiamento`);
  }
}
DATA.setControles('toque');   // volta ao padrão para os testes seguintes

// 9b. AS FALAS DE CONTROLE PRECISAM SOBREVIVER NO FLUXO — nos dois modos.
//
//     js/data.js documenta que, quando essas falas ficavam no fim, o
//     fatiador as empurrava para o ramo opcional "Saber mais" e o jogador
//     nunca descobria que existia um botão de interagir. A correção foi
//     movê-las para o começo — mas nada verificava que continuavam lá.
//
//     Agora há duas redações, e o fluxo da intro tem exatamente 5 falas:
//     duas de cena e três de controle, sem folga nenhuma. Bastam alguns
//     caracteres a mais numa variante para uma delas cair fora em UM dos
//     modos — a regressão original voltando pela porta do desktop.
{
  const ENSINA = {
    'andar':   { toque: /direcional|setas/i,        teclado: /setas|WASD/i },
    'agir':    { toque: /bot[ãa]o A|ESPA[ÇC]O/i,    teclado: /ESPA[ÇC]O/i },
    'diário':  { toque: /☰|Di[áa]rio de Bordo/i,    teclado: /tecla J|Di[áa]rio de Bordo/i }
  };
  for (const modo of ['toque', 'teclado']) {
    DATA.setControles(modo);
    const core = DATA.conversation(['intro']).core;
    const texto = core.map(b => b.text).join(' ');
    for (const [nome, padroes] of Object.entries(ENSINA))
      if (!padroes[modo].test(texto))
        err(`introdução [${modo}]: a fala que ensina "${nome}" caiu fora do fluxo ` +
            `principal (${core.length} falas) — o jogador não vai aprender o controle`);
  }
  DATA.setControles('toque');
}

// 9c. Toda página com redação alternativa tem as duas versões utilizáveis.
for (const [id, pages] of Object.entries(DATA.DLG))
  for (const p of pages)
    if ('teclado' in p && (!p.teclado || !p.teclado.trim()))
      err(`diálogo ${id}: campo 'teclado' vazio — cairia no texto de toque sem avisar`);

// 10. toda tarefa do Diário aponta para uma interação que existe no mundo
for (const [chId, tasks] of Object.entries(DATA.TASKS)) {
  if (!chIds.has(chId)) err(`tarefas para capítulo inexistente: ${chId}`);
  for (const t of tasks) {
    if (!fireable.has(t.id)) err(`tarefa não disparável: ${chId} → ${t.id}`);
    if (!t.label) err(`tarefa sem rótulo: ${chId} → ${t.id}`);
  }
}
for (const ch of DATA.CHAPTERS)
  if (!DATA.TASKS[ch.id]) err(`capítulo sem tarefas: ${ch.id}`);

// 11. o álbum só referencia fotos existentes
for (const key of DATA.ALBUM_ORDER)
  if (!DATA.PHOTOS[key]) err(`álbum aponta para foto inexistente: ${key}`);

// 12. minimapa: todo tile usado nos mapas resolve para uma categoria conhecida
const KINDS = ['water', 'veg', 'wall', 'ground', 'road', 'floor', 'door'];
for (const t of used) {
  const k = WORLD.kindOf(t);
  if (!KINDS.includes(k)) err(`tile ${t} caiu em categoria desconhecida: ${k}`);
  // um tile sólido nunca pode ser classificado como caminhável, e vice-versa:
  // é esse o sinal que o minimapa existe para transmitir
  const caminhavel = !!WORLD.WALKABLE_KIND[k];
  if (!!WORLD.SOLID[t] === caminhavel && k !== 'door')
    err(`tile ${t} (${k}) contradiz SOLID: minimapa mostraria o oposto`);
}

// 13. contraste: caminhável x obstáculo têm que ser distinguíveis nas DUAS
//     paletas. Esta é a checagem que reprova a ideia de usar a cor média do
//     sprite — nela grama e árvore ficam a distância 27, e no modo Game Boy
//     piso e parede de interior ficam a distância 0.
const MINI_COLORS = {
  water:  { color: '#2f6fd0', gb: '#306230' },
  veg:    { color: '#1a5e24', gb: '#0f380f' },
  wall:   { color: '#5a5a63', gb: '#0f380f' },
  ground: { color: '#5c9a48', gb: '#8bac0f' },
  road:   { color: '#cfc08a', gb: '#9bbc0f' },
  floor:  { color: '#e0d8c4', gb: '#9bbc0f' },
  door:   { color: '#f8d030', gb: '#9bbc0f' }
};
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
for (const k of KINDS) if (!MINI_COLORS[k]) err(`categoria sem cor: ${k}`);
for (const modo of ['color', 'gb']) {
  let pior = Infinity, piorPar = '';
  for (const a of KINDS) for (const b of KINDS) {
    if (a === b) continue;
    if (!!WORLD.WALKABLE_KIND[a] === !!WORLD.WALKABLE_KIND[b]) continue;
    const d = dist(MINI_COLORS[a][modo], MINI_COLORS[b][modo]);
    if (d < pior) { pior = d; piorPar = `${a}/${b}`; }
  }
  if (pior < 60)
    err(`minimapa ${modo}: ${piorPar} a distância ${Math.round(pior)} — indistinguíveis`);
}

// 14. Falantes: todo `who` de DLG tem retrato ou é uma voz sem rosto
//     (narrador/placa/diário). Assim um falante novo não passa despercebido.
const whoUsados = new Set();
for (const pgs of Object.values(DATA.DLG)) for (const p of pgs) whoUsados.add(p.who);
whoUsados.add('DIÁRIO'); // usado só nos avisos de área bloqueada (game.js)
for (const w of whoUsados) {
  if (DATA.FACELESS[w]) continue;
  const face = DATA.SPEAKER_FACE[w];
  if (!face) { err(`falante sem retrato nem tratamento: ${w}`); continue; }
  if (!CHAR_KNOWN.includes(face)) err(`SPEAKER_FACE[${w}] usa char inexistente: ${face}`);
}

// 15. Fichas: estrutura e ausência de colisão de conteúdo
const idParaFicha = {};
for (const [k, f] of Object.entries(DATA.FICHAS)) {
  if (!f.para || !f.para.length) { err(`ficha ${k} sem 'para'`); continue; }
  for (const id of f.para) {
    if (!DATA.DLG[id]) err(`ficha ${k}: id de diálogo inexistente '${id}'`);
    // nenhum id pode pertencer a duas fichas diferentes
    if (idParaFicha[id]) err(`id '${id}' em duas fichas: ${idParaFicha[id]} e ${k}`);
    idParaFicha[id] = k;
  }
  if (f.foto && !DATA.PHOTOS[f.foto]) err(`ficha ${k}: foto inexistente '${f.foto}'`);
  if (!f.dados || !f.dados.length) err(`ficha ${k} sem dados`);
}

// 16. Enxugamento: nenhuma conversa do mundo passa de MAX_FALAS no fluxo,
//     e reduzir uma longa não vazou para conversas curtas que reutilizam ids.
const MAX = 5;
const convVistas = new Set();
for (const m of Object.values(WORLD.MAPS)) {
  const checa = (nome, ids) => {
    if (convVistas.has(nome)) return;
    convVistas.add(nome);
    const c = DATA.conversation(ids);
    if (c.core.length > MAX)
      err(`conversa ${nome}: ${c.core.length} falas no fluxo (> ${MAX})`);
  };
  m.triggers.forEach(t => checa('trigger:' + t.id, t.dlg));
  m.npcs.forEach(n => checa('npc:' + n.id, n.dlg));
  m.warps.forEach(w => { if (w.arriveDlg) checa('warp:' + w.id, w.arriveDlg); });
}
// anti-vazamento: os ids compartilhados por conversas curtas mantêm o core
if (DATA.beatsFor('painelZumbi').core.length < 2)
  err('vazamento: painelZumbi encolheu (afeta o NPC visitante1)');
if (DATA.beatsFor('chaHuawei').core.length < 2)
  err('vazamento: chaHuawei encolheu (afeta o pôster posterHuawei)');

// 17. Fichas: os valores numéricos vêm das falas — cada número da ficha
//     aparece no texto de origem (não inventamos dados). Comparação sem
//     pontuação; `fontes` permite agregar diálogos vizinhos além do `para`.
const soDigito = (s) => String(s).replace(/[.,\s]/g, '');
for (const [k, f] of Object.entries(DATA.FICHAS)) {
  const ids = f.fontes || f.para;
  const fonte = soDigito(ids.map(id => DATA.DLG[id].map(p => p.text).join(' ')).join(' '));
  for (const [, valor] of f.dados) {
    const nums = String(valor).match(/\d[\d.,]*\d|\d/g) || [];
    for (const n of nums) {
      if (!fonte.includes(soDigito(n))) err(`ficha ${k}: número "${n}" não está nas falas de origem`);
    }
  }
}

// 18. REFERÊNCIA JOGO → DOCUMENTO: as âncoras das teses têm que existir no
//     relatório E continuar apontando para a tese certa.
//
//     Isto não é precaução teórica. Entre a v6.5.8 e a v7.5.5 o autor
//     inseriu quatro teses no meio do documento, e todas as âncoras a
//     partir de #t6 mudaram de dono: #t6 era "Como fazer uma megalópole
//     funcionar" e virou "O terceiro vértice". Um link para #t6 continuaria
//     abrindo o relatório, sem erro nenhum, na tese errada.
{
  const DOC = 'missao-china-2026.html';
  if (!fs.existsSync(DOC)) {
    err(`relatório não encontrado: ${DOC} (as âncoras das teses não puderam ser conferidas)`);
  } else {
    const html = fs.readFileSync(DOC, 'utf8');
    // id="tN" seguido, mais adiante, do <h2> que o titula
    const titulos = {};
    for (const m of html.matchAll(/id="(t\d+)"/g)) {
      const trecho = html.slice(m.index, m.index + 1200);
      const h2 = /<h2[^>]*>([\s\S]*?)<\/h2>/.exec(trecho);
      if (h2) titulos[m[1]] = h2[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }
    const normaliza = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^\w ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

    for (const [chave, t] of Object.entries(DATA.TESES)) {
      const real = titulos[t.anchor];
      if (!real) {
        err(`tese '${chave}': âncora #${t.anchor} não existe em ${DOC}`);
      } else if (normaliza(real) !== normaliza(t.titulo)) {
        err(`tese '${chave}': #${t.anchor} mudou de dono\n` +
            `        no jogo:      "${t.titulo}"\n` +
            `        no relatório: "${real}"`);
      }
    }
    // e toda chave referenciada por capítulo/ficha tem que existir na tabela
    for (const [chId, chave] of Object.entries(DATA.CHAPTER_TESE)) {
      if (!chIds.has(chId)) err(`CHAPTER_TESE aponta para capítulo inexistente: ${chId}`);
      if (!DATA.TESES[chave]) err(`capítulo ${chId}: tese desconhecida '${chave}'`);
    }
    for (const [fId, chave] of Object.entries(DATA.FICHA_TESE)) {
      if (!DATA.FICHAS[fId]) err(`FICHA_TESE aponta para ficha inexistente: ${fId}`);
      if (!DATA.TESES[chave]) err(`ficha ${fId}: tese desconhecida '${chave}'`);
    }
    // todo capítulo merece um caminho de volta ao texto que o originou
    for (const ch of DATA.CHAPTERS)
      if (!DATA.CHAPTER_TESE[ch.id]) err(`capítulo sem tese no relatório: ${ch.id}`);
  }
}

// 19. Álbum: duas fotos não podem ter o mesmo conteúdo. A extração das
//     imagens do relatório é manual e por posição, e já saiu errada uma
//     vez — bolsa-dados-xi-citacoes.jpg era uma cópia byte a byte de
//     huawei-token-economy.jpg, e o álbum mostrava o mesmo painel duas
//     vezes sem que nada reclamasse.
{
  const crypto = require('crypto');
  const porHash = {};
  for (const key of DATA.ALBUM_ORDER) {
    const ph = DATA.PHOTOS[key];
    if (!ph || !fs.existsSync(ph.src)) continue;   // o teste 4 já cobre isso
    const h = crypto.createHash('md5').update(fs.readFileSync(ph.src)).digest('hex');
    if (porHash[h]) err(`fotos idênticas no álbum: '${porHash[h]}' e '${key}' (${ph.src})`);
    else porHash[h] = key;
  }
}

// 20. Ícones: os arquivos existem e estão declarados nos dois sites.
//     Mesma lógica do teste de âncoras — sem ícone o site sobe funcionando,
//     só com a aba em branco e o log do Netlify enchendo de 404 que ninguém
//     olha. Foi assim que se descobriu que nenhum dos dois tinha ícone: pelo
//     log, meses depois. O <head> do relatório não é testado aqui porque ele
//     nem existe até o build — quem cobre é o guarda do build-deploy.sh.
{
  const ICONES = ['favicon.ico', 'icon.svg', 'apple-touch-icon.png'];
  const RELS = [
    'rel="icon" href="favicon.ico"',
    'rel="icon" href="icon.svg"',
    'rel="apple-touch-icon" href="apple-touch-icon.png"'
  ];

  // Jogo: arquivos na raiz (caminho relativo, para funcionar em file://).
  const html = fs.readFileSync('index.html', 'utf8');
  for (const rel of RELS)
    if (!html.includes(rel)) err(`index.html não declara '${rel}'`);
  for (const arq of ICONES)
    if (!fs.existsSync(arq)) err(`falta o ícone ${arq} na raiz (rode ./tools/make-icons.sh)`);

  // Texto: o bloco injetado no build e os arquivos que ele aponta.
  const head = fs.readFileSync('doc-head.html', 'utf8');
  for (const rel of RELS)
    if (!head.includes(rel.replace(/href="/g, 'href="/')))
      err(`doc-head.html não declara '${rel}' (com caminho absoluto)`);
  for (const arq of ICONES)
    if (!fs.existsSync(path.join('icons/doc', arq)))
      err(`falta o ícone icons/doc/${arq} (rode ./tools/make-icons.sh)`);

  // Os dois sites têm ícones próprios de propósito: a aba diz em qual você
  // está. Byte a byte iguais significa que um sobrescreveu o outro.
  if (fs.existsSync('favicon.ico') && fs.existsSync('icons/doc/favicon.ico')) {
    const crypto = require('crypto');
    const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
    if (md5('favicon.ico') === md5('icons/doc/favicon.ico'))
      err('favicon.ico do jogo e do texto são idênticos — cada site tem o seu');
  }
}

if (errors === 0)
  console.log(`Conteúdo: ${totalBeats} falas curtas, maior com ${maiorBeat} caracteres, 0 perdas.`);
console.log(errors === 0 ? 'TODOS OS TESTES PASSARAM ✔' : `${errors} erro(s) encontrado(s)`);
process.exit(errors === 0 ? 0 : 1);
