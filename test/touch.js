/* Testes de toque em navegador real: valida o que os testes headless não
 * alcançam — direcional, botões A/B, caixa de diálogo tocável e o Diário.
 * Roda num viewport de celular com eventos de ponteiro de verdade.
 * Requer Playwright (não é dependência do jogo).
 * Uso: node test/touch.js */
'use strict';
const { chromium } = require('playwright');
const { serve, chromePath } = require('./harness');

let fails = 0;
function assert(cond, msg) {
  if (cond) console.log('  ✔', msg);
  else { fails++; console.error('  ✘ FALHOU:', msg); }
}

(async () => {
  const { server, url } = await serve();
  const browser = await chromium.launch({ executablePath: chromePath(chromium) });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3
  });
  const page = await ctx.newPage();

  const erros = [];
  page.on('pageerror', e => erros.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });

  await page.goto(url);
  await page.waitForTimeout(500);

  assert(await page.evaluate(() => document.body.classList.contains('touch')),
    'aparelho com toque ganha os controles na tela');

  // ---------- título ----------
  await page.locator('#game').tap();
  await page.waitForTimeout(1600);
  assert(await page.evaluate(() => __GAME.mode === 'dialog'),
    'toque na tela inicia o jogo e abre a introdução');

  // ---------- diálogo ----------
  // a introdução começa com o NARRADOR: caixa escura, sem retrato
  assert(await page.evaluate(() => document.getElementById('dialogue').classList.contains('narrador')),
    'a fala do narrador usa a caixa escura');
  assert(!(await page.locator('#dlgFace').isVisible()), 'o narrador não tem retrato');

  const t1 = await page.evaluate(() => document.getElementById('dlgText').textContent);
  await page.locator('#dialogue').tap();   // completa a fala
  await page.waitForTimeout(120);
  await page.locator('#dialogue').tap();   // avança para a próxima
  await page.waitForTimeout(250);
  const t2 = await page.evaluate(() => document.getElementById('dlgText').textContent);
  assert(t1 !== t2, 'tocar na caixa avança o diálogo');

  // avança até a fala de GUILHERME: retrato aparece
  await page.evaluate(() => {
    for (let i = 0; i < 40 && __GAME.dlg && __GAME.dlg.beats[__GAME.dlg.i].who !== 'GUILHERME'; i++) __GAME.key('Space');
  });
  await page.waitForTimeout(200);
  assert(await page.locator('#dlgFace').isVisible(), 'a fala de Guilherme mostra o retrato');
  assert(await page.evaluate(() => document.getElementById('dialogue').classList.contains('comFace')),
    'a caixa de Guilherme ganha a classe de retrato');
  assert(!(await page.locator('#pad').isVisible()),
    'o direcional some durante o diálogo (não atrapalha a leitura)');

  await page.evaluate(() => { for (let i = 0; i < 400 && __GAME.mode === 'dialog'; i++) __GAME.key('Space'); });
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => __GAME.mode === 'play'), 'volta ao modo exploração');

  // ---------- marcadores de interação (num quadro real) ----------
  // posiciona o jogador entre o trabalhador (NPC) e o carro (decoração)
  const marc = await page.evaluate(() => {
    __GAME.teleport('xangai', 31, 17, 'up');
    const L = __GAME.interactables;
    return {
      npc: L.some(o => o.kind === 'talk' && o.x === 32 && o.y === 15),
      carro: L.some(o => o.x === 30 && o.y === 15),
      temEnter: __GAME.interactables.some(o => o.kind === 'enter')
    };
  });
  assert(marc.npc, 'o NPC próximo é marcado como interativo');
  assert(!marc.carro, 'o carro ao lado não é marcado (é decoração)');
  assert(await page.locator('#pad').isVisible(), 'direcional reaparece na exploração');

  // ---------- direcional ----------
  const antes = await page.evaluate(() => ({ x: __GAME.player.tx, y: __GAME.player.ty }));
  const box = await page.locator('#pad').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9); // zona "para baixo"
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  const depois = await page.evaluate(() => ({ x: __GAME.player.tx, y: __GAME.player.ty }));
  assert(depois.y > antes.y,
    `segurar o direcional anda continuamente (${antes.x},${antes.y} → ${depois.x},${depois.y})`);

  // ---------- botão B (correr) ----------
  await page.evaluate(() => document.getElementById('btnB')
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  assert(await page.evaluate(() => document.getElementById('btnB').classList.contains('on')),
    'botão B ativa o modo corrida');
  await page.evaluate(() => document.getElementById('btnB')
    .dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));

  // ---------- Diário de Bordo ----------
  await page.locator('#btnMenu').tap();
  await page.waitForTimeout(300);
  assert(await page.locator('#panel').isVisible(), '☰ abre o Diário de Bordo');
  assert(await page.locator('#album').isVisible(), 'o álbum de fotos aparece no Diário');
  assert(!(await page.locator('#hud').isVisible()) ||
    await page.evaluate(() => getComputedStyle(document.getElementById('hud')).opacity === '0'),
    'o HUD sai da frente com o Diário aberto');
  await page.locator('#panel .closeBtn').tap();
  await page.waitForTimeout(300);
  assert(!(await page.locator('#panel').isVisible()), 'FECHAR fecha o Diário');

  // ---------- sair do diálogo pelo ✕ ----------
  await page.evaluate(() => {
    __GAME.teleport('xangai', 24, 10, 'up');
    __GAME.player.dir = 'up'; __GAME.player.moving = false;
    __GAME.key('Space');
  });
  await page.waitForTimeout(400);
  assert(await page.evaluate(() => __GAME.mode === 'dialog'), 'diálogo aberto para testar o ✕');
  const beatAntes = await page.evaluate(() => __GAME.dlg.i);
  await page.locator('#dlgClose').tap();
  await page.waitForTimeout(250);
  assert(await page.evaluate(() => __GAME.mode === 'play'), '✕ fecha a conversa');
  assert(!(await page.evaluate(() => __GAME.fired.waicDoor)), '✕ não credita a tarefa');
  // se o toque no ✕ borbulhasse para a caixa, o beat teria avançado antes de fechar
  assert(beatAntes === 0, 'o toque no ✕ não avançou o diálogo antes de fechá-lo');
  assert(await page.locator('#pad').isVisible(), 'o direcional volta depois de sair');

  // sair não pode deixar o direcional preso
  const pAntes = await page.evaluate(() => ({ x: __GAME.player.tx, y: __GAME.player.ty }));
  await page.waitForTimeout(600);
  const pDepois = await page.evaluate(() => ({ x: __GAME.player.tx, y: __GAME.player.ty }));
  assert(pAntes.x === pDepois.x && pAntes.y === pDepois.y,
    'sair da conversa não deixa o jogador andando sozinho');

  // ---------- minimapa ----------
  assert(await page.locator('#minimap').isVisible(), 'minimapa visível durante a exploração');

  // Sobreposição: com um objetivo longo, minimapa, chip e toast não podem
  // se cruzar. É a regressão mais provável ao mexer no layout.
  // Os textos vêm do PIOR CASO REAL do jogo, calculado a partir de DATA:
  // um literal escolhido a dedo pode ser curto demais e fazer o teste
  // passar à toa, além de envelhecer quando o conteúdo mudar.
  async function caixas() {
    await page.evaluate(() => {
      var maior = function (arr) {
        return arr.reduce(function (a, b) { return b.length > a.length ? b : a; }, '');
      };
      var toasts = window.DATA.CHAPTERS.map(function (c) {
        return '✔ Cap. ' + c.num + ' · ' + c.title;
      });
      // O prefixo do verbo faz parte do chip (verboDeTarefa) e ficava de
      // fora desta conta, subestimando a largura real. Usamos sempre a
      // versão mais longa das duas — "ESPAÇO", do desktop —, mesmo aqui no
      // viewport de celular: o #objectiveText é o mesmo elemento nos dois
      // modos, e um layout que aguenta a string maior aguenta a menor.
      var prefixo = '◈ Aperte ESPAÇO · ';
      var objetivos = [];
      Object.keys(window.DATA.TASKS).forEach(function (k) {
        window.DATA.TASKS[k].forEach(function (t) {
          objetivos.push(prefixo + t.label + ' · em PAVILHÃO WAIC');
        });
      });
      document.getElementById('objectiveText').textContent = maior(objetivos);
      var t = document.getElementById('toast');
      t.textContent = maior(toasts);
      t.classList.add('visible');
    });
    await page.waitForTimeout(150);
    return {
      mini: await page.locator('#minimapWrap').boundingBox(),
      obj: await page.locator('#objectiveText').boundingBox(),
      toast: await page.locator('#toast').boundingBox()
    };
  }
  const cruza = (a, b) => a && b &&
    a.x < b.x + b.width && b.x < a.x + a.width &&
    a.y < b.y + b.height && b.y < a.y + a.height;

  let bb = await caixas();
  assert(!cruza(bb.mini, bb.obj), 'retrato: minimapa não cobre o chip de objetivo');
  assert(!cruza(bb.mini, bb.toast), 'retrato: minimapa não cobre o toast');

  await page.setViewportSize({ width: 780, height: 390 });
  await page.waitForTimeout(400);
  bb = await caixas();
  assert(!cruza(bb.mini, bb.obj), 'paisagem: minimapa não cobre o chip de objetivo');
  assert(!cruza(bb.mini, bb.toast), 'paisagem: minimapa não cobre o toast');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);

  // recolher pelo toque
  const altura = (await page.locator('#minimapWrap').boundingBox()).height;
  await page.locator('#minimapWrap').tap();
  await page.waitForTimeout(250);
  const alturaOk = (await page.locator('#minimapWrap').boundingBox()).height;
  assert(alturaOk < altura, 'tocar no minimapa o recolhe');
  await page.locator('#minimapWrap').tap();
  await page.waitForTimeout(250);

  // mapa grande no Diário
  await page.locator('#btnMenu').tap();
  await page.waitForTimeout(350);
  assert(await page.locator('#mapaGrande img').isVisible(), 'mapa grande aparece no Diário');
  assert(!(await page.locator('#minimapWrap').isVisible()),
    'o minimapa some com o Diário aberto');
  await page.locator('#panel .closeBtn').tap();
  await page.waitForTimeout(250);

  // ---------- ficha ----------
  // abre a conversa do auditório e escolhe "Ver a ficha"
  await page.evaluate(() => {
    __GAME.teleport('xangai', 9, 29, 'up');
    __GAME.player.dir = 'up'; __GAME.player.moving = false;
    __GAME.key('Space');
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => { for (let i = 0; i < 400 && __GAME.dlg && !__GAME.dlg.choosing; i++) __GAME.key('Space'); });
  await page.waitForTimeout(150);
  // o segundo botão da escolha abre a ficha
  await page.locator('#dlgChoices button[data-i="1"]').tap();
  await page.waitForTimeout(300);
  assert(await page.locator('#ficha').isVisible(), 'a ficha abre pela escolha');
  assert(!(await page.locator('#pad').isVisible()), 'o direcional some com a ficha aberta');
  assert(await page.locator('#fichaFace').isVisible(), 'a ficha mostra um retrato');
  // a ficha rola sem estourar a largura da tela
  const overflow = await page.evaluate(() => {
    var el = document.getElementById('ficha');
    return el.scrollWidth > el.clientWidth + 1;
  });
  assert(!overflow, 'a ficha não vaza horizontalmente');
  await page.locator('#ficha .closeBtn').tap();
  await page.waitForTimeout(250);
  assert(!(await page.locator('#ficha').isVisible()), 'FECHAR fecha a ficha');

  // reabrir a ficha pelo Diário de Bordo
  await page.locator('#btnMenu').tap();
  await page.waitForTimeout(300);
  await page.locator('#panel li.fi.done[data-ficha="auditorio"]').tap();
  await page.waitForTimeout(300);
  assert(await page.locator('#ficha').isVisible(), 'a ficha reabre a partir do Diário');
  await page.locator('#ficha .closeBtn').tap();
  await page.waitForTimeout(250);
  assert(await page.locator('#panel').isVisible(),
    'fechar a ficha aberta pelo Diário volta ao Diário');
  await page.locator('#panel .closeBtn').tap();
  await page.waitForTimeout(200);

  assert(erros.length === 0, 'nenhum erro de console durante a partida' +
    (erros.length ? ': ' + erros.join(' | ') : ''));

  await browser.close();
  server.close();
  console.log(fails === 0 ? '\nTOQUE: TODOS OS TESTES PASSARAM ✔' : `\nTOQUE: ${fails} falha(s)`);
  process.exit(fails === 0 ? 0 : 1);
})().catch(e => { console.error('teste de toque quebrou:', e); process.exit(1); });
