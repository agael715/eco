// Pantallas, controles y bucle principal.
(function () {
  const G = window.G, K = G.K, $ = id => document.getElementById(id), D = G.Draw;
  const MODES = { clasico: ['Clásico', 'Ves el camino que repite cada eco'], memoria: ['Memoria', 'Los caminos no se ven: recuérdalos'], diario: ['Reto del día', 'Hoy todos reciben las mismas luces'] };
  const keys = {}; let mouse = null, acc = 0, last = 0, overT = 0, demoT = 0, hint = '', slow = 0, botDir = { x: 0, y: 0 }, botN = 0;
  G.paused = false;

  function show(id) { for (const s of document.querySelectorAll('.pant')) s.classList.toggle('ver', s.id === id); G.sceneName = id || 'juego'; $('hud').classList.toggle('ver', !id || id === 'pausa' || (id === 'musica' && G.paused)); document.body.classList.toggle('jugando', !id); }
  let avisoT = 0; function aviso(t) { let a = $('aviso'); if (!a) { a = document.createElement('div'); a.id = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); } a.textContent = t; a.classList.add('ver'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('ver'), 3200); }
  function luces() { const si = G.state.luces !== false; document.querySelectorAll('.oido[data-a=luces]').forEach(b => { b.setAttribute('aria-pressed', si); b.innerHTML = '<i></i>Luces con la música de tu PC'; b.title = 'Las luces siguen lo que suene en tu computadora, por ejemplo Spotify. No se graba nada.'; }); for (const q of ['focos']) $(q).classList.toggle('no', !si); document.querySelector('.lum').classList.toggle('no', !si); if (si) G.Oido.enciende(); else G.Oido.apaga(); }
  // panel de luces: se abre desde el menú o la pausa y regresa a donde estaba
  let vuelve = 'titulo', bandaT = 0; const NIVEL = (v, t) => t[Math.min(t.length - 1, Math.max(0, Math.floor(v * t.length - 0.01)))];
  function musica() { if (G.sceneName !== 'musica') vuelve = G.sceneName; show('musica'); ajustes(); }
  function ajustes() { const S = G.state; document.querySelectorAll('.foco').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === S.foco)); $('v-efe').value = S.efecto * 100; $('v-rea').value = S.reac * 100; $('o-efe').textContent = S.efecto === 0 ? 'Nada' : NIVEL(S.efecto, ['Poquito', 'Suave', 'Normal', 'Fuerte', 'Máximo']); $('o-rea').textContent = NIVEL(S.reac, ['Tranquila', 'Suave', 'Normal', 'Rápida', 'Al instante']); estado(); }
  function estado() { const O = G.Oido, t = G.state.luces === false ? 'Apagado: las luces no siguen la música' : O.estado === 'no' ? 'No se pudo oír el audio de esta computadora' : O.oye ? 'Oyendo tu computadora' : 'No se oye nada. Pon una canción en Spotify o donde quieras'; if ($('mu-e').textContent !== t) $('mu-e').textContent = t; }
  G.on('musica', d => { if (d.si) aviso('Tu música mueve las luces'); });
  // color del personaje: diez listos o cualquiera con la barra
  const COLORES = [['#5fe0ff', 'Celeste'], ['#5f8dff', 'Azul'], ['#b07bff', 'Morado'], ['#ff6bd6', 'Magenta'], ['#ff5f8f', 'Rosa'], ['#ff5a4d', 'Rojo'], ['#ff9a3c', 'Naranja'], ['#f2d14b', 'Amarillo'], ['#59e08a', 'Verde'], ['#eef1ff', 'Blanco']];
  const deTono = h => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.67 - 0.33 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  function color(c, barra) { G.state.color = c; D.color(c); G.save(); document.querySelectorAll('.col').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c)); const h = D.tono(c); if (!barra && h != null) $('v-col').value = h; $('v-col').style.setProperty('--c', c); if (G.sceneName === 'titulo') document.querySelectorAll('.skin').forEach(b => { b.dibujada = false; }); }
  function title() { G.paused = false; D.clear(); G.start('clasico', true); show('titulo'); paint(); }
  function paint() {
    const S = G.state;
    $('modos').innerHTML = Object.entries(MODES).map(([k, m]) => `<button class="modo ${S.mode === k ? 'on' : ''}" data-m="${k}"><b>${m[0]}</b><span>${m[1]}</span><i>${k === 'diario' ? 'Hoy' : 'Récord'}: ${G.bestOf(k)}</i></button>`).join('');
    $('skins').innerHTML = G.SKINS.map(k => { const ok = S.seen.includes(k.id); return `<button class="skin ${S.skin === k.id ? 'on' : ''} ${ok ? '' : 'no'}" data-s="${k.id}" aria-label="${k.name}${ok ? '' : ', bloqueado: ' + k.how}"><canvas width="96" height="96"></canvas></button>`; }).join('');
    const cur = G.SKINS.find(k => k.id === S.skin); $('skin-t').textContent = skinText(cur) + ` · ${S.seen.length} de ${G.SKINS.length}`;
    skinsAnim(0);
    $('ver').textContent = 'versión ' + G.VERSION_NAME; $('v-mus').value = S.music * 100; $('v-sfx').value = S.sfx * 100;
  }
  const skinText = k => G.state.seen.includes(k.id) ? (G.state.skin === k.id ? 'Tu skin: ' : '') + k.name : `${k.name}: ${k.how} (llevas ${k.val(G.state)})`;
  function play() { G.jugado = true; cuenta = null; G.Sound.unlock(); G.paused = false; acc = 0; overT = 0; slow = 0; mouse = null; G.start(G.state.mode); show(''); hud(true); hint = G.state.games <= 3 ? 'Ve por la luz. Nunca te detienes' : ''; $('pista').textContent = hint; }
  function pause(v) { if (!G.run || G.run.demo || G.run.over) return; G.paused = v; show(v ? 'pausa' : ''); if (v) for (const k in keys) keys[k] = false; }

  // figuras del menú, vivas
  let skT = 0; function skinsAnim(dt) { skT += dt; document.querySelectorAll('.skin').forEach((b, i) => { if (b.classList.contains('no') && b.dibujada) return; b.dibujada = true; const x = b.querySelector('canvas').getContext('2d'), a = skT * 1.6 + i, on = b.classList.contains('on') ? 1 : 0.5; x.clearRect(0, 0, 96, 96); D.player(48, 56 + Math.sin(a * 2) * 3 * on, b.dataset.s === 'bala' ? 18 : 23, b.dataset.s, skT + i, Math.cos(a) * 190 * on, Math.sin(a) * 90 * on, x, { blink: (skT + i * 0.7) % 3 < 0.1 }); }); }
  let cuenta = null; // el puntaje final sube contando
  let hs = ''; function hud(force) {
    const r = G.run; if (!r || r.demo) return; const b = Math.max(r.best0, r.score), h = r.score + '|' + b + '|' + r.echoes.length; if (h === hs && !force) return; hs = h;
    $('h-luces').textContent = r.score; $('h-rec').textContent = b; $('h-rec-l').textContent = r.mode === 'diario' ? 'Mejor de hoy' : 'Récord'; $('h-ecos').textContent = r.echoes.length; $('h-modo').textContent = MODES[r.mode][0];
    $('h-luces').parentNode.classList.remove('pum'); void $('h-luces').offsetWidth; $('h-luces').parentNode.classList.add('pum');
  }
  function results() {
    const r = G.run, e = r.killer, d = Math.max(1, Math.round(e.age)), falta = r.best0 - r.score;
    $('r-t').textContent = r.newBest ? '¡Nuevo récord!' : falta === 0 && r.score ? '¡Igualaste tu récord!' : falta === 1 ? '¡A una luz de tu récord!' : falta <= 3 && r.best0 ? `Te faltaron ${falta} luces` : 'Te alcanzó tu eco';
    { const N = $('r-n'), T = Math.min(0.9, 0.25 + r.score * 0.03); let a = 0; N.textContent = 0; cuenta = dt => { a += dt; const v = Math.round(r.score * Math.min(1, 1 - Math.pow(1 - Math.min(1, a / T), 2))); if (N.textContent !== String(v)) N.textContent = v; if (a >= T) { N.textContent = r.score; N.classList.remove('fin'); void N.offsetWidth; N.classList.add('fin'); cuenta = null; } }; } $('r-l').textContent = r.score === 1 ? 'luz' : 'luces';
    $('r-e').innerHTML = `Chocaste con tu <b style="color:${G.COL[e.c]}">eco ${e.id}</b>, el camino que hiciste hace ${d} s`;
    $('r-s').innerHTML = `<span><b>${r.nears}</b> casi-choques</span><span><b>${Math.round(r.t)}</b> segundos</span><span><b>${G.bestOf(r.mode)}</b> ${r.mode === 'diario' ? 'mejor de hoy' : 'récord'}</span>`;
    $('r-u').innerHTML = (r.unlocked || []).map(k => `<div>Nueva skin: <b>${k.name}</b></div>`).join('');
    $('r-c').style.display = r.mode === 'diario' ? '' : 'none'; $('r-c').textContent = 'Copiar resultado';
    $('final').classList.toggle('record', !!r.newBest); show('final');
  }

  // ---- controles ----
  const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], UP = ['ArrowUp', 'KeyW'], DOWN = ['ArrowDown', 'KeyS'], any = l => l.some(k => keys[k]);
  function dir() {
    let x = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0), y = (any(DOWN) ? 1 : 0) - (any(UP) ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    if (mouse) { const w = D.toWorld(mouse.x, mouse.y); return G.hacia(G.run.p, w.x, w.y); }
    return { x: 0, y: 0 };
  }
  addEventListener('keydown', e => {
    if (/^(Arrow|Space)/.test(e.code) && !(e.target.type === 'range')) e.preventDefault(); if (e.repeat) return;
    const s = G.sceneName, go = e.code === 'Space' || e.code === 'Enter';
    if (s === 'juego') { keys[e.code] = true; if (e.code === 'Escape' || e.code === 'KeyP') pause(true); if (G.run.over && go && overT > 0.35) results(); return; }
    if (s === 'musica') { if (e.code === 'Escape') show(vuelve); return; }
    if (go) e.preventDefault();
    if (s === 'titulo' && go) play(); else if (s === 'final') { if (go || e.code === 'KeyR') play(); else if (e.code === 'Escape') title(); } else if (s === 'pausa') { if (go || e.code === 'Escape' || e.code === 'KeyP') pause(false); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const cv = $('lienzo');
  cv.addEventListener('pointerdown', e => { G.Sound.unlock(); if (G.sceneName === 'juego') { mouse = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* nada */ } } });
  cv.addEventListener('pointermove', e => { if (mouse) mouse = { x: e.clientX, y: e.clientY }; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { mouse = null; });
  addEventListener('blur', () => { if (G.sceneName === 'juego') pause(true); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; G.Sound.unlock(); G.Sound.click(); b.blur();
    if (b.dataset.m) { if (G.state.mode === b.dataset.m) return play(); G.state.mode = b.dataset.m; G.save(); paint(); }
    else if (b.dataset.s) { const k = G.SKINS.find(q => q.id === b.dataset.s); if (G.state.seen.includes(k.id)) { G.state.skin = k.id; G.save(); paint(); } else $('skin-t').textContent = skinText(k); }
    else if (b.dataset.c) color(b.dataset.c);
    else if (b.dataset.a === 'luces') { G.state.luces = G.state.luces === false; G.save(); luces(); }
    else if (b.dataset.f) { G.state.foco = b.dataset.f; G.save(); ajustes(); } else if (b.dataset.a === 'musica') musica(); else if (b.dataset.a === 'listo') show(vuelve);
    else if (b.dataset.a === 'jugar') play(); else if (b.dataset.a === 'menu') title(); else if (b.dataset.a === 'seguir') pause(false);
    else if (b.dataset.a === 'copiar') { const d = new Date(), t = document.createElement('textarea'); t.value = `ECO, reto del ${d.getDate()}/${d.getMonth() + 1}: ${G.state.daily.best} luces. ¿Me ganas?`; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); b.textContent = '¡Copiado!'; }
  });
  for (const [id, k] of [['v-mus', 'music'], ['v-sfx', 'sfx']]) $(id).addEventListener('input', e => { G.state[k] = e.target.value / 100; G.Sound.volume(); G.save(); });
  for (const [id, k] of [['v-efe', 'efecto'], ['v-rea', 'reac']]) $(id).addEventListener('input', e => { G.state[k] = e.target.value / 100; G.save(); ajustes(); });

  $('muestras').innerHTML = COLORES.map(([c, n]) => `<button class="col" data-c="${c}" style="background:${c}" title="${n}" aria-label="${n}"></button>`).join(''); $('v-col').addEventListener('input', e => color(deTono(+e.target.value), true));

  G.on('toma', () => { if (G.run.demo) return; hud(); if (G.state.games <= 3) { hint = G.run.taken === 1 ? 'Nació tu eco: repite tu camino. ¡No lo toques!' : G.run.taken === 2 ? 'Cada luz suma un eco. Caminos cortos, ecos fáciles' : ''; $('pista').textContent = hint; } });
  G.on('nace', d => { if (d.silent && !G.run.demo) hud(); }); G.on('casi', () => { if (!G.run.demo) slow = 0.13; });
  G.on('muere', () => { overT = 0; if (!G.run.demo) document.body.classList.add('choque'); });
  G.on('empieza', () => document.body.classList.remove('choque'));

  // ---- bucle ----
  G.tick = dt => {
    const r = G.run; let k = 1;
    if (r.demo) {
      acc = Math.min(acc + dt, 0.1); while (acc >= K.DT && !r.over) { if (botN++ % 5 === 0) botDir = G.bot(r, 1); G.step(r, botDir); acc -= K.DT; }
      k = acc / K.DT; if (r.over || r.score >= 14) { demoT += dt; if (demoT > 1.6) { demoT = 0; D.clear(); G.start('clasico', true); } }
    } else if (!r.over && !G.paused) {
      slow = Math.max(0, slow - dt); acc = Math.min(acc + dt * (slow > 0 ? 0.45 : 1), 0.1); const d = dir(); while (acc >= K.DT && !r.over) { G.step(r, d); acc -= K.DT; } k = acc / K.DT;
    } else if (r.over && G.sceneName === 'juego') { overT += dt; if (overT > 1.45) results(); }
    G.Oido.mide(dt); if (G.sceneName === 'musica' && (bandaT += dt) > 0.6) { bandaT = 0; estado(); } if (G.sceneName === 'titulo') skinsAnim(dt); if (cuenta) cuenta(dt);
    D.frame(r, G.paused ? 0 : r.over && !r.demo && overT < 0.6 ? dt * 0.3 : dt, Math.min(1, k));
  };
  function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!G.hold) G.tick(dt); }

  G.load(); if (G.unlock().length) G.save(); D.init(cv); color(G.state.color);
  $('skins').addEventListener('pointerover', e => { const b = e.target.closest('.skin'); if (b) $('skin-t').textContent = skinText(G.SKINS.find(k => k.id === b.dataset.s)); });
  $('skins').addEventListener('pointerleave', () => { $('skin-t').textContent = skinText(G.SKINS.find(k => k.id === G.state.skin)); }); title(); luces(); for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (G.state.luces !== false && G.Oido.estado === 'oye') G.Oido.enciende(); }); requestAnimationFrame(loop);
})();
