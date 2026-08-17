/* E2E headless: simula uma jogada completa dirigindo o engine
 * por eventos de teclado + bombeamento manual do rAF.
 * Valida: intro, capítulos, fotos, gating do trem/hotel, warps,
 * colisão e encerramento. */
'use strict';
const fs = require('fs');
const vm = require('vm');

// ---------- stubs de browser ----------
const rafQueue = [];
function makeEl(id) {
  const classes = new Set();
  return {
    id,
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      toggle(c, f) { if (f === undefined) { classes.has(c) ? classes.delete(c) : classes.add(c); } else if (f) classes.add(c); else classes.delete(c); },
      contains(c) { return classes.has(c); }
    },
    style: {},
    textContent: '',
    innerHTML: '',
    src: '',
    width: 0, height: 0,
    // Guardar os handlers (em vez de descartá-los) é o que permite testar o
    // caminho REAL dos controles de toque: até então todo teste chamava
    // __GAME.key('Space'), provando a lógica mas nunca a ligação do botão.
    handlers: {},
    addEventListener(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); },
    fire(ev, extra) {
      const e = Object.assign({ target: this, preventDefault() {}, stopPropagation() {} }, extra || {});
      (this.handlers[ev] || []).forEach((fn) => fn.call(this, e));
    },
    getContext() { return ctxStub; }
  };
}
const ctxStub = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 9 });
    return typeof t[k] !== 'undefined' ? t[k] : (t[k] = () => {});
  },
  set(t, k, v) { t[k] = v; return true; }
});
const els = {};
const listeners = {};
const store = {};
const sandbox = {
  console, Math, JSON, Date, setTimeout, clearTimeout,
  requestAnimationFrame(cb) { rafQueue.push(cb); },
  localStorage: {
    getItem(k) { return store[k] || null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; }
  },
  document: {
    getElementById(id) { return els[id] || (els[id] = makeEl(id)); },
    createElement() { return makeEl('canvas'); },
    addEventListener() {}
  }
};
sandbox.window = {
  addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); }
};
vm.createContext(sandbox);

for (const f of ['js/audio.js', 'js/sprites.js', 'js/data.js', 'js/maps.js', 'js/game.js'])
  vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });

