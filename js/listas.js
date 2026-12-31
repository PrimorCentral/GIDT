// ---------------------------------------------------------------
// Piezas comunes de las listas de Gestión (Agencias, Usuarios):
// menú redondo de cada fila y utilidades de los filtros.
// El aspecto está en styles.css (clases .lst-* y #lstMenu).
// ---------------------------------------------------------------
// Requiere: escapeHtml (usuarios.js; solo se usa al abrir el menú)

// Iconos del menú y de los botones de las fichas.
const LST_ICO = {
  ficha: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h3.5M14.5 13.5h3.5"/>',
  baja: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  volver: '<path d="M9 14l-5-5 5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  borrar: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>'
};

// Para comparar textos en los filtros: sin acentos y en mayúsculas.
function lstNormalizar(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

let menuFilaBoton = null;   // botón de la fila con el menú abierto

function cerrarMenuFila() {
  if (!menuFilaBoton) return;
  menuFilaBoton.setAttribute('aria-expanded', 'false');
  menuFilaBoton.closest('tr')?.classList.remove('sel');
  menuFilaBoton = null;
  document.getElementById('lstMenu').classList.remove('ver');
}

// opciones: [{ txt, ico, hacer, peligro, permiso }] (lo falso se ignora).
// permiso: clave que hace falta para usarla; sin ella avisa al pulsar
// (js/permisos-aviso.js).
function abrirMenuFila(boton, opciones) {
  const era = menuFilaBoton === boton;
  cerrarMenuFila();
  if (era) return;
  const menu = document.getElementById('lstMenu');
  const ops = opciones.filter(Boolean);
  menu.innerHTML = ops.map((o, i) => `
    <button type="button" role="menuitem" data-op="${i}" class="${o.peligro ? 'peligro' : ''}${o.permiso ? '' : ' lst-libre'}"${o.permiso ? ` data-permiso="${o.permiso}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${LST_ICO[o.ico]}</svg>${escapeHtml(o.txt)}</button>`).join('');
  menu.querySelectorAll('[data-op]').forEach(b => {
    if (b.dataset.permiso) b.classList.toggle('sin-permiso', !tienePermiso(b.dataset.permiso));
    b.addEventListener('click', () => { cerrarMenuFila(); ops[Number(b.dataset.op)].hacer(); });
  });
  const r = boton.getBoundingClientRect(), alto = menu.offsetHeight;
  menu.style.left = `${Math.round(r.left)}px`;
  menu.style.top = `${Math.round(r.bottom + 4 + alto > window.innerHeight - 8 ? Math.max(8, r.top - 4 - alto) : r.bottom + 4)}px`;
  menu.classList.add('ver');
  boton.setAttribute('aria-expanded', 'true');
  boton.closest('tr').classList.add('sel');
  menuFilaBoton = boton;
}

document.addEventListener('click', e => {
  if (menuFilaBoton && !e.target.closest('#lstMenu') && !e.target.closest('.lst-menu')) cerrarMenuFila();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarMenuFila(); });
window.addEventListener('resize', cerrarMenuFila);
