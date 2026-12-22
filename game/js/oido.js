// Oído de Eco: escucha lo que suena en la computadora (Spotify, el navegador…) y lo convierte en luz.
// Solo mide el volumen por frecuencias en este momento: no graba, no guarda y no manda nada.
(function () {
  const G = window.G, O = G.Oido = { b: 0, m: 0, h: 0, golpe: 0, nivel: 0, resto: 0, oye: false, ajena: false, estado: 'apagado', barras: new Float32Array(48) };
  let E = null, an = null, flujo = null, freq, onda, reintento = 0, pidiendo = false, quieto = 9, activa = 0, silencio = 0, propio = 0, medio = 0, ultimo = 9;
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
      E.createMediaStreamSource(new MediaStream(a)).connect(an); flujo = f; O.estado = 'oye'; if (E.state === 'suspended') E.resume();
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
    const cae = (k, v, sube, baja) => { O[k] += (v - O[k]) * Math.min(1, dt * (v > O[k] ? sube : baja)); };
    ultimo += dt; O.golpe *= Math.exp(-dt * 6.5); let fuerte = 0;
    if (an && E.state === 'running') {
      const s = rms(an, onda); fuerte = s;
      // ¿hay música de fuera? cuando lo que suena supera seguido lo que está haciendo el juego
      const n = G.Sound.salida && G.Sound.salida(); let p = 0; if (n) { bufP = bufP || new Float32Array(n.fftSize); p = rms(n, bufP); } propio = Math.max(p, propio * Math.exp(-dt * 5));
      O.resto += ((s > propio * 1.25 + 0.002 ? 1 : 0) - O.resto) * Math.min(1, dt * 0.9); activa = O.resto > 0.3 ? activa + dt : 0; silencio = O.resto < 0.06 ? silencio + dt : 0;
      if (!O.ajena && activa > 0.8) { O.ajena = true; silencio = 0; G.Sound.cede(true); G.emit('musica', { si: true }); } else if (O.ajena && silencio > 2) { O.ajena = false; activa = 0; G.Sound.cede(false); G.emit('musica', { si: false }); }
    }
    O.oye = fuerte > 0.0015; quieto = O.oye ? 0 : quieto + dt;
    if (!O.oye) { const p = G.Sound.pulse(); cae('b', p * 0.6, 30, 5); cae('m', 0, 9, 5); cae('h', 0, 9, 5); cae('nivel', p * 0.35, 20, 4); if (p > O.golpe) O.golpe = p; for (let i = 0; i < 48; i++) O.barras[i] *= Math.exp(-dt * 6); return; }
    an.getFloatFrequencyData(freq); const paso = E.sampleRate / an.fftSize, olvida = Math.exp(-dt / 7);
    const banda = (a, b) => { const i0 = Math.max(1, Math.floor(a / paso)), i1 = Math.max(i0 + 1, Math.ceil(b / paso)); let t = 0; for (let i = i0; i < i1; i++) t += Math.pow(10, Math.max(-140, freq[i]) / 20); return t / Math.sqrt(i1 - i0); };
    // cada banda se compara con su propio máximo reciente: responde igual con el volumen alto o bajo
    const v = [banda(35, 150), banda(300, 2200), banda(3500, 12000)].map((x, i) => { pico[i] = Math.max(x, pico[i] * olvida, 1e-4); return Math.pow(x / pico[i], 1.6); });
    cae('b', v[0], 28, 7); cae('m', v[1], 18, 6); cae('h', v[2], 26, 8); cae('nivel', v[0] * 0.5 + v[1] * 0.35 + v[2] * 0.15, 16, 4);
    // golpe: el grave sube de pronto por encima de su promedio
    if (v[0] > 0.45 && v[0] > medio * 1.3 + 0.08 && ultimo > 0.24) { ultimo = 0; O.golpe = 1; G.emit('golpe', { f: v[0] }); } medio += (v[0] - medio) * Math.min(1, dt * 5);
    let mx = 0; for (let i = 0; i < 48; i++) { const a = 45 * Math.pow(240, i / 48); crudo[i] = banda(a, a * 1.121); mx = Math.max(mx, crudo[i]); }
    for (let i = 0; i < 48; i++) { picoB[i] = Math.max(crudo[i], picoB[i] * olvida, mx * 0.12, 1e-4); const y = Math.pow(crudo[i] / picoB[i], 1.5); O.barras[i] += (y - O.barras[i]) * Math.min(1, dt * (y > O.barras[i] ? 30 : 9)); }
  };
})();
