// Eco en el celular: acomoda las pantallas para jugar acostado, pone el joystick y los ajustes. En la computadora no hace nada.
(function () {
  const G = window.G, $ = id => document.getElementById(id), TAC = G.tactil = /EcoAndroid/.test(navigator.userAgent) || matchMedia('(hover: none) and (pointer: coarse)').matches;
  document.body.classList.toggle('tactil', TAC); if (!TAC) return;
  const M = G.Movil = { tab: 'controles' }, DIS = [917, 412], COL = 112; let z = 1, I = { l: 0, r: 0 }, UI = null;
  const ICO = { yo: '<circle cx="12" cy="12" r="9"/><path d="M9 10v3M15 10v3"/>', tabla: '<path d="M5 20V11h4v9M10 20V5h4v15M15 20v-6h4v6"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>', atras: '<path d="M15 5l-7 7 7 7"/>', controles: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>', sonido: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9c1.5 2 1.5 4 0 6"/>', luces: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="3"/>', partida: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>' };
  const ic = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`, el = (t, id, h) => { const e = document.createElement(t); if (id) e.id = id; if (h) e.innerHTML = h; return e; };
  const seg = (k, l) => `<div class="seg" data-j="${k}" role="group">${l.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div>`;
  const fil = (t, c, id) => `<div class="fil"><${id ? `label for="${id}"` : 'span'}>${t}</${id ? 'label' : 'span'}>${c}</div>`, barra = id => `<div class="slw"><input id="${id}" type="range" min="0" max="100"><output></output></div>`;

  // ---- pantallas ----
  { const T = $('titulo'), izq = el('div', 'ti-i'), der = el('div', 'ti-d'), desc = el('p', 'ti-m'), yo = el('button', 'ti-c', '<canvas width="460" height="400"></canvas><span id="yo-t"></span>'); yo.dataset.a = 'personaje'; yo.setAttribute('aria-label', 'Cambiar personaje');
    izq.append(T.querySelector('h1'), $('modos'), desc);
    const arr = el('div', 'ti-a'), aj = el('button', '', ic('ajustes')); aj.className = 'sec cuad'; aj.dataset.a = 'ajustes'; aj.setAttribute('aria-label', 'Ajustes'); arr.append($('b-nube'), aj);
    const pe = el('button', '', ic('yo') + 'Personaje'); pe.className = 'sec'; pe.dataset.a = 'personaje'; const ta = $('t-tab'); ta.innerHTML = ic('tabla') + 'Tabla de hoy'; der.append(arr, T.querySelector('.gran'), pe, ta);
    const P = el('section', 'personaje', `<div class="cab"><button class="sec cuad" data-a="regresa" aria-label="Volver">${ic('atras')}</button><h2>Personaje</h2></div><div id="pe-v"><canvas width="460" height="400"></canvas><b id="pe-n"></b><p id="pe-h"></p><p id="pe-e"></p></div><div id="pe-t"></div><div id="pe-l"></div>`); P.className = 'pant'; T.after(P);
    const co = el('button', '', 'Color'); co.className = 'pes'; co.dataset.p = 'color'; $('pesta').append(co, $('skin-t')); $('pe-t').append($('pesta')); $('pe-l').append($('skins'), $('estelas'), $('colores'));
    T.replaceChildren(izq, yo, der, $('ver')); }
  { const A = el('section', 'ajustes', `<div class="cab"><button class="sec cuad" data-a="regresa" aria-label="Volver">${ic('atras')}</button><h2>Ajustes</h2></div><div id="aj-t" role="group" aria-label="Secciones">${[['controles', 'Controles'], ['sonido', 'Sonido'], ['luces', 'Luces'], ['partida', 'Partida']].map(([k, t]) => `<button data-t="${k}">${ic(k)}${t}</button>`).join('')}</div><div id="aj-c">
      <div data-tab="controles"><div id="aj-j"><div>${fil('Lado', seg('lado', [['izq', 'Izquierda'], ['der', 'Derecha']]))}${fil('Forma', seg('forma', [['fijo', 'Fijo'], ['libre', 'Donde toque']]))}</div><div><div id="mini" aria-hidden="true"><i></i><b></b></div><p>Así se verá en tu pantalla</p></div></div>${fil('Tamaño', barra('j-tam'), 'j-tam')}${fil('Transparencia', barra('j-trans'), 'j-trans')}${fil('Sensibilidad', barra('j-sens'), 'j-sens')}</div>
      <div data-tab="sonido">${fil('Música', '<div class="slw" id="aj-mus"><output></output></div>', 'v-mus')}${fil('Efectos', '<div class="slw" id="aj-sfx"><output></output></div>', 'v-sfx')}${fil('Vibrar al chocar', seg('vibra', [['si', 'Sí'], ['no', 'No']]))}<p class="nota">Con la música en 0 puedes poner la tuya de fondo</p></div>
      <div data-tab="luces"><div id="aj-e"></div>${fil('Cuánta luz', barra('l-cant'), 'l-cant')}${fil('Cuánto reacciona', barra('l-sens'), 'l-sens')}${fil('Siguen', seg('src', [['', 'Mezcla'], ['bombo', 'Bombo'], ['bajo', 'Bajo'], ['voz', 'Melodía'], ['todo', 'Todo']]))}${fil('Gráficos', seg('graf', [['fluido', 'Más fluido'], ['bonito', 'Más bonito']]))}<div id="aj-p"></div></div>
      <div data-tab="partida"></div></div>`); A.className = 'pant'; $('pausa').after(A);
    $('aj-mus').prepend($('v-mus')); $('aj-sfx').prepend($('v-sfx')); document.querySelector('#pausa .vol').remove(); $('aj-e').append($('estilos')); $('aj-p').append($('mu-p'), $('mu-d'));
    const N = $('nube'); N.classList.remove('pant'); N.querySelector('h2').remove(); N.querySelector('[data-a=nu-listo]').remove(); A.querySelector('[data-tab=partida]').append(N);
    const m = document.querySelector('#pausa [data-a=musica]'); m.dataset.a = 'ajustes'; m.innerHTML = ic('ajustes') + 'Ajustes'; document.querySelector('#pausa [data-a=menu]').textContent = 'Salir'; }
  // columna del juego: pausa, luces, récord y joystick
  { const L = el('div', 'lado', '<div><b id="l-luces">0</b><span>luces</span></div><div><b id="l-rec">0</b><span id="l-rec-l">récord</span></div>'); L.prepend($('b-pausa')); L.querySelector('b').replaceWith($('h-luces')); L.querySelector('#l-rec').replaceWith($('h-rec')); L.querySelector('#l-rec-l').replaceWith($('h-rec-l')); document.body.append(L, el('div', 'joy', '<i></i>')); $('joy').setAttribute('aria-hidden', 'true'); }

  // ---- medidas: todo se diseñó para 917×412 y se agranda o achica completo ----
  const sonda = el('div'); sonda.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)'; document.body.append(sonda);
  M.escribiendo = () => { const a = document.activeElement; return !!a && a.tagName === 'INPUT' && a.type === 'text'; };
  M.orillas = (vw, vh) => {
    const q = getComputedStyle(sonda); I = { l: parseFloat(q.paddingLeft) || 0, r: parseFloat(q.paddingRight) || 0 };
    if (!M.escribiendo()) z = Math.max(0.62, Math.min(1.5, Math.min((vw - I.l - I.r) / DIS[0], vh / DIS[1]))); const izq = G.state.joy.lado === 'izq', R = document.documentElement.style; R.setProperty('--z', z.toFixed(4)); R.setProperty('--il', I.l / z + 'px'); R.setProperty('--ir', I.r / z + 'px');
    return { izq, l: I.l + 5 + (izq ? COL * z : 0), r: I.r + 5 + (izq ? 0 : COL * z) };
  };
  // el campo aprovecha lo ancho del celular, sin pasar de 1780 para que nadie tenga mucha más ventaja
  G.ancho = () => { const e = M.orillas(innerWidth, innerHeight); return Math.max(1600, Math.min(1780, Math.floor((innerWidth - e.l - e.r) / (innerHeight - 10) * 900))); };

  // ---- joystick ----
  const J = { id: null, x: 0, y: 0, cx: 0, cy: 0, r: 60, dx: 0, dy: 0 }, nada = { x: 0, y: 0 }, va = { x: 0, y: 0 };
  function lugar() { // centro y tamaño en reposo
    const j = G.state.joy, izq = j.lado === 'izq'; J.r = (90 + j.tam * 84) * z / 2; const m = 8 * z + J.r; J.cx = izq ? I.l + m : innerWidth - I.r - m; J.cy = innerHeight - 14 * z - J.r; pone();
  }
  function pone() { const s = $('joy').style; s.width = s.height = J.r * 2 + 'px'; s.transform = `translate(${J.cx - J.r}px,${J.cy - J.r}px)`; perilla(); }
  function perilla() { const l = Math.hypot(J.dx, J.dy), k = l > J.r * 0.62 ? J.r * 0.62 / l : 1; $('joy').firstChild.style.transform = `translate(-50%,-50%) translate(${J.dx * k}px,${J.dy * k}px)`; }
  const visible = () => { $('joy').style.opacity = (1 - G.state.joy.trans * 0.92) * (tapado ? 0.3 : 1); };
  function mueve(e) {
    J.dx = e.clientX - J.cx; J.dy = e.clientY - J.cy; const l = Math.hypot(J.dx, J.dy), max = J.r * 1.25;
    if (G.state.joy.forma === 'libre' && l > max) { const k = (l - max) / l; J.cx += J.dx * k; J.cy += J.dy * k; J.dx -= J.dx * k; J.dy -= J.dy * k; pone(); } else perilla(); // si te pasas, te sigue
  }
  M.baja = e => {
    if (J.id !== null) return; const libre = G.state.joy.forma === 'libre';
    if (libre) { J.cx = e.clientX; J.cy = e.clientY; pone(); } else if (Math.hypot(e.clientX - J.cx, e.clientY - J.cy) > J.r * 2.1) return;
    J.id = e.pointerId; $('joy').classList.add('usa'); mueve(e);
  };
  M.sigue = e => { if (J.id === e.pointerId) mueve(e); };
  M.sube = e => { if (e && J.id !== e.pointerId) return; J.id = null; J.dx = J.dy = 0; $('joy').classList.remove('usa'); lugar(); };
  // la pausa responde al tocar, aunque el otro dedo siga en el joystick
  $('b-pausa').addEventListener('pointerdown', e => { e.preventDefault(); G.atras(); });
  // más sensibilidad = basta mover menos el dedo para girar
  M.dir = () => { const l = Math.hypot(J.dx, J.dy); if (J.id === null || l < 3 + J.r * 0.42 * (1 - G.state.joy.sens)) return nada; va.x = J.dx / l; va.y = J.dy / l; return va; };
  // casi transparente mientras algo importante pasa por debajo
  let tapado = false, tapaT = 0; const p = {};
  function tapa(dt) {
    if ((tapaT += dt) < 0.08) return; tapaT = 0; const r = G.run, C = G.Draw.caja; if (!r || !C) return; const debajo = o => Math.hypot(C.x + o.x * C.s - J.cx, C.y + o.y * C.s - J.cy) < J.r + 24 * C.s;
    const t = debajo(r.p) || debajo(r.light) || r.echoes.some(e => debajo(G.echoAt(e, e.t, p))); if (t !== tapado) { tapado = t; visible(); }
  }
  G.on('medida', () => { const C = G.Draw.caja, izq = G.state.joy.lado === 'izq', L = $('lado').style; L.width = (izq ? C.x - I.l : innerWidth - I.r - C.x - C.w) / z + 'px'; L.left = izq ? 'var(--il)' : 'auto'; L.right = izq ? 'auto' : 'var(--ir)'; if (J.id === null) lugar(); mini(); });
  G.on('muere', () => { if (G.run.demo) return; M.sube(); if (G.state.vibra && navigator.vibrate) navigator.vibrate(130); });

  // ---- ajustes ----
  let vuelve = 'titulo';
  M.ajustes = tab => { if (G.sceneName !== 'ajustes') vuelve = G.sceneName; M.tab = tab || (vuelve === 'pausa' && M.tab === 'partida' ? 'controles' : M.tab); UI.show('ajustes'); document.querySelector('[data-t=partida]').hidden = vuelve === 'pausa'; if (M.tab === 'luces') UI.ajustes(); else pinta(); };
  M.regresa = () => { if (M.escribiendo()) document.activeElement.blur(); if (G.sceneName === 'ajustes' && vuelve === 'pausa') UI.show('pausa'); else { UI.show('titulo'); UI.paint(); } };
  function mini() { const q = $('mini'); if (!q || !G.Draw.caja) return; const k = 232 / innerWidth, C = G.Draw.caja, j = G.state.joy, izq = j.lado === 'izq', d = (90 + j.tam * 84) * z * k; q.style.height = innerHeight * k + 'px'; const [f, b] = q.children; f.style.cssText = `left:${C.x * k}px;top:${C.y * k}px;width:${C.w * k}px;height:${C.h * k}px`; b.style.cssText = `width:${d}px;height:${d}px;bottom:${14 * z * k}px;${izq ? 'left' : 'right'}:${((izq ? I.l : I.r) + 8 * z) * k}px;opacity:${1 - j.trans * 0.92}`; }
  const pon = (id, v) => { const r = $(id); if (document.activeElement !== r || r.type !== 'range') r.value = v; r.nextElementSibling.textContent = Math.round(v); };
  function pinta() {
    const S = G.state, U = G.fx(), on = G.FX.filter(k => U.ef[k].on), src = on.length && on.every(k => U.ef[k].src === U.ef[on[0]].src) ? U.ef[on[0]].src : '';
    for (const b of document.querySelectorAll('[data-t]')) b.setAttribute('aria-pressed', b.dataset.t === M.tab); for (const d of document.querySelectorAll('[data-tab]')) d.hidden = d.dataset.tab !== M.tab;
    const V = { lado: S.joy.lado, forma: S.joy.forma, vibra: S.vibra ? 'si' : 'no', graf: S.graf, src }; for (const g of document.querySelectorAll('.seg')) for (const b of g.children) b.setAttribute('aria-pressed', b.dataset.v === V[g.dataset.j]);
    for (const k of ['tam', 'trans', 'sens']) pon('j-' + k, S.joy[k] * 100); pon('v-mus', S.music * 100); pon('v-sfx', S.sfx * 100); pon('l-cant', on.length ? on.reduce((a, k) => a + U.ef[k].cant, 0) / on.length * 100 : 0); pon('l-sens', U.oye.sens * 100);
    $('l-cant').disabled = $('l-sens').disabled = S.fx.estilo === 'apagado'; mini(); visible();
  }
  M.pinta = pinta;
  function escoge(k, v) {
    const S = G.state; if (k === 'src') { if (S.fx.estilo !== 'apagado') UI.edita(m => { for (const f of G.FX) if (m.ef[f].on) m.ef[f].src = v || G.ESTILOS.normal.ef[f].src; }); return pinta(); }
    if (k === 'vibra') { S.vibra = v === 'si'; if (S.vibra && navigator.vibrate) navigator.vibrate(60); } else if (k === 'graf') { S.graf = v; S.grafN = 0; S.graf60 = false; G.Draw.resize(); } else { S.joy[k] = v; G.Draw.resize(); } G.save(); pinta();
  }
  document.addEventListener('input', e => {
    const id = e.target.id, v = e.target.value / 100, S = G.state; if (/^j-/.test(id)) { S.joy[id.slice(2)] = v; lugar(); G.guarda(); pinta(); } else if (id === 'v-mus' || id === 'v-sfx') setTimeout(pinta);
    else if (id === 'l-sens') { UI.edita(m => { m.oye.sens = v; }); pinta(); } else if (id === 'l-cant') { UI.edita(m => { for (const f of G.FX) if (m.ef[f].on && f !== 'destello') m.ef[f].cant = v; }); pinta(); }
  });
  // true si el botón era de aquí
  M.toca = b => {
    const a = b.dataset.a; if (b.dataset.t) { M.tab = b.dataset.t; if (M.tab === 'partida') UI.nube(); else if (M.tab === 'luces') UI.ajustes(); else pinta(); $('aj-c').scrollTop = 0; } else if (b.dataset.v) escoge(b.parentNode.dataset.j, b.dataset.v); else if (a === 'ajustes') M.ajustes(); else if (a === 'personaje') { vista = null; UI.show('personaje'); UI.paint(); } else if (a === 'regresa') M.regresa(); else return false; return true;
  };

  // ---- personaje ----
  let vista = null, t = 0; // vista: la skin o estela bloqueada que se está mirando
  M.mira = k => { vista = k; M.ficha(); };
  M.ficha = () => {
    const S = G.state, est = UI.pest() === 'estelas', k = vista || (est ? G.ESTELAS.find(e => e.id === S.estela) : G.SKINS.find(e => e.id === S.skin)), v = k.val(S), falta = !!vista, frase = k.how ? k.how[0].toUpperCase() + k.how.slice(1) : 'La tienes desde el principio';
    $('pe-n').textContent = k.name; $('pe-h').textContent = frase; $('pe-e').textContent = falta ? `Llevas ${v} de ${k.need}` : 'La tienes puesta'; $('pe-v').classList.toggle('falta', falta);
    $('skin-t').textContent = UI.pest() === 'color' ? '' : est ? `${G.ESTELAS.filter(e => G.tieneEstela(e.id)).length} de ${G.ESTELAS.length}` : `${S.seen.length} de ${G.SKINS.length}`;
    $('yo-t').textContent = G.SKINS.find(e => e.id === S.skin).name + ' · ' + G.ESTELAS.find(e => e.id === S.estela).name; $('ti-m').textContent = UI.modo(S.mode);
  };
  function grande(cv) {
    const x = cv.getContext('2d'), S = G.state, est = vista && G.ESTELAS.includes(vista), skin = vista && !est ? vista.id : S.skin, v = 260, P = [], R = 21; x.clearRect(0, 0, 460, 400); for (let i = 0; i < 28; i++) P.push(95 - i * 3, 66 + Math.sin(t * 2.6 - i * 0.13) * 9);
    x.save(); x.scale(3.05, 3.05); G.Draw.estela(x, est ? vista.id : S.estela, P, 28, 14, true, t, t * 190); G.Draw.player(95, P[1], skin === 'bala' ? R * 0.8 : R, skin, t, v, Math.cos(t * 2.6) * 60, x, { blink: t % 3.2 < 0.1, lx: 0.4, ly: 0 }); x.restore();
  }
  M.anima = dt => { t += dt; const s = G.sceneName; if (s === 'titulo') grande($('ti-c').firstChild); else if (s === 'personaje') grande($('pe-v').firstChild); else if (s === 'juego') tapa(dt); };
  M.monta = ui => { UI = ui; visible(); };

  // ---- fluidez: si el celular no alcanza 50 cuadros por segundo, se baja la calidad un escalón y se recuerda ----
  // las pantallas de 90 o 120 van a su velocidad completa; si el aparato no la sostiene, se queda en 60 antes de bajar la calidad
  let vs = 16.7, ant = 0; M.pantalla = t => { const d = t - ant; ant = t; if (d > 4 && d < 40) vs += (d - vs) * (d < vs ? 0.2 : 0.02); }; M.tope = () => (G.state.graf60 ? 10 : 5);
  // se cuentan los cuadros que llegan tarde, no el promedio: así también nota los tirones cortos
  const meta = () => Math.min(16.7, G.state.graf60 ? Math.ceil(10 / vs) * vs : vs);
  let n = 0, tarde = 0, malas = 0, calma = 1, baja = false; const peor = () => { baja = false; G.state.grafN++; calma = 1.5; G.Draw.resize(); G.save(); }; G.on('empieza', () => { if (baja && G.state.grafN < 3) peor(); });
  M.ritmo = ms => {
    if (G.sceneName !== 'juego' || G.paused || G.run.over || ms > 200) { n = tarde = 0; calma = 1; return; } if (calma > 0) { calma -= ms / 1000; return; }
    if (ms > meta() * 1.4) tarde++; if (++n < 90) return; const mal = tarde / n; n = tarde = 0; if (mal < 0.12) { malas = 0; return; }
    if (vs < 10 && !G.state.graf60) { if (++malas > 1 || mal > 0.5) { G.state.graf60 = true; malas = 0; calma = 1; } return; }
    if (G.state.grafN < 3) { if (mal > 0.3) peor(); else baja = true; } // si es poco, se espera a la siguiente partida para no dar un tirón
  };
})();
