// ---------------------------------------------------------------
// Configuración: destinatarios de Facturación (usados al enviar un
// albarán desde el Panel siniestros)
// ---------------------------------------------------------------
// Requiere: crearListaCorreos (js/emails.js, cargado antes)
// Es una de las pestañas de Gestión → Agencias. La lista, la ficha y el
// guardado son comunes a Facturación y CC Transporte (js/emails.js).

const cargarEmailsFacturacion = crearListaCorreos({
  vista: 'facturacion',
  tabla: 'facturacion_emails',
  permiso: 'config_facturacion',
  titulo: 'Facturación',
  recibe: 'El correo que se envía al adjuntar un albarán en el Panel siniestros',
  avisoQuitar: 'Dejará de recibir los correos de facturación.'
});

// Se recarga SIEMPRE al entrar, para ver cambios de otros compañeros.
document.querySelectorAll('[data-view="config-emails"]').forEach(el => {
  el.addEventListener('click', cargarEmailsFacturacion);
});
