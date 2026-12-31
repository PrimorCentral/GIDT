  // Gestión de agencias
  // ---------------------------------------------------------------
  // Tiendas que dependen de cada agencia (como habitual, de sábado o de
  // prueba). Solo cuentan las tiendas activas. Una agencia con alguna no
  // se puede dar de baja: primero hay que reasignarlas.
  async function contarTiendasPorAgencia() {
    const { data, error } = await sb.from('tiendas')
      .select('agencia_id, sabado_agencia_id, prueba_agencia_id')
      .eq('activo', true);
    if (error) throw error;
    const cuenta = new Map();
    const sumar = (id) => { if (id != null) cuenta.set(id, (cuenta.get(id) || 0) + 1); };
    (data || []).forEach(t => {
      // Una misma tienda cuenta una sola vez por agencia, aunque la tenga
      // a la vez como habitual y de sábado.
      new Set([t.agencia_id, t.sabado_agencia_id, t.prueba_agencia_id]).forEach(sumar);
    });
    return cuenta;
  }

  // ---------------- Lista (mismo estilo que Gestor de Flota) ----------------
  // Filtros a la vista, pestañas, tabla y menú de fila (clases .lst-* de
  // styles.css). La lista sale ya cargada al entrar; los filtros se aplican
  // al pulsar Buscar (o Intro) y el buscador de la barra, al escribir.

  let agenciasLista = [];             // todas, activas y de baja
  let agenciasTiendas = new Map();    // id de agencia → nº de tiendas
  let agVistaActual = 'agencias';     // 'agencias' | 'facturacion' | 'cc'

  const AG_PESTANAS = [
    { t: 'Agencias',          vista: 'agencias', estado: 'activas', dest: '' },
    { t: 'Sin destinatarios', vista: 'agencias', estado: 'activas', dest: 'no', tipo: 'aviso',
      n: () => agenciasLista.filter(ag => ag.activo !== false && !(ag.emails || []).length).length },
    { t: 'De baja',           vista: 'agencias', estado: 'baja',    dest: '',
      n: () => agenciasLista.filter(ag => ag.activo === false).length },
    { t: 'Facturación',       vista: 'facturacion' },
    { t: 'CC Transporte',     vista: 'cc' }
  ];

  const agEl = (id) => document.getElementById(id);
  const agNormalizar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  const textoNumTiendas = (n) => n ? `${n} tienda${n === 1 ? '' : 's'}` : 'Sin tiendas';

  function emailValido(email) {
    return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email);
  }

  // Lista de correos de las pestañas Facturación y CC Transporte
  // (js/facturacion-config.js y js/cc-config.js). filas: [{ id, email }].
  function htmlListaCorreos({ titulo, nota, filas, atributoQuitar, idInput, idBoton, placeholder, vacio }) {
    return `
      <div class="lst-barra">
        <h2>${escapeHtml(titulo)}</h2>
        <span class="lst-hueco"></span>
        <button type="button" class="lst-acc btn-recargar">Recargar</button>
        <span class="lst-total">Total <b>${filas.length}</b></span>
      </div>
      <div class="lst-nota">
        <span>${escapeHtml(nota)}</span>
        <div class="email-add-row">
          <input type="email" id="${idInput}" placeholder="${escapeHtml(placeholder)}" aria-label="Nuevo correo" autocomplete="off">
          <button type="button" class="lst-btn" id="${idBoton}">Añadir</button>
        </div>
      </div>
      <div class="lst-tabla"><table>
        <thead><tr><th>Correo</th><th></th></tr></thead>
        <tbody>${filas.map(r => `
          <tr><td>${escapeHtml(r.email)}</td><td class="lst-num"><button type="button" class="lst-link rojo" ${atributoQuitar}="${r.id}" data-email="${escapeHtml(r.email)}">Quitar</button></td></tr>`).join('')
          || `<tr><td colspan="2" class="lst-vacio">${escapeHtml(vacio)}</td></tr>`}</tbody>
      </table></div>`;
  }

  function pintarPestanasAgencias() {
    const estado = agEl('agFiltroEstado').value, dest = agEl('agFiltroDest').value;
    agEl('agPestanas').innerHTML = AG_PESTANAS.map((p, i) => {
      const activa = p.vista === agVistaActual && (p.vista !== 'agencias' || (p.estado === estado && p.dest === dest));
      const n = p.n ? p.n() : 0;
      return `<button type="button" role="tab" class="lst-libre" data-pestana="${i}" aria-selected="${activa}">${p.t}${n ? `<em class="${p.tipo || ''}">${n}</em>` : ''}</button>`;
    }).join('');
    agEl('agFiltros').hidden = agVistaActual !== 'agencias';
    agEl('agCajaAgencias').hidden = agVistaActual !== 'agencias';
    agEl('listaEmailsFacturacion').hidden = agVistaActual !== 'facturacion';
    agEl('listaEmailsCC').hidden = agVistaActual !== 'cc';
  }

  function limpiarFiltrosAgencias() {
    ['agFiltroNombre', 'agFiltroCorreo', 'agFiltroGrupo', 'agFiltroDest', 'agBuscador'].forEach(id => { agEl(id).value = ''; });
    agEl('agFiltroEstado').value = 'activas';
  }

  function filaAgenciaHtml(ag) {
    const emails = ag.emails || [];
    const deBaja = ag.activo === false;
    const desde = deBaja && ag.baja_desde ? ` desde ${formatearFechaCorta(new Date(ag.baja_desde + 'T00:00:00'))}` : '';
    const destinatarios = emails.length
      ? `<button type="button" class="lst-link lst-libre" data-abrir>${escapeHtml(emails[0])}</button>${emails.length > 1 ? ` <span class="lst-suave">y ${emails.length - 1} más</span>` : ''}`
      : `<span class="${deBaja ? 'lst-suave' : 'lst-falta'}">Sin destinatarios</span>`;
    return `
      <tr data-agencia="${ag.id}">
        <td class="lst-m"><button type="button" class="lst-menu lst-libre" aria-label="Menú de ${escapeHtml(ag.nombre)}" aria-haspopup="menu" aria-expanded="false"><i></i><i></i><i></i></button></td>
        <td><button type="button" class="lst-link lst-libre" data-abrir>${escapeHtml(ag.nombre)}</button></td>
        <td class="lst-largo" title="${escapeHtml(ag.nombre_comercial || '')}">${escapeHtml(ag.nombre_comercial || '')}</td>
        <td>${escapeHtml(ag.grupo_envio || '')}</td>
        <td title="${escapeHtml(emails.join('\n'))}">${destinatarios}</td>
        <td class="lst-num">${agenciasTiendas.get(ag.id) || 0}</td>
        <td><span class="lst-p ${deBaja ? '' : 'ok'}">${deBaja ? 'De baja' + desde : 'Activa'}</span></td>
      </tr>`;
  }

  function pintarListaAgencias() {
    cerrarMenuFila();
    pintarPestanasAgencias();
    const nombre = agNormalizar(agEl('agFiltroNombre').value);
    const correo = agNormalizar(agEl('agFiltroCorreo').value);
    const grupo = agEl('agFiltroGrupo').value;
    const dest = agEl('agFiltroDest').value;
    const estado = agEl('agFiltroEstado').value;

    const filtradas = agenciasLista.filter(ag => {
      const emails = ag.emails || [];
      return (!estado || (estado === 'activas') === (ag.activo !== false))
        && (!grupo || ag.grupo_envio === grupo)
        && (!dest || (dest === 'si') === emails.length > 0)
        && (!nombre || agNormalizar(`${ag.nombre} ${ag.nombre_comercial || ''}`).includes(nombre))
        && (!correo || emails.some(em => agNormalizar(em).includes(correo)));
    });
    const palabras = agNormalizar(agEl('agBuscador').value).split(/\s+/).filter(Boolean);
    const visibles = palabras.length
      ? filtradas.filter(ag => {
          const todo = agNormalizar([ag.nombre, ag.nombre_comercial, ag.grupo_envio, ...(ag.emails || [])].join(' '));
          return palabras.every(p => todo.includes(p));
        })
      : filtradas;

    agEl('listaEmailsAgencias').innerHTML = `
      <table>
        <thead><tr><th class="lst-m"></th><th>Agencia</th><th>Nombre comercial</th><th>Grupo de envío</th><th>Destinatarios</th><th class="lst-num">Tiendas</th><th>Estado</th></tr></thead>
        <tbody>${visibles.map(filaAgenciaHtml).join('')
          || `<tr><td colspan="7" class="lst-vacio">${filtradas.length ? 'Nada de la lista coincide con lo que has escrito en el buscador.' : 'No hay agencias con estos filtros.'}</td></tr>`}</tbody>
      </table>`;
    agEl('agTotal').innerHTML = visibles.length !== filtradas.length
      ? `<b>${visibles.length}</b> de ${filtradas.length}`
      : `Total <b>${filtradas.length}</b>`;
  }

  // Con la ventana de carga global (js/carga-global.js).
  async function cargarEmailsAgencias() {
    return conCargaGlobal(() => cargarEmailsAgenciasSinCarga());
  }

  async function cargarEmailsAgenciasSinCarga() {
    try {
      const [{ data, error }, tiendasPorAgencia] = await Promise.all([
        sb.from('agencias').select('id, nombre, nombre_comercial, grupo_envio, emails, orden, activo, baja_desde').order('orden'),
        contarTiendasPorAgencia()
      ]);
      if (error) throw error;
      agenciasLista = data || [];
      agenciasTiendas = tiendasPorAgencia;

      // Desplegable de grupos, conservando el que estuviera elegido.
      const selGrupo = agEl('agFiltroGrupo');
      const elegido = selGrupo.value;
      const grupos = [...new Set(agenciasLista.map(ag => ag.grupo_envio).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
      selGrupo.innerHTML = '<option value="">Todos</option>' + grupos.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
      selGrupo.value = grupos.includes(elegido) ? elegido : '';

      pintarListaAgencias();
    } catch (err) {
      console.error('Error cargando emails de agencias:', err);
      agenciasLista = [];
      pintarPestanasAgencias();
      agEl('agTotal').textContent = '';
      agEl('listaEmailsAgencias').innerHTML = '<div class="empty"><p style="color:var(--grave);">Error al cargar. Pulsa «Recargar» para volver a intentarlo.</p></div>';
    }
  }

  // ---------------- Menú de la fila ----------------

  let menuFilaBoton = null;

  function cerrarMenuFila() {
    if (!menuFilaBoton) return;
    menuFilaBoton.setAttribute('aria-expanded', 'false');
    menuFilaBoton.closest('tr')?.classList.remove('sel');
    menuFilaBoton = null;
    agEl('lstMenu').classList.remove('ver');
  }

  function abrirMenuFila(boton, ag) {
    const era = menuFilaBoton === boton;
    cerrarMenuFila();
    if (era) return;
    const menu = agEl('lstMenu');
    const deBaja = ag.activo === false;
    menu.innerHTML = `
      <button type="button" role="menuitem" class="lst-libre" data-op="ficha"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h3.5M14.5 13.5h3.5"/></svg>Abrir la ficha</button>
      ${deBaja
        ? '<button type="button" role="menuitem" data-op="reactivar" data-ag-permiso><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14l-5-5 5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>Reactivar</button>'
        : '<button type="button" role="menuitem" class="peligro" data-op="baja" data-ag-permiso><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>Dar de baja</button>'}`;
    menu.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => {
      cerrarMenuFila();
      if (b.dataset.op === 'ficha') abrirFichaAgencia(ag);
      else if (b.dataset.op === 'baja') darDeBajaAgencia(ag.id, ag.nombre);
      else reactivarAgencia(ag.id, ag.nombre);
    }));
    const r = boton.getBoundingClientRect(), alto = menu.offsetHeight;
    menu.style.left = `${Math.round(r.left)}px`;
    menu.style.top = `${Math.round(r.bottom + 4 + alto > window.innerHeight - 8 ? Math.max(8, r.top - 4 - alto) : r.bottom + 4)}px`;
    menu.classList.add('ver');
    boton.setAttribute('aria-expanded', 'true');
    boton.closest('tr').classList.add('sel');
    menuFilaBoton = boton;
  }

  // Tras dar de baja / reactivar: recarga esta lista y la caché de
  // agencias (desplegables de tiendas, informe del día, filtros...).
  async function refrescarTrasCambioEstadoAgencia() {
    await cargarEmailsAgencias();
    if (typeof cargarAgenciasYTiendas === 'function') await cargarAgenciasYTiendas();
  }

  async function darDeBajaAgencia(agenciaId, nombreAgencia) {
    try {
      // Se vuelve a comprobar en el momento (otro compañero podría haberle
      // asignado una tienda desde que se cargó la lista).
      const numTiendas = (await contarTiendasPorAgencia()).get(agenciaId) || 0;
      if (numTiendas) {
        await modalAlert(`${nombreAgencia} todavía tiene ${numTiendas} tienda${numTiendas === 1 ? '' : 's'} asignada${numTiendas === 1 ? '' : 's'} (como agencia habitual, de sábado o de prueba). Reasígnala${numTiendas === 1 ? '' : 's'} en Gestión → Tiendas antes de darla de baja.`, { titulo: 'No se puede dar de baja' });
        await cargarEmailsAgencias();
        return;
      }
      const ok = await modalConfirm(
        `Dejará de aparecer al asignar tiendas, en el cambio puntual de agencia del Informe del día y en el envío del resumen mensual.\n\nLas incidencias, siniestros y reportes de meses anteriores la seguirán mostrando. Podrás reactivarla cuando quieras.`,
        { titulo: `Dar de baja ${nombreAgencia}`, icono: '🚫', danger: true, textoOk: 'Dar de baja' }
      );
      if (!ok) return;

      const { error } = await sb.from('agencias')
        .update({ activo: false, baja_desde: fechaLocalISO(new Date()) })
        .eq('id', agenciaId);
      if (error) throw error;
      if (typeof registrarAccion === 'function') registrarAccion('agencias', 'Dar de baja agencia', nombreAgencia);
      cerrarFichaAgencia();
      await refrescarTrasCambioEstadoAgencia();
    } catch (err) {
      console.error('Error dando de baja la agencia:', err);
      await modalAlert('No se pudo dar de baja la agencia. Inténtalo de nuevo.', { titulo: 'Error' });
    }
  }

  async function reactivarAgencia(agenciaId, nombreAgencia) {
    const ok = await modalConfirm(
      `${nombreAgencia} volverá a aparecer al asignar tiendas, en el Informe del día y en el resumen mensual.`,
      { titulo: `Reactivar ${nombreAgencia}`, icono: '↩', textoOk: 'Reactivar' }
    );
    if (!ok) return;
    try {
      const { error } = await sb.from('agencias').update({ activo: true, baja_desde: null }).eq('id', agenciaId);
      if (error) throw error;
      if (typeof registrarAccion === 'function') registrarAccion('agencias', 'Reactivar agencia', nombreAgencia);
      cerrarFichaAgencia();
      await refrescarTrasCambioEstadoAgencia();
    } catch (err) {
      console.error('Error reactivando la agencia:', err);
      await modalAlert('No se pudo reactivar la agencia. Inténtalo de nuevo.', { titulo: 'Error' });
    }
  }

  // ---------------- Ficha de agencia (alta y modificación) ----------------
  // Grupo de envío: junta varias agencias (p.ej. "CBL EXTERNO" y "CBL MLG")
  // bajo un mismo PDF y un mismo correo al enviar el resumen mensual desde
  // Análisis → Reportes mensuales (ver js/reportes-mensuales-envio.js).
  //
  // El nombre de la agencia solo se escribe al darla de alta: después queda
  // bloqueado y lo que se puede cambiar es el nombre comercial.
  // Nada se guarda hasta pulsar Guardar.

  let fichaAgencia = null;   // { ag: la agencia o null si es nueva, emails: [], puede }

  function parsearEmailsTexto(texto) {
    return Array.from(new Set(
      (texto || '')
        .split(/[\s,;]+/)
        .map(e => e.trim())
        .filter(Boolean)
    ));
  }

  function errorFichaAgencia(texto) {
    const el = agEl('agFichaError');
    el.textContent = texto || '';
    el.hidden = !texto;
    if (texto) el.scrollIntoView({ block: 'nearest' });
  }

  function pintarDestinatariosFicha() {
    const { emails, puede } = fichaAgencia;
    agEl('agFichaDestTitulo').textContent = `Destinatarios · ${emails.length}`;
    agEl('agFichaChips').innerHTML = emails.map((em, i) => `
      <span class="fch-chip">${escapeHtml(em)}${puede ? `<button type="button" data-quitar="${i}" title="Quitar" aria-label="Quitar ${escapeHtml(em)}">✕</button>` : ''}</span>`).join('')
      || '<span class="lst-suave" style="font-size:13.5px;">Sin destinatarios</span>';
  }

  function abrirFichaAgencia(ag) {
    const puede = tienePermiso('config_emails');
    fichaAgencia = { ag: ag || null, emails: [...(ag?.emails || [])], puede };
    const deBaja = !!ag && ag.activo === false;

    agEl('agFichaIniciales').textContent = ag ? ag.nombre.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() : '+';
    agEl('agFichaSup').textContent = !ag ? 'Agencia · Nueva' : deBaja ? 'Agencia · De baja' : 'Agencia · Activa';
    agEl('agFichaTitulo').textContent = ag ? ag.nombre : 'Nueva agencia';
    agEl('agFichaNombre').value = ag?.nombre || '';
    agEl('agFichaNombre').disabled = !!ag || !puede;
    agEl('agFichaNombre').placeholder = ag ? '' : 'Ej: DHL';
    agEl('agFichaNombre').title = ag ? 'El nombre de la agencia no se puede cambiar' : '';
    agEl('agFichaComercial').value = ag?.nombre_comercial || '';
    agEl('agFichaGrupo').value = ag?.grupo_envio || '';
    agEl('agFichaComercial').disabled = agEl('agFichaGrupo').disabled = !puede;
    agEl('agFichaEmail').value = '';
    agEl('agFichaAnadirFila').hidden = !puede;
    agEl('agFichaBaja').hidden = !puede || !ag || deBaja;
    agEl('agFichaReactivar').hidden = !puede || !deBaja;
    agEl('agFichaGuardar').hidden = !puede;
    agEl('agFichaTiendasBloque').hidden = !ag;
    agEl('agFichaTiendas').textContent = ag ? textoNumTiendas(agenciasTiendas.get(ag.id) || 0) : '';
    errorFichaAgencia('');
    pintarDestinatariosFicha();
    agEl('agFichaOverlay').classList.add('show');
    if (!ag) setTimeout(() => agEl('agFichaNombre').focus(), 30);
  }

  function cerrarFichaAgencia() {
    fichaAgencia = null;
    agEl('agFichaOverlay').classList.remove('show');
  }

  function datosFichaAgencia() {
    return {
      nombre: agEl('agFichaNombre').value.trim(),
      nombre_comercial: agEl('agFichaComercial').value.trim() || null,
      grupo_envio: agEl('agFichaGrupo').value.trim() || null,
      emails: fichaAgencia.emails
    };
  }

  function fichaAgenciaConCambios() {
    if (!fichaAgencia?.puede) return false;
    const { ag } = fichaAgencia;
    const d = datosFichaAgencia();
    return !!agEl('agFichaEmail').value.trim()
      || d.nombre !== (ag?.nombre || '').trim()
      || (d.nombre_comercial || '') !== (ag?.nombre_comercial || '').trim()
      || (d.grupo_envio || '') !== (ag?.grupo_envio || '').trim()
      || JSON.stringify(d.emails) !== JSON.stringify(ag?.emails || []);
  }

  // Cerrar con la ✕ o Escape: si hay algo sin guardar, se pregunta antes.
  async function intentarCerrarFichaAgencia() {
    if (!fichaAgencia || agEl('agFichaGuardar').disabled) return;
    if (fichaAgenciaConCambios()) {
      const ok = await modalConfirm('Hay cambios sin guardar en la ficha. Si la cierras, se perderán.',
        { titulo: 'Cerrar sin guardar', danger: true, textoOk: 'Cerrar sin guardar', textoCancel: 'Seguir editando' });
      if (!ok) return;
    }
    cerrarFichaAgencia();
  }

  // Pasa a la lista lo escrito en el campo (admite varios separados por
  // comas, espacios o punto y coma). Devuelve false si alguno no es válido.
  function anadirEmailsFicha() {
    const input = agEl('agFichaEmail');
    const nuevos = parsearEmailsTexto(input.value);
    const malo = nuevos.find(em => !emailValido(em));
    if (malo) { errorFichaAgencia(`«${malo}» no parece un correo correcto.`); return false; }
    nuevos.forEach(em => {
      if (!fichaAgencia.emails.some(x => x.toLowerCase() === em.toLowerCase())) fichaAgencia.emails.push(em);
    });
    input.value = '';
    errorFichaAgencia('');
    pintarDestinatariosFicha();
    return true;
  }

  async function guardarFichaAgencia() {
    if (!fichaAgencia) return;
    if (!anadirEmailsFicha()) return;
    const { ag } = fichaAgencia;
    const d = datosFichaAgencia();
    if (!d.nombre) { errorFichaAgencia('El nombre de la agencia es obligatorio.'); agEl('agFichaNombre').focus(); return; }
    if (ag && !fichaAgenciaConCambios()) { cerrarFichaAgencia(); return; }

    const botones = ['agFichaGuardar', 'agFichaBaja', 'agFichaReactivar'].map(agEl);
    botones.forEach(b => { b.disabled = true; });
    try {
      if (ag) {
        // Los destinatarios se aplican sobre lo que haya AHORA en la base de
        // datos, para no pisar los que otro compañero acabe de cambiar.
        const { data: actual, error: eLeer } = await sb.from('agencias').select('nombre_comercial, grupo_envio, emails').eq('id', ag.id).single();
        if (eLeer) throw eLeer;
        const antes = ag.emails || [];
        const quitados = antes.filter(em => !d.emails.includes(em));
        const anadidos = d.emails.filter(em => !antes.includes(em));
        const emails = (actual.emails || []).filter(em => !quitados.includes(em));
        anadidos.forEach(em => { if (!emails.includes(em)) emails.push(em); });

        const cambio = { emails };
        if ((d.nombre_comercial || '') !== (ag.nombre_comercial || '').trim()) cambio.nombre_comercial = d.nombre_comercial;
        if ((d.grupo_envio || '') !== (ag.grupo_envio || '').trim()) cambio.grupo_envio = d.grupo_envio;
        const { error } = await sb.from('agencias').update(cambio).eq('id', ag.id);
        if (error) throw error;

        if (typeof registrarAccion === 'function') {
          registrarAccion('agencias', 'Editar agencia', ag.nombre, auditoriaCalcularCambios([
            { clave: 'nombre_comercial', etiqueta: 'Nombre comercial' },
            { clave: 'grupo_envio', etiqueta: 'Grupo de envío' },
            { clave: 'emails', etiqueta: 'Destinatarios' }
          ], actual, { ...actual, ...cambio }));
        }
      } else {
        const { data: maxOrden } = await sb.from('agencias').select('orden').order('orden', { ascending: false }).limit(1).maybeSingle();
        const { error } = await sb.from('agencias').insert({ ...d, orden: (maxOrden?.orden || 0) + 1, activo: true });
        if (error) throw error;
        if (typeof registrarAccion === 'function') registrarAccion('agencias', 'Nueva agencia', d.nombre);
      }
      cerrarFichaAgencia();
      await refrescarTrasCambioEstadoAgencia();
    } catch (err) {
      console.error('Error guardando la agencia:', err);
      errorFichaAgencia(ag
        ? 'No se pudo guardar la agencia. Inténtalo de nuevo.'
        : 'No se pudo crear la agencia. ¿Puede que ya exista una con ese nombre?');
    } finally {
      botones.forEach(b => { b.disabled = false; });
    }
  }

  // ---------------- Eventos ----------------

  agEl('btnNuevaAgencia').addEventListener('click', () => abrirFichaAgencia(null));
  agEl('btnAgBuscar').addEventListener('click', () => cargarEmailsAgencias());
  agEl('btnAgLimpiar').addEventListener('click', () => { limpiarFiltrosAgencias(); pintarListaAgencias(); });
  agEl('agFiltros').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); cargarEmailsAgencias(); }
  });
  agEl('agBuscador').addEventListener('input', pintarListaAgencias);
  agEl('agPestanas').addEventListener('click', e => {
    const b = e.target.closest('[data-pestana]');
    if (!b) return;
    const p = AG_PESTANAS[Number(b.dataset.pestana)];
    agVistaActual = p.vista;
    if (p.vista === 'agencias') {
      limpiarFiltrosAgencias();
      agEl('agFiltroEstado').value = p.estado;
      agEl('agFiltroDest').value = p.dest;
      pintarListaAgencias();
    } else {
      cerrarMenuFila();
      pintarPestanasAgencias();
    }
  });
  agEl('listaEmailsAgencias').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const ag = agenciasLista.find(x => String(x.id) === b.closest('tr')?.dataset.agencia);
    if (!ag) return;
    if (b.classList.contains('lst-menu')) abrirMenuFila(b, ag);
    else abrirFichaAgencia(ag);
  });
  agEl('listaEmailsAgencias').addEventListener('scroll', cerrarMenuFila);
  window.addEventListener('resize', cerrarMenuFila);
  document.addEventListener('click', e => {
    if (menuFilaBoton && !e.target.closest('#lstMenu') && !e.target.closest('.lst-menu')) cerrarMenuFila();
  });

  agEl('agFichaCerrar').addEventListener('click', intentarCerrarFichaAgencia);
  agEl('agFichaGuardar').addEventListener('click', guardarFichaAgencia);
  agEl('agFichaBaja').addEventListener('click', () => darDeBajaAgencia(fichaAgencia.ag.id, fichaAgencia.ag.nombre));
  agEl('agFichaReactivar').addEventListener('click', () => reactivarAgencia(fichaAgencia.ag.id, fichaAgencia.ag.nombre));
  agEl('agFichaAnadir').addEventListener('click', anadirEmailsFicha);
  agEl('agFichaEmail').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); anadirEmailsFicha(); } });
  agEl('agFichaChips').addEventListener('click', e => {
    const b = e.target.closest('[data-quitar]');
    if (!b) return;
    fichaAgencia.emails.splice(Number(b.dataset.quitar), 1);
    pintarDestinatariosFicha();
  });
  // Un clic fuera NO cierra la ficha (solo la ✕ o Escape).
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (menuFilaBoton) { cerrarMenuFila(); return; }
    if (fichaAgencia && !agEl('modalOverlay')?.classList.contains('show')) intentarCerrarFichaAgencia();
  });

  // Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros, y
  // se entra siempre por la pestaña Agencias con los filtros limpios.
  document.querySelectorAll('[data-view="config-emails"]').forEach(el => {
    el.addEventListener('click', () => {
      agVistaActual = 'agencias';
      limpiarFiltrosAgencias();
      cargarEmailsAgencias();
    });
  });
  agEl('btnRecargarAgencias').addEventListener('click', (e) => recargarConGiro(e.currentTarget, cargarEmailsAgencias));

  // ---------------------------------------------------------------
