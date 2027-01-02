  // Gestión de usuarios
  // ---------------------------------------------------------------
  let usuariosCache = [];

  const CLAVES_PERMISOS = [
    'informe_dia', 'enviar_informe', 'editar_informes_pasados',
    'panel_siniestros', 'siniestros_dia', 'enviar_facturacion',
    'config_tiendas', 'config_pruebas', 'config_limites', 'config_emails', 'config_facturacion', 'config_cc_transporte',
    'config_gravedad_motivos',
    'gestion_usuarios', 'borrar', 'enviar_reporte_mensual', 'ver_auditoria',
    'ver_log_cambios_informes', 'org_festivos'
  ];

  // Iconos de las acciones de cada fila (los usa js/supervisores.js).
  const USR_ICO = {
    editar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    borrar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>'
  };

  const usEl = (id) => document.getElementById(id);
  const NOMBRES_ROL = { admin: 'Administrador', operador: 'Operador', lectura: 'Lectura' };

  // Nadie puede desactivarse ni borrarse a sí mismo (se quedaría fuera).
  function esMiUsuario(id) {
    const s = getSesion();
    return !!s && String(s.id) === String(id);
  }

  // Permiso real de un usuario de la lista: el administrador los tiene todos,
  // lectura ninguno, y «Tiendas» lleva incluidos los de pruebas y límites.
  function usuarioTienePermiso(u, clave) {
    if (u.rol === 'admin') return true;
    if (u.rol !== 'operador') return false;
    const p = u.permisos || {};
    return !!p[clave] || (PERMISOS_INCLUIDOS_EN_TIENDAS.includes(clave) && !!p.config_tiendas);
  }

  function textoPermisosUsuario(u) {
    if (u.rol === 'admin') return 'Todos';
    if (u.rol !== 'operador') return 'Solo ver';
    return `${CLAVES_PERMISOS.filter(c => usuarioTienePermiso(u, c)).length} de ${CLAVES_PERMISOS.length}`;
  }

  // ---------------- Lista (mismo estilo que Agencias) ----------------
  // Sale cargada al entrar; los filtros se aplican al pulsar Buscar (o
  // Intro) y el buscador de la barra, al escribir.

  const US_PESTANAS = [
    { t: 'Usuarios',        rol: '',         estado: '', n: () => true },
    { t: 'Administradores', rol: 'admin',    estado: '', n: u => u.rol === 'admin' },
    { t: 'Operadores',      rol: 'operador', estado: '', n: u => u.rol === 'operador' },
    { t: 'Lectura',         rol: 'lectura',  estado: '', n: u => u.rol === 'lectura' },
    { t: 'Desactivados',    rol: '',         estado: 'desactivados', n: u => !u.activo }
  ];

  function limpiarFiltrosUsuarios() {
    ['usFiltroTexto', 'usFiltroRol', 'usFiltroPermiso', 'usFiltroEstado', 'usBuscador'].forEach(id => { usEl(id).value = ''; });
  }

  function pintarListaUsuarios() {
    cerrarMenuFila();
    const texto = lstNormalizar(usEl('usFiltroTexto').value);
    const rol = usEl('usFiltroRol').value, permiso = usEl('usFiltroPermiso').value, estado = usEl('usFiltroEstado').value;

    usEl('usPestanas').innerHTML = US_PESTANAS.map((p, i) => {
      const n = usuariosCache.filter(p.n).length;
      return `<button type="button" role="tab" class="lst-libre" data-pestana="${i}" aria-selected="${p.rol === rol && p.estado === estado}">${p.t}<em>${n}</em></button>`;
    }).join('');

    const filtrados = usuariosCache.filter(u =>
      (!rol || u.rol === rol)
      && (!estado || (estado === 'activos') === !!u.activo)
      && (!permiso || usuarioTienePermiso(u, permiso))
      && (!texto || lstNormalizar(`${u.nombre} ${u.usuario}`).includes(texto)));
    const palabras = lstNormalizar(usEl('usBuscador').value).split(/\s+/).filter(Boolean);
    const visibles = filtrados.filter(u => {
      const todo = lstNormalizar(`${u.nombre} ${u.usuario} ${NOMBRES_ROL[u.rol] || u.rol}`);
      return palabras.every(p => todo.includes(p));
    });

    usEl('listaUsuarios').innerHTML = `
      <table>
        <thead><tr><th class="lst-m"></th><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Permisos</th><th>Última conexión</th><th>Estado</th></tr></thead>
        <tbody>${visibles.map(u => {
          const rolTxt = escapeHtml(NOMBRES_ROL[u.rol] || u.rol);
          return `
          <tr data-usuario="${u.id}">
            <td class="lst-m"><button type="button" class="lst-menu lst-libre" aria-label="Menú de ${escapeHtml(u.nombre)}" aria-haspopup="menu" aria-expanded="false"><i></i><i></i><i></i></button></td>
            <td><button type="button" class="lst-link lst-libre" data-abrir>${escapeHtml(u.nombre)}</button></td>
            <td>${escapeHtml(u.usuario)}</td>
            <td>${u.rol === 'admin' ? `<b>${rolTxt}</b>` : rolTxt}</td>
            <td>${textoPermisosUsuario(u)}</td>
            <td>${u.ultima_conexion ? formatearFechaHoraCorta(new Date(u.ultima_conexion)) : '—'}</td>
            <td><span class="lst-p ${u.activo ? 'ok' : ''}">${u.activo ? 'Activo' : 'Desactivado'}</span></td>
          </tr>`;
        }).join('') || `<tr><td colspan="7" class="lst-vacio">${filtrados.length ? 'Nada de la lista coincide con lo que has escrito en el buscador.' : 'No hay usuarios con estos filtros.'}</td></tr>`}</tbody>
      </table>`;
    usEl('usTotal').innerHTML = visibles.length !== filtrados.length
      ? `<b>${visibles.length}</b> de ${filtrados.length}`
      : `Total <b>${filtrados.length}</b>`;
  }

  async function cargarUsuarios() {
    mostrarCargandoGlobal();
    try {
      const { data, error } = await sb
        .from('usuarios')
        .select('id, nombre, usuario, rol, activo, ultima_conexion, permisos')
        .order('nombre', { ascending: true });
      if (error) throw error;
      usuariosCache = data || [];
      pintarListaUsuarios();
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      usuariosCache = [];
      usEl('usTotal').textContent = '';
      usEl('listaUsuarios').innerHTML = '<div class="empty"><p style="color:var(--grave);">Error al cargar usuarios. Pulsa «Recargar» para volver a intentarlo.</p></div>';
    } finally {
      ocultarCargandoGlobal();
    }
  }

  function menuUsuario(u) {
    const yo = esMiUsuario(u.id);
    return [
      { txt: 'Abrir la ficha y los permisos', ico: 'ficha', hacer: () => abrirFichaUsuario(u) },
      !yo && { txt: u.activo ? 'Desactivar' : 'Activar', ico: u.activo ? 'baja' : 'volver', permiso: 'gestion_usuarios', hacer: () => toggleUsuario(u.id, u.activo) },
      !yo && { txt: 'Borrar el usuario', ico: 'borrar', peligro: true, permiso: 'gestion_usuarios', hacer: () => borrarUsuario(u.id) }
    ];
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  async function toggleUsuario(id, activoActual) {
    if (esMiUsuario(id)) return;
    const nuevoEstado = !activoActual;
    const ok = await modalConfirm(
      nuevoEstado ? '¿Activar este usuario?' : '¿Desactivar este usuario? No podrá iniciar sesión.',
      { titulo: nuevoEstado ? 'Activar usuario' : 'Desactivar usuario', danger: !nuevoEstado }
    );
    if (!ok) return;
    try {
      const { error } = await sb.from('usuarios').update({ activo: nuevoEstado }).eq('id', id);
      if (error) throw error;
      const u = usuariosCache.find(x => String(x.id) === String(id));
      if (typeof registrarAccion === 'function') registrarAccion('usuarios', nuevoEstado ? 'Activar usuario' : 'Desactivar usuario', u?.nombre || '');
      cargarUsuarios();
    } catch (err) {
      console.error('Error cambiando estado de usuario:', err);
      await modalAlert('No se pudo actualizar el usuario.', { titulo: 'Error' });
    }
  }

  function leerPermisosDeFormulario(prefijo) {
    const permisos = {};
    CLAVES_PERMISOS.forEach(clave => {
      const el = document.getElementById(`${prefijo}Perm_${clave}`);
      if (!el) return;
      // "Configurar pruebas" / "Configurar límite palets…" forzados por
      // "Tiendas y agencias": se guarda su valor propio (el que tenía
      // antes), no el forzado.
      if (el.dataset.propio != null) permisos[clave] = el.dataset.propio === '1';
      else permisos[clave] = el.checked;
    });
    return permisos;
  }

  // "Tiendas y agencias" incluye "Configurar pruebas" y "Configurar límite
  // palets y límites especiales": con la primera marcada, las otras salen
  // marcadas y bloqueadas. Al quitar Tiendas y agencias, vuelven a como
  // estaban antes.
  const PERMISOS_INCLUIDOS_EN_TIENDAS = ['config_pruebas', 'config_limites'];
  function sincronizarPruebasConTiendas(prefijo) {
    const chkT = document.getElementById(`${prefijo}Perm_config_tiendas`);
    if (!chkT) return;
    PERMISOS_INCLUIDOS_EN_TIENDAS.forEach(clave => {
      const chkP = document.getElementById(`${prefijo}Perm_${clave}`);
      if (!chkP) return;
      const label = chkP.closest('label');
      if (chkT.checked) {
        if (chkP.dataset.propio == null) chkP.dataset.propio = chkP.checked ? '1' : '0';
        chkP.checked = true;
        label?.classList.add('permiso-incluido');
        if (label) label.title = 'Incluido en «Tiendas». Para quitarlo, quita primero ese permiso.';
      } else {
        if (chkP.dataset.propio != null) chkP.checked = chkP.dataset.propio === '1';
        delete chkP.dataset.propio;
        label?.classList.remove('permiso-incluido');
        if (label) label.title = '';
      }
    });
  }
  // Con Tiendas marcado, los incluidos se ven normales (en color) pero no
  // se pueden quitar.
  document.getElementById('euPerm_config_tiendas').addEventListener('change', () => sincronizarPruebasConTiendas('eu'));
  PERMISOS_INCLUIDOS_EN_TIENDAS.forEach(clave => {
    document.getElementById(`euPerm_${clave}`).addEventListener('click', (e) => {
      if (document.getElementById('euPerm_config_tiendas').checked) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    });
  });

  // Nombre legible de un permiso, sacado de la etiqueta del propio
  // formulario (así no hay que mantener dos listas de nombres).
  function etiquetaPermiso(clave) {
    const el = document.getElementById(`euPerm_${clave}`);
    const b = el?.closest('label')?.querySelector('b');
    return (b?.textContent || clave).trim();
  }

  // Lista de cambios de un usuario para el registro de auditoría (lupa):
  // datos básicos, PIN (sin mostrar nunca su valor) y permisos añadidos
  // o quitados.
  function cambiosAuditoriaUsuario(antes, despues, pinCambiado) {
    if (typeof auditoriaCalcularCambios !== 'function') return null;
    const rolTexto = r => (r === 'admin' ? 'Admin' : r === 'operador' ? 'Operador' : r === 'lectura' ? 'Lectura' : r);
    const cambios = auditoriaCalcularCambios([
      { clave: 'nombre', etiqueta: 'Nombre' },
      { clave: 'usuario', etiqueta: 'Usuario' },
      { clave: 'rol', etiqueta: 'Rol', formato: rolTexto },
      { clave: 'activo', etiqueta: 'Activo', formato: v => (v === false ? 'No' : 'Sí') }
    ], antes, despues);
    if (pinCambiado) cambios.push({ campo: 'PIN', antes: '••••', despues: 'PIN cambiado' });

    // Permisos: solo tienen sentido para operadores (el administrador
    // lo puede todo), así que solo se comparan si queda como operador.
    if (despues.rol === 'operador') {
      const permAntes = antes && antes.rol === 'operador' ? (antes.permisos || {}) : {};
      const permDespues = despues.permisos || {};
      CLAVES_PERMISOS.forEach(clave => {
        const a = !!permAntes[clave];
        const d = !!permDespues[clave];
        if (a !== d) {
          cambios.push({
            campo: `Permiso: ${etiquetaPermiso(clave)}`,
            antes: a ? 'Sí' : 'No',
            despues: d ? 'Sí (añadido)' : 'No (quitado)'
          });
        }
      });
    }
    return cambios;
  }

  function fijarPermisosEnFormulario(prefijo, permisos) {
    PERMISOS_INCLUIDOS_EN_TIENDAS.forEach(clave => {
      const chkP = document.getElementById(`${prefijo}Perm_${clave}`);
      if (chkP) delete chkP.dataset.propio;
    });
    CLAVES_PERMISOS.forEach(clave => {
      const el = document.getElementById(`${prefijo}Perm_${clave}`);
      if (el) el.checked = !!(permisos && permisos[clave]);
    });
    sincronizarPruebasConTiendas(prefijo);
  }

  // Permisos a guardar: los del panel solo cuentan para operadores (admin
  // lo puede todo, lectura no puede nada).
  // "Usuario externo" (entrar desde fuera del centro de trabajo) ya no se
  // toca desde la app: es la columna usuarios.usuario_externo, que solo se
  // cambia desde Supabase (un trigger impide cambiarla desde la app). La
  // lee la Edge Function gidt-login.
  function permisosAGuardar(prefijo, rol) {
    return rol === 'operador' ? leerPermisosDeFormulario(prefijo) : {};
  }

  // ---------------- Ficha de usuario (alta y modificación) ----------------
  // Nada se guarda hasta pulsar Guardar. Sin permiso para gestionar
  // usuarios se abre en "solo ver".

  let fichaUsuario = null;   // { u: el usuario o null si es nuevo, puede, base }

  function errorFichaUsuario(texto) {
    usEl('euError').textContent = texto || '';
    usEl('euError').hidden = !texto;
  }

  function casillasPermisos(raiz) {
    return [...raiz.querySelectorAll('input[id^="euPerm_"]')];
  }

  // Lo que depende del rol y de lo marcado: panel de permisos, cuenta y
  // botones "Marcar todo" / "Quitar todo".
  function refrescarFichaUsuario() {
    const rol = usEl('euRol').value;
    usEl('euRolToggle').querySelectorAll('button').forEach(b => b.classList.toggle('activo', b.dataset.rol === rol));
    usEl('euPermisosPanel').hidden = rol !== 'operador';
    if (fichaUsuario && !fichaUsuario.u) usEl('euPin').placeholder = rol === 'admin' ? 'Mínimo 8 dígitos' : 'Mínimo 4 dígitos';
    usEl('euPermisosNota').hidden = rol === 'operador';
    usEl('euPermisosNota').textContent = rol === 'admin'
      ? 'Un administrador tiene acceso a todo: aquí no hay nada que marcar.'
      : 'Con el rol Lectura puede ver la app, pero no cambiar nada: aquí no hay nada que marcar.';
    const todas = casillasPermisos(usEl('euPermisosPanel'));
    usEl('euPermisosTitulo').textContent = `Permisos · ${todas.filter(c => c.checked).length} de ${todas.length}`;
    usEl('euPermisosPanel').querySelectorAll('.usu-grupo').forEach(g => {
      g.querySelector('[data-todo]').textContent = casillasPermisos(g).every(c => c.checked) ? 'Quitar todo' : 'Marcar todo';
    });
  }

  function fotoFichaUsuario() {
    const valor = id => usEl(id).value.trim();
    return JSON.stringify([valor('euNombre'), valor('euUsuario'), valor('euPin'), valor('euRol'), usEl('euActivo').checked, leerPermisosDeFormulario('eu')]);
  }

  function abrirFichaUsuario(u) {
    const puede = tienePermiso('gestion_usuarios');
    const yo = !!u && esMiUsuario(u.id);

    usEl('euIniciales').textContent = u ? String(u.nombre || '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase() : '+';
    usEl('euSup').textContent = !u ? 'Usuario · Nuevo' : u.activo ? 'Usuario · Activo' : 'Usuario · Desactivado';
    usEl('euTitulo').textContent = u ? u.nombre : 'Nuevo usuario';
    usEl('euNombre').value = u?.nombre || '';
    usEl('euUsuario').value = u?.usuario || '';
    usEl('euPin').value = '';
    usEl('euPinTitulo').textContent = u ? 'Nuevo PIN' : 'PIN';
    usEl('euPin').placeholder = u ? 'En blanco, no cambia' : 'Mínimo 4 dígitos';
    usEl('euPinCampo').hidden = !puede;
    usEl('euRol').value = u?.rol || 'operador';
    usEl('euActivo').checked = u ? !!u.activo : true;
    usEl('euActivoFila').hidden = !u;
    usEl('euActivoAyuda').textContent = yo ? 'No puedes desactivar tu propio usuario' : 'Puede entrar en la app';
    fijarPermisosEnFormulario('eu', u?.permisos || {});

    usEl('euCopiar').innerHTML = '<option value="">Copiar de otro usuario…</option>' + usuariosCache
      .filter(x => x.rol === 'operador' && x !== u)
      .map(x => `<option value="${x.id}">${escapeHtml(x.nombre)}</option>`).join('');
    usEl('euCopiar').hidden = !puede;
    usEl('usuarioFichaOverlay').querySelectorAll('.usu-cuerpo input, .usu-ops button').forEach(el => { el.disabled = !puede; });
    if (yo) usEl('euActivo').disabled = true;
    usEl('usuarioFichaOverlay').querySelectorAll('[data-todo]').forEach(b => { b.hidden = !puede; });
    usEl('btnGuardarUsuario').hidden = !puede;
    usEl('btnBorrarUsuario').hidden = !puede || !u || yo;

    errorFichaUsuario('');
    refrescarFichaUsuario();
    fichaUsuario = { u: u || null, puede, base: fotoFichaUsuario() };
    usEl('usuarioFichaOverlay').classList.add('show');
    if (!u) setTimeout(() => usEl('euNombre').focus(), 30);
  }

  function cerrarFichaUsuario() {
    fichaUsuario = null;
    usEl('usuarioFichaOverlay').classList.remove('show');
  }

  async function intentarCerrarFichaUsuario() {
    if (!fichaUsuario || usEl('btnGuardarUsuario').disabled) return;
    if (fichaUsuario.puede && fotoFichaUsuario() !== fichaUsuario.base) {
      const ok = await modalConfirm('Hay cambios sin guardar en la ficha. Si la cierras, se perderán.',
        { titulo: 'Cerrar sin guardar', danger: true, textoOk: 'Cerrar sin guardar', textoCancel: 'Seguir editando' });
      if (!ok) return;
    }
    cerrarFichaUsuario();
  }

  async function guardarFichaUsuario() {
    if (!fichaUsuario?.puede) return;
    const { u, base } = fichaUsuario;
    if (u && fotoFichaUsuario() === base) { cerrarFichaUsuario(); return; }

    const nombre = usEl('euNombre').value.trim();
    const usuario = usEl('euUsuario').value.trim();
    const pin = usEl('euPin').value.trim();
    const rol = usEl('euRol').value;
    errorFichaUsuario('');
    if (!nombre || !usuario) return errorFichaUsuario('Rellena el nombre y el usuario.');
    if (!u && !pin) return errorFichaUsuario('Rellena el PIN.');
    if (pin && pin.length < 4) return errorFichaUsuario('El PIN debe tener al menos 4 dígitos.');
    // Administradores: PIN de 8 dígitos o más. Los cortos que ya existan
    // siguen valiendo hasta que se cambien.
    if (rol === 'admin' && pin && pin.length < 8) return errorFichaUsuario('El PIN de un administrador debe tener al menos 8 dígitos.');
    if (rol === 'admin' && u && u.rol !== 'admin' && !pin) return errorFichaUsuario('Para hacerlo administrador, ponle un PIN nuevo de al menos 8 dígitos.');

    const botones = [usEl('btnGuardarUsuario'), usEl('btnBorrarUsuario')];
    botones.forEach(b => { b.disabled = true; });
    try {
      const datos = { nombre, usuario, rol, permisos: permisosAGuardar('eu', rol) };
      if (pin) datos.pin_hash = await sha256(pin);
      if (u) datos.activo = esMiUsuario(u.id) ? u.activo : usEl('euActivo').checked;

      const { error } = u
        ? await sb.from('usuarios').update(datos).eq('id', u.id)
        : await sb.from('usuarios').insert(datos);
      if (error) {
        if (error.code === '23505') throw new Error('Ese nombre de usuario ya existe.');
        throw error;
      }
      if (typeof registrarAccion === 'function') {
        if (u) registrarAccion('usuarios', 'Editar usuario', `${nombre} (${rol})`, cambiosAuditoriaUsuario(u, datos, !!pin));
        else registrarAccion('usuarios', 'Crear usuario', `${nombre} (${rol})`);
      }
      cerrarFichaUsuario();
      cargarUsuarios();
    } catch (err) {
      console.error('Error guardando el usuario:', err);
      errorFichaUsuario(err.message || 'No se pudo guardar el usuario.');
    } finally {
      botones.forEach(b => { b.disabled = false; });
    }
  }

  // ---------------- Eventos de la lista y la ficha ----------------

  usEl('usFiltroPermiso').innerHTML += CLAVES_PERMISOS.map(c => `<option value="${c}">${escapeHtml(etiquetaPermiso(c))}</option>`).join('');
  usEl('btnNuevoUsuario').addEventListener('click', () => abrirFichaUsuario(null));
  usEl('btnUsBuscar').addEventListener('click', cargarUsuarios);
  usEl('btnUsLimpiar').addEventListener('click', () => { limpiarFiltrosUsuarios(); pintarListaUsuarios(); });
  usEl('usFiltros').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); cargarUsuarios(); }
  });
  usEl('usBuscador').addEventListener('input', pintarListaUsuarios);
  usEl('usPestanas').addEventListener('click', e => {
    const b = e.target.closest('[data-pestana]');
    if (!b) return;
    const p = US_PESTANAS[Number(b.dataset.pestana)];
    limpiarFiltrosUsuarios();
    usEl('usFiltroRol').value = p.rol;
    usEl('usFiltroEstado').value = p.estado;
    pintarListaUsuarios();
  });
  usEl('listaUsuarios').addEventListener('click', e => {
    const b = e.target.closest('button');
    const u = b && usuariosCache.find(x => String(x.id) === b.closest('tr')?.dataset.usuario);
    if (!u) return;
    if (b.classList.contains('lst-menu')) abrirMenuFila(b, menuUsuario(u));
    else abrirFichaUsuario(u);
  });
  usEl('listaUsuarios').addEventListener('scroll', cerrarMenuFila);

  usEl('btnCerrarUsuario').addEventListener('click', intentarCerrarFichaUsuario);
  usEl('btnGuardarUsuario').addEventListener('click', guardarFichaUsuario);
  usEl('btnBorrarUsuario').addEventListener('click', () => borrarUsuario(fichaUsuario.u.id));
  usEl('euRolToggle').addEventListener('click', e => {
    const b = e.target.closest('[data-rol]');
    if (!b) return;
    usEl('euRol').value = b.dataset.rol;
    refrescarFichaUsuario();
  });
  usEl('euPermisosPanel').addEventListener('change', refrescarFichaUsuario);
  usEl('euPermisosPanel').addEventListener('click', e => {
    const b = e.target.closest('[data-todo]');
    if (!b) return;
    const casillas = casillasPermisos(b.closest('.usu-grupo'));
    const poner = !casillas.every(c => c.checked);
    const tiendas = casillas.find(c => c.id === 'euPerm_config_tiendas');
    // «Tiendas» lleva otros dos incluidos y bloqueados: al quitarla hay que
    // soltarlos antes de desmarcarlos.
    if (!poner && tiendas) { tiendas.checked = false; sincronizarPruebasConTiendas('eu'); }
    casillas.forEach(c => { if (c.dataset.propio == null) c.checked = poner; });
    if (poner && tiendas) sincronizarPruebasConTiendas('eu');
    refrescarFichaUsuario();
  });
  usEl('euCopiar').addEventListener('change', e => {
    const de = usuariosCache.find(x => String(x.id) === e.target.value);
    e.target.value = '';
    if (!de) return;
    fijarPermisosEnFormulario('eu', de.permisos || {});
    refrescarFichaUsuario();
    mostrarToast(`Copiados los permisos de ${de.nombre}. Falta guardar.`);
  });
  // Un clic fuera NO cierra la ficha (solo la ✕ o Escape).
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && fichaUsuario && !usEl('modalOverlay')?.classList.contains('show')) intentarCerrarFichaUsuario();
  });

  // ---------------- Borrar usuario ----------------

  async function borrarUsuario(id) {
    if (esMiUsuario(id)) return;
    const u = usuariosCache.find(x => String(x.id) === String(id));
    const ok = await modalConfirm(
      `¿Borrar definitivamente a ${u ? u.nombre : 'este usuario'}? Esta acción no se puede deshacer.`,
      { titulo: 'Borrar usuario', danger: true, textoOk: 'Borrar' }
    );
    if (!ok) return;
    try {
      const { error } = await sb.from('usuarios').delete().eq('id', id);
      if (error) throw error;
      if (typeof registrarAccion === 'function') registrarAccion('usuarios', 'Borrar usuario', u ? u.nombre : '');
      cerrarFichaUsuario();
      cargarUsuarios();
    } catch (err) {
      console.error('Error borrando usuario:', err);
      await modalAlert('No se pudo borrar el usuario.', { titulo: 'Error' });
    }
  }

  // Recargar la tabla SIEMPRE al entrar en la pestaña Usuarios, para ver
  // los cambios hechos por otros compañeros sin reiniciar la app. Se entra
  // siempre con los filtros limpios.
  document.querySelectorAll('[data-view="config-usuarios"]').forEach(el => {
    el.addEventListener('click', () => { limpiarFiltrosUsuarios(); cargarUsuarios(); });
  });
  document.getElementById('btnRecargarUsuarios')?.addEventListener('click', (e) =>
    recargarConGiro(e.currentTarget, cargarUsuarios));

  // ---------------------------------------------------------------


  // ---------------- Mi usuario (cabecera) ----------------
  // Al pulsar el número de usuario de la cabecera (igual que en SALIDAS):
  // datos de la sesión en solo lectura y cambio de la propia contraseña
  // (PIN), pidiendo la actual.

  function abrirModalMiUsuario() {
    const s = getSesion();
    if (!s) return;
    const nombresRol = { admin: 'Administrador', operador: 'Operador', lectura: 'Lectura' };
    document.getElementById('muNombre').value = s.nombre || '';
    document.getElementById('muUsuario').value = s.usuario || '';
    document.getElementById('muRol').value = nombresRol[s.rol] || s.rol || '';

    // Las etiquetas de los permisos se sacan del formulario de "Editar
    // usuario", así no hay que mantener otra lista con los mismos textos.
    const cont = document.getElementById('muPermisos');
    if (s.rol === 'admin') {
      cont.innerHTML = '<span class="mu-pill">Acceso a todo (Administrador)</span>';
    } else {
      const permisos = s.permisos || {};
      const etiquetas = CLAVES_PERMISOS.filter(c => permisos[c]).map(c => {
        const b = document.getElementById('euPerm_' + c)?.closest('label')?.querySelector('b');
        return b ? b.textContent.trim() : c;
      });
      cont.innerHTML = etiquetas.length
        ? etiquetas.map(e => `<span class="mu-pill">${escapeHtml(e)}</span>`).join('')
        : '<span class="mu-vacio">Sin permisos adicionales asignados.</span>';
    }

    ['muPinActual', 'muPinNuevo', 'muPinRepetir'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('muPinNuevo').placeholder = s.rol === 'admin' ? 'Mínimo 8 dígitos' : 'Mínimo 4 dígitos';
    document.getElementById('muError').style.display = 'none';
    document.getElementById('btnGuardarMiUsuario').disabled = false;
    document.getElementById('miUsuarioModalOverlay').classList.add('show');
  }

  function cerrarModalMiUsuario() {
    document.getElementById('miUsuarioModalOverlay').classList.remove('show');
  }

  async function guardarMiPin() {
    const s = getSesion();
    if (!s) return;
    const actual = document.getElementById('muPinActual').value.trim();
    const nuevo = document.getElementById('muPinNuevo').value.trim();
    const repetir = document.getElementById('muPinRepetir').value.trim();
    const errEl = document.getElementById('muError');
    const fallo = (msg, idFoco) => {
      errEl.textContent = msg;
      errEl.style.display = 'block';
      if (idFoco) document.getElementById(idFoco).focus();
    };
    errEl.style.display = 'none';

    if (!actual) return fallo('Escribe tu contraseña actual.', 'muPinActual');
    if (!nuevo || nuevo.length < 4) return fallo('La contraseña nueva debe tener al menos 4 dígitos.', 'muPinNuevo');
    if (s.rol === 'admin' && nuevo.length < 8) return fallo('La contraseña de un administrador debe tener al menos 8 dígitos.', 'muPinNuevo');
    if (nuevo !== repetir) return fallo('Las dos contraseñas nuevas no coinciden.', 'muPinRepetir');
    if (nuevo === actual) return fallo('La contraseña nueva es igual que la actual.', 'muPinNuevo');

    const btn = document.getElementById('btnGuardarMiUsuario');
    btn.disabled = true;
    try {
      const { data, error } = await sb.from('usuarios').select('pin_hash').eq('id', s.id).maybeSingle();
      if (error) throw error;
      if (!data || data.pin_hash !== await sha256(actual)) {
        return fallo('La contraseña actual no es correcta.', 'muPinActual');
      }
      const { error: errUpd } = await sb.from('usuarios').update({ pin_hash: await sha256(nuevo) }).eq('id', s.id);
      if (errUpd) throw errUpd;
      if (typeof registrarAccion === 'function') {
        registrarAccion('usuarios', 'Cambiar su contraseña', s.nombre || s.usuario);
      }
      cerrarModalMiUsuario();
      mostrarToast('Contraseña actualizada');
    } catch (err) {
      console.error('Error cambiando la contraseña:', err);
      fallo(err.message || 'No se pudo cambiar la contraseña.');
    } finally {
      btn.disabled = false;
    }
  }

  document.getElementById('userChipUsuario')?.addEventListener('click', abrirModalMiUsuario);
  document.getElementById('btnCerrarMiUsuario')?.addEventListener('click', cerrarModalMiUsuario);
  document.getElementById('btnCancelarMiUsuario')?.addEventListener('click', cerrarModalMiUsuario);
  document.getElementById('btnGuardarMiUsuario')?.addEventListener('click', guardarMiPin);
  document.getElementById('muPinRepetir')?.addEventListener('keydown', e => { if (e.key === 'Enter') guardarMiPin(); });
