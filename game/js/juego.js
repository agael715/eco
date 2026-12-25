// Reglas de Eco, sin dibujo ni sonido. Todo corre a paso fijo para que cada eco repita exactamente tu camino.
(function () {
  const G = window.G;
  const HZ = 120, DT = 1 / HZ, H = 900; let W = 1600; // el celular usa un campo un poco más ancho (menos en el Reto, que es igual para todos)
  const K = G.K = {
    HZ, DT, W, H, R: 17, SPEED: 480, ACCEL: 13, HIT: 26, NEAR: 58, LIGHT_R: 26, BIRTH: 1,
    LIGHT_MIN_D: 520, TIME0: 8, TIME_MIN: 5, TIME_STEP: 0.12, FREEZE: 2.6, NEAR_BONUS: 0.5,
  };
  const subs = {};
  G.on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  G.emit = (n, d) => { for (const f of subs[n] || []) f(d || {}); };
  G.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- efectos que siguen la música ----
  // Cada efecto: [encendido, cantidad 0 a 1, a qué responde]. Los estilos son combinaciones listas; «mio» es la del jugador.
  const FX = G.FX = ['fondo', 'color', 'barras', 'rayos', 'malla', 'chispas', 'marco', 'brillo', 'yo', 'ecos', 'zoom', 'destello'], CANAL = G.CANALES = ['bombo', 'bajo', 'voz', 'plat', 'todo'], OYE = ['sens', 'sube', 'dura', 'min', 'max'];
  const arma = (oye, ef) => { const r = { oye: {}, ef: {} }; OYE.forEach((k, i) => { r.oye[k] = oye[i]; }); for (const k of FX) { const e = ef[k] || [0, 0.5, k === 'color' ? 'todo' : 'bombo']; r.ef[k] = { on: !!e[0], cant: e[1], src: e[2] }; } return r; };
  G.ESTILOS = {
    apagado: arma([0.6, 0.8, 0.3, 0, 1], {}),
    fondo: arma([0.6, 0.12, 0.9, 0, 1], { fondo: [1, 0.8, 'todo'], color: [1, 0.35, 'todo'] }),
    suave: arma([0.6, 0.4, 0.6, 0, 1], { fondo: [1, 0.5, 'todo'], barras: [1, 0.45, 'todo'], brillo: [1, 0.4, 'bajo'], marco: [1, 0.3, 'bajo'], yo: [1, 0.35, 'bajo'] }),
    normal: arma([0.6, 0.8, 0.3, 0, 1], { fondo: [1, 0.6, 'bajo'], barras: [1, 0.6, 'bajo'], malla: [1, 0.6, 'bombo'], marco: [1, 0.6, 'bajo'], brillo: [1, 0.6, 'bombo'], yo: [1, 0.6, 'bajo'], ecos: [1, 0.6, 'bajo'], zoom: [1, 0.6, 'bombo'] }),
    fiesta: arma([0.7, 0.9, 0.3, 0, 1], { fondo: [1, 0.8, 'bombo'], color: [1, 0.5, 'voz'], barras: [1, 0.8, 'todo'], rayos: [1, 0.6, 'bombo'], malla: [1, 0.8, 'bombo'], chispas: [1, 0.6, 'bombo'], marco: [1, 0.8, 'bombo'], brillo: [1, 0.75, 'bombo'], yo: [1, 0.8, 'bombo'], ecos: [1, 0.7, 'bombo'], zoom: [1, 0.8, 'bombo'] }),
    espectaculo: arma([0.8, 1, 0.25, 0, 1], { fondo: [1, 1, 'bombo'], color: [1, 1, 'todo'], barras: [1, 1, 'todo'], rayos: [1, 1, 'bajo'], malla: [1, 1, 'bombo'], chispas: [1, 1, 'bombo'], marco: [1, 1, 'bombo'], brillo: [1, 1, 'bombo'], yo: [1, 1, 'bajo'], ecos: [1, 1, 'bombo'], zoom: [1, 1, 'bombo'] }),
  };
  G.copiaFx = o => JSON.parse(JSON.stringify(o));
  G.fx = () => { const f = G.state.fx; return f.estilo === 'mio' ? f.mio : G.ESTILOS[f.estilo]; };
  const num = (v, d) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);
  function sanaUno(o) { const r = G.copiaFx(G.ESTILOS.normal); if (!o || typeof o !== 'object') return r; for (const k of OYE) r.oye[k] = num(o.oye && o.oye[k], r.oye[k]); if (r.oye.min > r.oye.max) { r.oye.min = 0; r.oye.max = 1; } for (const k of FX) { const e = o.ef && o.ef[k]; if (e) r.ef[k] = { on: !!e.on, cant: num(e.cant, r.ef[k].cant), src: CANAL.includes(e.src) ? e.src : r.ef[k].src }; } return r; }
  function sanaFx(f, s) {
    if (f && typeof f === 'object') return { estilo: f.estilo === 'mio' && f.mio || G.ESTILOS[f.estilo] ? f.estilo : 'normal', mio: f.mio ? sanaUno(f.mio) : null, antes: f.antes ? sanaUno(f.antes) : null };
    // partida de una versión anterior: se conserva lo que el jugador ya había ajustado
    let mio = null; const e = num(s.efecto, 0.6), rc = num(s.reac, 0.6);
    if (e !== 0.6 || rc !== 0.6 || s.foco === 'todo') { mio = G.copiaFx(G.ESTILOS.normal); for (const k of FX) if (mio.ef[k].on) { mio.ef[k].cant = e; if (s.foco === 'todo') mio.ef[k].src = 'todo'; } Object.assign(mio.oye, { sens: rc, sube: 0.5 + rc * 0.5, dura: 0.54 - rc * 0.4 }); }
    return { estilo: s.luces === false ? 'apagado' : mio ? 'mio' : 'normal', mio, antes: null };
  }

  // ---- partida guardada ----
  const KEY = 'eco_save_v1';
  G.today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const fresh = () => ({ eco: 1, lastSeen: 0, best: { clasico: 0, memoria: 0 }, daily: { day: 0, best: 0, tries: 0, t: 0, enviado: 0 }, apodo: '', id: '', games: 0, lights: 0, nears: 0, skin: 'orbe', color: '#5fe0ff', estela: 'luz', seen: ['orbe'], music: 0.6, sfx: 0.8, mode: 'clasico', luces: true, foco: 'bajo', efecto: 0.6, reac: 0.6, fx: null, nube: null, joy: { lado: 'izq', forma: 'fijo', tam: 0.5, trans: 0.35, sens: 0.6 }, vibra: true, graf: 'fluido', grafN: 0 });
  G.load = () => {
    const s = fresh();
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) for (const k in s) if (o[k] !== undefined) s[k] = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? Object.assign(s[k], o[k]) : o[k]; } catch (e) { console.warn('partida ilegible', e); }
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = '#5fe0ff';
    { const j = s.joy; if (j.lado !== 'der') j.lado = 'izq'; if (j.forma !== 'libre') j.forma = 'fijo'; j.tam = num(j.tam, 0.5); j.trans = num(j.trans, 0.35); j.sens = num(j.sens, 0.6); s.graf60 = s.graf60 === true; if (s.graf !== 'bonito') s.graf = 'fluido'; if (![0, 1, 2, 3].includes(s.grafN)) s.grafN = 0; }
    s.fx = sanaFx(s.fx, s); s.luces = s.fx.estilo !== 'apagado';
    G.state = s; if (!G.tieneEstela(s.estela)) s.estela = 'luz'; dayCheck();
  };
  function dayCheck() { const d = G.today(); if (G.state.daily.day !== d) G.state.daily = { day: d, best: 0, tries: 0, t: 0, enviado: 0 }; }
  G.save = () => { G.state.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(G.state)); } catch (e) { console.warn(e); } };
  G.bestOf = mode => (mode === 'diario' ? (dayCheck(), G.state.daily.best) : G.state.best[mode]);

  // Aspectos: se ganan con récords, no se compran.
  const top = s => Math.max(s.best.clasico, s.best.memoria);
  // Se ganan jugando, nunca se compran: val = lo que llevas, need = lo que hace falta
  G.SKINS = [
    { id: 'orbe', name: 'Orbe', how: '', need: 0, val: () => 0 },
    { id: 'anillo', name: 'Anillo', how: 'récord de 5 luces', need: 5, val: s => top(s) },
    { id: 'gato', name: 'Gato', how: 'juega 10 partidas', need: 10, val: s => s.games },
    { id: 'cubo', name: 'Cubo', how: 'récord de 10 luces', need: 10, val: s => top(s) },
    { id: 'bala', name: 'Bala', how: '25 casi-choques en total', need: 25, val: s => s.nears },
    { id: 'rana', name: 'Rana', how: 'juega 20 partidas', need: 20, val: s => s.games },
    { id: 'ojo', name: 'Ojo', how: '8 luces en Memoria', need: 8, val: s => s.best.memoria },
    { id: 'flor', name: 'Flor', how: 'toma 100 luces en total', need: 100, val: s => s.lights },
    { id: 'nube', name: 'Nube', how: 'récord de 12 luces', need: 12, val: s => top(s) },
    { id: 'cometa', name: 'Cometa', how: '50 casi-choques en total', need: 50, val: s => s.nears },
    { id: 'hongo', name: 'Hongo', how: 'toma 200 luces en total', need: 200, val: s => s.lights },
    { id: 'robot', name: 'Robot', how: '10 luces en un Reto del día', need: 10, val: s => s.daily.best },
    { id: 'estrella', name: 'Estrella', how: 'récord de 16 luces', need: 16, val: s => top(s) },
    { id: 'pez', name: 'Pez', how: 'juega 40 partidas', need: 40, val: s => s.games },
    { id: 'pulpo', name: 'Pulpo', how: '100 casi-choques en total', need: 100, val: s => s.nears },
    { id: 'ovni', name: 'Ovni', how: '14 luces en un Reto del día', need: 14, val: s => s.daily.best },
    { id: 'fantasma', name: 'Fantasma', how: '13 luces en Memoria', need: 13, val: s => s.best.memoria },
    { id: 'planeta', name: 'Planeta', how: 'toma 400 luces en total', need: 400, val: s => s.lights },
    { id: 'gema', name: 'Gema', how: 'récord de 20 luces', need: 20, val: s => top(s) },
    { id: 'ninja', name: 'Ninja', how: '150 casi-choques en total', need: 150, val: s => s.nears },
    { id: 'calavera', name: 'Calavera', how: 'juega 80 partidas', need: 80, val: s => s.games },
    { id: 'corona', name: 'Corona', how: 'récord de 25 luces', need: 25, val: s => top(s) },
    { id: 'llama', name: 'Llama', how: '20 luces en Memoria', need: 20, val: s => s.best.memoria },
    { id: 'dragon', name: 'Dragón', how: 'récord de 28 luces', need: 28, val: s => top(s) },
    { id: 'astronauta', name: 'Astronauta', how: 'récord de 32 luces', need: 32, val: s => top(s) },
    { id: 'sol', name: 'Sol', how: 'récord de 40 luces', need: 40, val: s => top(s) },
  ];
  G.ESTELAS = [
    { id: 'luz', name: 'Luz', how: '', need: 0, val: () => 0 },
    { id: 'burbujas', name: 'Burbujas', how: '', need: 0, val: () => 0 },
    { id: 'pixeles', name: 'Pixeles', how: '', need: 0, val: () => 0 },
    { id: 'rayo', name: 'Rayo', how: 'juega 20 partidas', need: 20, val: s => s.games },
    { id: 'estrellas', name: 'Estrellas', how: '40 casi-choques en total', need: 40, val: s => s.nears },
    { id: 'fuego', name: 'Fuego', how: 'récord de 12 luces', need: 12, val: s => top(s) },
    { id: 'arcoiris', name: 'Arcoíris', how: 'toma 250 luces en total', need: 250, val: s => s.lights },
    { id: 'corazones', name: 'Corazones', how: 'juega 60 partidas', need: 60, val: s => s.games },
    { id: 'notas', name: 'Notas', how: 'toma 500 luces en total', need: 500, val: s => s.lights },
    { id: 'helice', name: 'Hélice', how: 'récord de 20 luces', need: 20, val: s => top(s) },
  ];
  G.tieneEstela = id => { const e = G.ESTELAS.find(k => k.id === id); return !!e && e.val(G.state) >= e.need; };
  // Marca como ganadas las que ya cumplen y devuelve las nuevas
  // mientras se arrastra una barra se guarda al terminar, no en cada movimiento
  let luego = 0; G.guarda = () => { clearTimeout(luego); luego = setTimeout(ya, 400); }; const ya = () => { if (luego) { clearTimeout(luego); luego = 0; G.save(); } };
  addEventListener('change', ya); addEventListener('pagehide', ya); document.addEventListener('visibilitychange', () => { if (document.hidden) ya(); });
  G.unlock = () => { const S = G.state, n = G.SKINS.filter(k => k.val(S) >= k.need && !S.seen.includes(k.id)); for (const k of n) S.seen.push(k.id); return n; };

  // ---- ecos ----
  // Posición de un eco en su tiempo t: va por tu camino y vuelve.
  G.echoAt = (e, t, out) => {
    const n = e.path.length / 2 - 1, L = n * DT; out = out || {};
    let m = t <= 0 ? 0 : t % (2 * L); if (m > L) m = 2 * L - m;
    const f = m * HZ, i = Math.min(n - 1, Math.floor(f)), k = f - i, p = e.path;
    out.x = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * k; out.y = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * k;
    return out;
  };

  function newLight(run) {
    const p = run.p, r = run.rng; let best = null, bd = -1;
    for (let i = 0; i < 40; i++) {
      const x = 90 + r() * (W - 180), y = 90 + r() * (H - 180), d = hyp(x - p.x, y - p.y);
      const near = Math.min(...run.spots.slice(-5).map(s => hyp(x - s.x, y - s.y)), 999);
      const q = Math.min(d / K.LIGHT_MIN_D, 1) + Math.min(near / 170, 1);
      if (q > bd) { bd = q; best = { x, y }; if (q >= 2) break; }
    }
    const u = r(), v = r(); let type = 'normal';
    if (run.score >= 4 && u < 0.26) type = v < 0.36 ? 'hielo' : v < 0.7 || run.echoes.length < 5 ? 'doble' : 'olvido';
    const time = Math.max(K.TIME_MIN, K.TIME0 - K.TIME_STEP * run.taken);
    run.light = { x: best.x, y: best.y, type, t: time, max: time, age: 0 };
    run.spots.push(best); G.emit('luz', run.light);
  }

  G.start = (mode, demo) => {
    dayCheck(); const ancho = mode === 'diario' || !G.ancho ? 1600 : G.ancho(); if (ancho !== W) { W = K.W = ancho; G.emit('campo'); }
    const seed = mode === 'diario' ? G.today() * 7 + 13 : (Math.random() * 4294967296) >>> 0;
    const run = { mode, dia: G.today(), demo: !!demo, rng: G.rng(seed), t: 0, p: { x: W / 2, y: H / 2, vx: 0, vy: 0, px: W / 2, py: H / 2 }, rec: [W / 2, H / 2], echoes: [], born: 0, spots: [{ x: W / 2, y: H / 2 }],
      score: 0, taken: 0, nears: 0, freeze: 0, over: false, killer: null, best0: demo ? 0 : G.bestOf(mode), record: false };
    G.run = run; newLight(run); { const l = run.light, d = hyp(l.x - W / 2, l.y - H / 2) || 1; run.hx = (l.x - W / 2) / d; run.hy = (l.y - H / 2) / d; }
    if (!demo) { run.antes = G.ESTELAS.filter(k => G.tieneEstela(k.id)); G.state.games++; if (mode === 'diario') G.state.daily.tries++; G.save(); G.emit('empieza', run); }
    return run;
  };

  function birth(run, silent) {
    const e = { id: ++run.born, path: new Float32Array(run.rec), t: 0, age: 0, near: false, minD: 999, dir: 1, c: (run.born - 1) % 8 };
    if (e.path.length < 4) return;
    run.echoes.push(e); run.rec = [run.p.x, run.p.y];
    G.emit('nace', { e, silent });
  }

  function take(run) {
    const l = run.light, pts = l.type === 'doble' ? 2 : 1;
    run.score += pts; run.taken++;
    if (l.type === 'hielo') run.freeze = K.FREEZE;
    if (l.type === 'olvido') { const old = run.echoes.shift(); if (old) G.emit('olvida', { e: old }); }
    G.emit('toma', { x: l.x, y: l.y, type: l.type, pts, score: run.score });
    if (!run.demo && !run.record && run.best0 > 0 && run.score > run.best0) { run.record = true; G.emit('record', { score: run.score }); }
    birth(run); newLight(run);
  }

  function die(run, e) {
    run.over = true; run.killer = e;
    if (!run.demo) {
      const S = G.state, m = run.mode, antes = run.antes || []; S.lights += run.taken; S.nears += run.nears;
      run.newBest = run.score > run.best0;
      if (m === 'diario') { G.bestOf(m); if (run.dia === S.daily.day && run.score > S.daily.best) { S.daily.best = run.score; S.daily.t = Math.round(run.t * 10) / 10; } } else S.best[m] = Math.max(S.best[m], run.score);
      run.unlocked = G.unlock(); run.estelas = G.ESTELAS.filter(k => G.tieneEstela(k.id) && !antes.includes(k));
      G.save();
    }
    G.emit('muere', { run, e });
  }

  // La bolita nunca se detiene: sin teclas sigue su último rumbo, y contra una pared se desliza por ella.
  const go = { x: 0, y: 0 };
  function rumbo(run, dir) {
    const p = run.p, l = hyp(dir.x, dir.y); let x = run.hx, y = run.hy; if (l > 0.01) { x = run.hx = dir.x / l; y = run.hy = dir.y / l; }
    const pega = (a, b) => (a < -1e-6 && p.x <= K.R) || (a > 1e-6 && p.x >= W - K.R) ? 1 : (b < -1e-6 && p.y <= K.R) || (b > 1e-6 && p.y >= H - K.R) ? 2 : 0;
    const lejosX = p.x > W / 2 ? -1 : 1, lejosY = p.y > H / 2 ? -1 : 1, z = run.pared;
    if (z && x * z.x + y * z.y > 0.9) { // sigue pegado: recorre la pared y da vuelta en las esquinas
      if (z.my === 0 && pega(z.mx, 0)) { z.mx = 0; z.my = lejosY; } else if (z.mx === 0 && pega(0, z.my)) { z.my = 0; z.mx = lejosX; }
      go.x = z.mx; go.y = z.my; return go;
    }
    run.pared = null; const ix = pega(x, 0), iy = pega(0, y);
    if (ix || iy) {
      const lado = (c, v, lejos) => (Math.abs(c) > 0.15 ? Math.sign(c) : Math.abs(v) > 20 ? Math.sign(v) : lejos); let mx = 0, my = 0;
      if (ix && iy) { if (Math.abs(p.vx) > Math.abs(p.vy)) my = lejosY; else mx = lejosX; } else if (ix) my = lado(y, p.vy, lejosY); else mx = lado(x, p.vx, lejosX);
      run.pared = { x, y, mx, my }; go.x = mx; go.y = my; return go;
    }
    go.x = x; go.y = y; return go;
  }

  // Con el ratón: va derecho al cursor y, al llegar, le da vueltas.
  G.hacia = (p, tx, ty) => {
    const m = K.R + 42, dx = clamp(tx, m, W - m) - p.x, dy = clamp(ty, m, H - m) - p.y, l = hyp(dx, dy) || 1, x = dx / l, y = dy / l; if (l > 70) return { x, y };
    const f = clamp((l - 38) / 26, -1, 1), s = p.vx * y - p.vy * x < 0 ? -1 : 1, a = x * f + y * s, b = y * f - x * s, k = hyp(a, b) || 1; return { x: a / k, y: b / k };
  };

  const q = {};
  // dir = {x,y}: hacia dónde quieres ir; {0,0} si no tocas nada
  G.step = (run, dir) => {
    if (run.over) return;
    const p = run.p, a = Math.min(1, K.ACCEL * DT); dir = rumbo(run, dir);
    run.t += DT; p.px = p.x; p.py = p.y;
    p.vx += (dir.x * K.SPEED - p.vx) * a; p.vy += (dir.y * K.SPEED - p.vy) * a;
    p.x = clamp(p.x + p.vx * DT, K.R, W - K.R); p.y = clamp(p.y + p.vy * DT, K.R, H - K.R);
    run.rec.push(p.x, p.y);
    if (run.freeze > 0) { run.freeze -= DT; if (run.freeze <= 0) G.emit('deshiela'); }
    for (const e of run.echoes) {
      e.age += DT;
      if (e.age < K.BIRTH) continue;
      if (run.freeze <= 0) {
        e.t += DT;
        const L = (e.path.length / 2 - 1) * DT, d = Math.floor(e.t / L) % 2 ? -1 : 1;
        if (d !== e.dir) { e.dir = d; G.emit('gira', { e }); }
      }
      G.echoAt(e, e.t, q); const d = hyp(q.x - p.x, q.y - p.y);
      if (d < K.HIT) { die(run, e); return; }
      if (d < K.NEAR) { e.near = true; } else if (e.near && d > K.NEAR + 22) {
        e.near = false; run.nears++; run.light.t = Math.min(run.light.max, run.light.t + K.NEAR_BONUS); G.emit('casi', { x: p.x, y: p.y, n: run.nears });
      }
    }
    const l = run.light; l.age += DT; l.t -= DT;
    if (hyp(l.x - p.x, l.y - p.y) < K.LIGHT_R + K.R) take(run);
    else if (l.t <= 0) { G.emit('apaga', { x: l.x, y: l.y }); run.taken++; birth(run, true); newLight(run); }
  };

  // Jugador automático: para la portada y para las pruebas.
  G.bot = (run, skill) => {
    const p = run.p, l = run.light, look = [0.08, 0.18, 0.3, 0.45, 0.62, 0.8]; let best = { x: 0, y: 0 }, bs = -1e9;
    for (let i = 0; i <= 20; i++) {
      const an = i / 20 * Math.PI * 2, dx = i === 20 ? 0 : Math.cos(an), dy = i === 20 ? 0 : Math.sin(an); let s = 0;
      for (const t of look) {
        const x = clamp(p.x + dx * K.SPEED * t, K.R, W - K.R), y = clamp(p.y + dy * K.SPEED * t, K.R, H - K.R);
        for (const e of run.echoes) {
          if (e.age + t < K.BIRTH) continue;
          G.echoAt(e, run.freeze > t ? e.t : e.t + t, q); const d = hyp(q.x - x, q.y - y);
          if (d < 85) s -= (85 - d) * (1.4 - t) * (d < 44 ? 9 : 1) * skill;
        }
      }
      const f = Math.min(0.4, hyp(l.x - p.x, l.y - p.y) / K.SPEED);
      s -= hyp(l.x - p.x - dx * K.SPEED * f, l.y - p.y - dy * K.SPEED * f) * 0.5;
      if (s > bs) { bs = s; best = { x: dx, y: dy }; }
    }
    return best;
  };
})();
