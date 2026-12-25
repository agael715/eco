// Dibujo de Eco: neón con resplandor real (capa de luz a baja resolución que se difumina y se suma), personajes con ojos y cámara.
(function () {
  const G = window.G, K = G.K, H = K.H, TAU = Math.PI * 2;
  let W = K.W; const FONT = '"Bahnschrift", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
  const COL0 = ['#ff5f8f', '#ff9a3c', '#b07bff', '#59e08a', '#ff6bd6', '#f2d14b', '#5f8dff', '#ff7a5c'], COL = G.COL = COL0.slice();
  const LIGHT = G.LIGHT = { normal: '#ffe66b', hielo: '#8fe6ff', doble: '#ffb52e', olvido: '#c9a2ff' };
  const INK = '#0b0f2a'; let ME = '#5fe0ff', alegre = 0; // ME: el color que escogió el jugador
  // fondo oscuro, fondo claro, acento: uno por etapa (cada 6 luces)
  const PAL = [['#0a0e2c', '#1b2560', '#6a86ff'], ['#140a30', '#351a66', '#a873ff'], ['#051d2a', '#0b4356', '#3fd9d3'], ['#210828', '#551649', '#ff6bc4'], ['#230b12', '#5c1f22', '#ff8a5c'], ['#051f1a', '#0c4a3a', '#4ff0a6']];
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
  const D = G.Draw = {}, F = {}; for (const k of G.FX) F[k] = 0; // cuánto se mueve ahora cada efecto con la música
  let GX = 32, GY = 18, cv, c, S = 1, ox = 0, oy = 0, vw = 0, vh = 0, time = 0, flash = 0, flashC = '#fff', trauma = 0, kick = 0, stage = 0, prev = 0, mix = 1, intro = 1, deadT = 0, layers = [], deadAt = null, tense = 0;
  const glows = {}, parts = [], shards = [], rings = [], texts = [], waves = [], tail = [], walls = [];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out3 = k => 1 - Math.pow(1 - k, 3), back = k => Math.max(0, 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2));
  // giro de color de todo el fondo (efecto «Cambio de color»)
  let giro = 0; const giraA = ([r, g, b], d) => { if (!d) return [r, g, b]; const a = d * Math.PI / 180, C = Math.cos(a), s = Math.sin(a) * 0.57735, k = (1 - C) / 3, n = v => clamp(Math.round(v), 0, 255); return [n(r * (C + k) + g * (k - s) + b * (k + s)), n(r * (k + s) + g * (C + k) + b * (k - s)), n(r * (k - s) + g * (k + s) + b * (C + k))]; };
  const girados = {}; const tinte = (h, mas) => { const d = Math.round((giro + (mas || 0)) / 12) * 12 % 360; if (!d) return h; const id = h + d; return girados[id] || (girados[id] = '#' + giraA(rgb(h), d).map(v => v.toString(16).padStart(2, '0')).join('')); };
  const NOCHE = [2, 3, 12], blend = (i, noche) => { const a = rgb(PAL[prev][i]), b = rgb(PAL[stage % PAL.length][i]); const q = giraA(a.map((v, j) => lerp(v, b[j], mix)), giro); return `rgb(${noche ? q.map((v, j) => lerp(v, NOCHE[j], noche)) : q})`; };
  function glow(col) {
    if (glows[col]) return glows[col];
    const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d'), [r, gg, b] = rgb(col), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(${r},${gg},${b},${Math.pow(1 - i / 8, 2.2)})`);
    x.fillStyle = q; x.fillRect(0, 0, 128, 128); return (glows[col] = g);
  }
  // los degradados se hacen una vez por color y se reusan: así el fondo puede cambiar en todos los cuadros
  const degs = new Map(), deg = (id, f) => { let g = degs.get(id); if (!g) { if (degs.size > 900) degs.clear(); degs.set(id, g = f()); } return g; };
  const nebula = (x, X, Y, r, [R, g, b], a) => { x.save(); x.translate(X, Y); x.scale(r, r); x.globalAlpha = a; x.fillStyle = deg('n' + R + ',' + g + ',' + b, () => { const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 5; i++) q.addColorStop(i / 5, `rgba(${R},${g},${b},${Math.pow(1 - i / 5, 2.2)})`); return q; }); x.fillRect(-1, -1, 2, 2); x.restore(); };
  const halo = (x, X, Y, r, col, a) => { x.globalAlpha = a; x.drawImage(glow(col), X - r, Y - r, r * 2, r * 2); x.globalAlpha = 1; };

  // figuras ya hechas para «Más fluido»: pegar una imagen cuesta mucho menos que trazarla en cada cuadro
  const hechas = new Map(); const figura = (id, z, f) => { let g = hechas.get(id); if (!g) { if (hechas.size > 80) hechas.clear(); g = document.createElement('canvas'); g.width = g.height = z; f(g.getContext('2d'), z / 2); hechas.set(id, g); } return g; };
  const bola = col => figura('b' + col, 48, (x, m) => { x.fillStyle = col; x.beginPath(); x.arc(m, m, m - 1, 0, TAU); x.fill(); });
  const cuerpo = col => figura('c' + col, 96, (x, m) => { const r = m - 2; x.translate(m, m); x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-r * 0.3, -r * 0.5, r * 0.34, r * 0.17, -0.5, 0, TAU); x.fill(); });
  const rayitos = col => figura('r' + col, 256, (x, m) => { x.translate(m, m); x.fillStyle = col; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(0.16) * 42, -Math.sin(0.16) * 42); x.lineTo(m - 2, 0); x.lineTo(Math.cos(0.16) * 42, Math.sin(0.16) * 42); x.closePath(); x.fill(); x.rotate(Math.PI / 2); } });

  // gráficos del celular: «Más fluido» pinta menos puntos y menos adornos, y baja otro poco solo si el aparato no alcanza
  let nivel = 0; D.nivel = n => { if (n === undefined) return nivel; nivel = Math.max(0, Math.min(2, n)); D.resize(); };
  let ligero = false; const calidad = () => { ligero = !!G.tactil && G.state.graf !== 'bonito'; GX = ligero ? 16 : 32; GY = ligero ? 9 : 18; return !G.tactil ? [2, 1.5, 1.1][nivel] : ligero ? [1.5, 1.25, 1, 0.8][G.state.grafN] : [1.75, 1.45, 1.2, 1][G.state.grafN]; };
  G.on('campo', () => { W = K.W; if (cv) D.resize(); });

  D.init = canvas => { cv = canvas; c = cv.getContext('2d', { alpha: false }); D.resize(); addEventListener('resize', D.resize); };
  D.resize = () => {
    const d = Math.min(devicePixelRatio || 1, calidad()); vw = innerWidth; vh = innerHeight; cv.width = Math.max(1, Math.round(vw * d)); cv.height = Math.max(1, Math.round(vh * d));
    if (G.tactil) { // el campo llena el alto; la columna del joystick queda de un lado
      const e = G.Movil.orillas(vw, vh); S = Math.max(0.05, Math.min((vw - e.l - e.r) / W, (vh - 10) / H)); oy = (vh - H * S) / 2; ox = e.izq ? vw - e.r - W * S : e.l;
    } else { const top = Math.min(84, vh * 0.12), m = Math.min(26, vw * 0.02); S = Math.max(0.05, Math.min((vw - m * 2) / W, (vh - top - m) / H)); ox = (vw - W * S) / 2; oy = top + (vh - top - m - H * S) / 2; }
    D.dpr = d; D.caja = { x: ox, y: oy, w: W * S, h: H * S, s: S }; G.emit('medida');
    layers = (ligero ? [] : [3, 6, 12, 24]).map(n => { const g = document.createElement('canvas'); g.width = Math.max(1, Math.ceil(vw / n)); g.height = Math.max(1, Math.ceil(vh / n)); return { g, x: g.getContext('2d'), n }; });
  };
  D.toWorld = (x, y) => ({ x: (x - ox) / S, y: (y - oy) / S });

  // ---- efectos ----
  function burst(x, y, col, n, v, life, size, o) { if (ligero) n = Math.ceil(n * 0.45); for (let i = 0; i < n && parts.length < 500; i++) { const a = o && o.dir != null ? o.dir + (Math.random() - 0.5) * o.arc : Math.random() * TAU, s = v * (0.2 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: life * (0.5 + Math.random() * 0.7), m: life, c: col, s: size * (0.5 + Math.random()) }); } }
  const ring = (x, y, r, col, d, w) => rings.push({ x, y, r, c: col, d, a: 0, w: w || 5 });
  const text = (x, y, s, col, size, d) => { texts.push({ x, y, s, c: col, z: size, d: d || 1, a: 0 }); if (texts.length > 8) texts.shift(); };
  const wave = (x, y, f) => { waves.push({ x, y, f, a: 0 }); if (waves.length > 5) waves.shift(); };
  D.clear = () => { parts.length = shards.length = rings.length = texts.length = waves.length = tail.length = walls.length = 0; flash = trauma = kick = deadT = tense = 0; deadAt = null; };
  // golpe de la música: la malla ondula desde el centro (con pausa entre ondas para no distraer)
  // Corre siempre, también en pausa, para que el panel enseñe cómo queda. Nada de esto toca las reglas del juego.
  let recorrido = 0, onda = 9, luzT = 9, dest = 0, tf = 0; const brasas = [], visto = {}; const gana = c => c * (1 + c * 1.1);
  D.fx = F; D.destellos = 0; D.giro = () => giro;
  D.musica = dt => {
    const U = G.fx(), O = G.Oido, si = G.state.luces !== false, lo = U.oye.min, hi = U.oye.max; tf += dt; onda += dt; luzT += dt;
    for (const k of G.FX) { const e = U.ef[k]; F[k] = si && e.on ? Math.min(2.1, gana(e.cant) * (lo + (hi - lo) * Math.min(1, O.c[e.src]))) : 0; }
    const pego = k => { const e = U.ef[k], n = O.pega[e.src], v = visto[k]; visto[k] = n; return si && e.on && v !== undefined && n > v ? gana(e.cant) * hi : 0; }; let g;
    if ((g = pego('malla')) && onda > 0.4) { onda = 0; wave(W / 2, H / 2, 0.55 * Math.min(1.9, g) * calm); }
    if ((g = pego('chispas'))) for (let i = 0, n = Math.round(9 * g * calm) + 1; i < n && brasas.length < 170; i++) { const X = Math.random() * W, ab = Math.random() < 0.7; brasas.push({ x: X, y: ab ? H + 4 : -4, vx: (Math.random() - 0.5) * 90, vy: (ab ? -1 : 0.6) * (190 + Math.random() * 330), l: 1, d: 0.8 + Math.random() * 0.9, z: 3 + Math.random() * 5, m: Math.random() * 90 - 45 }); }
    // destellos: nunca más de dos por segundo y siempre detrás de los personajes
    if ((g = pego('destello')) && luzT > 0.5) { luzT = 0; dest = Math.min(0.34, 0.16 * g) * calm; D.destellos++; } dest *= Math.exp(-dt * 7);
    if (F.color > 0) giro = (giro + dt * F.color * 62 * calm) % 360; else if (giro) { giro += (giro > 180 ? 360 - giro : -giro) * Math.min(1, dt * 2.5); if (giro < 0.5 || giro > 359.5) giro = 0; }
    for (let i = brasas.length - 1; i >= 0; i--) { const b = brasas[i]; b.l -= dt / b.d; if (b.l <= 0) { brasas[i] = brasas[brasas.length - 1]; brasas.pop(); continue; } b.x += (b.vx + Math.sin(tf * 3 + b.m) * 40) * dt; b.y += b.vy * dt; b.vy *= Math.exp(-dt * 0.9); }
    for (const w of waves) w.a += dt; while (waves.length && waves[0].a > 1) waves.shift();
  };
  // los tonos claros (amarillo, rosa) se bajan para que el fondo nunca tape los ecos ni la luz
  const medida = h => { const [r, g, b] = rgb(h); return Math.min(1, 118 / (r * 0.3 + g * 0.59 + b * 0.11)); };
  // rayos de concierto: cuelgan del techo y barren el fondo
  const giraLuz = i => lerp(1, medida(tinte(PAL[i][2])), Math.min(1, F.fondo));
  function rayos() {
    if (F.rayos < 0.02) return; for (let i = 0; i < 7; i++) {
      const a = Math.sin(tf * (0.45 + i * 0.07) + i * 1.9) * 0.6, col = tinte(PAL[stage % PAL.length][2], i % 2 ? 50 : -20);
      c.save(); c.translate(W * (i + 0.5) / 7, -20); c.rotate(-a); c.globalAlpha = Math.min(0.5, F.rayos * (0.2 + 0.1 * Math.sin(tf * 1.7 + i * 2.3))) * medida(col); c.fillStyle = deg('r' + col, () => { const [r, g, b] = rgb(col), q = c.createLinearGradient(0, 0, 0, 1100); q.addColorStop(0, `rgba(${r},${g},${b},1)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); return q; });
      c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.lineTo(105, 1100); c.lineTo(-105, 1100); c.closePath(); c.fill(); c.restore();
    }
  }
  const NAME = { hielo: 'CONGELADOS', doble: '+2', olvido: 'UN ECO MENOS' };
  G.on('toma', d => {
    alegre = time + 0.5; const k = LIGHT[d.type]; burst(d.x, d.y, k, 40, 560, 0.9, 7); burst(d.x, d.y, '#ffffff', 14, 300, 0.5, 5); ring(d.x, d.y, 150, k, 0.55, 9); ring(d.x, d.y, 80, '#ffffff', 0.35, 5);
    wave(d.x, d.y, 1.2); trauma = Math.max(trauma, 0.22); kick = 1; flash = 0.1; flashC = k; text(d.x, d.y - 52, NAME[d.type] || '+1', k, d.type === 'normal' ? 44 : 50, 0.95);
    if (d.type === 'hielo') for (const e of G.run.echoes) { const q = G.echoAt(e, e.t); burst(q.x, q.y, '#c8f4ff', 8, 190, 0.7, 5); }
  });
  G.on('nace', d => { d.e.look = 0; });
  G.on('apaga', d => { burst(d.x, d.y, '#7a83b5', 26, 200, 1, 6); ring(d.x, d.y, 70, '#8a94cc', 0.6, 4); wave(d.x, d.y, -0.8); text(d.x, d.y - 44, 'SE APAGÓ', '#b9c1ee', 36, 1.2); });
  G.on('casi', d => { text(d.x, d.y - 44, '¡CASI!', ME, 38, 0.75); ring(d.x, d.y, 62, ME, 0.4, 4); burst(d.x, d.y, ME, 10, 340, 0.4, 5); });
  G.on('gira', d => { const p = d.e.path, i = d.e.dir > 0 ? 0 : p.length - 2; ring(p[i], p[i + 1], 34, COL[d.e.c], 0.4, 3); });
  G.on('olvida', d => { const q = G.echoAt(d.e, d.e.t); burst(q.x, q.y, COL[d.e.c], 40, 380, 1, 7); ring(q.x, q.y, 110, COL[d.e.c], 0.7, 7); });
  G.on('record', () => { flash = 0.22; flashC = '#ffe66b'; text(W / 2, H * 0.28, '¡NUEVO RÉCORD!', '#ffe66b', 92, 2); for (let i = 0; i < 6; i++) burst(W * (0.15 + i * 0.14), H * 0.28, COL[i], 20, 460, 1.4, 7); });
  G.on('muere', d => {
    const p = d.run.p, k = COL[d.e.c]; deadAt = { x: p.x, y: p.y }; deadT = 0; trauma = 1; flash = 0.35; flashC = '#ffffff';
    burst(p.x, p.y, ME, 80, 760, 1.5, 8); burst(p.x, p.y, k, 50, 520, 1.3, 8); ring(p.x, p.y, 320, '#ffffff', 0.8, 12); ring(p.x, p.y, 210, k, 1, 9); ring(p.x, p.y, 120, ME, 0.6, 7); wave(p.x, p.y, 2.4);
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + Math.random() * 0.4, s = 130 + Math.random() * 300; shards.push({ x: p.x + Math.cos(a) * 6, y: p.y + Math.sin(a) * 6, vx: Math.cos(a) * s + p.vx * 0.25, vy: Math.sin(a) * s + p.vy * 0.25, r: a, w: (Math.random() - 0.5) * 16, z: 6 + Math.random() * 9, l: 1.9, k: i % 3 ? ME : '#ffffff' }); }
  });
  G.on('empieza', () => { D.clear(); intro = 0; });

  // ---- color del jugador ----
  const mezclas = {}; const mez = (a, b, k) => { const id = a + b + k; if (mezclas[id]) return mezclas[id]; const p = rgb(a), q = rgb(b); return (mezclas[id] = '#' + p.map((v, i) => Math.round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join('')); };
  const tono = h => { const [r, g, b] = rgb(h).map(v => v / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return d < 0.12 ? null : (60 * (M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 360) % 360; };
  // el eco que se parezca a tu color cambia al celeste o al blanco, para que nunca te confundas con uno
  D.color = h => {
    if (h !== ME) { delete glows[ME]; for (const k in mezclas) delete mezclas[k]; } ME = h; const a = tono(h), lejos = k => { const b = tono(k); return a == null || b == null ? 180 : Math.abs((a - b + 540) % 360 - 180); }, libres = ['#5fe0ff', '#dfe5ff', '#b8c2ea'].filter(k => lejos(k) >= 28);
    COL0.forEach((k, i) => { COL[i] = lejos(k) < 28 ? libres.shift() || '#dfe5ff' : k; });
  };
  D.tono = tono;

  // ---- ojos: sin blanco ni pupila. Son trazos que cambian de forma con la emoción y dejan su propio eco ----
  const OSCURA = ['anillo', 'robot', 'astronauta', 'calavera'];
  function trazo(q, r, s, m, skin, w) {
    const h = r * (skin === 'fantasma' ? 0.42 : 0.37); q.beginPath();
    if (m === 'cierra') { q.roundRect(-r * 0.19, -r * 0.045, r * 0.38, r * 0.1, r * 0.05); return q.fill(); }
    if (m === 'feliz') { q.lineWidth = r * 0.14; q.lineCap = 'round'; q.arc(0, r * 0.12, r * 0.19, Math.PI * 1.08, Math.PI * 1.92); return q.stroke(); }
    if (m === 'susto') { q.lineWidth = r * 0.12; q.arc(0, 0, r * 0.2, 0, TAU); return q.stroke(); }
    if (m === 'furia' || skin === 'bala' || skin === 'ninja') { const f = m === 'furia' ? 1 : 0.7, a = r * 0.23; q.moveTo(s * a, -h * 0.8 * f); q.lineTo(-s * a, -h * 0.12 * f); q.quadraticCurveTo(-s * a * 0.8, h * 0.72, 0, h * 0.72); q.quadraticCurveTo(s * a, h * 0.72, s * a, -h * 0.8 * f); q.closePath(); return q.fill(); }
    if (skin === 'gato') { q.moveTo(0, -h * 1.15); q.quadraticCurveTo(w * 1.75, 0, 0, h * 1.15); q.quadraticCurveTo(-w * 1.75, 0, 0, -h * 1.15); return q.fill(); }
    if (skin === 'robot') { for (const y of [-0.3, -0.07, 0.16]) q.rect(-r * 0.17, y * r, r * 0.34, r * 0.16); return q.fill(); }
    q.roundRect(-w, -h, w * 2, h * 2, w); q.fill();
  }
  function ojos(q, r, lx, ly, col, m, blink, skin, simple) {
    if (skin === 'calavera') { lx *= 0.3; ly *= 0.4; } if (skin === 'hongo') { lx *= 0.7; ly *= 0.4; } q.save(); q.fillStyle = q.strokeStyle = col; const g = q.globalAlpha, ang = skin === 'bala' ? 0.8 : skin === 'calavera' ? 1.27 : 1, baja = skin === 'hongo' ? 0.24 : 0, forma = blink ? 'cierra' : m;
    for (let eco = simple ? 0 : 1; eco >= 0; eco--) for (let s = -1; s < 2; s += 2) {
      const lado = 1 - 0.32 * Math.max(0, s * lx); q.save(); q.globalAlpha = g * (eco ? 0.26 : 1);
      q.translate((lx * 0.36 + s * 0.33 * ang * (1 - 0.12 * Math.abs(lx)) - (eco ? lx * 0.2 : 0)) * r, (baja + ly * 0.3 - (eco ? ly * 0.2 : 0)) * r); q.rotate(lx * 0.12); q.scale(lado, 1); trazo(q, r, s, forma, skin, r * 0.145); q.restore();
    }
    if (skin === 'fantasma' && !blink) { q.beginPath(); q.ellipse(lx * r * 0.36, ly * r * 0.3 + r * 0.6, r * 0.11, r * (m === 'susto' ? 0.18 : 0.1), 0, 0, TAU); q.fill(); }
    q.restore();
  }
  // la skin Ojo: un iris de luz con rayos que se abre y se cierra
  function iris(q, r, lx, ly, B, m, blink, t) {
    const X = lx * r * 0.3, Y = ly * r * 0.3, z = blink ? 0.1 : 1, p = m === 'susto' ? 0.13 : m === 'feliz' ? 0.34 : 0.23; q.save(); q.translate(X, Y); q.scale(1, z);
    q.beginPath(); q.arc(0, 0, r * 0.62, 0, TAU); q.fillStyle = INK; q.fill(); q.lineCap = 'round'; q.lineWidth = r * 0.075; q.strokeStyle = B; q.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.5, l = r * (i % 2 ? 0.5 : 0.44); q.moveTo(Math.cos(a) * r * (p + 0.09), Math.sin(a) * r * (p + 0.09)); q.lineTo(Math.cos(a) * l, Math.sin(a) * l); } q.stroke();
    q.beginPath(); q.arc(0, 0, r * p, 0, TAU); q.fillStyle = mez(B, '#ffffff', 0.72); q.fill(); q.restore();
  }

  // Bala: punta afilada, camisa de tu color, casquillo de latón y fuego atrás
  function bala(q, r, B, t, sp) {
    const y = r * 0.8, f = r * (0.35 + 0.75 * sp) * (1 + 0.18 * Math.sin(t * 41));
    for (const [k, col] of [[1, '#ff8a3c'], [0.6, '#fff0b0']]) { q.beginPath(); q.moveTo(-r * 1.2, -y * 0.62 * k); q.quadraticCurveTo(-r * 1.5 - f * 0.4 * k, -y * 0.5 * k, -r * 1.3 - f * k, Math.sin(t * 33) * r * 0.08); q.quadraticCurveTo(-r * 1.5 - f * 0.4 * k, y * 0.5 * k, -r * 1.2, y * 0.62 * k); q.closePath(); q.fillStyle = col; q.fill(); }
    q.lineCap = 'round'; q.lineWidth = r * 0.09; q.strokeStyle = mez(B, '#ffffff', 0.5); const g = q.globalAlpha; for (const s of [-1, 1]) { const a = (t * 3.2 + (s > 0 ? 0.5 : 0)) % 1; q.globalAlpha = g * sp * (1 - a) * 0.8; q.beginPath(); q.moveTo(r * (0.7 - a * 2), s * r * 1.08); q.lineTo(r * (0.1 - a * 2.2), s * r * 1.12); q.stroke(); } q.globalAlpha = g; // aire que corta
    const forma = () => { q.beginPath(); q.moveTo(-r * 0.75, -y); q.lineTo(r * 0.3, -y); q.bezierCurveTo(r * 1.0, -y * 0.92, r * 1.5, -y * 0.42, r * 1.72, 0); q.bezierCurveTo(r * 1.5, y * 0.42, r * 1.0, y * 0.92, r * 0.3, y); q.lineTo(-r * 0.75, y); q.closePath(); };
    forma(); q.fillStyle = B; q.fill(); q.save(); q.clip();
    q.fillStyle = mez(B, INK, 0.38); q.fillRect(-r, y * 0.52, r * 3, y); q.fillStyle = mez(B, '#ffffff', 0.55); q.fillRect(-r, -y * 0.74, r * 3, y * 0.2);
    q.beginPath(); q.moveTo(r * 1.22, -y); q.quadraticCurveTo(r * 1.08, 0, r * 1.22, y); q.lineTo(r * 2, y); q.lineTo(r * 2, -y); q.closePath(); q.fillStyle = mez(B, '#ffffff', 0.78); q.fill(); q.restore();
    // casquillo: tres tonos de latón, ranura y borde
    for (const [a, h, col] of [[-1, 2, '#e0a83a'], [-0.74, 0.3, '#ffe9a0'], [0.5, 0.5, '#a06c1c']]) { q.fillStyle = col; q.fillRect(-r * 1.12, y * a, r * 0.52, y * h); }
    q.fillStyle = '#6d4712'; q.fillRect(-r * 1.0, -y, r * 0.1, y * 2); q.beginPath(); q.roundRect(-r * 1.28, -y * 1.1, r * 0.2, y * 2.2, r * 0.06); q.fillStyle = '#f0bf55'; q.fill();
  }

  // ---- personaje: cuerpo, estirón y ojos ----
  // o: { col, eyes: 'normal'|'furia'|'susto'|'frio', lx, ly (hacia dónde mira), blink }
  D.player = (x, y, r, skin, t, vx, vy, cc, o) => {
    const q = cc || c; o = o || {}; vx = vx || 0; vy = vy || 0; const sp = Math.min(1, Math.hypot(vx, vy) / K.SPEED), an = Math.atan2(vy, vx), B = o.col || ME, br = 1 + Math.sin(t * 4) * 0.025 * (1 - sp);
    q.save(); q.translate(x, y); q.save(); q.lineJoin = 'round'; q.rotate(an); q.scale((1 + 0.24 * sp) * br, (1 - 0.15 * sp) / br); if (skin !== 'cometa' && skin !== 'bala') q.rotate(-an);
    const fill = k => { q.fillStyle = k; q.fill(); };
    q.beginPath();
    if (skin === 'anillo') { q.arc(0, 0, r * 0.86, 0, TAU); q.lineWidth = r * 0.36; q.strokeStyle = B; q.stroke(); q.beginPath(); q.arc(0, 0, r * 0.7, 0, TAU); fill(INK); q.save(); q.rotate(t * 2.4); q.beginPath(); q.arc(0, 0, r * 1.32, 0, 1.5); q.moveTo(-r * 1.32, 0); q.arc(0, 0, r * 1.32, Math.PI, Math.PI + 1.5); q.lineWidth = r * 0.13; q.stroke(); q.restore(); }
    else if (skin === 'cubo') { q.rotate(Math.sin(t * 2) * 0.16 + vx / 1600); const z = r * 0.92, k = r * 0.34; q.moveTo(-z + k, -z); q.arcTo(z, -z, z, z, k); q.arcTo(z, z, -z, z, k); q.arcTo(-z, z, -z, -z, k); q.arcTo(-z, -z, z, -z, k); q.closePath(); fill(B); }
    else if (skin === 'cometa') { q.moveTo(r * 1.1, 0); q.bezierCurveTo(r * 0.9, r * 1.2, -r * 0.5, r * 1.05, -r * 1.9, Math.sin(t * 11) * r * 0.25); q.bezierCurveTo(-r * 0.5, -r * 1.05, r * 0.9, -r * 1.2, r * 1.1, 0); fill(B); }
    else if (skin === 'bala') { if (vx < 0) q.scale(1, -1); bala(q, r, B, t, sp); }
    else if (skin === 'estrella') { q.save(); q.rotate(t * 0.9); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, k = r * (1.06 + 0.24 * Math.cos(a * 5)); q.lineTo(Math.cos(a) * k, Math.sin(a) * k); } q.closePath(); fill(B); q.restore(); }
    else if (skin === 'gato') { for (const s of [-1, 1]) { q.beginPath(); q.moveTo(s * r * 0.95, -r * 0.25); q.lineTo(s * r * 0.86, -r * 1.42); q.lineTo(s * r * 0.18, -r * 0.88); q.closePath(); fill(B); q.beginPath(); q.moveTo(s * r * 0.8, -r * 0.6); q.lineTo(s * r * 0.75, -r * 1.12); q.lineTo(s * r * 0.4, -r * 0.84); q.closePath(); fill('#ff9ad0'); } q.beginPath(); q.arc(0, 0, r, 0, TAU); fill(B); q.strokeStyle = mez(B, '#ffffff', 0.85); q.lineWidth = r * 0.08; q.beginPath(); for (const s of [-1, 1]) for (const k of [-0.1, 0.16]) { q.moveTo(s * r * 0.72, r * (0.42 + k * 0.4)); q.lineTo(s * r * 1.45, r * (0.38 + k * 1.5)); } q.stroke(); }
    else if (skin === 'flor') { q.save(); q.rotate(t * 0.8); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; q.beginPath(); q.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.5, 0, TAU); fill(i % 2 ? mez(B, '#ffffff', 0.76) : '#ffffff'); } q.restore(); q.beginPath(); q.arc(0, 0, r * 0.88, 0, TAU); fill(B); }
    else if (skin === 'robot') { q.strokeStyle = mez(B, '#ffffff', 0.76); q.lineWidth = r * 0.16; q.beginPath(); q.moveTo(0, -r * 0.8); q.lineTo(-vx / 1500 * r, -r * 1.4); q.stroke(); q.beginPath(); q.arc(-vx / 1500 * r, -r * 1.48, r * 0.22, 0, TAU); fill(Math.sin(t * 6) > 0 ? '#ffe66b' : '#ff5f6f'); q.beginPath(); q.rect(-r * 1.22, -r * 0.32, r * 2.44, r * 0.64); fill(mez(B, '#ffffff', 0.76)); q.beginPath(); q.roundRect(-r * 0.98, -r * 0.88, r * 1.96, r * 1.8, r * 0.3); fill(B); q.beginPath(); q.roundRect(-r * 0.76, -r * 0.5, r * 1.52, r * 0.94, r * 0.24); fill(INK); q.beginPath(); for (let i = -1; i <= 1; i++) q.rect(i * r * 0.36 - r * 0.12, r * 0.6, r * 0.24, r * 0.13); fill(INK); }
    else if (skin === 'pez') { const d = vx < -1 ? -1 : 1; q.save(); q.scale(d, 1); q.beginPath(); q.moveTo(-r * 0.7, 0); q.lineTo(-r * 1.75, -r * 0.75 + Math.sin(t * 14) * r * 0.3); q.quadraticCurveTo(-r * 1.35, 0, -r * 1.75, r * 0.75 + Math.sin(t * 14) * r * 0.3); q.closePath(); fill('#ffb52e'); q.beginPath(); q.moveTo(-r * 0.5, -r * 0.7); q.quadraticCurveTo(-r * 0.3, -r * 1.5, r * 0.4, -r * 0.8); q.closePath(); fill('#ffb52e'); q.beginPath(); q.ellipse(0, 0, r * 1.08, r * 0.92, 0, 0, TAU); fill(B); q.beginPath(); q.ellipse(-r * 0.62, r * 0.12, r * 0.13, r * 0.52, 0.12, 0, TAU); fill(mez(B, '#ffffff', 0.76)); q.restore(); }
    else if (skin === 'fantasma') { q.moveTo(-r * 0.95, r * 0.9); q.lineTo(-r * 0.95, -r * 0.1); q.arc(0, -r * 0.1, r * 0.95, Math.PI, TAU); q.lineTo(r * 0.95, r * 0.9); for (let i = 0; i <= 12; i++) { const a = i / 12; q.lineTo(r * 0.95 - a * r * 1.9, r * (1 + 0.2 * Math.cos(a * TAU * 3 + t * 7))); } q.closePath(); fill(mez(B, '#ffffff', 0.72)); }
    else if (skin === 'planeta') { q.lineWidth = r * 0.24; q.strokeStyle = '#ffd25e'; q.save(); q.rotate(-0.35); q.beginPath(); q.ellipse(0, 0, r * 1.62, r * 0.5, 0, Math.PI, TAU); q.stroke(); q.restore(); q.beginPath(); q.arc(0, 0, r * 0.98, 0, TAU); fill(B); q.save(); q.clip(); q.rotate(-0.35); q.beginPath(); q.rect(-r * 1.2, -r * 0.78, r * 2.4, r * 0.2); q.rect(-r * 1.2, r * 0.66, r * 2.4, r * 0.16); fill(mez(B, '#ffffff', 0.45)); q.restore(); q.save(); q.rotate(-0.35); q.beginPath(); q.ellipse(0, r * 0.12, r * 1.62, r * 0.5, 0, 0.05, Math.PI - 0.05); q.stroke(); q.restore(); }
    else if (skin === 'gema') { const P = [[-0.62, -0.95], [0.62, -0.95], [1.15, -0.3], [0, 1.25], [-1.15, -0.3]]; for (const v of P) q.lineTo(v[0] * r, v[1] * r); q.closePath(); fill(B); q.beginPath(); q.moveTo(-r * 0.62, -r * 0.95); q.lineTo(r * 0.62, -r * 0.95); q.lineTo(r * 0.42, -r * 0.45); q.lineTo(-r * 0.42, -r * 0.45); q.closePath(); fill(mez(B, '#ffffff', 0.66)); q.beginPath(); q.moveTo(r * 1.15, -r * 0.3); q.lineTo(0, r * 1.25); q.lineTo(r * 0.45, r * 0.1); q.closePath(); fill(mez(B, INK, 0.26)); const k = (t * 0.5) % 1; if (k < 0.35) { const z = Math.sin(k / 0.35 * Math.PI) * r * 0.42; q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, m = i % 2 ? z * 0.22 : z; q.lineTo(r * 0.72 + Math.cos(a) * m, -r * 0.82 + Math.sin(a) * m); } q.closePath(); fill('#ffffff'); } }
    else if (skin === 'ninja') { const bx = -vx / K.SPEED, by = -vy / K.SPEED; q.lineWidth = r * 0.24; q.lineCap = 'round'; q.strokeStyle = '#ff5f6f'; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(bx * r * 0.8 + r * 0.5 * (sp < 0.1 ? 1 : 0), by * r * 0.7 - r * 0.1); q.quadraticCurveTo(bx * r * 1.5 + r * 0.9 * (1 - sp), by * r * 1.4 + s * r * 0.3, bx * r * 2.1 + r * 1.35 * (1 - sp), by * r * 2 + s * r * 0.35 + Math.sin(t * 12 + s) * r * 0.25); q.stroke(); } q.beginPath(); q.arc(0, 0, r, 0, TAU); fill('#23346e'); q.lineWidth = r * 0.14; q.strokeStyle = B; q.stroke(); q.save(); q.clip(); q.beginPath(); q.rect(-r * 1.1, -r * 0.62, r * 2.2, r * 0.2); fill('#ff5f6f'); q.beginPath(); q.rect(-r * 1.1, -r * 0.42, r * 2.2, r * 0.84); fill(B); q.restore(); }
    else if (skin === 'llama') { for (const [z, k] of [[1, mez(B, '#2a3cff', 0.45)], [0.86, B], [0.55, mez(B, '#ffffff', 0.76)]]) { const w = Math.sin(t * 13) * r * 0.16 * z, y0 = r * (1 - z) * 0.75; q.beginPath(); q.moveTo(w - vx / 900 * r, y0 - r * 1.75 * z); q.bezierCurveTo(r * 0.35 * z, y0 - r * 0.9 * z, r * 1.08 * z, y0 - r * 0.55 * z, r * 1.02 * z, y0 + r * 0.12 * z); q.arc(0, y0 + r * 0.05 * z, r * 1.02 * z, 0, Math.PI); q.bezierCurveTo(-r * 1.02 * z, y0 - r * 0.45 * z, -r * 0.62 * z, y0 - r * 0.6 * z, -r * 0.55 * z, y0 - r * (1.15 + 0.12 * Math.sin(t * 17)) * z); q.quadraticCurveTo(-r * 0.2 * z, y0 - r * 0.95 * z, w - vx / 900 * r, y0 - r * 1.75 * z); q.closePath(); fill(k); } }
    else if (skin === 'astronauta') { q.beginPath(); q.roundRect(-r * 1.28, -r * 0.3, r * 2.56, r * 0.75, r * 0.2); fill('#8fa4d8'); q.beginPath(); q.arc(0, 0, r * 1.08, 0, TAU); fill('#ffffff'); q.beginPath(); q.roundRect(-r * 0.84, -r * 0.6, r * 1.68, r * 1.16, r * 0.5); fill('#134a78'); q.lineWidth = r * 0.12; q.strokeStyle = B; q.stroke(); q.beginPath(); q.arc(r * 0.72, -r * 1.02, r * 0.17, 0, TAU); fill(Math.sin(t * 5) > 0 ? '#ff5f6f' : '#ffb0b8'); }
    else if (skin === 'rana') { for (const e of [-1, 1]) { q.beginPath(); q.ellipse(e * r * 0.95, r * 0.72, r * 0.42, r * 0.24, e * 0.35, 0, TAU); fill(mez(B, INK, 0.28)); q.beginPath(); q.arc(e * r * 0.52, -r * 0.72, r * 0.44, 0, TAU); fill(B); q.beginPath(); q.arc(e * r * 0.55, -r * 0.84, r * 0.2, 0, TAU); fill(mez(B, '#ffffff', 0.5)); } q.beginPath(); q.ellipse(0, r * 0.05, r * 1.14, r * 0.92, 0, 0, TAU); fill(B); q.beginPath(); q.ellipse(0, r * 0.62, r * 0.72, r * 0.3, 0, 0, TAU); fill(mez(B, '#ffffff', 0.6)); q.beginPath(); q.arc(0, r * 0.12, r * 0.62, 0.45, Math.PI - 0.45); q.lineWidth = r * 0.09; q.lineCap = 'round'; q.strokeStyle = INK; q.stroke(); }
    else if (skin === 'pulpo') { q.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.45, m = Math.sin(t * 7 + i * 1.3) * r * 0.22 - vx / 1100 * r; q.beginPath(); q.moveTo(a * r * 0.9, r * 0.4); q.quadraticCurveTo(a * r * 1.5, r * 1.05, a * r * 1.35 + m, r * 1.55); q.lineWidth = r * 0.34; q.strokeStyle = i % 2 ? B : mez(B, INK, 0.2); q.stroke(); q.beginPath(); q.arc(a * r * 1.38 + m * 0.6, r * 1.22, r * 0.08, 0, TAU); fill(mez(B, '#ffffff', 0.7)); } q.beginPath(); q.ellipse(0, -r * 0.12, r * 1.02, r * 1.0, 0, 0, TAU); fill(B); for (const [a, b, z] of [[0.55, -0.72, 0.13], [0.3, -0.88, 0.08], [0.76, -0.45, 0.08]]) { q.beginPath(); q.arc(a * r, b * r, z * r, 0, TAU); fill(mez(B, INK, 0.25)); } }
    else if (skin === 'hongo') { q.beginPath(); q.roundRect(-r * 0.68, -r * 0.3, r * 1.36, r * 1.3, r * 0.42); fill('#fff3dc'); q.beginPath(); q.moveTo(-r * 1.3, -r * 0.3); q.bezierCurveTo(-r * 1.25, -r * 1.75, r * 1.25, -r * 1.75, r * 1.3, -r * 0.3); q.quadraticCurveTo(0, -r * 0.62, -r * 1.3, -r * 0.3); q.closePath(); fill(B); q.save(); q.clip(); for (const [a, b, z] of [[-0.7, -0.75, 0.24], [0.1, -1.12, 0.3], [0.85, -0.68, 0.22]]) { q.beginPath(); q.ellipse(a * r, b * r, z * r, z * r * 0.85, 0, 0, TAU); fill('#ffffff'); } q.restore(); q.save(); q.globalAlpha *= 0.6; for (const e of [-1, 1]) { q.beginPath(); q.ellipse(e * r * 0.48, r * 0.5, r * 0.13, r * 0.08, 0, 0, TAU); fill('#ff9a9a'); } q.restore(); }
    else if (skin === 'nube') { q.fillStyle = mez(B, '#ffffff', 0.35); for (let i = 0; i < 3; i++) { const a = (t * 1.5 + i / 3) % 1, X = (i - 1) * r * 0.6 - vx / 1500 * r * a; q.save(); q.globalAlpha *= 1 - a; q.beginPath(); q.ellipse(X, r * (0.85 + a * 0.75), r * 0.08, r * 0.17, 0, 0, TAU); q.fill(); q.restore(); } const n = [[-0.78, 0.22, 0.55], [0.78, 0.22, 0.55], [-0.36, -0.3, 0.68], [0.42, -0.24, 0.62], [0, 0.25, 0.75]]; for (const [o, k] of [[0.14, mez(B, '#ffffff', 0.3)], [0, mez(B, '#ffffff', 0.72)]]) { q.beginPath(); for (const [a, b, z] of n) { q.moveTo((a + z) * r, (b + o) * r); q.arc(a * r, (b + o) * r, z * r, 0, TAU); } fill(k); } }
    else if (skin === 'ovni') { q.rotate(vx / 2600); q.save(); q.globalAlpha *= 0.28 + 0.1 * Math.sin(t * 6); q.beginPath(); q.moveTo(-r * 0.4, r * 0.7); q.lineTo(-r * 0.85, r * 1.7); q.lineTo(r * 0.85, r * 1.7); q.lineTo(r * 0.4, r * 0.7); q.closePath(); fill(mez(B, '#ffffff', 0.5)); q.restore(); q.beginPath(); q.arc(0, r * 0.1, r * 0.86, 0, TAU); fill(mez(B, '#ffffff', 0.72)); q.beginPath(); q.ellipse(0, r * 0.58, r * 1.5, r * 0.42, 0, 0, TAU); fill(B); q.beginPath(); q.ellipse(0, r * 0.7, r * 1.15, r * 0.24, 0, 0, TAU); fill(mez(B, INK, 0.32)); for (let i = -2; i <= 2; i++) { q.beginPath(); q.arc(i * r * 0.52, r * (0.62 - Math.abs(i) * 0.05), r * 0.11, 0, TAU); fill((Math.floor(t * 5) + i + 10) % 3 ? '#fff3b0' : '#ffb52e'); } }
    else if (skin === 'calavera') { const H = mez(B, '#ffffff', 0.78); q.beginPath(); q.roundRect(-r * 0.58, r * 0.3, r * 1.16, r * 0.85, r * 0.2); fill(H); q.beginPath(); q.ellipse(0, -r * 0.12, r * 1.06, r * 0.98, 0, 0, TAU); fill(H); q.lineWidth = r * 0.08; q.strokeStyle = mez(B, INK, 0.35); q.beginPath(); for (const a of [-0.28, 0, 0.28]) { q.moveTo(a * r, r * 0.82); q.lineTo(a * r, r * 1.12); } q.stroke(); q.beginPath(); q.moveTo(0, r * 0.4); q.lineTo(-r * 0.13, r * 0.62); q.lineTo(r * 0.13, r * 0.62); q.closePath(); fill(INK); q.beginPath(); q.moveTo(r * 0.5, -r * 0.95); q.lineTo(r * 0.38, -r * 0.7); q.lineTo(r * 0.58, -r * 0.6); q.lineTo(r * 0.46, -r * 0.4); q.stroke(); for (const e of [-1, 1]) { q.beginPath(); q.ellipse(e * r * 0.42, r * 0.02, r * 0.35, r * 0.4, 0, 0, TAU); fill(INK); } }
    else if (skin === 'dragon') { const al = Math.sin(t * 10) * 0.35; for (const e of [-1, 1]) { q.save(); q.translate(e * r * 0.8, -r * 0.1); q.scale(e, 1); q.rotate(-0.35 + al); q.beginPath(); q.moveTo(0, r * 0.15); q.lineTo(r * 1.15, -r * 0.75); q.quadraticCurveTo(r * 1.0, -r * 0.2, r * 1.12, r * 0.1); q.quadraticCurveTo(r * 0.72, -r * 0.05, r * 0.6, r * 0.36); q.quadraticCurveTo(r * 0.35, r * 0.15, 0, r * 0.5); q.closePath(); fill(mez(B, INK, 0.35)); q.restore(); q.beginPath(); q.moveTo(e * r * 0.3, -r * 0.8); q.quadraticCurveTo(e * r * 0.45, -r * 1.35, e * r * 0.85, -r * 1.5); q.quadraticCurveTo(e * r * 0.95, -r * 0.95, e * r * 0.78, -r * 0.6); q.closePath(); fill('#ffe0a0'); } for (const [a, z] of [[0, 0.42]]) { q.beginPath(); q.moveTo(a - r * 0.2, -r * 0.85); q.lineTo(a, -r * (0.95 + z)); q.lineTo(a + r * 0.2, -r * 0.85); q.closePath(); fill('#ff7a5c'); } q.beginPath(); q.arc(0, 0, r, 0, TAU); fill(B); q.beginPath(); q.ellipse(0, r * 0.6, r * 0.62, r * 0.36, 0, 0, TAU); fill(mez(B, '#ffffff', 0.42)); for (const e of [-1, 1]) { q.beginPath(); q.ellipse(e * r * 0.2, r * 0.55, r * 0.07, r * 0.1, 0, 0, TAU); fill(INK); q.beginPath(); q.moveTo(e * r * 0.44, r * 0.74); q.lineTo(e * r * 0.36, r * 1.0); q.lineTo(e * r * 0.26, r * 0.84); q.closePath(); fill('#ffffff'); } }
    else if (skin === 'sol') { q.save(); q.rotate(t * 0.7); for (let i = 0; i < 10; i++) { q.rotate(TAU / 10); const L = r * (i % 2 ? 1.75 : 1.5) + Math.sin(t * 6 + i) * r * 0.08; q.beginPath(); q.moveTo(-r * 0.26, -r * 0.9); q.lineTo(0, -L); q.lineTo(r * 0.26, -r * 0.9); q.closePath(); fill(i % 2 ? '#ffe66b' : '#ffb52e'); } q.restore(); q.beginPath(); q.arc(0, 0, r, 0, TAU); fill(B); q.lineWidth = r * 0.12; q.strokeStyle = '#fff3b0'; q.stroke(); }
    else if (o.simple) { const z = r * 48 / 46; q.drawImage(cuerpo(B), -z, -z, z * 2, z * 2); } else { q.arc(0, 0, r, 0, TAU); fill(B); }
    if (!o.simple && !['anillo', 'ojo', 'bala', 'robot', 'gema', 'ninja', 'llama', 'fantasma', 'astronauta', 'hongo', 'nube', 'calavera', 'rana'].includes(skin)) { q.beginPath(); q.ellipse(-r * 0.3, -r * 0.5, r * 0.34, r * 0.17, -0.5, 0, TAU); fill('rgba(255,255,255,.75)'); }
    q.restore();
    if (skin === 'corona') { q.save(); q.translate(-vx / 260, -r * 0.82 + Math.abs(Math.sin(t * 5)) * -1.5); q.rotate(-vx / 2600); q.beginPath(); q.moveTo(-r * 0.75, 0); q.lineTo(-r * 0.9, -r * 0.9); q.lineTo(-r * 0.38, -r * 0.42); q.lineTo(0, -r * 1.1); q.lineTo(r * 0.38, -r * 0.42); q.lineTo(r * 0.9, -r * 0.9); q.lineTo(r * 0.75, 0); q.closePath(); fill('#ffe66b'); q.restore(); }
    let lx = o.lx != null ? o.lx : sp * Math.cos(an), ly = o.ly != null ? o.ly : sp * Math.sin(an); const m = o.eyes || 'normal';
    if (skin === 'ojo') iris(q, r, lx, ly, B, m, o.blink, t); else ojos(q, r, lx, ly, OSCURA.includes(skin) ? mez(B, '#ffffff', 0.72) : INK, m, o.blink, skin, o.simple);
    q.restore();
  };

  // Cinta que se afina: pts = [x,y,x,y...] de la cabeza a la cola
  const CINTA = [[1, 0.28, 1], [0.62, 0.42, 0.8], [0.3, 0.7, 0.5]], CINTA2 = [[1, 0.38, 1], [0.45, 0.75, 0.65]], CINTA1 = [[0.8, 0.7, 0.9]];
  function ribbon(x, pts, n, w, col, a, una) {
    if (n < 2) return; x.fillStyle = col;
    for (const [ww, aa, len] of ligero ? (una ? CINTA1 : CINTA2) : CINTA) {
      const m = Math.max(2, Math.floor(n * len)); x.globalAlpha = a * aa; x.beginPath(); const L = [];
      for (let i = 0; i < m; i++) { const j = Math.min(i, n - 2), dx = pts[j * 2] - pts[j * 2 + 2], dy = pts[j * 2 + 1] - pts[j * 2 + 3], l = Math.hypot(dx, dy) || 1, k = w * ww * (1 - i / (m - 1)), nx = -dy / l * k, ny = dx / l * k; x.lineTo(pts[i * 2] + nx, pts[i * 2 + 1] + ny); L.push(pts[i * 2] - nx, pts[i * 2 + 1] - ny); }
      for (let i = m - 1; i >= 0; i--) x.lineTo(L[i * 2], L[i * 2 + 1]); x.closePath(); x.fill();
    }
    x.globalAlpha = 1;
  }

  // ---- estelas del jugador ----
  // Las figuras se quedan quietas donde pasaste: se cuentan por distancia recorrida (rec), no por cuadro
  const azar = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, ARCO = ['#ff5a5a', '#ff9a3c', '#ffe066', '#59e08a', '#5fb4ff', '#b07bff'];
  D.estela = (X, id, p, n, w, crisp, t, rec) => {
    if (n < 2) return; if (id === 'luz') return ribbon(X, p, n, w, ME, 1);
    X.save(); X.lineCap = X.lineJoin = 'round'; let L = 0; for (let i = 0; i < n - 1; i++) L += Math.hypot(p[i * 2] - p[i * 2 + 2], p[i * 2 + 1] - p[i * 2 + 3]);
    // recorre la estela y llama f(x, y, k, vida, nx, ny) en cada marca fija del camino
    const marcas = (paso, f) => { let d = 0, q = ((rec % paso) + paso) % paso, k = Math.floor(rec / paso); for (let i = 0; i < n - 1; i++) { const dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1], l = Math.hypot(dx, dy); if (l > 0) while (q <= d + l) { const u = (q - d) / l; f(p[i * 2] + dx * u, p[i * 2 + 1] + dy * u, k, Math.max(0, 1 - q / Math.max(L, 60)), -dy / l, dx / l); q += paso; k--; } d += l; } };
    const cinta = (a, b, col, al) => { X.fillStyle = col; X.globalAlpha = al; X.beginPath(); const R = []; for (let i = 0; i < n; i++) { const j = Math.min(i, n - 2), dx = p[j * 2] - p[j * 2 + 2], dy = p[j * 2 + 1] - p[j * 2 + 3], l = Math.hypot(dx, dy) || 1, f = 1 - i / (n - 1) * 0.55, nx = -dy / l * f, ny = dx / l * f; X.lineTo(p[i * 2] + nx * a, p[i * 2 + 1] + ny * a); R.push(p[i * 2] + nx * b, p[i * 2 + 1] + ny * b); } for (let i = n - 1; i >= 0; i--) X.lineTo(R[i * 2], R[i * 2 + 1]); X.closePath(); X.fill(); };
    if (!crisp) { ribbon(X, p, n, w * 0.8, id === 'fuego' ? '#ff7a2e' : ME, 0.75); X.restore(); return; }
    if (id === 'burbujas') marcas(13, (x, y, k, v, nx, ny) => { const o = (azar(k) - 0.5) * w * 1.5, r = w * (0.16 + azar(k + 9) * 0.3) * (0.5 + v * 0.5), a = x + nx * o, b = y + ny * o - (1 - v) * 8; X.globalAlpha = v * 0.3; X.fillStyle = ME; X.beginPath(); X.arc(a, b, r, 0, TAU); X.fill(); X.globalAlpha = Math.min(1, v * 1.5); X.lineWidth = w * 0.1; X.strokeStyle = mez(ME, '#ffffff', 0.35); X.stroke(); });
    else if (id === 'pixeles') marcas(9, (x, y, k, v, nx, ny) => { const o = (azar(k) - 0.5) * w * 1.7 * v, z = w * (0.24 + azar(k + 5) * 0.34) * (0.35 + v * 0.65); X.globalAlpha = Math.min(1, v * 1.6); X.fillStyle = mez(ME, '#ffffff', Math.floor(azar(k + 3) * 3) * 0.28); X.fillRect(Math.round((x + nx * o) / 4) * 4 - z / 2, Math.round((y + ny * o) / 4) * 4 - z / 2, z, z); });
    else if (id === 'estrellas') marcas(20, (x, y, k, v, nx, ny) => { const o = (azar(k) - 0.5) * w * 1.3, r = w * (0.28 + azar(k + 7) * 0.32) * (0.3 + v * 0.7), g = t * 2 + k; X.globalAlpha = Math.min(1, v * 1.7); X.fillStyle = k % 2 ? mez(ME, '#ffffff', 0.55) : ME; X.beginPath(); for (let i = 0; i < 10; i++) { const a = g + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; X.lineTo(x + nx * o + Math.cos(a) * q, y + ny * o + Math.sin(a) * q); } X.closePath(); X.fill(); });
    else if (id === 'corazones') marcas(22, (x, y, k, v, nx, ny) => { const o = (azar(k) - 0.5) * w * 1.1, r = w * (0.3 + azar(k + 7) * 0.22) * (0.4 + v * 0.6) * (1 + 0.12 * Math.sin(t * 9 + k)); X.save(); X.translate(x + nx * o, y + ny * o - (1 - v) * 10); X.rotate((azar(k + 2) - 0.5) * 0.9); X.globalAlpha = Math.min(1, v * 1.7); X.fillStyle = k % 2 ? mez(ME, '#ffffff', 0.4) : ME; X.beginPath(); X.moveTo(0, r); X.bezierCurveTo(-r * 1.7, -r * 0.2, -r * 0.8, -r * 1.3, 0, -r * 0.45); X.bezierCurveTo(r * 0.8, -r * 1.3, r * 1.7, -r * 0.2, 0, r); X.fill(); X.restore(); });
    else if (id === 'notas') marcas(27, (x, y, k, v, nx, ny) => { const o = Math.sin(k * 2.1) * w * 0.5, r = w * 0.27 * (0.5 + v * 0.5); X.save(); X.translate(x + nx * o, y + ny * o + Math.sin(t * 5 + k) * 3); X.rotate(Math.sin(t * 4 + k) * 0.2); X.globalAlpha = Math.min(1, v * 1.7); X.fillStyle = X.strokeStyle = k % 2 ? mez(ME, '#ffffff', 0.5) : ME; X.lineWidth = r * 0.42; X.beginPath(); X.ellipse(-r * 0.6, r, r * 0.85, r * 0.62, -0.4, 0, TAU); X.fill(); X.beginPath(); X.moveTo(r * 0.12, r * 0.9); X.lineTo(r * 0.12, -r * 1.7); X.quadraticCurveTo(r * 0.5, -r, r * 1.25, -r * 0.75); X.stroke(); X.restore(); });
    else if (id === 'fuego') marcas(7, (x, y, k, v, nx, ny) => { const o = Math.sin(t * 13 + k * 1.7) * w * 0.4 * (1.2 - v), r = w * 0.75 * v; X.globalAlpha = 0.25 + v * 0.55; X.fillStyle = v > 0.72 ? '#fff0b0' : v > 0.45 ? '#ffb52e' : v > 0.2 ? '#ff7a2e' : '#e0402e'; X.beginPath(); X.arc(x + nx * o, y + ny * o, r, 0, TAU); X.fill(); });
    else if (id === 'arcoiris') ARCO.forEach((k, i) => cinta(w * (-0.95 + i * 0.317), w * (-0.95 + (i + 1) * 0.317), k, 0.85));
    else if (id === 'rayo') { for (const [s, g, col] of [[0, 0.34, ME], [40, 0.2, mez(ME, '#ffffff', 0.4)], [0, 0.12, '#ffffff']]) { X.strokeStyle = col; X.lineWidth = w * g; X.globalAlpha = 0.95; X.beginPath(); X.moveTo(p[0], p[1]); marcas(15, (x, y, k, v, nx, ny) => { const o = (azar(k + s + Math.floor(t * 16) * 13) - 0.5) * w * 2.3 * Math.min(1, (1 - v) * 4); X.lineTo(x + nx * o, y + ny * o); }); X.stroke(); } }
    else if (id === 'helice') { const A = [], B = []; marcas(6, (x, y, k, v, nx, ny) => { const o = Math.sin(k * 0.42) * w * 0.85 * (0.35 + v * 0.65); A.push(x + nx * o, y + ny * o, v); B.push(x - nx * o, y - ny * o, v); if (k % 4 === 0) { X.globalAlpha = v * 0.6; X.strokeStyle = '#ffffff'; X.lineWidth = w * 0.1; X.beginPath(); X.moveTo(x + nx * o, y + ny * o); X.lineTo(x - nx * o, y - ny * o); X.stroke(); } }); for (const [q, col] of [[A, ME], [B, mez(ME, '#ffffff', 0.55)]]) { X.strokeStyle = col; for (let i = 0; i + 5 < q.length; i += 3) { X.globalAlpha = Math.min(1, q[i + 2] * 1.6); X.lineWidth = w * 0.22; X.beginPath(); X.moveTo(q[i], q[i + 1]); X.lineTo(q[i + 3], q[i + 4]); X.stroke(); } } }
    X.restore();
  };

  function pathOf(e) {
    if (e.p2d) return e.p2d; const p = new Path2D(), a = e.path, n = a.length / 2; p.moveTo(a[0], a[1]);
    for (let i = 8; i < n; i += 8) p.lineTo(a[i * 2], a[i * 2 + 1]); p.lineTo(a[n * 2 - 2], a[n * 2 - 1]); return (e.p2d = p);
  }

  // ---- luz ----
  function lightDraw(x, l, crisp) {
    const k = LIGHT[l.type], pop = back(Math.min(1, l.age * 2.6)), low = l.t < 2, col = low && Math.sin(time * 18) > 0 ? '#ff5f6f' : k, r = K.LIGHT_R * pop * (1 + 0.07 * Math.sin(time * 5)), y = l.y + Math.sin(time * 2.4) * 4;
    x.save(); x.translate(l.x, y);
    if (!crisp) { x.fillStyle = col; x.globalAlpha = 0.9; x.beginPath(); x.arc(0, 0, r * (1.1 + F.brillo * 0.6 * calm), 0, TAU); x.fill(); x.restore(); return; }
    x.globalCompositeOperation = 'lighter';
    if (ligero) { const g = rayitos(k); x.globalAlpha = 0.22; for (let i = 0; i < 2; i++) { const L = (i ? 115 : 82) * pop * (0.9 + 0.1 * Math.sin(time * 3 + i) + F.brillo * 0.4 * calm); x.save(); x.rotate(time * (i ? 0.35 : -0.25) + i * TAU / 8); x.drawImage(g, -L, -L, L * 2, L * 2); x.restore(); } }
    else for (let i = 0; i < 8; i++) { // rayos que giran
      const a = i * TAU / 8 + time * (i % 2 ? 0.35 : -0.25), L = (i % 2 ? 92 : 66) * pop * (0.85 + 0.15 * Math.sin(time * 3 + i) + F.brillo * 0.4 * calm); x.globalAlpha = 0.22; x.fillStyle = k; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - 0.16) * 40, Math.sin(a - 0.16) * 40); x.lineTo(Math.cos(a) * L * 1.25, Math.sin(a) * L * 1.25); x.lineTo(Math.cos(a + 0.16) * 40, Math.sin(a + 0.16) * 40); x.closePath(); x.fill();
    }
    x.globalCompositeOperation = 'source-over'; x.lineCap = 'round';
    x.globalAlpha = 0.22; x.lineWidth = 6; x.strokeStyle = k; x.beginPath(); x.arc(0, 0, 46 * pop, 0, TAU); x.stroke();
    x.globalAlpha = 1; x.strokeStyle = low ? '#ff5f6f' : k; const f = Math.max(0.001, l.t / l.max), a0 = -Math.PI / 2, a1 = a0 + TAU * f; x.beginPath(); x.arc(0, 0, 46 * pop, a0, a1); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(Math.cos(a1) * 46 * pop, Math.sin(a1) * 46 * pop, 5, 0, TAU); x.fill();
    for (let i = 0; i < 3; i++) { const a = time * 1.7 + i * TAU / 3, z = 62 * pop; x.globalAlpha = 0.8; if (ligero) { x.drawImage(bola(k), Math.cos(a) * z - 3.5, Math.sin(a) * z * 0.92 - 3.5, 7, 7); continue; } x.fillStyle = k; x.beginPath(); x.arc(Math.cos(a) * z, Math.sin(a) * z * 0.92, 3.4, 0, TAU); x.fill(); } x.globalAlpha = 1;
    x.rotate(Math.sin(time * 1.3) * 0.22); x.beginPath();
    if (l.type === 'hielo') { for (let i = 0; i < 6; i++) { const a = i * TAU / 6, m = r * 0.58; x.moveTo(0, 0); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); for (const s of [-0.4, 0.4]) { x.moveTo(Math.cos(a) * m, Math.sin(a) * m); x.lineTo(Math.cos(a + s) * r * 0.95, Math.sin(a + s) * r * 0.95); } } x.lineWidth = 6; x.strokeStyle = k; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.restore(); return; }
    const n = l.type === 'olvido' ? 8 : l.type === 'doble' ? 5 : 4, inn = l.type === 'olvido' ? 0.66 : l.type === 'doble' ? 0.6 : 0.36;
    const star = z => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = (i % 2 ? inn : 1) * r * z; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); };
    x.lineJoin = 'round'; star(1.08); x.fillStyle = k; x.fill(); x.strokeStyle = k; x.lineWidth = 5; x.stroke(); star(0.62); x.fillStyle = '#fffdf0'; x.fill();
    if (l.type === 'doble') { x.fillStyle = '#5a3300'; x.font = `800 21px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2', 0, 1); }
    if (l.type === 'olvido') { x.strokeStyle = '#5a3a94'; x.lineWidth = 5; x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.stroke(); }
    x.restore();
  }

  // letras ya pintadas: volver a trazarlas en cada cuadro era lo que hacía dar tirones
  const letras = new Map();
  function letra(t, px, col, borde, esc) {
    const id = t + '|' + px + '|' + col + '|' + borde + '|' + esc; let g = letras.get(id); if (g) return g; if (letras.size > 40) letras.delete(letras.keys().next().value);
    const cv2 = document.createElement('canvas'), x = cv2.getContext('2d'); x.font = `800 ${px}px ${FONT}`; const w = x.measureText(t).width + borde * 2 + 8, h = px * 1.3 + borde * 2; cv2.width = Math.ceil(w * esc); cv2.height = Math.ceil(h * esc); x.scale(esc, esc); x.font = `800 ${px}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (borde) { x.lineWidth = borde; x.lineJoin = 'round'; x.strokeStyle = 'rgba(6,8,26,.85)'; x.strokeText(t, w / 2, h / 2); } x.fillStyle = col; x.fillText(t, w / 2, h / 2);
    g = { g: cv2, w, h }; letras.set(id, g); return g;
  }
  // ---- fondo ----
  const NEB = [[0.18, 0.25, 620, 0.35], [0.8, 0.2, 560, 0.3], [0.62, 0.78, 700, 0.34], [0.1, 0.85, 480, 0.26], [0.95, 0.7, 460, 0.24]], DUST = Array.from({ length: 90 }, (_, i) => { const r = G.rng(i * 91 + 7); return { x: r() * W, y: r() * H, z: 0.25 + r() * 0.75, p: r() * TAU, v: 4 + r() * 12 }; });
  const gp = new Float32Array(33 * 19 * 2);
  // fondo de luces: es difuso, así que se pinta a 1/8 y se estira
  const low = document.createElement('canvas'); low.width = 200; low.height = 113; const lx = low.getContext('2d', { alpha: false });
  // la capa se parte en 10 x 6 cuadros y solo se pegan los que tienen puntos: casi toda está vacía
  const TX = 10, TY = 6, marca = (hay, X, Y) => { for (const a of [-3, 3]) for (const b of [-3, 3]) hay[clamp((Y + b) / H * TY | 0, 0, TY - 1) * TX + clamp((X + a) / W * TX | 0, 0, TX - 1)] = 1; };
  function pedazos({ g, hay }) { const w = g.width, h = g.height; for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) { if (!hay[j * TX + i]) continue; let n = 1; while (i + n < TX && hay[j * TX + i + n]) n++; const x0 = Math.round(i * w / TX), x1 = Math.round((i + n) * w / TX), y0 = Math.round(j * h / TY), y1 = Math.round((j + 1) * h / TY); c.drawImage(g, x0, y0, x1 - x0, y1 - y0, x0 * W / w, y0 * H / h, (x1 - x0) * W / w, (y1 - y0) * H / h); i += n; } }
  // caminos punteados: cada uno se pinta una sola vez. El que nace va en su propia capa, aparece poco a poco y al final se une a los demás
  const capa = () => { const g = document.createElement('canvas'); return { g, x: g.getContext('2d'), hay: new Uint8Array(TX * TY) }; }, hechos = capa(), nuevo = capa(); let hechosK = '', hechosN = 0, nuevoE = null;
  function puntos({ x, hay }, e) { const a = e.path, n = a.length / 2; x.fillStyle = COL[e.c]; x.beginPath(); let falta = 0; for (let i = 8; i < n + 7; i += 8) { const u = (i - 8) * 2, v = Math.min(i, n - 1) * 2, dx = a[v] - a[u], dy = a[v + 1] - a[u + 1], l = Math.hypot(dx, dy); while (falta <= l && l > 0) { const X = a[u] + dx * falta / l, Y = a[u + 1] + dy * falta / l; marca(hay, X, Y); x.moveTo(X + 2.6, Y); x.arc(X, Y, 2.6, 0, TAU); falta += 17; } falta -= l; } x.fill(); }
  function trails(run, n) {
    const m = S * D.dpr, w = Math.max(1, Math.round(W * m)), h = Math.max(1, Math.round(H * m)), limpia = k => { k.hay.fill(0); k.x.setTransform(1, 0, 0, 1, 0, 0); k.x.clearRect(0, 0, w, h); k.x.setTransform(w / W, 0, 0, h / H, 0, 0); };
    const viejos = [], bebe = []; for (const e of run.echoes) (e.age >= K.BIRTH ? viejos : bebe).push(e);
    clave = ''; // al volver a «Más fluido» los caminos se pintan de nuevo
    const base = w + 'x' + h + ME + (run.nace || (run.nace = ++serie)); let k = base; for (const e of viejos) k += '|' + e.id + ';';
    if (k !== hechosK) {
      const suma = hechosK.startsWith(base) && k.startsWith(hechosK) && hechosN < viejos.length; for (const q of [hechos, nuevo]) if (q.g.width !== w || q.g.height !== h) { q.g.width = w; q.g.height = h; nuevoE = null; }
      if (!suma) { limpia(hechos); hechosN = 0; } for (const e of viejos.slice(hechosN)) puntos(hechos, e); hechosK = k; hechosN = viejos.length;
    }
    const al = Math.max(0.14, 0.5 - n * 0.022), mas = 1 + Math.min(1, (F.fondo + F.rayos + F.color) / 2.5) * 0.8; c.globalAlpha = Math.min(1, al * mas); pedazos(hechos);
    if (bebe.length) { const id = base + bebe.map(e => e.id); if (nuevoE !== id) { nuevoE = id; limpia(nuevo); for (const e of bebe) puntos(nuevo, e); } c.globalAlpha = Math.min(1, al * mas) * Math.min(1, bebe[0].age / K.BIRTH); pedazos(nuevo); }
    c.globalAlpha = 1;
  }
  let serie = 0;
  // «Más fluido»: el camino nuevo se va punteando poco a poco mientras nace el eco, para que ningún cuadro cargue con todo
  const avance = new Map(); let clave = '';
  function puntea(x, e, st, hasta) { const a = e.path, n = a.length / 2; x.fillStyle = COL[e.c]; for (; st.i < n + 7 && st.i < hasta; st.i += 8) { const u = (st.i - 8) * 2, v = Math.min(st.i, n - 1) * 2, dx = a[v] - a[u], dy = a[v + 1] - a[u + 1], l = Math.hypot(dx, dy); while (st.falta <= l && l > 0) { const X = a[u] + dx * st.falta / l, Y = a[u + 1] + dy * st.falta / l; marca(hechos.hay, X, Y); x.fillRect(X - 2.4, Y - 2.4, 4.8, 4.8); st.falta += 17; } st.falta -= l; } }
  function caminos(run, n) {
    const m = S, w = Math.max(1, Math.round(W * m)), h = Math.max(1, Math.round(H * m)), k = w + 'x' + h + ME + (run.nace || (run.nace = ++serie)), x = hechos.x; hechosK = ''; nuevoE = null;
    let limpio = k !== clave; if (!limpio) for (const id of avance.keys()) if (!run.echoes.some(e => e.id === id)) { limpio = true; break; }
    if (limpio) { clave = k; avance.clear(); hechos.hay.fill(0); if (hechos.g.width !== w || hechos.g.height !== h) { hechos.g.width = w; hechos.g.height = h; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(w / W, 0, 0, h / H, 0, 0); }
    for (const e of run.echoes) { let st = avance.get(e.id); if (!st) avance.set(e.id, st = { i: 8, falta: 0 }); const t = e.path.length / 2 + 8; if (st.i < t) puntea(x, e, st, e.age >= K.BIRTH ? t : Math.min(t, 8 + t * e.age / K.BIRTH * 1.2)); }
    c.globalAlpha = Math.min(1, Math.max(0.14, 0.5 - n * 0.022) * (1 + Math.min(1, (F.fondo + F.rayos + F.color) / 2.5) * 0.8)); pedazos(hechos); c.globalAlpha = 1;
  }
  // el camino del eco que te alcanzó: puntos que avanzan
  function fila(e) { const g = bola(COL[e.c]), a = e.path, n = a.length / 2; let falta = (time * 70) % 17; c.globalAlpha = 1; for (let i = 8; i < n + 7; i += 8) { const u = (i - 8) * 2, v = Math.min(i, n - 1) * 2, dx = a[v] - a[u], dy = a[v + 1] - a[u + 1], l = Math.hypot(dx, dy); while (falta <= l && l > 0) { c.drawImage(g, a[u] + dx * falta / l - 4.8, a[u + 1] + dy * falta / l - 4.8, 9.6, 9.6); falta += 17; } falta -= l; } }
  // resplandor de «Más fluido»: un brillo ya hecho detrás de cada cosa que da luz
  function brillos(run, x, y, tn, demo, marco) {
    const g = Math.min(1, 0.5 + F.brillo * 0.38 * calm); c.globalCompositeOperation = 'lighter';
    for (const e of run.echoes) { const col = COL[e.c]; if (e.age < K.BIRTH) { halo(c, e.path[0], e.path[1], 60, col, g * 0.6 * clamp((e.age / K.BIRTH - 0.5) * 2, 0, 1)); continue; } const vivo = !run.over || run.killer === e, R = 60 + Math.min(1.5, F.ecos) * 24 * calm; halo(c, e.dx, e.dy, R, col, g * (vivo ? 0.75 : 0.2)); if (vivo && !run.over && run.freeze <= 0) { G.echoAt(e, Math.max(0, e.dt - 0.1), q); halo(c, q.x, q.y, R * 0.75, col, g * 0.45); } }
    if (!run.over) { const R = 76 + Math.min(1.4, F.yo) * 34 * calm, m = Math.floor(tn * 0.45) * 2; halo(c, x, y, R, ME, g * 0.95); if (tn > 4) halo(c, tail[m], tail[m + 1], R * 0.8, ME, g * 0.55); const l = run.light; if (l) halo(c, l.x, l.y + Math.sin(time * 2.4) * 4, (100 + F.brillo * 40 * calm) * Math.min(1, l.age * 2.6), LIGHT[l.type], g); }
    else if (deadAt && deadT < 0.9) halo(c, deadAt.x, deadAt.y, 120 + 260 * out3(deadT / 0.9), '#ffffff', 0.7 * (1 - deadT / 0.9));
    c.strokeStyle = blend(2); c.lineJoin = 'miter'; for (const [w, a] of [[62, 0.05], [42, 0.08], [26, 0.12], [14, 0.2]]) { c.globalAlpha = a * marco; c.lineWidth = w * (1 + F.marco * 0.35 * calm); c.strokeRect(0, 0, W, H); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // ecualizador: columnas de luz que suben del piso y bajan del techo, detrás de todo
  function barras() {
    const n = 48, w = W / n, b = G.Oido.barras, U = G.fx(), e = U.ef.barras, fuerza = gana(e.cant), luz = medida(tinte(PAL[stage % PAL.length][2])); if (!e.on || G.state.luces === false) return; c.fillStyle = tinte(PAL[stage % PAL.length][2]);
    for (let i = 0; i < n; i++) { const v = U.oye.min + (U.oye.max - U.oye.min) * b[i < n / 2 ? n - 1 - i * 2 : (i - n / 2) * 2]; if (v < 0.02) continue; const y = v * 250 * Math.min(1.6, fuerza); c.globalAlpha = Math.min(0.42, (0.05 + v * 0.2) * Math.min(1.7, fuerza)) * luz * (calm < 1 ? 0.5 : 1); c.fillRect(i * w + 3, H - y, w - 6, y); c.fillRect(i * w + 3, 0, w - 6, y * 0.45); } c.globalAlpha = 1;
  }
  function backdrop(run, beat, px, py) {
    const real = c; { c = lx; c.setTransform(200 / W, 0, 0, 113 / H, 0, 0); c.globalCompositeOperation = 'source-over';
    const g = c.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 960); g.addColorStop(0, blend(1)); g.addColorStop(1, blend(0)); c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    c.globalCompositeOperation = 'lighter';
    const paso = Math.round(giro / 2) * 2; NEB.forEach((n, i) => { const x = n[0] * W + Math.sin(time * 0.11 + i * 2) * 90 - px * 34, y = n[1] * H + Math.cos(time * 0.09 + i) * 60 - py * 26, f = F.fondo * (i % 2 ? 0.8 : 1), a = Math.min(0.8, n[3] * (0.5 + f * 0.95 * calm)), R = n[2] * (1 + f * 0.2 * calm); if (mix < 1) nebula(c, x, y, R, giraA(rgb(PAL[prev][2]), paso), a * (1 - mix) * giraLuz(prev)); nebula(c, x, y, R, giraA(rgb(PAL[stage % PAL.length][2]), paso), a * mix * giraLuz(stage % PAL.length)); });
    rayos(); barras();
    if (dest > 0.004) { c.globalAlpha = dest; c.fillStyle = '#ffffff'; c.fillRect(-40, -40, W + 80, H + 80); c.globalAlpha = 1; } }
    c = real; c.drawImage(low, 0, 0, W, H); c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#ffffff'; for (let i = ligero ? 60 : 0; i < DUST.length; i++) { const d = DUST[i], x = ((d.x * W / 1600 + time * d.v - px * 70 * d.z) % W + W) % W, y = ((d.y - time * d.v * 0.4 - py * 50 * d.z) % H + H) % H; c.globalAlpha = Math.min(1, (0.12 + 0.2 * Math.sin(time * 1.4 + d.p) ** 2 + F.fondo * 0.25 * calm) * d.z); const z = (1.5 + d.z * 2.6) * (1 + F.fondo * 0.35 * calm); c.fillRect(x, y, z, z); }
    for (const b of brasas) { c.globalAlpha = Math.min(0.75, b.l); c.fillStyle = tinte(PAL[stage % PAL.length][2], b.m); const z = b.z * (0.4 + b.l * 0.6); c.fillRect(b.x - z / 2, b.y - z / 2, z, z * 2.2); }
    c.globalAlpha = 1;
    // malla que se hunde bajo cada personaje y ondula con los golpes
    const wells = run && !run.over ? [[run.p.x, run.p.y, -17]] : [];
    if (run) for (const e of run.echoes) if (e.age >= K.BIRTH && wells.length < 14) wells.push([e.dx || 0, e.dy || 0, 9]);
    for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
      const x = i * W / GX, y = j * H / GY, k = (j * (GX + 1) + i) * 2, edge = Math.min(1, Math.min(i, GX - i, j, GY - j) / 2); let dx = 0, dy = 0;
      if (edge) { for (const w of waves) { const ex = x - w.x, ey = y - w.y, d = Math.hypot(ex, ey) || 1, f = d - w.a * 1000, q = Math.exp(-f * f / 9000) * 34 * w.f * Math.max(0, 1 - w.a); dx += ex / d * q; dy += ey / d * q; }
        for (const w of wells) { const ex = x - w[0], ey = y - w[1], d2 = ex * ex + ey * ey; if (d2 > 60000) continue; const d = Math.sqrt(d2) || 1, q = w[2] * Math.exp(-d2 / 13000); dx += ex / d * q; dy += ey / d * q; } }
      gp[k] = x + dx * edge; gp[k + 1] = y + dy * edge;
    }
    c.beginPath();
    for (let j = 1; j < GY; j++) for (let i = 0; i <= GX; i++) { const k = (j * (GX + 1) + i) * 2; i ? c.lineTo(gp[k], gp[k + 1]) : c.moveTo(gp[k], gp[k + 1]); }
    for (let i = 1; i < GX; i++) for (let j = 0; j <= GY; j++) { const k = (j * (GX + 1) + i) * 2; j ? c.lineTo(gp[k], gp[k + 1]) : c.moveTo(gp[k], gp[k + 1]); }
    c.strokeStyle = blend(2); c.globalAlpha = 0.12 + F.malla * 0.17 * calm; c.lineWidth = 1.5 + Math.min(1.2, F.malla) * calm; c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  const q = {}, pts = []; let listo = '', calmaN = 0;
  // «Más fluido»: todo lo que va a aparecer se deja listo al empezar, una cosa por cuadro, para que nada se prepare en pleno golpe
  // la primera vez que se usa la letra gigante tarda: se prepara en el menú, no al tocar Jugar
  D.prepara = () => { numero(0, 0); numero(1, 0); };
  const lista = []; const numero = (n, st) => letra(String(n), 520, PAL[st % PAL.length][2], 0, ligero ? 0.28 : 0.5).g, aviso = (t, z, k) => letra(t, z, k, 9, Math.min(2.5, Math.max(1, S * D.dpr * 1.15))).g;
  G.on('empieza', () => {
    lista.length = 0; if (!ligero || !G.run || G.run.demo) return; for (const n of [0, 1]) lista.push(() => numero(n, 0)); for (const k of [ME, '#ffffff', ...Object.values(LIGHT), ...COL]) lista.push(() => glow(k)); for (const k of COL) lista.push(() => cuerpo(k), () => bola(k)); for (const k in LIGHT) lista.push(() => rayitos(LIGHT[k]), () => bola(LIGHT[k]), () => aviso(NAME[k] || '+1', k === 'normal' ? 44 : 50, LIGHT[k]));
    lista.push(() => aviso('¡CASI!', 38, ME), () => aviso('¡NUEVO RÉCORD!', 92, '#ffe66b'));
  });
  // k = fracción entre el paso anterior y el actual; dt = tiempo real
  D.frame = (run, dt, k) => {
    time += dt; const demo = run && run.demo, p = run.p, x = p.px + (p.x - p.px) * k, y = p.py + (p.y - p.py) * k, beat = Math.min(1.2, F.marco) * calm;
    const st = Math.floor(run.taken / 6); if (st !== stage) { prev = stage % PAL.length; if (st > stage && !demo) { wave(W / 2, H / 2, 1.8); ring(W / 2, H / 2, 900, PAL[st % PAL.length][2], 1.1, 10); } stage = st; mix = 0; }
    mix = Math.min(1, mix + dt * 1.1); intro = Math.min(1, intro + dt * 1.7); kick *= Math.exp(-dt * 6); trauma = Math.max(0, trauma - dt * 1.5); if (run.over) deadT += dt;
    // cámara: entra al empezar, late al tomar una luz y se acerca al choque
    let zoom = (demo ? 1 : 0.9 + 0.1 * out3(intro)) + (kick * 0.012 + F.zoom * 0.016) * calm, cx = W / 2, cy = H / 2;
    if (run.over && deadAt && !demo) { const a = deadT < 0.75 ? out3(deadT / 0.75) : 1 - out3(Math.min(1, (deadT - 0.75) / 0.6)); zoom += 0.42 * a * calm; cx = lerp(cx, deadAt.x, a * 0.7); cy = lerp(cy, deadAt.y, a * 0.7); }
    const sh = trauma * trauma * 30 * calm, sx = Math.sin(time * 71) * sh, sy = Math.cos(time * 83) * sh;
    const cam = (X, m) => { X.setTransform(m, 0, 0, m, 0, 0); X.translate(ox + W * S / 2 + sx, oy + H * S / 2 + sy); X.scale(S * zoom, S * zoom); X.translate(-cx, -cy); };
    const px = (x - W / 2) / W, py = (y - H / 2) / H;
    c.setTransform(D.dpr, 0, 0, D.dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (lista.length) c.drawImage(lista.shift()(), 0, 0, 4, 4); c.fillStyle = blend(0, 0.55); c.fillRect(0, 0, vw, vh);
    cam(c, D.dpr); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const frozen = run.freeze > 0, n = run.echoes.length;
    for (const e of run.echoes) { const tt = e.age >= K.BIRTH && !frozen && !run.over ? e.t + k * K.DT : e.t; e.dt = tt; G.echoAt(e, tt, q); e.dx = q.x; e.dy = q.y; G.echoAt(e, tt + 0.02, q); e.vx = (q.x - e.dx) / 0.02; e.vy = (q.y - e.dy) / 0.02; }
    const show = run.mode !== 'memoria' || run.over, camino = show && (!run.over || demo); backdrop(run, beat, px, py); if (ligero && camino) caminos(run, n);
    if (!demo) { c.save(); c.translate(W / 2 - px * 24, H / 2 + 24 - py * 18); const z = 1 + kick * 0.09 + F.fondo * 0.035 * calm; c.scale(z, z); c.globalAlpha = 0.08 + kick * 0.16 + F.fondo * 0.07; const L = letra(String(run.score), 520, PAL[stage % PAL.length][2], 0, ligero ? 0.28 : 0.5); c.drawImage(L.g, -L.w / 2, -L.h / 2, L.w, L.h); c.restore(); c.globalAlpha = 1; if (ligero && !run.over) { const sig = run.score + 1 + '|' + stage; if (sig !== listo && ++calmaN > 25) { listo = sig; calmaN = 0; const k = Math.floor((run.taken + 1) / 6); lista.push(() => numero(run.score + 1, k), () => numero(run.score + 2, k)); } } }
    // caminos: puntos en reposo y, delante de cada eco, el tramo que viene
    c.lineCap = 'round'; c.lineJoin = 'round'; if (camino && !ligero) trails(run, n);
    if (show) for (const e of run.echoes) {
      if (run.killer === e && ligero) fila(e); else if (run.killer === e) { c.setLineDash([1, 16]); c.globalAlpha = 1; c.lineWidth = 9; c.strokeStyle = COL[e.c]; c.lineDashOffset = -time * 70; c.stroke(pathOf(e)); c.setLineDash([]); }
      if (e.age >= K.BIRTH && !run.over && !frozen) for (let i = 0, m = ligero ? 2 : 5; i < m; i++) { c.globalAlpha = (1 - i / m) * Math.max(0.22, 0.5 - n * 0.015); c.lineWidth = 6 - i * 0.7; c.beginPath(); G.echoAt(e, e.dt + i * 0.09, q); c.moveTo(q.x, q.y); G.echoAt(e, e.dt + i * 0.09 + 0.05, q); c.lineTo(q.x, q.y); G.echoAt(e, e.dt + i * 0.09 + 0.09, q); c.lineTo(q.x, q.y); c.stroke(); }
    }
    c.globalAlpha = 1;
    // estela propia
    if (!run.over && dt > 0) { if (tail.length) { const l = Math.hypot(x - tail[0], y - tail[1]); if (l < 90) recorrido += l; } tail.unshift(x, y); if (tail.length > 320) tail.length = 320; } let tn = 0, acc = 0; for (; tn < tail.length / 2 - 1 && acc < (G.state.estela === 'luz' || demo ? 165 : 205); tn++) { const l = Math.hypot(tail[tn * 2] - tail[tn * 2 + 2], tail[tn * 2 + 1] - tail[tn * 2 + 3]); if (l > 90) break; acc += l; }
    let nearest = 999, nx = 0, ny = 0; for (const e of run.echoes) if (e.age >= K.BIRTH) { const d = Math.hypot(e.dx - x, e.dy - y); if (d < nearest) { nearest = d; nx = e.dx; ny = e.dy; } }
    tense += ((nearest < 130 && !run.over ? 1 - nearest / 130 : 0) - tense) * Math.min(1, dt * 12);

    // lo que emite luz: se pinta nítido en pantalla y otra vez en la capa de resplandor
    const emit = (X, crisp) => {
      X.globalCompositeOperation = crisp ? 'source-over' : 'lighter'; // nítido: conserva su color sobre cualquier fondo
      for (const e of run.echoes) {
        const col = COL[e.c];
        if (e.age < K.BIRTH) { // nace: un destello recorre tu camino hacia atrás y forma el eco donde empezaste
          const a = e.age / K.BIRTH, L = (e.path.length / 2 - 1) * K.DT, b = Math.min(1, a / 0.7), f = 1 - b * b * (3 - 2 * b); pts.length = 0; for (let i = 0; i < 16; i++) { G.echoAt(e, Math.min(L, L * Math.min(1, f + i * 0.02 * Math.min(1, b * 4))), q); pts.push(q.x, q.y); }
          if (b < 1) { ribbon(X, pts, 16, 11, col, 1); X.fillStyle = '#fff'; X.beginPath(); X.arc(pts[0], pts[1], 7, 0, TAU); X.fill(); }
          const g = clamp((a - 0.6) / 0.4, 0, 1); X.strokeStyle = col; X.lineWidth = 4; X.globalAlpha = 0.35 + 0.5 * g; X.beginPath(); X.arc(e.path[0], e.path[1], 44 - 26 * out3(a), time * 5, time * 5 + TAU * a); X.stroke(); X.globalAlpha = 1; continue;
        }
        if (!frozen) { pts.length = 0; const m = run.over && run.killer !== e ? 6 : 12; for (let i = 0; i < m; i++) { G.echoAt(e, Math.max(0, e.dt - i * 0.021), q); pts.push(q.x, q.y); } ribbon(X, pts, m, crisp ? 14 : 14 * (1 + F.ecos * 0.55 * calm), col, run.over && run.killer !== e ? 0.35 : 0.9, true); }
        if (!crisp) { X.fillStyle = col; X.globalAlpha = run.over && run.killer !== e ? 0.2 : 0.8; X.beginPath(); X.arc(e.dx, e.dy, 13 + Math.min(1.5, F.ecos) * 9 * calm, 0, TAU); X.fill(); X.globalAlpha = 1; }
      }
      if (!run.over) { D.estela(X, demo ? 'luz' : G.state.estela, tail, tn, K.R * 0.95 * (crisp ? 1 : 1 + F.yo * 0.3 * calm), crisp, time, recorrido); if (!crisp) { X.fillStyle = ME; X.beginPath(); X.arc(x, y, K.R * (1 + Math.min(1.4, F.yo) * 0.75 * calm), 0, TAU); X.fill(); } }
      if (ligero) X.lineCap = 'butt'; for (const o of parts) { X.globalAlpha = Math.min(1, o.l / o.m * 1.6); X.strokeStyle = o.c; X.lineWidth = o.s * Math.min(1, o.l / o.m + 0.25); X.beginPath(); X.moveTo(o.x, o.y); X.lineTo(o.x - o.vx * 0.032, o.y - o.vy * 0.032 + 0.1); X.stroke(); }
      for (const r of rings) { const a = r.a / r.d; X.globalAlpha = 1 - a; X.strokeStyle = r.c; X.lineWidth = r.w * (1 - a) + 1; X.beginPath(); X.arc(r.x, r.y, r.r * out3(a), 0, TAU); X.stroke(); if (ligero) { X.globalAlpha *= 0.25; X.lineWidth *= 3; X.stroke(); } }
      X.lineCap = 'round'; X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    };
    for (let i = parts.length - 1; i >= 0; i--) { const o = parts[i]; o.l -= dt; if (o.l <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } o.x += o.vx * dt; o.y += o.vy * dt; const f = Math.exp(-dt * 2.6); o.vx *= f; o.vy *= f; if (o.x < 0 || o.x > W) o.vx *= -1; if (o.y < 0 || o.y > H) o.vy *= -1; }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].a += dt; if (rings[i].a >= rings[i].d) rings.splice(i, 1); }
    c.lineCap = 'round'; emit(c, true); c.restore();
    const acc3 = blend(2), per = 2 * (W + H), fr = demo ? 1 : out3(intro), frame = (X, w, a) => { X.globalAlpha = a; X.strokeStyle = acc3; X.lineWidth = w; X.lineJoin = 'round'; if (fr < 1) X.setLineDash([per * fr, per]); X.strokeRect(0, 0, W, H); X.setLineDash([]); X.globalAlpha = 1; };
    // resplandor: la capa de luz baja de tamaño, se difumina al volver a subir y se suma
    if (ligero) brillos(run, x, y, tn, demo, Math.min(1, 0.4 + beat * 0.3 + F.marco * 0.4 * calm) * fr); else { const [A, B, C2, E] = layers; A.x.setTransform(1, 0, 0, 1, 0, 0); A.x.globalCompositeOperation = 'source-over'; A.x.clearRect(0, 0, A.g.width, A.g.height); cam(A.x, 1 / A.n); A.x.lineCap = 'round'; emit(A.x, false); if (run.light && !run.over) lightDraw(A.x, run.light, false); frame(A.x, 9 + F.marco * 12 * calm, Math.min(1, 0.4 + beat * 0.3 + F.marco * 0.4 * calm));
    const down = (a, b) => { b.x.globalCompositeOperation = 'copy'; b.x.drawImage(a.g, 0, 0, b.g.width, b.g.height); }; down(A, B); down(B, C2); down(C2, E);
    const up = (a, b, al) => { b.x.globalCompositeOperation = 'lighter'; b.x.globalAlpha = al; b.x.drawImage(a.g, 0, 0, b.g.width, b.g.height); b.x.globalAlpha = 1; }; up(E, C2, 0.9); up(C2, B, 0.8);
    c.setTransform(D.dpr, 0, 0, D.dpr, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, 0.5 + F.brillo * 0.38 * calm); c.drawImage(B.g, 0, 0, vw, vh); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    cam(c, D.dpr); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.lineCap = 'round';
    if (run.light && !run.over) lightDraw(c, run.light, true);
    // ecos con cara
    for (const e of run.echoes) {
      const col = COL[e.c], kill = run.killer === e, born = clamp((e.age - 0.6) / 0.4, 0, 1); if (!born) continue; const r = 15.5 * back(born), dx = x - e.dx, dy = y - e.dy, d = Math.hypot(dx, dy) || 1, close = d < 210 && !run.over;
      e.look = lerp(e.look || 0, close || kill ? 1 : 0, Math.min(1, dt * 9)); const sp = Math.hypot(e.vx, e.vy) || 1, bx = sp > 20 ? e.vx / sp : 0, by = sp > 20 ? e.vy / sp : 0;
      if (run.over && !kill && !demo) c.globalAlpha = 0.32; else if (born < 1) c.globalAlpha = born;
      D.player(e.dx, e.dy, kill ? r * (1 + 0.12 * Math.sin(time * 10)) : r, 'orbe', time + e.id, frozen || born < 1 || run.over ? 0 : e.vx, frozen || born < 1 || run.over ? 0 : e.vy, c, { simple: ligero, col: frozen ? '#a9d9ee' : col, eyes: frozen ? 'susto' : e.look > 0.5 ? 'furia' : 'normal', lx: lerp(bx, dx / d, e.look), ly: lerp(by, dy / d, e.look), blink: !frozen && (time * 0.7 + e.id * 1.37) % 3 < 0.09 });
      if (frozen) { const left = run.freeze < 0.7 ? Math.sin(time * 40) * 2 : 0; c.save(); c.translate(e.dx + left, e.dy); c.rotate(e.id); c.fillStyle = 'rgba(190,240,255,.4)'; c.strokeStyle = '#d6f6ff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 25, Math.sin(i * TAU / 6) * 25); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      c.globalAlpha = 1;
    }
    if (!run.over) {
      const l = run.light, dx = tense > 0.2 ? nx - x : l.x - x, dy = tense > 0.2 ? ny - y : l.y - y, d = Math.hypot(dx, dy) || 1;
      D.player(x, y, K.R * (demo ? 1 : back(Math.min(1, intro * 1.4))), demo ? 'orbe' : G.state.skin, time, p.vx, p.vy, c, { lx: dx / d * 0.9, ly: dy / d * 0.9, eyes: tense > 0.35 ? 'susto' : time < alegre ? 'feliz' : 'normal', blink: time > alegre && time % 3.4 < 0.1 || (time + 0.25) % 6.8 < 0.09 });
      // chispas al rozar la pared
      const hitW = (p.x <= K.R + 0.1 || p.x >= W - K.R - 0.1 || p.y <= K.R + 0.1 || p.y >= H - K.R - 0.1); if (hitW && Math.hypot(p.vx, p.vy) > 180 && Math.random() < dt * 40) burst(clamp(x + (p.x < 40 ? -K.R : p.x > W - 40 ? K.R : 0), 2, W - 2), clamp(y + (p.y < 40 ? -K.R : p.y > H - 40 ? K.R : 0), 2, H - 2), ME, 2, 160, 0.4, 4); if (hitW && !run.wasW) walls.push({ x, y, a: 0 }); run.wasW = hitW;
    } else tail.length = 0;
    for (let i = shards.length - 1; i >= 0; i--) { const s = shards[i]; s.l -= dt; if (s.l <= 0) { shards.splice(i, 1); continue; } const f = Math.exp(-dt * 1.6); s.vx *= f; s.vy *= f; s.x = clamp(s.x + s.vx * dt, 4, W - 4); s.y = clamp(s.y + s.vy * dt, 4, H - 4); s.r += s.w * dt; c.save(); c.translate(s.x, s.y); c.rotate(s.r); c.globalAlpha = Math.min(1, s.l); c.fillStyle = s.k; c.beginPath(); c.moveTo(s.z, 0); c.lineTo(-s.z * 0.7, s.z * 0.65); c.lineTo(-s.z * 0.35, -s.z * 0.8); c.closePath(); c.fill(); c.restore(); }
    if (frozen) { c.fillStyle = '#9fe9ff'; c.globalAlpha = 0.07 * Math.min(1, run.freeze * 2); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    // peligro: el borde se tiñe cuando un eco está encima
    if (tense > 0.05 && !demo) { c.globalCompositeOperation = 'lighter'; halo(c, nx, ny, 170, '#ff3b5c', tense * 0.4); c.globalCompositeOperation = 'source-over'; }
    if (flash > 0.01) { c.globalAlpha = Math.min(0.45, flash) * calm; c.fillStyle = flashC; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } flash *= Math.exp(-dt * 8);
    c.restore();
    // marco: se dibuja solo al empezar y late con la música
    frame(c, 4 + beat * 4 + F.marco * 2.5 * calm, 1); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.globalAlpha = fr; c.beginPath(); for (const [X, Y, a, b] of [[0, 0, 1, 1], [W, 0, -1, 1], [W, H, -1, -1], [0, H, 1, -1]]) { c.moveTo(X + a * 46, Y); c.lineTo(X, Y); c.lineTo(X, Y + b * 46); } c.stroke(); c.globalAlpha = 1;
    for (let i = walls.length - 1; i >= 0; i--) { const w = walls[i]; w.a += dt * 2.4; if (w.a >= 1) { walls.splice(i, 1); continue; } const v = w.x < 40 || w.x > W - 40, L = 40 + 200 * out3(w.a), X = w.x < 40 ? 0 : W, Y = w.y < 40 ? 0 : H; c.globalAlpha = 1 - w.a; c.strokeStyle = ME; c.lineWidth = 9 * (1 - w.a) + 2; c.beginPath(); if (v) { c.moveTo(X, clamp(w.y - L, 0, H)); c.lineTo(X, clamp(w.y + L, 0, H)); } else { c.moveTo(clamp(w.x - L, 0, W), Y); c.lineTo(clamp(w.x + L, 0, W), Y); } c.stroke(); c.globalAlpha = 1; }

    cam(c, D.dpr); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.a += dt; const a = t.a / t.d; if (a >= 1) { texts.splice(i, 1); continue; } if (demo) continue; const L = letra(t.s, t.z, t.c, 9, Math.min(2.5, Math.max(1, S * D.dpr * 1.15))), w = L.w / 2, z = back(Math.min(1, t.a / 0.22)); c.save(); c.translate(clamp(t.x, w, W - w), Math.max(44, t.y - out3(a) * 46)); c.scale(z, z); c.rotate((1 - Math.min(1, t.a / 0.22)) * -0.15); c.globalAlpha = a > 0.65 ? (1 - a) / 0.35 : 1; c.drawImage(L.g, -L.w / 2, -L.h / 2, L.w, L.h); c.restore(); } c.globalAlpha = 1;
  };
})();
