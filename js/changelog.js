// ---------------------------------------------------------------
// GIDT · js/changelog.js — Historial de versiones (pestaña "Novedades"
// de la ventana "Acerca de", js/acerca-de.js).
//
// Con cada versión nueva: añadir una entrada ARRIBA del todo (la más
// reciente primero) y subir version.json al mismo número.
// tipo: 'nuevo' | 'mejora' | 'correccion'
// fecha: 'AAAA-MM-DD'
// Redacción en impersonal (la lee todo el equipo).
// ---------------------------------------------------------------
const CHANGELOG_GIDT = [
  {
    version: '1.9.8',
    fecha: '2027-01-02',
    cambios: [
      { tipo: 'nuevo',      texto: 'Panel siniestros: los siniestros ya no se eliminan, se anulan; se conservan con sus fotos, documentos y seguimiento' },
      { tipo: 'nuevo',      texto: 'Panel siniestros: al anular un siniestro se pregunta si avisar a la agencia y si quitar la incidencia del informe, y se confirma deslizando' },
      { tipo: 'nuevo',      texto: 'Usuarios: al dar de alta o editar un usuario se pueden copiar los permisos de otro' },
      { tipo: 'mejora',     texto: 'Permisos: «Borrar registros» pasa a llamarse «Borrar y anular» y es necesario para anular un siniestro' },
      { tipo: 'mejora',     texto: 'Nuevo diseño de las pantallas Agencias, Supervisores y Usuarios, con filtros, pestañas, buscador y ficha' },
      { tipo: 'mejora',     texto: 'Registro de auditoría: queda anotado quién anula cada siniestro y si se quitó la incidencia del informe' },
      { tipo: 'correccion', texto: 'Se ha corregido un problema que impedía cerrar el aviso «Sin permiso» a los usuarios de solo lectura' }
    ]
  },
  {
    version: '1.9.7',
    fecha: '2026-12-30',
    cambios: [
      { tipo: 'nuevo',      texto: 'Importar cobros: nueva ventana de verificación, con los siniestros que coinciden con el Excel y siguen pendientes, y los que no aparecen en él' },
      { tipo: 'nuevo',      texto: 'Importar cobros: se puede descargar la comprobación en un Excel con resumen, totales por agencia y una hoja para cada resultado' },
      { tipo: 'nuevo',      texto: 'Importar cobros: se avisa cuando la factura del Excel parece tener una errata' },
      { tipo: 'nuevo',      texto: 'Panel siniestros: al adjuntar una factura, se avisa si es de otro albarán o si ya está en otro siniestro' },
      { tipo: 'mejora',     texto: 'Los menús de la barra superior se abren solos al pasar el ratón por encima' },
      { tipo: 'mejora',     texto: 'Los avisos y las confirmaciones ya no se cierran al pulsar fuera de la ventana' },
      { tipo: 'mejora',     texto: 'Los archivos que se descargan llevan la fecha en formato día-mes-año' }
    ]
  },
  {
    version: '1.9.6',
    fecha: '2026-12-29',
    cambios: [
      { tipo: 'nuevo', texto: 'Panel siniestros: la cabecera muestra la fecha y la hora de la última actualización de cobros' },
      { tipo: 'nuevo', texto: 'Importar cobros: si no hay ningún siniestro que marcar, el botón «Cobros al día» permite actualizar igualmente esa fecha' },
      { tipo: 'nuevo', texto: 'Tiendas: nueva opción «Cierre definitivo» en Editar tienda, para las tiendas que cierran y no volverán a abrir; sus incidencias y siniestros se conservan' },
      { tipo: 'nuevo', texto: 'Tiendas: nuevo listado «Ver tiendas cerradas» en Filtros, desde el que se puede reabrir una tienda o anular su cierre' }
    ]
  },
  {
    version: '1.9.5',
    fecha: '2026-12-24',
    cambios: [
      { tipo: 'nuevo',      texto: 'Nueva pantalla Gestión → Organización → Festivos: calendario de festivos, con buscador para añadir los oficiales, y apertura de cada tienda en cada festivo' },
      { tipo: 'nuevo',      texto: 'Nuevo permiso «Festivos»: permite gestionar los festivos y las aperturas; sin él, la pantalla solo se puede consultar' },
      { tipo: 'nuevo',      texto: 'Siniestros del día y Panel siniestros: se puede enviar un siniestro a la agencia sin fotos; antes de enviarlo sale una advertencia' },
      { tipo: 'mejora',     texto: 'Siniestros del día: si todavía se están subiendo fotos, se avisa para que el correo no salga sin ellas' },
      { tipo: 'mejora',     texto: 'Informes: el motivo «No entregan sin motivo» pasa a mostrarse como «Otros motivos»' },
      { tipo: 'mejora',     texto: 'Tiendas: nueva casilla «Sin límite» en Límite palets; esas tiendas salen con «NO» en la tabla y en los Excel' },
      { tipo: 'correccion', texto: 'Los siniestros anulados ya no cuentan como recogidas pendientes o vencidas' },
      { tipo: 'correccion', texto: 'Se ha corregido un problema de aspecto en el correo de actualización del informe a las agencias' }
    ]
  },
  {
    version: '1.9.4',
    fecha: '2026-11-24',
    cambios: [
      { tipo: 'nuevo',  texto: 'Tiendas: nueva hora especial por fechas (estrella junto a Hora prevista), con su propia hora para días concretos; mientras dura, manda sobre la hora prevista y el horario por días' },
      { tipo: 'mejora', texto: 'Tiendas: la tabla marca con una estrella las tiendas con hora especial (naranja si está en vigor ese día) y el Informe del día ya sale con la hora cambiada' }
    ]
  },
  {
    version: '1.9.3',
    fecha: '2026-11-23',
    cambios: [
      { tipo: 'mejora', texto: 'Los correos de siniestros a las agencias y a Facturación dejan de llevar el Nº de siniestro y vuelven a su formato anterior' }
    ]
  },
  {
    version: '1.9.2',
    fecha: '2026-11-19',
    cambios: [
      { tipo: 'nuevo',  texto: 'Informe del día: si se modifica un informe ya enviado, se puede mandar a las agencias una actualización solo con las tiendas que han cambiado (nuevas, modificadas o anuladas), o indicar que no hace falta' },
      { tipo: 'nuevo',  texto: 'Historial de informes: al terminar de editar un informe ya enviado, se pregunta si se quieren enviar las actualizaciones a las agencias' },
      { tipo: 'mejora', texto: 'Informe del día: una vez enviado, el informe queda bloqueado y se modifica con el botón Editar, para evitar cambios por error' },
      { tipo: 'mejora', texto: 'Log de cambios: cada cambio indica si se ha comunicado a la agencia' }
    ]
  },
  {
    version: '1.9.1',
    fecha: '2026-11-19',
    cambios: [
      { tipo: 'nuevo',      texto: 'Panel siniestros: si un siniestro ya enviado cambia de tipo en el informe (se añaden o se quitan roturas o faltas), se avisa y se puede mandar a la agencia un correo de actualización o indicar que no hace falta' },
      { tipo: 'nuevo',      texto: 'Al anular un siniestro, también desde Importar cobros, se puede avisar a la agencia por correo y quitar sus motivos del informe' },
      { tipo: 'nuevo',      texto: 'Los correos de siniestros a las agencias y a Facturación llevan el Nº de siniestro' },
      { tipo: 'nuevo',      texto: 'Tiendas: los límites especiales de palets admiten la opción «Sin límite»' },
      { tipo: 'mejora',     texto: 'Nueva ventana de carga en todas las pantallas; si tarda más de 10 segundos, se puede cancelar la consulta' },
      { tipo: 'mejora',     texto: 'Inicio: nueva tarea pendiente con los siniestros modificados que falta reenviar a la agencia' },
      { tipo: 'mejora',     texto: 'Historial de informes: al editar un informe con filtros, la tienda que deja de cumplirlos no desaparece al momento, igual que en el Informe del día' },
      { tipo: 'mejora',     texto: 'Panel siniestros: la ventana Exportar a PDF ya no necesita scroll cuando hay un filtro activo' },
      { tipo: 'correccion', texto: 'Los avisos de error ya no quedan tapados por la ventana de envío; además, si un envío tarda demasiado, se puede cerrar esa ventana' },
      { tipo: 'correccion', texto: 'Se ha corregido un espacio de más en el correo de roturas y faltas' }
    ]
  },
  {
    version: '1.9.0',
    fecha: '2026-11-12',
    cambios: [
      { tipo: 'nuevo',  texto: 'Nueva pantalla Gestión → Supervisores: alta de supervisores con nombre abreviado, nombre completo, correo electrónico y teléfono' },
      { tipo: 'nuevo',  texto: 'Tiendas: el campo Supervisor/a pasa a ser una lista con los supervisores dados de alta' },
      { tipo: 'mejora', texto: 'El menú Configuración pasa a llamarse Gestión, con Tiendas, Agencias y Tipos incidencias (antes Gestión de tiendas, Gestión de agencias y Gravedad de motivos)' },
      { tipo: 'mejora', texto: 'Permisos: «Tiendas y agencias» pasa a llamarse «Tiendas» (incluye Supervisores) y «Emails y nombre comercial» pasa a llamarse «Agencias»' },
      { tipo: 'mejora', texto: 'Tiendas: la estrella del límite especial de palets solo sale en naranja cuando el límite está en vigor ese día; si está configurado pero aún no ha empezado, sale en gris' },
      { tipo: 'mejora', texto: 'Registro de auditoría: 30 acciones por página, con la cabecera fija, y nuevas categorías Agencias y Supervisores' },
      { tipo: 'mejora', texto: 'Tipos incidencias: nuevo aviso al guardar los cambios' }
    ]
  },
  {
    version: '1.8.9',
    fecha: '2026-11-07',
    cambios: [
      { tipo: 'nuevo',      texto: 'Gestión de tiendas: límite especial de palets por fechas. Se configura desde la estrella del campo Límite palets en Editar tienda y admite varios periodos; entre esas fechas manda sobre cualquier otro límite, también en SALIDAS. Los periodos ya pasados se quitan solos' },
      { tipo: 'nuevo',      texto: 'Gestión de tiendas: las tiendas con límite especial muestran una estrella en la columna Límite palets; al pasar el ratón se ven los palets y las fechas' },
      { tipo: 'nuevo',      texto: 'Gestión de tiendas: nuevo filtro «Límites palets especiales». El de entrega LXV pasa a llamarse «Tiendas LXV»' },
      { tipo: 'nuevo',      texto: 'Nuevo permiso «Configurar límite palets y límites especiales»: permite cambiar el límite de palets y los límites especiales de una tienda sin poder modificar el resto de su ficha' },
      { tipo: 'mejora',     texto: 'El permiso «Tiendas y agencias» incluye ya «Configurar pruebas» y «Configurar límite palets y límites especiales»' },
      { tipo: 'mejora',     texto: 'Editar tienda: si otra persona ha guardado la misma tienda mientras estaba abierta, se avisa y no se pierden sus cambios' },
      { tipo: 'mejora',     texto: 'Si la sesión caduca con la aplicación abierta, se avisa y se vuelve al inicio de sesión' },
      { tipo: 'correccion', texto: 'Al cerrar sesión ya no se cierran también las sesiones del mismo usuario abiertas en otras ventanas u ordenadores' }
    ]
  },
  {
    version: '1.8.8',
    fecha: '2026-11-07',
    cambios: [
      { tipo: 'nuevo',  texto: 'Nuevo permiso "Configurar pruebas": permite configurar las entregas de prueba de una tienda sin poder modificar el resto de su ficha' },
      { tipo: 'nuevo',  texto: 'Panel siniestros: nuevo botón "Importar cobros" para marcar los siniestros cobrados o anulados a partir del Excel de contabilidad' },
      { tipo: 'mejora', texto: 'Informe del día: Utilidades muestra también las entregas de prueba de hoy' },
      { tipo: 'mejora', texto: 'Panel siniestros: al borrar un siniestro solo se quitan de la incidencia sus motivos; si tenía otros, la incidencia se conserva' },
      { tipo: 'mejora', texto: 'El permiso "Usuario externo" ya no aparece en la ficha de usuario' }
    ]
  },
  {
    version: '1.8.7',
    fecha: '2026-11-05',
    cambios: [
      { tipo: 'nuevo',  texto: 'Nueva pantalla Análisis → Incidencias por comunidad: total anual por comunidad y por tienda, mes a mes, con descarga en Excel' },
      { tipo: 'nuevo',  texto: 'Reporte mensual: nuevo botón "Informe anual" para descargar el Excel del año por comunidades y tiendas' },
      { tipo: 'nuevo',  texto: 'Se han incorporado las incidencias de 2025 y de 2026 anteriores a GIDT, para poder consultarlas por comunidad' },
      { tipo: 'nuevo',  texto: 'Gestión de tiendas: nuevo campo obligatorio Comunidad, con su filtro' },
      { tipo: 'nuevo',  texto: 'Gestión de tiendas: nueva sección Campos especiales con Entrega LXV, y filtro "Solo tiendas con entrega LXV"' },
      { tipo: 'mejora', texto: 'Reporte mensual: filtro por comunidad, también al exportar a PDF' },
      { tipo: 'mejora', texto: 'Reporte mensual: la ventana de filtros muestra dos filtros por línea' },
      { tipo: 'mejora', texto: 'Editar tienda: nueva distribución de los campos de ubicación' },
      { tipo: 'mejora', texto: 'Siniestros del día: la ventana del siniestro ya no se cierra al pulsar fuera de ella' }
    ]
  },
  {
    version: '1.8.6',
    fecha: '2026-11-04',
    cambios: [
      { tipo: 'nuevo',  texto: 'Nuevo motivo de incidencia: Palet remontado, también en el Reporte mensual y en los PDF' },
      { tipo: 'nuevo',  texto: 'Gravedad de motivos: se pueden añadir motivos nuevos y cambiar el color de cada código del Reporte mensual' },
      { tipo: 'nuevo',  texto: 'Panel siniestros: se pueden añadir siniestros sin tienda, por ejemplo de una agencia ocasional' },
      { tipo: 'nuevo',  texto: 'Nueva ventana "Mi usuario" al pulsar el usuario de la cabecera, para consultar los datos propios y cambiar la contraseña' },
      { tipo: 'mejora', texto: 'Panel siniestros: si otro usuario modifica un siniestro mientras se tiene abierto, se avisa al guardar y no se pierden sus cambios' },
      { tipo: 'mejora', texto: 'Registro de auditoría: las acciones sobre siniestros indican el Nº de siniestro' },
      { tipo: 'mejora', texto: 'Nuevo diseño de la cabecera, de la lista de usuarios y de las ventanas de usuario' },
      { tipo: 'mejora', texto: 'Ajustes en la pantalla de inicio de sesión' },
      { tipo: 'correccion', texto: 'Se ha corregido un problema en el texto de algunos correos de siniestros' }
    ]
  },
  {
    version: '1.8.5',
    fecha: '2026-10-20',
    cambios: [
      { tipo: 'mejora', texto: 'Nueva pantalla de inicio de sesión' },
      { tipo: 'mejora', texto: 'Inicio de sesión: el campo PIN pasa a llamarse Contraseña. El navegador ya no recuerda el usuario ni avisa de "contraseña no segura"' },
      { tipo: 'nuevo',  texto: 'Gestión de tiendas: nuevos filtros por Supervisor/a y por Provincia, que se pueden combinar con los de Agencias, Tránsito y Tiendas' },
      { tipo: 'mejora', texto: 'Gestión de tiendas: nuevo orden de columnas (Nº, Nombre, Dirección, Provincia, C.P, Hora entrega, Hora límite, Límite palets, Tránsito, Supervisor/a…) y textos centrados en la tabla' },
      { tipo: 'correccion', texto: 'Se ha corregido un problema en el registro de siniestros del día que podía hacer que los contadores de pendientes no coincidieran' }
    ]
  },
  {
    version: '1.8.4',
    fecha: '2026-10-17',
    cambios: [
      { tipo: 'nuevo',  texto: 'Informe del día: cuando no hay ninguna incidencia, el botón pasa a "✅ Cerrar sin incidencias". El informe queda como CERRADO SIN INCIDENCIAS, no se envía ningún correo a las agencias y el Reporte mensual cuenta ese día como OK' },
      { tipo: 'mejora', texto: 'Si después de cerrar el informe sin incidencias se registra alguna, vuelve el botón "Enviar informe" y se avisa en Tareas pendientes' },
      { tipo: 'nuevo',  texto: 'Gestión de tiendas, lista Aperturas: botón 🚚 junto a Activar para volcar o quitar la tienda de los conteos de SALIDAS, con confirmación; se puede usar sin el permiso de editar tiendas' },
      { tipo: 'mejora', texto: 'Las confirmaciones de eliminar, quitar o anular se muestran en el cuadro rojo' },
      { tipo: 'correccion', texto: 'Desde las listas de los contadores de Gestión de tiendas ya no se puede abrir Editar tienda sin el permiso correspondiente' },
      { tipo: 'correccion', texto: 'Detalle del siniestro: los botones Cerrar y PDF se pueden usar sin permiso de Panel siniestros, ya que solo sirven para ver o imprimir' },
      { tipo: 'correccion', texto: 'Utilidades del informe del día: las entregas especiales también respetan el permiso de editar el informe' }
    ]
  },
  {
    version: '1.8.3',
    fecha: '2026-10-16',
    cambios: [
      { tipo: 'mejora', texto: 'Detalle del siniestro: nueva barra de título arriba, como en Editar tienda, con el Nº del siniestro, la última modificación (quién y cuándo) y los botones Eliminar, PDF, Cerrar y Guardar' },
      { tipo: 'mejora', texto: 'Detalle del siniestro: los campos ya no se guardan solos; se guardan con el botón Guardar, que está apagado mientras no hay cambios y se pone en naranja en cuanto se cambia algo. Fotos, factura, albarán y justificante se siguen guardando al momento al subirlos' },
      { tipo: 'mejora', texto: 'Detalle del siniestro: al cerrar con cambios sin guardar se avisa antes de perderlos' },
      { tipo: 'mejora', texto: 'Editar tienda: el botón Guardar está apagado mientras no hay cambios, y al pulsar Cancelar con cambios sin guardar se avisa antes de perderlos' }
    ]
  },
  {
    version: '1.8.2',
    fecha: '2026-10-16',
    cambios: [
      { tipo: 'nuevo',  texto: 'Las tiendas de GIDT se sincronizan solas con SALIDAS: al crear una tienda o cambiar su número, nombre, límite de palets o tránsito, el cambio llega a SALIDAS automáticamente, y al quitarla sale de sus rutas' },
      { tipo: 'nuevo',  texto: 'En Editar tienda, la tarjeta de estado indica si la tienda está en SALIDAS y en cuántas rutas, con la opción "volver a comprobar"' },
      { tipo: 'nuevo',  texto: 'Botón "📤 Volcar a SALIDAS" para mandar a SALIDAS una tienda en apertura sin activarla todavía en GIDT; "✕ Quitar de SALIDAS" solo aparece con la tienda en apertura o de baja' },
      { tipo: 'mejora', texto: '"Horario por días" y "Cambiar agencia" pasan de la lista de tiendas al modal Editar tienda (en la sección Entrega y junto al campo Agencia); si hay cambios sin guardar, se avisa antes de abrirlos' },
      { tipo: 'mejora', texto: 'En la lista de Gestión de tiendas solo quedan los botones de subir, bajar y editar; para dejar de servir una tienda se usa la baja temporal' },
      { tipo: 'mejora', texto: 'El Nº de tienda no se puede modificar una vez grabado, porque es lo que enlaza la tienda con SALIDAS' },
      { tipo: 'mejora', texto: 'Al crear una tienda nueva, la opción "En apertura" viene marcada por defecto' },
      { tipo: 'mejora', texto: 'En Editar tienda y Nueva tienda, los botones de la cabecera llevan el icono arriba y el texto debajo' },
      { tipo: 'mejora', texto: 'Los contadores de Gestión de tiendas pasan a llamarse "Tiendas activas" y "Reparto sábados"' }
    ]
  },
  {
    version: '1.8.1',
    fecha: '2026-10-16',
    cambios: [
      { tipo: 'nuevo',      texto: 'Tiendas en apertura: en Gestión de tiendas se puede dar de alta una tienda que aún no ha abierto (tarjeta "En apertura", con fecha prevista opcional), para tener sus datos; no sale en el Informe del día, el Historial, el Reporte mensual ni el Panel siniestros hasta que se activa' },
      { tipo: 'nuevo',      texto: 'Botón "Activar tienda" en la ficha de la tienda y en la lista de Aperturas: pide la fecha de apertura real y desde ese día la tienda empieza a contar como activa; para activarla la ficha tiene que estar completa' },
      { tipo: 'nuevo',      texto: 'Nuevo contador "Aperturas" en Gestión de tiendas, con la lista de las tiendas que aún no han abierto' },
      { tipo: 'nuevo',      texto: 'Nuevo botón "Filtros" en Gestión de tiendas para filtrar por agencias, tránsito y tiendas; con el filtro activo se indica cuántas tiendas se muestran de cuántas' },
      { tipo: 'mejora',     texto: 'Al exportar el Excel detallado con un filtro activo, se pregunta si exportar solo las tiendas filtradas o todas; las tiendas en apertura salen en el detallado con fondo gris y no salen en el resumido' },
      { tipo: 'nuevo',      texto: 'Botón 🕓 en Editar tienda con el historial de cambios de esa tienda (quién la creó, ediciones con el detalle de antes y después, bajas, cambios de agencia…), visible para todos sin necesidad del permiso de Auditoría' },
      { tipo: 'mejora',     texto: 'Los cambios de cada tienda quedan registrados con la propia tienda, así que su historial se mantiene completo aunque cambie de nombre' },
      { tipo: 'mejora',     texto: 'La cabecera de Gestión de tiendas cabe en una sola línea, con los contadores centrados' }
    ]
  },
  {
    version: '1.8.0',
    fecha: '2026-10-12',
    cambios: [
      { tipo: 'mejora', texto: 'Seguridad mejorada: el almacenamiento de archivos de siniestros (fotos, facturas, albaranes y justificantes de recogida) pasa a ser privado; solo se puede consultar, subir o eliminar con una sesión autenticada en GIDT, y los enlaces directos ya no son accesibles desde fuera de la aplicación' },
      { tipo: 'mejora', texto: 'Acceso a documentos mediante enlaces firmados temporales: cada vez que se abre una foto o un documento se genera un enlace de acceso con una validez de una hora' },
      { tipo: 'mejora', texto: 'Los adjuntos de los correos a agencias y a facturación se obtienen de forma segura desde el servidor, sin depender de enlaces públicos' },
      { tipo: 'nuevo',  texto: 'Nueva ventana de actualización animada, que muestra la versión instalada y la nueva junto con el progreso de la actualización' }
    ]
  },
  {
    version: '1.7.9',
    fecha: '2026-10-12',
    cambios: [
      { tipo: 'nuevo',      texto: 'Los siniestros de días anteriores que se quedaron sin enviar a la agencia aparecen en Tareas pendientes como tarea urgente, siempre la primera, con los botones "Enviar ahora" y "Ver en historial"; al enviarlos se usa la fecha del informe original y se dan de alta en el Panel siniestros' },
      { tipo: 'mejora',     texto: 'La tarjeta "Siniestros sin enviar a la agencia" de Inicio cuenta también los de días anteriores, y al pulsarla abre el Historial de siniestros en el día correspondiente' },
      { tipo: 'mejora',     texto: 'Una vez enviado el informe del día, el botón pasa a "Volver a enviar el informe"; al reenviarlo, la ventana indica a qué hora se envió la primera vez y el botón espera 10 segundos antes de poder pulsarse' },
      { tipo: 'correccion', texto: 'Las incidencias con un motivo pendiente de confirmar junto a otro motivo mantienen su color de "pendiente" en todas las pantallas' },
      { tipo: 'correccion', texto: 'Al quitar el albarán de un siniestro, el paso "Albarán enviado a facturación" del seguimiento vuelve a quedar pendiente' },
      { tipo: 'correccion', texto: 'Al añadir o quitar Faltas o Rotura desde el Historial de informes diarios en una incidencia que ya tenía siniestro, el Panel siniestros actualiza su tipo' },
      { tipo: 'nuevo',      texto: 'Nuevo filtro "Motivo" en Reportes mensuales, con cada código y su color: solo se muestran las tiendas con esos motivos y el total cuenta solo esos; también se aplica al exportar con el filtro activo (no al enviar a las agencias)' },
      { tipo: 'correccion', texto: 'En el PDF del Reporte mensual, los avisos "Cambia a:" y "Antes:" de un cambio de agencia van en una sola línea y ya no hacen la fila de la tienda el doble de alta' }
    ]
  },
  {
    version: '1.7.8',
    fecha: '2026-10-08',
    cambios: [
      { tipo: 'correccion', texto: 'En el Informe del día, al cambiar un motivo pendiente (como "RETRASO PDTE CONFIRMAR") por el definitivo, ya no se borran las observaciones ni desaparece la tienda de la lista filtrada; la incidencia solo se elimina si se cierra el desplegable sin ningún motivo marcado' },
      { tipo: 'mejora',     texto: 'Con filtros activos en el Informe del día, si una tienda deja de cumplirlos al cambiar su motivo, se queda unos segundos en la lista con una cuenta atrás para poder retocar las observaciones; la cuenta se pausa mientras se escribe' },
      { tipo: 'mejora',     texto: 'Nueva ventana "Acerca de": más grande y animada, con la licencia en dos columnas y las novedades de versiones anteriores plegadas; solo se cierra con la ✕ (o la tecla Escape)' }
    ]
  },
  {
    version: '1.7.7',
    fecha: '2026-10-07',
    cambios: [
      { tipo: 'nuevo',  texto: 'Nueva pantalla de Inicio: todo cabe en una sola pantalla, con tarjetas de resumen (incidencias de hoy, siniestros sin enviar, pendiente de cobro y siniestros del mes), gráfica de incidencias por día, incidencias del mes por agencia y actividad reciente del equipo' },
      { tipo: 'nuevo',  texto: 'Fecha y hora en vivo en la barra superior' },
      { tipo: 'nuevo',  texto: 'Aviso fijo en rojo, en todas las pantallas, cuando un informe ya enviado tiene incidencias sin revisar; desaparece al reclasificarlas' },
      { tipo: 'mejora', texto: 'Al adjuntar un albarán se puede pulsar "Omitir envío", y el seguimiento del siniestro muestra quién adjuntó el albarán y quién omitió el envío a Facturación' },
      { tipo: 'mejora', texto: 'Tareas pendientes muestra cuántas hay y cuánto tiempo lleva cada una, con las urgentes siempre arriba' },
      { tipo: 'mejora', texto: 'Al pulsar una tarea pendiente o una tarjeta de Inicio, el Panel de siniestros se abre con el filtro correspondiente ya marcado (sin enviar a agencia, sin albarán, sin factura…)' },
      { tipo: 'mejora', texto: '"Siniestros sin enviar a la agencia" suma los del día y los del Panel, indicando cuántos hay de cada' }
    ]
  },
  {
    version: '1.7.6',
    fecha: '2026-10-06',
    cambios: [
      { tipo: 'nuevo',  texto: 'Ahora se pueden programar cambios de agencia en las tiendas con fecha de inicio, y se aplican automáticamente el día indicado' },
      { tipo: 'nuevo',  texto: 'Los siniestros manuales permiten omitir el envío del correo a la agencia' },
      { tipo: 'nuevo',  texto: 'Nueva página "Histórico de agencias", dentro de Análisis para ver los resultados de cambios de agencias por tiendas' },
      { tipo: 'mejora', texto: 'Tareas pendientes muestra los siniestros manuales que aún no se han enviado a la agencia' },
      { tipo: 'mejora', texto: 'Nuevo menú para editar tiendas y para añadir nueva tienda, tambien para programar pruebas o repartos en Sábados' },
      { tipo: 'correccion',  texto: 'Añadido en "Reporte mensual", el color de fondo gris al numero "0"' }
    ]
  }
];
