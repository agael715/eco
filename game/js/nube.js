// Misma partida en la computadora y el celular. Se conectan una vez con un código de 6 letras y desde ahí se unen solas.
// Sin internet todo funciona igual: lo pendiente se une cuando vuelve. Unir nunca quita avance.
(function () {
  const G = window.G, T = G.Tabla, N = G.Nube = { estado: 'nada', codigo: '', vence: 0 }; // estado: nada, uniendo, lista, sin
  const CUENTA = ['games', 'lights', 'nears'], ASP = ['skin', 'color', 'estela', 'apodo'], esObj = o => !!o && typeof o === 'object' && !Array.isArray(o), ent = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  // S.nube = { llave, disp: este aparato, otros: lo que jugó cada uno de los demás, asp: último aspecto visto, tAsp: cuándo cambió }
  const mia = () => { const S = G.state; if (!esObj(S.nube)) S.nube = { llave: '', disp: crypto.randomUUID().slice(0, 8), otros: {}, asp: aspecto(), tAsp: 0 }; return S.nube; };
  const aspecto = () => ASP.map(k => G.state[k]).join('|');
  N.conectada = () => esObj(G.state.nube) && !!G.state.nube.llave;
  const avisa = e => { N.estado = e; G.emit('nube'); };

  function apunta() { const n = mia(), a = aspecto(); if (n.asp !== a) { n.asp = a; n.tAsp = Date.now(); } return n; }
  // lo que sube este aparato: mejores marcas, colección y cuánto ha jugado cada quien
  function doc() {
    const S = G.state, n = apunta(); if (!S.id) S.id = crypto.randomUUID();
    const yo = CUENTA.map((k, i) => Math.max(0, S[k] - Object.values(n.otros).reduce((a, o) => a + o[i], 0)));
    return { eco: 1, id: S.id, best: { ...S.best }, daily: { day: S.daily.day, best: S.daily.best, tries: S.daily.tries, t: S.daily.t }, seen: S.seen.slice().sort(), asp: ASP.map(k => S[k]), tAsp: n.tAsp, cuentas: { ...n.otros, [n.disp]: yo } };
  }
  function une(d, entrando) {
    if (!esObj(d) || d.eco !== 1) return; G.bestOf('diario'); const S = G.state, n = apunta(), mio = doc().cuentas[n.disp];
    if (esObj(d.best)) for (const k in S.best) S.best[k] = Math.max(S.best[k], ent(d.best[k]));
    // la cuenta de la tabla es una sola: al conectarse queda la de la partida compartida (o la que ya tenga apodo)
    const A = Array.isArray(d.asp) ? d.asp : [], suya = typeof d.id === 'string' && /^[0-9a-f-]{36}$/.test(d.id), conservo = entrando && S.apodo && !A[3];
    if (suya && d.id !== S.id && !conservo) { S.id = d.id; S.daily.enviado = 0; if (entrando || A[3]) S.apodo = String(A[3] || ''); }
    const y = d.daily; if (esObj(y) && y.day === S.daily.day) { if (ent(y.best) > S.daily.best) { S.daily.best = ent(y.best); S.daily.t = +y.t || 0; } S.daily.tries = Math.max(S.daily.tries, ent(y.tries)); }
    if (Array.isArray(d.seen)) for (const s of d.seen) if (!S.seen.includes(s) && G.SKINS.some(k => k.id === s)) S.seen.push(s);
    if (esObj(d.cuentas)) for (const k of Object.keys(d.cuentas).slice(0, 40)) { const c = d.cuentas[k]; if (!Array.isArray(c) || !/^[0-9a-f]{8}$/.test(k)) continue; const p = k === n.disp ? mio : n.otros[k] || [0, 0, 0], q = CUENTA.map((_, i) => Math.max(p[i], ent(c[i]))); if (k === n.disp) q.forEach((v, i) => { mio[i] = v; }); else n.otros[k] = q; }
    CUENTA.forEach((k, i) => { S[k] = mio[i] + Object.values(n.otros).reduce((a, o) => a + o[i], 0); });
    // skin, color, estela y apodo: manda el último cambio
    if (A.length === 4 && ((entrando && !conservo) || ent(d.tAsp) > n.tAsp)) { if (S.seen.includes(A[0])) S.skin = A[0]; if (/^#[0-9a-f]{6}$/i.test(A[1])) S.color = A[1]; S.estela = A[2]; if (!G.tieneEstela(S.estela)) S.estela = 'luz'; if (A[3]) S.apodo = String(A[3]).slice(0, 14); n.tAsp = ent(d.tAsp); }
    else if (conservo) n.tAsp = Date.now();
    n.asp = aspecto(); G.unlock(); G.save(); G.emit('unida');
  }

  async function pide(ruta, datos) {
    if (!T.puede()) return { error: 'exe' };
    try { const a = await fetch(T.url + '/nube/' + ruta, { method: 'POST', body: JSON.stringify(datos), signal: AbortSignal.timeout(9000) }); const r = await a.json(); return esObj(r) ? r : { error: 'sin' }; } catch (_) { return { error: 'sin' }; }
  }
  const lee = r => { try { return JSON.parse(r.partida); } catch (_) { return null; } };
  const jugando = () => !!G.run && !G.run.demo && !G.run.over;
  // baja, une y sube. Si otro aparato guardó en medio, repite con lo nuevo.
  let andando = null, otra = false;
  async function vuelta() {
    const llave = G.state.nube.llave; avisa('uniendo'); let r = await pide('lee', { llave });
    for (let i = 0; i < 5; i++) {
      if (!N.conectada() || G.state.nube.llave !== llave) return avisa('nada');
      if (jugando()) { otra = true; return avisa('lista'); } // a media partida no se toca nada: se une al terminar
      const falta = r.error === 'nada'; if (!r.partida && !falta) { avisa('sin'); return r; }
      if (r.partida) une(lee(r)); const p = JSON.stringify(doc()); if (r.partida === p) { avisa('lista'); return {}; }
      const g = await pide('guarda', { llave, ver: falta ? 0 : r.ver, partida: p }); if (g.ver && !g.error) { avisa('lista'); return {}; }
      if (g.error !== 'cambio') { avisa('sin'); return g; } r = g;
    }
    avisa('sin'); return { error: 'sin' };
  }
  N.une = () => { if (!N.conectada()) return Promise.resolve({}); if (andando) { otra = true; return andando; } otra = false; andando = vuelta().finally(() => { andando = null; if (otra && !jugando()) N.une(); }); return andando; };
  // este aparato da el código
  N.da = async () => {
    const n = mia(), nueva = !n.llave; if (nueva) { n.llave = crypto.randomUUID(); if (!n.tAsp) n.tAsp = Date.now(); }
    let r = await N.une(); if (!r || !r.error) r = await pide('codigo', { llave: n.llave });
    if (r.codigo) { N.codigo = r.codigo; N.vence = Date.now() + r.dura * 1000; G.save(); } else if (nueva) { n.llave = ''; G.save(); avisa('nada'); } G.emit('nube'); return r;
  };
  // este aparato escribe el código del otro
  N.entra = async codigo => {
    const r = await pide('entra', { codigo }); if (!r.llave || !r.partida) return r.error ? r : { error: 'sin' };
    const n = mia(); n.llave = r.llave; N.codigo = ''; une(lee(r), true); await N.une(); return {};
  };
  N.suelta = () => { mia().llave = ''; N.codigo = ''; G.save(); avisa('nada'); };

  let espera = 0; N.pronto = () => { if (!N.conectada()) return; clearTimeout(espera); espera = setTimeout(N.une, 1500); };
  G.on('muere', d => { if (!d.run.demo) N.pronto(); });
  addEventListener('online', N.pronto); document.addEventListener('visibilitychange', () => { if (!document.hidden) N.pronto(); });
  // si se cambió la skin, el color, la estela o el apodo, también se sube
  const guarda = G.save; G.save = () => { if (esObj(G.state.nube)) { const t = G.state.nube.tAsp; apunta(); if (G.state.nube.tAsp !== t) N.pronto(); } guarda(); };
  setInterval(() => { if (N.conectada() && !document.hidden && G.sceneName !== 'juego') N.une(); }, 60000);
})();
