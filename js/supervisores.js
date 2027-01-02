  // ---------------------------------------------------------------
  // Gestión → Supervisores
  // ---------------------------------------------------------------
  // Alta, edición y borrado de los supervisores/as de tienda (tabla
  // `supervisores`): nombre abreviado, nombre completo, correo y teléfono.
  // El nombre abreviado es el que se elige en la ficha de la tienda
  // (lista Supervisor/a) y el que se guarda en tiendas.supervisor.
  //
  // En la base de datos, tiendas.supervisor está enlazado con
  // supervisores.nombre_abreviado: al cambiar el nombre abreviado de un
  // supervisor sus tiendas se actualizan solas, y no deja borrar uno que
  // tenga tiendas asignadas (aquí se avisa antes).
  //
  // Misma pantalla que Agencias y Usuarios: filtros, pestañas, tabla, menú de
  // fila (js/listas.js) y ficha (clases .lst-* y .fch-* de styles.css).
  //
  // Permiso: el mismo que Tiendas (config_tiendas). Sin él se puede ver la
  // lista y las fichas, pero no cambiar nada. Ver permisos-aviso.js.
  //
  // Requiere (ya cargados antes): sb, supervisoresCache /
  // cargarAgenciasYTiendas (tiendas.js), modalAlert / modalConfirm /
  // mostrarToast (ui-modal.js), conCargaGlobal (carga-global.js), escapeHtml
  // (usuarios.js), registrarAccion (auditoria.js), tienePermiso (permisos.js).

  let supervisoresLista = [];
  // Nº de tiendas por nombre abreviado de supervisor (todas las fichas:
  // activas, de baja y en apertura).
  let tiendasPorSupervisor = new Map();

  const supEl = (id) => document.getElementById(id);
  const numTiendasSupervisor = (s) => tiendasPorSupervisor.get(s.nombre_abreviado) || 0;

  const CAMPOS_AUDITORIA_SUPERVISOR = [
    { clave: 'nombre_abreviado', etiqueta: 'Nombre abreviado' },
    { clave: 'nombre_completo', etiqueta: 'Nombre completo' },
    { clave: 'email', etiqueta: 'Correo electrónico' },
    { clave: 'telefono', etiqueta: 'Teléfono' }
  ];

  const SUP_PESTANAS = [
    { t: 'Supervisores', datos: '',             tiendas: '',   n: () => supervisoresLista.length },
    { t: 'Sin correo',   datos: 'sin-correo',   tiendas: '',   n: () => supervisoresLista.filter(s => !s.email).length },
    { t: 'Sin teléfono', datos: 'sin-telefono', tiendas: '',   n: () => supervisoresLista.filter(s => !s.telefono).length },
    { t: 'Sin tiendas',  datos: '',             tiendas: 'no', n: () => supervisoresLista.filter(s => !numTiendasSupervisor(s)).length }
  ];

  // ---------------- Lista ----------------

  async function contarTiendasPorSupervisor() {
    const { data, error } = await sb.from('tiendas').select('supervisor').not('supervisor', 'is', null);
    if (error) throw error;
    const mapa = new Map();
    (data || []).forEach(t => { if (t.supervisor) mapa.set(t.supervisor, (mapa.get(t.supervisor) || 0) + 1); });
    return mapa;
  }

  function limpiarFiltrosSupervisores() {
    ['supFiltroNombre', 'supFiltroContacto', 'supFiltroDatos', 'supFiltroTiendas', 'supBuscador'].forEach(id => { supEl(id).value = ''; });
  }

  function pintarPestanasSupervisores() {
    const datos = supEl('supFiltroDatos').value, tiendas = supEl('supFiltroTiendas').value;
    supEl('supPestanas').innerHTML = SUP_PESTANAS.map((p, i) => `
      <button type="button" role="tab" class="lst-libre" data-pestana="${i}" aria-selected="${p.datos === datos && p.tiendas === tiendas}">${p.t}<em>${p.n()}</em></button>`).join('');
  }

  function filaSupervisorHtml(s) {
    const falta = (texto) => `<span class="lst-suave">${texto}</span>`;
    return `
      <tr data-supervisor="${s.id}">
        <td class="lst-m"><button type="button" class="lst-menu lst-libre" aria-label="Menú de ${escapeHtml(s.nombre_abreviado)}" aria-haspopup="menu" aria-expanded="false"><i></i><i></i><i></i></button></td>
        <td><button type="button" class="lst-link lst-libre" data-abrir>${escapeHtml(s.nombre_abreviado)}</button></td>
        <td class="lst-largo" title="${escapeHtml(s.nombre_completo || '')}">${s.nombre_completo ? escapeHtml(s.nombre_completo) : falta('Sin indicar')}</td>
        <td>${s.email ? escapeHtml(s.email) : falta('Sin correo')}</td>
        <td>${s.telefono ? escapeHtml(s.telefono) : falta('Sin teléfono')}</td>
        <td class="lst-num">${numTiendasSupervisor(s)}</td>
      </tr>`;
  }

  function pintarListaSupervisores() {
    cerrarMenuFila();
    pintarPestanasSupervisores();
    const nombre = lstNormalizar(supEl('supFiltroNombre').value);
    const contacto = lstNormalizar(supEl('supFiltroContacto').value).replace(/\s+/g, '');
    const datos = supEl('supFiltroDatos').value;
    const tiendas = supEl('supFiltroTiendas').value;
    // El teléfono se encuentra igual escrito con espacios o sin ellos.
    const junto = (v) => lstNormalizar(v).replace(/\s+/g, '');

    const filtrados = supervisoresLista.filter(s =>
      (!nombre || lstNormalizar(`${s.nombre_abreviado} ${s.nombre_completo || ''}`).includes(nombre))
      && (!contacto || junto(s.email).includes(contacto) || junto(s.telefono).includes(contacto))
      && (!datos || !(datos === 'sin-correo' ? s.email : s.telefono))
      && (!tiendas || (tiendas === 'si') === numTiendasSupervisor(s) > 0));
    const palabras = lstNormalizar(supEl('supBuscador').value).split(/\s+/).filter(Boolean);
    const visibles = palabras.length
      ? filtrados.filter(s => {
          const todo = lstNormalizar([s.nombre_abreviado, s.nombre_completo, s.email, s.telefono, junto(s.telefono)].filter(Boolean).join(' '));
          return palabras.every(p => todo.includes(p));
        })
      : filtrados;

    supEl('listaSupervisores').innerHTML = `
      <table>
        <thead><tr><th class="lst-m"></th><th>Supervisor/a</th><th>Nombre completo</th><th>Correo electrónico</th><th>Teléfono</th><th class="lst-num">Tiendas</th></tr></thead>
        <tbody>${visibles.map(filaSupervisorHtml).join('')
          || `<tr><td colspan="6" class="lst-vacio">${filtrados.length ? 'Nada de la lista coincide con lo que has escrito en el buscador.' : supervisoresLista.length ? 'No hay supervisores con estos filtros.' : 'No hay supervisores todavía.'}</td></tr>`}</tbody>
      </table>`;
    supEl('supTotal').innerHTML = visibles.length !== filtrados.length
      ? `<b>${visibles.length}</b> de ${filtrados.length}`
      : `Total <b>${filtrados.length}</b>`;
  }

  // Con la ventana de carga global (js/carga-global.js).
  async function cargarSupervisores() {
    return conCargaGlobal(async () => {
      try {
        const [{ data, error }, cuenta] = await Promise.all([
          sb.from('supervisores').select('id, nombre_abreviado, nombre_completo, email, telefono').order('nombre_abreviado'),
          contarTiendasPorSupervisor()
        ]);
        if (error) throw error;
        supervisoresLista = data || [];
        supervisoresCache = supervisoresLista;
        tiendasPorSupervisor = cuenta;
        pintarListaSupervisores();
      } catch (err) {
        console.error('Error cargando supervisores:', err);
        supervisoresLista = [];
        pintarPestanasSupervisores();
        supEl('supTotal').textContent = '';
        supEl('listaSupervisores').innerHTML = '<div class="empty"><p style="color:var(--grave);">Error al cargar. Pulsa «Recargar» para volver a intentarlo.</p></div>';
      }
    });
  }

  // Tras guardar o borrar: recarga esta lista y las de Supervisor/a de las
  // tiendas (si cambia el nombre abreviado, también las propias tiendas).
  async function refrescarTrasCambioSupervisor() {
    await cargarSupervisores();
    if (typeof cargarAgenciasYTiendas === 'function') cargarAgenciasYTiendas();
  }

  // ---------------- Ficha (alta y modificación) ----------------
  // Nada se guarda hasta pulsar Guardar.
  let fichaSupervisor = null;   // { s: el supervisor o null si es nuevo, puede, inicial }

  function datosFichaSupervisor() {
    const limpio = (id) => supEl(id).value.trim().replace(/\s+/g, ' ');
    return {
      nombre_abreviado: limpio('supAbreviado').toUpperCase(),
      nombre_completo: limpio('supNombreCompleto').toUpperCase() || null,
      email: limpio('supEmail').toLowerCase() || null,
      telefono: limpio('supTelefono') || null
    };
  }

  function errorFichaSupervisor(texto, idCampo) {
    supEl('supFichaError').textContent = texto || '';
    supEl('supFichaError').hidden = !texto;
    if (idCampo) supEl(idCampo).focus();
  }

  function abrirFichaSupervisor(s) {
    const puede = tienePermiso('config_tiendas');
    const n = s ? numTiendasSupervisor(s) : 0;
    supEl('supFichaIniciales').textContent = s ? s.nombre_abreviado.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() : '+';
    supEl('supFichaSup').textContent = s ? 'Supervisor/a' : 'Supervisor/a · Nuevo';
    supEl('supFichaTitulo').textContent = s ? s.nombre_abreviado : 'Nuevo supervisor';
    supEl('supAbreviado').value = s?.nombre_abreviado || '';
    supEl('supNombreCompleto').value = s?.nombre_completo || '';
    supEl('supEmail').value = s?.email || '';
    supEl('supTelefono').value = s?.telefono || '';
    ['supAbreviado', 'supNombreCompleto', 'supEmail', 'supTelefono'].forEach(id => { supEl(id).disabled = !puede; });
    supEl('supFichaBorrar').hidden = !puede || !s;
    supEl('supFichaGuardar').hidden = !puede;
    supEl('supFichaTiendasBloque').hidden = !s;
    supEl('supFichaTiendas').textContent = n ? `${n} tienda${n === 1 ? '' : 's'}` : 'Sin tiendas';
    errorFichaSupervisor('');
    fichaSupervisor = { s: s || null, puede, inicial: datosFichaSupervisor() };
    supEl('supFichaOverlay').classList.add('show');
    if (!s) setTimeout(() => supEl('supAbreviado').focus(), 30);
  }

  function cerrarFichaSupervisor() {
    fichaSupervisor = null;
    supEl('supFichaOverlay').classList.remove('show');
  }

  // Solo lo que se ha cambiado en la ficha: { campo: valor nuevo }.
  function cambiosFichaSupervisor() {
    const d = datosFichaSupervisor();
    return Object.fromEntries(Object.entries(d).filter(([k, v]) => (v || '') !== (fichaSupervisor.inicial[k] || '')));
  }

  // Cerrar con la ✕ o Escape: si hay algo sin guardar, se pregunta antes.
  async function intentarCerrarFichaSupervisor() {
    if (!fichaSupervisor || supEl('supFichaGuardar').disabled) return;
    if (fichaSupervisor.puede && Object.keys(cambiosFichaSupervisor()).length) {
      const ok = await modalConfirm('Hay cambios sin guardar en la ficha. Si la cierras, se perderán.',
        { titulo: 'Cerrar sin guardar', danger: true, textoOk: 'Cerrar sin guardar', textoCancel: 'Seguir editando' });
      if (!ok) return;
    }
    cerrarFichaSupervisor();
  }

  async function guardarFichaSupervisor() {
    if (!fichaSupervisor?.puede || supEl('supFichaGuardar').disabled) return;
    const { s } = fichaSupervisor;
    const d = datosFichaSupervisor();
    const cambios = cambiosFichaSupervisor();
    if (s && !Object.keys(cambios).length) { cerrarFichaSupervisor(); return; }

    const textoRepetido = `Ya existe un supervisor con el nombre abreviado «${d.nombre_abreviado}».`;
    if (!d.nombre_abreviado) return errorFichaSupervisor('El nombre abreviado es obligatorio.', 'supAbreviado');
    if (!d.nombre_completo) return errorFichaSupervisor('El nombre completo es obligatorio.', 'supNombreCompleto');
    if (d.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(d.email)) return errorFichaSupervisor('Ese correo no parece correcto.', 'supEmail');
    if (supervisoresLista.some(x => x.id !== s?.id && x.nombre_abreviado === d.nombre_abreviado)) return errorFichaSupervisor(textoRepetido, 'supAbreviado');

    const botones = [supEl('supFichaGuardar'), supEl('supFichaBorrar')];
    botones.forEach(b => { b.disabled = true; });
    try {
      const { error } = s
        ? await sb.from('supervisores').update(cambios).eq('id', s.id)
        : await sb.from('supervisores').insert(d);
      if (error) throw error;
      if (typeof registrarAccion === 'function') {
        registrarAccion('supervisores', s ? 'Editar supervisor' : 'Crear supervisor', d.nombre_abreviado,
          s && typeof auditoriaCalcularCambios === 'function' ? auditoriaCalcularCambios(CAMPOS_AUDITORIA_SUPERVISOR, s, { ...s, ...cambios }) : null);
      }
      cerrarFichaSupervisor();
      if (typeof mostrarToast === 'function') {
        mostrarToast(`Supervisor "${d.nombre_abreviado}" ${s ? 'modificado' : 'creado'} correctamente`, { posicion: 'abajo' });
      }
      await refrescarTrasCambioSupervisor();
    } catch (err) {
      console.error('Error guardando el supervisor:', err);
      errorFichaSupervisor(err && err.code === '23505' ? textoRepetido : 'No se pudo guardar el supervisor. Inténtalo de nuevo.');
    } finally {
      botones.forEach(b => { b.disabled = false; });
    }
  }

  // ---------------- Borrar ----------------
  // No se puede borrar un supervisor con tiendas asignadas: antes hay que
  // asignarles otro en la ficha de cada tienda.
  async function borrarSupervisor(s) {
    const avisarConTiendas = (n) => modalAlert(
      `${s.nombre_abreviado} tiene ${n} tienda${n === 1 ? '' : 's'} asignada${n === 1 ? '' : 's'}. `
      + `Asígnale${n === 1 ? '' : 's'} otro supervisor/a en Gestión → Tiendas antes de borrarlo.`,
      { titulo: 'No se puede borrar', icono: '⛔', danger: true });

    try {
      // Se cuenta en el momento, por si otra persona acaba de asignarle una tienda.
      const { count, error } = await sb.from('tiendas')
        .select('id', { count: 'exact', head: true })
        .eq('supervisor', s.nombre_abreviado);
      if (error) throw error;
      if (count > 0) { await avisarConTiendas(count); return; }
    } catch (err) {
      console.error('Error comprobando las tiendas del supervisor:', err);
      await modalAlert('No se pudo comprobar si el supervisor tiene tiendas asignadas.', { titulo: 'Error', icono: '⚠️', danger: true });
      return;
    }

    const ok = await modalConfirm(
      `¿Borrar el supervisor "${s.nombre_abreviado}"? Esta acción no se puede deshacer.`,
      { titulo: 'Borrar supervisor', icono: '🗑️', danger: true, textoOk: 'Borrar' });
    if (!ok) return;

    try {
      const { error } = await sb.from('supervisores').delete().eq('id', s.id);
      if (error) throw error;
      if (typeof registrarAccion === 'function') registrarAccion('supervisores', 'Borrar supervisor', s.nombre_abreviado);
      cerrarFichaSupervisor();
      if (typeof mostrarToast === 'function') mostrarToast(`Supervisor "${s.nombre_abreviado}" borrado`, { posicion: 'abajo' });
      await refrescarTrasCambioSupervisor();
    } catch (err) {
      console.error('Error borrando el supervisor:', err);
      // 23503: la base de datos no deja borrarlo porque aún tiene tiendas.
      if (err && err.code === '23503') {
        await avisarConTiendas(numTiendasSupervisor(s) || 1);
        cargarSupervisores();
        return;
      }
      await modalAlert('No se pudo borrar el supervisor.', { titulo: 'Error', icono: '⚠️', danger: true });
    }
  }

  // ---------------- Eventos ----------------
  supEl('btnNuevoSupervisor').addEventListener('click', () => abrirFichaSupervisor(null));
  supEl('btnSupBuscar').addEventListener('click', () => cargarSupervisores());
  supEl('btnSupLimpiar').addEventListener('click', () => { limpiarFiltrosSupervisores(); pintarListaSupervisores(); });
  supEl('supFiltros').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); cargarSupervisores(); }
  });
  supEl('supBuscador').addEventListener('input', pintarListaSupervisores);
  supEl('supPestanas').addEventListener('click', e => {
    const b = e.target.closest('[data-pestana]');
    if (!b) return;
    const p = SUP_PESTANAS[Number(b.dataset.pestana)];
    limpiarFiltrosSupervisores();
    supEl('supFiltroDatos').value = p.datos;
    supEl('supFiltroTiendas').value = p.tiendas;
    pintarListaSupervisores();
  });
  supEl('listaSupervisores').addEventListener('click', e => {
    const b = e.target.closest('button');
    const s = b && supervisoresLista.find(x => String(x.id) === b.closest('tr')?.dataset.supervisor);
    if (!s) return;
    if (!b.classList.contains('lst-menu')) { abrirFichaSupervisor(s); return; }
    abrirMenuFila(b, [
      { txt: 'Abrir la ficha', ico: 'ficha', hacer: () => abrirFichaSupervisor(s) },
      { txt: 'Borrar', ico: 'borrar', peligro: true, permiso: 'config_tiendas', hacer: () => borrarSupervisor(s) }
    ]);
  });
  supEl('listaSupervisores').addEventListener('scroll', cerrarMenuFila);

  supEl('supFichaCerrar').addEventListener('click', intentarCerrarFichaSupervisor);
  supEl('supFichaGuardar').addEventListener('click', guardarFichaSupervisor);
  supEl('supFichaBorrar').addEventListener('click', () => borrarSupervisor(fichaSupervisor.s));
  // Nombre abreviado y nombre completo, siempre en mayúsculas mientras se
  // escribe (igual que los textos de la ficha de tienda).
  ['supAbreviado', 'supNombreCompleto'].forEach(id => {
    const inp = supEl(id);
    inp.addEventListener('input', () => {
      const may = inp.value.toUpperCase();
      if (inp.value === may) return;
      const ini = inp.selectionStart, fin = inp.selectionEnd;
      inp.value = may;
      try { inp.setSelectionRange(ini, fin); } catch (_) {}
    });
  });
  // Intro en cualquier campo = Guardar. Un clic fuera NO cierra la ficha
  // (solo la ✕ o Escape).
  supEl('supFichaOverlay').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); guardarFichaSupervisor(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && fichaSupervisor && !supEl('modalOverlay')?.classList.contains('show')) intentarCerrarFichaSupervisor();
  });

  // Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros, y
  // con los filtros limpios.
  document.querySelectorAll('[data-view="config-supervisores"]').forEach(el => {
    el.addEventListener('click', () => { limpiarFiltrosSupervisores(); cargarSupervisores(); });
  });
  supEl('btnRecargarSupervisores').addEventListener('click', e => recargarConGiro(e.currentTarget, cargarSupervisores));
