// Sonido de Eco, todo sintetizado. Cada eco canta su nota cada vez que da la vuelta: la música la haces tú.
(function () {
  const G = window.G; let A = null, out, mus, sfx, oye = null, cedida = false, timer = null, nextT = 0, stepN = 0, noiseB;
  const SC = [0, 3, 5, 7, 10], note = (i, base) => (base || 220) * Math.pow(2, (SC[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
  const S = G.Sound = {}, beats = [];
  // reloj parejo de lo que se está oyendo: el del sistema avanza a brincos y va adelante de la bocina
  let rel = 0, relP = 0; const oido = () => { const p = performance.now() / 1000, d = p - relP, c = A.currentTime - Math.min(0.35, A.outputLatency || A.baseLatency || 0); relP = p; rel += Math.min(0.1, d); const e = c - rel; rel = Math.abs(e) > 0.12 ? c : rel + e * Math.min(1, d * 4); return rel; };
  // 1 justo en el golpe de la música, baja a 0 enseguida: lo usa el dibujo para latir al ritmo
  S.pulse = () => { if (!A) return 0; const n = oido(); while (beats.length > 1 && beats[1] <= n) beats.shift(); const d = cedida ? 9 : n - (beats[0] || -9); return d < 0 ? 0 : Math.exp(-d * 7); };
  // ritmo de cada parte de la música del juego: en el celular las luces lo siguen
  const toques = { bajo: [], voz: [], plat: [], menu: [] }, toca = (k, t) => { const l = toques[k]; l.push(t); if (l.length > 12) l.shift(); };
  S.parte = k => { if (!A) return 0; const l = toques[k], n = oido(); while (l.length > 1 && l[1] <= n) l.shift(); const d = n - (l.length ? l[0] : -9); return d < 0 ? 0 : Math.exp(-d * (k === 'voz' ? 3.5 : 7)); };
  // el sonido se prepara dormido poco después de abrir: encenderlo en el primer toque congelaba la pantalla un momento
  let espera = false; S.prepara = () => { if (A) return; crea(); if (A) { espera = true; A.suspend(); } };
  S.unlock = () => { if (!A) crea(); else if (espera || A.state === 'suspended') A.resume(); espera = false; };
  function crea() {
    try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(A.destination); oye = A.createAnalyser(); oye.fftSize = 2048; comp.connect(oye);
    out = A.createGain(); out.gain.value = 0.8; out.connect(comp); mus = A.createGain(); sfx = A.createGain(); mus.connect(out); sfx.connect(out); S.volume();
    const n = A.sampleRate * 0.6; noiseB = A.createBuffer(1, n, A.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    nextT = A.currentTime + 0.1; timer = setInterval(sched, 40);
  }
  S.volume = () => { if (!A) return; mus.gain.setTargetAtTime(cedida ? 0 : G.state.music * 0.55, A.currentTime, cedida ? 0.4 : 0.05); sfx.gain.setTargetAtTime(G.state.sfx, A.currentTime, 0.05); };
  // si suena música de otra aplicación, la del juego se calla y le deja el lugar
  S.cede = v => { cedida = v; S.volume(); }; S.salida = () => oye;
  function tone(t, f, d, type, v, to, f2, cut) {
    const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); let n = o;
    if (cut) { const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; o.connect(b); n = b; } n.connect(g); g.connect(to || sfx); o.start(t); o.stop(t + d + 0.03);
  }
  function hiss(t, d, v, f, to, type) { const s = A.createBufferSource(), g = A.createGain(), b = A.createBiquadFilter(); s.buffer = noiseB; b.type = type || 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(to || sfx); s.start(t, Math.random() * 0.1, d + 0.02); }
  const BASS = [0, 0, 3, -2];
  function sched() {
    if (espera) return; const r = G.run, play = r && !r.demo && !r.over && !G.paused, n = play ? r.taken : 0; if (A.currentTime > nextT + 0.5) nextT = A.currentTime + 0.05;
    while (nextT < A.currentTime + 0.12) {
      const bpm = 104 + Math.min(40, n * 1.6), d = 60 / bpm / 4, s = stepN % 16, bar = Math.floor(stepN / 16) % 4, t = nextT, root = 55 * Math.pow(2, BASS[bar] / 12);
      if (!G.paused && !(r && r.over && !r.demo)) {
        if (s === 0) toca('voz', t); if (s === 0) for (const k of [0, 2, 3]) tone(t, note(k, root * 4), d * 15, 'triangle', 0.035, mus, 0, 900);
        if (play && s % 4 === 0) { tone(t, 130, 0.2, 'sine', 0.5, mus, 42); beats.push(t); }
        if (play && n >= 1 && [0, 3, 6, 10, 12].includes(s)) { tone(t, root, d * 1.7, 'sawtooth', 0.16, mus, 0, 320 + n * 18); toca('bajo', t); }
        if (play && n >= 3 && s % 4 === 2) { hiss(t, 0.05, 0.12, 7000, mus); toca('plat', t); }
        if (play && n >= 6 && s % 8 === 4) hiss(t, 0.14, 0.2, 1800, mus, 'bandpass');
        if (n >= 10 && s % 2 === 1) { tone(t, note((stepN * 3) % 7, root * 8), d * 0.9, 'square', 0.028, mus, 0, 2400); toca('voz', t); }
        if (!play && s % 4 === 2) tone(t, note([0, 2, 4, 3][(stepN >> 2) % 4], root * 8), d * 3, 'sine', 0.05, mus), toca('menu', t);
      }
      nextT += d; stepN++;
    }
  }
  const on = (n, f) => G.on(n, d => { if (A && !(G.run && G.run.demo)) f(d, A.currentTime); });
  on('toma', (d, t) => { toca('voz', t); const b = d.score % 10; for (let i = 0; i < 3; i++) tone(t + i * 0.055, note(b + i * 2, 440), 0.28, 'triangle', 0.24); if (d.type === 'hielo') for (let i = 0; i < 6; i++) tone(t + i * 0.04, 2600 - i * 260, 0.25, 'sine', 0.06); if (d.type === 'olvido') tone(t, 900, 0.6, 'sine', 0.16, null, 200); if (d.type === 'doble') tone(t + 0.17, note(b + 7, 440), 0.45, 'triangle', 0.26); });
  on('nace', (d, t) => tone(t + 0.1, 160, 0.8, 'sawtooth', 0.05, null, 480, 1200));
  let lastG = 0; on('gira', (d, t) => { if (t - lastG < 0.06) return; lastG = t; tone(t, note(d.e.id % 10, 330), 0.32, 'sine', 0.055); });
  on('casi', (d, t) => { hiss(t, 0.16, 0.12, 2500, null, 'bandpass'); tone(t, 700, 0.12, 'sine', 0.1, null, 1300); });
  on('apaga', (d, t) => tone(t, 420, 0.5, 'triangle', 0.18, null, 110));
  on('deshiela', (d, t) => tone(t, 500, 0.2, 'triangle', 0.08, null, 900));
  on('record', (d, t) => [0, 2, 4, 5, 7].forEach((k, i) => tone(t + 0.12 + i * 0.09, note(k, 523), 0.5, 'triangle', 0.2)));
  on('muere', (d, t) => { tone(t, 320, 1.1, 'sawtooth', 0.3, null, 38, 1500); hiss(t, 0.5, 0.4, 900, null, 'lowpass'); tone(t, 90, 0.7, 'sine', 0.5, null, 30); });
  S.duerme = v => { if (A) { if (v) A.suspend(); else if (!espera) A.resume(); } };
  S.click = () => { if (A) tone(A.currentTime, 660, 0.09, 'triangle', 0.12, null, 880); };
})();
