// ---------------------------------------------------------------
// Configuración: CC Transporte (direcciones que van siempre en copia
// en TODOS los correos que envía la app: roturas, facturación,
// informes diarios a agencias, reportes mensuales, etc.)
//
// El envío en sí se hace en js/email-service.js (enviarEmail), que
// añade estas direcciones como CC en cada correo sin que cada sitio
// que llama a enviarEmail() tenga que preocuparse de ello.
// ---------------------------------------------------------------
// Requiere: crearListaCorreos (js/emails.js, cargado antes)
// Es una de las pestañas de Gestión → Agencias. La lista, la ficha y el
// guardado son comunes a Facturación y CC Transporte (js/emails.js).

const cargarEmailsCC = crearListaCorreos({
  vista: 'cc',
  tabla: 'cc_global_emails',
  permiso: 'config_cc_transporte',
  titulo: 'CC Transporte',
  recibe: 'Copia (CC) de todos los correos que envía la app',
  avisoQuitar: 'Dejará de ir en copia en los correos que envía la app.'
});

// Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros.
document.querySelectorAll('[data-view="config-emails"]').forEach(el => {
  el.addEventListener('click', cargarEmailsCC);
});
