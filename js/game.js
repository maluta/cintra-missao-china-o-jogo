/* ============================================================
 * game.js — Motor do jogo (loop, movimento, câmera, diálogos)
 *
 * Estilo Pokémon Yellow: grade de tiles, câmera que segue o
 * jogador, caixas de texto curtas com máquina de escrever.
 *
 * Decisões de arquitetura:
 *  · O mundo é desenhado no <canvas>; a interface (diálogo, HUD,
 *    diário) vive no DOM. Isso desacopla a escala do pixel art
 *    da escala da tipografia — essencial em telas pequenas.
 *  · O mapa é pré-renderizado num canvas offscreen: cada frame
 *    custa 1 drawImage em vez de um por tile.
 *  · A resolução do canvas é derivada do tamanho real do palco,
 *    então o jogo preenche qualquer tela sem distorção.
 * ============================================================ */
(function () {
  'use strict';

  var TS = 16;            // tamanho do tile (px de mundo)
  var STEP_MS = 165;      // duração de um passo (1 tile)
  var RUN_MS = 100;       // idem, correndo
  var TURN_MS = 75;       // giro no lugar antes de andar
  var SAVE_KEY = 'mc2026_save_v2';

  // Escala/resolução — recalculadas em layout()
  var SCALE = 3, W = 768, H = 576, viewPxW = 256, viewPxH = 192;

  var canvas, ctx;
  var mapCanvas = null;         // mapa pré-renderizado (tiles + decors)
  var mode = 'title';           // title | play | dialog | warp | ending
  var map = null;
  var npcs = [];
  var player = null;
  var cam = { x: 0, y: 0, bias: 0 };
  var keys = {};
  var touchDir = null;          // direção mantida pelo direcional de toque
  var touchRun = false;
  var fired = {};               // ids de interações já disparadas
  var chaptersDone = {};
  var photosSeen = {};
  var dlg = null;
  var warp = null;
  var banner = null;
  var titleSel = 0;
  var titleRects = [];
  var hasSave = false;
  var endingTimer = 0;
  var lastTime = 0;
  var blink = 0;
  var bumpCd = 0;
  var panelOpen = false;
  var lastName = null, lastText = null, lastFaceKey = null;
  var isTouchDevice = false;
  var fichaOpen = false;

  // ------------------------------------------------------------
  // Rótulo da tecla de ação.
  //
  // Amarrado ao MESMO isTouchDevice que aplica body.touch e, por ele,
  // decide se os controles de toque aparecem (css/style.css:481). Essa
  // amarração é o ponto: no desktop os botões A/B ficam ocultos, e o jogo
  // mandava "Aperte A" — instrução para um botão que não está na tela.
  // Seguindo a mesma flag, texto e tela não têm como divergir, inclusive
  // nos híbridos (notebook com toque mostra os botões E diz "A").
  // ------------------------------------------------------------
  function rotuloAcao() { return isTouchDevice ? 'A' : 'ESPAÇO'; }
  var fichaKey = null;           // ficha aberta agora
  var fichaFrom = null;          // 'panel' | 'dialog' — para onde voltar ao fechar
  var fichasSeen = {};
  var pending = [];             // fila de ações agendadas em tempo de jogo
  var booted = false;
  var miniCanvas = null;        // minimapa pré-renderizado (1 categoria por tile)
  var miniPxSize = 2;
  var miniRev = 0;              // muda quando o minimapa é reconstruído
  var lastMiniKey = null;
  var minimapOpen = true;
  var NPC_IDS = [];             // todos os NPCs do mundo (para estatística)

  // ------------------------------------------------------------
  // Utilidades tolerantes a ambiente sem DOM completo (testes)
  // ------------------------------------------------------------
  function $(id) { return document.getElementById(id); }

  function bodyClass(name, on) {
    var b = typeof document !== 'undefined' && document.body;
    if (!b || !b.classList) return;
    if (on) b.classList.add(name); else b.classList.remove(name);
  }

  function on(el, ev, fn) { if (el && el.addEventListener) el.addEventListener(ev, fn); }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Agendamento em TEMPO DE JOGO. Um setTimeout comum corre em tempo de
  // relógio, mas o estado do jogo avança em tempo de requestAnimationFrame —
  // que congela em segundo plano. Quando os dois relógios divergem, uma ação
  // agendada dispara no modo errado e some. Esta fila só é consumida quando
  // o jogo está de fato em 'play'.
  // É uma fila, não um slot: uma troca de mapa pode agendar ao mesmo tempo
  // a narração de chegada e o gatilho de entrada do interior.
  function later(fn, ms) { pending.push({ fn: fn, t: ms }); }

  function updatePending(dt) {
    if (!pending.length || mode !== 'play') return;
    var due = [], i;
    for (i = 0; i < pending.length; i++) {
      pending[i].t -= dt;
      if (pending[i].t <= 0) due.push(pending[i]);
    }
    if (!due.length) return;
    pending = pending.filter(function (p) { return due.indexOf(p) < 0; });
    // uma ação pode abrir diálogo e mudar o modo: as demais ficam para depois
    for (i = 0; i < due.length; i++) {
      if (i > 0 && mode !== 'play') { pending.push(due[i]); continue; }
      due[i].fn();
    }
  }

  function chapterList() { return window.DATA.CHAPTERS; }

  // Capítulo → ids exigidos, derivado das tarefas (fonte única de verdade)
  function reqsOf(chId) {
    return (window.DATA.TASKS[chId] || []).map(function (t) { return t.id; });
  }

  function nextChapter() {
    var list = chapterList();
    for (var i = 0; i < list.length; i++)
      if (!chaptersDone[list[i].id]) return list[i];
    return null;
  }

  // Próxima tarefa pendente (o "objetivo" mostrado na HUD)
  function currentTask() {
    var ch = nextChapter();
    if (!ch) return null;
    var tasks = window.DATA.TASKS[ch.id] || [];
    if (!tasks.length) return null;   // capítulo sem tarefas não vira crash
    for (var i = 0; i < tasks.length; i++)
      if (!fired[tasks[i].id]) return { ch: ch, task: tasks[i] };
    return { ch: ch, task: tasks[0] };
  }

  // Em que mapa vive um id de interação (para orientar o jogador)
  function mapOfId(id) {
    var maps = window.WORLD.MAPS, k, m, i;
    for (k in maps) {
      m = maps[k];
      for (i = 0; i < m.triggers.length; i++) if (m.triggers[i].id === id) return m;
      for (i = 0; i < m.npcs.length; i++) if (m.npcs[i].id === id) return m;
      for (i = 0; i < m.warps.length; i++) if (m.warps[i].id === id) return m;
    }
    return null;
  }

  // Coordenada de um id no mapa atual (marcador ❗ e bússola)
  // Warps abrem só de andar por cima; gatilhos e NPCs exigem o botão A.
  // Sem isso o chip diz "o quê" mas nunca "como".
  function verboDeTarefa(id) {
    if (!map) return '';
    var i;
    for (i = 0; i < map.warps.length; i++)
      if (map.warps[i].id === id) return '';        // entrar é só caminhar até lá
    for (i = 0; i < map.triggers.length; i++)
      if (map.triggers[i].id === id) return map.triggers[i].onStep ? '' : 'Aperte ' + rotuloAcao() + ' · ';
    for (i = 0; i < npcs.length; i++)
      if (npcs[i].id === id) return 'Aperte ' + rotuloAcao() + ' · ';
    return '';                                      // alvo em outro mapa: só o rótulo
  }

  function spotOfId(id) {
    var i;
    for (i = 0; i < map.triggers.length; i++)
      if (map.triggers[i].id === id) return { x: map.triggers[i].x, y: map.triggers[i].y };
    for (i = 0; i < map.warps.length; i++)
      if (map.warps[i].id === id) return { x: map.warps[i].x, y: map.warps[i].y };
    for (i = 0; i < npcs.length; i++)
      if (npcs[i].id === id) return { x: npcs[i].tx, y: npcs[i].ty };
    return null;
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        map: map.id, x: player.tx, y: player.ty, dir: player.dir,
        fired: Object.keys(fired), chapters: Object.keys(chaptersDone),
        photos: Object.keys(photosSeen),
        fichas: Object.keys(fichasSeen),
        palette: window.SPR.getPalette(), muted: window.SFX.muted,
        mini: minimapOpen
      }));
    } catch (e) { /* sem storage, segue o jogo */ }
  }

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!s || !window.WORLD.MAPS[s.map]) return null;
      return s;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------
  // Layout responsivo
  // A resolução interna acompanha o retângulo do palco, então
  // não há distorção nem barras pretas em nenhuma proporção.
  // ------------------------------------------------------------
  function stageSize() {
    var sw = 0, sh = 0, r;
    if (canvas && canvas.getBoundingClientRect) {
      r = canvas.getBoundingClientRect();
      if (r && r.width) { sw = r.width; sh = r.height; }
    }
    if (!sw && typeof window !== 'undefined') { sw = window.innerWidth || 0; sh = window.innerHeight || 0; }
    return { w: sw || 800, h: sh || 600 };
  }

  function layout() {
    var s = stageSize();

    // Enquadramento: em vez de fixar uma escala, fixamos quantos tiles
    // podem caber. "upper" garante que nunca vejamos MENOS que o mínimo
    // de tiles (senão o mundo some); "lower" garante que nunca vejamos
    // MAIS que o máximo (senão o personagem vira uma formiga no celular).
    var upper = Math.min(s.w / 8.5, s.h / 9.5);   // tiles maiores possíveis
    var lower = Math.max(s.w / 18, s.h / 17);     // tiles menores possíveis
    var tileCss = 48;                             // tamanho confortável ao toque
    if (tileCss < lower) tileCss = lower;
    // o teto vence o piso: em telas muito alongadas preferimos tiles
    // grandes e um campo de visão comprido a sprites minúsculos
    if (tileCss > upper) tileCss = upper;
    tileCss = Math.max(tileCss, 18);
    var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    SCALE = clamp(Math.round(tileCss * Math.min(dpr, 2) / TS), 2, 4);

    W = Math.round(s.w / tileCss * TS * SCALE);
    H = Math.round(s.h / tileCss * TS * SCALE);

    // teto de preenchimento para manter fluidez em aparelhos modestos
    var MAXPX = 1400 * 1400;
    if (W * H > MAXPX) {
      var k = Math.sqrt(MAXPX / (W * H));
      W = Math.round(W * k); H = Math.round(H * k);
    }
    W = Math.max(160, W); H = Math.max(120, H);

    canvas.width = W; canvas.height = H;
    if (ctx) ctx.imageSmoothingEnabled = false;
    viewPxW = W / SCALE; viewPxH = H / SCALE;
    if (map && player) snapCamera();
  }

  // ------------------------------------------------------------
  // Mapa / colisão
  // ------------------------------------------------------------
  function tileAt(x, y) {
    if (y < 0 || y >= map.grid.length || x < 0 || x >= map.grid[0].length) return 'tree';
    return map.grid[y][x];
  }

  function warpAt(x, y) {
    for (var i = 0; i < map.warps.length; i++)
      if (map.warps[i].x === x && map.warps[i].y === y) return map.warps[i];
    return null;
  }

  function npcAt(x, y) {
    for (var i = 0; i < npcs.length; i++)
      if (npcs[i].tx === x && npcs[i].ty === y) return npcs[i];
    return null;
  }

  function decorSolidAt(x, y) {
    for (var i = 0; i < map.decors.length; i++) {
      var s = map.decors[i].solid;
      if (!s) continue;
      if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) return true;
    }
    return false;
  }

  function walkable(x, y, forNpc) {
    if (warpAt(x, y)) return !forNpc; // jogador pode pisar em warp; NPC não
    if (window.WORLD.SOLID[tileAt(x, y)]) return false;
    if (decorSolidAt(x, y)) return false;
    if (npcAt(x, y)) return false;
    if (player && player.tx === x && player.ty === y) return false;
    return true;
  }

  function reqsMet(obj) {
    if (!obj.requires) return true;
    for (var i = 0; i < obj.requires.length; i++)
      if (!chaptersDone[obj.requires[i]]) return false;
    return true;
  }

  // ------------------------------------------------------------
  // Diálogo (DOM)
  // ------------------------------------------------------------
  function beatsFor(ids, part) {
    if (!Array.isArray(ids)) ids = [ids];
    var out = [];
    ids.forEach(function (id) {
      var b = window.DATA.beatsFor(id);
      if (b) out = out.concat(b[part]);
    });
    return out;
  }

  function openDialogue(beats, after, extra, ficha, link) {
    if (!beats || !beats.length) beats = [{ who: 'NARRADOR', text: '...' }];
    mode = 'dialog';
    dlg = {
      beats: beats, extra: extra || [], i: 0, chars: 0, t: 0,
      after: after || null, choosing: false, sel: 0, usedExtra: false,
      ficha: ficha || null, link: link || null
    };
    lastName = lastText = lastFaceKey = null;
    releaseTouch();          // o direcional some da tela: não deixe input preso
    bodyClass('dialog', true);
    var d = $('dialogue');
    if (d && d.classList) { d.classList.add('visible'); d.classList.remove('choosing', 'ready'); }
    showBeatPhoto();
    paintDialogue();
  }

  // Avisos de área bloqueada também passam pelo fatiador: nenhuma
  // caixa do jogo mostra um parágrafo inteiro de uma vez.
  function lockedBeats(text) {
    return window.DATA.beatsOf(text || 'Ainda não é hora daqui.')
      .map(function (t) { return { who: 'DIÁRIO', text: t }; });
  }

  // Abre um diálogo a partir de ids. A conversa é montada por DATA:
  // concatena os beats, aplica o teto de falas e anexa a ficha (se houver).
  function openById(ids, after) {
    var c = window.DATA.conversation(ids);
    openDialogue(c.core, after, c.extra, c.ficha, c.link);
  }

  function showBeatPhoto() {
    var panel = $('photoPanel');
    var beat = dlg.beats[dlg.i];
    if (beat && beat.foto && window.DATA.PHOTOS[beat.foto]) {
      var ph = window.DATA.PHOTOS[beat.foto];
      var img = $('photoImg'), cap = $('photoCap');
      if (img) img.src = ph.src;
      if (cap) cap.textContent = ph.cap;
      if (panel && panel.classList) panel.classList.add('visible');
      window.SFX.shutter();
      if (!photosSeen[beat.foto]) {
        photosSeen[beat.foto] = true;
        var n = Object.keys(photosSeen).length;
        toast('📷 Foto no álbum (' + n + '/' + window.DATA.ALBUM_ORDER.length + ')');
        save();
      }
    } else if (panel && panel.classList) {
      panel.classList.remove('visible');
    }
  }

  // Retrato + estilo da caixa. Depende só de quem fala, então é
  // atualizado na troca de falante, não a cada caractere. A chave inclui
  // a paleta porque a tecla C troca a paleta durante o diálogo, e o
  // sprite do retrato muda junto.
  function paintSpeaker(who) {
    var box = $('dialogue');
    if (box && box.classList) {
      box.classList.remove('narrador', 'placa', 'sistema', 'comFace');
      box.classList.add(window.DATA.speakerKind(who));
    }
    var face = window.DATA.speakerFace(who);
    var cv = $('dlgFace');
    if (cv) {
      if (face) {
        var img = window.SPR.chr(face, 'down', 0);
        cv.width = img.width; cv.height = img.height;
        var g = cv.getContext('2d');
        if (g && g.drawImage) { g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0); }
        if (box && box.classList) box.classList.add('comFace');
      } else if (cv.getContext) {
        var g2 = cv.getContext('2d');
        if (g2 && g2.clearRect) g2.clearRect(0, 0, cv.width, cv.height);
      }
    }
  }

  function paintDialogue() {
    if (!dlg) return;
    var beat = dlg.beats[dlg.i];
    if (!beat) return;
    var nameEl = $('dlgName'), textEl = $('dlgText'), box = $('dialogue');
    var faceKey = beat.who + ':' + window.SPR.getPalette();
    if (nameEl && lastFaceKey !== faceKey) {
      nameEl.textContent = beat.who;
      lastName = beat.who;
      lastFaceKey = faceKey;
      paintSpeaker(beat.who);
    }
    var shown = beat.text.slice(0, Math.floor(dlg.chars));
    if (textEl && shown !== lastText) { textEl.textContent = shown; lastText = shown; }
    if (box && box.classList) {
      var done = Math.floor(dlg.chars) >= beat.text.length;
      if (done && !dlg.choosing) box.classList.add('ready'); else box.classList.remove('ready');
    }
  }

  function paintChoices() {
    var el = $('dlgChoices'), box = $('dialogue');
    if (box && box.classList) box.classList.add('choosing');
    if (!el) return;
    // com ficha, o segundo botão abre a tela de dados em vez de rolar texto
    var b1 = dlg.ficha ? '📋 Ver a ficha' : '📖 Saber mais';
    // O link sai do jogo (nova aba) e por isso não é uma escolha: não tem
    // `data-i`, então o handler de #dlgChoices o ignora e o `<a>` segue seu
    // href. O toque também não avança a conversa — #dialogue não trata
    // pointerdown enquanto `choosing`.
    var out = dlg.link
      ? '<a class="linkOut" href="' + dlg.link.href + '" target="_blank" rel="noopener">' +
        esc(dlg.link.label) + '</a>'
      : '';
    el.innerHTML =
      '<button data-i="0" class="' + (dlg.sel === 0 ? 'sel' : '') + '">▶ Seguir viagem</button>' +
      '<button data-i="1" class="' + (dlg.sel === 1 ? 'sel' : '') + '">' + b1 + '</button>' +
      out;
  }

  // Desmonta a caixa de diálogo sem tocar em `mode` nem executar o `after`.
  // Usada tanto no fim normal de uma conversa quanto ao trocar de tela —
  // sem isso, uma caixa aberta sobrevive ao encerramento e reaparece por
  // cima da partida seguinte.
  function teardownDialogue() {
    var panel = $('photoPanel'), box = $('dialogue'), choices = $('dlgChoices');
    if (panel && panel.classList) panel.classList.remove('visible');
    if (box && box.classList) box.classList.remove('visible', 'choosing', 'ready');
    if (choices) choices.innerHTML = '';
    bodyClass('dialog', false);
    lastName = lastText = lastFaceKey = null;
    dlg = null;
    releaseTouch();
  }

  function closeDialogue() {
    var after = dlg ? dlg.after : null;
    teardownDialogue();
    mode = 'play';
    if (after) after();
    updateHUD();
  }

  // Sai da conversa no meio e devolve o controle ao jogador.
  // NÃO executa o `after` — é ele quem chama markFired —, então a tarefa
  // continua pendente e o ❗ segue no mapa, pronta para ser refeita.
  // Som diferente do confirm: o jogador precisa perceber que não creditou.
  function abortDialogue() {
    if (!dlg) return;
    teardownDialogue();
    mode = 'play';
    window.SFX.blip();
    updateHUD();
  }

  function advanceDialogue() {
    if (!dlg) return;
    if (dlg.choosing) { confirmChoice(); return; }
    var beat = dlg.beats[dlg.i];
    var total = beat.text.length;
    if (dlg.chars < total) { dlg.chars = total; paintDialogue(); return; } // completa a fala
    if (dlg.i < dlg.beats.length - 1) {
      dlg.i++; dlg.chars = 0;
      window.SFX.confirm();
      showBeatPhoto();
      paintDialogue();
    } else if ((dlg.extra.length || dlg.ficha) && !dlg.usedExtra) {
      dlg.choosing = true; dlg.sel = 0;
      window.SFX.blip();
      paintChoices();
    } else {
      window.SFX.confirm();
      closeDialogue();
    }
  }

  function moveChoice(delta) {
    if (!dlg || !dlg.choosing) return;
    dlg.sel = (dlg.sel + delta + 2) % 2;
    window.SFX.blip();
    paintChoices();
  }

  function confirmChoice() {
    var box = $('dialogue');
    window.SFX.confirm();
    if (dlg.sel === 1 && dlg.ficha) {
      // "Ver a ficha": encerra a conversa (credita o capítulo, como
      // "Seguir viagem") e ABRE a ficha — nunca há diálogo e ficha juntos
      var key = dlg.ficha.id;
      dlg.choosing = false;
      if (box && box.classList) box.classList.remove('choosing');
      closeDialogue();
      openFicha(key, 'dialog');
    } else if (dlg.sel === 1) {
      dlg.beats = dlg.beats.concat(dlg.extra);
      dlg.usedExtra = true;
      dlg.choosing = false;
      dlg.i++; dlg.chars = 0;
      if (box && box.classList) box.classList.remove('choosing');
      showBeatPhoto();
      paintDialogue();
    } else {
      dlg.choosing = false;
      if (box && box.classList) box.classList.remove('choosing');
      closeDialogue();
    }
  }

  // ------------------------------------------------------------
  // Interações / capítulos
  // ------------------------------------------------------------
  function markFired(id, skipSave) {
    if (!id || fired[id]) return;
    fired[id] = true;
    checkChapters();
    updateHUD();
    // durante um warp a posição do jogador ainda é a do tile de porta:
    // salvar aqui gravaria o jogador "dentro da porta" do mapa antigo.
    // O save acontece assim que a transição termina (updateWarp).
    if (!skipSave) save();
  }

  function checkChapters() {
    chapterList().forEach(function (ch) {
      if (chaptersDone[ch.id]) return;
      var reqs = reqsOf(ch.id);
      if (!reqs.length) return;
      for (var i = 0; i < reqs.length; i++) if (!fired[reqs[i]]) return;
      chaptersDone[ch.id] = true;
      onChapterDone(ch);
    });
    updateHUD();
  }

  function onChapterDone(ch) {
    window.SFX.jingle();
    toast('✔ Cap. ' + ch.num + ' · ' + ch.title);
    // também em tempo de jogo: se o jogador emendar outra conversa,
    // o encerramento espera em vez de cortar a fala no meio
    if (ch.id === 'hotel') later(startEnding, 1200);
  }

  function fireTrigger(t) {
    if (t.once && fired[t.id]) return;
    if (!reqsMet(t)) {
      openDialogue(lockedBeats(t.lockedText));
      return;
    }
    openById(t.dlg, function () { markFired(t.id); });
  }

  function talkToNpc(n) {
    // NPC vira para o jogador
    var dx = player.tx - n.tx, dy = player.ty - n.ty;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    openById(n.dlg, function () { markFired(n.id); });
  }

  // Tile que o jogador encara. Durante um passo, player.tx/ty já apontam para o
  // DESTINO (ver tryMove), enquanto o boneco ainda é desenhado saindo de fx/fy —
  // mirar a partir de tx miraria dois tiles à frente do que se vê na tela. E
  // como o passo é reemitido no mesmo quadro em que termina, quem segura o
  // direcional fica em `moving` quase o tempo todo: exatamente a pegada de
  // celular (um polegar no direcional, outro no A).
  function tileEncarado() {
    var ox = player.moving ? player.fx : player.tx;
    var oy = player.moving ? player.fy : player.ty;
    return {
      x: ox + (player.dir === 'left' ? -1 : player.dir === 'right' ? 1 : 0),
      y: oy + (player.dir === 'up' ? -1 : player.dir === 'down' ? 1 : 0)
    };
  }

  // O que está no tile encarado, se for interagível com A. Usado tanto pelo
  // interact() quanto pelo prompt "A" desenhado sobre o alvo.
  function alvoNaFrente() {
    var f = tileEncarado();
    var n = npcAt(f.x, f.y);
    if (n) return n;
    for (var i = 0; i < map.triggers.length; i++) {
      var t = map.triggers[i];
      if (t.x === f.x && t.y === f.y && !t.onStep) return t;
    }
    return null;
  }

  // Depois que o jogador acerta uma interação ele entendeu a mecânica: daí em
  // diante só o som basta, repetir o aviso viraria ruído.
  var jaInteragiu = false;
  var dicasDadas = 0;

  function interact() {
    var alvo = alvoNaFrente();
    if (alvo) {
      jaInteragiu = true;
      if (alvo.char) talkToNpc(alvo); else fireTrigger(alvo);
      return;
    }
    // Nada à frente. Antes daqui não saía absolutamente nada — nem som, nem
    // aviso — e o jogador concluía que o botão A estava quebrado.
    bump();
    if (!jaInteragiu && dicasDadas < 3) {
      dicasDadas++;
      toast('Fique ao lado do alvo e vire para ele antes de ' +
        (isTouchDevice ? 'tocar em A' : 'apertar ESPAÇO'));
    }
  }

  function checkStep() {
    for (var i = 0; i < map.triggers.length; i++) {
      var t = map.triggers[i];
      if (t.onStep && t.x === player.tx && t.y === player.ty && !(t.once && fired[t.id])) {
        fireTrigger(t);
        return;
      }
    }
    var w = warpAt(player.tx, player.ty);
    if (w) doWarp(w);
  }

  // ------------------------------------------------------------
  // Movimento
  // ------------------------------------------------------------
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function isRunning() {
    return !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyX || touchRun);
  }

  // Solta qualquer entrada mantida. Necessário porque o CSS esconde os
  // controles de toque quando um diálogo abre: o dedo pode estar pressionado
  // no momento em que o elemento sai da árvore, e o 'pointerup' nunca chega —
  // o personagem sairia andando (ou correndo) sozinho.
  function releaseTouch() {
    touchDir = null;
    touchRun = false;
    var b = $('btnB');
    if (b && b.classList) b.classList.remove('on');
    paintPad();
  }

  // Idem para o teclado: um Alt+Tab com a seta pressionada entrega o
  // 'keyup' para outra janela e a tecla ficaria grudada.
  function releaseAll() {
    keys = {};
    releaseTouch();
  }

  function tryMove(dir) {
    if (player.moving) return;
    // giro no lugar: virar não gasta um passo (como nos RPGs clássicos)
    if (player.dir !== dir) { player.dir = dir; player.turnT = TURN_MS; return; }
    if (player.turnT > 0) return;

    var d = DIRS[dir];
    var nx = player.tx + d[0], ny = player.ty + d[1];
    var w = warpAt(nx, ny);
    if (w && !reqsMet(w)) {
      bump();
      openDialogue(lockedBeats(w.lockedText));
      return;
    }
    if (!walkable(nx, ny, false)) { bump(); return; }
    player.moving = true;
    player.fx = player.tx; player.fy = player.ty;
    player.tx = nx; player.ty = ny;
    player.stepT = 0;
    player.stepDur = isRunning() ? RUN_MS : STEP_MS;
    player.stepCount = (player.stepCount || 0) + 1;
    player.frame = 1 + (player.stepCount % 2);
    window.SFX.step();
  }

  function bump() {
    if (bumpCd > 0) return;
    bumpCd = 260;
    window.SFX.bump();
  }

  function updatePlayer(dt) {
    if (bumpCd > 0) bumpCd -= dt;
    if (!player.moving) {
      if (player.turnT > 0) {
        player.turnT -= dt;
        if (player.turnT <= 0) {
          player.turnT = 0;
          var d0 = heldDir();
          if (d0) tryMove(d0);
        }
      }
      return;
    }
    player.stepT += dt;
    if (player.stepT >= player.stepDur) {
      player.moving = false;
      player.frame = 0;
      player.stepT = 0;
      checkStep();
      if (mode !== 'play') return; // diálogo/warp abriu
      var dir = heldDir();
      if (dir) tryMove(dir);       // movimento contínuo
    }
  }

  function heldDir() {
    if (touchDir) return touchDir;
    if (keys.ArrowUp || keys.KeyW) return 'up';
    if (keys.ArrowDown || keys.KeyS) return 'down';
    if (keys.ArrowLeft || keys.KeyA) return 'left';
    if (keys.ArrowRight || keys.KeyD) return 'right';
    return null;
  }

  function playerPixel() {
    if (!player.moving) return { x: player.tx * TS, y: player.ty * TS };
    var k = Math.min(1, player.stepT / player.stepDur);
    return {
      x: (player.fx + (player.tx - player.fx) * k) * TS,
      y: (player.fy + (player.ty - player.fy) * k) * TS
    };
  }

  function updateNpcs(dt) {
    npcs.forEach(function (n) {
      if (n.moving) {
        n.stepT += dt;
        if (n.stepT >= STEP_MS * 1.7) { n.moving = false; n.frame = 0; }
        return;
      }
      if (!n.box) return;
      n.timer -= dt;
      if (n.timer > 0) return;
      n.timer = 900 + Math.random() * 2200;
      var dirs = ['up', 'down', 'left', 'right'];
      var dir = dirs[Math.floor(Math.random() * 4)];
      var d = DIRS[dir];
      var nx = n.tx + d[0], ny = n.ty + d[1];
      n.dir = dir;
      if (nx < n.box.x || nx >= n.box.x + n.box.w || ny < n.box.y || ny >= n.box.y + n.box.h) return;
      if (!walkable(nx, ny, true)) return;
      n.moving = true; n.fx = n.tx; n.fy = n.ty;
      n.tx = nx; n.ty = ny; n.stepT = 0;
      n.frame = 1 + Math.floor(Math.random() * 2);
    });
  }

  function npcPixel(n) {
    if (!n.moving) return { x: n.tx * TS, y: n.ty * TS };
    var k = Math.min(1, n.stepT / (STEP_MS * 1.7));
    return {
      x: (n.fx + (n.tx - n.fx) * k) * TS,
      y: (n.fy + (n.ty - n.fy) * k) * TS
    };
  }

  // ------------------------------------------------------------
  // Warps / troca de mapa
  // ------------------------------------------------------------
  function doWarp(w) {
    if (w.sfx === 'train') window.SFX.train(); else window.SFX.warp();
    markFired(w.id, true);
    mode = 'warp';
    warp = { w: w, phase: 'out', t: 0 };
  }

  function updateWarp(dt) {
    warp.t += dt;
    if (warp.phase === 'out' && warp.t >= 380) {
      enterMap(warp.w.to, warp.w.tx, warp.w.ty, warp.w.to === 'pequim' ? 'up' : 'down');
      warp.phase = 'in'; warp.t = 0;
      if (warp.w.arriveDlg && !fired[warp.w.id + ':arr']) {
        var wid = warp.w.id, ids = warp.w.arriveDlg;
        // a marca só é gravada quando o diálogo é LIDO até o fim — do
        // contrário um engasgo na transição apagaria o capítulo do trem
        later(function () {
          openById(ids, function () { fired[wid + ':arr'] = true; });
        }, 500);
      }
    } else if (warp.phase === 'in' && warp.t >= 380) {
      warp = null;
      mode = 'play';
      save();
    }
  }

  // Pré-renderiza tiles + decors num canvas do tamanho do mapa.
  function buildMapCanvas() {
    var gw = map.grid[0].length, gh = map.grid.length, x, y;
    mapCanvas = document.createElement('canvas');
    mapCanvas.width = gw * TS;
    mapCanvas.height = gh * TS;
    var g = mapCanvas.getContext('2d');
    if (!g) return;
    g.imageSmoothingEnabled = false;
    for (y = 0; y < gh; y++)
      for (x = 0; x < gw; x++)
        g.drawImage(window.SPR.tile(map.grid[y][x]), x * TS, y * TS);
    map.decors.forEach(function (d) {
      g.drawImage(window.SPR.decor(d.name), d.tx * TS, d.ty * TS);
    });
  }

  // ------------------------------------------------------------
  // Minimapa
  //
  // Cada tile vira uma categoria (js/maps.js) e cada categoria uma cor
  // de alto contraste. O sinal essencial é "por onde dá para andar":
  // categorias caminháveis são claras, obstáculos são escuros.
  // ------------------------------------------------------------
  var MINI_COLORS = {
    //          colorida     Game Boy
    water:  { color: '#2f6fd0', gb: '#306230' },
    veg:    { color: '#1a5e24', gb: '#0f380f' },
    wall:   { color: '#5a5a63', gb: '#0f380f' },
    ground: { color: '#5c9a48', gb: '#8bac0f' },
    road:   { color: '#cfc08a', gb: '#9bbc0f' },
    floor:  { color: '#e0d8c4', gb: '#9bbc0f' },
    door:   { color: '#f8d030', gb: '#9bbc0f' }
  };

  function miniColor(kind) {
    var c = MINI_COLORS[kind] || MINI_COLORS.floor;
    return window.SPR.getPalette() === 'gb' ? c.gb : c.color;
  }

  // Pixels por tile: mapas pequenos ganham tiles maiores, de modo que a
  // caixa do minimapa fique estável (~88–110 px) em todos os mapas e a
  // escala na tela seja 1:1 — sem serrilhado de fator fracionário.
  function miniPx(gw) { return Math.max(2, Math.round(104 / gw)); }

  function paintMiniInto(g, px) {
    var gw = map.grid[0].length, gh = map.grid.length, x, y;
    for (y = 0; y < gh; y++)
      for (x = 0; x < gw; x++) {
        g.fillStyle = miniColor(window.WORLD.kindOf(map.grid[y][x]));
        g.fillRect(x * px, y * px, px, px);
      }
  }

  function buildMiniCanvas() {
    miniCanvas = null;
    try {
      var gw = map.grid[0].length, gh = map.grid.length;
      var px = miniPx(gw);
      var c = document.createElement('canvas');
      c.width = gw * px; c.height = gh * px;
      var g = c.getContext('2d');
      if (!g || !g.fillRect) return;
      paintMiniInto(g, px);
      miniCanvas = c;
      miniPxSize = px;
      miniRev++;
    } catch (e) { miniCanvas = null; }
  }

  // Tiles e minimapa compartilham a mesma invalidação (mapa novo, paleta nova)
  function rebuildMapArt() {
    buildMapCanvas();
    buildMiniCanvas();
    lastMiniKey = null;
  }

  // Onde marcar o objetivo no minimapa. Se ele estiver em outro mapa,
  // aponta a saída que leva até lá — sem isso o marcador sumiria
  // justamente quando o jogador mais precisa de direção.
  function objectiveSpot() {
    var cur = currentTask();
    if (!cur) return null;
    var spot = spotOfId(cur.task.id);
    if (spot) return spot;
    var alvo = mapOfId(cur.task.id);
    if (!alvo) return null;
    for (var i = 0; i < map.warps.length; i++)
      if (map.warps[i].to === alvo.id) return map.warps[i];
    return null;
  }

  // Marcador quadrado com contorno, legível mesmo com 2px por tile
  function miniMark(g, tx, ty, px, fill) {
    var s = Math.max(3, px + 1);
    var cx = tx * px + px / 2, cy = ty * px + px / 2;
    g.fillStyle = '#101810';
    g.fillRect(Math.round(cx - s / 2) - 1, Math.round(cy - s / 2) - 1, s + 2, s + 2);
    g.fillStyle = fill;
    g.fillRect(Math.round(cx - s / 2), Math.round(cy - s / 2), s, s);
  }

  // Repintado só quando algo que ele mostra muda. A chave composta evita
  // rastrear à mão as quatro fontes de invalidação (posição, objetivo,
  // mapa, paleta) — esquecer uma delas seria um bug silencioso.
  function paintMinimap() {
    var el = $('minimap');
    if (!el || !map || !player) return;
    var cur = currentTask();
    var objId = cur ? cur.task.id : '';
    var key = map.id + ':' + player.tx + ':' + player.ty + ':' + objId + ':' +
      miniRev + ':' + (minimapOpen ? 1 : 0);
    if (key === lastMiniKey) return;
    lastMiniKey = key;
    if (!minimapOpen || !miniCanvas) return;

    var px = miniPxSize;
    if (el.width !== miniCanvas.width) {
      el.width = miniCanvas.width;
      el.height = miniCanvas.height;
      if (el.style) {
        el.style.width = miniCanvas.width + 'px';
        el.style.height = miniCanvas.height + 'px';
      }
    }
    var g = el.getContext('2d');
    if (!g || !g.drawImage) return;
    g.imageSmoothingEnabled = false;
    g.drawImage(miniCanvas, 0, 0);

    // saídas do mapa
    (map.warps || []).forEach(function (w) { miniMark(g, w.x, w.y, px, '#f8d030'); });

    var spot = objectiveSpot();
    if (spot) miniMark(g, spot.x, spot.y, px, '#e04030');

    miniMark(g, player.tx, player.ty, px, '#ffffff');
  }

  // Só sincroniza o DOM com o estado — sem salvar. Usado ao restaurar
  // um save, quando ainda não há mapa carregado para gravar.
  function applyMinimapState() {
    var wrap = $('minimapWrap');
    if (wrap && wrap.classList) {
      if (minimapOpen) wrap.classList.remove('closed');
      else wrap.classList.add('closed');
    }
    var tag = $('minimapTag');
    if (tag) tag.textContent = minimapOpen ? '' : '🗺';
    bodyClass('mini-open', minimapOpen);
    lastMiniKey = null;
  }

  function toggleMinimap(force) {
    minimapOpen = force !== undefined ? force : !minimapOpen;
    applyMinimapState();
    paintMinimap();
    window.SFX.blip();
    save();
  }

  // Versão ampliada para o Diário de Bordo, entregue como data URL
  // porque o painel é montado com innerHTML.
  function miniBigDataURL() {
    try {
      if (!map) return '';
      var gw = map.grid[0].length, gh = map.grid.length;
      var px = Math.max(6, Math.min(14, Math.round(560 / gw)));
      var c = document.createElement('canvas');
      c.width = gw * px; c.height = gh * px;
      var g = c.getContext('2d');
      if (!g || !g.fillRect) return '';
      paintMiniInto(g, px);
      (map.warps || []).forEach(function (w) { miniMark(g, w.x, w.y, px, '#f8d030'); });
      var spot = objectiveSpot();
      if (spot) miniMark(g, spot.x, spot.y, px, '#e04030');
      miniMark(g, player.tx, player.ty, px, '#ffffff');
      return c.toDataURL ? c.toDataURL() : '';
    } catch (e) { return ''; }
  }

  function enterMap(id, x, y, dir) {
    map = window.WORLD.MAPS[id];
    player.tx = x; player.ty = y; player.dir = dir || 'down';
    player.moving = false; player.frame = 0; player.turnT = 0;
    player.stepDur = STEP_MS;
    npcs = map.npcs.map(function (n) {
      return {
        id: n.id, char: n.char, tx: n.x, ty: n.y, dir: n.dir || 'down',
        dlg: n.dlg, box: n.box || null, frame: 0,
        moving: false, timer: 500 + Math.random() * 1500
      };
    });
    rebuildMapArt();
    snapCamera();
    banner = { text: map.name, t: 0 };
    window.SFX.playSong(map.song);
    updateHUD();
    checkStepTriggersOnly();
  }

  function checkStepTriggersOnly() {
    for (var i = 0; i < map.triggers.length; i++) {
      var t = map.triggers[i];
      if (t.onStep && t.x === player.tx && t.y === player.ty && !(t.once && fired[t.id])) {
        var tt = t;
        // tempo de jogo: a narração de entrada espera a transição terminar
        later(function () { fireTrigger(tt); }, 450);
        return;
      }
    }
  }

  // ------------------------------------------------------------
  // Câmera
  // ------------------------------------------------------------
  function camTarget() {
    var p = playerPixel();
    // com o diálogo aberto, sobe a câmera: o jogador não fica atrás da caixa
    var bias = (mode === 'dialog') ? viewPxH * 0.13 : 0;
    cam.bias += (bias - cam.bias) * 0.12;
    return {
      x: p.x + TS / 2 - viewPxW / 2,
      y: p.y + TS / 2 - viewPxH / 2 + cam.bias
    };
  }

  function snapCamera() {
    var t = camTarget();
    cam.x = t.x; cam.y = t.y;
    clampCamera();
  }

  function clampCamera() {
    var mw = map.grid[0].length * TS, mh = map.grid.length * TS;
    // mapa menor que a janela: centraliza em vez de grudar na borda
    cam.x = mw <= viewPxW ? (mw - viewPxW) / 2 : clamp(cam.x, 0, mw - viewPxW);
    cam.y = mh <= viewPxH ? (mh - viewPxH) / 2 : clamp(cam.y, 0, mh - viewPxH);
  }

  function updateCamera(dt) {
    var t = camTarget();
    // suavização independente da taxa de quadros
    var k = 1 - Math.pow(0.0015, dt / 1000);
    cam.x += (t.x - cam.x) * k;
    cam.y += (t.y - cam.y) * k;
    clampCamera();
  }

  // ------------------------------------------------------------
  // Render
  // ------------------------------------------------------------
  function render(dt) {
    ctx.fillStyle = '#060a06';
    ctx.fillRect(0, 0, W, H);
    if (mode === 'title') { renderTitle(); return; }
    if (mode === 'ending') { renderEnding(dt); return; }

    var cx = Math.round(cam.x), cy = Math.round(cam.y);
    var mw = map.grid[0].length * TS, mh = map.grid.length * TS;

    // 1 drawImage para o mundo inteiro (recorte visível do mapa assado)
    if (mapCanvas) {
      var sx = Math.max(0, cx), sy = Math.max(0, cy);
      var ex = Math.min(mw, cx + viewPxW), ey = Math.min(mh, cy + viewPxH);
      if (ex > sx && ey > sy)
        ctx.drawImage(mapCanvas, sx, sy, ex - sx, ey - sy,
          Math.round((sx - cx) * SCALE), Math.round((sy - cy) * SCALE),
          Math.round((ex - sx) * SCALE), Math.round((ey - sy) * SCALE));
    }

    // entidades ordenadas por y (quem está mais abaixo desenha por cima)
    var SPR = window.SPR;
    var ents = npcs.map(function (n) { return { n: n, p: npcPixel(n) }; });
    ents.push({ player: true, p: playerPixel() });
    ents.sort(function (a, b) { return a.p.y - b.p.y; });
    ents.forEach(function (e) {
      var img = e.player
        ? SPR.chr('guilherme', player.dir, player.moving ? player.frame : 0)
        : SPR.chr(e.n.char, e.n.dir, e.n.moving ? e.n.frame : 0);
      ctx.drawImage(img, Math.round((e.p.x - cx) * SCALE), Math.round((e.p.y - cy) * SCALE),
        TS * SCALE, TS * SCALE);
    });

    renderInteractables(cx, cy);   // marcadores discretos; o ! do objetivo vem por cima
    renderObjectiveMarker(cx, cy);
    renderPromptA(cx, cy);         // "aperte A" só quando já dá para apertar
    renderBanner(dt);
    paintMinimap();   // sai barato: só repinta quando a chave composta muda

    if (mode === 'warp' && warp) {
      var a = warp.phase === 'out' ? Math.min(1, warp.t / 380) : Math.max(0, 1 - warp.t / 380);
      ctx.fillStyle = 'rgba(0,0,0,' + a + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ------------------------------------------------------------
  // Marcadores de interação
  //
  // Lista tudo que é interativo no mapa atual, derivada do MESMO
  // critério de interact()/warp — assim o marcador nunca promete algo
  // que o jogo não faz. Decoração (carros, objetos de cenário) fica de
  // fora: a ausência de marca é o que diz "isto não é clicável".
  // ------------------------------------------------------------
  function interactables() {
    if (!map) return [];
    var out = [], i;
    var obj = objectiveSpot();
    var isObj = function (x, y) { return obj && obj.x === x && obj.y === y; };

    for (i = 0; i < npcs.length; i++) {
      var n = npcs[i];
      if (isObj(n.tx, n.ty)) continue;   // já tem o ! do objetivo
      out.push({ kind: 'talk', x: n.tx, y: n.ty, npc: n });
    }
    for (i = 0; i < map.triggers.length; i++) {
      var t = map.triggers[i];
      if (t.onStep) continue;                    // dispara sozinho ao pisar
      if (t.once && fired[t.id]) continue;       // já visto e não repete
      if (isObj(t.x, t.y)) continue;
      out.push({ kind: 'read', x: t.x, y: t.y });
    }
    for (i = 0; i < map.warps.length; i++) {
      var w = map.warps[i];
      if (!reqsMet(w)) continue;                 // entrada ainda bloqueada
      if (isObj(w.x, w.y)) continue;
      out.push({ kind: 'enter', x: w.x, y: w.y });
    }
    return out;
  }

  function renderInteractables(cx, cy) {
    if (mode !== 'play') return;
    var list = interactables();
    if (!list.length) return;
    var bob = Math.sin(blink / 320) * SCALE;     // balanço mais lento que o !
    var size = Math.max(5, Math.round(3.2 * SCALE));
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#182818';
    ctx.lineWidth = Math.max(2, SCALE * 0.7);
    ctx.fillStyle = '#f4f4e0';
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var p = it.npc ? npcPixel(it.npc) : { x: it.x * TS, y: it.y * TS };
      var sx = (p.x + TS / 2 - cx) * SCALE;
      var sy = (p.y - cy) * SCALE;
      if (sx < -size || sx > W + size || sy < -size || sy > H + size) continue;
      if (it.kind === 'enter') drawEnterMark(sx, sy + bob * 0.5, size);
      else drawTalkMark(sx, sy - size + bob, size);
    }
    ctx.restore();
  }

  // ▾ acima do item: "dá para interagir aqui"
  function drawTalkMark(sx, sy, s) {
    ctx.beginPath();
    ctx.moveTo(sx - s, sy - s);
    ctx.lineTo(sx + s, sy - s);
    ctx.lineTo(sx, sy + s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // ⬇ sobre a porta: "entre por aqui" — haste + ponta, distinto do ▾
  function drawEnterMark(sx, sy, s) {
    var top = sy - s * 2.2;
    ctx.lineWidth = Math.max(3, SCALE);
    ctx.strokeStyle = '#182818';
    ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, sy - s * 0.2); ctx.stroke();
    ctx.strokeStyle = '#f4f4e0';
    ctx.lineWidth = Math.max(2, SCALE * 0.6);
    ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, sy - s * 0.2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - s, sy - s);
    ctx.lineTo(sx + s, sy - s);
    ctx.lineTo(sx, sy + s * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(2, SCALE * 0.7);
    ctx.strokeStyle = '#182818';
    ctx.stroke();
  }

  // Prompt "A" sobre o alvo encarado.
  //
  // Os marcadores ▾/⬇ dizem ONDE, nunca O QUÊ: dois jogadores relataram andar
  // pelo mapa inteiro sem descobrir que existia um botão de interagir. Este
  // distintivo aparece só quando o jogador JÁ está posicionado e virado para
  // algo — o momento exato em que apertar A funciona — e acende junto o próprio
  // #btnA na tela, ligando visualmente o alvo no mapa ao botão no polegar.
  var promptAceso = false;
  function renderPromptA(cx, cy) {
    var alvo = (mode === 'play' && map) ? alvoNaFrente() : null;
    if (promptAceso !== !!alvo) {
      promptAceso = !!alvo;
      var el = $('btnA');
      if (el && el.classList) {
        if (promptAceso) el.classList.add('hint'); else el.classList.remove('hint');
      }
    }
    if (!alvo) return;

    var p = alvo.char ? npcPixel(alvo) : { x: alvo.x * TS, y: alvo.y * TS };
    var sx = (p.x + TS / 2 - cx) * SCALE;
    var sy = (p.y - cy) * SCALE;
    var r = Math.max(9, Math.round(5.2 * SCALE));
    var cyy = sy - r - SCALE * 2 + Math.sin(blink / 200) * SCALE * 0.6;

    ctx.save();
    ctx.font = 'bold ' + Math.round(r * 1.2) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // A cápsula acompanha o texto: com um caractere ("A") o meio tem
    // largura zero e ela degenera no círculo de sempre — o celular fica
    // idêntico ao que já era. Com "ESPAÇO" ela se alonga.
    var txt = rotuloAcao();
    var larguraTexto = ctx.measureText(txt).width;
    var meio = Math.max(0, larguraTexto + r * 0.5 - r * 2);

    // Desenhada com dois arcos e um retângulo, e não com ctx.roundRect():
    // o projeto evita API só-moderna de propósito (ver o comentário do
    // fatiador em js/data.js sobre lookbehind em regex).
    ctx.fillStyle = '#f8d030';
    ctx.strokeStyle = '#182818';
    ctx.lineWidth = Math.max(2, SCALE * 0.7);
    ctx.beginPath();
    ctx.arc(sx - meio / 2, cyy, r, Math.PI / 2, Math.PI * 1.5);
    ctx.lineTo(sx + meio / 2, cyy - r);
    ctx.arc(sx + meio / 2, cyy, r, Math.PI * 1.5, Math.PI / 2);
    ctx.lineTo(sx - meio / 2, cyy + r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#182818';
    ctx.fillText(txt, sx, cyy + SCALE * 0.2);
    ctx.restore();
  }

  // Marcador do objetivo: ❗ sobre o alvo, ou uma seta na borda
  // apontando para ele quando está fora da tela.
  function renderObjectiveMarker(cx, cy) {
    if (mode !== 'play') return;
    var cur = currentTask();
    if (!cur) return;
    var spot = spotOfId(cur.task.id);
    if (!spot) return;

    var wx = spot.x * TS + TS / 2, wy = spot.y * TS + TS / 2;
    var sx = (wx - cx) * SCALE, sy = (wy - cy) * SCALE;
    var pulse = Math.sin(blink / 260);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (sx > 0 && sx < W && sy > 0 && sy < H) {
      var fs = Math.round(11 * SCALE);
      ctx.font = 'bold ' + fs + 'px ' + FONT;
      ctx.fillStyle = '#f8d030';
      ctx.strokeStyle = '#182818';
      ctx.lineWidth = Math.max(3, SCALE);
      var oy = sy - TS * SCALE * 0.85 + pulse * SCALE;
      ctx.strokeText('!', sx, oy);
      ctx.fillText('!', sx, oy);
    } else {
      // bússola: chevron colado na borda, na direção do alvo
      var px = playerPixel();
      var ang = Math.atan2(wy - (px.y + TS / 2), wx - (px.x + TS / 2));
      var m = Math.min(W, H) * 0.06;
      var ex = clamp(sx, m, W - m), ey = clamp(sy, m, H - m);
      ctx.translate(ex, ey);
      ctx.rotate(ang);
      var r = Math.min(W, H) * (0.022 + 0.003 * pulse);
      ctx.fillStyle = '#f8d030';
      ctx.strokeStyle = '#182818';
      ctx.lineWidth = Math.max(2, SCALE * 0.8);
      ctx.beginPath();
      ctx.moveTo(r * 1.5, 0);
      ctx.lineTo(-r, -r);
      ctx.lineTo(-r * 0.3, 0);
      ctx.lineTo(-r, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  var FONT = '"Courier New", monospace';

  function renderBanner(dt) {
    if (!banner) return;
    banner.t += dt;
    if (banner.t > 2600) { banner = null; return; }
    var alpha = banner.t < 250 ? banner.t / 250
      : (banner.t > 2200 ? Math.max(0, 1 - (banner.t - 2200) / 400) : 1);
    var fs = clamp(Math.round(Math.min(W, H) * 0.045), 12, 30);
    var bw = Math.min(W * 0.86, fs * banner.text.length * 0.85 + fs * 4);
    var bh = fs * 2.1;
    // faixa entre o toast (acima) e o jogador (centro): não disputa
    // espaço com o HUD nem com a caixa de diálogo, em nenhuma proporção
    var by = H * 0.38;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(15,20,15,0.88)';
    ctx.fillRect(W / 2 - bw / 2, by, bw, bh);
    ctx.strokeStyle = '#f8d030';
    ctx.lineWidth = Math.max(2, SCALE);
    ctx.strokeRect(W / 2 - bw / 2, by, bw, bh);
    ctx.fillStyle = '#f4f4e0';
    ctx.font = 'bold ' + fs + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('— ' + banner.text + ' —', W / 2, by + bh / 2);
    ctx.restore();
  }

  // ------------------------------------------------------------
  // Tela de título e encerramento
  // ------------------------------------------------------------
  function renderTitle() {
    var gb = window.SPR.getPalette() === 'gb';
    // unidade relativa ao MENOR lado: em telas alongadas a pilha
    // continua compacta em torno do centro, em vez de se espalhar
    var u = Math.min(W, H) / 100;
    var mid = H / 2;
    ctx.fillStyle = gb ? '#9bbc0f' : '#0e2a47';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gb ? '#0f380f' : '#f8d030';
    ctx.font = 'bold ' + Math.round(u * 9) + 'px ' + FONT;
    ctx.fillText('MISSÃO CHINA', W / 2, mid - u * 27);
    ctx.font = 'bold ' + Math.round(u * 5) + 'px ' + FONT;
    ctx.fillStyle = gb ? '#306230' : '#00A180';
    ctx.fillText('2 0 2 6', W / 2, mid - u * 18);
    ctx.font = Math.round(u * 3.1) + 'px ' + FONT;
    ctx.fillStyle = gb ? '#0f380f' : '#e8f0d8';
    ctx.fillText('uma aventura de exploração por Xangai e Pequim', W / 2, mid - u * 11);
    ctx.fillText('notas de campo de Guilherme Cintra', W / 2, mid - u * 6.5);

    // Crédito da adaptação, em duas linhas: a frase inteira numa linha só
    // estouraria a largura em retrato (fonte monoespaçada: 0.6 × corpo × nº de
    // caracteres). A última linha termina onde o sprite começa, então o boneco
    // que atravessa a tela passa por baixo do texto, sem sobrepor.
    ctx.font = Math.round(u * 2.6) + 'px ' + FONT;
    ctx.fillStyle = gb ? '#306230' : '#8fa8bb';
    ctx.fillText('adaptação e código: Tiago Maluta', W / 2, mid - u * 2.5);
    ctx.fillText('com assistência de IA (Kimi K3 + Claude)', W / 2, mid + u * 0.7);

    // Guilherme atravessando a tela
    var t = (blink / 1000) % 6;
    var px = -TS * SCALE + (W + TS * SCALE * 2) * (t / 6);
    var img = window.SPR.chr('guilherme', 'right', 1 + Math.floor(t * 7) % 2);
    var ps = u * 13;
    ctx.drawImage(img, px, mid + u * 2, ps, ps);

    var opts = hasSave ? ['NOVO JOGO', 'CONTINUAR'] : ['NOVO JOGO'];
    var fs = Math.round(u * 4.4);
    titleRects = [];
    ctx.font = 'bold ' + fs + 'px ' + FONT;
    opts.forEach(function (o, i) {
      var y = mid + u * 22 + i * fs * 2.1;
      var bw = Math.max(W * 0.42, fs * 9), bh = fs * 1.7;
      titleRects.push({ x: W / 2 - bw / 2, y: y - bh / 2, w: bw, h: bh, i: i });
      ctx.fillStyle = i === titleSel ? (gb ? '#0f380f' : '#f8d030') : (gb ? '#8bac0f' : '#16395c');
      ctx.fillRect(W / 2 - bw / 2, y - bh / 2, bw, bh);
      ctx.strokeStyle = gb ? '#0f380f' : '#f8d030';
      ctx.lineWidth = Math.max(2, SCALE * 0.7);
      ctx.strokeRect(W / 2 - bw / 2, y - bh / 2, bw, bh);
      ctx.fillStyle = i === titleSel ? (gb ? '#9bbc0f' : '#182818') : (gb ? '#0f380f' : '#cfe0ef');
      ctx.fillText(o, W / 2, y);
    });

    ctx.font = Math.round(u * 2.6) + 'px ' + FONT;
    ctx.fillStyle = gb ? '#306230' : '#8fa8bb';
    // O clamp reserva a faixa de baixo para o link em HTML que leva ao
    // relatório (#linkDoc): em tela baixa (desktop em paisagem) a dica
    // desceria até encostar nele.
    ctx.fillText(isTouchDevice ? 'toque na tela para começar'
      : '↑↓ escolhe · ENTER começa', W / 2, Math.min(H - u * 13, mid + u * 42));
  }

  function startEnding() {
    teardownDialogue();
    togglePanel(false);
    pending = [];
    mode = 'ending';
    endingTimer = 0;
    bodyClass('title', true);
    // o encerramento reusa o palco do título; `ending` tira o link do
    // relatório da tela, que aqui só atrapalharia o toque para voltar
    bodyClass('ending', true);
    window.SFX.playSong('ending');
  }

  function renderEnding(dt) {
    endingTimer += dt;
    var gb = window.SPR.getPalette() === 'gb';
    var u = Math.min(W, H) / 100;
    ctx.fillStyle = gb ? '#9bbc0f' : '#0e2a47';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, endingTimer / 1500);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = gb ? '#0f380f' : '#f8d030';
    ctx.font = 'bold ' + Math.round(u * 7) + 'px ' + FONT;
    ctx.fillText('FIM DA MISSÃO', W / 2, H * 0.18);

    ctx.fillStyle = gb ? '#306230' : '#e8f0d8';
    ctx.font = Math.round(u * 3.2) + 'px ' + FONT;
    var done = Object.keys(chaptersDone).length;
    var ph = Object.keys(photosSeen).length;
    ctx.fillText(done + ' de ' + chapterList().length + ' capítulos · ' +
      ph + ' de ' + window.DATA.ALBUM_ORDER.length + ' fotos', W / 2, H * 0.3);
    ctx.font = Math.round(u * 3.4) + 'px ' + FONT;
    ctx.fillText('“A grande tese fica para quando os dias', W / 2, H * 0.44);
    ctx.fillText('tiverem ensinado o suficiente.”', W / 2, H * 0.5);
    ctx.font = Math.round(u * 2.7) + 'px ' + FONT;
    ctx.fillText('MISSÃO CHINA 2026 · Xangai — Pequim · 14 a 24 de julho', W / 2, H * 0.65);
    ctx.fillText('notas de campo de Guilherme Cintra', W / 2, H * 0.7);
    if (endingTimer > 2500 && Math.floor(endingTimer / 500) % 2 === 0) {
      ctx.font = 'bold ' + Math.round(u * 3) + 'px ' + FONT;
      ctx.fillText(isTouchDevice ? 'toque para voltar ao início'
        : 'aperte ENTER para voltar ao início', W / 2, H * 0.85);
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------
  // HUD (DOM)
  // ------------------------------------------------------------
  function updateHUD() {
    var done = Object.keys(chaptersDone).length;
    var total = chapterList().length;
    var pct = Math.round(done / total * 100);
    var place = $('hudPlace'), count = $('hudCount'), fillEl = $('hudBarFill');
    if (place) place.textContent = map ? map.name : '';
    if (count) count.textContent = done + '/' + total;
    if (fillEl) fillEl.style.width = pct + '%';

    var objEl = $('objectiveText');
    if (!objEl) return;
    var cur = currentTask();
    var txt;
    if (!cur) {
      txt = '★ Viagem completa! Volte ao hotel quando quiser.';
    } else {
      var m = mapOfId(cur.task.id);
      var where = (m && map && m.id !== map.id) ? ' · em ' + m.name : '';
      // O rótulo sozinho é um substantivo ("Entrar no centro de convenções") e
      // nunca diz QUAL botão apertar. Prefixar o verbo é o que transforma o chip
      // de placa em instrução — decisivo para quem nunca jogou um RPG 2D.
      txt = '◈ ' + verboDeTarefa(cur.task.id) + cur.task.label + where;
    }
    if (objEl.textContent !== txt) {
      objEl.textContent = txt;
      if (objEl.classList) {
        objEl.classList.remove('pulse');
        // reinicia a animação
        void (objEl.offsetWidth);
        objEl.classList.add('pulse');
      }
    }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    if (el.classList) el.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el.classList) el.classList.remove('visible');
    }, 3200);
  }

  // ------------------------------------------------------------
  // Painel: Diário de Bordo + álbum + estatísticas
  // ------------------------------------------------------------
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function talkedCount() {
    var n = 0;
    NPC_IDS.forEach(function (id) { if (fired[id]) n++; });
    return n;
  }

  function panelHTML() {
    var done = Object.keys(chaptersDone).length;
    var total = chapterList().length;
    var photos = Object.keys(photosSeen).length;
    var album = window.DATA.ALBUM_ORDER;
    var next = nextChapter();

    var h = '<h2>📓 DIÁRIO DE BORDO</h2>' +
      '<p class="sub">Missão China 2026 · 14 a 24 de julho · Xangai → Pequim</p>' +
      '<div class="stats">' +
      '<div class="stat"><b>' + done + '/' + total + '</b><span>capítulos</span></div>' +
      '<div class="stat"><b>' + photos + '/' + album.length + '</b><span>fotos</span></div>' +
      '<div class="stat"><b>' + talkedCount() + '/' + NPC_IDS.length + '</b><span>conversas</span></div>' +
      '</div>';

    var mapaImg = miniBigDataURL();
    if (mapaImg) {
      h += '<h3>Mapa · ' + esc(map ? map.name : '') + '</h3>' +
        '<div id="mapaGrande"><img src="' + mapaImg + '" alt="mapa do local"></div>' +
        '<p class="legenda">' +
        '<b style="color:#ffffff">■</b> você · ' +
        '<b style="color:#e04030">■</b> objetivo · ' +
        '<b style="color:#f8d030">■</b> saídas</p>';
    }

    h += '<h3>Roteiro</h3><ul>';
    chapterList().forEach(function (ch) {
      var isDone = !!chaptersDone[ch.id];
      var isNext = next && next.id === ch.id;
      var cls = isDone ? 'ch done' : isNext ? 'ch next' : 'ch';
      h += '<li class="' + cls + '">' +
        '<b>' + (isDone ? '✔ ' : isNext ? '▶ ' : '· ') + ch.num + '. ' +
        esc(isDone || isNext ? ch.title : '???') + '</b>' +
        '<span class="meta">' + esc(ch.place) + ' · ' + esc(ch.date) + '</span>';
      if (isDone) {
        h += '<p>' + esc(ch.summary) + '</p>';
        h += teseHTML(window.DATA.teseDoCapitulo(ch.id));
      }
      if (isNext) {
        h += '<ul class="tasks">';
        (window.DATA.TASKS[ch.id] || []).forEach(function (t) {
          var ok = !!fired[t.id];
          h += '<li class="' + (ok ? 'ok' : '') + '">' + (ok ? '☑' : '☐') + ' ' + esc(t.label) + '</li>';
        });
        h += '</ul>';
      }
      h += '</li>';
    });
    h += '</ul>';

    h += '<h3>Álbum de fotos</h3><div id="album">';
    album.forEach(function (key) {
      var ph = window.DATA.PHOTOS[key];
      h += photosSeen[key]
        ? '<div class="slot" style="background-image:url(' + ph.src + ')" title="' + esc(ph.cap) + '"></div>'
        : '<div class="slot">?</div>';
    });
    h += '</div>';

    // Fichas colecionadas: reabríveis, com contador
    var ficKeys = Object.keys(window.DATA.FICHAS);
    var vistas = ficKeys.filter(function (k) { return fichasSeen[k]; }).length;
    h += '<h3>Fichas · ' + vistas + '/' + ficKeys.length + '</h3><ul class="fichaList">';
    ficKeys.forEach(function (k) {
      var f = window.DATA.FICHAS[k];
      if (fichasSeen[k])
        h += '<li class="fi done" data-ficha="' + k + '">📋 ' + esc(f.titulo) +
          '<span class="meta">' + esc(f.local) + '</span></li>';
      else
        h += '<li class="fi">🔒 <span class="meta">ficha ainda não vista</span></li>';
    });
    h += '</ul>';

    // Controles: até aqui a explicação existia só na introdução (que passa uma
    // vez e some) e no README, que jogador nenhum lê. Este é o lugar onde dá
    // para reler quando a dúvida aparece — no meio da partida.
    // Sem cabeçalho de coluna, "A · ESPAÇO" lê-se como "aperte A, ou espaço".
    // No desktop o A não existe, então a lista fica só com o teclado.
    var ctrl = isTouchDevice
      ? [['Direcional', 'setas ou WASD', 'andar'],
         ['A', 'ESPAÇO', 'falar, ler placas e entrar — fique ao lado do alvo e vire para ele'],
         ['B', 'SHIFT', 'segure para correr'],
         ['☰', 'J', 'abrir e fechar este diário'],
         ['✕', 'ESC', 'sair de uma conversa']]
      : [['Setas ou WASD', '', 'andar'],
         ['ESPAÇO', '', 'falar, ler placas e entrar — fique ao lado do alvo e vire para ele'],
         ['SHIFT', '', 'segure para correr'],
         ['J', '', 'abrir e fechar este diário'],
         ['ESC', '', 'sair de uma conversa']];
    h += '<h3>Controles</h3><ul class="ctrlList">';
    ctrl.forEach(function (c) {
      h += '<li><b>' + esc(c[0]) + '</b>' + (c[1] ? ' · ' + esc(c[1]) : '') +
        '<span class="meta">' + esc(c[2]) + '</span></li>';
    });
    h += '<li><b>❗ amarelo</b><span class="meta">seu próximo objetivo no mapa</span></li>' +
      '</ul>';

    h += '<div class="row">' +
      '<button data-act="palette">🎨 Paleta</button>' +
      '<button data-act="mute">' + (window.SFX.muted ? '🔇 Som off' : '🔊 Som on') + '</button>' +
      '</div>' +
      '<button class="closeBtn" data-act="close">FECHAR</button>';
    return h;
  }

  function togglePanel(force) {
    var p = $('panel');
    if (!p) return;
    var open = force !== undefined ? force : !panelOpen;
    panelOpen = open;
    if (p.classList) { if (open) p.classList.add('visible'); else p.classList.remove('visible'); }
    bodyClass('panel', open);
    if (open) {
      var inner = $('panelInner');
      if (inner) inner.innerHTML = panelHTML();
      window.SFX.blip();
    }
  }

  // ------------------------------------------------------------
  // Ficha de dados — overlay irmão do painel, nunca empilhado sobre
  // o diálogo: a escolha "Ver a ficha" fecha a conversa antes de abrir.
  // ------------------------------------------------------------
  // Link de volta ao relatório: a tese que originou aquele trecho do jogo.
  // Fica no Diário e na ficha — nunca no meio da conversa, para o jogo não
  // oferecer a saída bem quando o jogador está lendo.
  function teseHTML(t) {
    if (!t) return '';
    return '<a class="linkTese" href="' + t.href + '" target="_blank" rel="noopener">' +
      '📖 Ler a tese completa<span>' + esc(t.titulo) + '</span></a>';
  }

  function fichaHTML(f, key) {
    var h = '<div class="fichaHead">' +
      '<canvas id="fichaFace" width="16" height="16"></canvas>' +
      '<div><h2>◆ ' + esc(f.titulo) + '</h2>' +
      '<p class="sub">' + esc(f.local) + '</p></div></div>';
    if (f.foto && window.DATA.PHOTOS[f.foto]) {
      var ph = window.DATA.PHOTOS[f.foto];
      h += '<div class="fichaFoto"><img src="' + ph.src + '" alt=""><span>' + esc(ph.cap) + '</span></div>';
    }
    h += '<table class="fichaDados">';
    (f.dados || []).forEach(function (d) {
      h += '<tr><th>' + esc(d[0]) + '</th><td>' + esc(d[1]) + '</td></tr>';
    });
    h += '</table>';
    if (f.resumo) h += '<p class="fichaResumo">' + esc(f.resumo) + '</p>';
    h += teseHTML(window.DATA.teseDaFicha(key));
    h += '<button class="closeBtn" data-ficha-close="1">FECHAR</button>';
    return h;
  }

  function openFicha(key, from) {
    var f = window.DATA.FICHAS[key];
    if (!f) return;
    fichaKey = key;
    fichaFrom = from || 'dialog';
    fichaOpen = true;
    if (!fichasSeen[key]) {
      fichasSeen[key] = true;
      var n = Object.keys(fichasSeen).length;
      toast('📋 Ficha arquivada (' + n + '/' + Object.keys(window.DATA.FICHAS).length + ')');
      save();
    }
    var el = $('ficha'), inner = $('fichaInner');
    if (inner) inner.innerHTML = fichaHTML(f, key);
    if (el && el.classList) el.classList.add('visible');
    bodyClass('ficha', true);
    // retrato do local: usa o char do primeiro falante da conversa, se houver
    paintFichaFace(f);
    window.SFX.blip();
  }

  function paintFichaFace() {
    // desenho direto no canvas (sem toDataURL): seguro nos stubs de teste
    var cv = $('fichaFace');
    if (!cv || !cv.getContext) return;
    var img = window.SPR.chr('guilherme', 'down', 0);
    cv.width = img.width; cv.height = img.height;
    var g = cv.getContext('2d');
    if (g && g.drawImage) { g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0); }
  }

  function closeFicha() {
    fichaOpen = false;
    var el = $('ficha');
    if (el && el.classList) el.classList.remove('visible');
    bodyClass('ficha', false);
    var voltar = fichaFrom;
    fichaKey = null; fichaFrom = null;
    // aberta pelo Diário volta ao Diário; aberta pela conversa volta ao jogo
    if (voltar === 'panel') { togglePanel(true); }
  }

  function panelAction(act) {
    if (act === 'close') { togglePanel(false); return; }
    if (act === 'mute') {
      var m = window.SFX.toggleMute();
      toast(m ? '🔇 Som desligado' : '🔊 Som ligado');
      if (!m && map) window.SFX.playSong(map.song);
      save();
    } else if (act === 'palette') {
      var p = window.SPR.getPalette() === 'gb' ? 'color' : 'gb';
      window.SPR.setPalette(p);
      if (map) rebuildMapArt();
      toast(p === 'gb' ? '🎮 Paleta Game Boy' : '🎨 Paleta Colorida');
      save();
    }
    var inner = $('panelInner');
    if (inner && panelOpen) inner.innerHTML = panelHTML();
  }

  // ------------------------------------------------------------
  // Input
  // ------------------------------------------------------------
  function pressA() {
    window.SFX.unlock();
    if (mode === 'title') { window.SFX.confirm(); startGame(titleSel === 1); return; }
    if (mode === 'ending') { toTitle(); return; }
    if (fichaOpen) { closeFicha(); return; }   // ficha tem precedência sobre o painel
    if (panelOpen) { togglePanel(false); return; }
    if (mode === 'dialog') { advanceDialogue(); return; }
    if (mode === 'play') interact();
  }

  function onKeyDown(e) {
    var code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0 && e.preventDefault)
      e.preventDefault();
    if (e.repeat) return;
    keys[code] = true;

    if (mode === 'title') {
      window.SFX.unlock();
      if (code === 'ArrowUp' || code === 'ArrowDown') {
        var n = hasSave ? 2 : 1;
        titleSel = (titleSel + (code === 'ArrowDown' ? 1 : -1) + n) % n;
        window.SFX.blip();
      } else if (code === 'Enter' || code === 'Space') {
        pressA();
      }
      return;
    }

    if (mode === 'ending') {
      if (code === 'Enter' || code === 'Space') toTitle();
      return;
    }

    if (code === 'Escape') {
      // precedência: ficha → painel → diálogo
      if (fichaOpen) { closeFicha(); return; }
      if (panelOpen) { togglePanel(false); return; }
      if (mode === 'dialog') { abortDialogue(); return; }
      return;
    }
    if (fichaOpen) { if (code === 'KeyM') panelAction('mute'); return; }
    if (code === 'KeyJ') { togglePanel(); return; }
    if (code === 'KeyM') { panelAction('mute'); return; }
    if (code === 'KeyC') { panelAction('palette'); return; }
    if (panelOpen) return;

    if (mode === 'dialog') {
      if (dlg && dlg.choosing && (code === 'ArrowLeft' || code === 'KeyA')) { moveChoice(-1); return; }
      if (dlg && dlg.choosing && (code === 'ArrowRight' || code === 'KeyD')) { moveChoice(1); return; }
      if (code === 'Space' || code === 'Enter') advanceDialogue();
      return;
    }

    if (mode === 'play' && (code === 'Space' || code === 'Enter')) pressA();
  }

  function onKeyUp(e) { keys[e.code] = false; }

  // ---------- toque ----------
  function padDirFrom(el, clientX, clientY) {
    if (!el.getBoundingClientRect) return null;
    var r = el.getBoundingClientRect();
    var dx = clientX - (r.left + r.width / 2);
    var dy = clientY - (r.top + r.height / 2);
    var dead = r.width * 0.16;
    if (Math.abs(dx) < dead && Math.abs(dy) < dead) return null;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }

  function paintPad() {
    var pad = $('pad');
    if (!pad || !pad.children) return;
    for (var i = 0; i < pad.children.length; i++) {
      var c = pad.children[i];
      if (!c.classList) continue;
      var isOn = touchDir && c.classList.contains(touchDir);
      if (isOn) c.classList.add('on'); else c.classList.remove('on');
    }
  }

  function bindTouch() {
    var pad = $('pad');
    if (pad) {
      var padId = null;
      var set = function (ev) {
        touchDir = padDirFrom(pad, ev.clientX, ev.clientY);
        paintPad();
      };
      on(pad, 'pointerdown', function (ev) {
        window.SFX.unlock();
        padId = ev.pointerId;
        if (pad.setPointerCapture) { try { pad.setPointerCapture(ev.pointerId); } catch (e) {} }
        if (ev.preventDefault) ev.preventDefault();
        set(ev);
      });
      on(pad, 'pointermove', function (ev) {
        if (padId === null || ev.pointerId !== padId) return;
        set(ev);
      });
      var release = function (ev) {
        if (padId !== null && ev.pointerId !== padId) return;
        padId = null; touchDir = null; paintPad();
      };
      on(pad, 'pointerup', release);
      on(pad, 'pointercancel', release);
      on(pad, 'pointerleave', release);
    }

    var a = $('btnA');
    on(a, 'pointerdown', function (ev) {
      if (ev.preventDefault) ev.preventDefault();
      // O preventDefault acima suprime a sequência de ativação em que o :active
      // do CSS se apoia — no iOS o botão podia não dar retorno visual nenhum.
      // Acender a classe à mão (como o B já fazia) garante que o toque "responde".
      if (a.classList) a.classList.add('on');
      pressA();
    });
    var aUp = function () { if (a && a.classList) a.classList.remove('on'); };
    on(a, 'pointerup', aUp);
    on(a, 'pointercancel', aUp);
    on(a, 'pointerleave', aUp);

    var b = $('btnB');
    on(b, 'pointerdown', function (ev) {
      if (ev.preventDefault) ev.preventDefault();
      window.SFX.unlock();
      touchRun = true;
      if (b.classList) b.classList.add('on');
      // durante um diálogo o CSS esconde #touch inteiro (body.dialog),
      // então B é inalcançável aqui — quem sai da conversa é o ✕
    });
    var bUp = function () { touchRun = false; if (b && b.classList) b.classList.remove('on'); };
    on(b, 'pointerup', bUp);
    on(b, 'pointercancel', bUp);
    on(b, 'pointerleave', bUp);

    // tocar na caixa de diálogo avança
    on($('dialogue'), 'pointerdown', function (ev) {
      if (mode !== 'dialog' || !dlg) return;   // caixa residual não avança nada
      if (dlg.choosing) return;                // deixa o clique chegar aos botões
      // o ✕ é filho da caixa: sem esta guarda o toque abortaria E avançaria
      if (ev.target && ev.target.id === 'dlgClose') return;
      if (ev.preventDefault) ev.preventDefault();
      advanceDialogue();
    });

    on($('dlgClose'), 'pointerdown', function (ev) {
      if (ev.preventDefault) ev.preventDefault();
      if (ev.stopPropagation) ev.stopPropagation();
      abortDialogue();
    });

    on($('minimapWrap'), 'click', function () { window.SFX.unlock(); toggleMinimap(); });

    on($('dlgChoices'), 'click', function (ev) {
      if (mode !== 'dialog' || !dlg) return;
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var i = t.getAttribute('data-i');
      if (i === null) return;
      dlg.sel = parseInt(i, 10);
      confirmChoice();
    });

    on($('panel'), 'click', function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var act = t.getAttribute('data-act');
      if (act) { panelAction(act); return; }
      // clique numa ficha da lista (o alvo pode ser um <span> filho do <li>)
      var li = t;
      while (li && li.getAttribute && !li.getAttribute('data-ficha')) li = li.parentNode;
      var key = li && li.getAttribute ? li.getAttribute('data-ficha') : null;
      if (key) { togglePanel(false); openFicha(key, 'panel'); }
    });

    on($('ficha'), 'click', function (ev) {
      var t = ev.target;
      if (t && t.getAttribute && t.getAttribute('data-ficha-close')) closeFicha();
    });

    on($('btnMenu'), 'click', function () { window.SFX.unlock(); togglePanel(); });

    // toque no canvas: título/encerramento/diálogo
    on(canvas, 'pointerdown', function (ev) {
      if (mode === 'title') {
        window.SFX.unlock();
        var r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
        if (r && r.width) {
          var x = (ev.clientX - r.left) / r.width * W;
          var y = (ev.clientY - r.top) / r.height * H;
          for (var i = 0; i < titleRects.length; i++) {
            var t = titleRects[i];
            if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) titleSel = t.i;
          }
        }
        pressA();
        return;
      }
      if (mode === 'ending') { toTitle(); return; }
      if (mode === 'dialog') advanceDialogue();
    });
  }

  // ------------------------------------------------------------
  // Fluxo do jogo
  // ------------------------------------------------------------
  // Zera tudo que pode ter sobrado da partida/tela anterior.
  function resetSession() {
    teardownDialogue();
    togglePanel(false);
    closeFicha();
    releaseAll();
    pending = [];
    warp = null;
    banner = null;
    fired = {}; chaptersDone = {}; photosSeen = {}; fichasSeen = {};
    jaInteragiu = false; dicasDadas = 0;   // a dica de posicionamento volta a valer
    bodyClass('ending', false);
  }

  function newGame() {
    resetSession();
    player = { tx: 0, ty: 0, dir: 'down', moving: false, frame: 0, turnT: 0, stepDur: STEP_MS };
    enterMap('xangai', window.WORLD.MAPS.xangai.start.x, window.WORLD.MAPS.xangai.start.y, 'down');
    mode = 'play';
    bodyClass('title', false);
    // a introdução é disparada pelo gatilho de pisada em (9,8), agendado
    // por enterMap → checkStepTriggersOnly
  }

  function continueGame(s) {
    resetSession();
    (s.fired || []).forEach(function (f) { fired[f] = true; });
    (s.chapters || []).forEach(function (c) { chaptersDone[c] = true; });
    (s.photos || []).forEach(function (p) { photosSeen[p] = true; });
    (s.fichas || []).forEach(function (k) { if (window.DATA.FICHAS[k]) fichasSeen[k] = true; });
    window.SPR.setPalette(s.palette || 'gb');
    if (s.muted && !window.SFX.muted) window.SFX.toggleMute();
    minimapOpen = s.mini !== false;   // ausente em saves antigos = ligado
    applyMinimapState();
    player = { tx: 0, ty: 0, dir: s.dir || 'down', moving: false, frame: 0, turnT: 0, stepDur: STEP_MS };
    enterMap(s.map, s.x, s.y, s.dir || 'down');
    mode = 'play';
    bodyClass('title', false);
  }

  function startGame(useContinue) {
    var s = load();
    if (useContinue && s) continueGame(s);
    else newGame();
    layout();
  }

  function toTitle() {
    teardownDialogue();
    togglePanel(false);
    releaseAll();
    pending = [];
    mode = 'title';
    hasSave = !!load();
    titleSel = hasSave ? 1 : 0;
    bodyClass('title', true);
    bodyClass('ending', false);
    window.SFX.playSong('title');
  }

  // ------------------------------------------------------------
  // Loop principal
  // ------------------------------------------------------------
  function loop(t) {
    var dt = Math.min(50, t - lastTime);
    lastTime = t;
    blink += dt;

    if (mode === 'play') {
      updatePending(dt);
      if (!panelOpen && !fichaOpen) {
        var dir = heldDir();
        if (dir && !player.moving) tryMove(dir);
      }
      updatePlayer(dt);
      updateNpcs(dt);
      updateCamera(dt);
    } else if (mode === 'warp') {
      updateWarp(dt);
    } else if (mode === 'dialog' && dlg) {
      dlg.t += dt;
      updateCamera(dt);
      var beat = dlg.beats[dlg.i];
      if (!dlg.choosing && dlg.chars < beat.text.length) {
        var before = Math.floor(dlg.chars);
        dlg.chars += dt * 0.055;                    // ~55 caracteres/s
        if (Math.floor(dlg.chars) !== before) {
          if (Math.floor(dlg.chars) % 3 === 0) window.SFX.blip();
          paintDialogue();
        }
      } else if (!dlg.choosing) {
        paintDialogue();
      }
    }

    render(dt);
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------
  function boot() {
    if (booted) return;   // um segundo boot duplicaria listeners e o loop
    booted = true;
    canvas = $('game');
    ctx = canvas.getContext('2d');

    // lista de NPCs do mundo (para a estatística de conversas)
    var seen = {};
    var maps = window.WORLD.MAPS;
    Object.keys(maps).forEach(function (k) {
      maps[k].npcs.forEach(function (n) {
        if (!seen[n.id]) { seen[n.id] = 1; NPC_IDS.push(n.id); }
      });
    });

    layout();

    hasSave = !!load();
    var s = load();
    if (s && s.palette) window.SPR.setPalette(s.palette);
    if (s && s.mini === false) minimapOpen = false;
    applyMinimapState();

    isTouchDevice = (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0) ||
      (typeof window !== 'undefined' && 'ontouchstart' in window);
    if (isTouchDevice) bodyClass('touch', true);
    // Precisa vir ANTES da primeira conversa: o fatiamento depende da
    // redação, e o resultado fica em cache no data.js.
    window.DATA.setControles(isTouchDevice ? 'toque' : 'teclado');

    if (window.addEventListener) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', layout);
      window.addEventListener('orientationchange', function () { setTimeout(layout, 220); });
      // perder o foco com uma tecla pressionada nunca entrega o keyup
      window.addEventListener('blur', releaseAll);
    }
    if (typeof document !== 'undefined' && document.addEventListener)
      document.addEventListener('visibilitychange', releaseAll);
    bindTouch();

    toTitle();
    requestAnimationFrame(function (t) { lastTime = t; requestAnimationFrame(loop); });
  }

  if (window.addEventListener) window.addEventListener('DOMContentLoaded', boot);

  // Hook de depuração/testes automatizados (não interfere no jogo)
  window.__GAME = {
    get mode() { return mode; },
    get player() { return player; },
    get map() { return map; },
    get npcs() { return npcs; },
    get chaptersDone() { return chaptersDone; },
    get fired() { return fired; },
    get photos() { return photosSeen; },
    get fichas() { return fichasSeen; },
    get fichaOpen() { return fichaOpen; },
    get dlg() { return dlg; },
    key: function (code) { onKeyDown({ code: code, preventDefault: function () {}, repeat: false }); },
    keyUp: function (code) { onKeyUp({ code: code }); },
    teleport: function (mapId, x, y, dir) { enterMap(mapId, x, y, dir); },
    panel: togglePanel,
    ficha: openFicha,
    toTitle: toTitle,
    abort: abortDialogue,
    minimap: toggleMinimap,
    kindOf: function (t) { return window.WORLD.kindOf(t); },
    miniColor: miniColor,
    get interactables() {
      return interactables().map(function (it) { return { kind: it.kind, x: it.x, y: it.y }; });
    },
    get objective() { var s = objectiveSpot(); return s ? { x: s.x, y: s.y } : null; },
    get mini() {
      return {
        open: minimapOpen, rev: miniRev, px: miniPxSize,
        w: miniCanvas ? miniCanvas.width : 0,
        h: miniCanvas ? miniCanvas.height : 0
      };
    },
    boot: boot
  };
})();
