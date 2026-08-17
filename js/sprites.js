/* ============================================================
 * sprites.js — Pixel art procedural (tiles, personagens, decors)
 * Tudo desenhado em runtime numa grade de pixels; sem assets.
 * Cada pixel guarda uma cor; o modo "gb" remapeia por luminância
 * para as 4 tonalidades clássicas do Game Boy.
 * ============================================================ */
(function () {
  'use strict';

  var TS = 16; // tamanho do tile em pixels

  var GB = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f']; // escuro → claro
  var paletteMode = 'color'; // padrão colorido (GBC); 'gb' é o modo monocromático

  function lum(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255;
    var g = parseInt(hex.slice(3, 5), 16) / 255;
    var b = parseInt(hex.slice(5, 7), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function toGB(hex) {
    var l = lum(hex);
    var i = Math.min(3, Math.max(0, Math.floor(l * 4)));
    // inverte: cores escuras viram tinta escura
    return GB[3 - i];
  }

  // ---------- Painter: grade w×h de cores ----------
  function Painter(w, h) {
    this.w = w; this.h = h;
    this.p = new Array(w * h).fill(null);
  }
  Painter.prototype.set = function (x, y, c) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c;
  };
  Painter.prototype.rect = function (x, y, w, h, c) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c);
  };
  Painter.prototype.hline = function (x, y, w, c) { this.rect(x, y, w, 1, c); };
  Painter.prototype.vline = function (x, y, h, c) { this.rect(x, y, 1, h, c); };
  Painter.prototype.circle = function (cx, cy, r, c) {
    for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++)
      if (x * x + y * y <= r * r + r * 0.5) this.set(cx + x, cy + y, c);
  };
  Painter.prototype.bake = function (gb) {
    var cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    var g = cv.getContext('2d');
    for (var y = 0; y < this.h; y++) for (var x = 0; x < this.w; x++) {
      var c = this.p[y * this.w + x];
      if (!c) continue;
      g.fillStyle = gb ? toGB(c) : c;
      g.fillRect(x, y, 1, 1);
    }
    return cv;
  };

  // pseudo-aleatório determinístico
  function rnd(x, y, m) { return ((x * 73856093) ^ (y * 19349663)) % m; }

  // ============================================================
  // TILES 16×16
  // ============================================================
  var TILE_DEFS = {
    grass: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      for (var i = 0; i < 9; i++) {
        var x = (rnd(i, 3, 13) + 1) % 15, y = (rnd(i, 7, 11) + 2) % 15;
        p.set(x, y, '#3d8038'); p.set(x + 1, y, '#3d8038');
      }
    },
    grass2: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.set(3, 4, '#3d8038'); p.set(4, 4, '#3d8038'); p.set(11, 9, '#3d8038');
      p.set(12, 9, '#3d8038'); p.set(6, 12, '#3d8038');
    },
    flower: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      [[4, 5, '#f0f0f0'], [11, 10, '#f8d838'], [7, 13, '#f0f0f0']].forEach(function (f) {
        p.set(f[0], f[1], f[2]); p.set(f[0] - 1, f[1], f[2]); p.set(f[0] + 1, f[1], f[2]);
        p.set(f[0], f[1] - 1, f[2]); p.set(f[0], f[1] + 1, '#2f6828');
      });
    },
    path: function (p) {
      p.rect(0, 0, 16, 16, '#d8c888');
      p.set(2, 3, '#c0ac70'); p.set(9, 6, '#c0ac70'); p.set(5, 11, '#c0ac70');
      p.set(13, 13, '#c0ac70'); p.set(12, 2, '#c0ac70');
    },
    plaza: function (p) {
      p.rect(0, 0, 16, 16, '#c8c0b0');
      p.hline(0, 0, 16, '#a89880'); p.vline(0, 0, 16, '#a89880');
      p.set(8, 8, '#b0a088');
    },
    road: function (p) {
      p.rect(0, 0, 16, 16, '#707078');
      p.hline(0, 0, 16, '#585860'); p.hline(0, 15, 16, '#585860');
      p.hline(2, 7, 5, '#e8e8d8'); p.hline(10, 7, 5, '#e8e8d8');
    },
    water: function (p) {
      p.rect(0, 0, 16, 16, '#3878c8');
      p.hline(2, 4, 4, '#60a0e0'); p.hline(9, 9, 5, '#60a0e0'); p.hline(4, 13, 3, '#60a0e0');
    },
    tree: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(6, 11, 4, 4, '#7a4a20');
      p.circle(8, 6, 6, '#206820'); p.circle(6, 5, 4, '#2f8828'); p.circle(10, 4, 3, '#48a038');
    },
    pine: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(7, 12, 3, 3, '#7a4a20');
      p.circle(8, 9, 4, '#185828'); p.circle(8, 5, 3, '#207038'); p.set(8, 2, '#289048');
      p.set(7, 3, '#289048'); p.set(9, 3, '#289048');
    },
    bush: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.circle(5, 10, 4, '#2f8828'); p.circle(11, 10, 4, '#2f8828'); p.circle(8, 8, 4, '#48a038');
    },
    hedge: function (p) {
      p.rect(0, 0, 16, 16, '#2f8828');
      p.hline(0, 0, 16, '#48a038'); p.hline(0, 15, 16, '#1f6818');
      p.set(4, 5, '#48a038'); p.set(11, 9, '#48a038');
    },
    rock: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.circle(8, 9, 5, '#98989b'); p.hline(5, 7, 4, '#c0c0c4'); p.hline(4, 12, 8, '#68686c');
    },
    tarmac: function (p) {
      p.rect(0, 0, 16, 16, '#8a8a92');
      p.set(3, 5, '#78787f'); p.set(10, 9, '#78787f'); p.set(6, 13, '#78787f');
    },
    runway: function (p) {
      p.rect(0, 0, 16, 16, '#8a8a92');
      p.hline(0, 7, 6, '#f0f0e8'); p.hline(10, 7, 6, '#f0f0e8');
    },
    track: function (p) {
      p.rect(0, 0, 16, 16, '#9a8a76');
      p.vline(4, 0, 16, '#d8d8dc'); p.vline(11, 0, 16, '#d8d8dc');
      for (var y = 1; y < 16; y += 4) p.hline(2, y, 12, '#6a5a48');
    },
    platform: function (p) {
      p.rect(0, 0, 16, 16, '#d0d0d4');
      p.hline(0, 15, 16, '#f0c030'); p.hline(0, 14, 16, '#909094');
    },
    fence: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(0, 6, 16, 3, '#a87840'); p.rect(1, 3, 3, 11, '#c09050'); p.rect(12, 3, 3, 11, '#c09050');
      p.hline(0, 6, 16, '#c09050');
    },
    sign: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(7, 8, 2, 7, '#7a4a20');
      p.rect(2, 1, 12, 8, '#e8d8a8'); p.rect(2, 1, 12, 1, '#b09858');
      p.hline(4, 4, 8, '#685838'); p.hline(4, 6, 5, '#685838');
    },
    bench: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(2, 5, 12, 3, '#a87840'); p.rect(2, 9, 12, 2, '#c09050');
      p.rect(3, 11, 2, 3, '#7a4a20'); p.rect(11, 11, 2, 3, '#7a4a20');
    },
    lantern: function (p) {
      p.rect(0, 0, 16, 16, '#58a848');
      p.rect(7, 4, 2, 11, '#585860');
      p.rect(5, 1, 6, 5, '#d83838'); p.set(7, 0, '#f8d838'); p.set(8, 0, '#f8d838');
      p.hline(6, 3, 4, '#f8d838');
    },
    monument: function (p) {
      p.rect(0, 0, 16, 16, '#c8c0b0');
      p.rect(2, 12, 12, 3, '#98989b'); p.rect(4, 9, 8, 3, '#b0b0b4');
      p.rect(6, 2, 4, 7, '#d0d0d4'); p.set(7, 1, '#e8e8ec'); p.set(8, 1, '#e8e8ec');
    },
    // --- prédios ---
    roofTR: function (p) { roof(p, '#c84040', true); },
    roofBR: function (p) { roof(p, '#c84040', false); },
    roofTB: function (p) { roof(p, '#3868b0', true); },
    roofBB: function (p) { roof(p, '#3868b0', false); },
    roofTG: function (p) { roof(p, '#389058', true); },
    roofBG: function (p) { roof(p, '#389058', false); },
    roofTY: function (p) { roof(p, '#d8a020', true); },
    roofBY: function (p) { roof(p, '#d8a020', false); },
    roofTP: function (p) { roof(p, '#7848a0', true); },
    roofBP: function (p) { roof(p, '#7848a0', false); },
    roofTK: function (p) { roof(p, '#484850', true); },
    roofBK: function (p) { roof(p, '#484850', false); },
    wall: function (p) {
      p.rect(0, 0, 16, 16, '#e8dcc0');
      p.hline(0, 0, 16, '#c0b090'); p.hline(0, 15, 16, '#b0a080');
    },
    wallB: function (p) {
      p.rect(0, 0, 16, 16, '#d0d8e0');
      p.hline(0, 0, 16, '#a8b8c8'); p.hline(0, 15, 16, '#98a8b8');
    },
    window: function (p) {
      p.rect(0, 0, 16, 16, '#e8dcc0');
      p.rect(3, 3, 10, 9, '#58a8d8'); p.rect(3, 3, 10, 2, '#a8d8f0');
      p.hline(0, 15, 16, '#b0a080'); p.vline(7, 3, 9, '#e8dcc0');
    },
    windowB: function (p) {
      p.rect(0, 0, 16, 16, '#d0d8e0');
      p.rect(3, 3, 10, 9, '#3878c8'); p.rect(3, 3, 10, 2, '#78b8e8');
      p.hline(0, 15, 16, '#98a8b8'); p.vline(7, 3, 9, '#d0d8e0');
    },
    door: function (p) {
      p.rect(0, 0, 16, 16, '#e8dcc0');
      p.rect(4, 4, 8, 12, '#7a4a20'); p.rect(5, 5, 6, 5, '#a87840');
      p.set(10, 10, '#f8d838');
    },
    doorB: function (p) {
      p.rect(0, 0, 16, 16, '#d0d8e0');
      p.rect(4, 4, 8, 12, '#3868b0'); p.rect(5, 5, 6, 5, '#58a8d8');
      p.set(10, 10, '#f8d838');
    },
    pillar: function (p) {
      p.rect(0, 0, 16, 16, '#d8d0c0');
      p.rect(4, 0, 8, 16, '#f0ece0'); p.vline(4, 0, 16, '#c0b8a8'); p.vline(11, 0, 16, '#c0b8a8');
    },
    gate: function (p) {
      p.rect(0, 0, 16, 16, '#b03030');
      p.rect(4, 0, 8, 16, '#d04848'); p.set(7, 8, '#f8d838'); p.set(8, 8, '#f8d838');
      p.hline(0, 0, 16, '#802020'); p.hline(0, 15, 16, '#802020');
    },
    // --- interiores ---
    floor: function (p) {
      p.rect(0, 0, 16, 16, '#e0d8c8');
      p.hline(0, 0, 16, '#c8c0b0'); p.vline(0, 0, 16, '#c8c0b0');
    },
    floorB: function (p) {
      p.rect(0, 0, 16, 16, '#b8c8d8');
      p.hline(0, 0, 16, '#98a8bc'); p.vline(0, 0, 16, '#98a8bc');
    },
    carpet: function (p) {
      p.rect(0, 0, 16, 16, '#b03040');
      p.rect(1, 1, 14, 14, '#c84858'); p.set(3, 3, '#e8a858'); p.set(12, 12, '#e8a858');
      p.set(12, 3, '#e8a858'); p.set(3, 12, '#e8a858');
    },
    wallI: function (p) {
      p.rect(0, 0, 16, 16, '#a89880');
      p.hline(0, 0, 16, '#887860'); p.hline(0, 15, 16, '#887860');
      p.vline(5, 0, 16, '#988870'); p.vline(11, 0, 16, '#988870');
    },
    exhibit: function (p) {
      p.rect(0, 0, 16, 16, '#e0d8c8');
      p.rect(3, 6, 10, 8, '#c8c0b0'); p.rect(3, 6, 10, 2, '#f0ece0');
      p.rect(6, 2, 4, 4, '#58a8d8');
    },
    screen: function (p) {
      p.rect(0, 0, 16, 16, '#484850');
      p.rect(2, 2, 12, 10, '#38d8c8'); p.hline(3, 4, 8, '#a8f0e8'); p.hline(3, 7, 5, '#a8f0e8');
      p.rect(6, 12, 4, 3, '#686870');
    },
    server: function (p) {
      p.rect(0, 0, 16, 16, '#28282e');
      p.rect(2, 1, 12, 14, '#38383f');
      for (var y = 3; y < 13; y += 3) {
        p.hline(3, y, 8, '#202026');
        p.set(12, y, '#58f868'); p.set(13, y, '#f8d838');
      }
    },
    booth: function (p) {
      p.rect(0, 0, 16, 16, '#e0d8c8');
      p.rect(2, 8, 12, 6, '#d87838'); p.rect(2, 8, 12, 2, '#f0a858');
      p.rect(4, 2, 8, 5, '#f0f0e8'); p.hline(5, 4, 6, '#c84040');
    },
    stage: function (p) {
      p.rect(0, 0, 16, 16, '#986838');
      p.hline(0, 0, 16, '#b08048'); p.hline(0, 15, 16, '#684820');
    },
    ringT: function (p) { // corda superior do ringue
      p.rect(0, 0, 16, 16, '#d8d0c8');
      p.hline(0, 3, 16, '#c84040'); p.hline(0, 6, 16, '#3868b0');
    },
    ringF: function (p) {
      p.rect(0, 0, 16, 16, '#d8d0c8');
      p.set(4, 5, '#b8b0a8'); p.set(11, 10, '#b8b0a8');
    },
    table: function (p) {
      p.rect(0, 0, 16, 16, '#a87840');
      p.rect(1, 3, 14, 9, '#c09050'); p.rect(1, 3, 14, 2, '#d8b070');
      p.set(5, 6, '#f0f0e8'); p.set(10, 7, '#3868b0');
    },
    plant: function (p) {
      p.rect(0, 0, 16, 16, '#e0d8c8');
      p.rect(5, 10, 6, 5, '#b06030');
      p.circle(8, 7, 4, '#2f8828'); p.circle(6, 6, 2, '#48a038');
    },
    counter: function (p) {
      p.rect(0, 0, 16, 16, '#c8b898');
      p.rect(0, 4, 16, 8, '#e8dcc0'); p.hline(0, 4, 16, '#f0ece0');
      p.hline(0, 11, 16, '#b0a080');
    }
  };

  function roof(p, color, top) {
    p.rect(0, 0, 16, 16, color);
    if (top) {
      p.hline(0, 0, 16, shade(color, 1.4));
      p.hline(0, 1, 16, shade(color, 1.2));
      for (var x = 0; x < 16; x += 4) p.vline(x, 2, 14, shade(color, 0.8));
    } else {
      p.hline(0, 14, 16, shade(color, 0.75));
      p.hline(0, 15, 16, shade(color, 0.6));
      for (var x = 2; x < 16; x += 4) p.vline(x, 0, 13, shade(color, 0.85));
    }
  }

  function shade(hex, f) {
    var r = Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * f));
    var g = Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * f));
    var b = Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * f));
    return '#' + [r, g, b].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  // ============================================================
  // PERSONAGENS — gerador de humanoides 16×16, 4 direções × 3 frames
  // ============================================================
  function makeHuman(o) {
    // o: {skin, hair, shirt, pants, shoes, pack (cor da mochila, opcional)}
    var frames = { down: [], up: [], left: [], right: [] };
    var legSets = [
      [[4, 6], [9, 11]],   // parado
      [[3, 5], [10, 12]],  // passo aberto
      [[5, 7], [8, 10]]    // passo cruzado
    ];
    ['down', 'up', 'left'].forEach(function (dir) {
      for (var f = 0; f < 3; f++) {
        var p = new Painter(16, 16);
        drawHuman(p, o, dir, legSets[f]);
        frames[dir].push(p);
      }
    });
    // right = espelho de left
    for (var f2 = 0; f2 < 3; f2++) {
      var p2 = new Painter(16, 16);
      var src = frames.left[f2];
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++)
        p2.set(15 - x, y, src.p[y * 16 + x]);
      frames.right.push(p2);
    }
    return frames;
  }

  function drawHuman(p, o, dir, legs) {
    var S = o.skin, H = o.hair, C = o.shirt, P = o.pants, E = '#202028';
    if (dir === 'down' || dir === 'up') {
      // cabelo / topo
      p.rect(4, 1, 8, 1, H); p.rect(3, 2, 10, 2, H);
      if (dir === 'down') {
        p.set(3, 4, H); p.set(12, 4, H); p.set(3, 5, H); p.set(12, 5, H);
        p.rect(4, 4, 8, 3, S);
        p.set(5, 5, E); p.set(6, 5, E); p.set(9, 5, E); p.set(10, 5, E); // olhos
      } else {
        p.rect(3, 4, 10, 3, H);
      }
      p.rect(6, 7, 4, 1, S); // pescoço
      // corpo
      p.rect(3, 8, 10, 3, C);
      p.rect(2, 8, 1, 2, C); p.rect(13, 8, 1, 2, C); // braços
      p.set(2, 10, S); p.set(13, 10, S);             // mãos
      if (o.pack && dir === 'up') p.rect(4, 8, 8, 3, o.pack);
      if (o.pack && dir === 'down') { p.set(3, 8, o.pack); p.set(12, 8, o.pack); }
      // pernas
      var l1 = legs[0], l2 = legs[1];
      p.rect(l1[0], 11, l1[1] - l1[0] + 1, 3, P);
      p.rect(l2[0], 11, l2[1] - l2[0] + 1, 3, P);
      p.rect(l1[0], 14, l1[1] - l1[0] + 1, 1, o.shoes);
      p.rect(l2[0], 14, l2[1] - l2[0] + 1, 1, o.shoes);
    } else { // left (perfil)
      p.rect(5, 1, 7, 1, H); p.rect(4, 2, 9, 2, H);
      p.rect(8, 4, 5, 3, H);            // cabelo atrás
      p.rect(4, 4, 4, 3, S);            // rosto
      p.set(5, 5, E);                   // olho
      p.rect(6, 7, 4, 1, S);
      p.rect(4, 8, 9, 3, C);
      p.rect(3, 8, 1, 2, C); p.rect(13, 8, 1, 2, C);
      p.set(3, 10, S); p.set(13, 10, S);
      if (o.pack) p.rect(9, 8, 4, 3, o.pack);
      var a = legs[0], b = legs[1];
      p.rect(a[0], 11, a[1] - a[0] + 1, 3, P);
      p.rect(b[0], 11, b[1] - b[0] + 1, 3, P);
      p.rect(a[0], 14, a[1] - a[0] + 1, 1, o.shoes);
      p.rect(b[0], 14, b[1] - b[0] + 1, 1, o.shoes);
    }
  }

  function makeRobot() {
    var frames = { down: [], up: [], left: [], right: [] };
    var body = '#d8d8e0', dark = '#48485a', glow = '#38d8c8';
    ['down', 'up', 'left'].forEach(function (dir) {
      for (var f = 0; f < 3; f++) {
        var p = new Painter(16, 16);
        p.set(8, 0, glow); p.vline(8, 1, 1, dark);          // antena
        p.rect(4, 2, 8, 5, body);                            // cabeça
        p.rect(4, 2, 8, 1, '#f0f0f5');
        if (dir === 'down') { p.rect(5, 4, 6, 2, dark); p.set(6, 4, glow); p.set(9, 4, glow); }
        else if (dir === 'left') { p.rect(4, 4, 3, 2, dark); p.set(5, 4, glow); }
        else { p.rect(4, 4, 8, 2, shade(body, 0.85)); }
        p.rect(3, 8, 10, 3, body);                           // torso
        p.rect(5, 9, 6, 2, shade(body, 0.8)); p.set(7, 9, glow); p.set(8, 9, glow);
        p.rect(2, 8, 1, 3, shade(body, 0.9)); p.rect(13, 8, 1, 3, shade(body, 0.9));
        var off = f === 1 ? -1 : (f === 2 ? 1 : 0);
        p.rect(4 + off, 11, 3, 3, shade(body, 0.9));
        p.rect(9 - off, 11, 3, 3, shade(body, 0.9));
        p.rect(4 + off, 14, 3, 1, dark); p.rect(9 - off, 14, 3, 1, dark);
        frames[dir].push(p);
      }
    });
    for (var f2 = 0; f2 < 3; f2++) {
      var p2 = new Painter(16, 16), src = frames.left[f2];
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) p2.set(15 - x, y, src.p[y * 16 + x]);
      frames.right.push(p2);
    }
    return frames;
  }

  function makeRobotDog() {
    var frames = { down: [], up: [], left: [], right: [] };
    var body = '#c8c8d0', dark = '#40404c', glow = '#38d8c8';
    for (var f = 0; f < 3; f++) {
      var p = new Painter(16, 16);
      var bob = f === 1 ? 1 : 0;
      p.rect(4, 7 + bob, 8, 4, body);                        // corpo
      p.rect(11, 5 + bob, 4, 4, body);                       // cabeça
      p.set(14, 6 + bob, glow);                              // olho
      p.set(11, 4 + bob, dark); p.set(14, 4 + bob, dark);    // orelhas
      p.set(3, 6 + bob, dark);                               // cauda
      var legOff = f === 2 ? 1 : 0;
      p.vline(5 + legOff, 11, 4, dark); p.vline(10 - legOff, 11, 4, dark);
      frames.left.push(p);
      var pr = new Painter(16, 16);
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) pr.set(15 - x, y, p.p[y * 16 + x]);
      frames.right.push(pr);
      frames.down.push(p); frames.up.push(p);
    }
    return frames;
  }

  // ============================================================
  // DECORS — imagens grandes desenhadas sobre o mapa (trem, avião...)
  // ============================================================
  function makeTrain() { // 80×32, trem-bala visto de lado
    var p = new Painter(80, 32);
    p.rect(4, 8, 72, 14, '#f0f0f4');
    p.rect(4, 8, 72, 3, '#3868b0');
    p.rect(4, 18, 72, 4, '#3868b0');
    // nariz aerodinâmico
    p.rect(76, 10, 2, 10, '#f0f0f4'); p.rect(78, 12, 2, 6, '#f0f0f4');
    p.rect(76, 10, 2, 2, '#3868b0'); p.rect(78, 12, 2, 1, '#3868b0');
    p.rect(0, 12, 4, 8, '#d8d8e0');
    for (var x = 8; x < 70; x += 9) p.rect(x, 12, 6, 4, '#203040'); // janelas
    p.rect(30, 12, 4, 10, '#203040');                             // porta
    p.rect(8, 24, 8, 3, '#484850'); p.rect(60, 24, 8, 3, '#484850'); // bogies
    return p;
  }

  function makePlane() { // 48×32, avião visto de cima
    var p = new Painter(48, 32);
    p.rect(6, 14, 34, 5, '#f0f0f4');          // fuselagem
    p.rect(40, 15, 4, 3, '#f0f0f4');
    p.rect(44, 16, 2, 1, '#d8d8e0');
    p.rect(18, 4, 8, 24, '#d8d8e0');          // asas
    p.rect(18, 4, 8, 3, '#c84040'); p.rect(18, 25, 8, 3, '#c84040');
    p.rect(4, 12, 4, 9, '#d8d8e0');           // cauda
    p.rect(2, 13, 2, 7, '#c84040');
    for (var x = 10; x < 38; x += 4) p.set(x, 15, '#203040'); // janelas
    return p;
  }

  function makeCar(color) { // 16×16, carro visto de cima
    var p = new Painter(16, 16);
    p.rect(4, 2, 8, 12, color);
    p.rect(5, 4, 6, 3, '#203040'); p.rect(5, 10, 6, 2, '#203040');
    p.rect(3, 3, 1, 3, '#28282e'); p.rect(12, 3, 1, 3, '#28282e');
    p.rect(3, 10, 1, 3, '#28282e'); p.rect(12, 10, 1, 3, '#28282e');
    return p;
  }

  function makePanda() { // 16×16
    var p = new Painter(16, 16);
    p.rect(4, 2, 8, 7, '#f0f0f0');
    p.rect(3, 1, 3, 3, '#28282e'); p.rect(10, 1, 3, 3, '#28282e'); // orelhas
    p.rect(5, 4, 2, 2, '#28282e'); p.rect(9, 4, 2, 2, '#28282e');  // olhos
    p.set(7, 7, '#28282e'); p.set(8, 7, '#28282e');
    p.rect(4, 9, 8, 4, '#28282e');
    p.rect(3, 13, 3, 2, '#f0f0f0'); p.rect(10, 13, 3, 2, '#f0f0f0');
    return p;
  }

  // ============================================================
  // Catálogo de personagens
  // ============================================================
  var CHARS = {
    guilherme: makeHuman({ skin: '#e8b890', hair: '#4a2a18', shirt: '#2858a0', pants: '#38384a', shoes: '#282828', pack: '#c84040' }),
    minister: makeHuman({ skin: '#c89068', hair: '#282828', shirt: '#389058', pants: '#282828', shoes: '#282828' }),
    official: makeHuman({ skin: '#e8c098', hair: '#282828', shirt: '#484858', pants: '#282828', shoes: '#282828' }),
    business_cn: makeHuman({ skin: '#e8c098', hair: '#181818', shirt: '#28282e', pants: '#28282e', shoes: '#181818' }),
    business_fx: makeHuman({ skin: '#f0c8a0', hair: '#b08828', shirt: '#7a4a68', pants: '#38384a', shoes: '#282828' }),
    engineer: makeHuman({ skin: '#e8c098', hair: '#181818', shirt: '#c84040', pants: '#28282e', shoes: '#282828' }),
    student: makeHuman({ skin: '#e8c098', hair: '#181818', shirt: '#38a8b8', pants: '#2858a0', shoes: '#e8e8e8' }),
    worker: makeHuman({ skin: '#e8c098', hair: '#282828', shirt: '#d87838', pants: '#484850', shoes: '#282828' }),
    child: makeHuman({ skin: '#f0c8a0', hair: '#282828', shirt: '#f8d838', pants: '#c84040', shoes: '#e8e8e8' }),
    researcher: makeHuman({ skin: '#e8c098', hair: '#686868', shirt: '#e8e8e8', pants: '#38384a', shoes: '#282828' }),
    teacher: makeHuman({ skin: '#e8c098', hair: '#482818', shirt: '#7848a0', pants: '#28282e', shoes: '#282828' }),
    elder: makeHuman({ skin: '#e8c098', hair: '#c8c8c8', shirt: '#686858', pants: '#484848', shoes: '#282828' }),
    vendor: makeHuman({ skin: '#e8c098', hair: '#181818', shirt: '#48a048', pants: '#684820', shoes: '#282828' }),
    guard: makeHuman({ skin: '#e8c098', hair: '#181818', shirt: '#284828', pants: '#284828', shoes: '#181818' }),
    robot: makeRobot(),
    robotdog: makeRobotDog(),
    panda: { down: [makePanda()], up: [makePanda()], left: [makePanda()], right: [makePanda()] }
  };

  // ============================================================
  // Cache e API pública
  // ============================================================
  var tileCache = {};   // mode:name → canvas
  var charCache = {};   // mode:char:dir:frame → canvas
  var decorCache = {};

  var DECORS = {
    train: makeTrain,
    plane: makePlane,
    carR: function () { return makeCar('#c84040'); },
    carB: function () { return makeCar('#3868b0'); }
  };

  function tile(name) {
    var key = paletteMode + ':' + name;
    if (!tileCache[key]) {
      var p = new Painter(TS, TS);
      (TILE_DEFS[name] || TILE_DEFS.grass)(p);
      tileCache[key] = p.bake(paletteMode === 'gb');
    }
    return tileCache[key];
  }

  function chr(name, dir, frame) {
    var set = CHARS[name] || CHARS.guilherme;
    var arr = set[dir] || set.down;
    var fr = arr[Math.min(frame, arr.length - 1)];
    var key = paletteMode + ':' + name + ':' + dir + ':' + frame;
    if (!charCache[key]) charCache[key] = fr.bake(paletteMode === 'gb');
    return charCache[key];
  }

  function decor(name) {
    var key = paletteMode + ':' + name;
    if (!decorCache[key]) decorCache[key] = DECORS[name]().bake(paletteMode === 'gb');
    return decorCache[key];
  }

  function setPalette(mode) {
    if (mode !== 'gb' && mode !== 'color') return;
    paletteMode = mode;
  }
  function getPalette() { return paletteMode; }

  window.SPR = {
    TS: TS,
    tile: tile,
    chr: chr,
    decor: decor,
    setPalette: setPalette,
    getPalette: getPalette
  };
})();