const G = sandbox.window.__GAME;
let now = 0;
function pump(ms) {
  const end = now + ms;
  while (now < end) {
    now += 16;
    const q = rafQueue.splice(0);
    q.forEach(cb => cb(now));
  }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failures = 0;
function assert(cond, msg) {
  if (cond) console.log('  ✔', msg);
  else { failures++; console.error('  ✘ FALHOU:', msg); }
}

// ---------- helpers ----------
function advanceAll(maxPages) {
  // os diálogos agora são fatiados em "beats" curtos: mais toques por local
  for (let i = 0; i < (maxPages || 200); i++) {
    if (G.mode !== 'dialog') break;
    G.key('Space'); G.keyUp('Space');
    pump(30);
  }
}
// Teleporta o jogador. Recusa tiles sólidos de propósito: sem esta guarda um
// teste "passa" com o jogador dentro de uma parede, validando uma situação que
// nenhum jogador real consegue alcançar — foi assim que um capítulo inteiro
// inalcançável passou despercebido.
function place(x, y, dir) {
  var m = sandbox.window.WORLD.MAPS[G.map.id];
  var t = m.grid[y] && m.grid[y][x];
  if (t === undefined) throw new Error('place(' + x + ',' + y + ') fora do mapa ' + m.id);
  if (sandbox.window.WORLD.SOLID[t])
    throw new Error('place(' + x + ',' + y + ') em tile sólido "' + t + '" no mapa ' + m.id +
      ' — nenhum jogador consegue estar aí');
  G.player.tx = x; G.player.ty = y; G.player.dir = dir;
  G.player.moving = false;
}
function interactAt(x, y, dir) {
  place(x, y, dir);
  G.key('Space'); G.keyUp('Space');
  pump(30);
  advanceAll();
}
function walkInto(dir, holdMs) {
  G.key('Arrow' + dir[0].toUpperCase() + dir.slice(1));
  pump(holdMs || 400);
  G.keyUp('Arrow' + dir[0].toUpperCase() + dir.slice(1));
  pump(30);
}

(async () => {
  // boot
  (listeners['DOMContentLoaded'] || []).forEach(fn => fn());
  pump(50);
  assert(G.mode === 'title', 'tela de título aparece');

  // novo jogo
  G.key('Enter'); G.keyUp('Enter');
  // a intro é agendada em TEMPO DE JOGO (não em setTimeout), então é
  // preciso bombear quadros — e não apenas esperar no relógio
  pump(800);
  assert(G.mode === 'dialog', 'diálogo de introdução abre');
  assert(G.map && G.map.id === 'xangai', 'jogo começa em Xangai');

  // ponte para o relatório em texto: só a introdução oferece a saída, e ela
  // é um link (sem data-i), não uma terceira escolha — as setas continuam
  // alternando apenas entre "Seguir viagem" e "Saber mais".
  for (let i = 0; i < 200 && G.dlg && !G.dlg.choosing; i++) { G.key('Space'); G.keyUp('Space'); pump(30); }
  assert(G.dlg && G.dlg.choosing, 'a introdução chega à escolha');
  assert(/class="linkOut"[^>]*href="https:\/\/cintra-missao-china\.netlify\.app\//.test(els.dlgChoices.innerHTML),
    'a introdução oferece o link para o relatório em texto');
  assert(!/linkOut[^>]*data-i/.test(els.dlgChoices.innerHTML),
    'o link não é uma escolha do teclado (sem data-i)');
  G.key('ArrowRight'); G.keyUp('ArrowRight');
  G.key('ArrowRight'); G.keyUp('ArrowRight');
  assert(G.dlg.sel === 0, 'as setas continuam alternando entre as duas escolhas');
  advanceAll();
  assert(G.mode === 'play', 'intro fecha, modo play');
  assert(G.chaptersDone.aeroporto, 'cap. 1 (aeroporto) concluído');

  // ---------- rótulo da tecla de ação ----------
  // Este harness não define `navigator` nem `ontouchstart`, então o jogo
  // roda como DESKTOP: os controles de toque ficam ocultos (body.touch não
  // é aplicada) e nada pode mandar apertar um botão "A" que não está lá.
  // O caminho de celular é coberto pelo test/touch.js, em navegador real.
  {
    const chip = els.objectiveText.textContent || '';
    assert(/Aperte ESPA[ÇC]O/.test(chip),
      'desktop: o chip de objetivo pede ESPAÇO, não o botão A — ' + JSON.stringify(chip));
    assert(!/Aperte A\b/.test(chip),
      'desktop: o chip não menciona o botão A (que está oculto nesta plataforma)');
    assert(sandbox.window.DATA.getControles() === 'teclado',
      'desktop: os diálogos usam a redação de teclado');
  }

  // colisão: jogador não atravessa árvore da borda
  place(9, 8, 'up');
  const before = { x: G.player.tx, y: G.player.ty };
  place(1, 8, 'left');
  walkInto('left', 400);
  assert(G.player.tx === 1 && G.player.ty === 8, 'colisão com a borda (árvores) funciona');

  // ---------- marcadores de interação ----------
  // (o jogador está longe dos alvos, então nenhum é o "objetivo" pulado)
  place(1, 8, 'down');
  const inter = G.interactables;
  const temMarca = (k, x, y) => inter.some(o => o.kind === k && o.x === x && o.y === y);
  const noMapa = (x, y) => inter.some(o => o.x === x && o.y === y);
  assert(temMarca('read', 44, 13), 'a placa da estação é marcada como interativa');
  assert(inter.some(o => o.kind === 'talk'), 'os NPCs são marcados');
  assert(!noMapa(30, 15), 'o carro (decoração) NÃO é marcado — resolve a dúvida do jogador');
  // isola o filtro onStep: a entrada do pavilhão (11,15) é onStep e ainda
  // NÃO foi disparada, então só o filtro de onStep a mantém fora da lista
  G.teleport('pavilhao', 5, 5, 'down'); pump(20);
  assert(!G.interactables.some(o => o.x === 11 && o.y === 15),
    'o gatilho de pisada (entrada do pavilhão) não é marcado — dispara sozinho');
  G.teleport('xangai', 1, 8, 'down'); pump(20);
  assert(temMarca('enter', 24, 28) && temMarca('enter', 47, 7),
    'as entradas alcançáveis (pavilhão, museu) são marcadas');
  assert(!noMapa(46, 15), 'o trem, ainda bloqueado, não é marcado como entrada');
  // o tile do objetivo atual fica com o ! e sai da lista discreta
  assert(!noMapa(24, 9), 'o objetivo atual (porta da WAIC) não recebe marca dupla');

  // ---------- o BOTÃO A da tela, pelo caminho real do DOM ----------
  // Dois jogadores relataram conseguir andar mas não interagir no celular.
  // Todo teste anterior usava __GAME.key('Space'): a lógica estava provada, o
  // botão nunca. Aqui o handler registrado em bindTouch() é acionado de fato.
  place(24, 10, 'up');
  els.btnA.fire('pointerdown');
  pump(30);
  assert(G.mode === 'dialog', 'tocar no botão A abre a conversa (caminho real do DOM)');
  assert(els.btnA.classList.contains('on'), 'o botão A acende ao ser tocado');
  els.btnA.fire('pointerup');
  assert(!els.btnA.classList.contains('on'), 'o botão A apaga ao soltar');
  G.key('Escape'); G.keyUp('Escape'); pump(30);

  // apertar A sem nada à frente precisa dar retorno, não silêncio
  place(20, 20, 'down');
  els.btnA.fire('pointerdown');
  els.btnA.fire('pointerup');
  pump(30);
  assert(G.mode === 'play', 'A no vazio não abre diálogo');
  assert(els.toast.classList.contains('visible'),
    'A no vazio ensina o posicionamento em vez de falhar em silêncio');

  // ---------- sair do diálogo no meio ----------
  place(24, 10, 'up');
  G.key('Space'); G.keyUp('Space'); pump(30);
  assert(G.mode === 'dialog', 'diálogo da WAIC abre');
  G.key('Escape'); G.keyUp('Escape'); pump(30);
  assert(G.mode === 'play', 'Escape devolve o controle ao jogador');
  assert(G.dlg === null && !els.dialogue.classList.contains('visible'),
    'a caixa some ao sair da conversa');
  assert(!G.fired.waicDoor && !G.chaptersDone.waic,
    'sair no meio NÃO credita a tarefa');

  // Escape com o Diário aberto fecha o Diário, sem mexer no jogo
  G.panel(true); pump(16);
  G.key('Escape'); G.keyUp('Escape'); pump(16);
  assert(!els.panel.classList.contains('visible') && G.mode === 'play',
    'Escape fecha o Diário quando ele está aberto');

  // cap. 2 WAIC — e prova que a conversa abandonada continua disparável
  interactAt(24, 10, 'up');
  assert(G.chaptersDone.waic, 'cap. 2 (WAIC) concluído — a conversa abandonada foi refeita');

  // NPC da WAIC fala
  interactAt(26, 12, 'up');
  assert(G.fired.dweck, 'NPC Ministra Dweck interage');

  // banners da Unitree na avenida: a 9ª foto do álbum, e as quatro chaves
  interactAt(26, 18, 'right');
  assert(G.fired.bannersUnitree, 'banners da Unitree interagem');
  assert(G.photos.unitree, 'foto dos banners (Templo Jing’an) coletada');

  // cap. 3 Minhang
  interactAt(38, 9, 'up');
  interactAt(41, 12, 'up');  // NPC guiaStic
  assert(G.chaptersDone.minhang, 'cap. 3 (Minhang) concluído');

  // cap. 5 Auditório + posters
  interactAt(9, 29, 'up');
  assert(G.chaptersDone.auditorio, 'cap. 5 (auditório) concluído');
  interactAt(6, 20, 'down');
  assert(G.fired.posterHardware, 'pôster de hardware interage');

  // aprofundamento opcional: o conteúdo longo não some, fica atrás de "Saber mais"
  place(6, 20, 'down');
  G.key('Space'); G.keyUp('Space'); pump(30);
  const nCore = G.dlg.beats.length, nExtra = G.dlg.extra.length;
  assert(nExtra > 0, 'diálogo longo guarda falas extras');
  for (let i = 0; i < 200 && G.dlg && !G.dlg.choosing; i++) { G.key('Space'); G.keyUp('Space'); pump(30); }
  assert(G.dlg && G.dlg.choosing, 'ao fim do diálogo oferece "Saber mais"');
  assert(!/linkOut/.test(els.dlgChoices.innerHTML),
    'fora da introdução o jogo não convida a sair para o texto');
  G.key('ArrowRight'); G.keyUp('ArrowRight');
  G.key('Space'); G.keyUp('Space'); pump(30);
  assert(G.dlg && G.dlg.beats.length === nCore + nExtra, 'aprofundamento acrescenta todas as falas extras');
  advanceAll();
  assert(G.mode === 'play', 'diálogo fecha após o aprofundamento');

  // sair durante a escolha "Seguir viagem / Saber mais"
  place(6, 20, 'down');
  G.key('Space'); G.keyUp('Space'); pump(30);
  for (let i = 0; i < 200 && G.dlg && !G.dlg.choosing; i++) { G.key('Space'); G.keyUp('Space'); pump(30); }
  assert(G.dlg && G.dlg.choosing, 'chegou à escolha de aprofundamento');
  G.key('Escape'); G.keyUp('Escape'); pump(30);
  assert(G.mode === 'play' && els.dlgChoices.innerHTML === '',
    'sair durante a escolha limpa os botões');

  // ---------- ficha ----------
  // o teto move falas para a ficha em vez de apagá-las
  const convo = sandbox.window.DATA.conversation(['auditorio', 'painelCusto', 'painelZumbi']);
  assert(convo.core.length <= 5, 'conversa longa cabe em até 5 falas no fluxo');
  assert(convo.ficha && convo.ficha.id === 'auditorio', 'a conversa longa aponta para uma ficha');

  // reabrir a conversa do auditório e escolher "Ver a ficha"
  place(9, 29, 'up');
  G.key('Space'); G.keyUp('Space'); pump(30);
  for (let i = 0; i < 200 && G.dlg && !G.dlg.choosing; i++) { G.key('Space'); G.keyUp('Space'); pump(30); }
  assert(G.dlg && G.dlg.choosing && G.dlg.ficha, 'conversa com ficha oferece a escolha');
  const fichasAntes = Object.keys(G.fichas).length;
  G.key('ArrowRight'); G.keyUp('ArrowRight');       // seleciona "Ver a ficha"
  G.key('Space'); G.keyUp('Space'); pump(30);
  assert(G.mode === 'play', 'ao abrir a ficha, o diálogo se fecha (nunca empilham)');
  assert(G.fichaOpen, 'a ficha abre');
  assert(G.dlg === null && !els.dialogue.classList.contains('visible'), 'a caixa de diálogo some');
  assert(Object.keys(G.fichas).length === fichasAntes + 1, 'a ficha entra na coleção');

  // com a ficha aberta, o jogador não anda. Num trecho de estrada ABERTO —
  // senão o teste passaria à toa com o jogador encostado na porta.
  place(35, 30, 'right');
  const posF = { x: G.player.tx, y: G.player.ty };
  G.key('ArrowRight'); pump(400); G.keyUp('ArrowRight'); pump(30);
  assert(G.player.tx === posF.x && G.player.ty === posF.y, 'a ficha congela o movimento');

  // fechar a ficha devolve ao jogo
  G.key('Escape'); G.keyUp('Escape'); pump(30);
  assert(!G.fichaOpen && G.mode === 'play', 'fechar a ficha volta ao jogo');

  // reabrir a mesma ficha pelo Diário (aciona openFicha com origem 'panel')
  G.panel(true); pump(16);
  G.ficha('auditorio', 'panel'); pump(16);
  assert(G.fichaOpen, 'ficha reabre pelo Diário');
  G.key('Escape'); G.keyUp('Escape'); pump(16);
  assert(!G.fichaOpen && els.panel.classList.contains('visible'),
    'fechar a ficha aberta pelo Diário volta ao Diário');
  G.panel(false); pump(16);

  // cap. 6 Casa de chá
  interactAt(42, 29, 'up');
  assert(G.chaptersDone.chade, 'cap. 6 (casa de chá) concluído');

  // cap. 7 Jiao Tong & Bolsa de Dados
  place(33, 18, 'up');
  walkInto('up', 400);
  pump(900);
  assert(G.map.id === 'jiaotong', 'warp para jiaotong funciona');
  pump(700);
  advanceAll();
  interactAt(4, 4, 'up');  // sjtuCampus, na borda de baixo do bloco de servidores
  interactAt(19, 4, 'up'); // bolsaDados, na borda de baixo do painel
  assert(G.chaptersDone.jiaotong, 'cap. 7 (jiaotong) concluído após as 2 exibições');
  assert(G.photos.bolsaDados, 'foto da Bolsa de Dados coletada');

  // voltar e confirmar trem ainda bloqueado (faltam ainda cap. 8)
  place(12, 14, 'down');
  walkInto('down', 400);
  pump(900);
  assert(G.map.id === 'xangai', 'retorno a Xangai (jiaotong)');

  // gating do trem ANTES de completar Xangai (cap. 8 museu ainda falta)
  place(46, 16, 'up');
  G.key('ArrowUp'); pump(100); G.keyUp('ArrowUp'); pump(50);
  assert(G.mode === 'dialog', 'trem ainda bloqueado mostra aviso (gating cronológico)');
  advanceAll();
  assert(!G.chaptersDone.trem, 'cap. 9 (trem) ainda não concluído');

  // cap. 4 Pavilhão (warp + 4 exibições, uma com foto)
  place(24, 29, 'up');
  walkInto('up', 400);
  pump(500); // fade out + troca de mapa
  pump(500); // fade in
  assert(G.map.id === 'pavilhao', 'warp para o pavilhão funciona');
  pump(700);        // diálogo de entrada (onStep), em tempo de jogo
  advanceAll();
  interactAt(4, 3, 'up');
  assert(G.fired.huaweiPainel, 'painel Huawei (com foto) interage');
  assert(els.photoPanel.classList.contains('visible') === false, 'painel de foto fecha ao fim do diálogo');
  interactAt(9, 3, 'up');
  interactAt(19, 3, 'up');
  interactAt(11, 9, 'up');
  assert(G.chaptersDone.pavilhao, 'cap. 4 (pavilhão) concluído após as 4 exibições');

  // sair do pavilhão
  place(11, 16, 'down');
  walkInto('down', 400);
  pump(900);
  assert(G.map.id === 'xangai', 'retorno a Xangai');

  // cap. 8 Museu
  place(47, 8, 'up');
  walkInto('up', 400);
  pump(900);
  assert(G.map.id === 'museu', 'warp para o museu funciona');
  pump(700);
  advanceAll();
  interactAt(3, 2, 'up');
  interactAt(7, 2, 'up');
  interactAt(16, 12, 'up'); // robô do palco (na frente do palco)
  interactAt(18, 4, 'up');  // robô Fourier
  assert(G.chaptersDone.museu, 'cap. 8 (museu) concluído após as 4 exibições');

  // voltar e pegar o trem (agora liberado)
  place(10, 14, 'down');
  walkInto('down', 400);
  pump(900);
  assert(G.map.id === 'xangai', 'retorno a Xangai (museu)');
  // liberado, o trem deixa de ficar oculto: agora é o próprio objetivo (ganha o !)
  place(20, 15, 'down');
  assert(G.objective && G.objective.x === 46 && G.objective.y === 15,
    'liberado, o trem vira o objetivo apontado (com o !)');
  place(46, 16, 'up');
  walkInto('up', 400);
  pump(900);
  assert(G.map.id === 'pequim', 'trem leva a Pequim');
  assert(G.chaptersDone.trem, 'cap. 9 (trem) concluído');
  pump(800);
  assert(G.mode === 'dialog', 'narração de chegada a Pequim abre');
  advanceAll(); // diálogo de chegada

  // cap. 10 Grande Salão
  interactAt(21, 9, 'up');
  assert(G.chaptersDone.pequim, 'cap. 10 (Grande Salão) concluído');

  // cap. 11 Campus
  interactAt(36, 21, 'up');
  assert(G.chaptersDone.campus, 'cap. 11 (campus) concluído');

  // cap. 12 BAAI — o interior novo, alcançado pelo corredor que contorna
  // o campus pela coluna x=42
  place(37, 10, 'up');
  walkInto('up', 400);
  pump(900);
  assert(G.map.id === 'baai', 'warp para a Academia de IA de Pequim funciona');
  pump(700);
  advanceAll();                 // baaiEntrada (onStep)
  interactAt(4, 4, 'up');       // baaiArranjo, na borda de baixo do painel
  interactAt(19, 4, 'up');      // baaiFlagOS, na borda de baixo do painel
  assert(G.chaptersDone.baai, 'cap. 12 (BAAI) concluído após as 2 exibições');

  // sair do laboratório de volta a Pequim
  place(12, 14, 'down');
  walkInto('down', 400);
  pump(900);
  assert(G.map.id === 'pequim', 'volta da BAAI para Pequim');

  // cap. 13 Seminário Brasil–China
  interactAt(7, 9, 'up');
  assert(G.chaptersDone.seminario, 'cap. 13 (seminário Brasil–China) concluído');

  // o hotel só libera depois dos dois capítulos novos
  interactAt(6, 30, 'up');
  assert(G.chaptersDone.hotel, 'cap. 14 (hotel) concluído');
  pump(1500);   // encerramento é agendado 1200ms (de jogo) após o capítulo final
  assert(G.mode === 'ending', 'tela de encerramento aparece');
  assert(Object.keys(G.chaptersDone).length === 14, '14/14 capítulos (100%)');

  // volta ao título, save existe, continuar funciona
  G.key('Enter'); G.keyUp('Enter');
  pump(50);
  assert(G.mode === 'title', 'volta à tela de título');
  // havendo save, CONTINUAR já vem selecionado (um toque a menos no celular)
  G.key('Enter'); G.keyUp('Enter');
  pump(100);
  assert(G.mode === 'play' && G.chaptersDone.hotel, 'CONTINUAR restaura o progresso salvo');
  assert(Object.keys(G.photos).length === 9, 'as 9 fotos foram para o álbum e sobreviveram ao save');
  assert(G.fichas.auditorio, 'a ficha vista sobreviveu ao save/CONTINUAR');

  // ---------- regressões de estado ----------
  // 1. Uma caixa de diálogo aberta não pode sobreviver à troca de tela. Se
  //    sobrevivesse, reapareceria por cima da partida nova — e um toque nela
  //    creditaria progresso que o jogador não fez.
  place(12, 26, 'up');
  G.key('Space'); G.keyUp('Space'); pump(30);
  assert(G.mode === 'dialog', 'diálogo aberto (placa do hotel)');
  G.toTitle();
  pump(50);
  assert(G.mode === 'title', 'volta ao título mesmo com diálogo aberto');
  assert(G.dlg === null, 'a caixa de diálogo é desmontada na troca de tela');
  assert(!els.dialogue.classList.contains('visible'), 'a caixa some da tela');

  G.key('ArrowUp'); G.keyUp('ArrowUp');      // seleciona NOVO JOGO
  G.key('Enter'); G.keyUp('Enter');
  pump(800);
  assert(G.mode === 'dialog' && Object.keys(G.chaptersDone).length === 0,
    'a partida nova começa limpa, com a própria introdução');

  // Sair da introdução não pode virar beco sem saída: ela é um gatilho de
  // pisada no ponto de partida, então basta sair do tile e voltar.
  G.key('Escape'); G.keyUp('Escape'); pump(30);
  assert(G.mode === 'play' && !G.chaptersDone.aeroporto,
    'sair da introdução não credita o capítulo 1');
  place(9, 9, 'up');       // um tile abaixo do ponto de partida...
  walkInto('up', 300);     // ...e volta pisando em (9,8)
  assert(G.player.tx === 9 && G.player.ty === 8, 'voltou ao ponto de partida');
  pump(600);
  assert(G.mode === 'dialog', 'pisar de novo no ponto de partida reabre a introdução');
  advanceAll();
  assert(G.chaptersDone.aeroporto, 'ler a introdução até o fim conclui o capítulo 1');

  // 2. Teclas não podem grudar quando a janela perde o foco (o keyup vai
  //    para outra janela e o jogador sairia andando sozinho).
  // trecho de estrada livre para o leste: sem isso o teste passaria à toa,
  // com o jogador simplesmente esbarrando num prédio
  place(35, 30, 'right');
  G.key('ArrowRight');                             // segura a tecla...
  pump(200);
  assert(G.player.tx > 35, 'jogador anda com a tecla pressionada (sanidade)');
  (listeners['blur'] || []).forEach(fn => fn());   // ...e a janela perde o foco
  const posBlur = { x: G.player.tx, y: G.player.ty };
  pump(900);
  assert(G.player.tx === posBlur.x && G.player.ty === posBlur.y,
    'perder o foco solta as teclas (o jogador não anda sozinho)');
  G.keyUp('ArrowRight');

  // ---------- minimapa ----------
  // Categorias: o sinal essencial é caminhável x obstáculo
  assert(G.kindOf('water') === 'water' && G.kindOf('tree') === 'veg' &&
    G.kindOf('grass') === 'ground' && G.kindOf('doorB') === 'door',
    'tiles caem nas categorias esperadas');
  assert(G.kindOf('roofTR') === 'wall', 'tile sólido sem entrada explícita vira obstáculo');
  assert(G.kindOf('tileQueNaoExiste') === 'floor', 'tile desconhecido não-sólido vira piso');

  // A resolução acompanha o tamanho da grade para a caixa ficar estável
  G.teleport('xangai', 9, 8, 'down'); pump(30);
  assert(G.mini.w === 52 * 2 && G.mini.h === 36 * 2,
    'minimapa de Xangai usa 2px por tile (104x72)');
  G.teleport('museu', 10, 13, 'up'); pump(30);
  assert(G.mini.w === 22 * 5 && G.mini.h === 16 * 5,
    'minimapa do Museu usa 5px por tile (110x80) — caixa estável entre mapas');
  advanceAll();

  // Trocar a paleta reconstrói o minimapa junto com os tiles
  const revAntes = G.mini.rev;
  G.key('KeyC'); G.keyUp('KeyC'); pump(30);
  assert(G.mini.rev > revAntes, 'trocar a paleta reconstrói o minimapa');
  G.key('KeyC'); G.keyUp('KeyC'); pump(30);

  // Recolher/expandir e persistência
  assert(G.mini.open, 'minimapa começa visível');
  G.minimap(false); pump(16);
  assert(!G.mini.open && els.minimapWrap.classList.contains('closed'),
    'recolher esconde o minimapa');
  G.minimap(true); pump(16);
  assert(G.mini.open, 'expandir traz o minimapa de volta');

  // O painel precisa sobreviver mesmo sem toDataURL (stub de navegador)
  G.panel(true); pump(16);
  assert(els.panelInner.innerHTML.length > 0,
    'Diário monta mesmo sem suporte a toDataURL');
  G.panel(false); pump(16);

  // ---------- responsividade ----------
  // o canvas deve acompanhar a proporção do palco, sem distorcer
  function relayout(w, h) {
    sandbox.window.innerWidth = w;
    sandbox.window.innerHeight = h;
    (listeners['resize'] || []).forEach(fn => fn());
    pump(30);
    return els.game.width / els.game.height;
  }
  const retrato = relayout(390, 780);
  assert(Math.abs(retrato - 390 / 780) < 0.02, 'retrato de celular: proporção do canvas acompanha a tela');
  const paisagem = relayout(780, 390);
  assert(Math.abs(paisagem - 780 / 390) < 0.02, 'paisagem de celular: proporção do canvas acompanha a tela');
  assert(els.game.width * els.game.height <= 1400 * 1400,
    'resolução interna limitada (desempenho em celular)');
  const tablet = relayout(1024, 768);
  assert(Math.abs(tablet - 1024 / 768) < 0.02, 'tablet/desktop: proporção do canvas acompanha a tela');

  console.log(failures === 0 ? '\nE2E: TODOS OS TESTES PASSARAM ✔' : `\nE2E: ${failures} falha(s)`);
  process.exit(failures === 0 ? 0 : 1);
})().catch(e => { console.error('E2E quebrou:', e); process.exit(1); });
