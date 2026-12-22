// Pantallas, controles y bucle principal.
(function () {
  const G = window.G, K = G.K, $ = id => document.getElementById(id), D = G.Draw;
  const MODES = { clasico: ['Clásico', 'Ves el camino que repite cada eco'], memoria: ['Memoria', 'Los caminos no se ven: recuérdalos'], diario: ['Reto del día', 'Hoy todos reciben las mismas luces'] };
  const keys = {}; let mouse = null, acc = 0, last = 0, overT = 0, demoT = 0, hint = '', slow = 0, botDir = { x: 0, y: 0 }, botN = 0;
  G.paused = false;

  function show(id) { for (const s of document.querySelectorAll('.pant')) s.classList.toggle('ver', s.id === id); G.sceneName = id || 'juego'; $('hud').classList.toggle('ver', !id || id === 'pausa' || (id === 'musica' && G.paused)); document.body.classList.toggle('jugando', !id); }
  let avisoT = 0; function aviso(t) { let a = $('aviso'); if (!a) { a = document.createElement('div'); a.id = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); } a.textContent = t; a.classList.add('ver'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('ver'), 3200); }
  function luces() { const si = G.state.luces = G.state.fx.estilo !== 'apagado'; if (si) G.Oido.enciende(); else G.Oido.apaga(); }
  // ---- panel de luces: se abre desde el menú o la pausa y regresa a donde estaba ----
  const EST = { apagado: ['Apagado', 'Nada sigue la música'], fondo: ['Solo fondo', 'Los colores cambian despacio'], suave: ['Suave', 'Fondo, barras y algo de brillo'], normal: ['Normal', 'Sigue el bajo y el bombo'], fiesta: ['Fiesta', 'Todo pega con el bombo'], espectaculo: ['Espectáculo', 'Todo al máximo, mucha luz'], mio: ['El mío', 'Como tú lo armes'] };
  const EFE = { fondo: 'Luces del fondo', color: 'Cambio de color', barras: 'Barras', rayos: 'Rayos de luz', malla: 'Malla que ondula', chispas: 'Partículas', marco: 'Marco', brillo: 'Brillo general', yo: 'Tu personaje', ecos: 'Ecos y estelas', zoom: 'Zoom de cámara', destello: 'Destellos' };
  const CAN = { bombo: 'Bombo', bajo: 'Bajo', voz: 'Voz y melodía', plat: 'Platillos', todo: 'Todo' };
  const OIR = { sens: ['Sensibilidad', 'Solo lo fuerte', 'Hasta lo más leve'], sube: ['Entrada', 'Suave', 'De golpe'], dura: ['Duración', 'Se apaga rápido', 'Se queda'], min: ['Luz mínima', 'Nada', 'Siempre llena'], max: ['Luz máxima', 'Nada', 'Todo'] };
  let vuelve = 'titulo', bandaT = 0, avisado = false; const med = {};
  $('medidor').innerHTML = ['bombo', 'bajo', 'voz', 'plat'].map(k => `<span>${CAN[k]}</span><i><b data-k="${k}"></b></i>`).join(''); document.querySelectorAll('#medidor b').forEach(b => { med[b.dataset.k] = b; });
  $('estilos').innerHTML = Object.entries(EST).map(([k, t]) => `<button class="est" data-e="${k}"><b>${t[0]}</b><span>${t[1]}</span></button>`).join('');
  $('efectos').innerHTML = G.FX.map(k => `<div class="efe" data-k="${k}"><button class="oido" data-sw="${k}"><i></i>${EFE[k]}</button><input type="range" min="0" max="100" aria-label="Cantidad: ${EFE[k]}"><output></output><select aria-label="${EFE[k]} responde a">${G.CANALES.map(c => `<option value="${c}">${CAN[c]}</option>`).join('')}</select></div>${k === 'destello' ? '<div class="nota" id="dest-n"><p>Los destellos pueden provocar crisis en personas con epilepsia fotosensible. Como mucho hay dos por segundo.</p><button class="sec" data-a="destello">Encender de todos modos</button></div>' : ''}`).join('');
  $('oye').innerHTML = Object.entries(OIR).map(([k, t]) => `<label for="y-${k}">${t[0]}</label><div><input id="y-${k}" type="range" min="0" max="100"><p><span>${t[1]}</span><span>${t[2]}</span></p></div>`).join('');
  function musica() { if (G.sceneName !== 'musica') vuelve = G.sceneName; avisado = false; show('musica'); ajustes(); }
  // al mover algo, el estilo pasa a ser «El mío» con lo que se veía en ese momento
  function edita(f) { const X = G.state.fx; if (X.estilo !== 'mio') { if (X.mio) X.antes = X.mio; X.mio = G.copiaFx(G.fx()); X.estilo = 'mio'; } f(X.mio); luces(); G.save(); ajustes(); }
  function estilo(k) { const X = G.state.fx; if (k === 'mio' && !X.mio) X.mio = G.copiaFx(G.fx()); X.estilo = k; avisado = false; luces(); G.save(); ajustes(); }
  function ajustes() {
    const X = G.state.fx, U = G.fx(); document.querySelectorAll('.est').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === X.estilo));
    document.querySelectorAll('.efe').forEach(d => { const e = U.ef[d.dataset.k], [sw, r, o, s] = d.children; sw.setAttribute('aria-pressed', e.on); d.classList.toggle('no', !e.on); if (document.activeElement !== r) r.value = Math.round(e.cant * 100); o.textContent = Math.round(e.cant * 100); s.value = e.src; });
    for (const k in OIR) { const r = $('y-' + k); if (document.activeElement !== r) r.value = Math.round(U.oye[k] * 100); }
    $('dest-n').classList.toggle('ver', avisado || U.ef.destello.on); $('dest-n').lastElementChild.hidden = U.ef.destello.on; $('mu-r').hidden = !X.antes; estado();
  }
  function estado() { const O = G.Oido, t = G.state.luces === false ? 'Apagado: las luces no siguen la música' : O.estado === 'no' ? 'No se pudo oír el audio de esta computadora' : O.oye ? 'Oyendo tu computadora' : 'No se oye nada. Pon una canción en Spotify o donde quieras'; if ($('mu-e').textContent !== t) $('mu-e').textContent = t; }
  $('efectos').addEventListener('input', e => { const k = e.target.closest('.efe').dataset.k; if (e.target.type === 'range') edita(m => { m.ef[k].cant = e.target.value / 100; if (k !== 'destello') m.ef[k].on = true; }); });
  $('efectos').addEventListener('change', e => { if (e.target.tagName === 'SELECT') { const k = e.target.closest('.efe').dataset.k, v = e.target.value; edita(m => { m.ef[k].src = v; }); } });
  $('oye').addEventListener('input', e => { const k = e.target.id.slice(2), v = e.target.value / 100; edita(m => { m.oye[k] = v; if (k === 'min') m.oye.max = Math.max(m.oye.max, v); if (k === 'max') m.oye.min = Math.min(m.oye.min, v); }); });
  G.on('musica', d => { if (d.si && G.sceneName !== 'musica') aviso('Tu música mueve las luces'); });
  // ---- tabla del Reto del día ----
  let vuelveT = 'titulo', cambia = false, tablaT = 0; const AVISO = { apodo: 'Usa de 2 a 14 letras o números', ocupado: 'Ese apodo ya lo tiene alguien. Prueba otro', sin: 'No hay conexión. Prueba otra vez en un momento', exe: 'Hace falta el Eco.exe nuevo' };
  function tabla() { vuelveT = G.sceneName; cambia = false; tablaT = 0; $('tb-m').textContent = ''; $('tb-n').value = G.state.apodo; show('tabla'); G.Tabla.manda(); pintaTabla(); }
  function cierraTabla() { if (vuelveT === 'final') { show('final'); lugar(); } else title(); }
  const cuantas = n => n + (n === 1 ? ' luz' : ' luces');
  function fila(f, puesto) {
    const li = document.createElement('li'), n = document.createElement('span'), cv = document.createElement('canvas'), a = document.createElement('b'), p = document.createElement('i'); if (f.tu) li.className = 'tu'; n.textContent = puesto; a.textContent = f.apodo + (f.tu ? ' (tú)' : ''); p.textContent = cuantas(f.puntos); cv.width = cv.height = 76;
    const skin = G.SKINS.some(k => k.id === f.skin) ? f.skin : 'orbe'; D.player(38, 43, skin === 'bala' ? 14 : 18, skin, 1, 150, 0, cv.getContext('2d'), { col: /^#[0-9a-f]{6}$/.test(f.color) ? f.color : '#5fe0ff', lx: 0.3, ly: 0 }); li.append(n, cv, a, p); return li;
  }
  function pintaTabla() {
    if (G.sceneName !== 'tabla') return; const T = G.Tabla, S = G.state, d = T.datos, L = $('tb-l'), sin = !S.apodo;
    $('tb-e').textContent = T.estado === 'exe' ? 'Para ver la tabla necesitas el Eco.exe nuevo. Pídeselo a quien te pasó el juego' : T.estado === 'sin' ? 'No hay conexión con la tabla. Tu puntaje se manda solo cuando vuelva' : !d ? 'Cargando la tabla…' : d.yo ? `Vas en el lugar ${d.yo.puesto} de ${d.total}` : !d.total ? 'Nadie ha jugado el reto de hoy. Sé el primero' : sin && S.daily.best ? `Hiciste ${cuantas(S.daily.best)}. Escribe tu apodo para entrar` : 'Juega el reto de hoy para entrar en la tabla';
    L.replaceChildren(...(d ? d.top.map((f, i) => fila(f, i + 1)) : [])); if (d && d.yo && d.yo.puesto > d.top.length) L.append(fila({ apodo: S.apodo, puntos: d.yo.puntos, skin: S.skin, color: S.color, tu: true }, d.yo.puesto)); L.hidden = !L.children.length;
    $('tb-f').hidden = T.estado === 'exe' || !(sin || cambia); $('tb-c').hidden = T.estado === 'exe' || sin || cambia;
  }
  function lugar() { const T = G.Tabla, r = G.run, d = T.datos, p = $('r-p'); p.textContent = !r || r.demo || r.mode !== 'diario' ? '' : T.estado === 'exe' ? '' : !G.state.apodo ? 'Entra en la tabla de hoy con un apodo' : T.estado === 'sin' ? 'Sin conexión: tu puntaje se manda después' : d && d.yo ? `Vas en el lugar ${d.yo.puesto} de ${d.total} en la tabla de hoy` : ''; }
  G.on('tabla', () => { pintaTabla(); if (G.sceneName === 'final') lugar(); });
  $('tb-f').addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; $('tb-m').textContent = ''; const r = await G.Tabla.apodo($('tb-n').value); b.disabled = false; if (r.error) $('tb-m').textContent = AVISO[r.error] || AVISO.sin; else { cambia = false; pintaTabla(); } });
  // color del personaje: diez listos o cualquiera con la barra
  const COLORES = [['#5fe0ff', 'Celeste'], ['#5f8dff', 'Azul'], ['#b07bff', 'Morado'], ['#ff6bd6', 'Magenta'], ['#ff5f8f', 'Rosa'], ['#ff5a4d', 'Rojo'], ['#ff9a3c', 'Naranja'], ['#f2d14b', 'Amarillo'], ['#59e08a', 'Verde'], ['#eef1ff', 'Blanco']];
  const deTono = h => { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (0.67 - 0.33 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  function color(c, barra) { G.state.color = c; D.color(c); G.save(); document.querySelectorAll('.col').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c)); const h = D.tono(c); if (!barra && h != null) $('v-col').value = h; $('v-col').style.setProperty('--c', c); if (G.sceneName === 'titulo') document.querySelectorAll('.skin').forEach(b => { b.dibujada = false; }); }
  function title() { G.paused = false; D.clear(); G.start('clasico', true); show('titulo'); paint(); }
  function paint() {
    const S = G.state;
    $('modos').innerHTML = Object.entries(MODES).map(([k, m]) => `<button class="modo ${S.mode === k ? 'on' : ''}" data-m="${k}"><b>${m[0]}</b><span>${m[1]}</span><i>${k === 'diario' ? 'Hoy' : 'Récord'}: ${G.bestOf(k)}</i></button>`).join('');
    $('skins').innerHTML = G.SKINS.map(k => { const ok = S.seen.includes(k.id); return `<button class="skin ${S.skin === k.id ? 'on' : ''} ${ok ? '' : 'no'}" data-s="${k.id}" aria-label="${k.name}${ok ? '' : ', bloqueado: ' + k.how}"><canvas width="96" height="96"></canvas></button>`; }).join('');
    $('t-tab').style.display = S.mode === 'diario' ? '' : 'none'; pintaEstelas(); skinsAnim(0);
    $('ver').textContent = 'versión ' + G.VERSION_NAME; $('v-mus').value = S.music * 100; $('v-sfx').value = S.sfx * 100;
  }
  // estelas: mismas casillas que las skins, en su propia pestaña
  let pest = 'skins'; const estText = k => (G.tieneEstela(k.id) ? (G.state.estela === k.id ? 'Tu estela: ' : '') + k.name : `${k.name}: ${k.how} (llevas ${k.val(G.state)})`);
  function pintaEstelas() {
    $('estelas').innerHTML = G.ESTELAS.map(k => { const ok = G.tieneEstela(k.id); return `<button class="skin est-c ${G.state.estela === k.id ? 'on' : ''} ${ok ? '' : 'no'}" data-r="${k.id}" aria-label="${k.name}${ok ? '' : ', bloqueada: ' + k.how}"><canvas width="150" height="96"></canvas></button>`; }).join('');
    $('skins').hidden = pest !== 'skins'; $('estelas').hidden = pest === 'skins'; document.querySelectorAll('.pes').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === pest)); texto();
  }
  function texto() { const S = G.state; $('skin-t').textContent = pest === 'skins' ? skinText(G.SKINS.find(k => k.id === S.skin)) + ` · ${S.seen.length} de ${G.SKINS.length}` : estText(G.ESTELAS.find(k => k.id === S.estela)) + ` · ${G.ESTELAS.filter(k => G.tieneEstela(k.id)).length} de ${G.ESTELAS.length}`; }
  function estelasAnim(dt) { skT += dt; document.querySelectorAll('.est-c').forEach(b => { if (b.classList.contains('no') && b.dibujada) return; b.dibujada = true; const x = b.querySelector('canvas').getContext('2d'), v = 190, p = []; for (let i = 0; i < 28; i++) p.push(112 - i * 4, 48 + Math.sin(skT * 3 - i * 0.16) * 15); x.clearRect(0, 0, 150, 96); D.estela(x, b.dataset.r, p, 28, 15, true, skT, skT * v); D.player(112, p[1], 16, G.state.skin, skT, v, Math.cos(skT * 3) * 60, x, {}); }); }
  const skinText = k => G.state.seen.includes(k.id) ? (G.state.skin === k.id ? 'Tu skin: ' : '') + k.name : `${k.name}: ${k.how} (llevas ${k.val(G.state)})`;
  function play() { G.jugado = true; cuenta = null; G.Sound.unlock(); G.paused = false; acc = 0; overT = 0; slow = 0; mouse = null; G.start(G.state.mode); show(''); hud(true); hint = G.state.games <= 3 ? 'Ve por la luz. Nunca te detienes' : ''; $('pista').textContent = hint; }
  function pause(v) { if (!G.run || G.run.demo || G.run.over) return; G.paused = v; show(v ? 'pausa' : ''); if (v) for (const k in keys) keys[k] = false; }

  // figuras del menú, vivas
  let skT = 0; function skinsAnim(dt) { skT += dt; document.querySelectorAll('#skins .skin').forEach((b, i) => { if (b.classList.contains('no') && b.dibujada) return; b.dibujada = true; const x = b.querySelector('canvas').getContext('2d'), a = skT * 1.6 + i, on = b.classList.contains('on') ? 1 : 0.5; x.clearRect(0, 0, 96, 96); D.player(48, 56 + Math.sin(a * 2) * 3 * on, b.dataset.s === 'bala' ? 18 : 23, b.dataset.s, skT + i, Math.cos(a) * 190 * on, Math.sin(a) * 90 * on, x, { blink: (skT + i * 0.7) % 3 < 0.1 }); }); }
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
    $('r-u').innerHTML = (r.unlocked || []).map(k => `<div>Nueva skin: <b>${k.name}</b></div>`).concat((r.estelas || []).map(k => `<div>Nueva estela: <b>${k.name}</b></div>`)).join('');
    $('r-c').style.display = r.mode === 'diario' ? '' : 'none'; if (r.mode === 'diario') G.Tabla.manda(); lugar();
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
    if (/^(Arrow|Space)/.test(e.code) && !/^(range|text)$/.test(e.target.type)) e.preventDefault(); if (e.repeat) return;
    const s = G.sceneName, go = e.code === 'Space' || e.code === 'Enter';
    if (s === 'juego') { keys[e.code] = true; if (e.code === 'Escape' || e.code === 'KeyP') pause(true); if (G.run.over && go && overT > 0.35) results(); return; }
    if (s === 'musica') { if (e.code === 'Escape') show(vuelve); return; }
    if (s === 'tabla') { if (e.code === 'Escape') cierraTabla(); return; }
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
    else if (b.dataset.p) { pest = b.dataset.p; pintaEstelas(); }
    else if (b.dataset.r) { const k = G.ESTELAS.find(q => q.id === b.dataset.r); if (G.tieneEstela(k.id)) { G.state.estela = k.id; G.save(); pintaEstelas(); } else $('skin-t').textContent = estText(k); }
    else if (b.dataset.c) color(b.dataset.c);
    else if (b.dataset.e) estilo(b.dataset.e);
    else if (b.dataset.sw) { const k = b.dataset.sw, on = !G.fx().ef[k].on; if (k === 'destello' && on) { avisado = true; ajustes(); $('dest-n').scrollIntoView({ block: 'nearest' }); } else edita(m => { m.ef[k].on = on; }); }
    else if (b.dataset.a === 'destello') edita(m => { m.ef.destello.on = true; });
    else if (b.dataset.a === 'personaliza') { const d = $('mu-d'); d.hidden = !d.hidden; b.setAttribute('aria-expanded', !d.hidden); b.textContent = d.hidden ? 'Personalizar' : 'Ocultar controles'; }
    else if (b.dataset.a === 'restablece') { const X = G.state.fx; if (X.mio) X.antes = X.mio; X.mio = G.copiaFx(G.ESTILOS.normal); estilo('mio'); }
    else if (b.dataset.a === 'recupera') { const X = G.state.fx, a = X.antes; X.antes = X.mio; X.mio = a; estilo('mio'); }
    else if (b.dataset.a === 'musica') musica(); else if (b.dataset.a === 'listo') show(vuelve);
    else if (b.dataset.a === 'jugar') play(); else if (b.dataset.a === 'menu') title(); else if (b.dataset.a === 'seguir') pause(false);
    else if (b.dataset.a === 'tabla') tabla(); else if (b.dataset.a === 'cierra') cierraTabla(); else if (b.dataset.a === 'reto') { G.state.mode = 'diario'; G.save(); play(); }
    else if (b.dataset.a === 'apodo') { cambia = true; pintaTabla(); $('tb-n').focus(); $('tb-n').select(); }
  });
  for (const [id, k] of [['v-mus', 'music'], ['v-sfx', 'sfx']]) $(id).addEventListener('input', e => { G.state[k] = e.target.value / 100; G.Sound.volume(); G.save(); });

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
    G.Oido.mide(dt); D.musica(dt); if (G.sceneName === 'musica') { for (const k in med) med[k].style.transform = `scaleX(${G.Oido.c[k].toFixed(3)})`; if ((bandaT += dt) > 0.6) { bandaT = 0; estado(); } } if (G.sceneName === 'titulo') { if (pest === 'skins') skinsAnim(dt); else estelasAnim(dt); } if (G.sceneName === 'tabla' && (tablaT += dt) > 20) { tablaT = 0; G.Tabla.manda(); } if (cuenta) cuenta(dt);
    D.frame(r, G.paused ? 0 : r.over && !r.demo && overT < 0.6 ? dt * 0.3 : dt, Math.min(1, k));
  };
  function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!G.hold) G.tick(dt); }

  G.load(); if (G.unlock().length) G.save(); D.init(cv); color(G.state.color);
  $('skins').addEventListener('pointerover', e => { const b = e.target.closest('.skin'); if (b) $('skin-t').textContent = skinText(G.SKINS.find(k => k.id === b.dataset.s)); });
  $('skins').addEventListener('pointerleave', texto); $('estelas').addEventListener('pointerover', e => { const b = e.target.closest('.skin'); if (b) $('skin-t').textContent = estText(G.ESTELAS.find(k => k.id === b.dataset.r)); }); $('estelas').addEventListener('pointerleave', texto); title(); luces(); for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { if (G.state.luces !== false && G.Oido.estado === 'oye') G.Oido.enciende(); }); requestAnimationFrame(loop);
})();
