// Oído de Eco: escucha lo que suena en la computadora (Spotify, el navegador…) y lo convierte en luz.
// Solo mide el volumen por frecuencias en este momento: no graba, no guarda y no manda nada.
(function () {
  const G = window.G, O = G.Oido = { bombos: 0,  b: 0, m: 0, h: 0, golpe: 0, nivel: 0, resto: 0, oye: false, ajena: false, estado: 'apagado', barras: new Float32Array(48) };
  let E = null, an = null, anK = null, anB = null, ondaK, ondaB, lento = 0, picoK = 1e-4, picoB2 = 1e-4, valle = 0, flujo = null, freq, onda, reintento = 0, pidiendo = false, quieto = 9, activa = 0, silencio = 0, propio = 0, ultimo = 9;
  const pico = [0, 0, 0], picoB = new Float32Array(48), crudo = new Float32Array(48);
  const puede = () => /Electron/.test(navigator.userAgent) && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;

  // El sistema solo entrega su audio junto con la pantalla: el video se apaga al instante y no se usa.
  O.enciende = async () => {
    if (flujo || pidiendo) { if (E && E.state === 'suspended') E.resume(); return; } if (!puede()) { O.estado = 'no'; return; }
    pidiendo = true;
    try {
      const f = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'desktop' } }, video: { mandatory: { chromeMediaSource: 'desktop', maxWidth: 16, maxHeight: 16, maxFrameRate: 1 } } });
      f.getVideoTracks().forEach(t => t.stop()); const a = f.getAudioTracks(); if (!a.length) throw new Error('sin audio');
      if (G.state.luces === false) { a.forEach(t => t.stop()); pidiendo = false; return; }
      E = E || new AudioContext(); an = E.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.35; freq = new Float32Array(an.frequencyBinCount); onda = new Float32Array(an.fftSize);
      const src = E.createMediaStreamSource(new MediaStream(a)); src.connect(an); flujo = f;
      // dos oídos aparte y rápidos: uno para el bombo (35 a 110 Hz) y otro para la línea de bajo (50 a 260 Hz)
      const filtro = (lo, hi) => { let n = src; for (const [t, q] of [['highpass', lo], ['lowpass', hi], ['lowpass', hi]]) { const b = E.createBiquadFilter(); b.type = t; b.frequency.value = q; n.connect(b); n = b; } const z = E.createAnalyser(); z.fftSize = 1024; n.connect(z); return z; };
      anK = filtro(35, 110); anB = filtro(50, 260); ondaK = new Float32Array(1024); ondaB = new Float32Array(1024); O.estado = 'oye'; if (E.state === 'suspended') E.resume();
      a[0].onended = () => { if (flujo === f) { corta(); reintento = 2; } }; // cambiaron de bocinas o audífonos
    } catch (e) { O.estado = 'no'; console.warn('sin audio del sistema:', e.message); }
    pidiendo = false;
  };
  function corta() { if (flujo) flujo.getTracks().forEach(t => { t.onended = null; t.stop(); }); flujo = an = null; O.oye = O.ajena = false; O.estado = 'apagado'; if (G.Sound.cede) G.Sound.cede(false); }
  O.apaga = () => { reintento = 0; corta(); };

  const rms = (n, buf) => { n.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length); };
  let bufP = null;
  // una vez por cuadro
  O.mide = dt => {
    if (dt <= 0) return; if (reintento > 0 && (reintento -= dt) <= 0 && G.state.luces !== false) O.enciende();
    // apagado de verdad: ni la música de la PC ni la del juego mueven las luces
    if (G.state.luces === false) { const q = Math.exp(-dt * 9); for (const k of ['b', 'm', 'h', 'golpe', 'nivel']) O[k] = O[k] < 0.004 ? 0 : O[k] * q; for (let i = 0; i < 48; i++) O.barras[i] = O.barras[i] < 0.004 ? 0 : O.barras[i] * q; O.oye = false; return; }
    const cae = (k, v, sube, baja) => { O[k] += (v - O[k]) * Math.min(1, dt * (v > O[k] ? sube : baja)); };
    const bajo = G.state.foco !== 'todo', rc = G.state.reac === undefined ? 0.6 : G.state.reac, vel = 0.35 + rc * 1.1;
    ultimo += dt; O.golpe *= Math.exp(-dt * (2.6 + rc * 6.5)); let fuerte = 0;
    if (an && E.state === 'running') {
      const s = rms(an, onda); fuerte = s;
      // ¿hay música de fuera? cuando lo que suena supera seguido lo que está haciendo el juego
      const n = G.Sound.salida && G.Sound.salida(); let p = 0; if (n) { bufP = bufP || new Float32Array(n.fftSize); p = rms(n, bufP); } propio = Math.max(p, propio * Math.exp(-dt * 5));
      O.resto += ((s > propio * 1.25 + 0.002 ? 1 : 0) - O.resto) * Math.min(1, dt * 0.9); activa = O.resto > 0.3 ? activa + dt : 0; silencio = O.resto < 0.06 ? silencio + dt : 0;
      if (!O.ajena && activa > 0.8) { O.ajena = true; silencio = 0; G.Sound.cede(true); G.emit('musica', { si: true }); } else if (O.ajena && silencio > 2) { O.ajena = false; activa = 0; G.Sound.cede(false); G.emit('musica', { si: false }); }
    }
    O.oye = fuerte > 0.0015; quieto = O.oye ? 0 : quieto + dt;
    if (!O.oye) { const p = G.Sound.pulse(); cae('b', p * 0.6, 30, 5); cae('m', 0, 9, 5); cae('h', 0, 9, 5); cae('nivel', p * 0.35, 20, 4); if (p > O.golpe) O.golpe = p; for (let i = 0; i < 48; i++) O.barras[i] *= Math.exp(-dt * 6); return; }
    an.getFloatFrequencyData(freq); const paso = E.sampleRate / an.fftSize, olvida = Math.exp(-dt / 3.5);
    const banda = (a, b) => { const i0 = Math.max(1, Math.floor(a / paso)), i1 = Math.max(i0 + 1, Math.ceil(b / paso)); let t = 0; for (let i = i0; i < i1; i++) t += Math.pow(10, Math.max(-140, freq[i]) / 20); return t / Math.sqrt(i1 - i0); };
    // cada banda se compara con su propio máximo reciente: responde igual con el volumen alto o bajo
    const v = [banda(35, 150), banda(300, 2200), banda(3500, 12000)].map((x, i) => { pico[i] = Math.max(x, pico[i] * olvida, 1e-4); return Math.pow(x / pico[i], 1.6); });
    // bombo: subida brusca de lo más grave. Con más reactividad, basta una subida más chica
    const s0 = fuerte, ek = rms(anK, ondaK), eb = rms(anB, ondaB); picoK = Math.max(ek, picoK * Math.exp(-dt / 2.2), s0 * 0.15, 1e-4); picoB2 = Math.max(eb, picoB2 * Math.exp(-dt / 2.2), s0 * 0.15, 1e-4);
    const k = ek / picoK, salto = (ek - lento) / picoK; lento += (ek - lento) * Math.min(1, dt * (ek < lento ? 22 : 7));
    if (k > 0.3 && salto > 0.42 - rc * 0.3 && ultimo > 0.3 - rc * 0.16) { ultimo = 0; O.golpe = Math.min(1, 0.55 + k * 0.45); O.bombos++; G.emit('golpe', { f: O.golpe }); }
    // bajo: se le resta su propio piso, para que un bajo sostenido también se vea moverse
    const n = eb / picoB2; valle += (n - valle) * Math.min(1, dt * (n < valle ? 14 : 0.7)); const linea = Math.min(1, Math.max(0, (n - valle * 0.75) / Math.max(0.25, 1 - valle * 0.75)));
    if (bajo) { cae('b', Math.min(1, linea * 0.7 + O.golpe * 0.6), 40 * vel, 9 * vel); cae('m', O.golpe * 0.75 + linea * 0.25, 40 * vel, 9 * vel); cae('h', O.golpe * 0.55, 40 * vel, 10 * vel); cae('nivel', O.golpe * 0.65 + linea * 0.35, 34 * vel, 7 * vel); }
    else { cae('b', v[0], 30 * vel, 7.5 * vel); cae('m', v[1], 20 * vel, 6.5 * vel); cae('h', v[2], 28 * vel, 8.5 * vel); cae('nivel', v[0] * 0.5 + v[1] * 0.35 + v[2] * 0.15, 17 * vel, 4.5 * vel); }
    let mx = 0; for (let i = 0; i < 48; i++) { const a = 45 * Math.pow(240, i / 48); crudo[i] = banda(a, a * 1.121); mx = Math.max(mx, crudo[i]); }
    for (let i = 0; i < 48; i++) { picoB[i] = Math.max(crudo[i], picoB[i] * olvida, mx * 0.12, 1e-4); const u = Math.pow(crudo[i] / picoB[i], 1.5), g = Math.max(0, 1 - i / 20), y = bajo ? Math.min(1, u * (0.22 + g * 0.6) + O.golpe * (0.25 + g * 0.45)) : u; O.barras[i] += (y - O.barras[i]) * Math.min(1, dt * (y > O.barras[i] ? 32 : 9) * vel); }
  };
})();
