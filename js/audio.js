/* ============================================================
 * audio.js — Trilha sonora e efeitos chiptune (Web Audio API)
 * Estilo Game Boy: 2 canais de onda quadrada + ruído.
 * Nenhum asset externo: tudo é sintetizado em runtime.
 * ============================================================ */
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var muted = false;
  var currentSong = null;
  var songTimer = null;
  var nextNoteTime = 0;
  var songPos = 0;

  // Frequências (nota → Hz). Notação: letra + oitava, ex: 'A4', 'C#5'.
  function freq(note) {
    if (note === '--' || note === 'R') return 0;
    var names = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    var n = note.replace('#', '');
    var semit = names[n[0].toUpperCase()] + (note.indexOf('#') >= 0 ? 1 : 0);
    var oct = parseInt(note.slice(-1), 10);
    var midi = semit + (oct + 1) * 12;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Cada música: { bpm, lead: [[nota, durEmSemicolcheias]...], bass: [...] }
  var SONGS = {
    title: {
      bpm: 100,
      lead: [
        ['E4',4],['G4',4],['A4',8],['G4',4],['E4',4],
        ['D4',4],['E4',4],['G4',8],['R',8],
        ['A4',4],['B4',4],['C5',8],['B4',4],['A4',4],
        ['G4',4],['A4',4],['E4',12],['R',4]
      ],
      bass: [
        ['C3',8],['G2',8],['A2',8],['E2',8],
        ['F2',8],['C3',8],['G2',16]
      ]
    },
    shanghai: {
      bpm: 112,
      lead: [
        ['E4',2],['G4',2],['A4',4],['A4',2],['B4',2],['C5',4],
        ['B4',2],['A4',2],['G4',4],['E4',8],
        ['D4',2],['E4',2],['G4',4],['G4',2],['A4',2],['B4',4],
        ['A4',2],['G4',2],['E4',4],['D4',8],
        ['E4',2],['G4',2],['A4',4],['C5',4],['B4',2],['A4',2],
        ['G4',4],['E4',4],['D4',4],['E4',4]
      ],
      bass: [
        ['A2',4],['E3',4],['A2',4],['E3',4],
        ['F2',4],['C3',4],['G2',4],['D3',4],
        ['A2',4],['E3',4],['F2',4],['G2',4],
        ['A2',4],['E3',4],['A2',8]
      ]
    },
    beijing: {
      bpm: 96,
      lead: [
        ['A3',4],['C4',4],['D4',4],['E4',4],
        ['G4',4],['E4',4],['D4',8],
        ['E4',4],['G4',4],['A4',4],['G4',4],
        ['E4',4],['D4',4],['C4',8],
        ['D4',4],['E4',4],['G4',4],['E4',4],
        ['D4',4],['C4',4],['A3',8]
      ],
      bass: [
        ['A2',8],['A2',8],['F2',8],['G2',8],
        ['A2',8],['G2',8],['F2',8],['E2',8]
      ]
    },
    interior: {
      bpm: 120,
      lead: [
        ['C4',2],['E4',2],['G4',2],['E4',2],['A4',2],['G4',2],['E4',4],
        ['D4',2],['F4',2],['A4',2],['F4',2],['G4',2],['F4',2],['D4',4],
        ['C4',2],['E4',2],['G4',2],['E4',2],['C5',2],['B4',2],['A4',4],
        ['G4',2],['E4',2],['D4',2],['E4',2],['C4',8]
      ],
      bass: [
        ['C3',4],['G2',4],['A2',4],['E2',4],
        ['F2',4],['G2',4],['C3',8]
      ]
    },
    ending: {
      bpm: 88,
      lead: [
        ['G4',4],['A4',4],['B4',8],
        ['D5',4],['B4',4],['A4',8],
        ['G4',4],['A4',4],['B4',4],['A4',4],
        ['G4',4],['E4',4],['D4',8],
        ['E4',4],['G4',4],['A4',8],['B4',4],['A4',4],
        ['G4',16]
      ],
      bass: [
        ['G2',8],['D3',8],['E2',8],['B2',8],
        ['C3',8],['G2',8],['D2',8],['G2',8]
      ]
    }
  };

  function ensureCtx() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch (e) { return false; }
  }

  function tone(f, t0, dur, type, vol) {
    if (!f) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.92);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur);
  }

  function noise(t0, dur, vol) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g); g.connect(master);
    src.start(t0);
  }

  // Toca um canal inteiro (sequência) a partir de um tempo base.
  function scheduleChannel(seq, startTime, stepDur, type, vol) {
    var t = startTime;
    for (var i = 0; i < seq.length; i++) {
      var note = seq[i][0], steps = seq[i][1];
      var dur = steps * stepDur;
      if (note !== 'R') tone(freq(note), t, dur, type, vol);
      t += dur;
    }
    return t - startTime;
  }

  function songDuration(song) {
    var stepDur = 60 / song.bpm / 4; // semicolcheia
    var total = 0;
    for (var i = 0; i < song.lead.length; i++) total += song.lead[i][1];
    return total * stepDur;
  }

  function playSong(name) {
    if (!ensureCtx()) return;
    if (currentSong === name) return;
    stopSong();
    currentSong = name;
    if (muted || !name) return;
    var song = SONGS[name];
    if (!song) return;
    var stepDur = 60 / song.bpm / 4;
    var dur = songDuration(song);
    function loop() {
      if (currentSong !== name || muted) return;
      var t0 = ctx.currentTime + 0.06;
      scheduleChannel(song.lead, t0, stepDur, 'square', 0.5);
      scheduleChannel(song.bass, t0, stepDur, 'triangle', 0.6);
      // "chimbal" de ruído a cada semínima
      var beat = stepDur * 4;
      for (var t = 0; t < dur; t += beat) noise(t0 + t, 0.03, 0.08);
      songTimer = setTimeout(loop, dur * 1000);
    }
    loop();
  }

  function stopSong() {
    currentSong = null;
    if (songTimer) { clearTimeout(songTimer); songTimer = null; }
  }

  function blip() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    tone(freq('A5'), t, 0.05, 'square', 0.25);
  }

  function confirmSfx() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    tone(freq('E5'), t, 0.06, 'square', 0.3);
    tone(freq('A5'), t + 0.07, 0.09, 'square', 0.3);
  }

  function bump() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    tone(freq('C3'), t, 0.08, 'square', 0.35);
  }

  function step() {
    if (!ensureCtx() || muted) return;
    noise(ctx.currentTime, 0.03, 0.05);
  }

  function warpSfx() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    ['C4','E4','G4','C5'].forEach(function (n, i) {
      tone(freq(n), t + i * 0.06, 0.08, 'square', 0.28);
    });
  }

  function jingle() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    [['E4',0],['G4',0.1],['C5',0.2],['E5',0.3],['G5',0.45]].forEach(function (p) {
      tone(freq(p[0]), t + p[1], 0.14, 'square', 0.3);
    });
  }

  function shutter() {
    if (!ensureCtx() || muted) return;
    noise(ctx.currentTime, 0.06, 0.4);
    tone(freq('E6'), ctx.currentTime + 0.05, 0.05, 'square', 0.2);
  }

  function trainSfx() {
    if (!ensureCtx() || muted) return;
    var t = ctx.currentTime;
    for (var i = 0; i < 10; i++) noise(t + i * 0.16, 0.08, 0.18);
    tone(freq('A3'), t, 0.9, 'triangle', 0.25);
    tone(freq('D4'), t + 0.15, 0.7, 'triangle', 0.2);
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopSong();
    return muted;
  }

  // Navegadores de celular criam o AudioContext já 'suspended' quando ele nasce
  // fora de um gesto do usuário — e é exatamente o que acontece aqui, porque a
  // música do título toca no carregamento da página. Sem o resume() abaixo o
  // jogo fica MUDO a sessão inteira no celular: sem trilha, sem passos e, o que
  // mais importa, sem o som de confirmação ao apertar A. Como unlock() é chamado
  // a partir de toques reais (botão A, direcional, canvas, ☰), o primeiro toque
  // destrava o áudio.
  function unlock() {
    if (!ensureCtx()) return false;
    if (ctx.state === 'suspended' && ctx.resume) {
      try { ctx.resume(); } catch (e) {}
    }
    return true;
  }

  window.SFX = {
    unlock: unlock,
    playSong: playSong,
    stopSong: stopSong,
    blip: blip,
    confirm: confirmSfx,
    bump: bump,
    step: step,
    warp: warpSfx,
    jingle: jingle,
    shutter: shutter,
    train: trainSfx,
    toggleMute: toggleMute,
    get muted() { return muted; }
  };
})();
