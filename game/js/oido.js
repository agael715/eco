// Oído de Eco: escucha lo que suena en la computadora (Spotify, el navegador…) y lo convierte en luz.
// Solo mide el volumen por frecuencias en este momento: no graba, no guarda y no manda nada.
(function () {
  const G = window.G, O = G.Oido = { bombos: 0, golpe: 0, c: { bombo: 0, bajo: 0, voz: 0, plat: 0, todo: 0 }, pega: { bombo: 0, bajo: 0, voz: 0, plat: 0, todo: 0 }, resto: 0, oye: false, ajena: false, estado: 'apagado', barras: new Float32Array(48) };
  let E = null, an = null, anK = null, anB = null, ondaK, ondaB, lento = 0, picoK = 1e-4, picoB2 = 1e-4, valle = 0, flujo = null, freq, onda, reintento = 0, pidiendo = false, quieto = 9, activa = 0, silencio = 0, propio = 0, ultimo = 9;
  const lentos = {}, desde = {}, antesM = {}; let aguanta = 0, antesP = 0, picoS = 0;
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
  const LUGAR = { bombo: [3, 6], bajo: [11, 7], voz: [25, 9], plat: [41, 7] }; let bufP = null, ritmo = 0, lin = null;
  // una vez por cuadro
  O.mide = dt => {
    if (dt <= 0) return; if (reintento > 0 && (reintento -= dt) <= 0 && G.state.luces !== false) O.enciende();
    // apagado de verdad: ni la música de la PC ni la del juego mueven las luces
    if (G.state.luces === false) { const q = Math.exp(-dt * 9), cero = v => (v < 0.004 ? 0 : v * q); for (const k in O.c) O.c[k] = cero(O.c[k]); O.golpe = cero(O.golpe); for (let i = 0; i < 48; i++) O.barras[i] = cero(O.barras[i]); O.oye = false; return; }
    const U = G.fx(), rc = U.oye.sens, sube = 3 * Math.pow(18, U.oye.sube), baja = 16 * Math.pow(0.04, U.oye.dura), piso = (1 - rc) * 0.3, expo = 2 - rc;
    // cada canal entra y se apaga a la velocidad que escogió el jugador
    const cae = (k, v) => { O.c[k] += (v - O.c[k]) * (1 - Math.exp(-dt * (v > O.c[k] ? sube : baja))); };
    const oido = v => Math.pow(Math.min(1, Math.max(0, (v - piso) / (1 - piso))), expo);
    const salta = (k, v) => { const l = lentos[k] || 0, d = v - l; lentos[k] = l + d * Math.min(1, dt * (d < 0 ? 12 : 5)); desde[k] = (desde[k] || 0) + dt; if (d > 0.45 - rc * 0.25 && v > 0.3 && desde[k] > 0.24) { desde[k] = 0; O.pega[k]++; } };
    ultimo += dt; aguanta -= dt; if (aguanta <= 0) O.golpe *= Math.exp(-dt * Math.max(baja, 3)); let fuerte = 0;
    if (an && E.state === 'running') {
      const s = rms(an, onda); fuerte = s;
      // ¿hay música de fuera? cuando lo que suena supera seguido lo que está haciendo el juego
      const n = G.Sound.salida && G.Sound.salida(); let p = 0; if (n) { bufP = bufP || new Float32Array(n.fftSize); p = rms(n, bufP); } propio = Math.max(p, propio * Math.exp(-dt * 5));
      O.resto += ((s > propio * 1.25 + 0.002 ? 1 : 0) - O.resto) * Math.min(1, dt * 0.9); activa = O.resto > 0.3 ? activa + dt : 0; silencio = O.resto < 0.06 ? silencio + dt : 0;
      if (!O.ajena && activa > 0.8) { O.ajena = true; silencio = 0; G.Sound.cede(true); G.emit('musica', { si: true }); } else if (O.ajena && silencio > 2) { O.ajena = false; activa = 0; G.Sound.cede(false); G.emit('musica', { si: false }); }
    }
    O.oye = fuerte > 0.0015; quieto = O.oye ? 0 : quieto + dt;
    if (!O.oye && G.tactil) { // el celular no puede oír otras aplicaciones: sigue cada parte de la música del juego
      const f = 0.2 + rc * 0.8, p = G.Sound.pulse(), m = G.Sound.parte('menu') * 0.6, P = { bombo: Math.max(p, m), bajo: Math.max(G.Sound.parte('bajo') * 0.85, p * 0.6, m), voz: G.Sound.parte('voz'), plat: G.Sound.parte('plat') }; P.todo = Math.max(P.bombo, P.bajo * 0.7, P.voz * 0.6, P.plat * 0.5);
      for (const k in P) { const v = Math.min(1, P[k] * f); if (v > 0.4 && (antesM[k] || 0) <= 0.4) O.pega[k]++; antesM[k] = v; cae(k, v); } O.golpe = O.c.bombo;
      // barras: cada parte levanta las suyas, el bombo a los graves y los platillos a los agudos
      const src = U.ef.barras.src, B = src === 'todo'; for (let i = 0; i < 48; i++) { let v = 0; for (const k in LUGAR) { const [a, b] = LUGAR[k], z = (i - a) / b; v += P[k] * f * (B ? 1 : k === src ? 1.15 : 0.35) * Math.exp(-z * z); } v = Math.min(1, v * (0.72 + 0.28 * Math.sin(i * 2.4 + ritmo * 5))); O.barras[i] += (v - O.barras[i]) * (1 - Math.exp(-dt * (v > O.barras[i] ? sube : baja * 1.2))); } ritmo += dt; return;
    }
    if (!O.oye) { const p = G.Sound.pulse(); if (p > 0.6 && antesP <= 0.6) { O.pega.bombo++; O.pega.todo++; aguanta = (1 - U.oye.sube) * 0.2; } antesP = p; if (p > O.golpe) O.golpe = p; cae('bombo', O.golpe); cae('bajo', p * 0.6); cae('voz', 0); cae('plat', 0); cae('todo', p * 0.6); for (let i = 0; i < 48; i++) O.barras[i] *= Math.exp(-dt * 6); return; }
    an.getFloatFrequencyData(freq); const paso = E.sampleRate / an.fftSize, olvida = Math.exp(-dt / 3.5), tope = Math.min(freq.length, Math.ceil(12200 / paso) + 1); lin = lin || new Float32Array(freq.length); for (let i = 0; i < tope; i++) lin[i] = Math.exp(Math.max(-140, freq[i]) * 0.1151292546);
    const banda = (a, b) => { const i0 = Math.max(1, Math.floor(a / paso)), i1 = Math.min(tope, Math.max(i0 + 1, Math.ceil(b / paso))); let t = 0; for (let i = i0; i < i1; i++) t += lin[i]; return t / Math.sqrt(i1 - i0); };
    // cada banda se compara con su propio máximo reciente: responde igual con el volumen alto o bajo
    const v = [banda(35, 150), banda(300, 2200), banda(3500, 12000)].map((x, i) => { pico[i] = Math.max(x, pico[i] * olvida, 1e-4); return Math.pow(x / pico[i], 1.6); });
    // bombo: subida brusca de lo más grave. Con más reactividad, basta una subida más chica
    const s0 = fuerte, ek = rms(anK, ondaK), eb = rms(anB, ondaB); picoK = Math.max(ek, picoK * Math.exp(-dt / 2.2), s0 * 0.15, 1e-4); picoB2 = Math.max(eb, picoB2 * Math.exp(-dt / 2.2), s0 * 0.15, 1e-4);
    const k = ek / picoK, salto = (ek - lento) / picoK; lento += (ek - lento) * Math.min(1, dt * (ek < lento ? 22 : 7));
    // un golpe cuenta si se parece a los más fuertes de los últimos segundos: así una nota de bajo no pasa por bombo
    picoS = Math.max(salto, picoS * Math.exp(-dt / 4)); if (k > 0.3 && salto > Math.max(0.42 - rc * 0.2, picoS * (0.9 - rc * 0.36)) && ultimo > 0.3 - rc * 0.14) { ultimo = 0; O.golpe = Math.min(1, 0.55 + k * 0.45); aguanta = (1 - U.oye.sube) * 0.2; O.bombos++; O.pega.bombo++; }
    // bajo: se le resta su propio piso, para que un bajo sostenido también se vea moverse
    const n = eb / picoB2; valle += (n - valle) * Math.min(1, dt * (n < valle ? 14 : 0.7)); const linea = Math.min(1, Math.max(0, (n - valle * 0.75) / Math.max(0.25, 1 - valle * 0.75)));
    const vz = oido(v[1]), pl = oido(v[2]), bj = oido(linea), td = Math.min(1, bj * 0.35 + O.golpe * 0.3 + vz * 0.35 + pl * 0.15);
    cae('bombo', O.golpe); cae('bajo', bj); cae('voz', vz); cae('plat', pl); cae('todo', td); salta('bajo', linea); salta('voz', v[1]); salta('plat', v[2]); salta('todo', td);
    let mx = 0; for (let i = 0; i < 48; i++) { const a = 45 * Math.pow(240, i / 48); crudo[i] = banda(a, a * 1.121); mx = Math.max(mx, crudo[i]); }
    // las barras muestran todo el sonido, o le dan más peso a la parte que se escogió
    const src = U.ef.barras.src, val = src === 'todo' ? 0 : O.c[src], peso = i => (src === 'voz' ? Math.max(0, 1 - Math.abs(i - 25) / 13) : src === 'plat' ? Math.max(0, (i - 28) / 19) : Math.max(0, 1 - i / 20));
    for (let i = 0; i < 48; i++) { picoB[i] = Math.max(crudo[i], picoB[i] * olvida, mx * 0.12, 1e-4); const u = oido(Math.pow(crudo[i] / picoB[i], 0.9)), g = src === 'todo' ? 0 : peso(i), y = src === 'todo' ? u : Math.min(1, u * (0.15 + g * 0.6) + val * (0.12 + g * 0.5)); O.barras[i] += (y - O.barras[i]) * (1 - Math.exp(-dt * (y > O.barras[i] ? sube : baja * 1.2))); }
  };
})();
