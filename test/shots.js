/* Captura telas do jogo em viewports reais (celular retrato/paisagem e
 * desktop) dirigindo o index.html com os hooks de window.__GAME.
 * Uso: node test/shots.js [pasta-de-saida] */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { serve, chromePath } = require('./harness');

const OUT = process.argv[2] || '/tmp/shots';

const VIEWS = [
  { name: 'celular-retrato', viewport: { width: 390, height: 844 }, touch: true },
  { name: 'celular-paisagem', viewport: { width: 844, height: 390 }, touch: true },
  { name: 'desktop', viewport: { width: 1280, height: 800 }, touch: false }
];

// Fecha qualquer diálogo aberto antes de montar a próxima cena — sem isso
// os toques seguintes só avançavam o texto da intro.
function fecharDialogo(g) {
  for (let i = 0; i < 400 && g.mode === 'dialog'; i++) g.key('Space');
}

// cenas: [sufixo, função executada na página]
const SCENES = [
  ['1-titulo', null],
  ['2-exploracao', (g) => { g.key('Enter'); }],   // controles de toque à mostra
  ['3-dialogo', (g) => {
    g.player.tx = 24; g.player.ty = 10; g.player.dir = 'up'; g.player.moving = false;
    g.key('Space');
  }],
  ['4-foto', (g) => {
    g.teleport('pavilhao', 4, 3, 'up');
    g.player.dir = 'up'; g.player.moving = false;
    g.key('Space');
  }],
  ['5-saber-mais', (g) => {
    for (let i = 0; i < 400 && g.dlg && !g.dlg.choosing; i++) g.key('Space');
  }],
  ['6-diario', (g) => { g.panel(true); }]
];

(async () => {
  const { server, url } = await serve();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromePath(chromium) });

  for (const v of VIEWS) {
    const ctx = await browser.newContext({
      viewport: v.viewport, hasTouch: v.touch, isMobile: v.touch,
      deviceScaleFactor: v.touch ? 3 : 2
    });
    const page = await ctx.newPage();
    await page.goto(url);
    await page.waitForTimeout(400);

    for (const [label, fn] of SCENES) {
      if (fn) {
        if (label === '2-exploracao') {
          await page.evaluate('(' + fn.toString() + ')(window.__GAME)');
          await page.waitForTimeout(1400);                       // intro abre sozinha
          await page.evaluate('(' + fecharDialogo.toString() + ')(window.__GAME)');
        } else if (label === '3-dialogo' || label === '4-foto') {
          await page.evaluate('(' + fecharDialogo.toString() + ')(window.__GAME)');
          await page.evaluate('(' + fn.toString() + ')(window.__GAME)');
          await page.waitForTimeout(500);
          await page.evaluate('window.__GAME.key("Space")');     // completa a fala
        } else {
          await page.evaluate('(' + fn.toString() + ')(window.__GAME)');
        }
        await page.waitForTimeout(700);
      }
      await page.screenshot({ path: path.join(OUT, `${v.name}-${label}.png`) });
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log('capturas em ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
