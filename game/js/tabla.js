// Tabla en línea del Reto del día. Solo manda apodo, puntos, segundos, skin y color; el juego funciona igual sin internet.
(function () {
  const G = window.G, T = G.Tabla = { url: 'https://eco-tabla.agael715.workers.dev', datos: null, dia: 0, estado: 'nada' }; // estado: nada, cargando, lista, sin, exe
  // el .exe anterior no deja que el juego use internet
  T.puede = () => !/Electron/.test(navigator.userAgent) || /EcoTabla/.test(navigator.userAgent);
  const yo = () => { const S = G.state; if (!/^[0-9a-f-]{36}$/.test(S.id)) { S.id = crypto.randomUUID(); G.save(); } return S.id; };
  let turno = 0;
  async function pide(ruta, mas) {
    if (!T.puede()) { T.estado = 'exe'; G.emit('tabla'); return { error: 'exe' }; }
    const n = ++turno, dia = G.today(); if (T.dia !== dia) T.datos = null; if (!T.datos) { T.estado = 'cargando'; G.emit('tabla'); }
    let r; try { const a = await fetch(T.url + ruta, { method: 'POST', body: JSON.stringify({ id: yo(), dia, ...mas }), signal: AbortSignal.timeout(9000) }); r = await a.json(); } catch (_) { r = { error: 'sin' }; }
    if (n === turno) { if (Array.isArray(r.top)) { T.datos = r; T.dia = dia; T.estado = 'lista'; } else if (r.error === 'apodo' || r.error === 'ocupado') T.estado = T.datos ? 'lista' : 'nada'; else T.estado = 'sin'; G.emit('tabla'); }
    return r;
  }
  // manda tu mejor puntaje de hoy si todavía no llega; si no hay nada que mandar, solo pide la tabla
  T.manda = async () => {
    G.bestOf('diario'); const S = G.state, d = S.daily, dia = d.day, p = d.best; if (!S.apodo || !p || d.enviado >= p) return pide('/tabla');
    const r = await pide('/puntos', { apodo: S.apodo, puntos: p, t: d.t || p * 2, skin: S.skin, color: S.color });
    if (r.top && S.daily.day === dia) { S.daily.enviado = Math.max(S.daily.enviado || 0, p); G.save(); } return r;
  };
  T.apodo = async a => { const r = await pide('/apodo', { apodo: a }); if (r.top) { G.state.apodo = a.replace(/\s+/g, ' ').trim(); G.save(); return T.manda(); } return r; };
})();
