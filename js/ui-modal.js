// ---------------------------------------------------------------
  // Modal genérico (sustituye alert / confirm / prompt nativos)
  // ---------------------------------------------------------------
  const modalOverlay   = document.getElementById('modalOverlay');
  const modalIconEl    = document.getElementById('modalIcon');
  const modalTitleEl   = document.getElementById('modalTitle');
  const modalMessageEl = document.getElementById('modalMessage');
  const modalInputEl   = document.getElementById('modalInput');
  const modalBtnOk     = document.getElementById('modalBtnOk');
  const modalBtnCancel = document.getElementById('modalBtnCancel');

  // Se mueve al final del <body> antes de abrirlo: así queda siempre por
  // encima de cualquier otra ventana abierta (p. ej. "Enviando correo…"),
  // y un aviso de error nunca se queda tapado sin poder pulsar Aceptar.
  function _abrirModal() {
    if (modalOverlay.parentNode && modalOverlay !== document.body.lastElementChild) document.body.appendChild(modalOverlay);
    modalOverlay.classList.add('show');
  }
  function _cerrarModal() { modalOverlay.classList.remove('show'); }

  function modalAlert(mensaje, { titulo = 'Aviso', icono = '', danger = false, textoOk = 'Aceptar' } = {}) {
    // Justo después de "Cancelar consulta" (js/carga-global.js), las cargas
    // cortadas acaban en su catch y querrían avisar de un error: se omite.
    if (typeof consultaRecienCancelada === 'function' && consultaRecienCancelada()
        && /error|no se pud|no se ha podido|fall/i.test(`${titulo} ${mensaje}`)) {
      return Promise.resolve();
    }
    return new Promise(resolve => {
      modalIconEl.style.display = icono ? '' : 'none';
      modalIconEl.textContent = icono;
      modalTitleEl.textContent = titulo;
      modalTitleEl.classList.toggle('modal-title-danger', danger);
      // Con danger: cuadro con franja roja arriba, para que se vea bien.
      modalOverlay.querySelector('.modal-box')?.classList.toggle('modal-box-danger', danger);
      modalMessageEl.textContent = mensaje;
      modalInputEl.style.display = 'none';
      modalBtnCancel.style.display = 'none';
      modalBtnOk.textContent = textoOk;
      modalBtnOk.className = danger ? 'btn danger' : 'btn primary';
      _abrirModal();

      const onOk = () => { limpiar(); resolve(); };
      function limpiar() {
        _cerrarModal();
        modalTitleEl.classList.remove('modal-title-danger');
        modalOverlay.querySelector('.modal-box')?.classList.remove('modal-box-danger');
        modalBtnOk.removeEventListener('click', onOk);
      }
      modalBtnOk.addEventListener('click', onOk);
    });
  }

  // esperaSegundos: el botón de aceptar sale apagado con una cuenta atrás.
  function modalConfirm(mensaje, { titulo = 'Confirmar', danger = false, textoOk = 'Aceptar', textoCancel = 'Cancelar', icono = '', esperaSegundos = 0 } = {}) {
    return new Promise(resolve => {
      modalIconEl.style.display = icono ? '' : 'none';
      modalIconEl.textContent = icono;
      modalTitleEl.textContent = titulo;
      // Con danger (eliminar, quitar, anular…): el mismo cuadro rojo que modalAlert.
      modalTitleEl.classList.toggle('modal-title-danger', danger);
      modalOverlay.querySelector('.modal-box')?.classList.toggle('modal-box-danger', danger);
      modalMessageEl.textContent = mensaje;
      modalInputEl.style.display = 'none';
      modalBtnCancel.style.display = '';
      modalBtnCancel.textContent = textoCancel;
      modalBtnOk.textContent = textoOk;
      modalBtnOk.className = danger ? 'btn danger' : 'btn primary';
      _abrirModal();

      // Cuenta atrás: hasta que termina no se puede pulsar el botón de aceptar.
      let temporizador = null;
      if (esperaSegundos > 0) {
        let quedan = esperaSegundos;
        modalBtnOk.disabled = true;
        modalBtnOk.textContent = `${textoOk} (${quedan})`;
        temporizador = setInterval(() => {
          quedan--;
          if (quedan > 0) { modalBtnOk.textContent = `${textoOk} (${quedan})`; return; }
          clearInterval(temporizador);
          modalBtnOk.disabled = false;
          modalBtnOk.textContent = textoOk;
        }, 1000);
      }

      const onOk = () => { limpiar(); resolve(true); };
      const onCancel = () => { limpiar(); resolve(false); };
      function limpiar() {
        _cerrarModal();
        clearInterval(temporizador);
        modalBtnOk.disabled = false;
        modalTitleEl.classList.remove('modal-title-danger');
        modalOverlay.querySelector('.modal-box')?.classList.remove('modal-box-danger');
        modalBtnOk.removeEventListener('click', onOk);
        modalBtnCancel.removeEventListener('click', onCancel);
      }
      modalBtnOk.addEventListener('click', onOk);
      modalBtnCancel.addEventListener('click', onCancel);
    });
  }

  // Pone en marcha una pista de "deslizar para confirmar" (clases .deslizar*):
  // se arrastra el tirador hasta el final; si se suelta antes, vuelve al
  // principio. Con el teclado: Intro o → sobre el tirador confirma.
  // Devuelve una función para desactivarla.
  function activarDeslizador(pista, { textoDeslizar = 'Desliza para confirmar', textoHecho = 'Hecho', alConfirmar, alCancelar } = {}) {
    const tirador = pista.querySelector('.deslizar-tirador');
    const relleno = pista.querySelector('.deslizar-relleno');
    const texto = pista.querySelector('.deslizar-texto');
    const MARGEN = 4;
    let x0 = 0, pos = 0, arrastrando = false, terminado = false;

    texto.textContent = textoDeslizar;
    tirador.textContent = '›';
    tirador.setAttribute('aria-label', textoDeslizar);
    pista.classList.remove('hecho', 'arrastrando', 'volviendo');

    const max = () => pista.clientWidth - tirador.offsetWidth - MARGEN * 2;
    const pintar = p => {
      tirador.style.left = (MARGEN + p) + 'px';
      relleno.style.width = (p + tirador.offsetWidth + MARGEN * 2) + 'px';
    };
    function confirmar() {
      terminado = true;
      pos = max(); pintar(pos);
      pista.classList.add('hecho');
      tirador.textContent = '✓';
      texto.textContent = textoHecho;
      setTimeout(alConfirmar, 450);
    }
    function onDown(e) {
      if (terminado) return;
      arrastrando = true; x0 = e.clientX - pos;
      pista.classList.add('arrastrando'); pista.classList.remove('volviendo');
      tirador.setPointerCapture(e.pointerId);
    }
    function onMove(e) {
      if (!arrastrando) return;
      pos = Math.max(0, Math.min(max(), e.clientX - x0));
      pintar(pos);
    }
    function onUp(e) {
      if (!arrastrando) return;
      arrastrando = false; pista.classList.remove('arrastrando');
      if (e.type === 'pointerup' && pos >= max() * 0.92) confirmar();
      else { pista.classList.add('volviendo'); pos = 0; pintar(0); }
    }
    function onKey(e) {
      if (terminado) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); confirmar(); }
      if (e.key === 'Escape' && alCancelar) { e.preventDefault(); alCancelar(); }
    }
    const eventos = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onUp, keydown: onKey };
    Object.entries(eventos).forEach(([ev, fn]) => tirador.addEventListener(ev, fn));
    pintar(0);
    return () => Object.entries(eventos).forEach(([ev, fn]) => tirador.removeEventListener(ev, fn));
  }

  // Como modalConfirm, pero con preguntas de Sí / No debajo del mensaje para
  // elegir qué más hacer (p. ej. al anular un siniestro: "¿Avisar a la
  // agencia?" y "¿Quitar la incidencia del informe?").
  //   opciones: [{ id, titulo, detalleSi, detalleNo, marcada = true }]
  // Debajo de cada pregunta se explica qué pasa con la respuesta elegida.
  // Con textoDeslizar, en vez de los botones hay que deslizar para confirmar
  // y se cancela con la ✕.
  // Devuelve null si se cancela, o un objeto { [id]: true/false } si se acepta.
  function modalConfirmOpciones(mensaje, opciones = [], { titulo = 'Confirmar', danger = false, textoOk = 'Aceptar', textoCancel = 'Cancelar', icono = '', textoDeslizar = '', textoHecho = 'Hecho' } = {}) {
    return new Promise(resolve => {
      modalIconEl.style.display = icono ? '' : 'none';
      modalIconEl.textContent = icono;
      modalTitleEl.textContent = titulo;
      modalTitleEl.classList.toggle('modal-title-danger', danger);
      modalOverlay.querySelector('.modal-box')?.classList.toggle('modal-box-danger', danger);
      modalMessageEl.textContent = mensaje;
      modalInputEl.style.display = 'none';
      modalBtnCancel.style.display = '';
      modalBtnCancel.textContent = textoCancel;
      modalBtnOk.textContent = textoOk;
      modalBtnOk.className = danger ? 'btn danger' : 'btn primary';

      const lista = document.createElement('div');
      lista.className = 'modal-opciones' + (danger ? ' danger' : '');
      lista.innerHTML = opciones.map((o, i) => {
        const si = o.marcada !== false;
        return `
        <div class="modal-opcion" role="radiogroup" aria-labelledby="modalOpcion${i}">
          <div class="modal-opcion-fila">
            <b id="modalOpcion${i}">${escapeHtml(o.titulo)}</b>
            <span class="modal-sino">
              <label><input type="radio" name="modalOpcion${i}" value="no" ${si ? '' : 'checked'}><span>No</span></label>
              <label><input type="radio" name="modalOpcion${i}" value="si" data-opcion="${escapeHtml(o.id)}" ${si ? 'checked' : ''}><span>Sí</span></label>
            </span>
          </div>
          <small aria-live="polite">${escapeHtml((si ? o.detalleSi : o.detalleNo) || '')}</small>
        </div>`;
      }).join('');
      lista.addEventListener('change', (e) => {
        const caja = e.target.closest('.modal-opcion');
        const o = opciones[Array.from(lista.children).indexOf(caja)];
        if (o) caja.querySelector('small').textContent = (e.target.value === 'si' ? o.detalleSi : o.detalleNo) || '';
      });
      modalOverlay.querySelector('.modal-box')?.classList.add('modal-box-opciones');
      modalMessageEl.after(lista);

      // Pista para deslizar debajo de las preguntas. Sin botones: se cancela
      // con la ✕ de arriba.
      const pista = document.createElement('div');
      const pie = modalBtnOk.parentElement;
      const btnCerrar = document.createElement('button');
      if (textoDeslizar) {
        pista.className = 'deslizar' + (danger ? ' danger' : '');
        pista.innerHTML = '<div class="deslizar-relleno"></div><div class="deslizar-texto"></div><div class="deslizar-tirador" role="button" tabindex="0"></div>';
        lista.after(pista);
        pie.style.display = 'none';
        btnCerrar.type = 'button';
        btnCerrar.className = 'filtros-modal-close modal-opciones-cerrar';
        btnCerrar.textContent = '✕';
        btnCerrar.title = textoCancel;
        btnCerrar.setAttribute('aria-label', textoCancel);
        btnCerrar.addEventListener('click', () => onCancel());
        modalIconEl.before(btnCerrar);
      }
      _abrirModal();
      if (textoDeslizar) activarDeslizador(pista, { textoDeslizar, textoHecho, alConfirmar: () => onOk(), alCancelar: () => onCancel() });

      const onOk = () => {
        const res = {};
        lista.querySelectorAll('[data-opcion]').forEach(cb => { res[cb.dataset.opcion] = cb.checked; });
        limpiar();
        resolve(res);
      };
      const onCancel = () => {
        if (pista.classList.contains('hecho')) return; // ya se ha deslizado
        limpiar();
        resolve(null);
      };
      function limpiar() {
        _cerrarModal();
        lista.remove();
        pista.remove();
        btnCerrar.remove();
        pie.style.display = '';
        modalOverlay.querySelector('.modal-box')?.classList.remove('modal-box-opciones');
        modalTitleEl.classList.remove('modal-title-danger');
        modalOverlay.querySelector('.modal-box')?.classList.remove('modal-box-danger');
        modalBtnOk.removeEventListener('click', onOk);
        modalBtnCancel.removeEventListener('click', onCancel);
      }
      modalBtnOk.addEventListener('click', onOk);
      modalBtnCancel.addEventListener('click', onCancel);
    });
  }

  function modalPrompt(mensaje, { titulo = 'Introduce un valor', placeholder = '', valorInicial = '', tipo = 'text' } = {}) {
    return new Promise(resolve => {
      modalIconEl.style.display = 'none';
      modalTitleEl.textContent = titulo;
      modalMessageEl.textContent = mensaje;
      modalInputEl.style.display = '';
      modalInputEl.type = tipo;
      modalInputEl.placeholder = placeholder;
      modalInputEl.value = valorInicial;
      modalBtnCancel.style.display = '';
      modalBtnCancel.textContent = 'Cancelar';
      modalBtnOk.textContent = 'Aceptar';
      modalBtnOk.className = 'btn primary';
      _abrirModal();
      setTimeout(() => modalInputEl.focus(), 30);

      const onOk = () => { const v = modalInputEl.value; limpiar(); resolve(v); };
      const onCancel = () => { limpiar(); resolve(null); };
      const onKey = (e) => {
        if (e.key === 'Enter') onOk();
        if (e.key === 'Escape') onCancel();
      };
      function limpiar() {
        _cerrarModal();
        modalBtnOk.removeEventListener('click', onOk);
        modalBtnCancel.removeEventListener('click', onCancel);
        modalInputEl.removeEventListener('keydown', onKey);
      }
      modalBtnOk.addEventListener('click', onOk);
      modalBtnCancel.addEventListener('click', onCancel);
      modalInputEl.addEventListener('keydown', onKey);
    });
  }

  function modalSeleccionar(mensaje, opciones, { titulo = 'Seleccionar', textoOk = 'Aceptar', valorInicial = null } = {}) {
    return new Promise(resolve => {
      const modalSelectEl = document.getElementById('modalSelect');
      modalIconEl.style.display = 'none';
      modalTitleEl.textContent = titulo;
      modalMessageEl.textContent = mensaje;
      modalInputEl.style.display = 'none';
      modalSelectEl.innerHTML = opciones.map(o =>
        `<option value="${o.id}" ${valorInicial === o.id ? 'selected' : ''}>${o.nombre}</option>`
      ).join('');
      modalSelectEl.style.display = '';
      modalBtnCancel.style.display = '';
      modalBtnCancel.textContent = 'Cancelar';
      modalBtnOk.textContent = textoOk;
      modalBtnOk.className = 'btn primary';
      _abrirModal();

      // Convierte a número solo si el valor es numérico (p.ej. IDs de
      // agencia); si es texto (p.ej. "leve"/"moderado"/"grave"), se
      // devuelve tal cual.
      const onOk = () => {
        const raw = modalSelectEl.value;
        const v = /^-?\d+$/.test(raw) ? Number(raw) : raw;
        limpiar(); resolve(v);
      };
      const onCancel = () => { limpiar(); resolve(null); };
      function limpiar() {
        _cerrarModal();
        modalSelectEl.style.display = 'none';
        modalBtnOk.removeEventListener('click', onOk);
        modalBtnCancel.removeEventListener('click', onCancel);
      }
      modalBtnOk.addEventListener('click', onOk);
      modalBtnCancel.addEventListener('click', onCancel);
    });
  }

  // NORMA: ningún aviso ni pregunta se cierra pinchando fuera del cuadro;
  // siempre hay que pulsar uno de sus botones. No añadir ese cierre aquí ni
  // en ninguna otra ventana que pida una decisión o tenga datos por guardar.

  document.getElementById('btnSalir').addEventListener('click', async () => {
    if (typeof confirmarDescartarEdicionHistorial === 'function' && !(await confirmarDescartarEdicionHistorial())) return;
    if (typeof confirmarDescartarEdicionGravedadMotivos === 'function' && !(await confirmarDescartarEdicionGravedadMotivos())) return;
    if (!(await modalConfirm('¿Cerrar sesión?', { titulo: 'Cerrar sesión' }))) return;
    sessionStorage.removeItem(SESSION_KEY);
    // Solo esta ventana: sin scope 'local', Supabase cierra TODAS las
    // sesiones de ese usuario (otras ventanas u otros PC con el mismo
    // usuario se quedaban sin sesión y mostraban todo a 0).
    await sb.auth.signOut({ scope: 'local' });
    if (typeof activarVista === 'function') activarVista('inicio');
    mostrarLogin();
  });

  // Comprobación de sesión al cargar
  const sesionActiva = getSesion();
  if (sesionActiva) {
    mostrarApp(sesionActiva);
  } else {
    mostrarLogin();
  }

  // ---------------------------------------------------------------
  // Toasts: avisos flotantes breves (p.ej. "Correo enviado
  // correctamente"), arriba a la derecha. No bloquean la interfaz
  // como los modales de arriba, y se quitan solos a los 3 segundos.
  // ---------------------------------------------------------------
  //
  // Con { posicion: 'abajo' } sale abajo del todo, centrado y animado
  // (sube con rebote, el icono "salta" y una barra se va vaciando hasta
  // que desaparece). Se usa, p. ej., al crear/editar tiendas.
  function mostrarToast(mensaje, { icono = '✓', duracionMs = 3000, posicion = 'arriba' } = {}) {
    const abajo = posicion === 'abajo';
    const idCont = abajo ? 'toastContainerAbajo' : 'toastContainer';
    let cont = document.getElementById(idCont);
    if (!cont) {
      cont = document.createElement('div');
      cont.id = idCont;
      document.body.appendChild(cont);
    }

    const toast = document.createElement('div');
    toast.className = abajo ? 'toast toast-abajo' : 'toast';
    const textoSeguro = typeof escapeHtml === 'function' ? escapeHtml(mensaje) : mensaje;
    toast.innerHTML = `<span class="toast-glyph">${icono}</span><span>${textoSeguro}</span>`
      + (abajo ? `<span class="toast-barra" style="animation-duration:${duracionMs}ms"></span>` : '');
    cont.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      if (abajo) toast.classList.add('hide');
      setTimeout(() => toast.remove(), abajo ? 350 : 200);
    }, duracionMs);
  }
