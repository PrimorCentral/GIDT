// ---------------------------------------------------------------
// Configuración: CC Transporte (direcciones que van siempre en copia
// en TODOS los correos que envía la app: roturas, facturación,
// informes diarios a agencias, reportes mensuales, etc.)
// ---------------------------------------------------------------
// Requiere: sb, escapeHtml, modalAlert, modalConfirm   (supabase-client.js / ui-modal.js)
//           htmlListaCorreos, emailValido              (emails.js, cargado antes)
// Vive dentro de la misma pestaña "Gestión → Agencias", en su propia
// pestaña (js/emails.js).
//
// El envío en sí se hace en js/email-service.js (enviarEmail), que
// añade estas direcciones como CC en cada correo sin que cada sitio
// que llama a enviarEmail() tenga que preocuparse de ello.

async function cargarEmailsCC() {
  const cont = document.getElementById('listaEmailsCC');
  if (!cont) return;
  try {
    const { data, error } = await sb.from('cc_global_emails').select('id, email').eq('activo', true).order('id');
    if (error) throw error;

    // Mismo aspecto que la lista de agencias (htmlListaCorreos, js/emails.js)
    cont.innerHTML = htmlListaCorreos({
      titulo: 'CC Transporte',
      nota: 'Van siempre en copia (CC) en todos los correos que envía la app.',
      filas: data,
      atributoQuitar: 'data-quitar-cc',
      idInput: 'inputNuevoEmailCC',
      idBoton: 'btnAnadirEmailCC',
      placeholder: 'transporte@primor.eu',
      vacio: 'Sin direcciones configuradas.'
    });
    cont.querySelector('.btn-recargar').addEventListener('click', (e) =>
      recargarConGiro(e.currentTarget, () => conCargaGlobal(cargarEmailsCC)));

    cont.querySelectorAll('[data-quitar-cc]').forEach(btn => {
      btn.addEventListener('click', () => quitarEmailCC(Number(btn.dataset.quitarCc), btn.dataset.email));
    });

    const input = document.getElementById('inputNuevoEmailCC');
    const btnAdd = document.getElementById('btnAnadirEmailCC');
    const anadir = async () => {
      const val = input.value.trim();
      if (!val) return;
      if (!emailValido(val)) { await modalAlert('Ese correo no parece correcto.', { titulo: 'Correo no válido' }); return; }
      anadirEmailCC(val);
    };
    btnAdd.addEventListener('click', anadir);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') anadir(); });
  } catch (err) {
    console.error('Error cargando el CC global:', err);
    cont.innerHTML = '<div class="empty"><p style="color:var(--grave);">Error al cargar.</p></div>';
  }
}

async function anadirEmailCC(email) {
  try {
    const { error } = await sb.from('cc_global_emails').insert({ email });
    if (error) throw error;
    cargarEmailsCC();
  } catch (err) {
    console.error('Error añadiendo email al CC global:', err);
    await modalAlert('No se pudo añadir esa dirección (puede que ya exista).', { titulo: 'Error' });
  }
}

async function quitarEmailCC(id, email) {
  const ok = await modalConfirm(`${email}\n\nDejará de ir en copia en los correos que envía la app.`,
    { titulo: 'Quitar destinatario', danger: true, textoOk: 'Quitar' });
  if (!ok) return;
  try {
    const { error } = await sb.from('cc_global_emails').delete().eq('id', id);
    if (error) throw error;
    cargarEmailsCC();
  } catch (err) {
    console.error('Error quitando email del CC global:', err);
    await modalAlert('No se pudo quitar ese destinatario. Inténtalo de nuevo.', { titulo: 'Error' });
  }
}

// Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros.
document.querySelectorAll('[data-view="config-emails"]').forEach(el => {
  el.addEventListener('click', () => { conCargaGlobal(cargarEmailsCC); });
});
