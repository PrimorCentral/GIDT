// ---------------------------------------------------------------
// Configuración: destinatarios de Facturación (usados al enviar un
// albarán desde el Panel siniestros)
// ---------------------------------------------------------------
// Requiere: sb, escapeHtml, modalAlert, modalConfirm   (supabase-client.js / ui-modal.js)
//           htmlListaCorreos, emailValido              (emails.js, cargado antes)
// Vive dentro de la misma pestaña "Gestión → Agencias", en su propia
// pestaña (js/emails.js).

async function cargarEmailsFacturacion() {
  const cont = document.getElementById('listaEmailsFacturacion');
  if (!cont) return;
  try {
    const { data, error } = await sb.from('facturacion_emails').select('id, email').eq('activo', true).order('id');
    if (error) throw error;

    // Mismo aspecto que la lista de agencias (htmlListaCorreos, js/emails.js)
    cont.innerHTML = htmlListaCorreos({
      titulo: 'Destinatarios de Facturación',
      nota: 'A quién se envía el correo al adjuntar un albarán en el Panel siniestros.',
      filas: data,
      atributoQuitar: 'data-quitar-facturacion',
      idInput: 'inputNuevoEmailFacturacion',
      idBoton: 'btnAnadirEmailFacturacion',
      placeholder: 'facturacion@ejemplo.com',
      vacio: 'Sin destinatarios configurados.'
    });
    cont.querySelector('.btn-recargar').addEventListener('click', (e) =>
      recargarConGiro(e.currentTarget, () => conCargaGlobal(cargarEmailsFacturacion)));

    cont.querySelectorAll('[data-quitar-facturacion]').forEach(btn => {
      btn.addEventListener('click', () => quitarEmailFacturacion(Number(btn.dataset.quitarFacturacion), btn.dataset.email));
    });

    const input = document.getElementById('inputNuevoEmailFacturacion');
    const btnAdd = document.getElementById('btnAnadirEmailFacturacion');
    const anadir = async () => {
      const val = input.value.trim();
      if (!val) return;
      if (!emailValido(val)) { await modalAlert('Ese correo no parece correcto.', { titulo: 'Correo no válido' }); return; }
      anadirEmailFacturacion(val);
    };
    btnAdd.addEventListener('click', anadir);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') anadir(); });
  } catch (err) {
    console.error('Error cargando emails de facturación:', err);
    cont.innerHTML = '<div class="empty"><p style="color:var(--grave);">Error al cargar.</p></div>';
  }
}

async function anadirEmailFacturacion(email) {
  try {
    const { error } = await sb.from('facturacion_emails').insert({ email });
    if (error) throw error;
    cargarEmailsFacturacion();
  } catch (err) {
    console.error('Error añadiendo email de facturación:', err);
    await modalAlert('No se pudo añadir ese destinatario (puede que ya exista).', { titulo: 'Error' });
  }
}

async function quitarEmailFacturacion(id, email) {
  const ok = await modalConfirm(`${email}\n\nDejará de recibir los correos de facturación.`,
    { titulo: 'Quitar destinatario', danger: true, textoOk: 'Quitar' });
  if (!ok) return;
  try {
    const { error } = await sb.from('facturacion_emails').delete().eq('id', id);
    if (error) throw error;
    cargarEmailsFacturacion();
  } catch (err) {
    console.error('Error quitando email de facturación:', err);
    await modalAlert('No se pudo quitar ese destinatario. Inténtalo de nuevo.', { titulo: 'Error' });
  }
}

// Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros.
document.querySelectorAll('[data-view="config-emails"]').forEach(el => {
  el.addEventListener('click', () => { conCargaGlobal(cargarEmailsFacturacion); });
});
