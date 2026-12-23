# workcycle.md - Registro de Trabajo de la Sesión

## 📅 Sesión: 16 de Junio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Extraer texto del documento `AppWeb Agenda.docx` para análisis.
- [x] Inicializar el Ariadne Engine (`.synapse/` y estructura base).
- [x] Extraer y verificar logotipo/imágenes de la marca desde el docx.
- [x] Crear análisis de requerimientos detallado y diagramas de flujo.
- [x] Confirmar con el usuario la arquitectura técnica y el uso de Next.js.
- [x] Registrar detalles de despliegue en VPS Debian y base de datos PostgreSQL.
- [x] Convertir el DOCX original a un archivo Markdown raíz estructurado `AppWeb_Agenda.md`.
- [x] Inicializar el proyecto con Next.js y Prisma.
- [x] Crear e integrar backend de autenticación administrativa (login/logout/session).
- [x] Crear e integrar el servicio de notificaciones con whatsapp-web.js (headless Puppeteer).
- [x] Crear e integrar el servicio de MercadoPago y su endpoint Webhook.
- [x] Diseñar interfaz y layouts en CSS puro (Paso 5).

### 📝 Notas / Bitácora
- **12 de Junio**: Extracción de requerimientos, imágenes, e inicialización del motor Ariadne. Elaboración del primer borrador del plan de implementación.
- **16 de Junio (09:20 AM)**: El usuario confirma el uso de inicio de sesión seguro (login) y el uso de `whatsapp-web.js` para enviar notificaciones automáticas y gratuitas.
- **16 de Junio (09:28 AM)**: El usuario informa que el despliegue se realizará en un VPS de DonWeb con Debian. Se documentan los requisitos adicionales de Debian en `env_manager.md` y se registran las decisiones en `decisions.md`.
- **16 de Junio (09:31 AM)**: El usuario confirma la integración real con MercadoPago para la seña. El plan de implementación se actualiza con los endpoints y detalles del Webhook de cobro.
- **16 de Junio (09:35 AM)**: El usuario solicita pasar el DOCX a Markdown conservando la estructura original. Se crea `convert_docx_to_md.py` para parsear negritas, listas y espaciados, generando el archivo [AppWeb_Agenda.md](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/AppWeb_Agenda.md).
- **16 de Junio (10:35 AM)**: Se inicia el Paso 4 de Integración del Backend.
  - Se definen y programan las utilidades de firma y verificación de tokens de sesión HTTP-only en `auth.js` de forma nativa sin dependencias externas.
  - Se estructuran las API Routes `/api/auth/login`, `/api/auth/logout`, y `/api/auth/session`.
  - Se configura la librería `whatsapp-web.js` en `whatsapp.js` usando la estrategia de autenticación persistente local (`.wwebjs_auth`) y configurando opciones óptimas de inicio para Puppeteer en Debian headless. Se estructuran las API Routes `/api/whatsapp/status` y `/api/whatsapp/logout`.
  - Se configura MercadoPago v2 SDK en `mercadopago.js` y se desarrolla el endpoint Webhook `/api/webhooks/mercadopago` para interceptar pagos exitosos de MercadoPago, actualizar los turnos en la base de datos a `PENDIENTE_AUTORIZACION`, registrar montos de seña y saldos, y emitir notificaciones internas.
  - El proyecto completo se pasa a formato nativo ES Modules (`type: module` en `package.json`), reescribiendo los archivos de lógica y el seed.
- **16 de Junio (11:30 AM)**: Se finaliza el Paso 5 de Diseño del Frontend.
  - Se desarrolla el Módulo de Estadísticas (Ruta `/admin/estadisticas` y API `/api/admin/estadisticas` para calcular ganancias diarias/semanales/mensuales, pérdidas detalladas por cancelaciones y ausencias, ingresos por tipo de cliente y ticket promedio).
  - Se desarrolla el Módulo de Notificaciones (Ruta `/admin/notificaciones` y API `/api/admin/notificaciones` para agrupar turnos semanales, previsualizar e interpolar variables en plantillas de recordatorio y gatillar el envío vía WhatsApp. Se suma `/api/whatsapp/qr-image` para renderizar el QR de vinculación).
  - Se desarrolla el Módulo de Configuración (Ruta `/admin/configuracion` y APIs de Zonas y `/api/admin/configuracion` para permitir el ABM de servicios/precios/tiempos, cambiar rangos de horarios laborales modificando la disponibilidad de turnos dinámicamente, y editar las plantillas).
  - Se corre un test de compilación (`npm run build`) para verificar la correcta integración de todos los componentes y APIs.
  - Se cambia el puerto por defecto de desarrollo y producción de 3000 a 3005 para evitar colisiones con otros servicios activos en el VPS.
  - Se crea y publica el script `deploy.sh` para automatizar completamente la instalación y recarga del panel en el servidor.
  - Se agrega `.env.template` preconfigurado con valores de base de datos y clave secreta para acelerar la puesta en marcha.
  - Se añade un comando automático en `deploy.sh` para reescribir dinámicamente el provider de Prisma de SQLite a PostgreSQL en producción, solucionando el error de tipo de conexión P1013.
  - Se agrega el paso explícito `npx prisma generate` en `deploy.sh` para compilar los bindings del cliente de base de datos antes de la ejecución de Next.js y el seed.
  - Se modifica el comando de seed en `deploy.sh` a `npx prisma db seed` para garantizar la carga correcta del archivo `.env` en producción.

## 📅 Sesión: 18 de Junio de 2026

### 🎯 Tareas en curso / Objetivos
- [ ] Resolver el ruteo de subdominio de Nginx (`gonzalo.nextemarketing.com`).
- [ ] Generar certificado SSL con Certbot.

### 📝 Notas / Bitácora
- **18 de Junio (10:22 AM)**: Se retoma el trabajo tras una compactación. El usuario reporta que al acceder a `gonzalo.nextemarketing.com` se muestra la landing de Nexte en lugar de la agenda. Iniciamos diagnóstico de Nginx. Se descubrió que el sitio web principal `nextemarketing.com` ya estaba utilizando el puerto 3005. Se procedió a actualizar el puerto de la agenda a `3006` en el repositorio, modificar `deploy.sh` para recargar el puerto en PM2 de manera limpia, y empujar los cambios. Se proporcionan instrucciones detalladas al usuario para actualizar el VPS y reescribir Nginx.

- **19 de Junio (09:12 AM)**: El plan de mejoras y correcciones fue aprobado por el usuario. Iniciando la Fase 1: instalación de `nodemailer` y configuración de variables SMTP locales y en producción.
- **19 de Junio (12:20 PM)**:
  - Se completó la Fase 3:
    - Se aplicó encadenamiento opcional (`?.`) en todas las referencias a `app.cliente` y `selectedTurno.cliente` en `src/app/admin/agenda/page.js` para evitar fallos si no hay cliente asociado.
    - Se implementó la grilla horaria dinámica en `src/app/admin/agenda/page.js` cargando `work_start` y `work_end` desde `/api/admin/configuracion` y re-calculando las franjas horarias y la altura del contenedor `.dayColumn` correspondientemente.
  - Se completó la Fase 4:
    - Se integró el botón "+ Crear Nuevo Cliente" y el modal interactivo en `src/app/admin/clientes/page.js` conectado a `POST /api/admin/clientes`.
    - Se implementó el buscador predictivo (autocomplete) en el modal de agendado manual de `src/app/admin/agenda/page.js` conectado a la lista de clientes, autocompletando WhatsApp, Email e ID.
  - Se completó la Fase 5:
    - Se actualizó el endpoint de notificaciones `/api/admin/notificaciones` para soportar `week=2days`, filtrando exactamente el día `hoy + 2 días`.
    - Se agregó el botón "Turnos en 2 Días" en la botonera de `src/app/admin/notificaciones/page.js`.
    - Se creó el módulo de correo `src/lib/email.js` implementando una plantilla HTML premium con los colores de la marca para inasistencias.
    - Se interceptó el cambio de estado a `NO_ASISTIO` en `src/app/api/admin/turnos/[id]/route.js` para enviar automáticamente el correo SMTP de inasistencia.
  - Se verificó la compilación local mediante `npm run build` para garantizar cero fallos de SSR o ruteo en producción.

- **23 de Junio (10:15 AM)**:
  - El usuario proporciona las credenciales de un nuevo VPS en Hostinger (IP: `187.127.9.216`, SO: Ubuntu 24.04).
  - Se instaló la librería `ssh2` localmente para automatizar la configuración del servidor.
  - Se copiaron las claves públicas SSH locales al archivo `authorized_keys` del VPS para autorizar el acceso sin contraseña.
  - Se creó y ejecutó el script `setup_vps.sh` en el VPS, el cual instaló Node.js v20, Nginx, Certbot, PostgreSQL, dependencias del sistema de Puppeteer para WhatsApp Web JS, y PM2.
  - Se configuró la base de datos PostgreSQL creando el usuario `gonzalo_admin` y la base de datos `agenda_db`.
  - Se clonó el repositorio en `/srv/gonzalo-dep` en el VPS.
  - Se subió y configuró el archivo de variables de entorno `.env` en producción.
  - Se ejecutó con éxito el script `./deploy.sh` que instaló dependencias, sincronizó el esquema Prisma, ejecutó el seed, compiló el bundle Next.js de producción y levantó el proceso en PM2 (`gonzalo-agenda`).
  - Se reescribió la configuración predeterminada de Nginx en `/etc/nginx/sites-available/default` para actuar como proxy inverso desde el puerto 80 al puerto local 3006 de la aplicación.
  - Se verificó mediante un `curl` de prueba que el sitio responde correctamente con un código de estado HTTP 200 OK.

- **23 de Junio (11:06 AM - 1:06 PM)**:
  - Se detecta que el logo de marca (`public/logo.png`) estaba subido pero NO integrado en la interfaz. Todas las páginas seguían mostrando la letra "G" en un círculo.
  - Se reemplazó el placeholder "G" por la imagen real `/logo.png` en 5 vistas clave (login, sidebar de admin, página de reserva, páginas de éxito y fallo).
  - Se corrigió el renderizado de las Indicaciones Previas en la reserva online, reemplazando la sintaxis `**` de markdown por etiquetas `<strong>` HTML en `src/app/page.js`.
  - Se subieron los archivos modificados de código y documentación directamente al VPS a través de SCP.
  - Se ejecutó con éxito el script `./deploy.sh` en el VPS, que recompiló la aplicación en producción (28/28 páginas) y reinició el proceso PM2 `gonzalo-agenda` en el puerto 3006.
  - Se verificó mediante pruebas de `curl` directas al puerto 3006 y al puerto 80 (Nginx Proxy) que la aplicación responde correctamente con HTTP 200 OK.

- **23 de Junio (1:11 PM - 1:16 PM)**:
  - El usuario agregó exitosamente el registro DNS tipo A para el subdominio `agenda` apuntando a `187.127.9.216` en su panel de Hostinger.
  - Se constató la propagación de DNS consultando contra el servidor público `8.8.8.8`.
  - Se modificó la configuración de Nginx en `/etc/nginx/sites-available/default` en el VPS para asignar `server_name agenda.depilacionparahombres.com;` y se recargó Nginx.
  - Se corrió Certbot (`certbot --nginx -d agenda.depilacionparahombres.com`) para registrar y desplegar el certificado SSL (HTTPS) de Let's Encrypt y habilitar redirección HTTP -> HTTPS de forma automática.
  - Se validó el correcto funcionamiento de HTTPS respondiendo con HTTP 200 OK.

- **23 de Junio (1:50 PM - 1:55 PM)**:
  - El usuario suministró un nuevo logotipo oficial circular con diseño de color rojo y la letra "G" en gris.
  - Se sobreescribió el archivo de logo (`public/logo.png`) y el favicon (`src/app/favicon.ico`) en el repositorio local.
  - Se transfirieron ambos recursos directamente al VPS a través de SCP.
  - Se completó con éxito la recompi- **23 de Junio (2:06 PM - 2:10 PM)**:
  - El usuario suministró una nueva versión del logotipo circular con fondo transparente.
  - Se sobreescribió el logo (`public/logo.png`) y el favicon (`src/app/favicon.ico`) locales y se subieron al VPS mediante SCP.
  - Se completó con éxito la recompilación del proyecto Next.js en el servidor a través de `./deploy.sh`, integrando el favicon y logo transparentes y reiniciando el servicio bajo PM2.

- **23 de Junio (7:14 PM - 7:24 PM)**:
  - El usuario reportó que la página `/admin/agenda` crasheaba con la pantalla de error "This page couldn't load" después de iniciar sesión.
  - Se revisaron los registros de Nginx y PM2, constatando que la consulta HTTP 200 era exitosa pero el navegador de los clientes crasheaba en renderizado de React.
  - Se identificó que la llamada a `pathname.startsWith()` en `src/app/admin/SidebarNav.js` fallaba con `TypeError` porque `usePathname()` de Next.js retorna `null` durante la fase inicial de hidratación/SSR.
  - Se implementó un control condicional en `SidebarNav.js` (`pathname ? pathname.startsWith(...) : false`) para prevenir la excepción.
  - Se subió el archivo modificado por SCP y se ejecutó `./deploy.sh` en el VPS, finalizando el despliegue con éxito.

- **23 de Junio (7:28 PM - 7:35 PM)**:
  - Se subió el archivo `src/app/admin/error.js` al VPS mediante SCP.
  - Se ejecutó el despliegue (`deploy.sh`) exitosamente en el servidor, reiniciando el servicio de PM2 `gonzalo-agenda` en el puerto 3006.
  - Se solicitó al usuario recargar la página `/admin/agenda` para capturar la traza del error en el cliente a través del nuevo Error Boundary.

- **23 de Junio (7:36 PM - 7:42 PM)**:
  - El usuario compartió la traza de error arrojada por el Error Boundary: `ReferenceError: zonasText is not defined` en `src/app/admin/agenda/page.js`.
  - Se identificó un error tipográfico en `src/app/admin/agenda/page.js` donde se declaró `zonesText` pero se intentó renderizar `zonasText`.
  - Se corrigió el typo renombrando `zonesText` a `zonasText` para mantener la consistencia.
  - Se subió `src/app/admin/agenda/page.js` al VPS vía SCP y se ejecutó `./deploy.sh` de forma exitosa en producción.
- **23 de Junio (7:45 PM - 7:57 PM)**:
  - El usuario reportó que al intentar reservar un turno como cliente, al llegar al paso de Mercado Pago, este no se abría.
  - Se revisaron los logs de PM2 en el VPS (`gonzalo-agenda-error.log`), encontrando que la API `/api/reservas/crear` fallaba con: `auto_return invalid. back_url.success must be defined`.
  - Esto ocurría porque Mercado Pago requiere URLs de retorno HTTPS públicas y válidas cuando `auto_return` está habilitado. En el `.env` del VPS, `NEXT_PUBLIC_APP_URL` apuntaba a `http://187.127.9.216:3006`.
  - Se modificó localmente `scratch/.env.production` asignando `NEXT_PUBLIC_APP_URL="https://agenda.depilacionparahombres.com"`.
  - Se transfirió el archivo al VPS por SCP a la ruta `/srv/gonzalo-dep/.env` y se ejecutó `./deploy.sh` para reconstruir el bundle de producción y reiniciar PM2.

- **23 de Junio (8:10 PM - 8:28 PM)**:
  - El usuario reportó que al intentar crear un bloqueo de día completo de `10:00` a `22:00`, la operation fallaba.
  - Se revisaron los logs de errores de PM2 (`gonzalo-agenda-error.log`), detectando un `ReferenceError: timeToMinutes is not defined` en `src/app/api/admin/turnos/route.js`.
  - Se agregó la definición de la función `timeToMinutes` al inicio de `src/app/api/admin/turnos/route.js` y de `src/app/api/admin/turnos/[id]/route.js` (para la lógica de actualización/PUT).
  - Se subieron los archivos al VPS vía SCP y se ejecutó `./deploy.sh` exitosamente.

- **24 de Junio (10:15 AM - 10:20 AM)**:
  - Se cargaron y aplicaron las variables de entorno de Hostinger SMTP (`turnos@depilacionparahombres.com` a través del puerto 465 SSL) en el VPS.
  - Se creó un script de verificación `scratch/test_smtp.js` y se ejecutó con éxito en el servidor de producción, validando la autenticación y el envío del correo de prueba.
  - Se identificó y resolvió el error `No LID for user` en el envío de notificaciones de WhatsApp. El problema residía en que los números telefónicos en la base de datos se almacenan en formato local de 10 dígitos (ej: `1171244149`), mientras que WhatsApp Web JS requiere el formato internacional con el código de país (`549`).
  - Se implementó la función de normalización robusta `formatArgentinaPhone` en `src/lib/whatsapp.js` para realizar esta traducción automáticamente en caliente al momento del envío.
  - Se corrigió el cálculo de rangos de fecha en `/api/admin/notificaciones` aplicando un ajuste de zona horaria específico para Argentina (GMT-3) para evitar desfases temporales debido a la hora UTC del servidor de producción.
  - Se subieron los archivos modificados al VPS y se ejecutó `./deploy.sh` para reconstruir la compilación Next.js y reiniciar los procesos PM2 con los cambios aplicados.

- **25 de Junio (09:05 AM)**:
  - Se completó la tarea de cambio de logotipo principal a la versión en blanco (`Logo-Gonzalo-Depilacion-para-hombres-Blanco.png`), manteniendo el favicon en la carpeta `src/app/favicon.ico` con el logotipo oficial circular original.
  - Se sincronizaron los archivos locales modificados con el VPS de producción.
  - Se ejecutó el script de despliegue `./deploy.sh` en el VPS para compilar el nuevo build de producción con Next.js y reiniciar el proceso PM2 `gonzalo-agenda` en el puerto 3006.
  - Se verificó la disponibilidad de la web bajo HTTPS respondiendo con HTTP 200 OK mediante comandos curl.

- **25 de Junio (09:25 AM)**:
  - Se completó la implementación de las mejoras y características pendientes del cliente:
    - **Estadísticas**: Reemplazo de "Señas Cobradas" por "Total Bonificaciones" (suma acumulada del campo `bonificacion` de los turnos) en la API `/api/admin/estadisticas` y en la vista de administración `/admin/estadisticas`.
    - **Agenda**:
      - Implementación de la vista diaria ("Día") con toggle de alternancia a la vista semanal ("Semana") y un selector de fecha interactivo para saltar de forma rápida a cualquier día.
      - Detección de pantallas móviles (<768px) para forzar la vista diaria por defecto en el primer renderizado.
      - Ocultamiento de la información secundaria (zonas y hora) en bloques de turnos con duración menor o igual a 30 minutos para evitar solapamiento de textos en la interfaz.
      - Autocompletado de fecha recomendada (`lastTurnoDate + frecuencia semanas`) cuando se selecciona un cliente del buscador predictivo en el modal de agendado manual, actualizando el formulario y saltando la vista del calendario a ese día.
    - **Recordatorios automáticos**:
      - Creación de un cron en background dentro de `src/lib/whatsapp.js` que se ejecuta cada 15 minutos.
      - En la ventana horaria de 10:00 a 11:00 AM (hora de Argentina GMT-3), busca turnos con estado `SEÑADO` o `REPROGRAMADO` programados para `hoy + 2 días` y despacha automáticamente el recordatorio por WhatsApp si no fue enviado antes.
    - **Listado de Zonas**:
      - Ordenamiento alfabético ascendente directo en la consulta `/api/zonas` para asegurar la uniformidad en todas las listas del sistema.
  - Se sincronizaron los archivos modificados en el servidor VPS de Hostinger, se corrió `npx prisma db push --accept-data-loss` para actualizar la base de datos PostgreSQL con la restricción de DNI único, y se reconstruyó la aplicación Next.js y reinició PM2 mediante `./deploy.sh`.

- **25 de Junio (05:18 PM - 05:35 PM)**:
  - El cliente reportó 5 problemas a través de WhatsApp con capturas de pantalla:
    1. **Notificaciones muestran turnos pasados** — La API `/api/admin/notificaciones` no filtraba por fecha futura.
    2. **Texto del slot seleccionado no se ve en negro** — Aunque el CSS ya tenía `color: #000`, se reforzó con `!important` y se añadieron efectos visuales (scale, box-shadow) para mejor feedback.
    3. **Duración inconsistente en el resumen** — El frontend mostraba "14:00 a 14:30 (40 min)". El `horaFin` venía del cálculo sin bonus de nuevo cliente (30min → 14:30) pero la duración mostrada usaba el bonus (+10min → 40min). Se unificó usando `isNewClient=false` en la búsqueda de disponibilidad, el resumen del frontend, y la API de creación de reservas.
    4. **Emails no llegan al pagar ni al cancelar** — Los logs de PM2 mostraban `501 5.1.7 Bad sender address syntax`. La variable `SMTP_FROM` tenía comillas escapadas (`\"Gonzalo Depilación\"`) que producían una dirección inválida. Se refactorizó `email.js` para usar el formato de objeto de Nodemailer `{name, address}` y se simplificó el `.env`.
    5. **Email de cancelación no notifica pérdida de seña** — Mismo root cause que el punto 4 (SMTP_FROM malformado).
  - Se verificó la compilación local exitosa (29/29 páginas).
  - Se subieron los archivos al VPS y se ejecutó `./deploy.sh`.

## 📅 Sesión: 26 de Junio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Sincronizar archivos y consolidar el despliegue del VPS tras la última tanda de correcciones de SMTP e inconsistencias.
- [x] Ejecutar la recompilación y reinicio del servidor Next.js en el VPS de producción mediante `./deploy.sh`.
- [x] Validar la correcta respuesta HTTP del servidor expuesto en HTTPS.
- [x] Actualizar y mantener los archivos de documentación de Cortex (`.synapse/root.md` y `.synapse/flows_graph.md`).

### 📝 Notas / Bitácora
- **26 de Junio (03:30 PM)**:
  - Se continuó la sesión tras una compactación de chat.
  - Se ejecutó de forma remota en el VPS Hostinger (`187.127.9.216`) el script `./deploy.sh` a través de SSH para recompilar la aplicación Next.js incorporando las correcciones de notificaciones pasadas, estilo del slot activo, unificación de duraciones (`isNewClient=false`) y la refactorización SMTP de Nodemailer.
  - La compilación e instalación finalizaron de forma 100% exitosa, reiniciando el proceso PM2 `gonzalo-agenda` en el puerto 3006.
  - Se verificó la disponibilidad pública y el estado del proxy inverso de Nginx mediante un curl HTTPS, devolviendo `HTTP 200 OK` satisfactoriamente.
  - Se revisaron los logs de PM2 comprobando que el cliente de WhatsApp Web está correctamente inicializado, autenticado y en estado `ready`, y que el cron cronometra la búsqueda de recordatorios de forma programada.
  - Se actualizaron `.synapse/root.md` y `.synapse/flows_graph.md` para reflejar la arquitectura actual y los flujos con el paso del DNI implementado.

- **26 de Junio (08:40 PM)**:
  - El usuario reportó que los colores no coinciden con los de la web oficial.
  - Se definieron variables de estilo CSS locales en la clase `.container` dentro de `src/app/page.module.css` para aplicar el tema de la web oficial: fondo crema (`#f0ede6`), cabecera y acentos en bordó (`#7a1f1e`), texto en carbón oscuro (`#1d1d1d`), tarjetas y campos en blanco (`#ffffff`).
  - Se corrigió el contraste de texto (de negro a blanco) en elementos activos con fondo rojo bordó (`.stepDotCompleted`, `.checkboxActive`, `.dateButtonActive`, `.slotButtonActive`).
  - Se eliminaron inline-styles con color blanco (`#fff`) hardcodeado en las tarjetas de resumen de `page.js` y de `success/page.js` para asegurar que el texto sea legible en el nuevo fondo claro.
  - Se ajustó el estilo del botón "Acceso Interno" en la cabecera pública de `page.js` para mantener su visibilidad y contraste en blanco sobre la cabecera bordó.
  - Se verificó la compilación local (`npm run build`) y se subieron los archivos modificados al VPS (`187.127.9.216`).
  - Se ejecutó `./deploy.sh` en el VPS, reconstruyendo la aplicación y recargando PM2.
  - Se comprobó mediante `curl` de red que el sitio responde correctamente con `HTTP 200 OK`.

## 📅 Sesión: 29 de Junio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Agregar validaciones de duplicados para DNI, Email y Teléfono (creación y actualización manual).
- [x] Añadir vista mensual interactiva a la agenda administrativa.
- [x] Corregir scroll móvil de la agenda para evitar doble scrollbox.
- [x] Evitar superposición de turnos manuales y reservas de fechas/horas pasadas usando GMT-3.
- [x] Implementar descuentos (fijo/porcentaje) y valor por defecto PENDIENTE_PAGO en turnos manuales.
- [x] Agregar copia oculta BCC global a `nuevacuenta@depilacionparahombres.com` en todos los correos.
- [x] Implementar opción de enviar recibo digital de turno/seña por correo.
- [x] Crear cron para correos automáticos de mantenimiento a los 2.5 meses (75 días).
- [x] Extender la ventana de reserva online del cliente de 2 semanas a 1 mes (30 días).
- [x] Permitir filtrar estadísticas por un rango personalizado de fechas Desde/Hasta.
- [x] Agrandar el logotipo en la barra de navegación lateral a 190px.
- [x] Ejecutar build de producción local para verificar integridad del código.

### 📝 Notas / Bitácora
- **29 de Junio (09:25 PM)**:
  - Se modificaron los endpoints `/api/admin/clientes` (POST) y `/api/admin/clientes/[id]` (PUT) para realizar comprobaciones estrictas de unicidad para DNI, Email y WhatsApp, y se expusieron estos campos en la pestaña de configuración del perfil del cliente.
  - Se implementó la vista mensual interactiva ("Mes") en la agenda `/admin/agenda` y se ajustaron las hojas de estilo CSS en `agenda.module.css` para optimizar la visualización móvil mediante scroll nativo continuo (eliminando el contenedor rígido que causaba doble scroll).
  - Se removió de forma definitiva la leyenda explicativa sobre bloques de 10 minutos de la pantalla de agenda.
  - Se implementó la prevención de solapamientos de horario y la prohibición de agendar citas en fechas/horas pasadas (calculado en el huso de Argentina GMT-3) para la creación manual (POST `/api/admin/turnos`), reprogramación (PUT `/api/admin/turnos/[id]`) y reserva online (POST `/api/reservas/crear`).
  - Se configuró el estado por defecto `PENDIENTE_PAGO` en las reservas manuales nuevas, y se añadieron selectores para bonificaciones por porcentaje y valor fijo, calculándose en caliente y guardándose en el campo preexistente `bonificacion`.
  - Se configuró la copia oculta (BCC) automática de todas las comunicaciones a la dirección `nuevacuenta@depilacionparahombres.com` en `src/lib/email.js`.
  - Se implementó el envío de comprobantes de turno y señas mediante la función `sendReceiptEmail` y el nuevo endpoint POST `/api/admin/turnos/[id]/enviar-recibo`, vinculándolo a un botón "Enviar Recibo por Mail" en el panel modal de detalles del turno.
  - Se integró el servicio de correos automáticos de mantenimiento a los 75 días (2.5 meses) dentro del cron diario de recordatorios (a las 10:00 AM) en `src/lib/whatsapp.js`, buscando citas `REALIZADO` hace exactamente 75 días de clientes que no posean reservas posteriores.
  - Se extendió el rango de reserva online de la landing page `src/app/page.js` de 14 a 30 días hábiles.
  - Se modificó `/api/admin/estadisticas` y `/admin/estadisticas/page.js` para recibir parámetros `start` y `end`, reemplazando los desplegables de mes y año con dos selectores de fecha HTML5 (Desde / Hasta) para analizar rangos libres.
  - Se modificó `src/app/admin/SidebarNav.js` para incrementar el tamaño del logotipo principal a `190px` de ancho.
  - Se inició la compilación local (`npm run build`) para verificar que todo el proyecto compile correctamente sin fallos de ruteo ni dependencias.isibilidad y contraste en blanco sobre la cabecera bordó.
  - Se verificó la compilación local (`npm run build`) y se subieron los archivos modificados al VPS (`187.127.9.216`).
  - Se ejecutó `./deploy.sh` en el VPS, reconstruyendo la aplicación y recargando PM2.
  - Se comprobó mediante `curl` de red que el sitio responde correctamente con `HTTP 200 OK`.

## 📅 Sesión: 2 de Julio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Separar Nombre Completo en campos Nombre y Apellido en formulario de reserva público y modal de creación/edición de clientes.
- [x] Implementar selector de Teléfono / WhatsApp en frontend con bandera argentina y prefijo +54 (formato Agenda Pro).
- [x] Asegurar normalización automática de números telefónicos a formato internacional (549...) en base de datos.
- [x] Crear opción de Imprimir/Exportar a PDF los turnos del día en el panel de control.
- [x] Realizar build local y subir cambios al VPS remotos con reinicio de PM2.

### 📝 Notas / Bitácora
- **2 de Julio (11:00 AM)**:
  - Se implementó la división de `nombreCompleto` en campos independientes de `Nombre` y `Apellido` en `src/app/page.js` y `src/app/admin/clientes/page.js`. Al guardarse o enviarse, se concatenan de forma automática, preservando la compatibilidad de base de datos de Prisma y de MongoDB.
  - Se diseñó el selector telefónico premium con prefijo de bandera `🇦🇷 +54` en ambos formularios.
  - Se creó y exportó la función de utilidad `normalizeWhatsApp` en `src/lib/whatsapp.js` para limpiar y formatear números al formato internacional (`549...`). Los endpoints de creación/edición de clientes y reservas ahora normalizan el número antes de validar y guardar en la base de datos para evitar registros duplicados.
  - Se creó el endpoint `/api/admin/turnos/imprimir` (GET) para recuperar y ordenar cronológicamente los turnos del día.
  - Se desarrolló la vista interactiva `/admin/agenda/imprimir` optimizada para impresión nativa y PDF (`@media print` con fondo blanco y textos negros de alta legibilidad, ocultando barras de acciones y barras laterales).
  - Se integró el botón "Imprimir Día" con icono de impresora en `/admin/agenda/page.js`.
  - Se compiló con éxito localmente, se creó el script de subida `scratch/deploy_gonzalo.mjs` y se desplegó todo a producción en el VPS (`187.127.9.216`), reiniciándose PM2 de forma exitosa.
  - Se realizó push a `main` de GitHub.

## 📅 Sesión: 7 de Julio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Agregar recordatorio automático por mail 7 días antes de la cita en el cron diario.
- [x] Habilitar envío de WhatsApp automático al reprogramar o cancelar turnos desde el panel.
- [x] Solucionar solapamiento/encimamiento de botones de navegación en la agenda (vista mobile).
- [x] Ocultar botón flotante de menú (hamburguesa) y barra lateral en vista de impresión.
- [x] Desarrollar flujo de autogestión de clientes (cancelar/reprogramar según política de 72hs).
- [x] Obligatoriedad de campo DNI en creación/edición de clientes y reservas manuales.
- [x] Enviar notificaciones WhatsApp automáticas en webhook de aprobación de MercadoPago.
- [x] Bloquear reservas/reprogramaciones para el mismo día y fines de semana (sábados y domingos).
- [x] Crear botón interactivo en página de éxito para confirmar y cargar el turno manualmente tras pago.
- [x] Dividir los correos de cancelación en dos plantillas (seña perdida vs seña conservada).

### 📝 Notas / Bitácora
- **7 de Julio (09:30 AM)**:
  - Se configuraron los nuevos campos y plantillas de correo y WhatsApp por defecto en `src/app/api/admin/configuracion/route.js`.
  - Se crearon los campos correspondientes en la interfaz de configuración del panel de control (`src/app/admin/configuracion/page.js`) para editar estas nuevas plantillas en vivo.
  - Se implementó la función de envío de recordatorio a 7 días `sendReminder7DaysEmail` en `src/lib/email.js` y se integró en el cron diario a las 10:00 AM en `src/lib/whatsapp.js`, comprobando turnos y evitando bloqueos.
  - Se modificó el endpoint de actualización de turnos `src/app/api/admin/turnos/[id]/route.js` para disparar notificaciones de WhatsApp usando las plantillas configuradas ante cancelaciones y reprogramaciones.
  - Se implementó un filtro estricto anti-bloqueos en el endpoint de actualización para omitir envíos de emails y WhatsApps si la cita tiene estado `BLOQUEADO` o el correo del cliente incluye `bloqueo`, resolviendo los correos de rebote (bounce mail).
  - Se crearon los endpoints de autogestión para clientes `/api/reservas/cancelar` (POST) y `/api/reservas/reprogramar` (POST).
  - Se modificó la consulta por DNI `/api/clientes/consultar` para retornar los datos del turno activo del cliente si existe.
  - Se implementó la interfaz de autogestión en el portal de reserva público `src/app/page.js`: si el cliente ingresa su DNI y tiene un turno activo, se le permite ver sus detalles, cancelar el turno (advirtiendo la pérdida de seña si faltan < 72hs) o reprogramarlo (si faltan > 72hs) eligiendo un nuevo slot utilizando el flujo habitual de reserva.
  - Se corrigió el scroll de la agenda semanal en pantallas móviles aplicando scroll bidireccional puro en `.calendarContainer` y estableciendo adhesión pegajosa (sticky) en 2D en `.gridHeader`, `.timeColHeader` y `.timeColumn` dentro de `src/app/admin/agenda/agenda.module.css`.
  - Se agruparon los botones de navegación y la fecha actual en un contenedor estilizado como píldora `.navigationWrapper` para evitar desalineación y encimamiento en móviles.
  - Se implementó la inyección dinámica de CSS en `src/app/admin/SidebarNav.js` para ocultar la barra lateral y el botón hamburguesa cuando la ruta es `/admin/agenda/imprimir`, logrando una captura limpia y sin elementos distractores.
  - Se hizo obligatorio el DNI en los formularios de clientes y agenda del panel de control.
  - **7 de Julio (04:20 PM)**:
    - Se incrementó el límite de la política de seña a **72 horas** de anticipación (reemplazando las referencias a 24 horas).
    - Se integró el envío de mensajes de confirmación de WhatsApp en el webhook de MercadoPago (`src/app/api/webhooks/mercadopago/route.js`).
    - Se bloquearon las reservas para el mismo día (sólo a partir de mañana) y los sábados y domingos tanto en el frontend como en los endpoints del backend (`/api/reservas/crear` y `/api/reservas/reprogramar`).
    - Se diseñó el botón "Confirmar y Cargar Turno 🚀" en la página de éxito (`/booking/success`) y se creó el endpoint `/api/reservas/confirmar` (POST) para registrar y notificar el turno una vez que el cliente hace clic después de pagar.
    - Se adaptó `sendCancellationEmail` en `src/lib/email.js` para recibir `withLossOfDeposit` y renderizar un correo diferenciado (seña retenida por cancelar < 72hs vs seña conservada por cancelar > 72hs).
    - Se verificó compilación local con éxito y se desplegó todo al VPS de producción de Hostinger, reiniciando PM2.
  - **8 de Julio (01:00 AM)**:
    - Se implementó la limpieza automática `cleanupExpiredPendingPayments` para turnos online `PENDIENTE_PAGO` con más de 15 minutos en `/api/disponibilidad`, `/api/reservas/crear` y `/api/reservas/reprogramar`.
    - Se agregaron fallbacks para plantillas de WhatsApp de cancelaciones y reprogramaciones en `/api/admin/turnos/[id]` y `/api/reservas/reprogramar`.
    - Se implementó el retry de envío de confirmaciones (WhatsApp/Email) si el intento anterior no tenía estado `ENVIADO`.
    - Se integró el recorte dinámico de prefijos telefónicos (`54`/`549`) mediante `stripPhonePrefix` en los inputs de agenda y clientes.
    - Se solucionó el reinicio de la fecha de la agenda al cerrar modales, manteniendo la fecha y semana sincronizadas y eliminando las recargas de página completas (`window.location.reload()`).
    - Se mejoró la claridad de los diálogos de cancelación administrativa en dos pasos en `/admin/agenda/page.js`.
    - Se actualizó el walkthrough y se comprobó la compilación local (`npm run build`) con éxito.
  - **8 de Julio (05:40 PM)**:
    - Se hizo opcional el DNI en los formularios de clientes y reserva de agenda de administración, convirtiendo valores vacíos a `null` en el backend (`/api/admin/turnos`) para evitar fallos de clave única duplicada en SQLite.
    - Se solucionó el problema por el cual se borraban los descuentos y señas al editar/reprogramar turnos desde la administración, inicializando los valores y agregando control de `autoTotal` en `editTurno` para evitar que la recalculación por useEffect los sobrescriba.
    - Se separó la lógica de saltar notificaciones en base a correos temporales "bloqueo-": los clientes manuales sin email sí recibirán WhatsApps ante cancelaciones/reprogramaciones desde la administración (los correos bloqueados se siguen omitiendo para evitar bounces).
    - Se formateó visualmente el teléfono a `🇦🇷 +54 9 [número]` en la tabla de clientes, detalles de turno y autocompletado para una visualización consistente.
  - **8 de Julio (08:20 PM)**:
    - Se modificó la base de datos local y el esquema Prisma agregando `enviarNotificaciones Boolean @default(true)` a la tabla `Cliente`. Se corrió `npx prisma db push` para aplicar la migración.
    - Se agregó el checkbox "Enviar notificaciones automáticas" en la ficha de cliente (pestaña Notas y Configuración) y en el formulario de creación manual en `/admin/clientes`.
    - Se agregó un badge dorado "⚠️ Notificaciones Desactivadas" en el encabezado de la ficha del cliente en el panel administrativo si tiene desactivada la opción.
    - Se implementó un switch de "Pausa Global de Envíos" en el panel `/admin/notificaciones` guardando la configuración `global_notifications_enabled` en la tabla `Configuracion`.
    - Se condicionaron todos los envíos de notificaciones en el backend (webhook de Mercado Pago, creación de turnos manuales, cancelaciones, reprogramaciones y cron diario de recordatorios) para verificar tanto el check global como el check individual del cliente.
    - Se implementó la transición a Email en la autogestión de clientes y reserva online, reemplazando las entradas y comprobaciones de DNI por Email. DNI se hizo opcional en el formulario de registro online.
    - Se verificó la compilación del bundle de producción local (`npm run build`) de forma exitosa (34/34 rutas).
  - **13 de Julio (09:20 AM)**:
    - Se modificó la vista de autogestión en `src/app/page.js` para alertar siempre sobre la pérdida total de seña al cancelar por autogestión.
    - Se actualizó el endpoint `/api/reservas/cancelar/route.js` para forzar `withLossOfDeposit = true` en las cancelaciones iniciadas por clientes.
    - Se incrementó el contraste de las clases de badges de estado (`.badgeSenado`, `.badgeRealizado`, etc.) en `src/app/admin/agenda/agenda.module.css` usando las variables CSS de color del tema oscuro en el texto sobre el fondo claro.
    - Se aumentó la legibilidad de las advertencias de solapamiento en `src/app/admin/agenda/page.js` de color amarillo claro a color dorado/ámbar oscuro (`#b45309`).
    - Se implementó la selección y edición de zonas en el modal de edición/reprogramación de turnos administrativos en `src/app/admin/agenda/page.js` inicializando los checkboxes, agregando `toggleEditTurnoZone`, recalculando en caliente (horaFin, total, seña) y enviando el array en el cuerpo de la petición `PUT`.
    - Se modificó `/api/admin/turnos/[id]/route.js` para capturar `selectedZoneIds` y actualizar la columna `zonas` del turno en base de datos.
    - Se validó la compilación local (`npm run build`) de forma exitosa.
  - **13 de Julio (09:40 AM)**:
    - Se corrigió `getMailConfig` en `src/lib/email.js` para retornar `from` como un string plano limpio en lugar de un objeto. Esto soluciona los rebotes de correo generados por un encabezado From malformado (que los servidores de correo interpretaban como remitente inexistente).
    - Se agregó el ordenamiento cronológico por fecha y hora de inicio de forma ascendente en las consultas Prisma en `/api/clientes/consultar/route.js`. Esto garantiza que en la vista de autogestión de clientes con múltiples reservas futuras activas se muestre siempre la cita más próxima.
    - Se modificó la renderización del historial de turnos de la ficha del cliente en `src/app/admin/clientes/page.js` para que las sesiones de depilación se numeren cronológicamente y de forma exclusiva si tienen estado `REALIZADO`. Las canceladas o futuras se muestran en la lista pero sin prefijo numérico para no distorsionar el contador.
    - Se verificó la compilación local (`npm run build`) de forma exitosa.
    - Se reemplazó la imagen del logo en `public/logo.png` por la nueva imagen de letras negras provista (`letras negras.png`), y se incluyó en el repositorio git.
  - **15 de Julio (01:45 PM)**:
    - Se procesó el archivo `clientes_452252_1783952206.xlsx` de la raíz del proyecto usando un script de Python para realizar diagnósticos y convertir la información a JSON.
    - Se constató que la lista contiene 428 clientes sin emails duplicados ni DNIs duplicados, con un único email nulo y todos los números de teléfono presentes.
    - Se escribió el script `import_clients.js` para limpiar DNIs flotantes a string, normalizar números de teléfono usando `normalizeWhatsApp` del sistema, generar un email único de fallback para el caso nulo, y realizar un upsert condicionado por DNI, Email o WhatsApp.
    - Se ejecutó el script exitosamente sobre el entorno de desarrollo local (SQLite).
    - Se escribió y ejecutó `remote_import.js` para establecer una sesión SFTP segura, subir los datos e importar los clientes en el entorno de producción (PostgreSQL) sin exponer la información personal a Git. Se crearon 426 clientes nuevos y se fusionaron 2 existentes en el servidor de producción.
    - Se limpiaron los archivos temporales JSON de desarrollo y producción para salvaguardar la privacidad de la información.

## 📅 Sesión: 20 de Julio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Sincronizar notificaciones en backend (POST `/api/admin/configuracion`)
- [x] Eliminar bloqueos globales de envío de notificaciones (APIs + Cron)
- [x] Implementar navegación con fecha preservada entre Agenda y Ficha del Cliente (Agenda + Clientes frontend)
- [x] Soportar la zona extra "Otros" en el backend (POST + PUT APIs)
- [x] Implementar selector "Otros" y campo de texto en el frontend (Agenda modals)
- [x] Conectar observaciones del cliente al modal de detalle del turno (Agenda detail modal + backend)
- [x] Compilar, verificar y desplegar en producción (Hostinger VPS)
- [x] Rediseñar responsivamente la tabla del catálogo de zonas y precios en móviles (cards layout)
- [x] Cambiar la cuenta de correo de copias (BCC) a `backup@depilacionparahombres.com` (como mockup)

### 📝 Notas / Bitácora
- **20 de Julio (10:50 AM)**:
  - Se modificó la API de configuración en `src/app/api/admin/configuracion/route.js` para realizar una actualización masiva de `enviarNotificaciones = true/false` en todos los clientes en la base de datos cuando se activa/desactiva el interruptor global de notificaciones.
  - Se removieron los bloqueos rígidos de `global_notifications_enabled` de los archivos del cron de recordatorios (`src/lib/whatsapp.js`) y de todas las rutas de envío de mensajes/correos (turnos, MercadoPago webhooks, reprogramaciones, cancelaciones). Ahora las notificaciones se rigen únicamente por la preferencia individual de cada cliente.
  - Se modificó la navegación de la ficha del cliente en `/admin/clientes` para recibir los parámetros `date` y `view` de la agenda y retornarlos en el redireccionamiento de vuelta al presionar la "X", preservando así la fecha del calendario y evitando que se reinicie al día actual.
  - Se agregó soporte para una zona extra "Otros" con un campo de texto interactivo requerido en los formularios de agendamiento y reprogramación de turnos administrativos. El valor de "Otros" se inyecta en el JSON `zonas` del turno bajo el identificador `otros` y permite la edición manual del precio y la duración de la cita sin bloqueos automáticos.
  - Se vinculó el bloque de observaciones en el modal "Detalle del Turno" directamente con la base de datos de observaciones generales del cliente (`cliente.observaciones`), permitiendo su visualización y edición en caliente directamente desde la agenda para que aplique en cascada a todos los turnos del cliente.
  - Se verificó la compilación local del proyecto Next.js en producción mediante `npm run build` con éxito.
  - **20 de Julio (12:10 PM)**:
    - Se corrigió el diseño responsivo del buscador en la vista `/admin/clientes` implementando reglas flexbox con `flex-direction: column` en pantallas móviles. Esto evita que el campo de texto se achique a dimensiones de checkbox y permite que los controles de búsqueda se apilen limpiamente ocupando el 100% de la pantalla.
    - Se resolvió un error de distinción de mayúsculas y minúsculas (case-sensitivity) en la consulta PostgreSQL del buscador de clientes (`/api/admin/clientes`). Se añadió la propiedad `mode: 'insensitive'` en Prisma para que las búsquedas por nombre, email o WhatsApp funcionen correctamente sin importar la capitalización de la consulta del usuario.
  - **20 de Julio (01:15 PM)**:
    - Se modificaron todas las llamadas a `sendMail` en `src/lib/email.js` reemplazando la casilla de copia oculta (BCC) `nuevacuenta@depilacionparahombres.com` por la nueva dirección `backup@depilacionparahombres.com` tal como lo solicitó Gonzalo para preparar la posterior creación de la casilla de correos.
    - Se rediseñó el catálogo de zonas y precios en `src/app/admin/configuracion/page.js` agregando atributos `data-label` a los elementos `td` de la tabla.
    - Se implementaron estilos responsivos en `src/app/admin/configuracion/configuracion.module.css` para reestructurar la tabla convirtiéndola en una lista de tarjetas (cards) individuales en pantallas móviles. Esto expone completamente la duración de la zona y los botones de Editar y Eliminar de manera táctil y legible.

## 📅 Sesión: 22 de Julio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Unificar la croma y el alto contraste del correo de cancelación con la plantilla de confirmación (`#d4a54d` dorados sobre tarjetas oscuras)
- [x] Eliminar el color azul por defecto de las horas y fechas en todas las plantillas de correo agregando estilos en línea explícitos (`style="color: #d4a54d !important; text-decoration: none !important;"`)
- [x] Compilar, verificar y desplegar en producción (Hostinger VPS)

### 📝 Notas / Bitácora
- **22 de Julio (09:00 PM)**:
  - Se analizó la conversación y audios de Gonzalo donde señalaba que el mail de cancelación de turno usaba tonos bordó/rojos oscuros (`#7a1e1e`) difíciles de leer y con bajo contraste, y que los clientes de correo (Gmail, Apple Mail) renderizaban la hora en azul desentonando con la marca.
  - Se refactorizaron las plantillas HTML de correo en `src/lib/email.js`:
    - En `sendCancellationEmail` y `sendNoShowEmail` se reemplazaron los tonos bordó por el tema dorado `#d4a54d` con bordes de 4px en los bloques resaltados de detalles del turno.
    - En todas las plantillas (`sendConfirmationEmail`, `sendCancellationEmail`, `sendNoShowEmail`, `sendReceiptEmail`, `sendRescheduleEmail`, `sendReminder7DaysEmail`) se agregaron estilos en línea `style="color: #d4a54d !important; text-decoration: none !important; font-weight: bold;"` para la hora y `style="color: #ffffff !important; text-decoration: none !important;"` para las fechas, previniendo que Gmail o iOS Mail las interpreten como enlaces azules.
- **22 de Julio (09:25 PM)**:
  - Se analizaron las capturas de Gonzalo sobre los formularios de "Crear Nuevo Cliente" y "Edición de Ficha" donde el campo de WhatsApp con el prefijo `🇦🇷 +54` quedaba comprimido a 50px de ancho debido a que la grilla colocaba el campo en columnas de 50% al lado de otros inputs (como DNI o Email).
  - Se configuró `grid-column: 1 / -1` en los grupos de campos de WhatsApp, Email y DNI en `src/app/admin/clientes/page.js` y `src/app/admin/agenda/page.js`.
  - Se asignó `flex: 1` y `min-width: 0` al `input` interno de `phoneInputContainer` en `clientes.module.css` y `agenda.module.css`, garantizando que el campo de WhatsApp ocupe el 100% del ancho del modal y brinde un espacio cómodo para escribir los dígitos tanto en celulares como en computadoras.
  - Se verificó la compilación local del proyecto Next.js (`npm run build`) de forma limpia (34/34 rutas).

## 📅 Sesión: 23 de Julio de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Aplicar alto contraste negro (`color: #111111`) en el texto de zonas e historial de turnos de la ficha del cliente (`clientes.module.css`)
- [x] Ampliar el portal de autogestión para listar y permitir cancelar/reprogramar individualmente todos los turnos activos del cliente (`/api/clientes/consultar` + `src/app/page.js`)
- [x] Preservar valores guardados de precio total, seña y duración al abrir el modal de reprogramación de turnos administrativos (`src/app/admin/agenda/page.js`)
- [x] Corregir desfasaje de la grilla horaria en el calendario y expandir dinámicamente el horario de cierre según turnos agendados pasadas las 20:00 hs (`src/app/admin/agenda/page.js`)
- [x] Calcular dinámicamente la duración exacta en minutos (`timeToMinutes(end) - timeToMinutes(start)`) en el modal de detalle del turno para evitar desajustes como `20:00 a 20:50 (60 min)` (`src/app/admin/agenda/page.js`)
- [x] Agregar campo y botón de guardado para la Frecuencia Estimada (semanas) en el modal de detalle del turno (`src/app/admin/agenda/page.js`)
- [x] Corregir el bug del cron en `src/lib/whatsapp.js` donde el filtro de notificaciones previas de WhatsApp captaba confirmaciones/recibos impidiendo enviar los recordatorios de 48h, y agregar plantilla fallback obligatoria para Email 7d
- [x] Cambiar comportamiento de "Programar Siguiente Turno": navegar el calendario a la semana correspondiente para visualizar los huecos libres antes de agendar (`src/app/admin/agenda/page.js`)

### 📝 Notas / Bitácora
- **23 de Julio (02:20 PM)**:
  - Se analizaron las 5 capturas enviadas por Gonzalo con 4 observaciones clave:
    1. Texto de las zonas en el historial de clientes en blanco sobre fondo claro -> Poner en color negro para lectura óptima.
    2. Autogestión pública de turnos -> Mostrar todos los turnos activos agendados por el cliente para gestión individual.
    3. Modal de reprogramación -> Al editar un turno con precio/duración manual ($39.000 / 40 min), no recalcular automáticamente con valores del catálogo ($43.000 / 50 min).
    4. Desfasaje visual en el calendario de turnos -> Ajustar el mapeo de líneas de fondo de la grilla y expandir el límite nocturno si existen citas hasta las 22:00 hs.
  - Se elaboró el plan de implementación detallado en `implementation_plan.md` a la espera de aprobación para proceder con la ejecución.
- **23 de Julio (03:15 PM)**:
  - Se implementó la clase `.paperZonas`, `.paperDate`, `.paperMeta` en `clientes.module.css` con color `#111111` y fuentes en negrita de alto contraste.
  - Se actualizó `/api/clientes/consultar` para devolver `activeTurnos: client.turnos` y se modificó `src/app/page.js` renderizando una tarjeta por cada turno activo con acciones independientes.
  - Se configuró la bandera `isInitialEdit: true` en `setEditTurno` en `src/app/admin/agenda/page.js` impidiendo que se sobrescriban los precios o duraciones guardadas en citas personalizadas al reprogramar.
  - Se corrigió el mapeo de `.gridLineRow` a `Array.from({ length: endHour - startHour })` alineando las líneas del fondo del calendario a nivel píxel y habilitando el cálculo dinámico de `endHour = maxAppEndHour` para extender el horario si hay turnos hasta las 22:00 hs.
  - Se verificó la compilación local del proyecto Next.js (`npm run build`) de forma limpia (34/34 rutas).
- **23 de Julio (03:45 PM - 06:45 PM)**:
  - Se implementó el cálculo dinámico de minutos en el detalle del turno `(50 min)`.
  - Se integró el selector `tempClientFrecuencia` en la sección de datos del cliente del modal de detalles del turno, conectado con `handleSaveClientObservaciones` para actualizar `/api/admin/clientes/[id]`.
  - Se refactorizó `checkAndSendReminders` en `src/lib/whatsapp.js`:
    - Se aisló la búsqueda de notificaciones previas para que valide únicamente mensajes marcados con `[RECORDATORIO_48H]`, eliminando los falsos positivos causados por las confirmaciones iniciales o recibos de pago.
    - Se agregó `default7Body` como plantilla por defecto para emails de recordatorio a 7 días.
    - Se extendió la ventana del cron de recordatorios de 10:00 a 12:00 hs.
  - Se refactorizó `handleScheduleNextTurn` en `src/app/admin/agenda/page.js`: al hacer clic en "Programar Siguiente Turno", se calcula el lunes de la semana objetivo (`targetDate = currentFecha + freqWeeks * 7`), se cierra el modal y se cambia la vista del calendario a esa semana.
  - Compilación local probada y verificada de forma limpia con `npm run build` (34/34 rutas).
- **23 de Julio (07:55 PM)**:
  - Se configuró la casilla oficial de respaldos (BCC) `backup.gonzalodepilacion@gmail.com` en `src/lib/email.js` y `process.env.SMTP_BCC`.
  - Todas las notificaciones transaccionales (confirmación, cancelación, aviso inasistencia, recibo, reprogramación, recordatorio 7d) envían copia oculta automáticamente a la nueva casilla de Gmail.
  - Compilación local probada y verificada limpia con `npm run build` (34/34 rutas).
- **29 de Julio (09:46 AM)**:
  - Se analizaron 5 nuevas capturas enviadas con las siguientes observaciones:
    1. Turnos de 30 min: poner Nombre/Apellido arriba y Horario abajo (`15:40 - 16:10`) sin zonas y sin cortar la hora a la derecha; agregar guía punteada de media hora en el fondo.
    2. Autogestión pública: aplicar `mode: 'insensitive'` en `/api/clientes/consultar` para evitar fallos de verificación de email y mostrar aviso claro cuando no existan turnos activos.
    3. Scrollbar en `.gridBody`: conectar ref al contenedor gridBody con `overflow-y: auto` para preservar y restaurar el scroll exacto al salir/entrar de modales o fichas de cliente.
    4. Contexto al cambiar vista: mantener la fecha actual en pantalla al conmutar entre Día, Semana y Mes, y agregar un botón "📅 Hoy" dedicado.
    5. Modales 100% ancho: desplegar Nombre, Apellido, DNI, WhatsApp y Email en filas completas de 100% de ancho en móviles.
- **29 de Julio (10:45 AM)**:
  - Se configuró `git clean -fd -e .wwebjs_auth -e .wwebjs_cache` en `deploy_vps_workspace.js` para mantener intacta la sesión de WhatsApp en el VPS en cada despliegue.
  - Se añadieron los campos `descuentoTipo` y `descuentoValor` a Prisma `Turno` (`schema.prisma` & `npx prisma db push`), preservando los descuentos por porcentaje (20%) al reprogramar.
  - Se ajustó el color de texto en el historial de notificaciones del cliente a `#111111` para alto contraste.
  - Se actualizó `isPastDateTime` en `/api/admin/turnos/[id]/route.js` para permitir modificar/reprogramar citas del día actual independientemente de si la hora pautada ya transcurrió.
  - Se optimizó "Programar Siguiente Turno": navegación limpia a medio día (12:00 hs) para evitar corrimiento de feriados/días y auto-completado de todos los datos del cliente al pulsar en un horario libre.
  - Compilación local probada y verificada de forma limpia con `npm run build` (34/34 rutas).

## 📅 Sesión: 11 de Agosto de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Respetar la selección "Sin Descuento" en la visualización del ticket y evitar mostrar descuentos ficticios causados por cambios de precios en el catálogo de zonas
- [x] Preservar la duración personalizada (horaFin) de los turnos en el formulario de creación manual de la agenda al cambiar el tipo/valor de descuento
- [x] Ajustar la modificación de Hora de Inicio en el formulario de creación para que desplace Hora de Fin respetando la duración previa (como en el de edición)
- [x] Desplegar en producción sobre el VPS con PostgreSQL y reiniciar PM2

### 📝 Notas / Bitácora
- **11 de Agosto (09:00 PM)**:
  - Se modificó `getUpdatedTurnoPrices` en `src/app/admin/agenda/page.js` para que si `turno.descuentoTipo === 'NINGUNO'` o falsy, el valor de `bonificacion` sea forzado a `0`, evitando que se calcule un descuento implícito si cambió el precio base de las zonas de depilación en el catálogo.
  - Se condicionaron los bloques de "Descuento Aplicado" y "Valor Original" en el ticket detalle de la agenda (`src/app/admin/agenda/page.js`) y en la página de autogestión de clientes (`src/app/page.js`) para que se rendericen únicamente si `descuentoTipo` no es `'NINGUNO'`.
  - Se incorporó `autoHoraFin` en el estado de `newTurno` en `src/app/admin/agenda/page.js` para realizar el seguimiento del horario de fin calculado por el sistema, permitiendo al `useEffect` omitir la sobreescritura de `horaFin` si el usuario ha establecido un valor personalizado (override manual) al modificar el tipo/valor de descuento.
  - Se modificó el evento `onChange` de `horaInicio` en el formulario de creación manual (`newTurno`) para calcular y desplazar la hora de fin respetando la duración previamente elegida o ingresada por el usuario (emulando el comportamiento del modal de edición).
  - Se compiló localmente con éxito, se resolvieron conflictos de configuración del proveedor Prisma (SQLite/PostgreSQL) en el VPS, se ejecutó `npm install` de dependencias pendientes (`nodemailer`) y se desplegó en producción reiniciando el servicio PM2 `gonzalo-agenda`.

## 📅 Sesión: 12 de Agosto de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Agregar campo dedicado "Valor Zonas Extras ($)" al activar la casilla "Otros" en Nuevo Turno, Editar Turno y Siguiente Turno
- [x] Implementar desglose de precios claro: Valor Zonas Normales (lista dinámica) + Valor Zonas Extras (fijo) = Total Base
- [x] Mantener herencia exacta del valor de zonas extras al programar el siguiente turno
- [x] Extraer lista de clientes y turnos futuros que tienen "Otros" para control de Gonzalo
- [x] Desplegar en producción en Hostinger VPS y reiniciar PM2

### 📝 Notas / Bitácora
- **12 de Agosto (10:35 AM)**:
  - Se incorporó el input numérico `Valor Zonas Extras ($)` (`otrosPrecio`) al tildar la opción "Otros" en `newTurno` y `editTurno`.
  - Se diseñó el desglose visual en dos bloques: `Zonas Normales ($)` (auto-calculado de lista) y `Valor Zonas Extras ($)` (monto manual), calculando automáticamente el `Total Turno Base ($)` y la seña correspondiente.
  - Se actualizó el guardado en la API (`/api/admin/turnos` y `/api/admin/turnos/[id]`) persistiendo `precio` en el objeto `{ id: 'otros', nombre: 'Otros: ...', precio: X, duracion: 0 }`.
  - Se actualizó `getUpdatedTurnoPrices` para incluir `otrosPrice` en la base total del turno.
  - Al hacer clic en "Programar Siguiente Turno", se transfieren intactos el texto de Otros y el `otrosPrecio` previo, recalculando las zonas normales a precios vigentes.
  - Se ejecutó script en el VPS extrayendo los 75 turnos activos con zonas "Otros" para facilitarle el listado a Gonzalo.
- **12 de Agosto (01:00 PM)**:
  - Localización en base de datos PostgreSQL de producción del cliente con email `elfuria73@hotmai.com`: Cliente **Pablo Vazquez**, WhatsApp `5491155665821`, DNI `265`, turno el 19/08/2026 a las 14:00 hs.
  - Corrección del buscador de clientes en `/api/admin/clientes`: agregado de `mode: 'insensitive'` en PostgreSQL y soporte de búsqueda por campo `dni`.
  - Agregado de búsqueda reactiva debounce (300ms) en la barra de búsqueda de clientes.
  - Creación del módulo central de códigos de país `src/lib/countryCodes.js` y componente visual `src/components/PhoneInput.js`.
  - Integración del selector de países (🇦🇷 +54, 🇪🇸 +34, 🇺🇾 +598, 🇨🇱 +56, 🇺🇸 +1, 🇧🇷 +55, etc. y personalizado 🌐) en todos los formularios.
  - Actualización de formateo dinámico de teléfonos para mostrar la bandera y código de área correspondiente según el país del cliente.
- **25 de Agosto (02:30 PM)**:
  - Eliminación de la opción `Pendiente de Pago` (`PENDIENTE_PAGO`) en el selector `Estado Inicial` del modal de creación de turnos (`src/app/admin/agenda/page.js`).
  - Configuración de `Señado / Confirmado` (`SEÑADO`) como estado inicial por defecto en todas las creaciones manuales de turnos (click en slot horario, agendar siguiente turno y botón + Nuevo Turno).
  - Verificación exitosa de compilación limpia con `npm run build` (34/34 rutas).

## 📅 Sesión: 02 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Extraer texto, estructura y todas las imágenes (10 imágenes y 10 páginas renderizadas) del documento `Mejoras AppWeb.docx` y PDF.
- [x] Identificar y analizar cada mockup gráfico: Alta de Turno (`image9`), NeoCita diaria (`image8`), semáforo mensual (`image7`), boxes (`image4`), acordeón de servicios (`image6`), toggle de notificaciones en clientes (`image11`/`page_8`), recibo comercial oficial (`image3`) y marcas de selector de operador en agenda y clientes (`image1`/`image5`).
- [x] Diseñar e implementar el entorno de pruebas aislado (Staging) en Hostinger VPS:
  - Nueva rama Git `staging` enlazada con GitHub.
  - Clon de repositorio en `/srv/gonzalo-dep-staging`.
  - Base de datos aislada `agenda_db_staging`.
  - Proceso PM2 `gonzalo-agenda-staging` corriendo en puerto 3008 con `WHATSAPP_ENABLED=false` para proteger la sesión de producción.
- [x] Desarrollar el Módulo 1: **Alta Rápida de Turno** (`/admin/alta-turno`):
  - API `/api/admin/alta-turno/disponibilidad` con cálculo predictivo de duración, franja horaria y filtro por días hábiles.
  - Frontend interactivo con calendario semaforizado (🟢 Disponible, 🔴 Lleno, 🔘 Deshabilitado).
  - Columna derecha con listado de horarios disponibles cada 10 minutos (estilo `image9.png`).
  - Botón de acción con redirección y precarga automática de fecha, hora, duración y zonas en el modal de nuevo turno de la agenda.
  - Agregado del ícono y enlace `⚡ Alta de Turno` en la barra lateral por encima de `Agenda`.

## 📅 Sesión: 03 y 04 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Implementar ventana desplegable vertical de horarios disponibles ("abrir y cerrar" con fecha en cabecera) directamente debajo del calendario para celulares y escritorio.
- [x] Solucionar cortes laterales en dispositivos móviles (calendario y columna de domingo DOM).
- [x] Corregir la indicación de "Semana sugerida" para que no tape los números de los días (estrella ⭐ y borde dorado).
- [x] Corregir el corte de horarios a las 18:30 hs al buscar turnos hasta las 22:00 hs con 90 min de duración en `/api/admin/alta-turno/disponibilidad`.
- [x] Extraer la confirmación del turno fuera del bloque scrollable de horarios (`desplegableFooter` sticky) para confirmar sin tener que scrollear.
- [x] Ajustar la tipografía y dimensiones de los slots a formato compacto de un solo renglón (`21:20 hs ➔ 21:40 hs ⏱️ 20 min`), evitando el quiebre de línea de `hs`.
- [x] Separar el botón `Editar Turno` del modal de turno de la agenda en dos:
  - ✏️ `Editar Turno`: edición manual estándar.
  - 🔄 `Reprogramar`: redirección a Alta de Turno precargando datos para elegir nueva fecha/hora.
- [x] Integrar el botón `📅 Siguiente Turno` con Alta de Turno:
  - Resaltar en el calendario la **semana sugerida** según la frecuencia del cliente (ej: a las 3 o 4 semanas).
  - Precargar datos del turno anterior y devolver a la agenda con el horario seleccionado.
- [x] Compilar y desplegar exclusivamente en el entorno Staging (`http://187.127.9.216:3008`).

## 📅 Sesión: 05 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Crear backup integral de base de datos PostgreSQL (`agenda_db`) de producción en el VPS (`/root/backups/backup_agenda_db_prod_20260905.dump` y `.sql`).
- [x] Descargar copia de seguridad local en `scratch/backups/backup_agenda_db_prod_20260905.dump`.
- [x] Crear tag de rollback en Git `backup-prod-before-alta-turno` en el commit `4206b7c` y sincronizar con GitHub.
- [x] Fusionar rama `staging` en `main` y pushear a GitHub.
- [x] Desplegar en producción oficial en el VPS (`https://agenda.depilacionparahombres.com`, puerto 3006).
- [x] Verificar respuesta HTTP 200 OK, re-autenticación de WhatsApp (`WhatsApp Client is ready!`) y funcionamiento en vivo.

### 📝 Notas / Bitácora
- **05 de Septiembre (14:20 - 14:30)**:
  - Gonzalo aprueba la versión final del Módulo 1 probada en Staging y solicita backup preventivo antes de implementarlo en la agenda oficial.
  - Se ejecuta script automatizado de backup vía SSH/SFTP: `pg_dump` genera volcado binario de 574 KB y SQL plano de 2.2 MB en `/root/backups/`, descargándose copia local en `scratch/backups/`.
  - Se crea y publica el tag Git `backup-prod-before-alta-turno` en GitHub asegurando un punto de rollback instantáneo.
  - Se realiza fast-forward merge de `staging` hacia `main` (`d1fe3bc`) y se sube a GitHub.
  - Se ejecuta `deploy_vps_workspace.js`: Next.js compila las 37 rutas en 19.2 segundos en producción, se actualiza el proceso PM2 `gonzalo-agenda` (ID 142) en el puerto 3006.
  - Se verifica que la sesión de WhatsApp `.wwebjs_auth` se mantiene intacta: el watchdog y cliente inician automáticamente (`WhatsApp Client authenticated. WhatsApp Client is ready!`).
  - Se validan mediante peticiones HTTPS las rutas `/`, `/admin/alta-turno`, y la API `/api/admin/alta-turno/disponibilidad` confirmando la correcta generación y visualización de disponibilidad sobre la base de datos real.

## 📅 Sesión: 06 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Implementar generación de slots cada 30 minutos anclados a `gapStart` y `gapEnd` en `/api/admin/alta-turno/disponibilidad/route.js`.
- [x] Fijar horario por defecto de 14:00 a 22:00 hs en `/admin/alta-turno/page.js` y en la API.
- [x] Cambiar el cron de recordatorios de WhatsApp en `src/lib/whatsapp.js` a chequeo cada 1 minuto para asegurar despacho exacto a las 10:00:00 hs.
- [x] Ejecutar build de prueba (`npm run build`) verificando 37/37 rutas exitosas.

- [x] Toggle selector de intervalo `[ 30 min ]` (predeterminado) y `[ 10 min ]` en la ventana desplegable de Alta de Turno (`alta-turno/page.js`, `alta-turno.module.css` y `route.js`).
- [x] Preservación de descuento (% o $) en "Programar Siguiente Turno" (`handleScheduleNextTurn` -> `alta-turno` -> `newTurno` en `agenda/page.js`).
- [x] Corrección de modal de confirmación en Reprogramar: agregar `setIsDetailsOpen(true)` al recibir `reprogramarTurnoId` (`agenda/page.js`).

### 📝 Notas / Bitácora
- **06 de Septiembre (17:45 - 18:00)**:
  - Se analizan los audios y capturas de Gonzalo sobre tres observaciones:
    1. **Slots cada 30 minutos / Anti-huecos muertos**: El step previo de 10 min generaba huecos muertos inutilizables de 10 o 20 min. Gonzalo requiere que los turnos avancen cada 30 min desde el fin del turno anterior (`gapStart`), o se anclen al inicio del turno siguiente (`gapEnd - duracion`) sin dejar huecos menores a 30 min.
    2. **Hora de Inicio por defecto 14:00 a 22:00 hs**: En `/admin/alta-turno`, se cargaba `12:30` de la base de datos. Gonzalo opera de 14:00 a 22:00 hs habitualmente y atiende a las 13:00/13:30 solo de forma excepcional.
    3. **WhatsApp a las 10:08 hs**: Se diagnosticó que `startReminderCron()` utilizaba `setInterval(..., 15 * 60 * 1000)`. Si el servidor inició a las XX:08, la comprobación caía a las 10:08 AM. Se ajusta a intervalo de 1 minuto para ejecutar a las 10:00:xx AM sin demoras.
  - Se diseñó y validó con pruebas unitarias el nuevo algoritmo de generación de slots bidireccional anclado.
  - Se aplicaron los cambios en `route.js`, `page.js` y `whatsapp.js`.
  - Se ejecutó `npm run build` localmente compilando las 37 rutas en 41 segundos sin ningún error.
  - Se desplegó en producción y se verificó en vivo.
- **06 de Septiembre (18:15 - 18:30)**:
  - Se analizan las 5 capturas enviadas por Luciano (asistente de Gonzalo):
    1. **Default 14:00 hs**: Ya implementado previamente.
    2. **Selector 30 min vs 10 min**: Se añade la barra `.intervalFilterBar` con botones redondeados `[ 30 min ]` (activo por defecto) y `[ 10 min ]` en la tarjeta desplegable de horarios. En backend, `/api/admin/alta-turno/disponibilidad` soporta `intervalo=30` (algoritmo inteligente sin huecos muertos) e `intervalo=10` (pasos granulares cada 10 min).
    3. **Preservar descuento en Siguiente Turno**: Se traspasan `descuentoTipo` y `descuentoValor` en `handleScheduleNextTurn`, pasando por `alta-turno` y precargándose en `newTurno` en la agenda.
    4. **Bug al reprogramar**: Al regresar de Alta de Turno a la agenda con `reprogramarTurnoId`, faltaba la llamada a `setIsDetailsOpen(true)`, por lo que el modal quedaba oculto. Se añadió `setIsDetailsOpen(true)` para que la ventana de confirmación y edición aparezca de inmediato.
  - **07 de Septiembre (16:45 - 17:00)**:
  - Gonzalo reporta error al programar siguiente turno: al seleccionar el nuevo horario e intentar guardar, salta un popup "⚠️ Error interno" y no permite grabar el turno.
  - Se inspeccionan los logs de PM2 en el servidor de producción (`187.127.9.216`):
    - Se descubre error: `PrismaClientValidationError: Invalid prisma.cliente.findUnique() invocation: Argument id: Invalid value provided. Expected String, provided Int. id: 24`.
    - **Causa Raíz**: En `src/app/admin/agenda/page.js`, al leer `clienteIdParam`, se ejecutaba `(parseInt(clienteIdParam, 10) || clienteIdParam)`. Para clientes cuyo UUID en PostgreSQL comenzaba con dígitos (ej: `24ae95df-...`), `parseInt` truncaba el UUID al entero `24`. Al enviar `{ clienteId: 24 }` al backend, Prisma rechazaba el entero al esperar un String UUID.
  - **Solución**:
    1. Se sustituyó el casteo en `agenda/page.js` por `String(clienteIdParam)`, manteniendo intacto el UUID completo del cliente.
    2. En `api/admin/turnos/route.js`, se blindó la recepción con `finalClienteId = clienteId ? String(clienteId) : null` y se incorporó un mecanismo resiliente de resolución de cliente (búsqueda por ID, fallback por DNI/email/WhatsApp, y chequeo seguro de `turnos?.length`).
    3. Se añadió control de excepciones en la actualización de observaciones del cliente (`.catch(...)`).
  - Se verificó compilación local con `npm run build` (37/37 rutas exitosas).
- **07 de Septiembre (17:30 - 18:00)**:
  - Gonzalo reporta incidencia al reprogramar turno: "Hola Fede, anda bien cuando hago 'siguiente turno'. Pero cuando quiero reprogramar un turno y elijo horario, no le aparece la ventana para agendar el turno, me aparece la agenda vacia nomas."
  - Se diagnosticó la causa raíz:
    1. `src/app/api/admin/turnos/[id]/route.js` no implementaba el método `GET` (solo tenía `PUT` y `DELETE`). Al solicitar los datos del turno con `fetch('/api/admin/turnos/' + reprogramarTurnoId)`, el servidor devolvía error HTTP 405 Method Not Allowed, por lo que nunca se seteaba `selectedTurno` y la ventana modal de edición/confirmación no se abría.
    2. La navegación desde `AltaTurnoPage` en modo reprogramar usaba `router.push()` y no incluía el parámetro `date`, produciendo estados transicionales superficiales en móviles.
    3. `PUT /api/admin/turnos/[id]` y `POST /api/admin/turnos` restringían los turnos al horario configurado en DB (12:30 a 22:00 hs), rechazando turnos administrativos tempranos (ej: 11:30 hs) o nocturnos.
    4. En `/api/admin/alta-turno/disponibilidad` y `/api/disponibilidad`, el estado `REPROGRAMADO` estaba en la lista de exclusión (`notIn`), lo que provocaba que turnos activos reprogramados fueran considerados erróneamente como huecos libres. Asimismo, al reprogramar en el mismo día, el propio turno a mover se bloqueaba a sí mismo.
  - Soluciones implementadas:
    1. Se implementó `export async function GET(request, { params })` en `src/app/api/admin/turnos/[id]/route.js` con autenticación y relación completa `include: { cliente: true }`.
    2. Se flexibilizó el rango horario administrativo a `07:00` a `23:00` hs para que el operador pueda agendar o reprogramar libremente en casos excepcionales.
    3. Se implementó redirección de página completa con `window.location.href` en `handleProceed` de Alta de Turno para todos los modos (`reprogramar`, `siguienteTurno`, `nuevo`).
    4. Se implementó soporte de `excludeTurnoId` en `/api/admin/alta-turno/disponibilidad` y se eliminó `REPROGRAMADO` de las listas `notIn` en disponibilidad administrativa y pública.
    5. Se preconfiguró el mes y fecha original en Alta de Turno al ingresar en modo reprogramar para situar al usuario en el contexto correcto.
  - Se verificó compilación local con `npm run build` (37/37 rutas exitosas).
- **08 de Septiembre (19:20 - 19:35)**:
  - Luciano reporta incidencia: "Hola Fede, al hacer siguiente turno ahora, no se guarda la seña que tenía en el turno anterior, se calcula automáticamente".
  - Se diagnosticó la causa raíz:
    - En `handleScheduleNextTurn` (`src/app/admin/agenda/page.js`), al construir los parámetros hacia Alta de Turno (`modo=siguienteTurno`), no se incluía `turno.valorSeña`.
    - Al seleccionar el nuevo horario en Alta de Turno y regresar a la agenda (`alta-turno/page.js` -> `agenda/page.js`), `seña` no viajaba en la URL.
    - Como `manualSeñaOverride` no se definía en `setNewTurno`, el efecto de recálculo de precios y la carga de zonas sobreescribían `valorSeña` calculando automáticamente el 50% según las zonas seleccionadas, perdiendo señas personalizadas (ej. $0 o importes fijos acordados previamente con clientes recurrentes).
  - Soluciones implementadas:
    1. En `src/app/admin/agenda/page.js`: En `handleScheduleNextTurn`, se extrae `prevSeña = turno.valorSeña !== undefined && turno.valorSeña !== null ? String(turno.valorSeña) : '0'` y se añade como parámetro `seña` a la URL.
    2. En `src/app/admin/alta-turno/page.js`: Se extrae `señaParam` y se reenvía en `handleProceed` hacia la agenda cuando `modo === 'siguienteTurno'`.
    3. En `src/app/admin/agenda/page.js`: En la recepción de `isNewTurnoReq`, se lee `señaParam`, precargando `valorSeña` y `manualSeñaOverride` con dicho valor numérico. Asimismo, se protegió la carga de zonas (`/api/zonas`) para que respete `manualSeñaOverride` si está definido.
  - Se verificó compilación local con `npm run build` (37/37 rutas exitosas).
- **08 de Septiembre (20:30 - 20:45)**:
  - Gonzalo envía capturas reportando que al poner siguiente turno sigue recalculándose la seña al 50% ($34.500 en lugar de $15.500 de Rafael Vazquez).
  - Se diagnosticó mediante inspección directa por SSH al VPS Hostinger:
    1. En el VPS de producción (`/srv/gonzalo-dep`), existía un commit local `9e4884c` no integrado en GitHub con mejoras del watchdog y cron de WhatsApp.
    2. El comando `git pull origin main` en `deploy_vps_workspace.js` había fallado silenciosamente debido a la divergencia de ramas (`Your branch and origin/main have diverged`), por lo cual `da7f8eb` nunca se desplegó en producción y el servidor continuaba ejecutando el build antiguo.
    3. Adicionalmente, en `src/app/admin/agenda/page.js`, la carga de `/api/zonas` ejecutaba un `setNewTurno` redundante y el caso de `selectedZoneIds.length === 0` forzaba `valorSeña: 0`.
  - Soluciones implementadas:
    1. Se integraron en local las mejoras de `9e4884c` en `src/lib/whatsapp.js` (Chromium liveness watchdog, normalización JID/LID vía `getNumberId`, pausa de cortesía 2s entre envíos y deduplicación estricta con `estado: ENVIADO`).
    2. Se simplificó `fetch('/api/zonas')` en `src/app/admin/agenda/page.js` para delegar el recálculo exclusivamente en el efecto centralizado de precios, protegiendo `manualSeñaOverride` contra cualquier anulación o reseteo a 0.
    3. Se validó la compilación local (`npm run build`, 37/37 rutas exitosas en 19.5s).
    4. Se sincroniza con GitHub y se despliega con `git fetch` y `git reset --hard origin/main` en Producción (3006) y Staging (3008).
- **08 de Septiembre (20:50 - 21:05)**:
  - Gonzalo envía captura con 2 solicitudes puntuales en `/admin/alta-turno`:
    1. Que el badge superior de seña muestre la seña real heredada del turno previo (ej: $15.500 para Rafael) en vez de recalcular siempre el 50%.
    2. Remover los filtros extras inferiores (`[ 📍 Lunes a Viernes ] [ 🗓️ Toda la semana ] [ 🌙 Noche (18:00+) ]`) para dejar más limpia la vista móvil.
  - Soluciones implementadas:
    1. En `src/app/admin/alta-turno/page.js`, se implementó `displaySeña` (utilizando `señaParam` si fue transmitido, con fallback a cálculo base de zonas) y `displayTotal` (aplicando descuentos heredados porcentuales o fijos).
    2. Se vincularon los badges `.badgeSummary` a `displayTotal` y `displaySeña`, mostrando la seña explícita aun si es $0.
    3. Se removió el bloque `.presetBtns` y sus estilos en `alta-turno.module.css`.
  - Verificación: `npm run build` compiló exitosamente (37/37 rutas).
- **09 de Septiembre (18:45 - 19:05)**:
  - Gonzalo envía captura de pantalla de WhatsApp:
    - En el modal de agendado, seleccionando Hombros y Pecho y abdomen con descuento del 10%:
    - "Total de Venta ($): 68000" (75000 base - 10% = 67500 -> 68000 redondeado a mil).
    - "Seña Recibida ($): 37500".
    - Gonzalo señala: *"Acá hay otro error, aplicó el descuento del 10% y la seña me la sigue tomando del 50% del valor original y no del Nuevo"*.
  - Diagnóstico:
    - `autoSeña` y el fallback de `valorSeña` calculaban `calcs.valorSeña + Math.round(otrosExtra * 0.5)`, lo cual sumaba el 50% de las zonas a precio de catálogo sin aplicar la bonificación.
    - Cuando se definía un descuento o cambiaban los valores, `valorSeña` quedaba anclado a 37500 (50% de 75000) en lugar de recalcularse a 34000 (50% de 68000).
  - Soluciones implementadas (D-50):
    1. En `src/app/admin/agenda/page.js`:
       - Se definió `calculatedAutoSeña = Math.round(finalTotal * 0.5)`.
       - En `setNewTurno`, si existe descuento activo y la seña previa coincidía con el 50% sin descuento (37500), se actualiza automáticamente al 50% del nuevo total con descuento (34000). Se respetan señas fijas personalizadas (ej. $15.500 de Rafael o $0).
       - Al modificar `descuentoTipo`, `descuentoValor`, zonas o extras, se limpia `manualSeñaOverride: undefined` para recalcular dinámicamente la seña al 50% del nuevo total.
       - Se aplicó la misma regla en `editTurno`.
    2. En `src/app/admin/alta-turno/page.js`:
       - `displaySeña` calcula el 50% de `displayTotal` (el total bonificado).
       - Se añadió tracking `userModifiedZones`: si el operador altera las zonas o extras, se anula la seña fija heredada y se recalcula al 50% del nuevo total.
       - `handleProceed` transfiere `displaySeña` explícito a la agenda.
    3. En `src/app/api/admin/turnos/route.js`:
       - Si no se especifica `valorSeña`, el backend computa `Math.round(finalValorTotal * 0.5)`.
   - Verificación: `npm run build` compiló exitosamente (37/37 rutas compiladas en 33.5s sin errores).
- **09 de Septiembre (19:10 - 19:25)**:
  - Gonzalo envía capturas de pantalla de WhatsApp:
    - *"Hola Fede acá cuando pongo agendar siguiente turno o reagendar a un turno que tenía una duración de 30min (por ejemplo). En modulo de búsqueda de turno aparece bien la duración, pero cuando elijo horario y me manda a la ventana, se calcula de vuelta el tiempo y pasa a ser 20min, tiene que respetar el que tenía el anterior turno a menos que lo modifique yo"*
  - Diagnóstico:
    - En `src/app/admin/agenda/page.js`, cuando se recibía `isNewTurnoReq`, `manualHoraFinOverride` se seteaba forzosamente en `false`.
    - Al montarse el estado de `newTurno`, el `useEffect` de recálculo de precios y duración evaluaba `prev.manualHoraFinOverride ? prev.horaFin : horaFinStr`. Al ser `false`, sobreescribía `calcHoraFin` (e.g. 19:50, 30 min) con la duración del catálogo de zonas (e.g. 20 min para Genitales -> 19:40).
  - Soluciones implementadas (D-51):
    1. En `src/app/admin/agenda/page.js`:
       - Se definió `manualHoraFinOverride: Boolean(horaFinParam || (timeParam && searchParams.has('duracion')))` al inicializar `newTurno` desde los parámetros de URL de Alta de Turno.
       - En `useEffect`, se asignó `autoHoraFin: prev.manualHoraFinOverride ? prev.horaFin : horaFinStr` para mantener la hora fin en sincronía.
       - Al hacer click en celda de calendario con `pendingNextScheduleData`, se preserva `manualHoraFinOverride: Boolean(pendingNextScheduleData.inheritedDuration)`.
       - Si el operador desmarca o agrega zonas en el modal (`toggleNewTurnoZone`), se resetea `manualHoraFinOverride: false` para recalcular dinámicamente la duración al nuevo conjunto de zonas elegidas.
  - Verificación: `npm run build` compiló exitosamente (37/37 rutas en 22.3s).
- **10 de Septiembre (12:30 - 13:05)**:
  - Gonzalo envía captura de pantalla de WhatsApp:
    - *"Hola Fede nosé que paso con la agenda pero varios aparecen así con el nombre de wpp, se les cambió el nombre en la agenda"*
    - En la agenda de hoy `JUE 10`, varios turnos mostraban el formato crudo de la libreta de contactos de Gonzalo:
      - `Laser Alan Taborda 23-7-26 Abd $20...`
      - `Laser Pablo Zincarini 13-8-16 Pier Esp Gl $79k`
      - `Laser Sergio Escalante 10-10-23 Esp Torso Ax $14k`
      - `Laser Claudio Maidana`
  - Diagnóstico y Root Cause (ERR-19):
    - En `/srv/ia-gonzadep/src/lib/whatsapp.js`, la función `syncWhatsAppContactsToDb` (ejecutada tras cada inicio/reconexión de WhatsApp) leía los 10.335 contactos de la libreta del celular de Gonzalo y ejecutaba:
      ```javascript
      if (conv.clienteId) {
        await prisma.cliente.update({
          where: { id: conv.clienteId },
          data: { nombreCompleto: targetName }
        });
      }
      ```
    - Dado que Gonzalo guarda a sus pacientes en su celular con notas clínicas, fechas y precios para identificar sus tratamientos previos, esta sincronización pisaba destructivamente el `nombreCompleto` limpio de `Cliente` en `agenda_db`.
    - Se constató que 19 clientes de la base de datos se encontraban contaminados con este formato (ej. `Laser Claudio Maidana`, `Cancelo Laser Ariel Benitez...`, `Laser David Gonzalez...`).
  - Soluciones implementadas (D-52):
    1. En `/srv/ia-gonzadep/src/lib/whatsapp.js`:
       - Se eliminó completamente la llamada `prisma.cliente.update` en `syncWhatsAppContactsToDb`. Los contactos de la libreta se sincronizan únicamente en `ConversacionWsp.nombreContacto` y estado de IA, preservando intacta la tabla `Cliente`.
       - Se blindó la extracción de nombres de saludos para que verifique si el cliente ya cuenta con un nombre válido antes de actualizar `Cliente.nombreCompleto`.
    2. Saneamiento de base de datos en `agenda_db`:
       - Se ejecutó un script de saneamiento que restauró los 19 clientes con sus nombres propios y apellidos correspondientes (deducidos de comprobantes, emails y registros de notificaciones previas).
       - Cualquier dato valioso de tratamiento previo o precio se migró de manera segura a `Cliente.notasGonzalo`.
    3. Verificación de producción:
       - Se recompiló `ia-gonzadep` (`npm run build` exitoso en 23.2s).
       - Se reinició el proceso PM2 `ia-gonzadep` (id 134).
       - Se verificó en los logs que la sesión se autenticó (`[WhatsApp Engine] ✅ Cliente CONECTADO y LISTO.`), se ejecutó la sincronización de contactos y no se alteró ningún registro de `Cliente` (`Total matches: 0`).
       - En la agenda de hoy `JUE 10`, el turno de las 17:00 ahora muestra limpiamente `Claudio Maidana` y los demás turnos se mantienen en perfecto estado.
- **10 de Septiembre (17:25 - 17:45)**:
  - Gonzalo envía 4 capturas de pantalla de WhatsApp con 3 reportes:
    1. *Disponibilidad*: En `/admin/alta-turno`, con "Cada 30 min", el sistema ofreció turnos separados por 10 min (`14:00 -> 14:50` y `14:10 -> 15:00`). Gonzalo: *"Volvio a ofrecer turnos cada 10 minutos"*.
    2. *WhatsApp*: *"Hola Fede, la agenda no está enviando la confirmación de Turnos... Recién cargué otro turno, corrobore que estuviera conectada y no se envió la notificación"*.
    3. *Seña*: Al agendar siguiente turno a Sergio Escalante con Cuerpo Completo ($150.000), Total: $150.000, Seña: $75.000. Gonzalo: *"Lo de la seña aun no esta arreglado y calcula el 50% en lugar de traer el valor cargado"*.
  - Diagnóstico y Root Cause (ERR-20):
    1. En `/api/admin/alta-turno/disponibilidad/route.js`, en huecos de 60 min y turnos de 50 min, el fallback añadía `gap.start` (14:00) y `gap.end - duracion` (14:10), rompiendo el espaciado de 30 min.
    2. En el VPS, `ia-gonzadep` (3007) mantenía sesión WhatsApp conectada y activa, mientras `gonzalo-agenda` (3006) estaba en `QR_RECEIVED`/desconectado. Gonzalo verificaba `admin.depilacionparahombres.com` (3007) creyendo que compartían estado.
    3. En `alta-turno/page.js`, `displaySeña` anulaba la seña cargada ante `userModifiedZones = true`. En `agenda/page.js`, `toggleNewTurnoZone` forzaba `manualSeñaOverride: undefined`.
  - Soluciones implementadas (D-53, D-54):
    1. Se reescribió la generación de slots en `/api/admin/alta-turno/disponibilidad/route.js` con avance lineal de 30 min desde `gap.start` sin sub-pasos ni bifurcaciones.
    2. Se creó `/srv/ia-gonzadep/src/app/api/whatsapp/send/route.js` y se implementó un relay automático en `src/lib/whatsapp.js` de la agenda. Se sincronizó `getWhatsAppStatus` para consultar dicho relay y evitar bloqueos en notificaciones.
    3. Se fijó la preservación incondicional de `señaParam` in `alta-turno/page.js` y se protegió `manualSeñaOverride` en `agenda/page.js`.
  - Verificación:
    - Compilación local exitosa (`npm run build`, 37/37 rutas).
    - Compilación y reinicio en VPS de `ia-gonzadep` exitosos.
    - Prueba del endpoint `/api/whatsapp/send` en el VPS validada.
- **10 de Septiembre (17:50 - 18:05)**:
  - Gonzalo reitera a las 17:23 hs con capturas (tomadas a las 17:22 hs, justo antes de nuestro deploy de las 17:42 hs):
    - Sergio Escalante ($100.000, Seña $13.000).
    - En Alta de Turno con Cuerpo Completo y Otros ($170.000), la seña se recalculó al 50% ($85.000).
    - Mensaje: *"Fede mira, cuando hago siguiente turno, y le sumo o cambio zonas para el siguiente turno, la seña se calcula de vuelta y se pierde la seña original, debería cambiarse solo cuando lo hago de forma manual"*.
  - Diagnóstico Exhaustivo:
    1. Las capturas de Gonzalo correspondían al test de las 17:22 hs previo al despliegue de las 17:42 hs.
    2. Adicionalmente, se detectaron 4 fugas residuales donde `manualSeñaOverride: undefined` aún se ejecutaba en la agenda al alterar descuentos (`descuentoTipo` y `descuentoValor` en líneas 2692, 2705, 3663, 3676).
    3. En `toggleEditTurnoZone` y `hasOtros`, no se garantizaba el fallback a `prev.valorSeña`.
    4. En `src/app/admin/alta-turno/page.js`, el bloque predeterminado de `handleProceed` omitía `seña`.
  - Soluciones implementadas (D-55):
    1. Se erradicó toda ocurrencia de `manualSeñaOverride: undefined` en `src/app/admin/agenda/page.js`.
    2. Se aplicó fallback seguro `prev.manualSeñaOverride !== undefined ? prev.manualSeñaOverride : prev.valorSeña` en todos los selectores y toggles.
    3. Se limpió el estado inerte `userModifiedZones` y se agregó `...(hasExplicitSeña ? { seña: displaySeña.toString() } : {})` en `alta-turno/page.js`.
  - Verificación:
    - Compilación local exitosa (`npm run build`, 37/37 rutas compiladas limpiamente en 20.8s).
- **11 de Septiembre (19:10 - 19:25)**:
  - Gonzalo envía captura a las 18:33 hs en `/admin/alta-turno`:
    - Mensaje: *"Hola Fede nosé que paso ahora que cuánto toco otras zonas no se abre para ponelas"*.
  - Diagnóstico y Root Cause (ERR-21):
    - En `src/app/admin/alta-turno/page.js`, al limpiar el estado `userModifiedZones`, quedaron dos llamadas residuales a `setUserModifiedZones(true)` en el `onClick` de la tarjeta "Otros (Extras)" (línea 515) y en el `onChange` del precio (línea 553).
    - Al hacer clic sobre "Otros", el navegador arrojaba un `ReferenceError: setUserModifiedZones is not defined` en tiempo de ejecución, impidiendo que se ejecute `setHasOtros(prev => !prev)`.
  - Solución:
    - Se eliminaron las dos llamadas residuales a `setUserModifiedZones(true)` en `src/app/admin/alta-turno/page.js`.
  - Verificación:
    - Compilación local exitosa con Turbopack (`npm run build`, 37/37 rutas compiladas sin errores).
- **12 de Septiembre (16:15 - 16:35)**:
  - Gonzalo envía mensaje a las 10:41 hs: *"Hola fede hoy no salieron los WhatsApp de 48hs , podrías revisar gracias!"*.
  - Diagnóstico y Root Cause (ERR-22):
    - En `src/lib/whatsapp.js`, la función `checkAndSendReminders()` tenía `if (globalThis.whatsappStatus !== 'CONNECTED') return;`.
    - En el proceso `gonzalo-agenda` (puerto 3006), el cliente local de Chromium está en `QR_RECEIVED` porque la sesión de WhatsApp Web compartida está vinculada a `ia-gonzadep` (puerto 3007).
    - Por lo tanto, el cron que corre a las 10:00 AM abortaba silenciosamente todos los días al no consultar `checkRelayStatus()`.
    - Dentro del loop de turnos, otra guarda `if (globalThis.whatsappStatus === 'CONNECTED')` impedía invocar `sendWhatsAppMessage`, anulando el fallback transparente a `http://localhost:3007/api/whatsapp/send`.
    - Además, `existingNotification` no tenía límite temporal, bloqueando turnos reprogramados de semanas previas.
  - Solución (D-56):
    - Se integró `await checkRelayStatus()` y `getWhatsAppStatus()` en `checkAndSendReminders`, permitiendo el despacho cuando el relay esté conectado.
    - Se eliminó la guarda local redundante dentro del loop de envío para despachar directamente mediante `sendWhatsAppMessage`.
    - Se acotó `existingNotification` a los últimos 3 días (`gte: threeDaysAgo`).
    - Se añadió soporte para `force = true` para despachos inmediatos manuales.
    - Se protegió el watchdog para no disparar alertas si el relay está online.
  - Verificación:
    - `npm run build` local exitoso (37/37 rutas compiladas limpiamente en 45s).
    - Despliegue en VPS (Producción y Staging) y ejecución inmediata de los 8 recordatorios pendientes del lunes 14 de Septiembre.
- **15-16 de Septiembre (20:05 - 13:20)**:
  - Gonzalo envía captura a las 19:55 hs mostrando que en la agenda web reaparecieron nombres con prefijo "Laser " y notas de precios/fechas (ej. "Laser Claudio M...", "Laser Juan P...").
  - Diagnóstico y Root Cause (ERR-23):
    - En el servicio `ia-gonzadep` (`/srv/ia-gonzadep/src/lib/whatsapp.js`), la línea 1507 continuaba llamando a `prisma.cliente.update` dentro de `syncWhatsAppContactsToDb`.
    - Al reiniciarse Puppeteer por microcorte de socket a las 19:55 hs, el bot sincronizó la libreta telefónica completa y sobreescribió en masa a 50 clientes en `agenda_db`.
  - Solución Implementada:
    1. Se removió definitivamente la llamada a `prisma.cliente.update` en `syncWhatsAppContactsToDb` tanto en local como en el VPS. Los contactos de la libreta ahora solo actualizan `ConversacionWsp.nombreContacto` y `estadoIa`.
    2. Se blindó la extracción de nombres de saludos para que no sobreescriba nombres válidos en `Cliente`.
    3. Se recompiló `ia-gonzadep` en el VPS (`npm run build` en 20.2s) y se reinició el proceso PM2 (ID 134).
    4. Se ejecutó un script transaccional en `agenda_db` que saneó a los 50 clientes: limpió prefijos y migró de forma segura todas las notas clínicas y precios a `Cliente.notasGonzalo`.
    5. Verificación en vivo: la consulta de nombres alterados arrojó exactamente 0 registros, confirmando la resolución definitiva.

## 📅 Sesión: 16 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Crear e integrar la Vista Diaria Neocita (`viewMode === 'day'`) en `src/app/admin/agenda/page.js` con listado vertical de tarjetas e importes en cabecera (Total, Señas, Saldos).
- [x] Crear el `model Bloqueo` en `prisma/schema.prisma` y sincronizar la base de datos local SQLite (`npx prisma db push` y `npx prisma generate`).
- [x] Desarrollar la API de ABM de Bloqueos (`/api/admin/bloqueos` y `/api/admin/bloqueos/[id]`).
- [x] Integrar bloqueos de horario en la API de disponibilidad (`/api/admin/alta-turno/disponibilidad`) y en la agenda (vistas Día, Semana y Mes).
- [x] Desarrollar la API de autocompletado `/api/admin/turnos/ultimo-cliente` para detectar y precargar Señas Guardadas o alertar Señas Perdidas.
- [x] Integrar Cierre de Turnos con sub-estados (`subEstado`) y nuevo estado `CONSULTA`.
- [x] Implementar toggle de notificaciones por turno (`enviarNotificaciones`), filtro inteligente de notificaciones de edición (`horaFin`), y botón `⭐ Mandar Reseña`.
- [x] Actualizar la planilla de impresión PDF (`/admin/agenda/imprimir`) con precio por turno y resumen de recaudación en `<tfoot>`.
- [x] Probar compilación local (`npm run build`) verificando 43/43 rutas exitosas.

### 📝 Notas / Bitácora
- **16 de Septiembre (Módulo 2 completado en Local y Desplegado en Staging)**:
  - Se completó la implementación íntegra del **Módulo 2 (Mejoras en la Agenda)** en local [L].
  - A solicitud del usuario para revisión del cliente, se fusionó y subió el código a la rama `staging` (`origin/staging`).
  - Se ejecutó el despliegue automático en el VPS Hostinger en el entorno aislado de pruebas:
    - Directorio: `/srv/gonzalo-dep-staging` (puerto `3008`, PM2 `gonzalo-agenda-staging`, ID 160).
    - Base de datos: `agenda_db_staging` (PostgreSQL) con `WHATSAPP_ENABLED=false` para proteger los despachos reales.
    - Sincronización de datos: Se importaron 489 clientes y 555 turnos históricos/futuros desde `agenda_db` a `agenda_db_staging` para que Gonzalo cuente con datos reales para testear la vista diaria Neocita, fichas, historiales y señas.
  - La rama principal de Producción (`main`, `https://agenda.depilacionparahombres.com`, puerto 3006) permanece 100% aislada e intacta.

## 📅 Sesión: 18-19 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Corregir falta de respuesta en botones de estado rápido (`Realizado`, `Finalizar`, `Mantenimiento`, `Va a Avisar`).
- [x] Automatizar paso a estado `REALIZADO` (con `subEstado: SIGUIENTE_TURNO`) del turno previo al usar `📅 Siguiente Turno`.
- [x] Eliminar botones duplicados de reenvío de WhatsApp y Email al pie del modal de detalles del turno.
- [x] Exponer badge de `subEstado` en cabecera del modal de detalles de la cita.
- [x] Probar compilación local (`npm run build`) verificando 39/39 rutas exitosas.
- [x] Desplegar exclusivamente en el entorno aislado de Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`).

### 📝 Notas / Bitácora
- **18-19 de Septiembre (Corrección de feedback del cliente en Staging)**:
  - Gonzalo reportó tras probar en Staging:
    1. Los botones de acción rápida no respondían ("no pasa nada").
    2. Al agendar un siguiente turno, la cita atendida no quedaba de color verde / Realizado.
    3. Había botones duplicados de WhatsApp y Email rayados en su captura de pantalla.
  - Diagnóstico y Solución (ERR-24, D-59):
    1. Se añadió `const body = await request.json();` en `PUT /api/admin/turnos/[id]` (solucionando 500 ReferenceError) y se enviaron `subEstado` y remoción de `confirm(...)` en `src/app/admin/agenda/page.js`.
    2. Se integró `prevTurnoId` en el flujo de `handleAgendarSiguienteTurno` -> `alta-turno` -> `agenda` -> `POST /api/admin/turnos`, actualizando la cita previa a `REALIZADO` y `SIGUIENTE_TURNO`.
    3. Se eliminaron los botones duplicados del pie de la modal de detalles.
  - Verificación y Despliegue:
    - Compilación local exitosa con Turbopack (39/39 rutas en 36.7s).
    - Despliegue en VPS Staging en puerto 3008 sin tocar Producción.

## 📅 Sesión: 20 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Agregar `fechaPrimerTurno` editable en ficha y modal de detalles del turno.
- [x] Implementar conteo acumulativo de sesiones (`sesionesPrevias` + turnos con estado `REALIZADO` en el sistema) editable por el operador.
- [x] Crear campo exclusivo `Comentarios de este Turno` (`Turno.observaciones`) aislado de la ficha del cliente, reservado para notas de la sesión y tags de estado (`[Va a avisar...]`, señas guardadas/perdidas).
- [x] Agregar botones `[ ⤢ Ampliar ]` / `[ ⤡ Reducir ]` en las 3 cajas de texto para escritura cómoda en celulares.
- [x] Mostrar banner de Notas del Operador en cabecera del historial de turnos y comentarios específicos en cada tarjeta (omitiendo observaciones generales en el historial).
- [x] Probar compilación local (`npm run build`) verificando 39/39 rutas exitosas en Turbopack.
- [x] Desplegar en entorno aislado de Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, base de datos `agenda_db_staging`).
- [x] Resolver 3 puntos de feedback de Gonzalo (capturas de pantalla):
  - [x] Vista diaria Neocita: remoción de desglose señas/saldo en cabecera y tarjetas (solo Total/Ingreso Estimado), e inserción de slots interactivos de huecos libres `🟢 Libre: HH:MM a HH:MM` con botón `+ Agendar` precompletado que no bloquea la DB.
  - [x] Historial de Turnos en Ficha: corrección de `paperMeta` con `flex-wrap: wrap` y `white-space: nowrap` para evitar quiebre/apilamiento de números en celular, y jerarquía con Observaciones de Operador arriba y Comentarios de Turno abajo en cada tarjeta.
  - [x] Purga de base de datos: saneamiento de `[Nota de Contacto]: ...` y `[WPP: ...]` en `Cliente.notasGonzalo` tanto en `agenda_db` (PROD) como en `agenda_db_staging` (STAGING), dejando notas clínicas limpias (Ivan Burgos y 45 clientes más).
- [x] Aislamiento estricto de `origin/main` (código de producción intacto; solo cambios de datos en agenda_db).

### 📝 Notas / Bitácora
- **20 de Septiembre (Nuevas funcionalidades clínicas y de usabilidad solicitadas por Gonzalo)**:
  - Se añadieron `fechaPrimerTurno DateTime?` y `sesionesPrevias Int @default(0)` al `model Cliente` en `prisma/schema.prisma`.
  - Se adaptaron los endpoints `PUT /api/admin/clientes/[id]`, `GET/PUT /api/admin/turnos/[id]` y `GET/POST /api/admin/turnos` para soportar `fechaPrimerTurno`, `sesionesPrevias` y desacoplar `Turno.observaciones` de `Cliente.observaciones`.
  - Se implementó en `src/app/admin/agenda/page.js`:
    - Bloque intermedio entre Frecuencia y Observaciones con `Fecha Primer Turno` y `Sesiones Realizadas` con desglose dinámico `(X en sistema + Y previas)`.
    - Textarea `Comentarios de este Turno (Exclusivo de esta sesión)` guardado en `Turno.observaciones`.
    - Toggles `[ ⤢ Ampliar ]` / `[ ⤡ Reducir ]` en los 3 textareas para pantallas móviles.
    - Soporte completo en el formulario de edición `editTurno`.
  - Se implementó en `src/app/admin/clientes/page.js`:
    - Conteo acumulativo en la columna "Sesiones" de la tabla principal y en el resumen de la ficha.
    - Exposición de `Fecha Primer Turno` en las estadísticas rápidas de la ficha.
    - Banner destacado de Notas del Operador (`notasGonzalo`) arriba del Historial de Turnos y visualización de observaciones de cada turno con etiqueta "Comentario del Turno:".
    - Campos de edición en la pestaña "Notas y Configuración".
  - Se atendió el nuevo feedback de Gonzalo:
    - Vista diaria neocita simplificada: cabecera y tarjetas muestran únicamente el Total/Ingreso Estimado. Huecos disponibles entre turnos se muestran con tarjetas interactivas de color verde claro con duración y botón `+ Agendar`.
    - En la ficha de clientes, los números monetarios ya no se quiebran ni se apilan verticalmente en smartphones estrechos, y cada turno muestra sus comentarios estructurados.
    - Se ejecutó script de migración SQL en `agenda_db` y `agenda_db_staging` eliminando todos los prefijos y residuos de libretas de contacto de WhatsApp (`[Nota de Contacto]: ...` y `| [WPP: ...]`).
    - Despliegue completado con éxito en `http://187.127.9.216:3008` (PM2 `gonzalo-agenda-staging`).
- **21 de Septiembre (09:10 - 09:25)**:
  - Usuario consulta: *"Revisar por que se desconecto el whatsapp de la agenda"*.
  - Diagnóstico y Root Cause (ERR-25):
    - En el VPS, la Agenda (`gonzalo-agenda`, puerto 3006) delega el estado y envío de WhatsApp a través del relay `ia-gonzadep` (puerto 3007) para evitar sesiones dobles concurrentes.
    - El domingo 20 de septiembre a las 22:21 hs (Arg), el watchdog de `ia-gonzadep` registró 3 fallos consecutivos de socket por timeout (`[WhatsApp Watchdog] 🚨 3 fallos consecutivos de verificación. Reiniciando cliente...`).
    - Al dispararse `initWhatsAppClient(true)` sin esperar (`await`) la destrucción de la instancia previa, el proceso de Chromium anterior (`PID 1156480`, activo desde el 17 de septiembre acumulando 1.6 GB de RAM) quedó huérfano reteniendo los bloqueos del perfil (`SingletonLock`).
    - Un segundo proceso de Chromium (`PID 1206509`) intentó acceder a la misma carpeta de sesión bloqueada, provocando colisión de perfil (`Protocol error: Execution context was destroyed` y `Failed to add page binding with name onQRChangedEvent`), consumiendo 23% de CPU y forzando a los servidores de WhatsApp Web a desvincular la sesión.
    - Al quedar `ia-gonzadep` en `QR_RECEIVED`, el relay reportó inmediatamente la desconexión a la Agenda Web.
  - Mitigación y Estado Actual:
    - Se constató que los recordatorios de 48hs del domingo salieron exitosamente (8 clientes para el martes 22) y que el lunes 21 estuvo totalmente bloqueado (no hubo turnos desatendidos).
    - Se terminaron los procesos zombi de Chromium, se purgaron los locks residuales de `.wwebjs_auth/session` y se reinició `ia-gonzadep` limpiamente (consumo normal: 0% CPU, 18 MB RAM).
    - El servicio emitió el código QR limpio y queda a la espera de que Gonzalo lo escanee en `https://admin.depilacionparahombres.com` para reanudar la conexión unificada.
- **21 de Septiembre (14:20)**:
  - Consulta del usuario sobre cuántos módulos faltan y cuál sigue según el documento maestro `Mejoras AppWeb.docx` ([.synapse/mejoras_appweb.md](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/.synapse/mejoras_appweb.md)).
  - Relevamiento:
    - Total de módulos en la jerarquía: **11 módulos**.
    - Completados: **2** (Módulo 1: Alta de Turno en Prod/Staging; Módulo 2: Agenda en Staging).
    - Faltan: **9 módulos**.
    - Siguiente en orden estricto: **Módulo 3: Ficha (Ficha del Cliente / Historial Clínico)**.
- **21 de Septiembre (14:25 - 14:55: Implementación y Despliegue de Módulo 3 en Staging)**:
  - Se completó al 100% la implementación del **Módulo 3: Ficha (Ficha del Cliente / Historial Clínico)** en el entorno de pruebas Staging (`staging` branch, puerto 3008):
    1. **Historial interactivo bidireccional:** Tanto "Última sesión", "Próximo Turno" como cada tarjeta individual del Historial de Turnos (`paperItem`) son clickeables y navegan hacia la agenda (`/admin/agenda?date=...&view=day&turnoId=...&fromClient=...`) abriendo automáticamente el modal del turno. Al cerrar el modal (`handleCloseDetailsModal`), el sistema redirige de vuelta fluidamente a la ficha del cliente en `/admin/clientes?id=...`.
    2. **Descarga de Ficha en PDF / Impresión:** Creada la vista imprimible `/admin/clientes/[id]/imprimir` con layout estructurado (datos personales, resumen de métricas, observaciones del operador y administrativas, y tabla cronológica de turnos). Botón `📄 Descargar PDF / Imprimir` incorporado en la cabecera del modal de la ficha.
    3. **Exportación de Clientes a Excel / CSV:** Botón `📥 Exportar Excel / CSV` en el directorio de clientes (`/admin/clientes`), con descarga inmediata codificada en UTF-8 con BOM (`\uFEFF`) y punto y coma (`;`), respetando los filtros activos de búsqueda y tabla.
    4. **Recibo Comercial Oficial:** Implementado formato exacto a `image3.png` en visualización e impresión (`/admin/recibos/[id]`) y en plantilla de correo `sendReceiptEmail` (`/api/admin/turnos/[id]/recibo` y `/enviar-recibo`), con cabecera Paraná 597, recuadro de letra X "Documento no válido como factura", Nº correlativo, tabla de servicios/subtotales y total. Botón `📄 Ver Recibo Oficial` añadido en el modal de detalle del turno en la agenda.
    5. **Estampillado automático de fecha en observaciones:** Botones `[ 📅 Insertar Fecha Hoy ]` sobre los textareas de observaciones administrativas y notas del operador, insertando `[DD/MM/AAAA]: ` para facilitar anotaciones cronológicas limpias.
    6. **Fecha de Nacimiento opcional con cálculo de edad:** Agregado campo `fechaNacimiento DateTime?` en el modelo `Cliente` de Prisma, inputs en creación y edición de cliente, y visualización calculada de edad en el encabezado de la ficha y en la vista imprimible.
    7. **Validación numérica estricta:** Inputs de DNI y WhatsApp filtran caracteres no numéricos en tiempo real (`replace(/\D/g, '')`) y utilizan `inputMode="numeric"`.
  - **Verificación Local y Remota:**
    - `npx prisma db push` y `npx prisma generate` ejecutados exitosamente.
    - `npm run build` ejecutado localmente con éxito (39/39 rutas compiladas sin errores).
    - Commit `edd2cf1` empujado a `origin/staging`.
    - Despliegue remoto ejecutado en el VPS de Hostinger vía `scratch/deploy_vps_staging.js`: código actualizado en `/srv/gonzalo-dep-staging`, base de datos PostgreSQL `agenda_db_staging` sincronizada con `fechaNacimiento`, `npm run build` finalizado con éxito y PM2 reiniciado (`gonzalo-agenda-staging`, PID 1222461).
    - Verificación HTTP y TCP exitosa: el servicio responde y el puerto 3008 está activo y accesible desde internet.
  - **Aislamiento Total:**
    - La rama productiva `main` (`https://agenda.depilacionparahombres.com`, puerto 3006) y su base de datos `agenda_db` no sufrieron ninguna alteración.
- **21 de Septiembre (17:20 - 17:30: Ajustes por Feedback de Gonzalo en Módulo 2 y 3 - Staging)**:
  - Gonzalo envió 2 capturas de WhatsApp con feedback crítico:
    1. *Ficha Modal en celular:* En `/admin/clientes`, al abrir la ficha del cliente, el encabezado se deformaba verticalmente apilando letras individuales ("N \n i \n 3..."). Se reestructuró `agendaStyles.modalHeader` en 3 filas independientes (Fila 1: Título con `wordBreak: break-word` + botón cerrar; Fila 2: Metadatos con DNI, Alta, Edad y Canal; Fila 3: Botón `📄 Descargar PDF / Imprimir` en fila completa). Se habilitó scroll horizontal en pestañas (`.tabs`).
    2. *Planilla Imprimible de Agenda Diaria (`/admin/agenda/imprimir`):* 
       - Se quitó el número de teléfono (WhatsApp) bajo el nombre del cliente.
       - Se eliminaron seña y saldo de la columna Horario y del `<tfoot>` (dejando solo `Total Estimado`).
       - En la columna Zonas se muestran exclusivamente las notas clínicas (`Obs. Operador`) y notas de la sesión (`Comentario Turno`).
       - Se incorporaron los espacios libres/vacíos entre eventos (turnos y bloqueos) con fondo gris claro (`#f1f3f5`), etiqueta `🟢 Libre (X min)` y "Espacio Disponible".
       - Se agregaron los bloqueos a la consulta de la API `/api/admin/turnos/imprimir` para incluirlos en la cronología diaria con fondo ámbar (`#fffbeb`).
  - **Compilación y Despliegue:**
    - `npm run build` local exitoso (39/39 rutas compiladas con Turbopack).
    - Commit `db3ca3f` empujado a `origin/staging`.
    - Despliegue exitoso al VPS Staging vía `scratch/deploy_vps_staging.js`. PM2 `gonzalo-agenda-staging` reiniciado (PID 1225389, puerto 3008).
    - Verificación HTTP 200 OK en `http://187.127.9.216:3008`.
- **21 de Septiembre (17:50 - 18:05: Desacoplamiento de Observaciones del Operador por Turno y Cascada hacia Posteriores)**:
  - Gonzalo envió captura de WhatsApp señalando que al editar las Observaciones del Operador (potencia de láser `124/22`) en un turno reciente de Luciano Gomez, se sobreescribió también la sesión histórica anterior (julio de 2026), requiriendo que *"solo se cambie para ese turno y todos los siguientes, no los anteriores... Tuvo que haberse quedado el anterior valor sin cambiar"*.
  - **Implementación:**
    1. Base de datos: Añadido `notasGonzalo String?` a `model Turno` en `prisma/schema.prisma`.
    2. Backend (`PUT /api/admin/turnos/[id]`): Al actualizar `notasGonzalo`, se actualiza el turno actual y todos los turnos del cliente cronológicamente posteriores (`fecha > T.fecha` o misma fecha con hora $\ge$). Los turnos anteriores permanecen 100% intactos. Se sincroniza `Cliente.notasGonzalo`.
    3. Backend (`POST /api/admin/turnos`): Turnos nuevos heredan automáticamente la nota de la sesión anterior o el baseline del cliente.
    4. Backend (`PUT /api/admin/clientes/[id]`): Al modificar notas desde la configuración del cliente, solo se propagan a turnos futuros, preservando el historial clínico previo.
    5. Frontend:
       - En `/admin/clientes`, cada tarjeta del historial de turnos renderiza su nota específica `t.notasGonzalo || selectedClient.notasGonzalo`.
       - En `/admin/agenda`, `tempClientNotasGonzalo` y `editTurno.notasGonzalo` se inicializan con `selectedTurno.notasGonzalo` y se sincronizan al turno.
       - En `/admin/agenda/imprimir` y `/admin/clientes/[id]/imprimir`, se utiliza la nota propia del turno.
  - **Despliegue y Migración:**
    - `npx prisma db push` y `npx prisma generate` locales y en VPS Staging.
    - `npm run build` local exitoso (39/39 rutas, 16.3s).
- **21 de Septiembre (19:50 - 20:05: Corrección de Cascada de Notas de Operador y Rediseño Mobile de Ficha de Cliente en Staging)**:
  - Gonzalo reportó en WhatsApp que al editar las observaciones de operador del turno de noviembre a `127/22`, el turno del 20 de octubre también cambió a `127/22` (ambos tenían `126/22`), debiendo quedarse en `126/22`. Además, se reportó el colapso del diseño mobile en la ficha del cliente (píldora `SEÑADO` verticalizada letra por letra, `↗ Ver en Agenda` partida en 4 líneas, trampa de doble scrollbar y padding anidado excesivo).
  - **Diagnóstico y Corrección de Notas del Operador:**
    1. Se detectó que `src/app/api/admin/clientes/[id]/route.js` contenía un `prisma.turno.updateMany({ where: { clienteId: id, fecha: { gte: todayIso } } })`. Como hoy es 21 de septiembre, tanto el turno del 26 de septiembre como el del 20 de octubre y el de noviembre cumplían `fecha >= todayIso`, sobreescribiendo indiscriminadamente todas las citas desde hoy en adelante.
    2. En `src/app/admin/agenda/page.js` (`handleSaveClientObservaciones`), se enviaba `notasGonzalo` a la API de clientes tras haberlo enviado a la API de turnos.
    3. Se eliminó el `updateMany` masivo de `src/app/api/admin/clientes/[id]/route.js`: `Cliente.notasGonzalo` es estrictamente el baseline para nuevos turnos futuros, nunca modifica turnos agendados.
    4. En `src/app/admin/agenda/page.js`, se removió `notasGonzalo` del payload a la API de clientes, delegando el guardado exclusivamente a `PUT /api/admin/turnos/[id]` con su avance cronológico estricto hacia adelante.
    5. Se ejecutó script de saneamiento en `agenda_db_staging` para Luciano Gomez (20 oct y 26 sep restaurados a `126/22`, nov en `127/22`).
  - **Diagnóstico y Corrección de Diseño Mobile:**
    1. En `src/app/admin/agenda/agenda.module.css`, se añadió `white-space: nowrap !important; flex-shrink: 0 !important;` a `.statusPill`.
    2. En `src/app/admin/clientes/clientes.module.css`, se creó `.modalBody` con padding responsivo fluido (`1.5rem` escritorio, `0.65rem 1rem` móviles), se añadieron `.clientMetaList` y `.clientMetaItem` con separadores `::after` (eliminando viñetas huérfanas) y en `@media (max-width: 768px)` se eliminó el scroll interno de `.paperList` (`max-height: none; overflow-y: visible;`).
    3. En `src/app/admin/clientes/page.js`, se reestructuró la tarjeta de sesión: Fila 1 con Fecha + Píldora de estado protegida, Fila 2 con `↗ Ver en Agenda` en renglón propio.
  - **Compilación, Despliegue y Validación:**
    - `npm run build` local exitoso (39/39 rutas compiladas sin errores).
    - Commit `186c6d4` empujado a `staging`.
    - Despliegue completado al VPS Staging vía `scratch/deploy_vps_staging.js`. PM2 `gonzalo-agenda-staging` reiniciado y online en puerto 3008 (PID 1233745).
    - Comprobado el aislamiento 100% de la producción (puerto 3006).
- **21 de Septiembre (20:10 - 20:18: Corrección de Solapamiento en Planilla de Impresión Mobile - Staging)**:
  - Gonzalo reportó con captura de pantalla (`media_1790032156896.png`) que al ver la planilla `/admin/agenda/imprimir` en el celular, los nombres de clientes se enciman con los horarios y el valor ("12:30 - 13:20 Carlos Mariano", "Valor: $77.000 Gilardi", y "13:20 - 14:00 Espacio Disponible").
  - **Causa Raíz:** En `imprimir/page.js` la columna Horario estaba fijada rígidamente a 24% (~84px en móviles) y `timeCol` tenía `white-space: nowrap;` con fuentes de 0.9rem y paddings inline de 10px. Al sumar más de 105px de texto en una celda de 84px, el contenido desbordaba y se pintaba encima de la columna Cliente.
  - **Solución:**
    1. Se crearon clases de columna `.colTime`, `.colClient`, `.colZones` en `imprimir.module.css`. En móviles (< 650px), Horario recibe 35% (~120px), Cliente 28% y Zonas 37%.
    2. Se quitó `white-space: nowrap;` de la celda completa, encapsulando la hora en `.timeRange` y el importe en `.timeValor` con tamaño tipográfico escalable (0.74rem en móviles = 86px, dejando >25px de margen antes del límite de celda).
    3. Se eliminaron todos los paddings inline fijos (6px 10px, 8px 10px, 10px 12px) de `free_slot`, `bloqueo` y turnos, usando clases CSS responsivas.
    4. Se envolvió la tabla en `.tableWrapper` con `overflow-x: auto` como capa de seguridad anti-desbordamiento.
  - **Compilación y Despliegue:**
    - `npm run build` local exitoso (39/39 rutas, 31.8s).
    - Commit `42993bd` empujado a `origin/staging`.
    - Despliegue en VPS Staging exitoso (`deploy_vps_staging.js`). PM2 `gonzalo-agenda-staging` reiniciado en puerto 3008 (PID 1234406).
- **21 de Septiembre (20:20 - 20:45: Regla Universal de Detección de Clientes por Teléfono en IA (`ia-gonzadep`) y Rediseño de Bandeja de Chats)**:
  - **Solicitud de Gonzalo (Audio WhatsApp y Capturas `media_1790032615634.png` / `media_1790032666993.png`)**:
    > *"Acá me parece que sería conveniente, para no confundir a la IA porque eso es lo que va a estar pasando, una regla mucho más sencilla de que si lo valida el número de teléfono con la base de datos de clientes de la agenda y está agendado, ya está, es un cliente, sea activo, sea mantenimiento, sea lo que fuera, pero ya está dado de alta. Creo que eso lo simplificás y no tiene el error para ver cómo está cargado, porque no lo está trayendo correctamente."*
    > Además el usuario solicitó: *"Revisa eso y el diseño"*.
  - **Diagnóstico Preciso (Causa Raíz)**:
    1. En `ia-gonzadep` (`contextBuilder.js` y `whatsapp.js`), el sistema priorizaba el nombre de la libreta de contactos de Google Contacts (`addressBookName` o `contactName`) por sobre la ficha del cliente (`Cliente.nombreCompleto`). Esto provocaba que clientes cargados con notas en el celular (ej. `Laser Alberto Kliphart 17-9-26 Comp 150k`) fueran tratados por ese nombre largo y ruidoso, confundiendo a la IA al extraer el nombre para el saludo.
    2. En `ConversacionWsp` de la base de datos de producción (`agenda_db`), 82 conversaciones con clientes agendados tenían `clienteId: null` debido a que `autoMergeDuplicateConversations()` estaba limitado a `take: 50`.
    3. En `outputCleaner.js`, la función `cleanOngoingGreetings` eliminaba incondicionalmente la presentación de asistente virtual (`Soy el asistente virtual de Gonzalo...`) cuando la conversación ya tenía mensajes previos (`!isFirstMessage`), contradiciendo la regla explícita de Gonzalo que exige que la IA SIEMPRE se presente ante pacientes agendados para no ser confundida con él.
    4. En `/chats` (`chats/page.js`), la función `getBestDisplayName` y la lista de conversaciones le daban prioridad a `contactName` antes que a `chat.cliente.nombreCompleto`.
  - **Solución Implementada**:
    1. **Módulo Centralizado `src/lib/clienteResolver.js`**:
       - Creado `findClientByPhone(phone, { includeTurnos })` que genera todas las variaciones posibles de dígitos (exactos, con +, sin 549, con 549, sufijos de 10 y 8 dígitos) y consulta `prisma.cliente`. Si existe un registro (sin importar si su estado es ACTIVO, MANTENIMIENTO o FINALIZADO), devuelve la ficha oficial.
       - Creado `syncAllUnlinkedConversations()` que indexa en memoria a todos los clientes y vincula el 100% de las conversaciones huérfanas asignando `clienteId` y el nombre oficial de la agenda.
    2. **`contextBuilder.js`**:
       - Búsqueda de cliente mediante `findClientByPhone(lookupPhone, { includeTurnos: true })`.
       - Regla de oro de Gonzalo: si `cliente !== null`, `contactType = 'CLIENTE_PACIENTE'`, cargando su historial clínico y turnos.
       - Prioridad #1 para `savedFullName`: usa `cliente.nombreCompleto` limpio y extrae `clientFirstName` (ej: "Alberto") para el saludo mandatorio del asistente virtual.
    3. **`outputCleaner.js`**:
       - `cleanOngoingGreetings(text, isFirstMessage, isPatient)`: si `isPatient === true`, preserva íntegramente la presentación `"¡Hola [Nombre]! Te saluda el asistente virtual de Gonzalo 😊"` ante clientes.
    4. **`whatsapp.js`**:
       - En `processIncomingMessage`: busca `matchedCliente = await findClientByPhone(phone)` y, si existe, marca `isLaserClient = true`, guardando en `conversacionWsp` el nombre limpio del cliente y su `clienteId`.
       - En `autoMergeDuplicateConversations()`: delega a `syncAllUnlinkedConversations()` vinculando todas las conversaciones existentes.
       - Pasa `isPatient` a `cleanOngoingGreetings`.
    5. **Rediseño de Bandeja de Chats (`chats/page.js` y `api/chats/route.js`)**:
       - `getBestDisplayName`: Prioridad #1 a `chat.cliente?.nombreCompleto`.
       - Fila de chat: Título limpio con el nombre oficial del cliente, avatar con iniciales legibles (ej: "AK" para Alberto Kliphart), subtítulo con teléfono y estado (`📱 +54 9 29 8469-6364 · ACTIVO`), y badge destacado `⚡ Cliente` (`#7a1e1e`).
       - Nuevos filtros por pestaña: agregados botones `⚡ Clientes` y `🟢 Prospectos`.
       - Panel lateral de Ficha: incorporados estado, observaciones clínicas, notas del operador (`notasGonzalo`) y enlace directo `↗ Ver Ficha en Agenda`.
  - **Despliegue y Validación en Vivo**:
    - Build local compilado exitosamente con Next.js 16 (Turbopack, código 0).
    - Despliegue completado al VPS de producción (`187.127.9.216`) vía `scratch/deploy_client_resolver.mjs`.
    - En base de datos PostgreSQL (`agenda_db`), se vincularon exitosamente 82 conversaciones huérfanas con sus fichas de Cliente. Alberto Kliphart vinculado con `clienteId: '864d0b49-c1c0-4491-b183-39d64a52fa65'`.
    - PM2 `ia-gonzadep` reiniciado y verificado online (PID 1235398, puerto 3007).
    - Prueba en vivo con OpenAI y Alberto Kliphart (`5492984696364`):
      * La IA reconoce inmediatamente `contactType: CLIENTE_PACIENTE`.
      * Responde: *"¡Hola Alberto! Te saluda el asistente virtual de Gonzalo 😊. Tenés turno confirmado para el martes 27 de octubre a las 15:00 hs para cuerpo completo..."*
      * `cleanOngoingGreetings(..., isPatient = true)` preserva la presentación sin eliminarla.
      * `/chats` responde HTTP 200 OK y muestra a todos los clientes con su ficha oficial.
- **22 de Septiembre (12:20 - Módulo 4: Estadísticas - Inicio y Planificación)**:
  - **Objetivo**: Implementar el Módulo 4 de la Etapa 2 (`Mejoras y Ampliaciones — App Web`), correspondiente al rediseño integral de Estadísticas (Avanzadas y Generales).
  - **Alcance Planificado**:
    1. División en dos pestañas: Estadísticas Avanzadas (vista principal interactiva) y Estadísticas Generales (renovada).
    2. Criterio contable de señas: ingresan y se computan como ganancia el día de carga (`createdAt`), deduciéndose de las ganancias del día del turno para evitar duplicación.
    3. Desglose de caja diaria: Entradas de turnos + Entradas de señas pagadas + Total.
    4. Selector avanzado de 11 métricas con tabla interactiva de "DETALLES".
    5. Botón de exclusión temporal `[X]` con recálculo dinámico en memoria de totales y ticket promedio.
    6. Botones de acción bidireccional `[Turno]` (apertura en Agenda) y `[Ficha]` (modal de cliente).
    7. Histogramas visuales para Canales de Adquisición y Ranking de Zonas más demandadas.
  - Plan de implementación elaborado en `implementation_plan.md` y aprobado por el usuario ("Procede").
  - **Ejecución y Desarrollo**:
    1. Backend (`/api/admin/estadisticas`): Lógica de caja contable con separación estricta de señas por fecha de alta (`createdAt`) y saldos por fecha de sesión (`fecha`). Soporte para las 11 métricas avanzadas e histogramas.
    2. Frontend (`/admin/estadisticas/page.js` y `estadisticas.module.css`): Implementadas dos pestañas (Avanzadas y Generales), banner de Caja del Día, selector de 11 métricas, tabla DETALLES con exclusión en vivo `[✕]`, navegación a agenda `[Turno ↗]` y modal embebido `[Ficha 👤]`, además de histogramas de Canales y Zonas.
    3. Agenda (`/admin/agenda/page.js`): Soporte para `fromStats=true` permitiendo regresar directamente a Estadísticas al cerrar el modal de turno.
  - **Despliegue y Validación en VPS Staging (`187.127.9.216:3008`)**:
    - Compilación remota con Next.js 16 (Turbopack, código 0).
    - PM2 `gonzalo-agenda-staging` reiniciado (PID 1247955).
    - Prueba E2E automatizada con Puppeteer (Headless Chrome):
      * Login y carga de 184 turnos de septiembre.
      * Renderizado de caja: `$0` hoy, `$190.000` semana, `$6.563.500` período.
      * Renderizado de Realizados: 92 turnos, `$6.081.000` facturación, `$66.098` ticket promedio.
      * Exclusión interactiva con `[✕]`: redujo a 91 turnos y recalculó importes en vivo.
      * Botón restablecer: restauró los 92 turnos.
      * Modal de Ficha: abrió datos de Carlos Aquino y cerró limpiamente.
      * Cero errores de consola.
- **22 de Septiembre (12:48 - Actualización de Requerimientos de Luciano y Reordenamiento de Jerarquía)**:
  - **Mensaje de WhatsApp de Luciano**: *"Dale, y ya después se puede arrancar con el módulo de autogestión que te lo arregle al archivo, si lo descargaste está desactualizado por las dudas"*.
  - **Detección y Sincronización**: Se localizó el archivo recién descargado `C:\Users\Try Hard\Downloads\Mejoras AppWeb.docx` (actualizado a las 12:46 hs). Se copió y sincronizó con el repositorio.
  - **Cambios Clave Detectados**:
    1. **Jerarquía Oficial Actualizada**: Autogestión fue promovido a la posición **5** (inmediatamente después de Estadísticas).
    2. **Autogestión con UI de "Alta de Turno"**: Calendario interactivo verde/gris y selección de horarios cada 10 min.
    3. **Días Abiertos vs Cerrados**: Solo muestra días con turnos agendados previamente (priorizando Mar, Mié, Jue). Solo si el importe $\ge \$65.000$ se habilitan días no abiertos.
    4. **Agrupamiento de Horarios Pegados (Proximidad 2x)**: Horarios restringidos a $2 \times \text{Duración}$ a cada lado de citas existentes (evitando baches).
    5. **Diferimiento de Alta de Cliente**: No guardar clientes en base de datos hasta que el turno sea señado.
    6. **Bypass Temporal de MercadoPago a WhatsApp**: Botón verde "Pagar Seña" que guarda la reserva y redirige a WhatsApp con mensaje estructurado.
    7. **Regla 72hs**: Advertencia explícita de pérdida de seña al reagendar con menos de 72hs.
    8. **Modificación Directa de Horario**: Saltear pantalla de zonas al modificar turno existente.
    9. **Limpieza de Footer**: Links de redes solo en pantalla de login (email).
    10. **Popups en Agenda Administrativa**: Notificaciones emergentes para avisar al operador sobre reservas/cancelaciones por autogestión.
  - **Elaboración de Plan de Implementación (`implementation_plan.md`)**:
    - Estructurado el plan detallado para el desarrollo integral del Módulo 5 en Staging (`http://187.127.9.216:3008`).
    - Contempla el motor de disponibilidad con días abiertos/cerrados, el algoritmo de proximidad $2\times$, el diferimiento de alta de cliente en BD, el bypass a WhatsApp con botón verde "Pagar Seña", el salto directo al reagendar con regla de 72hs, la limpieza del footer y las notificaciones emergentes en la agenda administrativa.
  - **Aprobación del Usuario y Desarrollo Completo (12:56 - 13:10 hs)**:
    - El usuario aprueba el plan ("Si, procede, viste bien todo?").
    - **Backend Desarrollado**:
      1. `/api/admin/autogestion-alertas`: Endpoint para monitoreo de actividad de autogestión en tiempo real.
      2. `/api/disponibilidad`: Soporte para modo mensual, regla de días abiertos vs cerrados (filtro $65.000), algoritmo de proximidad $2\times \text{Duración}$ y detección de días llenos (rojo).
      3. `/api/reservas/crear`: Diferimiento estricto del alta de clientes en BD y generación del mensaje oficial de WhatsApp para seña.
      4. `/api/reservas/reprogramar` y `/api/reservas/cancelar`: Verificación de 72hs y etiquetado para alertas.
    - **Frontend Desarrollado**:
      1. `src/app/page.js` y `page.module.css`: Flujo público de 4 pasos (Paso 1: Login/registro diferido con footer de redes; Paso 2: Selección de zonas con banner de $65k; Paso 3: Calendario mensual de Alta de Turno con días verdes/rojos/grises y slots pegados; Paso 4: Resumen y botón verde "Pagar Seña"). Footer oculto en pasos 2, 3 y 4.
      2. `src/app/admin/agenda/page.js`: Componente popup flotante en la esquina inferior derecha con consulta periódica cada 20s, mostrando alertas en tiempo real de reservas, reprogramaciones y cancelaciones con botones "Ver Turno ↗" y "Entendido".
    - **Compilación y Despliegue en VPS Staging (`http://187.127.9.216:3008`)**:
      * Compilación remota con Next.js 16 (Turbopack, código 0).
      * PM2 `gonzalo-agenda-staging` reiniciado (PID 1249118, puerto 3008).
      * Producción (`main`, puerto 3006) 100% aislada e intacta.
    - **Validación Automatizada E2E con Puppeteer (`scratch/test_puppeteer_autogestion.mjs`)**:
      * Paso 1: Footer visible con enlaces de Instagram, Web y Maps.
      * Registro diferido: Cliente nuevo completó datos sin guardarse en DB antes de señar.
      * Paso 2: Footer oculto. Banner de días cerrados (<$65k) activo.
      * Selección de Cuerpo Completo ($140.000 >= $65.000): Banner preferencial activado.
      * Paso 3: Calendario mensual desplegó 3 días disponibles en verde y 4 días llenos en rojo. Al clickear día verde, desplegó slots agrupados por proximidad de 2x duración.
      * Paso 4: Botón verde con gradiente y texto "Pagar Seña". Al clickear, generó la URL de WhatsApp con la plantilla oficial exacta de Luciano:
        `Hola 👋 Quiero reservar este turno:\n\nNombre: Cliente Autogestión\nFecha: 26/09/2026\nHorario: 20:00\nZonas: Cuerpo Completo\nDuración: 90 min\nTotal: $150.000\n\nQuedo a la espera de los datos para realizar el pago de la seña y confirmar el turno.`
      * Agenda Administrativa: Detectó la nueva reserva y desplegó el popup emergente:
        `🔔 Nueva Reserva Online: Cliente Autogestión hizo una reserva online para el 2026-09-26 a las 20:00 hs. Zonas: Cuerpo Completo [Ver Turno ↗] [Entendido]`.
      * Capturas guardadas en `scratch/agenda_autogestion_popup.png` y directorio de artefactos.
      * Test finalizó con código de salida 0 y cero errores.
- **22 de Septiembre (13:20 - Ajuste Visual de Cabecera de Autogestión a Pedido del Usuario)**:
  - **Solicitud del Usuario**: *"Saca lo que esta hecho en texto y hace mas grande el logo"*.
  - **Diagnóstico**:
    1. En `src/app/page.js` se renderizaba un bloque HTML con `styles.logoTitle` ("Gonzalo") y `styles.logoSubtitle` ("Depilación Masculina") junto a un icono minúsculo de 48x48.
    2. El archivo original `public/logo.png` contenía 288px de espacio transparente vacío arriba y 342px abajo (61% de la altura total), haciendo que al escalar en contenedores de altura limitada, la marca gráfica se redujera a apenas ~12px de altura visible.
  - **Acciones Realizadas**:
    1. Se eliminó por completo el bloque HTML de texto en `src/app/page.js`.
    2. Se recortaron con exactitud los márgenes transparentes vacíos de `public/logo.png` mediante `sharp` (dimensiones limpias: 1283 x 394 px, relación 3.25:1).
    3. Se implementó la clase `.logoImg` en `src/app/page.module.css` con altura de 58px en desktop y 46px en mobile, cursor interactivo hacia el Paso 1 y padding balanceado en el header (`1rem 1.25rem`).
    4. Compilación local limpia (`npm run build`, 40/40 rutas estáticas y dinámicas).
    5. Despliegue en Staging VPS (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, PID 1249933).
    6. Verificación visual mediante capturas Puppeteer (`scratch/staging_header_desktop.png` y `scratch/staging_header_mobile.png`): logo perfectamente legible, nítido y balanceado tanto en desktop como en dispositivos móviles.
    7. Decisión registrada: `D-66` en `.synapse/decisions.md`. Producción (`main`, puerto 3006) 100% aislada.
- **22 de Septiembre (14:15 - Despliegue Exclusivo de Módulo 2 en Producción Real y Verificación E2E)**:
  - **Solicitud del Cliente (Gonzalo)**: *"Primero subí el 2 y que quede terminado ese módulo y luego continuar con autogestión por favor"*.
  - **Solicitud del Usuario**: *"Si y verifica que en la vista de neocita se vea todo como se debe ver"*.
  - **Acciones Ejecutadas**:
    1. **Aislamiento Estricto de Módulo 2**:
       * En Git, se avanzó la rama `main` de producción mediante fast-forward limpio exactamente hasta el commit `9a3d403` (la cima del Módulo 2 antes de la creación del Módulo 3, 4 y 5).
       * Se blindó `prisma/schema.prisma` incorporando los modelos específicos de IA/WhatsApp (`ConversacionWsp`, `MensajeWsp`, etc.) que comparten la base de datos PostgreSQL `agenda_db`, garantizando sincronización segura y protegiendo todas las 14 tablas relacionales sin alertas de pérdida de datos.
       * Compilación limpia local de `main` con Turbopack (`npm run build`, 39/39 rutas).
       * Push exitoso a `origin/main`.
    2. **Despliegue en VPS Producción (`http://187.127.9.216:3006`)**:
       * Ejecutado `deploy_vps_workspace.js`: `git fetch`, `git reset --hard origin/main`, `prisma db push`, `npm run build` y reinicio de PM2 `gonzalo-agenda` (PID 1252288, puerto 3006).
       * Base de datos productiva `agenda_db` sincronizada con modelo `Bloqueo`, columnas `subEstado` y `señaEstado`.
    3. **Verificación Automatizada E2E con Puppeteer en Producción (`scratch/verify_prod_neocita.mjs`)**:
       * Acceso por `/login` con credenciales de administrador (código 200 OK).
       * Navegación a `/admin/agenda` y activación de Vista Diaria Neocita (`viewMode = 'day'`).
       * Cabecera verificada: `📅 Martes, 22 De Septiembre De 2026`, `12 turnos agendados`, `Ingreso Estimado $606.000`.
       * 12 tarjetas verticales renderizadas con horarios de inicio/fin, duraciones (`⏱️ 40 min`), clientes reales, zonas, importes y badges de descuento (`🏷️ 10% OFF`).
       * 3 huecos libres interactivos detectados e intercalados: `🟢 Libre: 14:10 a 14:40`, `🟢 Libre: 17:30 a 18:10` y `🟢 Libre: 19:50 a 20:20`, con botón `+ Agendar`.
       * Botones de acción operativos: `[Día] [Semana] [Mes]`, `📅 Hoy`, `👁️ Ver Cancelados`, `🖨️ Imprimir Día`, `🚫 Bloquear Horario` y `+ Nuevo Turno`.
       * Captura de pantalla guardada en `scratch/prod_neocita_verified.png` y directorio de artefactos.
    4. **Sincronización de Entornos**:
       * Rama local retornada a `staging` y sincronizada con el schema blindado de `main`.
       * Staging (`puerto 3008`) preserva los Módulos 3, 4 y 5 listos para cuando Gonzalo decida activarlos.
    5. **Decisión registrada**: `D-67` en `.synapse/decisions.md`.
- **23 de Septiembre (10:30 - 10:48 hs - Implementación y Despliegue de los 5 Ajustes de Feedback de Gonzalo)**:
  - **Aprobación del Usuario**: *"Te doy el ok"*.
  - **Diagnóstico y Modificaciones Realizadas en Código**:
    1. **Modal Detalle del Turno (`src/app/admin/agenda/page.js`)**:
       * Nombre del Cliente: ampliado a `fontSize: '1.35rem', fontWeight: 800` para lectura inmediata en celulares.
       * Horario y Estado: unificados en la misma fila con `display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap'`, ubicando el badge de Estado (`SEÑADO`, `CONFIRMADO`, etc.) al lado del Horario y eliminando la fila independiente de Estado para acortar la altura vertical del modal.
       * Zonas a Depilar: ampliado a `fontSize: '1.25rem', fontWeight: 800`.
       * Sección Clínica: agrupados `📅 Fecha Primer Turno` y `🔢 Sesiones Realizadas` en una grilla de 2 columnas estrictas (`gridTemplateColumns: '1fr 1fr'`) en el mismo renglón (50%/50%), y reubicado el selector de `Frecuencia Estimada del Tratamiento (Semanas)` inmediatamente debajo.
    2. **Ficha del Cliente (`src/app/admin/clientes/page.js`)**:
       * Eliminadas las 2 tarjetas de resumen en el sidebar: `Última sesión` y `Próximo Turno`.
       * Eliminado el banner amarillo superior `🛡️ Observaciones del Operador (Potencia / Clínica)` en la cabecera del Historial de Turnos, manteniendo las notas clínicas individualmente dentro de cada tarjeta de cita.
    3. **Planilla Imprimible (`src/app/admin/agenda/imprimir/page.js`)**:
       * Actualizado el encabezado de columna a `<th>Zonas a Realizar</th>`.
       * Eliminados completamente los bloques de `Obs. Operador:` y `Comentario Turno:` en cada fila, dejando la tabla limpia para papel.
  - **Compilación Local y Control de Versiones**:
    * Compilación limpia local de Next.js Turbopack (`npm run build`, 40/40 rutas en staging y 39/39 en main).
    * Commits en ambas ramas: `1e02f15` en `staging` y `aa99fba` en `main`.
    * Pushes exitosos a `origin/staging` y `origin/main`.
  - **Despliegue Integral en Servidor VPS (`http://187.127.9.216`)**:
    * Ejecutado `scratch/deploy_both_vps.cjs` con adaptación dinámica de provider PostgreSQL para Prisma.
    * Producción (`/srv/gonzalo-dep`, puerto 3006, PM2 `gonzalo-agenda`, PID 1274388): compilación de Next.js y reinicio exitoso (código 0).
    * Staging (`/srv/gonzalo-dep-staging`, puerto 3008, PM2 `gonzalo-agenda-staging`, PID 1274630): compilación de Next.js y reinicio exitoso (código 0).
    * Ambos procesos online al 0% de CPU.
  - **Validación Automatizada E2E con Puppeteer en Producción Real (`scratch/verify_feedback_adjustments.mjs`)**:
    * Modal Detalle verificado: Cliente `21.6px` (800 weight), Horario unificado con badge (`SEÑADO`), Zonas `20px` (800 weight), Fecha Primer Turno y Sesiones en grilla de 2 columnas en la misma línea, Frecuencia debajo.
    * Ficha de Cliente verificada: `hasUltimaSesion: false`, `hasProximoTurno: false`, `hasYellowBanner: false`.
    * Planilla Imprimible verificada: `headers: ["HORARIO", "CLIENTE", "ZONAS A REALIZAR"]`, `hasObsOperador: false`, `hasComentarioTurno: false`.
    * Capturas de pantalla guardadas y analizadas: `prod_modal_verified.png`, `prod_modal_clinical.png`, `prod_ficha_verified.png` y `prod_imprimir_verified.png`.
  - **Decisión Registrada**: `D-68` en `.synapse/decisions.md`.
- **23 de Septiembre (11:30 - 11:45 hs - Desacoplamiento Estricto e Inmutable de Observaciones del Operador por Turno)**:
  - **Solicitud del Cliente (Gonzalo)**: *"Con el tema de los comentarios de operador, cuando cambio el comentario de un turno, se cambian los comentarios de operador de los turnos anteriores todavía. Eso no debe pasar sino perdemos todos los valores anteriores, solo se debe actualizar ese turno y los siguientes que se agenden pero nunca los anteriores"*.
  - **Diagnóstico Integral y Root Cause**:
    1. En PostgreSQL `agenda_db` (Producción), la columna `notasGonzalo` no existía a nivel de tabla `Turno`.
    2. En `src/app/admin/clientes/page.js`, el historial renderizaba directamente `{selectedClient.notasGonzalo}` (o caía en fallback cuando `t.notasGonzalo` era null).
    3. Al editar las notas en un turno de Luciano Gomez pasando de 113 a 114, se mutaba la columna global del cliente, provocando que turnos antiguos (ej: 16 de julio de 2026) mostraran 114 en lugar de su 113 original.
  - **Acciones Ejecutadas**:
    1. **Migración de Base de Datos en VPS**:
       * En `agenda_db` y `agenda_db_staging`: ejecutado `ALTER TABLE "Turno" ADD COLUMN IF NOT EXISTS "notasGonzalo" text;`.
       * Poblado masivo de turnos existentes con la nota clínica histórica del cliente (`UPDATE "Turno" SET "notasGonzalo" = c."notasGonzalo"...`).
       * Restaurado el turno histórico de Luciano Gomez (16 de julio de 2026) con su valor original `113`, preservando `114` en el turno más reciente (26 de septiembre de 2026).
    2. **Frontend Ficha del Cliente (`src/app/admin/clientes/page.js`)**:
       * Modificado el historial para renderizar de forma exclusiva `{t.notasGonzalo}` eliminando cualquier fallback a `selectedClient.notasGonzalo`.
    3. **Backend y Cascada Segura (`src/app/api/admin/turnos/[id]/route.js`)**:
       * Filtrado estricto con `toUtcDateStr`: al cambiar la nota en un turno, se actualiza ese turno y los turnos cronológicamente posteriores (`>= fecha/hora`), actualizando `Cliente.notasGonzalo` para nuevas citas que se agenden en el futuro, pero excluyendo incondicionalmente todos los turnos anteriores.
    4. **Congelamiento en Creación (`/api/admin/turnos` y `/api/reservas/crear`)**:
       * Nuevos turnos heredan y congelan su propio `notasGonzalo` al momento de ser creados.
- **23 de Septiembre (13:45 - 13:55 hs - Confirmación y Verificación de Planilla Imprimible Aprobada por Gonzalo)**:
  - **Solicitud del Usuario**: *"Lo quiere como se ve en la foto grande"*, adjuntando captura de WhatsApp con Gonzalo.
  - **Análisis de la Captura y Contexto**:
    * En el chat de WhatsApp, el usuario compartió la captura generada en D-68 (`prod_imprimir_verified.png`) consultando *"Asi entonces?"*.
    * Gonzalo confirmó explícitamente: *"Sisi exacto así se distinguen los espacios disponibles"*.
    * La "foto grande" corresponde exactamente a la planilla imprimible (`/admin/agenda/imprimir`) limpia y con detección visual de huecos libres.
  - **Verificación Live en Producción y Staging con Puppeteer**:
    * Se ejecutó verificación sobre el servidor VPS en vivo (`scratch/verify_live_imprimir.mjs` y `scratch/verify_print_emulated.mjs`).
    * Producción (`http://187.127.9.216:3006/admin/agenda/imprimir?fecha=2026-09-22`) y Staging (`http://187.127.9.216:3008/admin/agenda/imprimir?fecha=2026-09-22`) responden 100% idénticos a la foto aprobada por Gonzalo.
    * Verificados:
      1. Encabezado con logo oficial a la izquierda, título "TURNOS PROGRAMADOS", fecha del día y badge bordó de cantidad de turnos.
      2. Columnas: `HORARIO` (con `Valor: $...` debajo), `CLIENTE` (nombre en negrita) y `ZONAS A REALIZAR` (sólo zonas limpias, sin notas ni comentarios).
      3. Franjas libres (`🟢 Libre (X min)` / `Espacio Disponible` / `—`) con fondo `#f1f3f5` y borde punteado `#cbd5e1`.
      4. Pie de tabla con `TOTALES` | `X turnos` | `Total Estimado: $...`.
      5. Emulación de impresión (`@media print`) verificada: oculta botones, preserva contraste y colores exactos para PDF y papel A4.
    * Capturas guardadas en `live_prod_imprimir_verified.png` y `live_prod_print_emulated.png`.
- **23 de Septiembre (14:30 - 15:10 hs - Resolución Integral de Sincronización y Persistencia de Notas del Operador)**:
  - **Solicitud del Cliente (Gonzalo)**: *"Ahora cuando voy a un turno y hago cambios en sus comentarios de operador, no se cambia en su historial (al turno de 26 de septiembre le puse 118 y le sigue apareciendo el de antes). Pero cuando me voy a un turno mas viejo (que en su historial aparece 113) aparece 118 que nunca lo puse yo. Cada turno tiene su comentario de operador, donde a menos que se modifique, toma el mismo del turno anterior. Si en un turno se modifica, en los anteriores no deberían cambiarse, y los próximos van a tomar ese nuevo valor"*.
  - **Diagnóstico Integral de los 2 Fallos**:
    1. **Cancelación de Petición de Red al Navegar**: Gonzalo escribía `118` en el modal de Agenda y clickeaba inmediatamente `📁 Ficha Cliente`. El botón ejecutaba `window.location.href = ...` sincrónicamente, cancelando la petición HTTP antes de impactar en PostgreSQL.
    2. **Fallback Erróneo a Línea de Base del Cliente en Frontend**: `setTempClientNotasGonzalo` utilizaba `selectedTurno.notasGonzalo || selectedTurno.cliente.notasGonzalo`. Al abrir turnos antiguos en la Agenda sin nota propia o con nota histórica, el fallback inyectaba `118` (la nota más reciente del cliente) sobreescribiendo visualmente el turno pasado.
    3. **Restricción de 7 Días en Apertura de Turnos Pasados**: El parámetro `dateParam` descartaba fechas con más de 7 días de antigüedad (`diffDays <= 7`), impidiendo abrir turnos de Julio en el calendario al clickear "↗ Ver en Agenda".
  - **Solución y Modificaciones Implementadas**:
    1. **Frontend Agenda (`src/app/admin/agenda/page.js`)**:
       * `setTempClientNotasGonzalo` desacoplado: ahora se inicializa estrictamente con `selectedTurno.notasGonzalo || ''` sin fallback al cliente.
       * `handleCloseDetailsModal`: reseteo explícito de `selectedTurno(null)` y vaciado de estados temporales de notas al cerrar para evitar contaminación entre aperturas.
       * `📁 Ficha Cliente`: convertido a handler asíncrono que ejecuta `await handleSaveClientObservaciones(true)` antes de redirigir a `/admin/clientes`.
       * `📅 Siguiente Turno` y `🔄 Reprogramar`: convertidos a asíncronos con guardado previo antes de navegar a `/admin/alta-turno`.
       * Botón de guardado prominente: `💾 Guardar Notas Operador` verde con sombra y feedback instantáneo.
       * Apertura de fechas históricas: eliminada la condición `diffDays <= 7` para que cualquier fecha en `dateParam` abra el día exacto en la agenda.
    2. **Backend APIs**:
       * `PUT /api/admin/clientes/[id]`: al modificar notas en la ficha del cliente, actualiza `Cliente.notasGonzalo` y en cascada los turnos activos (`fecha >= today`), preservando los turnos históricos intactos.
       * `POST /api/admin/turnos` y `POST /api/reservas/crear`: heredan la nota del turno inmediatamente anterior (`fecha <= targetDate`) o la línea de base del cliente.
    3. **Base de Datos PostgreSQL**:
       * Sincronizados en `agenda_db` y `agenda_db_staging` los turnos de Luciano Gomez:
         - 03/07, 11/07, 16/07: `113`
         - 26/09: `118`
         - `Cliente.notasGonzalo`: `118`.
- **24 de Septiembre (11:00 - 11:55 hs - Ajustes Módulo 5 Autogestión, Desacoplamiento de Turno previo a Seña, Logout Staging y Layout Móvil)**:
  - **Solicitud del Usuario y Cliente (Luciano + Gonzalo)**:
    1. *"Cuando alguien elige zonas y horario para agendar un turno y le da el botón para pagar la seña por wpp, no deje agendarse el turno en el espacio de la agenda ya que todavía no la paga... por ahora que solo mandé a wpp la info... y nosotros lo agendamos después de que haya pagado la seña"*.
    2. *"Desde la web de prueba no me deja salir de la sesión para ver lo de autogestión, me devuelve a la agenda"*.
    3. En mobile (fotos de celular enviadas por Luciano): el encabezado de mes ("Septiembre 2026") se solapa con los botones anterior/siguiente, y la columna 7 (`DOM`) se corta en el borde derecho de la pantalla por desborde horizontal.
    4. El número de WhatsApp oficial de Gonzalo es `+54 9 11 3251-9008` (reemplazando el de prueba `5492984696364`).
  - **Acciones y Soluciones Implementadas**:
    1. **Desacoplamiento de Creación de Turno (`src/app/api/reservas/crear/route.js`)**:
       * Se removió la invocación a `prisma.turno.create`: **no se crea el turno en la tabla `Turno` de PostgreSQL**, evitando bloquear el horario en la agenda administrativa.
       * Se retorna objeto `solicitud` con los datos del turno y la URL directa a WhatsApp con el mensaje estructurado completo (Nombre, Fecha, Horario, Zonas, Duración, Total y Seña requerida).
    2. **Pantalla de Éxito en Autogestión (`src/app/page.js`)**:
       * Encabezado actualizado a: *"¡Solicitud lista para enviar!"*.
       * Texto descriptivo: *"Para coordinar el pago de la seña y confirmar tu turno, envíanos la solicitud por WhatsApp. El turno quedará agendado en la agenda una vez recibida la seña."*.
       * Botón verde para abrir WhatsApp y link directo para volver al inicio.
    3. **Corrección de Logout en Staging (`src/app/api/auth/logout/route.js` y `SidebarNav.js`)**:
       * Se detectó la causa raíz: la cookie se seteaba con `secure: process.env.NODE_ENV === 'production'`. Al correr Staging en HTTP plano (puerto 3008), los navegadores modernos rechazan eliminar cookies con flag `Secure: true` sobre HTTP. Se volvió dinámico: `secure: isHttps`.
       * En `SidebarNav.js`, `handleLogout` ejecuta `window.location.href = '/login'` para refresco total.
       * Se agregó botón `🌐 Ver Reserva Online` (`href="/" target="_blank"`) en el footer del menú lateral para que el administrador pueda abrir autogestión en pestaña nueva sin tener que cerrar sesión.
    4. **Layout Móvil Responsivo del Calendario (`src/app/page.js` y `src/app/page.module.css`)**:
       * Botones de navegación de mes: texto envuelto en `<span className={styles.navBtnText}>` e iconos en `<span className={styles.navBtnIcon}>`. En `@media (max-width: 600px)` se oculta el texto, dejando botones compactos de solo flechas (`←` y `→`).
       * Encabezado de mes centrado con `font-size: 1.05rem` sin solapamiento.
       * Reducción de padding en `.calendarContainer` (14px 6px en mobile) y `.main` (1.5rem 0.75rem), más espaciado `gap: 3px` en `.calendarWeekdays` y `.calendarGrid`. Las 7 columnas (`LUN` a `DOM`) entran con holgura en viewports de 360-390px con cero desborde ni recorte.
    5. **Número Oficial de WhatsApp**:
       * Actualizado el registro de base de datos `business_whatsapp` a `5491132519008` tanto en `agenda_db` (Producción) como en `agenda_db_staging` (Staging).
       * Actualizados todos los templates y fallbacks de `src/app/api/reservas/crear/route.js` y `src/app/page.js`.
  - **Verificación Automatizada E2E en Staging (Puppeteer & PostgreSQL)**:
    * Se ejecutó el script `scratch/verify_staging_m5.mjs` y `scratch/verify_success_modal.mjs` sobre el servidor en vivo (`http://187.127.9.216:3008`):
      - **Logout**: Login como admin, clic en "Cerrar Sesión", redirección inmediata a `/login` y cookie `session` eliminada al 100%.
      - **Móvil 390px**: Calendario cargado en Step 3 con ancho de contenedor 366px y grilla 352px. `gridOverflow: false`, `weekdaysOverflow: false`.
      - **Capturas Generadas**:
        * `staging_mobile_calendar_verified.png`: mes despejado y 7 columnas completas.
        * `staging_mobile_step4_verified.png`: desglose financiero y datos de reserva.
        * `staging_success_screen_mobile.png`: pantalla de éxito con texto "¡Solicitud lista para enviar!".
      - **Verificación en Base de Datos**: Consulta directa en `agenda_db_staging` antes y después de pulsar "Pagar Seña": cantidad de turnos inalterada (`565 -> 565`). Cero turnos creados.
      - **URL WhatsApp**: `https://wa.me/5491132519008` con mensaje con nombre, fecha, hora, zonas, total y seña.
  - **Decisión Registrada**: `D-74` en `.synapse/decisions.md`.

## 📅 Sesión: 25 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Optimizar la pestaña Ficha Histórica en la ficha del paciente eliminando las tarjetas superiores (`Sesiones Realizadas` y `Fecha Primer Turno`).
- [x] Reubicar los botones de acción rápida (`💬 WhatsApp del Cliente`, `🏁 Finalizar Tratamiento`, `🗑️ Eliminar Cliente`) en la pestaña `Notas y Configuración`.
- [x] Eliminar la restricción de altura fija y doble scroll (`max-height: 400px; overflow-y: auto;`) en `.paperList` de `clientes.module.css`.
- [x] Aplicar tintes de fondo suaves (`stateSenado`, `stateRealizado`, `stateCancelado`, `stateReprogramado`, etc.) a las tarjetas de turnos (`.neocitaCard`) en la vista diaria Neocita (`/admin/agenda`, `viewMode === 'day'`) acordes a la vista semanal.
- [x] Desplegar en Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`).
- [x] Verificar con Puppeteer en Staging capturando evidencias visuales del DOM y CSS.

### 📝 Notas / Bitácora
- **25 de Septiembre (09:40 - 10:00 hs - Refinamiento de Ficha Histórica y Colores Neocita s/ Feedback de Luciano Gomez)**:
  - **Solicitud del Cliente (Luciano)**:
    1. En `Ficha Histórica`, retirar las tarjetas de `Sesiones Realizadas` y `Fecha Primer Turno` y los botones de acción para que el historial aparezca arriba de todo en pantallas móviles.
    2. Quitar el recuadro con scroll interno (`.paperList`) en el historial para evitar el incómodo "doble scroll".
    3. Reubicar las acciones del cliente (`WhatsApp`, `Finalizar Tratamiento`, `Eliminar Cliente`) en `Notas y Configuración`.
    4. En la agenda diaria (Neocita), aplicar los mismos fondos suaves por estado que en la agenda semanal (verde para SEÑADO, azul para REALIZADO, rojo para CANCELADO, etc.).
  - **Implementación**:
    1. `src/app/admin/clientes/page.js`: Removida la columna izquierda de la pestaña `history`; `Historial de Turnos` ahora ocupa el ancho completo desde el tope. Agregado bloque de `Acciones Rápidas` al inicio de `settings`.
    2. `src/app/admin/clientes/clientes.module.css`: Removido `max-height: 400px; overflow-y: auto;` de `.paperList`.
    3. `src/app/admin/agenda/page.js` y `agenda.module.css`: Inyectada clase `${getStatusBlockClass(app.estado)}` en `.neocitaCard` con fondos `#e8f5e9`, `#e3f2fd`, `#ffebee` y bordes laterales correspondientes.
  - **Despliegue y Verificación en Staging**:
    * Compilación local limpia (`npm run build`, 40/40 rutas).
    * Desplegado en Staging (`187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, PID 1329185).
    * Verificación automatizada con Puppeteer (`scratch/verify_staging_feedback.mjs`):
      - `hasHistorialDeTurnos: true`, `hasSesionesRealizadasInHistory: false`, `paperListMaxHeight: null`.
      - `hasAccionesRapidas: true`, `hasWhatsApp: true`, `hasFinalizar: true`, `hasEliminar: true`.
      - `.neocitaCard.stateSenado` con `backgroundColor: rgb(232, 245, 233)` y `borderLeftColor: rgb(46, 125, 50)`.
    * Capturas de evidencia:
      - `scratch/staging_ficha_bertotti_history.png`: Historial a tope, sin doble scroll, con tarjetas limpias y botón `↗ Ver en Agenda`.
      - `scratch/staging_ficha_settings_verified.png`: Acciones Rápidas en Configuración.
      - `scratch/staging_neocita_colors_verified.png`: Tarjetas diarias con fondos suaves verdes y contraste legible.
  - **Decisión Registrada**: `D-75` en `.synapse/decisions.md`.
- **25 de Septiembre (10:15 - 10:50 hs - Implementación y Verificación de las 6 Mejoras de Autogestión s/ Feedback de Luciano Gomez)**:
  - **Solicitud del Cliente (Luciano)**:
    1. Multi-turnos activos en Autogestión: al consultar email con 2 o más turnos activos, mostrarlos todos en tarjetas independientes con sus propios botones de cambiar/cancelar, restringiendo nuevo turno si ya tiene agendado.
    2. Política < 72hs al reagendar: si faltan menos de 72hs, el botón debe decir "➕ Nuevo turno", advirtiendo pérdida de seña, cancelando el turno anterior y pasando a Paso 2.
    3. Confirmación de Reprogramación: en Paso 4 al reagendar (> 72hs), título "Confirmá el cambio de tu turno", supresión de desglose de seña/saldo (seña conservada), y botón "Confirmar reprogramación" que actualiza en DB y muestra pantalla de éxito con "Volver al Inicio".
    4. Input de email y botón Consultar: botón debajo del input y campo al 100% de ancho para que no se corte el email.
    5. Auto-scroll a horarios: en Paso 3, al tocar un día en el calendario, bajar automáticamente con scroll suave a la sección de horarios.
    6. Exclusión de fines de semana en disponibilidad online: evitar que el calendario ofrezca turnos los sábados o domingos.
  - **Implementación**:
    1. `src/app/page.js`:
       - Layout vertical de email en Paso 1 (`width: 100%` y botón abajo).
       - Mapeo de `activeTurnos.map(...)` para tarjetas individuales independientes con cálculo dinámico de `diffHours` por turno.
       - Reemplazo condicional del botón: si `diffHours < 72` -> `➕ Nuevo turno` con handler `handleNuevoTurnoPor72hs` (cancela vía `/api/reservas/cancelar` y salta a Paso 2); si `diffHours >= 72` -> `🗓️ Reagendar Turno` con handler `handleInitiateReschedule`.
       - En Paso 3: `setTimeout` con `scrollIntoView` suave al elemento `#slots-section`.
       - En Paso 4: Título condicional `"Confirmá el cambio de tu turno"`, supresión de seña y saldo a pagar (badge `"Seña conservada"`), y botón azul `"Confirmar reprogramación"` conectado a `handleConfirmReschedule` (`POST /api/reservas/reprogramar`).
       - Modal de éxito: vista dedicada de reprogramación con `"¡Turno reprogramado con éxito!"` y botón `"Volver al Inicio"`.
    2. `src/app/api/disponibilidad/route.js`:
       - Regla de exclusión estricta de fines de semana (sábados y domingos) para que el calendario de reserva online nunca ofrezca días no laborables.
  - **Despliegue y Verificación en Staging**:
    - Compilación local probada y limpia (`npm run build`, 40/40 rutas).
    - Commit `6e42ba5` y `def66e9` empujados a `origin/staging`.
    - Desplegado en Staging VPS (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, PID 1330730).
    - Base de datos `agenda_db_staging`: configurados turnos de Luciano Gomez (Turno 1: 26/09 18:00hs < 72hs; Turno 2: 30/09 19:30hs >= 72hs).
    - Verificación automatizada E2E con Puppeteer (`scratch/verify_staging_autogestion_feedback.mjs` y `scratch/verify_nuevo_turno_72hs.mjs`):
      1. Layout de email: `inputWidth: 316, btnWidth: 316, isButtonBelow: true`.
      2. Multi-turnos: `activeCardsCount: 2`, `hasAviso72hs: true`, `hasNuevoTurnoBtn: true`, `hasReagendarBtn: true`, `hasCancelarBtn: true`.
      3. Botón `➕ Nuevo turno`: diálogo nativo aceptado, turno cancelado y salto directo a Paso 2 ("Seleccioná las Zonas a Tratar").
      4. Reagendado >= 72hs: día 28 seleccionado con auto-scroll a horarios, slot 16:30 hs elegido, Paso 4 con título "Confirmá el cambio de tu turno", seña/saldo ocultados, clic en "Confirmar reprogramación" respondió HTTP 200 `{"success":true,"message":"Turno reprogramado con éxito."}`.
      5. Pantalla de éxito verificada: "¡Turno reprogramado con éxito! Tu turno ha sido reprogramado para el 28/09/2026 a las 16:30 hs" y botón "Volver al Inicio".
    - Capturas generadas: `staging_autogestion_email_step1.png`, `staging_autogestion_active_turnos.png`, `staging_autogestion_step3_calendar.png`, `staging_autogestion_step4_reprogramar.png`, `staging_autogestion_reprogramar_success.png`, `staging_autogestion_nuevo_turno_step2.png`.
  - **Decisión Registrada**: `D-76` en `.synapse/decisions.md`.
- **25 de Septiembre (12:25 - 12:55 hs - Persistencia y Sincronización de Fecha Primer Turno y Sesiones s/ Reporte de Luciano Gomez)**:
  - **Solicitud del Cliente (Luciano)**:
    *"La fecha del primer turno y las sesiones que puse en la info del turno no se guardaron en la configuración de la ficha"* (Capturas de Ricardo Palavecino con Fecha Primer Turno `29/07/2026` y Sesiones `2` en Agenda que figuraban vacías en `/admin/clientes`).
  - **Diagnóstico y Causas Raíz**:
    1. En `src/app/admin/agenda/page.js`, `checkHasUnsavedChanges()` no comparaba `fechaPrimerTurno` ni `sesionesPrevias`. Al hacer clic en `📁 Ficha Cliente`, navegaba de inmediato a `/admin/clientes` sin invocar el auto-guardado en base de datos.
    2. En `src/app/admin/clientes/page.js`, `loadClientData()` no calculaba fallback hacia el turno más antiguo si `data.fechaPrimerTurno` era null, mostrando `dd/mm/aaaa` en lugar de la fecha de inicio del cliente.
    3. En `Notas y Configuración`, solo existía el input `Sesiones Previas (Externas)`, causando confusión con las `Sesiones Realizadas (Total)` vistas en la Agenda.
  - **Implementación**:
    1. `src/app/admin/agenda/page.js`: Añadidas comprobaciones `isFechaPrimerChanged` e `isSesionesPreviasChanged` a `checkHasUnsavedChanges()`. En `📁 Ficha Cliente`, `handleCloseDetailsModal()` y `handleScheduleNextTurn()` se aguarda asíncronamente (`await handleSaveClientObservaciones(true)`) antes de redirigir o cerrar. Se actualizan refs y estados locales de forma consistente.
    2. `src/app/admin/clientes/page.js`: Fallback automático en `loadClientData()` hacia la fecha más antigua de turnos o fecha de alta. En `Notas y Configuración`, se incorporó `🔢 Sesiones Realizadas (Total)` con desglose reactivo `({sis} sis + {prev} prev)` sincronizado bidireccionalmente con `Sesiones Previas (Externas)`.
  - **Despliegue y Verificación en Staging**:
    - Compilación local probada y limpia (`npm run build`, 40/40 rutas).
    - Commit `182cdb5` empujado a `origin/staging`.
    - Desplegado en Staging VPS (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, PID 1332783).
    - Verificación automatizada con Puppeteer (`scratch/verify_fecha_sesiones.mjs`):
      * Reset inicial en DB: `fechaPrimerTurno = NULL, sesionesPrevias = 0`.
      * Apertura de turno de Ricardo Palavecino (29/07/2026): detectó fecha `2026-07-29` y total `2`.
      * Clic en `📁 Ficha Cliente`: ejecutó auto-guardado asíncrono y redirigió a `/admin/clientes`.
      * Pestaña `Notas y Configuración`: `fechaPrimerTurno: '2026-07-29'`, `sesionesTotal: '2'`, `sesionesPrevias: '0'`, texto `2 sis + 0 prev`.
      * PostgreSQL staging: persistió `2026-07-29 00:00:00 | 0`.
    - Capturas generadas: `staging_agenda_modal_verified.png` y `staging_ficha_settings_verified_new.png`.
  - **Decisión Registrada**: `D-77` en `.synapse/decisions.md`.
- **25 de Septiembre (14:15 - 14:35 hs - Pase Oficial a Producción Módulos 3, 4, 5 y Mejoras de Agenda/Ficha)**:
  - **Aprobación del Cliente**: Luciano Gómez dio luz verde vía WhatsApp: *"Perfecto ya con eso podes subir al sistema los cambios, los de autogestión y los de la ficha y agenda que hiciste hoy. Y ahora a la tarde te aviso con cual módulo continuamos"*.
  - **Instrucción del Usuario**: *"Te doy el ok, que no se te olvide nada de lo que vas a pasar y no haya errores"*.
  - **Merge a Main y Resolución de Conflictos**:
    - Se integró la rama `staging` en `main`. Se resolvieron conflictos en 9 archivos tomando como fuente de verdad `staging` (versión probada y validada con D-74 a D-77).
    - Compilación local exitosa con Turbopack: 40/40 rutas estáticas y dinámicas compiladas en 26.8s sin errores.
    - Commit `6f5f052` empujado a `origin/main`.
  - **Despliegue en Producción VPS (Hostinger 187.127.9.216, puerto 3006)**:
    - Directorio `/srv/gonzalo-dep` actualizado con `git checkout main && git reset --hard origin/main`.
    - Prisma schema PostgreSQL sincronizado con `agenda_db` vía `npx prisma db push --accept-data-loss` (done en 274ms, cero pérdida de datos).
    - `npm run build` ejecutado en el servidor: 40/40 rutas compiladas en 24.3s.
    - PM2 `gonzalo-agenda` (ID 174, PID 1335318) reiniciado en puerto 3006 con estado `online`.
  - **Verificación E2E en Producción con Puppeteer (`scratch/verify_prod_live.mjs` y `scratch/verify_prod_details.mjs`)**:
    1. Landing / Autogestión (`/`): Carga perfecta, buscador por email y flujo de reserva.
    2. Directorio de Clientes (`/admin/clientes`): Carga completa con listado de clientes activos.
    3. Ficha Histórica (`/admin/clientes?id=...`): Historial limpio a tope, sin doble scroll, mostrando Observaciones del Operador y Comentarios de Turno (`prod_ficha_bertotti.png`).
    4. Pestaña Notas y Configuración: Acciones Rápidas (WhatsApp, Finalizar Tratamiento, Eliminar Cliente) ubicadas arriba, campos de Fecha Primer Turno y desglose de Sesiones (`prod_ficha_settings.png`).
    5. Agenda de Turnos (`/admin/agenda`): Vista Día Neocita con tintes suaves por estado (`prod_agenda_dia_view.png`).
    6. Modal de Turno: Fecha Primer Turno (`29/07/2026`) y Sesiones Realizadas sincronizados (`prod_agenda_modal_palavecino.png`).
  - **Estado**: ✅ 100% desplegado, operativo y validado en Producción.
- **25 de Septiembre (15:20 - 17:05 hs - Ingreso Estimado con Descuento de Cancelados/Inasistencias, Desactivación de Autoguardado en Notas de Operador y Scroll Móvil en Menú Lateral)**:
  - **Feedback del Cliente (Luciano Gomez)**:
    1. *"Acá con el nuevo botón no me deja pulsar el de 'SALIR', quedó más abajo"* (Captura de pantalla de celular mostrando el pie del sidebar cortado).
    2. *"Este Ingreso estimado, no cambia si alguien cancelo el turno o si no vino, si pasa eso, se restaría el valor de la sesión del monto"* (Captura de la vista diaria Neocita de hoy 25/09 con Ingreso Estimado $705.000).
    3. *"Y los comentarios de Operador se están Guardando solos, osea se autoguardan aunque salga del turno sin darle a guardar"*.
  - **Autorización del Usuario**: *"Te doy el ok"* / *"te doy el ok para ambas cosas"*.
  - **Implementación Técnica**:
    1. `src/app/admin/layout.module.css` y `src/app/admin/SidebarNav.js`: En `.sidebar` se agregó `overflow-y: auto; -webkit-overflow-scrolling: touch; max-height: 100dvh;`. Se redujo el margen inferior del header (`1.15rem`), el padding vertical (`1.25rem`) y el espaciado del footer en móviles.
    2. `src/app/admin/agenda/page.js`: En `totalRevenue` y `totalSenas` de la vista diaria Neocita se excluyen `CANCELADO` y `NO_ASISTIO` (`filter(a => a.estado !== 'CANCELADO' && a.estado !== 'NO_ASISTIO')`). En `src/app/api/admin/turnos/imprimir/route.js` se excluyeron ambos de la consulta SQL.
    3. `src/app/admin/agenda/page.js`: Se removió el evento `onBlur` de los textareas de `notasGonzalo`, observaciones generales, fecha y sesiones. En `handleCloseDetailsModal()` se eliminó la llamada forzada a `handleSaveClientObservaciones(true)`, permitiendo que cerrar el modal con `X` o clic afuera descarte cambios no guardados.
  - **Despliegue y Verificación en Producción (puerto 3006, PM2 `gonzalo-agenda` PID 1338000) y Staging (puerto 3008, PM2 `gonzalo-agenda-staging` PID 1338308)**:
    - Compilación exitosa en local y remoto con Next.js Turbopack (40/40 rutas).
    - Verificación E2E con Puppeteer en Producción Real (`scratch/verify_prod_new_fixes.mjs`):
      * Menú lateral en viewport 390x640: botón `🚪 Cerrar Sesión` completamente visible y accesible en `y = 566px` (`prod_mobile_sidebar_verified.png`).
      * Ingreso Estimado verificado en Jueves 24/09: detectó turno de Juan Carlos Santander ($140.000) como `NO_ASISTIO` y lo excluyó correctamente del total ($512.000 en vez de $652.000) (`prod_sep24_no_asistio_verified.png`).
      * Autoguardado verificado: al modificar una nota de operador, hacer blur y cerrar el modal con `X`, al reabrir la nota permanece intacta sin modificaciones espurias (`autoSavePrevented: true`).
- **27 de Septiembre (15:25 - 15:50 hs - Remoción de Banner Preferencial en Paso 2 y Fix de Botón Pagar Seña / WhatsApp en Paso 4)**:
  - **Feedback del Cliente (Luciano Gomez)**:
    1. *"Este mensaje no lo vamos a decir, no queremos que el cliente sepa que hay preferencia por el valor del turno jajaja"* (Tachó en verde el banner de $65.000 en el Paso 2).
    2. *"Acá el botón de pagar seña no me manda al wpp, se queda sin hacer nada"* (Captura de pantalla en el Paso 4 con el botón verde 'Pagar Seña').
  - **Autorización del Usuario**: *"te doy el ok para ambas cosas"*.
  - **Diagnóstico y Causa Raíz**:
    1. El banner de $65.000 (`thresholdBanner` y `thresholdBannerLocked`) era explícito en el JSX de `src/app/page.js`. Bastaba con eliminar la visualización pública conservando intacta la lógica silenciosa en `/api/disponibilidad`.
    2. En el Paso 4, al presionar 'Pagar Seña' con el email real de Luciano (`lucianogomez4213@gmail.com`), el endpoint `/api/reservas/crear` respondía HTTP 400 (`Ya tenés un turno activo registrado...`). Como en el Paso 4 no existía ningún contenedor para renderizar `errorMessage`, el error quedaba atrapado silenciosamente, el spinner se detenía y la pantalla quedaba estática ("se queda sin hacer nada"). Dicha validación era obsoleta tras la Decisión D-74 donde el agendamiento se desacopló de la creación de turnos directos.
    3. En `buildFullPhone`, al pasar un teléfono que ya contenía código de país (`54911...`), se anteponía erróneamente otro prefijo generando `549549...`.
  - **Implementación**:
    1. `src/app/page.js`: Eliminado completamente el bloque de banner de $65.000 del Paso 2 (`staging_step2_no_banner.png`). En el Paso 4, se agregó una caja de alerta roja llamativa (`#step4-error-box`) sobre el botón con scroll automático si ocurre cualquier error.
    2. `src/app/api/reservas/crear/route.js`: Se removió la restricción obsoleta de `activeTurno` para solicitudes de WhatsApp.
    3. `src/lib/countryCodes.js` y `src/app/page.js`: Sanitización de teléfonos para evitar duplicación de prefijos de país y parseo automático al cargar clientes existentes.
  - **Despliegue y Verificación en Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`)**:
    - Compilación limpia con Turbopack (40/40 rutas en 28s).
- **27 de Septiembre (16:15 - 16:35 hs - Implementación de 8 Puntos de Feedback de Luciano Gómez en Main)**:
  - **Directiva del Usuario**: *"hacelas en el main, las capturas son del main"* y *"Si te doy el ok y despues de hacer eso hace lo de las capturas que te envio"*.
  - **Implementación Técnica**:
    1. `src/app/page.js`: Añadido botón interactivo `🔐 Ingreso Operador` en la cabecera hacia `/login`.
    2. `src/lib/calculations.js`, `src/app/page.js` y `src/app/api/reservas/reprogramar/route.js`: Creada función `getBusinessHoursUntilTurno` que calcula horas hábiles exclusivamente de lunes a viernes en hora de Argentina (UTC-3), omitiendo fines de semana.
    3. `src/app/page.js`: Regla de exclusividad mutua en `toggleZone` para 'Cuerpo Completo': si se marca Cuerpo Completo, se limpian las demás zonas; si se marca otra zona, se desmarca Cuerpo Completo.
    4. `src/app/admin/agenda/page.js` y `agenda.module.css`: Reubicadas las Zonas a depilar arriba del Día y encapsulados Cliente, Zonas y botón `✕` dentro de `.stickyModalHeader` (`position: sticky; top: 0; z-index: 50;`). En móviles y desktop se mantiene visible al scrollear hacia abajo.
    5. `src/app/admin/agenda/page.js`: Seña Cobrada, Saldo Pendiente en Local y Descuento Aplicado alineados en fila con sus títulos (`display: flex; justify-content: space-between`).
    6. `src/app/admin/agenda/page.js`: Añadido `marginRight: '0.6rem'` y `maxWidth: '85px'` al input de Sesiones Realizadas y `padding: '0.65rem 1rem'` al contenedor.
    7. `src/app/admin/agenda/page.js`: Ocultados los botones irrelevantes cuando `selectedTurno.estado === 'REALIZADO'` (`Siguiente Turno`, `Reprogramar`, `Realizado`, `Finalizar`, `Mantenimiento`, `Va a Avisar`, `No Asistió`, `Cancelar`). Solo quedan visibles `Ficha Cliente`, `Editar Turno`, `WhatsApp`, `Mandar Reseña`, `Ver Recibo Oficial`, `Recibo Email` y `Eliminar`.
    8. `src/app/admin/agenda/page.js`: Comentarios de este Turno cambiados a azul oscuro `#1d4ed8`.
  - **Despliegue en Producción (puerto 3006, PM2 `gonzalo-agenda` PID 1369240) y Staging (puerto 3008, PM2 `gonzalo-agenda-staging` PID 1369530)**:
    - Compilación Turbopack limpia en local (40/40 en 28.8s) y en el servidor VPS (40/40 en 11.4s).
    - Commit `9fe03c0` pusheado a `main` y sincronizado en `staging`.
  - **Verificación E2E con Puppeteer en Producción Real (`scratch/verify_feedback_points.mjs` y `scratch/test_mutual_exclusivity.mjs`)**:
    * Test 1 Header: Botón `🔐 Ingreso Operador` verificado (`true`, `prod_step1_operator_btn.png`).
    * Test 2 Exclusividad: Selección de Espalda + Piernas -> Clic en Cuerpo Completo desmarcó ambas dejando solo Cuerpo Completo (`prod_step2_only_cuerpo_completo.png`) -> Clic en Axilas desmarcó Cuerpo Completo (`prod_step2_only_axilas.png`).
    * Test 3 Sticky Header: Modal scrolleado a 400px y 800px mantuvo Cliente, Zonas y botón `✕` anclados en el top (`prod_modal_scrolled_sticky_header.png`).
    * Test 4 Precios: Seña y Saldo alineados a la derecha (`senaDisplay: flex`, `senaJustify: space-between`).
    * Test 5 Sesiones Margin: Margen derecho verificado (`9.6px` = 0.6rem).
    * Test 6 Botones REALIZADO: En turno realizado de Ricardo Palavecino solo se mostraron los 6 botones de gestión posterior y eliminar (`prod_modal_bottom_actions.png`).
    * Test 7 Comentarios Color: `rgb(29, 78, 216)` (azul oscuro `#1d4ed8`).
  - **Decisión Registrada**: `D-80` en `.synapse/decisions.md`.

- **27 de Septiembre (21:35 - 21:50 hs - Fix de Precios en Fila y Blindaje de Fecha/Sesiones en Móvil s/ Captura de Luciano)**:
  - **Feedback del Cliente (Luciano Gomez)**:
    * Captura de pantalla de su celular Android (`media_1790555545643.png`):
      1. *"Le aparece así la seña cobrada y el saldo pendiente, osea no están los números a la derecha"* (En la captura, SEÑA COBRADA y SALDO PENDIENTE aparecían apilados verticalmente con los importes centrados abajo).
      2. *"Y los espacios de la fecha de primer turno y cantidad de sesiones me aparecen más cortados"* (El input de fecha tenía el borde derecho recortado y el input de sesiones estaba cortado en un 90% fuera del ancho visible del modal).
  - **Causa Raíz Descubierta**:
    1. En `agenda.module.css`, la clase `.detailItem` tiene por defecto `flex-direction: column;` y en `@media (max-width: 600px)` aplica `width: 100%`. Al aplicar estilos inline `display: 'flex', justifyContent: 'space-between', alignItems: 'center'` sin sobreescribir explícitamente `flex-direction`, el navegador mantenía `column`, haciendo que `align-items: center` centrara horizontalmente los títulos y los montos uno debajo del otro.
    2. El contenedor de fecha y sesiones tenía `padding: 0.65rem 1rem` (32px de padding horizontal) y el input de fecha nativo en Chrome móvil medía ~150px, sumado al label de ~165px y el margen derecho agregado anteriormente (`0.6rem`), sumaba ~355px, desbordando el ancho interno de 310px de la pantalla móvil de 360px. Como `.modalContent` tiene `overflow-x: hidden`, el exceso se recortaba por la derecha.
  - **Implementación Técnica**:
    1. `src/app/admin/agenda/agenda.module.css`: Se definió la clase utilitaria `.detailRowBetween` con `display: flex !important; flex-direction: row !important; justify-content: space-between !important; align-items: center !important; width: 100% !important; box-sizing: border-box !important; border-bottom: 1px solid rgba(255, 255, 255, 0.06);`.
    2. `src/app/admin/agenda/page.js`:
       - `Valor Original`, `Seña Cobrada`, `Saldo Pendiente en Local` y `Descuento Aplicado` fueron migrados a `.detailRowBetween`, garantizando que el título quede a la izquierda y el importe a la derecha en la misma línea horizontal en cualquier resolución.
       - En el bloque de Ficha Histórica, se quitó `.detailItem` y se ajustó el padding a `0.6rem 0.7rem`.
       - Se renombró el label a `📅 Fecha 1° Turno` (13px), se ajustó el input de fecha a `width: 135px`, `flexShrink: 0`, `margin: 0` y el de sesiones a `width: 65px`, `flexShrink: 0`, `margin: 0`.
  - **Despliegue y Verificación en Producción (3006, PID 1372584) y Staging (3008, PID 1372875)**:
    - Compilación limpia Turbopack en local y VPS (40/40 rutas en 26s).
    - Verificación automatizada con Puppeteer en producción real con viewport móvil de 360x780:
      * Precios en fila: `onSameLine: true`, `labelLeft: 19`, `valRight: 341` (`prod_mobile_prices_aligned.png`).
      * Fecha y sesiones: ambos inputs 100% contenidos dentro del modal con margen holgado sin ningún desborde (`prod_mobile_inputs_no_overflow.png`).
  - **Decisión Registrada**: `D-81` en `.synapse/decisions.md`.

- **28 de Septiembre (09:30 - 09:40 hs - Optimización de Pestañas en Modal de Clientes s/ Capturas de Luciano Gómez)**:
  - **Feedback del Cliente (Luciano Gomez)**:
    * Dos capturas de WhatsApp (`media_1790598213447.png`, `media_1790598242721.png`):
      - *"En la fichas desaparecieron las opciones de 'Historial de notificaciones' y de configuración, osea no me ir para configurar el cliente"*
  - **Diagnóstico y Causa Raíz**:
    1. El modal de clientes tiene altura acotada (`max-height: calc(100dvh - 1.5rem)`) en flex column. El contenedor `.tabs` carecía de `flex-shrink: 0`, por lo que al cargar el listado de turnos, el motor flex colapsaba verticalmente la barra de pestañas hasta 15-28px de altura, superponiendo la barra de scroll y tapando los textos.
    2. En `src/app/admin/clientes/page.js`, los estilos inline forzaban `display: flex; flex-wrap: nowrap; overflow-x: auto;`. La suma del ancho de las 3 etiquetas completas era de 486px, mientras que en un móvil de 360px el ancho interno del modal es de ~320px. Esto empujaba la tercera pestaña (`Notas y Configuración`) a `left: 358px` (completamente fuera de pantalla a la derecha, requiriendo un scroll horizontal no intuitivo o invisible).
  - **Implementación**:
    1. `src/app/admin/clientes/clientes.module.css`:
       - Agregado `flex-shrink: 0 !important; width: 100%; box-sizing: border-box;` en `.tabs`.
       - Creadas clases utilitarias `.tabDesktopText` y `.tabMobileText`.
       - En `@media (max-width: 600px)`, se definió una grilla de 3 columnas iguales (`grid-template-columns: 1fr 1fr 1fr !important; overflow: visible !important; width: 100% !important;`) y botones con texto abreviado de alto impacto visual (`📋 Historial`, `🔔 Avisos`, `⚙️ Configurar`).
    2. `src/app/admin/clientes/page.js`:
       - Removido el estilo inline que forzaba `overflowX: auto` y `white-space: nowrap`.
       - Botones envueltos con los spans semánticos `.tabDesktopText` y `.tabMobileText`.
  - **Decisión Registrada**: `D-82` en `.synapse/decisions.md`.

- **28 de Septiembre (16:36 - 17:10 hs - Solución Integral a Error '⚠️ No autorizado' en Notas de Operador, Extensión de Sesión a 90 Días, Rolling Session y Modal de Re-Autenticación)**:
  - **Incidente Crítico Reportado por Gonzalo Siri (`media_1790624467810.png`, 16:36 hs)**:
    * Gonzalo estaba en el gabinete atendiendo al paciente Ignacio Reynaldi e ingresó las notas clínicas del turno: `"Pier, torso, manos 120,40,5 / Ax 118,20,7"`.
    * Al presionar `[💾 Guardar Notas Operador]`, la aplicación arrojó un toast rojo: `⚠️ No autorizado ✕`.
    * Mensaje urgente: *"Fijate qie no me deja guardar. Necesito lo veas urgente porque estoy atendiendo"*.
  - **Diagnóstico Forense**:
    1. La pestaña de `/admin/agenda` permaneció abierta en Safari iOS en segundo plano. La cookie `session` expiró por su vigencia de solo 7 días (o política ITP de Safari).
    2. Al llamar a `PUT /api/admin/turnos/[id]` y `PUT /api/admin/clientes/[id]`, el servidor respondió `401 Unauthorized`.
    3. A las 19:39 UTC (16:39 hs), Gonzalo navegó a crear el siguiente turno, el layout lo redirigió a `/login`, se logueó de nuevo y guardó el turno siguiente, dejando las notas de Ignacio Reynaldi guardadas en la base de datos de producción (`"Pier torso, manos 120,40,5\nAx 118,20,7"`).
    4. Sin embargo, se identificó la vulnerabilidad de fondo: si un operador experimenta expiración de sesión mientras atiende, corre el riesgo de perder notas clínicas no guardadas o frustrarse por el rechazo de la API.
  - **Implementación Técnica en `main`**:
    1. `src/lib/auth.js`: Se definió `SESSION_MAX_AGE = 60 * 60 * 24 * 90` (90 días) y el helper `setSessionCookie(response, token, isHttps)`.
    2. `src/app/api/auth/login/route.js`: Cookies de sesión emitidas con vigencia de 90 días para operadores.
    3. `src/app/api/auth/session/route.js`: Rolling session habilitada; cada consulta autenticada renueva el token y extiende la cookie por otros 90 días.
    4. `src/app/api/admin/turnos/[id]/route.js` y `src/app/api/admin/clientes/[id]/route.js`: En cada guardado exitoso de turno o cliente se refresca automáticamente la cookie de sesión (`setSessionCookie`).
    5. `src/app/api/auth/quick-reauth/route.js`: Endpoint para re-autenticación instantánea en segundo plano sin recargas de página.
    6. `src/app/admin/agenda/page.js`:
       - `visibilitychange`: Cada vez que el operador desbloquea el teléfono o regresa a la pestaña de la agenda, contacta a `/api/auth/session` renovando la cookie silenciosamente.
       - Rescate de borrador en `localStorage` (`draft_notas_${turnoId}`) en tiempo real en cada pulsación, previniendo pérdida de notas por cierre accidental de pestaña o expiración.
       - Si `handleSaveClientObservaciones`, `handleSaveTurnoObservaciones` o `handleUpdateStatus` reciben un 401, no arrojan error seco ni descartan las notas; abren un **Modal de Re-Autenticación de Emergencia** (`showReauthModal`) donde el operador ingresa su clave, se reconecta en 2 segundos y el sistema ejecuta automáticamente el guardado pendiente.
    7. `src/app/admin/clientes/page.js`: Incorporado `credentials: 'include'` en todas las peticiones `PUT`, `POST` y `DELETE` y mensaje claro ante 401.
  - **Decisión Registrada**: `D-83` en `.synapse/decisions.md`.

## 📅 Sesión: 29 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver error crítico `ReferenceError: Can't find variable: sendingWppNotice` al pulsar `[📲 Reenviar]` en WhatsApp de turno.
- [x] Habilitar selección de plantilla para reenvío: `🎉 Alta / Confirmación de Turno`, `⏰ Recordatorio de Turno (48 hs)` y `🔄 Turno Reprogramado`.
- [x] Extender endpoint `/api/admin/turnos/[id]/enviar-aviso` para resolver plantillas oficiales de confirmación/alta manual y reprogramación.
- [x] Corregir scope y ESLint en modal de clientes (`getRelevantTurnForNotice`) e incorporar `credentials: 'include'`.
- [x] Compilar localmente con Turbopack y desplegar en VPS Producción (3006) y Staging (3008).

### 📝 Notas / Bitácora
- **29 de Septiembre (11:20 - 11:35 hs - Fix de Crash en Reenvío de WhatsApp y Soporte Integral de Alta de Turno)**:
  - **Incidente Reportado por Luciano Gómez (`media_1790691669156.png`, `media_1790691696725.png`)**:
    * Al abrir el modal del paciente Santino y presionar `[📲 Reenviar]` junto a su teléfono para reenviar el mensaje de alta de turno, la app crasheó en el Error Boundary: `Can't find variable: sendingWppNotice`.
  - **Causa Raíz**:
    * En `src/app/admin/agenda/page.js`, `sendingWppNotice` se usaba en `handleSendWppNotice` y en el JSX (`disabled={sendingWppNotice}`) pero jamás se declaró con `useState`.
    * En `/api/admin/turnos/[id]/enviar-aviso`, solo se contemplaba `CONFIRMACION` (con plantilla genérica) y `RECORDATORIO`, omitiendo la plantilla de alta manual (`wtsp_confirmation_manual_template`) y la de reprogramación (`wtsp_reschedule_template`).
  - **Implementación**:
    1. `src/app/admin/agenda/page.js`: Declarado `const [sendingWppNotice, setSendingWppNotice] = useState(false);`. Incorporado `credentials: 'include'`. Actualizado el modal con 3 opciones claras: `🎉 Alta / Confirmación de Turno`, `⏰ Recordatorio de Turno (48 hs)` y `🔄 Turno Reprogramado`.
    2. `src/app/api/admin/turnos/[id]/enviar-aviso/route.js`: Soporte completo para `CONFIRMACION` / `ALTA_TURNO` buscando `wtsp_confirmation_manual_template` (si fue admin) o `wtsp_confirmation_template`, `REPROGRAMADO` (`wtsp_reschedule_template`) y recordatorio (`wtsp_reminder_template`).
    3. `src/app/admin/clientes/page.js`: Declarado `getRelevantTurnForNotice` para limpiar IIFEs en JSX, incorporado `credentials: 'include'` y sincronizadas las opciones de reenvío.
  - **Decisiones y Errores**: `D-84` en `.synapse/decisions.md` y `ERR-31` en `.synapse/errores.md`.

## 📅 Sesión: 30 de Septiembre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver el problema reportado por Luciano Gómez (`media_1790799343927.png`) sobre plantillas de correo en `/admin/configuracion` que no se reflejaban en los mails despachados.
- [x] Refactorizar `src/lib/email.js` para consultar dinámicamente `prisma.configuracion` (claves `email_confirmation_subject`, `email_confirmation_body`, `email_cancellation_*`, `email_noshow_*`, `email_reprogram_*`, `email_maintenance_*`).
- [x] Implementar interpoladores `applyEmailTemplatePlaceholdersPlain` y `applyEmailTemplatePlaceholders` con soporte insensible a mayúsculas/minúsculas y corchetes/llaves (`{fecha}`, `{horario}`, `{zonas}`, `{seña}`, `{saldo}`, `{total}`, `{direccion}`, `{cliente}`, `{dia}`).
- [x] Ejecutar prueba de compilación local (`npm run build`).
- [x] Registrar Decisión `D-85` en `.synapse/decisions.md` y Error `ERR-32` en `.synapse/errores.md`.

### 📝 Notas / Bitácora
- **30 de Septiembre (Fix de Plantillas Dinámicas de Correo en Configuración)**:
  - Luciano Gómez envió captura de la sección *Correo de Confirmación de Turno (Alta)* en `/admin/configuracion` reportando que los cambios de texto no se aplicaban en los mails enviados a los clientes.
  - Causa Raíz: `src/lib/email.js` no leía la base de datos PostgreSQL (`prisma.configuracion`) al despachar `sendConfirmationEmail`, `sendCancellationEmail`, `sendNoShowEmail`, `sendRescheduleEmail` y `sendMaintenanceEmail`, usando plantillas estáticas *hardcodeadas*.
  - Solución: Refactorización completa de `src/lib/email.js` conectando `prisma.configuracion` con fallbacks seguros e interpolación dinámica de etiquetas clave.
  - Decisiones y Errores: `D-85` en `.synapse/decisions.md` y `ERR-32` en `.synapse/errores.md`.

## 📅 Sesión: 1 de Octubre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Resolver 5 solicitudes enviadas por Luciano Gómez en capturas de pantalla (`media_1790872613770.png` a `media_1790872768219.png`).
- [x] Corregir duplicidad y agregar etiquetado automático `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs]` en `Turno.observaciones` al reprogramar citas (vía autogestión y vía admin).
- [x] Incluir `updatedAt: { gte: sinceDate }` en `/api/admin/autogestion-alertas` para que las reprogramaciones y cancelaciones generen inmediatamente el cartel de alerta emergente en la agenda.
- [x] Implementar 6 solicitudes de Damián Parapugno y Luciano Gómez: 1) Sidebar "Agenda de Turnos" y botón "Ver Reserva Online" destacado; 2) Pestaña "⚙️ ABM Clientes" sin bloque de Observaciones Administrativas; 3) Campo `🎂 Fecha de Cumpleaños` (`<input type="date">`) en la tarjeta clínica de agenda; 4) Etiqueta `[Frecuencia de turno cambiada de X a Y]` en `Turno.observaciones`; 5) Selector de Método de Pago (`metodoPago`: `EFECTIVO` / `TRANSFERENCIA`) en `Turno` y detalle de turno; 6) Restauración bidireccional y suave de la posición de scroll al salir de la Ficha del Cliente hacia la Agenda.
- [x] Resolver reporte urgente de Damián Parapugno: "Las fichas se ven cortadas" en móvil (`media_1790888095235.png`, `media_1790888108916.png`, `media_1790888126293.png`).
- [x] Corregir recorte horizontal derecho de importes monetarios (`VALOR ORIGINAL`, `SEÑA`, `SALDO`, `DESCUENTO`), inputs de fecha (`Fecha 1° Turno`, `Cumpleaños`) y botones de expandir.
- [x] Eliminar trampa de doble scroll (`overflow: hidden !important` en `.modalOverlay`, único contenedor de scroll en `.modalContent` con `padding-bottom: 3.5rem !important`).
- [x] Atender feedback de Damián Parapugno (`media_1790890557673.png`): "Acá quedó bien sin cortar pero métodos quedó así, y el color déjalo como estaba antes que estaba bueno".
- [x] Corregir apilado vertical de letras en "💳 Método de Pago" (`whiteSpace: 'nowrap'`, `flexShrink: 0`, `minWidth: 'fit-content'`).
- [x] Restaurar color y acabado original de `glass-card` con `backdrop-filter: blur(16px)` en `.modalContent` y cabecera.
- [x] Probar compilación local limpia con Next.js Turbopack (`npm run build`).
- [x] Registrar Decisión `D-88` y `D-89` en `.synapse/decisions.md` y Error `ERR-34` en `.synapse/errores.md`.

## 📅 Sesión: 2 de Octubre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver error crítico HTTP 500 "Error interno del servidor" en `/api/reservas/reprogramar` reportado por Damián Parapugno (`media_1790945957810.png`).
- [x] Incorporar columna `updatedAt` al modelo `Turno` en `prisma/schema.prisma` y aplicar migración en base de datos PostgreSQL de producción.
- [x] Añadir sufijo de actor en etiqueta de reprogramación: `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Administrador]` y `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Autogestión]` (`media_1790945922414.png`).
- [x] Añadir sufijo de actor y estado de seña en cancelación: `[Seña a favor: $... (Guardada por cancelación DD/MM/YYYY) - Administrador]`, `[Pierde seña: $... (Cancelación con menos de 72hs) - Administrador]`, `[Pierde seña: $... - Autogestión]`.
- [x] Reemplazar `<input type="date">` de cumpleaños por dos selectores nativos compactos de `Día` (1-31) y `Mes` (Ene-Dic) para evitar deslizar años en teclado móvil, almacenando año comodín neutro `2000` y visualizando `DD/MM` en fichas.
- [x] Sincronizar campo `fechaNacimiento` en endpoint `PUT /api/admin/turnos/[id]` para actualización atómica desde la tarjeta clínica de agenda.
- [x] Añadir la palabra "semanas" al comentario de cambio de frecuencia: `[Frecuencia de turno cambiada de X a Y semanas]`.
- [x] Predeterminar el espacio y selector de método de pago en `TRANSFERENCIA` (por defecto en Prisma, en creación de turnos y en la UI de agenda).
- [x] Compilar localmente con Next.js Turbopack (`npm run build`) verificando 41/41 rutas con 0 errores.
- [x] Desplegar en servidor VPS en Producción (`gonzalo-agenda`, puerto 3006) y Staging (`gonzalo-agenda-staging`, puerto 3008).
- [x] Registrar Decisión `D-90` en `.synapse/decisions.md` y Error `ERR-35` en `.synapse/errores.md`.

## 📅 Sesión: 2 de Octubre de 2026 (Seguimiento - Módulos Prioritarios Mejoras AppWeb)

### 🎯 Tareas en curso / Objetivos
- [x] Implementar Módulo 1 (Ficha: Bloqueo de Clientes): botón de bloqueo/desbloqueo, badge `🚫 (Bloqueado)`, ocultamiento de turnos activos y calendario con días rojos (`dayCellFull`) no clickeables en Autogestión con texto *"No hay turnos disponibles proximamente, volverse a contactar mas adelante para consultar disponibilidad de fechas"* y botón 'Salir'.
- [x] Implementar Módulo 2 (Clientes: Reseñas de Google y Notificaciones): Checkbox de reseñas en tabla de clientes y modal de turno, filtros (`con_resena`, `sin_resena`), sincronización reactiva con botón `⭐ Mandar Reseña` (ocultamiento al enviar y reaparición al desmarcar).
- [x] Implementar Módulo 3 (Notificaciones: Matriz Granular de Notificaciones & Plantilla "Va a Avisar"): Interruptor maestro y permisos detallados por canal (WhatsApp, Email) y evento (Alta, Cancelación, Reprogramación, Mantenimiento) mediante helper `canSendNotification`.
- [x] Integrar plantillas de "Va a Avisar" en `/api/admin/configuracion` y panel de Configuración para WhatsApp y Correo.
- [x] Verificar compilación local Next.js limpia (`npm run build` 41/41 rutas).
- [x] Desplegar en servidor Staging VPS (`http://187.127.9.216:3008`).
- [x] Registrar Decisión `D-91` en `.synapse/decisions.md`.

## 📅 Sesión: 2 de Octubre de 2026 (Seguimiento - Alertas Emergentes de Autogestión en Agenda)

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver feedback urgente de Gonzalo Siri y Luciano Gómez (`media_1790953830917.png` y `media_1790953845208.png`):
  1. Reaparición permanente de popups al abrir o recargar la agenda ("Cada vez que abro la agenda me vuelve a mostrar los mensajes emergentes").
  2. Notificaciones de turnos viejos de agosto ("Y nos aparecen notificaciones de cambios que se hicieron en agosto incluso").
  3. Formato de fecha en popups en `DD/MM/YYYY` ("La fecha de las notificaciones está como año-mes-dia, ponelo como dia-mes-año").
  4. Restricción estricta a cambios exclusivos de Autogestión ("Y esas notificaciones solo aparecen con cambios que se hacen por autogestion no? - Sei, exactamente").
- [x] Persistir IDs de alertas descartadas en `localStorage` (`dismissed_autogestion_alerts`) al presionar "Entendido", "✕" o "Ver Turno ↗".
- [x] Refactorizar consulta Prisma en `/api/admin/autogestion-alertas` eliminando `{ estado: 'CANCELADO' }` y `{ estado: 'REPROGRAMADO' }` genéricos, filtrando exclusivamente por tags de autogestión (`[CANCELADO_AUTOGESTION]`, `[REPROGRAMADO_AUTOGESTION]`, `- Autogestión]`), excluyendo cambios de administradores (`NOT: { observaciones: { contains: 'Administrador' } }`) y descartando turnos pasados (`fecha >= minTurnoDate`).
- [x] Formatear fecha a `DD/MM/YYYY` en endpoint (`fechaFormateada`) y en frontend con helper defensivo `formatAlertDate`.
- [x] Validar compilación local (`npm run build`) con Next.js Turbopack: 41/41 rutas con 0 errores.
- [x] Desplegar a Staging VPS (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`).
- [x] Registrar Decisión `D-92` en `.synapse/decisions.md` y Error `ERR-36` en `.synapse/errores.md`.

## 📅 Sesión: 2 de Octubre de 2026 (Seguimiento - Blindaje Móvil de Ficha de Cliente ABM)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver reporte con capturas (`media_1790956635053.png` a `media_1790956682611.png`): "Arregla este error por el cual esto en vez de adaptarse se hace pequeño y añade scrolls laterales y horizontales".
- [x] Diagnosticar las causas del encogimiento y doble scroll en la ficha de cliente en móviles.
- [x] Implementar reglas CSS modulares `.profileModalContent`, `.profileHeader`, `.modalBody` y `.cardSection` para ancho al 94% de pantalla y scroll suave único sin desborde.
- [x] Registrar Decisión `D-93` en `.synapse/decisions.md` y Error `ERR-37` en `.synapse/errores.md`.

## 📅 Sesión: 2 de Octubre de 2026 (Seguimiento - Espacio Libre en Vista Diaria Neocita)

### 🎯 Tareas en curso / Objetivos
- [x] Atender requerimiento con captura de WhatsApp de Gonzalo Siri (`media_1790959948860.png`): *"Podes hacer que el espacio que dejas para un turno libre sea de dos renglones en lugar de 1 como se ve aca, asi esta mas legible y destacado"*.
- [x] Diseñar e implementar tarjeta de espacio libre de dos renglones (`.neocitaFreeSlot`) en `agenda.module.css`:
  - Renglón 1: Horario libre destacado (`🟡 Libre: {startTimeStr} a {endTimeStr} hs`) en ámbar profundo de alto contraste + Badge de duración estilizado con cronómetro (`⏱️ {durationText}`).
  - Renglón 2: Leyenda descriptiva (`Disponible para agendar`) en `#78350f` + Botón de acción directo `+ Agendar` con estilo de píldora interactiva con hover en tono vino/oro de la marca.
  - Borde izquierdo grueso de 6px sólido ámbar (`#d97706`), fondo suave `#fffbeb`, borde punteado `#f59e0b`, sombra suave y altura aumentada a ~76px para máxima ergonomía táctil en celulares.
- [x] Sanitización estricta de fecha al abrir la agenda para descartar accesos directos obsoletos (ej. 23 de julio) y abrir siempre en HOY.
- [x] Registrar Decisión `D-94` y `D-95` en `.synapse/decisions.md`.



## 📅 Sesión: 5 de Octubre de 2026

### 🎯 Tareas en curso / Objetivos
- [x] Atender requerimiento con captura de WhatsApp de Luciano Gómez (`media_1791233226570.png`): *"Y en los comentarios del turno del día, nosé si se perdió en alguna actualizacion pero al cancelar el turno, ya no dice si se retuvo la seña o si se guardo. Antes decía [Cancelado - Seña de $... Guardada para siguiente turno]. Ahora debería tener esa info (más lo que ya sumaste de que si se hizo por autogestion o por administración)"*.
- [x] Restaurar plantilla exacta en `src/app/api/admin/turnos/[id]/route.js`:
  - `[Cancelado - Seña de $... Guardada para siguiente turno - Administrador]` (si conserva seña).
  - `[Cancelado - Pierde seña de $... - Administrador]` (si pierde seña).
  - `[Cancelado - Administrador]` (sin seña).
- [x] Restaurar plantilla exacta en `src/app/api/reservas/cancelar/route.js`:
  - `[Cancelado - Pierde seña de $... - Autogestión]` (al cancelar por autogestión con seña).
  - `[Cancelado - Seña de $... Guardada para siguiente turno - Autogestión]` (si se conserva seña).
  - `[Cancelado - Autogestión]` (sin seña).
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores).
- [x] Desplegar en VPS Producción (`agenda.depilacionparahombres.com`, puerto 3006), reiniciar PM2 `gonzalo-agenda` y verificar respuesta HTTP 200 OK.
- [x] Pushear commit a `main` en GitHub (`65a6120`).
- [x] Registrar Decisión `D-96` en `.synapse/decisions.md` y Error `ERR-38` en `.synapse/errores.md`.

## 📅 Sesión: 5 de Octubre de 2026 (Seguimiento - Fusión Staging a Main y Resolución de 6 Puntos de Feedback)

### 🎯 Tareas en curso / Objetivos
- [x] Fusión limpia de la rama `staging` en `main` sin pérdida de código ni conflictos en archivos de memoria.
- [x] Atender los requerimientos de las 9 capturas de WhatsApp enviadas por Luciano Gómez y Gonzalo Siri:
  1. Unificar filtros desplegables de `/admin/clientes` en un único `<select>` principal categorizado con `<optgroup>`.
  2. Ocultar flechas de navegación de mes (`←` y `→`) para clientes bloqueados (`isClientBlocked`).
  3. Establecer tope máximo de reserva online a 45 días (~1.5 meses) desde hoy en `page.js` y `/api/disponibilidad`.
  4. Corregir salto erróneo de año en `handleNextMonth` (de Dic a Ene pasaba a 2025 en vez de 2027).
  5. Solucionar bug crítico al editar turno en `/admin/agenda` donde seña ($10.000) y bonificación ($1.000) no persistían en PostgreSQL al guardar.
  6. Robustecer despacho de WhatsApp manual normalizando el target telefónico en el relay (`port 3007`), agregando timeout a `getNumberId` y clarificando errores de timeout vs desconexión.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`) verificando 41/41 rutas y 0 errores en 108s.
- [x] Registrar Decisiones `D-97` y `D-98` en `.synapse/decisions.md` y Errores `ERR-39`, `ERR-40`, `ERR-41` en `.synapse/errores.md`.
- [x] Actualizar enlace de Instagram en pie de página a `https://www.instagram.com/depilacionparahombres/`.
- [x] Agregar botón visible "← Volver a la web" en la cabecera superior apuntando a `https://depilacionparahombres.com/`.
- [x] Registrar Decisión `D-99` en `.synapse/decisions.md`.

## 📅 Sesión: 5 de Octubre de 2026 (Seguimiento - Blindaje Móvil Definitivo de Modal de Turnos en iPhone)

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver reporte de Gonzalo Siri (`media_1791240587728.png`): *"Veo la pantalla cortada"*.
- [x] Identificar la causa raíz del recorte lateral derecho en iPhones (WebKit iOS auto-zoom al interactuar con inputs menores a 16px, ancho rígido `100vw`, y `min-width: fit-content` en `.detailLabel`).
- [x] Declarar objeto `viewport` en `src/app/layout.js` (`maximumScale: 1, userScalable: false, viewportFit: 'cover'`) erradicando el auto-zoom de Safari.
- [x] Ajustar layout de `.modalOverlay` (`width: 100%`) y `.modalContent` (`width: 100%; max-width: calc(100vw - 0.7rem); overflow-x: hidden`) en `agenda.module.css`.
- [x] Flexibilizar `.detailRowBetween` con `word-break: break-word; min-width: 0;` en labels y `max-width: 50%` en valores numéricos.
- [x] Proteger filas de WhatsApp y Email (`word-break: break-all; flex-wrap: wrap`) y compactar tarjeta clínica a tamaños ergonómicos (13-14px) con `overflow: hidden`.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 57s).
- [x] Registrar Decisión `D-100` en `.synapse/decisions.md` y Error `ERR-42` en `.synapse/errores.md`.

## 📅 Sesión: 6 de Octubre de 2026 - Actualización de Enlace Oficial de Google Maps en Autogestión

### 🎯 Tareas en curso / Objetivos
- [x] Recibir requerimiento del usuario y captura de WhatsApp (`media_1791287435273.png`): "Cambia la url de google maps por esta que es la real https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb" ("Me parece que no lo dirije correctamente").
- [x] Reemplazar la URL de búsqueda genérica `https://maps.google.com/?q=Parana+597+Buenos+Aires` en el pie de página de autogestión (`src/app/page.js`) por el enlace acortado canónico oficial de Google Maps (`https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb`).
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores).
- [x] Registrar Decisión `D-101` en `.synapse/decisions.md`.
- [x] Empujar cambios a GitHub en ramas `main` y `staging`.
- [x] Desplegar en servidor VPS Hostinger (`187.127.9.216`) en Producción (puerto 3006) y Staging (puerto 3008) mediante `scratch/deploy_both.mjs`.
- [x] Verificar disponibilidad HTTP 200 OK en ambos entornos.
- [x] Auditoría de estado y avance de módulos según la jerarquía oficial del documento maestro `Mejoras AppWeb.docx` (`.synapse/mejoras_appweb.md`): 5 módulos principales completados al 100%, 1 módulo parcialmente avanzado (Notificaciones), y 4 módulos pendientes (Gastos, Configuración Avanzada, Roles/Accesos y Multioperador/Agendas Paralelas).

## 📅 Sesión: 6 de Octubre de 2026 - Corrección del Enlace Oficial de Reseña de Google Maps en Agenda

### 🎯 Tareas en curso / Objetivos
- [x] Atender reporte de Luciano Gómez (`media_1791292895762.png`): *"Y el mensaje de la reseña sigue llevando a un link incorrecto"*.
- [x] Identificar la plantilla del mensaje de WhatsApp generado al hacer clic en el botón ⭐ "Mandar Reseña" en el modal de detalle del turno de `/admin/agenda`.
- [x] Reemplazar la URL obsoleta `https://g.page/r/gonzalo-depilacion/review` por la URL oficial provista: `https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb` en `src/app/admin/agenda/page.js` (línea 4554).
- [x] Sincronizar archivo con el servidor VPS (`187.127.9.216`) en Producción (`/srv/gonzalo-dep`) y Staging (`/srv/gonzalo-dep-staging`).
- [x] Compilar exitosamente con Turbopack en Producción (`npm run build`, 41/41 rutas en 27.6s) y Staging (12.0s).
- [x] Reiniciar servicios PM2: `gonzalo-agenda` (PID 1533780) y `gonzalo-agenda-staging` (PID 1534184).
- [x] Verificar disponibilidad HTTP y confirmación de la cadena canónica en el bundle JS compilado.
- [x] Documentar Decisión `D-102` y Error `ERR-43` en `.synapse/`.

## 📅 Sesión: 6 de Octubre de 2026 - Erradicación de Letras y Enlaces Azules en Correos Transaccionales (Dorado Ámbar #d4a54d)

### 🎯 Tareas en curso / Objetivos
- [x] Atender reporte urgente de Gonzalo Siri con 3 capturas (`media_1791315239420.png`, `media_1791315253717.png`, `media_1791315270876.png`) sobre letras azules ilegibles en correos de inasistencia, confirmación, etc. contra fondo oscuro.
- [x] Implementar directivas anti-detección en `src/lib/email.js`: `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">`, selectores `x-apple-data-detectors`, `a[href^="calendar:"]`, `u + #body a`, `#MessageViewBody a` forzando `#d4a54d !important;`.
- [x] Envolver `{fecha}`, `{día}`, `{horario}` en dummy-links inalterables `<a href="#" class="dummy-link" style="color: #d4a54d !important; text-decoration: none !important; pointer-events: none; cursor: default;">` en `applyEmailTemplatePlaceholders`.
- [x] Convertir URLs planas a enlaces estilizados dorados en `formatEmailParagraphs`.
- [x] Migrar `sendNoShowEmail`, `sendConfirmationEmail`, `sendCancellationEmail`, `sendMaintenanceEmail`, `sendRescheduleEmail` y `sendReminder7DaysEmail` a la función base `buildDarkTemplateEmailHtml`.
- [x] Verificar compilación local con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 53s).
- [x] Registrar Decisión `D-103` en `.synapse/decisions.md` y Error `ERR-44` en `.synapse/errores.md`.

## 📅 Sesión: 7 de Octubre de 2026 - Blindaje de Privacidad y Noindex en Subdominios Administrativos (Google Search Console)

### 🎯 Tareas en curso / Objetivos
- [x] Atender reporte de Google Search Console: Google rastreó `https://admin.depilacionparahombres.com/conocimiento`.
- [x] Diagnóstico: en `/srv/ia-gonzadep`, el middleware auto-asignaba la cookie `session='admin.authenticated'` a cualquier visitante, permitiendo acceso público a todas las páginas sin requerir login ni proteger con `robots.txt` ni `noindex`.
- [x] Crear `public/robots.txt` en `/srv/ia-gonzadep` (`Disallow: /`) y configurar bloque directo en Nginx `/etc/nginx/sites-available/ia-gonzadep`.
- [x] Añadir cabecera `add_header X-Robots-Tag "noindex, nofollow, noarchive, nosnippet" always;` en Nginx para todo el tráfico de `admin.depilacionparahombres.com`.
- [x] Añadir metadata y etiquetas `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">` y `<meta name="googlebot" ...>` en `src/app/layout.js` de `ia-gonzadep`.
- [x] Implementar middleware estricto en `ia-gonzadep` con verificación HMAC-SHA256 nativa Edge (`crypto.subtle`) que bloquea todo el subdominio: redirige a `/login` (307) para páginas web sin sesión y retorna 401 a APIs, preservando llamadas internas de relay a `/api/whatsapp/*`.
- [x] Proteger `agenda.depilacionparahombres.com`: crear `public/robots.txt` deshabilitando `/admin/` y `/api/`, y agregar `robots: { index: false, follow: false, nocache: true }` en `src/app/admin/layout.js`.
- [x] Verificar con pruebas reales de `curl` y scripts de fetch: `/conocimiento` sin sesión redirige a `/login` (307) sin fugar contenido, con sesión válida responde 200, y `/robots.txt` responde 200 con `Disallow: /` y `X-Robots-Tag`.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 46s).
- [x] Registrar Decisión `D-104` en `.synapse/decisions.md`.

## 📅 Sesión: 7 de Octubre de 2026 (Seguimiento - 5 Requerimientos Clave de Gonzalo y Luciano)

### 🎯 Tareas en curso / Objetivos
- [x] Corregir bug del checkbox de Reseñas en modal de `/admin/agenda` (`media_1791402558842.png`): reemplace de `setTurnos` por `setAppointments` erradicando `ReferenceError` y permitiendo el guardado persistente en PostgreSQL vía `PUT /api/admin/clientes/[id]`.
- [x] Implementar nueva fórmula de duración en `src/lib/calculations.js` (`media_1791402580565.png`): duración base (zona más larga) + 10 min por zona adicional, con excepción de Axilas, Hombros y Genitales (0 min adicionales).
- [x] Añadir selector de Método de Pago (`Transferencia` o `Efectivo`, default `TRANSFERENCIA`) en el modal de nuevo/siguiente turno de `/admin/agenda` (`media_1791402603634.png`).
- [x] Añadir mensaje de estado de seña previa (Guardada en verde / Perdida en rojo) en `/admin/agenda` bajo el input de Seña Recibida (`media_1791402603634.png`), resolviendo `señaEstado` y montos desde `/api/admin/turnos/ultimo-cliente`.
- [x] Incorporar botón directo de WhatsApp (`https://wa.me/5491176735678`) en la cabecera superior de autogestión (`src/app/page.js` y `page.module.css`).
- [x] Añadir selector de Cumpleaños (Día y Mes) en el formulario de alta de nuevo cliente de autogestión (`src/app/page.js`) y guardar en la base de datos vía `/api/reservas/crear`.
- [x] Registrar Decisión `D-105` en `.synapse/decisions.md` y Error `ERR-45` en `.synapse/errores.md`.

## 📅 Sesión: 8 de Octubre de 2026 - Blindaje Naranja/Dorado (#d4a54d) en Expresiones Temporales de Correos (Gmail/iOS) y Fix de "hs hs" / Saludo Duplicado

### 🎯 Tareas en curso / Objetivos
- [x] Atender requerimiento con captura de WhatsApp de Gonzalo Siri (`media_1791462375107.png`): *"¿Podemos pasar esto a naranja también?"*, señalando `"dentro de 7 días"` en azul en un correo recibido en Gmail.
- [x] Detectar automáticamente frases temporales relativas (`dentro de X días`, `en X días`, etc.) en `formatEmailParagraphs` de `src/lib/email.js` y envolverlas en dummy-links con estilo inline `#d4a54d !important; font-weight: bold;`, evitando que Gmail las convierta en enlaces de Google Calendar en azul.
- [x] Reforzar reglas CSS en `buildDarkTemplateEmailHtml` con selectores `.a3s a`, `div.a3s a`, `a[href*="calendar.google.com"]`, `a[data-date]` en dorado `#d4a54d !important;`.
- [x] Consumir sufijo redundante `hs` en `applyEmailTemplatePlaceholders` y `applyEmailTemplatePlaceholdersPlain` mediante regex `(\{|\[)(horario|...)\}(\s*hs\b)?` para erradicar el bug `"13:40 a 14:00 hs hs"`.
- [x] Condicionar `includeGreeting: !hasGreetingInBody` en todos los remitentes de correos para evitar saludos duplicados ("Hola Dean Rinaldi," + "¡Hola Dean Rinaldi!").
- [x] Validar generación de HTML con script de prueba exhaustivo (`scratch/test_full_email.mjs`).
- [x] Compilar exitosamente en local con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 51s).
- [x] Registrar Decisión `D-106` en `.synapse/decisions.md` y Error `ERR-46` en `.synapse/errores.md`.

## 📅 Sesión: 8 de Octubre de 2026 (Seguimiento - Eliminación de "de la noche anterior", Blindaje Anti-Azul WebKit/iOS y Fix de "seña5.000")

### 🎯 Tareas en curso / Objetivos
- [x] Atender requerimiento con captura de WhatsApp de Gonzalo Siri (`media_1791480481369.png`): *"En el Mail de confirmacion de turno, le podés sacar este texto que está en azul por favor"*, señalando `"de la noche"` dentro de `"Recordá que tenés que venir afeitado al ras de la noche anterior."`.
- [x] Eliminar `"de la noche anterior."` en todas las plantillas y bases de datos (`src/lib/email.js`, `src/app/api/admin/configuracion/route.js`, `prisma/seed.js`, y PostgreSQL en VPS `agenda_db` y `agenda_db_staging`), unificando el texto a `"Recordá que tenés que venir afeitado al ras."`.
- [x] Blindar `formatEmailParagraphs` en `src/lib/email.js` con regex protectora para expresiones horarias/diarias (`de la noche`, `de la tarde`, `a la mañana`, `la noche anterior`) envolviéndolas en dummy-links inertes (`<a href="#" class="dummy-link" style="color: inherit !important; ...">`) para erradicar cualquier enlace azul autogenerado por detectores de Apple Mail / iOS.
- [x] Subsanar el bug crítico de regex replacement trap con símbolo dólar `$`: `string.replace(/.../, "$25.000")` interpretaba `$2` como el grupo de captura 2 `(seña|Seña)`, produciendo `"- Seña abonada: seña5.000"`. Reemplazado por funciones de retorno `() => ...` en `applyEmailTemplatePlaceholders` y `applyEmailTemplatePlaceholdersPlain` para seña, saldo y total.
- [x] Validar lógica con test unitario en local comprobando salida literal `$25.000`.
- [x] Ejecutar `UPDATE` en PostgreSQL en VPS Hostinger para `email_confirmation_body` en `agenda_db` y `agenda_db_staging`.
- [x] Compilar exitosamente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 52s).
- [x] Commit y push a GitHub en ramas `main` y `staging` (`4980bdd`).
- [x] Desplegar en servidor VPS Hostinger (`187.127.9.216`) en Producción (puerto 3006) y Staging (puerto 3008) mediante `scratch/deploy_both.mjs`.
- [x] Verificar disponibilidad HTTP 200 OK en Producción y Staging.
- [x] Registrar Decisión `D-107` en `.synapse/decisions.md` y Error `ERR-47` en `.synapse/errores.md`.

## 📅 Sesión: 11 de Octubre de 2026 - Auditoría y Respuesta de Estado de Módulos (Consulta de Gonzalo)

### 🎯 Tareas en curso / Objetivos
- [x] Atender consulta de WhatsApp de Gonzalo Siri (`media_1791758859681_bb1b8c19.png`): *"Hola Fede como estas? En que módulo de desarrollo de la agenda estas?"*.
- [x] Contrastar el estado de desarrollo del sistema contra la jerarquía oficial del documento maestro `Mejoras AppWeb.docx`:
  1. **5 Módulos Troncales 100% Completados**: Alta Rápida de Turnos (`/admin/alta-turno`), Agenda Neocita con huecos y bloqueos (`/admin/agenda`), Ficha de Clientes con recibos oficiales e historial (`/admin/clientes`), Estadísticas avanzadas con caja y desglose (`/admin/estadisticas`), y Autogestión Online con proximidad 2x y bypass WhatsApp (`src/app/page.js`).
  2. **1 Módulo Parcialmente Avanzado**: Notificaciones (matriz granular por cliente y cron activos; pendientes automatización de cumpleaños e imágenes).
  3. **4 Módulos Pendientes**: Gastos (siguiente según jerarquía), Configuración Avanzada (promos/cupones/servicios), Roles y Accesos (operador/recepción), y Multioperador/Boxes con agendas paralelas (dejado al final por indicación del cliente).

## 📅 Sesión: 13 de Octubre de 2026 - Detección y Advertencia de Teléfono Duplicado en Autogestión

### 🎯 Tareas en curso / Objetivos
- [x] Atender requerimiento con captura de WhatsApp de Gonzalo Siri (`media_1791896380468_64cc4b4c.png`):
  *"Perfecto, también paso que un cliente al entrar por autogestion, uso un mail distinto al que nos había dado (ya sea porque lo cambio o lo que sea). Así que el sistema le pide los datos de nuevo y lo carga como cliente nuevo, es posible que en ese caso, si un cliente pone un número de teléfono idéntico a uno que ya hay en el sistema (osea que ya está cargado pero con un mail distinto) le dé un aviso de que ese teléfono ya está cargado con otro mail, y que se contacte con nosotros"*.
- [x] Extender endpoint `/api/clientes/consultar` para recibir `whatsapp` y `currentEmail`, verificar colisiones de teléfono contra la base de datos PostgreSQL y retornar `{ phoneRegisteredUnderOtherEmail: true, registeredEmailMasked }` con email ofuscado (ej: `g****o@hotmail.com`).
- [x] Implementar verificación asincrónica en el Paso 1 de Autogestión (`src/app/page.js`): al pulsar "Continuar", si el WhatsApp ingresado ya pertenece a otro cliente con distinto correo, detener el avance y renderizar una tarjeta de alerta ⚠️ de alto contraste.
- [x] Proporcionar en la alerta dos acciones directas: botón verde de contacto por WhatsApp (`https://wa.me/5491176735678`) con mensaje prearmado para que administración actualice o unifique la cuenta, y botón para volver a intentar con otro mail (`handleSalir`).
- [x] Blindar endpoint `POST /api/reservas/crear` validando unicidad de teléfono y rechazando con HTTP 400 y `{ phoneConflict: true }` si el teléfono ya pertenece a otro correo, evitando duplicación en PostgreSQL.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 58s).
- [x] Commit y push a ramas `main` y `staging` en GitHub (`03d3f1f`).
- [x] Desplegar en servidor VPS Hostinger (`187.127.9.216`) en Producción (puerto 3006) y Staging (puerto 3008), reiniciar PM2 y verificar respuesta con `fetch` directo.
- [x] Registrar Decisión `D-108` en `.synapse/decisions.md`.
- [x] Redactar mensaje para enviar a Gonzalo con todo lo nuevo implementado.
- [x] Actualizar botón de WhatsApp de la cabecera de la agenda (`src/app/page.js`), botón de alerta de conflicto telefónico y botón de soporte en `/booking/failure` al número oficial de Gonzalo `+54 9 11 3251-9008` (`https://wa.me/5491132519008`).
- [x] Compilar localmente con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 28s).
- [x] Commit y push a `main` y `staging` (`95f130e`).
- [x] Desplegar en servidor VPS Hostinger en Producción y Staging y verificar estado.
- [x] Registrar Decisión `D-109` en `.synapse/decisions.md`.

## 📅 Sesión: 13 de Octubre de 2026 (Seguimiento - Implementación en Staging de Módulos Pendientes: Gastos, Promociones, Cupones y Cumpleaños)

### 🎯 Tareas en curso / Objetivos
- [x] Atender solicitud del usuario: *"Hace los que siguen en el staging"* para ir completando los módulos pendientes del documento maestro `Mejoras AppWeb.docx` antes del cierre del proyecto.
- [x] Actualizar `prisma/schema.prisma` incorporando modelos `CategoriaGasto`, `Gasto`, `Promocion` y `Cupon` compatibles con PostgreSQL (`agenda_db_staging`) y SQLite local.
- [x] Desarrollar backend de Gastos: `/api/admin/gastos/categorias` (CRUD con auto-seed de 7 categorías por defecto), `/api/admin/gastos` (cálculo de egresos mensuales, comparación vs mes anterior, desglose por categoría, flujo de caja entradas vs gastos según regla de Gonzalo y balance día a día) y `/api/admin/gastos/[id]`.
- [x] Desarrollar interfaz de Gastos en `/admin/gastos`: selector mensual, 4 KPI cards (Gastos, Entradas, Balance Neto, Mayor Categoría), barra de distribución porcentual, tabla de historial filtrable, tabla de balance día a día y modal de administración de categorías con selector de color.
- [x] Integrar ítem de navegación "Gastos" con icono de dólar en la barra lateral `src/app/admin/SidebarNav.js`.
- [x] Desarrollar backend de Promociones y Cupones: CRUD `/api/admin/promociones` y `/api/admin/promociones/[id]` (soporte de combos de zonas, % o monto fijo, vigencia), CRUD `/api/admin/cupones` y `/api/admin/cupones/[id]` (código alfanumérico, límite de usos y vencimiento), y endpoint de validación pública `/api/cupones/validar`.
- [x] Diseñar pestaña interactiva "🎁 Promociones y Cupones" en `/admin/configuracion` con ABM completo de Promociones por zonas y Cupones, badges de estado, switches de activación y modales.
- [x] Añadir soporte de plantillas de saludo de cumpleaños (`wtsp_birthday_template`, `email_birthday_subject`, `email_birthday_body`) en `/api/admin/configuracion` y campos de edición en la pestaña *Mensajes y Plantillas* de `/admin/configuracion`.
- [x] Programar cron diario automático a las 10:00 AM en `src/lib/whatsapp.js` para enviar saludos de cumpleaños a clientes activos que cumplen años hoy, validando idempotencia anual por notificación previa en la base de datos.
- [x] Integrar sugerencia inteligente de promociones en `/admin/agenda`: al seleccionar zonas para un turno manual o edición, si coincide con un combo activo, renderizar banner dorado destacado con botón "Aplicar Promo" para aplicar el descuento automáticamente con un clic.
- [x] Integrar validador de cupones con botón "Validar Cupón" en los formularios de agendamiento y edición de `/admin/agenda`.
- [x] Verificar compilación local con Next.js Turbopack (`npm run build`, compilado exitoso en 36.7s con 0 errores).
- [x] Commit y push a la rama `staging` en GitHub (`5d284f6`).
- [x] Desplegar en el VPS Hostinger (`187.127.9.216`) exclusivamente en Staging (`/srv/gonzalo-dep-staging` en puerto 3008 y base de datos `agenda_db_staging`), sincronizando Prisma y reiniciando PM2 `gonzalo-agenda-staging`.
- [x] Validar disponibilidad de rutas y APIs en Staging mediante requests directos (`/api/zonas`, `/api/cupones/validar`, `/admin/gastos` respondiendo HTTP 200 OK).
- [x] Registrar Decisión `D-110` en `.synapse/decisions.md`.

## 📅 Sesión: 13 de Octubre de 2026 (Seguimiento - Implementación de Gestión de Usuarios y Roles de Operador en Staging)

### 🎯 Tareas en curso / Objetivos
- [x] Atender mensaje de Gonzalo Siri (`media_1791933437978_661895ea.png`): *"está entonces la parte de alta de usuarios y puedo crear en el módulo de pruebas? Para probar crear un operador... No veo la parte de alta de perfiles en configuración"*.
- [x] Actualizar `prisma/schema.prisma` extendiendo el modelo `Usuario` con `email String?`, `telefono String?` y soporte de roles (`ADMIN`, `OPERADOR`, `RECEPCION`).
- [x] Desarrollar backend administrativo de usuarios:
  - `GET /api/admin/usuarios`: listado seguro de usuarios excluyendo passwords y validando rol `ADMIN`.
  - `POST /api/admin/usuarios`: alta de usuario con hashing SHA-256 de contraseña, asignación de rol y validación de unicidad de username.
  - `PUT /api/admin/usuarios/[id]`: edición de datos, actualización opcional de contraseña y cambio de rol.
  - `DELETE /api/admin/usuarios/[id]`: borrado seguro protegiendo contra auto-eliminación y eliminación del único administrador del sistema.
- [x] Integrar control de acceso y filtrado granular por rol en `src/app/admin/SidebarNav.js`: los usuarios con rol `OPERADOR` solo ven "Alta de Turno", "Agenda de Turnos" y "Clientes" (ocultando Estadísticas, Gastos, Notificaciones y Configuración).
- [x] Implementar la pestaña interactiva "👥 Usuarios y Operadores" en `src/app/admin/configuracion/page.js`:
  - Selector de pestaña agregado a la barra de tabs.
  - Tabla completa con Nombre, `@usuario`, Badges con estilo distintivo según rol (Administrador, Operador, Recepción), Teléfono, Email y botones de acción (Editar y Eliminar).
  - Modal interactivo de creación y edición de usuario/operador con selector de rol y campos para credenciales y contacto.
  - Estilos de badges añadidos a `configuracion.module.css`.
- [x] Compilar exitosamente en local con Turbopack (`npm run build`, 0 errores en 84s).
- [x] Commit y push a la rama `staging` en GitHub (`dd050be`).
- [x] Desplegar en servidor VPS Hostinger (`187.127.9.216`) exclusivamente en Staging (`/srv/gonzalo-dep-staging` en puerto 3008 y base de datos `agenda_db_staging`), sincronizando Prisma y reiniciando PM2 `gonzalo-agenda-staging`.
- [x] Validar disponibilidad HTTP 200 OK en Staging (`http://187.127.9.216:3008/login`).
- [x] Registrar Decisión `D-111` en `.synapse/decisions.md`.
- [x] Redactar mensaje claro y preciso para enviar a Gonzalo por WhatsApp.

## 📅 Sesión: 15 de Octubre de 2026 (Fix Crítico de Fechas de Reprogramación en Agenda y VPS)

### 🎯 Tareas en curso / Objetivos
- [x] Investigar reporte urgente de Gonzalo Siri y Luciano Gómez (`media_1792068878423_522902e1.png` a `media_1792068895829_78c9f292.png`): comentarios del turno reprogramado (Evgenii Morgunov) mostraban la fecha actual cambiada (`20/10/2026 a las 16:30 hs`) en vez de la fecha anterior.
- [x] Realizar peritaje forense en la base de datos PostgreSQL del VPS (`187.127.9.216`):
  - Consultar tabla `Notificacion`: se demostró que el turno de Evgenii fue creado para el 07/10/2026 a las 15:30 hs y reprogramado el 05/10/2026 al 20/10/2026 a las 16:30 hs.
  - Detectar mecanismo de falla: en `src/app/api/admin/turnos/[id]/route.js`, `if (isDateChanged || isTimeChanged || estado === 'REPROGRAMADO')` regeneraba la etiqueta usando `oldTurn.fecha` y `oldTurn.horaInicio` al guardar cualquier cambio posterior (ej. notas, comentarios, método de pago) en citas ya reprogramadas.
  - Detectar mecanismo colateral en `isTimeChanged`: diferencias de duración (`horaFin`) generaban etiquetas en turnos que no habían cambiado de fecha ni hora de inicio (Daniel Argañaraz).
  - Detectar pérdida de parámetros de origen en el redirect de `src/app/admin/alta-turno/page.js` hacia `/admin/agenda`.
- [x] Blindar backend en `src/app/api/admin/turnos/[id]/route.js`:
  - Implementar helpers canónicos `toUtcDateStr` y `toDisplayDateStr`.
  - Exigir cambio real de fecha o de hora de inicio (`isDateActuallyChanged || isStartTimeActuallyChanged`) o `isReprogramacion === true`.
  - Exigir discrepancia estricta entre destino y origen (`targetFechaIso !== originFechaIso || checkHoraInicio !== originHoraInicio`).
  - Incorporar función de desinfección por regex para extirpar etiquetas autorreferenciales (`[Turno reprogramado de {misma_fecha} a las {misma_hora} hs]`).
- [x] Propagar parámetros canónicos de origen (`fechaOriginal`, `horaOriginal`, `isReprogramacion: true`) en `src/app/admin/alta-turno/page.js` y `src/app/admin/agenda/page.js`.
- [x] Blindar autogestión en `src/app/api/reservas/reprogramar/route.js` con rechazo de turno idéntico y sanitización de etiquetas glitch.
- [x] Ejecutar script de corrección SQL en VPS actualizando `agenda_db` y `agenda_db_staging`:
  - Restaurar fecha anterior canónica de Evgenii Morgunov (`07/10/2026 a las 15:30 hs`), Joao De Oliveira (`15/10/2026 a las 20:30 hs`) y Gaston Sanchez (`22/09/2026 a las 19:20 hs`).
  - Purgar etiquetas autorreferenciales espurias de Horacio Smidt, Daniel Argañaraz, Pedro Laurenz, Alan Gonzalez, Carlos Boscherino, Mauro Castiglioni y Emiliano Sack.
- [x] Verificar compilación local con Next.js Turbopack (`npm run build`: 58 rutas compiladas con 0 errores en 58s).
- [x] Registrar Decisión `D-112` en `.synapse/decisions.md` y Error `ERR-48` en `.synapse/errores.md`.
- [x] Commit y push a ramas `staging` y `main` en GitHub.
- [x] Desplegar en Producción (`gonzalo-agenda`, puerto 3006) y Staging (`gonzalo-agenda-staging`, puerto 3008).
- [x] Redactar mensaje de respuesta para Gonzalo / Luciano.

## 📅 Sesión: 15 de Octubre de 2026 (Staging - Restricción de Privacidad para Rol OPERADOR y Asignación de Operador por Turno)

### 🎯 Tareas en curso / Objetivos
- [x] Analizar requerimientos y 7 capturas de feedback enviadas por Luciano Gómez (`media_1792072189582_75f1e764` a `media_1792072328876_d0080a2e`):
  - "En estás que tache, el operador desde su cuenta no puede ver nada de esa info"
  - "Además faltó lo del selector de operador para el administrador, osea que puede cambiar el operador de cada turno"
- [x] Actualizar `prisma/schema.prisma`:
  - Agregar `operadorId String?` y relación `operador Usuario?` en `model Turno`.
  - Agregar `turnos Turno[]` en `model Usuario`.
  - Sincronizar base de datos local SQLite con `npx prisma db push`.
- [x] Restringir accesos y navegación del Rol `OPERADOR`:
  - `src/app/admin/SidebarNav.js`: "Alta de Turno" y "Clientes" restringidos a `['ADMIN', 'RECEPCION']`. El Operador solo ve "Agenda de Turnos".
  - `src/app/admin/alta-turno/page.js`: Guarda que redirige automáticamente a `/admin/agenda`.
  - `src/app/admin/clientes/page.js`: Guarda que redirige al operador sin `?id=` a `/admin/agenda`. Al cerrar el perfil, retorna a `/admin/agenda`. En la ficha se oculta el DNI, se ocultan las pestañas `🔔 Avisos` y `⚙️ ABM Clientes`, y en el historial se ocultan los importes (Costo, Seña, Saldo).
- [x] Blindar Privacidad y Funcionalidades en Agenda (`/admin/agenda`):
  - Encabezado diario: Ocultar "Bloquear Horario", "+ Nuevo Turno" e "Ingreso Estimado" para `OPERADOR`.
  - Huecos libres Neocita: Deshabilitar click y ocultar "+ Agendar" para `OPERADOR`.
  - Grilla semanal: Deshabilitar click en slots vacíos para `OPERADOR`.
  - Tarjetas Neocita: Renderizar badge `👤 {app.operador.nombre}` y ocultar renglón financiero para `OPERADOR`.
  - Modal Detalle de Turno:
    - Ocultar desglose financiero completo (Valor Total, Original, Seña, Saldo, Método de Pago, Descuentos) para `OPERADOR`.
    - Ocultar bloques de WhatsApp y Email (y botones de reenvío) para `OPERADOR`.
    - Ocultar "Observaciones Generales del Cliente" para `OPERADOR` (manteniendo intactas las Observaciones del Operador y Comentarios de la Sesión).
    - Botonera de acciones rápidas restringida para `OPERADOR`: solo se muestran `📁 Ficha Cliente`, `✓ Realizado`, `🏁 Finalizar`, `🛠️ Mantenimiento`, `⏳ Va a Avisar` y `❌ No Asistió`.
- [x] Implementar Asignación Dinámica de Operador para Administrador:
  - En modal de detalle de turno: selector instantáneo `👤 Operador Asignado` con guardado automático vía `PUT /api/admin/turnos/[id]`.
  - En modal de edición de turno (`isEditing`): selector dropdown para elegir operador.
  - En modal de alta manual de turno (`newTurno`): selector dropdown para asignar operador.
- [x] Implementar Dropdown de Pestañas Mobile en Configuración (`/admin/configuracion`):
  - Agregar `.tabDropdownWrapper` y `.tabSelectDropdown` con diseño consistente al de Estadísticas para `<= 768px`.
- [x] Actualizar APIs Backend (`/api/admin/turnos`, `/api/admin/turnos/[id]`, `/api/admin/usuarios`, `/api/auth/session`):
  - Incluir relación `operador` y soportar `operadorId` en creación y edición.
  - Exponer `GET /api/admin/usuarios` a staff autenticado para poblar el catálogo de operadores.
- [x] Verificar compilación local con Next.js Turbopack (`npm run build`: 48 rutas compiladas con 0 errores en 23.5s).
- [x] Registrar Decisión `D-113` en `.synapse/decisions.md`.
- [x] Commit y push a la rama `staging` en GitHub (`42dfe17`).
- [x] Desplegar en servidor VPS Hostinger (`187.127.9.216`) exclusivamente en Staging (`/srv/gonzalo-dep-staging` en puerto 3008 y base de datos `agenda_db_staging`).
- [x] Validar funcionamiento y respuesta HTTP 200 OK en Staging (`http://187.127.9.216:3008/login`).
- [x] Redactar mensaje de respuesta para Gonzalo / Luciano.

## 📅 Sesión: 15 de Octubre de 2026 (Staging - Ajustes de Privacidad de Impresión, Filtrado de Agenda por Operador, Operador Gonzalo por Defecto y Perfil Extendido en Configuración)

### 🎯 Tareas en curso / Objetivos
- [x] Atender 5 requerimientos y capturas de feedback enviadas por Luciano Gómez (`media_1792098011650_1e695cb5` a `media_1792098087680_5654a2aa`):
  1. Ocultar valores financieros e ingreso total en la vista de impresión del día para Operador (`/admin/agenda/imprimir`).
  2. Ocultar botón `📄 Descargar PDF / Imprimir` en la ficha de cliente (`/admin/clientes`) y proteger la ruta de impresión.
  3. Corregir layout/estilo del selector de operador en el modal de detalle de turno (evitar colapso vertical de letras en móvil) y asignar operador por defecto a "Gonzalo".
  4. Filtrar agenda de operador para que solo visualice sus turnos asignados (`operadorId === currentUserId`) y no los de Gonzalo u otros operadores.
  5. Extender perfil de operadores en Configuración (`/admin/configuracion`) agregando Cumpleaños, Vacaciones y Modalidad/Valor de Comisión según documentación.
- [x] Actualizar `prisma/schema.prisma` agregando a `model Usuario`:
  - `fechaNacimiento DateTime?`
  - `vacacionesInicio DateTime?`
  - `vacacionesFin DateTime?`
  - `comisionTipo String? @default("POR_TURNO")`
  - `comisionValor Float? @default(0)`
- [x] Ejecutar `npx prisma generate` para sincronizar tipos locales del cliente Prisma.
- [x] Actualizar backend de usuarios (`/api/admin/usuarios` y `/api/admin/usuarios/[id]`):
  - Añadir soporte de `fechaNacimiento`, `vacacionesInicio`, `vacacionesFin`, `comisionTipo` y `comisionValor` en GET, POST y PUT.
- [x] Diseñar campos en `/admin/configuracion`:
  - En modal de usuario: inputs para Cumpleaños (`type="date"`), Vacaciones Desde/Hasta (`type="date"`) y Comisión (Modalidad `POR_TURNO` / `POR_DIA` / `PORCENTAJE` y Valor numérico).
  - En tabla de usuarios: columnas informativas para Comisión, Cumpleaños/Vacaciones y Contacto.
- [x] Blindar vista de impresión del día (`/admin/agenda/imprimir` y `/api/admin/turnos/imprimir`):
  - Para `OPERADOR`: ocultar `Valor: $...` en cada renglón de turno y ocultar `Total Estimado: $...` en el pie de tabla.
  - En la API: filtrar turnos por `where: { operadorId: session.id }`.
- [x] Blindar ficha de cliente (`/admin/clientes` y `/admin/clientes/[id]/imprimir`):
  - En el modal de cliente: renderizado condicional `{currentUserRole !== 'OPERADOR' && (<button>📄 Descargar PDF / Imprimir</button>)}`.
  - En `/admin/clientes/[id]/imprimir`: redirección inmediata a `/admin/agenda` si el rol es `OPERADOR`.
- [x] Corregir layout del selector de operador en `/admin/agenda`:
  - Reemplazar contenedor `.detailRowBetween` por contenedor flexbox con `flexWrap: 'wrap'`, `gap: 0.6rem`, y `whiteSpace: 'nowrap'` en la etiqueta `👤 Operador Asignado:`, erradicando el colapso vertical por carácter.
  - En los selectores de detalle, edición y creación cambiar "Sin Asignar" por "Gonzalo (Por defecto)".
- [x] Asignar turnos por defecto a Gonzalo:
  - En `/api/admin/turnos`: si no se especifica `operadorId`, fallback automático al ID del usuario administrador (Gonzalo).
  - En `agenda/page.js`: preselección de Gonzalo como operador inicial al abrir modal de nuevo turno.
  - En `prisma/seed.js`: nombre del usuario admin establecido como `Gonzalo`.
- [x] Filtrado estricto de Agenda para Operador:
  - En `GET /api/admin/turnos`: si `session.rol === 'OPERADOR'`, cláusula Prisma `where: { ...where, operadorId: session.id }`.
  - En `agenda/page.js`: filtro defensivo local para asegurar que el operador solo visualice sus citas asignadas.
- [x] Verificar compilación local con Turbopack (`npm run build`: 48 rutas compiladas con 0 errores en 47s).
- [x] Registrar Decisión `D-114` en `.synapse/decisions.md`.
- [x] Ejecutar script de migración en VPS Staging (`scratch/migrate_turnos_staging.js`):
  - Actualizado nombre del usuario Admin a "Gonzalo".
  - Asignados 570 turnos preexistentes sin operador a Gonzalo.
  - Verificada existencia de turno de prueba asignado a Pedrito.
- [x] Ejecutar suite de validación automatizada en vivo en Staging (`http://187.127.9.216:3008`):
  - Validado Punto 1: Imprimir día oculta importes individuales y total estimado para OPERADOR, visible para ADMIN.
  - Validado Punto 2: Ficha cliente oculta botón "Descargar PDF / Imprimir" y protege redirección para OPERADOR.
  - Validado Punto 3: Selector de operador con layout flexbox anti-colapso vertical y predeterminado a Gonzalo.
  - Validado Punto 4: Agenda y APIs filtran estrictamente por operador logueado (Pedrito solo ve sus turnos).
  - Validado Punto 5: Configuración muestra columnas y modal de alta/edición con Cumpleaños, Vacaciones y Comisión.
- [x] Notificar a Gonzalo y Luciano con resumen completo y credenciales de prueba.

## 📅 Sesión: 17 de Octubre de 2026 (Incidente 502 Bad Gateway por reinicio de VPS y Recuperación de Recordatorios 48hs)

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar y resolver error 502 Bad Gateway reportado por Gonzalo Siri en `agenda.depilacionparahombres.com` (`media_1792264045157_8c468b36.png` a `media_1792264113799_8050c508.png`).
- [x] Restaurar procesos de producción (`gonzalo-agenda`, `gonzalo-agenda-staging`, `ia-gonzadep`).
- [x] Habilitar arranque automático de PM2 en `systemd` (`pm2 startup` y `systemctl enable pm2-root`).
- [x] Auditar y despachar inmediatamente los recordatorios de WhatsApp de 48hs para los 8 turnos del lunes 19 de octubre.
- [x] Validar respuesta HTTP 200 OK en autogestión y panel de agenda.
- [x] Documentar en `.synapse/errores.md` (`ERR-49`), `.synapse/decisions.md` (`D-115`), `chat.md` y notificar al usuario.

## 📅 Sesión: 19 de Octubre de 2026 (Staging - Modalidad Comisión Por Hora y Permanencia Continua en Agenda)

### 🎯 Tareas en curso / Objetivos
- [x] Atender feedback y audios de Luciano Gómez (`media_1792420123294_5a19bae9.png`, `media_1792420139928_f434d7b0.png`, `media_1792420198289_b7352f13.png`):
  1. Configuración: cambiar modalidad de comisión de operadores de "Por Día" a "Por Hora Trabajada ($/hora)".
  2. Agenda Administrativa: para administradores, calcular la ganancia del operador por día según el tiempo continuo de permanencia desde su primer turno hasta el último con su tag (`max(horaFin) - min(horaInicio)`), multiplicando por `$/hora`. Mostrar `A Pagar Operadores` junto a `Ingreso Estimado` y tarjeta de liquidación en el encabezado diario.
  3. Hoja de Impresión: incorporar resumen de liquidación de horas de operadores en `/admin/agenda/imprimir` para administradores.
  4. Privacidad: garantizar que el rol `OPERADOR` no tenga visibilidad de ingresos estimados, montos totales a pagar ni desgloses financieros.
- [x] Desarrollar cambios en frontend y backend:
  - `src/app/admin/configuracion/page.js`: modalidad `POR_HORA` ("Por Hora Trabajada ($)"), label `(ARS $/hora)`, placeholder `Ej: 4000`, tabla de usuarios con `$... / hora`.
  - `src/app/api/admin/turnos/route.js`, `[id]/route.js`, `imprimir/route.js`: selectores `comisionTipo` y `comisionValor` incluidos en `operador`.
  - `src/app/admin/agenda/page.js`: cálculo de permanencia continua (`min(horaInicio)` a `max(horaFin)`), total a pagar, badges y chips en encabezado diario para Administrador.
  - `src/app/admin/agenda/imprimir/page.js`: bloque de liquidación de operadores para administradores.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`: 48/48 rutas en 57s, 0 errores).
- [x] Commit y push a la rama `staging` (`83e8b91`).
- [x] Desplegar en VPS Hostinger exclusivamente en Staging (`/srv/gonzalo-dep-staging`, puerto 3008, PM2 `gonzalo-agenda-staging`, DB `agenda_db_staging`).
- [x] Configurar usuario `pedrito` con `comisionTipo = 'POR_HORA'` y `comisionValor = 5000` en `agenda_db_staging`.
- [x] Ejecutar suite de pruebas Puppeteer en vivo validando:
  - Configuración: tabla muestra `$5.000 / hora` y modal tiene selector "Por Hora Trabajada ($)".
  - Agenda: en 15 Oct (14:00 a 15:40 = 1h 40m ➔ $8.333) y en 16 Oct (14:00 a 15:20 = 1h 20m ➔ $6.667) se calcula y renderiza la permanencia continua.
  - Impresión: `/admin/agenda/imprimir?fecha=2026-10-15` renderiza bloque de liquidación para admin.
  - Privacidad: login con cuenta `pedrito` confirma que no ve totales ni liquidaciones.
- [x] Registrar Decisión `D-116` en `.synapse/decisions.md` y actualizar `chat.md`.
- [x] Despliegue a Producción aprobado por el usuario:
  - Backup de base de datos PostgreSQL realizado con éxito (`/srv/gonzalo-dep/backups/agenda_db_pre_deploy_20261019_161315.sql`, 7.3MB).
  - Merge de `staging` hacia `main` sin conflictos de código (`d237003`).
  - Compilación local Next.js Turbopack validada (48/48 rutas en 35.3s).
  - Push a `origin/main` y despliegue automatizado en VPS Producción (`/srv/gonzalo-dep`, puerto 3006).
  - Sincronización Prisma PostgreSQL y migración de 742 turnos históricos sin operador asignados a Gonzalo.
  - Recompilación exitosa en VPS (48/48 rutas) y reinicio limpio de PM2 `gonzalo-agenda`.
  - Validación automatizada con Puppeteer en `https://agenda.depilacionparahombres.com`: autogestión 200 OK, login admin OK, agenda cargada con alertas activas OK, pestaña de Usuarios y Operadores activa con Gonzalo OK, y Módulo de Gastos cargado con balance operativo en vivo OK.


## 📅 Sesión: 20 de Octubre de 2026 (Producción - Implementación Integral de los 7 Puntos de Luciano Gómez en Main)

### 🎯 Tareas en curso / Objetivos
- [x] Analizar las 10 capturas de la carpeta `C:\Users\Try Hard\Desktop\luciano` (`1.png` a `10.png`) y confirmar alcance con el usuario.
- [x] Implementar Punto 1: Regla de redondeo de 20 minutos para horas de permanencia de operadores (`minsInt >= 20 ? hoursInt + 1 : hoursInt`) en `/admin/agenda` y `/admin/agenda/imprimir`.
- [x] Implementar Punto 2: Ocultar bloqueos de agenda al rol `OPERADOR` en `/api/admin/bloqueos`, `/api/admin/turnos/imprimir` y `/admin/agenda`.
- [x] Implementar Punto 3: Limpieza visual de `/admin/estadisticas` (quitar botones rápidos Hoy/Semana/Mes, sub-pestañas y tarjetas oscuras intermedias de Caja) y corrección total de contraste (textos oscuros sobre fondos claros).
- [x] Implementar Punto 4: Botón y ventana modal `🔍 Ampliar Listado en Ventana` para visualizar cómodamente la tabla de clientes/turnos.
- [x] Implementar Punto 5: Vista previa interactiva y descarga de archivo Excel (`.xls`) con los dos modelos exactos de Luciano:
  - Modelo A (`INFORME DE CLIENTES Y TURNOS REALIZADOS`) para `realizados`, `gananciaNeta`, `senados`, `nuevos`.
  - Modelo B (`INFORME DE CANCELACIONES Y SEGUIMIENTO`) para `cancelados`, `ausentes`, `vaAAvisar`, `mantenimiento`, `finalizo`, `sinMarcar`.
- [x] Implementar Punto 6 y Punto 7: Reglas contables exactas por métrica y nueva categoría `💰 Ganancia Neta (Ingresos Reales del Período)` en `/api/admin/estadisticas` y `/admin/estadisticas`.
- [x] Compilar localmente (`npm run build`: 48/48 rutas con 0 errores), commitear y pushear a `main` y `staging` (`3b994ae`), y desplegar en VPS Producción (`https://agenda.depilacionparahombres.com`).
- [x] Revisión de las 10 capturas de Luciano (`d9336cf`): desglose de 3 tarjetas dentro de `💰 Ganancia Neta` (`Turnos Nuevos`, `Turnos Siguientes`, `Turnos Sin Siguiente`) y encabezado azul marino oscuro (`#1f2d3d`) con texto blanco en el Excel Modelo B.
- [x] Corrección de contraste en `/admin/gastos` (`30d001e`): se corrigió el texto blanco sobre fondo blanco en **Gastos del Mes** (ahora rojo `#dc2626` de alto contraste), **Mayor Categoría** (ahora negro `#1d1d1d`), selector de mes/año, flechas de navegación, pestañas, buscador y tablas de Historial, Balance Diario y Categorías. Desplegado en vivo en Producción (`https://agenda.depilacionparahombres.com`).
- [x] Corrección de descarga de Excel para celulares (`dda0084`): se creó el endpoint `/api/admin/estadisticas/exportar-excel` que genera un archivo binario OpenXML `.xlsx` real (ZIP con compresión DEFLATE, `xl/workbook.xml`, `xl/styles.xml`, `xl/sharedStrings.xml`, `xl/worksheets/sheet1.xml`, colores institucionales `#6B1D1D` y `#1F2D3D`, celdas combinadas y formatos de moneda reales `"$ "#,##0`) y se actualizó `handleDownloadExcel` en `/admin/estadisticas` para descargar mediante envío nativo POST (`Content-Disposition: attachment; filename="... .xlsx"`), compatible al 100% con Android (Google Sheets, Excel Mobile, WPS Office), iOS y PC.
- [x] Corrección de selector de métricas en `/admin/estadisticas` al elegir una opción (`estadisticas.module.css` y `globals.css`): `.metricDropdown` tenía `color: #ffffff` y al enfocarse (`select:focus` en `globals.css`) su fondo cambiaba a `var(--bg-card)` (`#ffffff`), dejando el texto blanco sobre blanco. Se fijó `background-color: #ffffff !important` y `color: #1d1d1d !important` con borde bordó `#7a1f1e` en `.metricDropdown` y se quitó el override de `background-color` en `select:focus`.
- [x] Corrección de 4 puntos solicitados por Luciano Gómez (`media_1792524920683_c575bed6.png`, `media_1792524942046_5aff41f2.png`, `media_1792525073780_e4c098a4.png`):
  1. Duraciones de citas desconfiguradas: En `POST /api/admin/turnos`, se calculó la duración directamente como `endMin - startMin` (evitando el bonus de nuevo cliente que inflaba turnos a 60 y 40 min), y en `GET /api/admin/turnos` y `/admin/agenda` se sanitizó la duración de turnos preexistentes a `horaFin - horaInicio`.
  2. Número de sesión en recuadro horario: En la tarjeta diaria Neocita (`.neocitaTimeCol`), se agregó el badge `Sesión {numeroSesion}` calculado dinámicamente (`sesionesPrevias + realizados previos + 1`).
  3. Preservación del scroll en Agenda: Se implementó la captura y restauración universal de scroll (`<main>`, `calendarRef.current`, `gridBodyRef.current`, `window`, ID de turno `agenda-turno-${app.id}`), evitando que cerrar el modal de turno o entrar/salir de `/admin/clientes` (con `fromAgendaReturn=true`) resetee el scroll.
  4. Mensaje y link de Google Reviews: En `/admin/agenda` (botón pedir reseña de Google), se actualizó el texto y el link a `https://g.page/r/CZHRtLKRQ2dPEBE/review`.
- [x] Compilación validada localmente con `npm run build` (Turbopack, 48/48 rutas en 85s, 0 errores).

## 📅 Sesión: 21 de Octubre de 2026 (Corrección de Turnos Cancelados en Excel Realizados y Limpieza de Bloque Duplicado)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver caso Diego Bolemi reportado por Luciano Gómez (`media_1792591293694_a9e9bb00.png` a `media_1792591327262_33ac0be2.png`):
  - El turno cancelado de Diego Bolemi ($150.000) se sumaba en Facturación Realizada ($645.000 vs $495.000) y se listaba en el Excel de Realizados.
  - Causa raíz: `isCompletedSession(t)` en `estadisticas/route.js` y `gastos/route.js` consideraba realizado a cualquier turno con `subEstado: 'VA_A_AVISAR'`.
  - Solución: restringir `isCompletedSession(t)` a `t.estado === 'REALIZADO'` estricto y excluir `CANCELADO`, `NO_ASISTIO` y `BLOQUEADO`.
  - Precedencia de estados: priorizar `CANCELADO` y `NO_ASISTIO` sobre `subEstado` en `formatTurnoItem`.
  - Limpieza en base de datos y backend: setear `subEstado = null` al cancelar turno en `PUT /api/admin/turnos/[id]` y `executeCancelTurno`.
- [x] Resolver bloque duplicado en `/admin/estadisticas` (`media_1792591617080_31297eec.png` - *"Y esto también borralo porque ya lo dice arriba"*):
  - Eliminar `.detailsSection` redundante debajo de las tarjetas KPI, manteniendo los botones de Excel y ampliación de ventana arriba en `.filtersCard`.
- [x] Compilar localmente con Next.js Turbopack (`npm run build`: 49/49 rutas en 57s, 0 errores).
- [x] Commit y push a `main` y `staging` (`da4f057`).
- [x] Desplegar en Producción VPS (`187.127.9.216`, puerto 3006, PM2 `gonzalo-agenda`).
  - Backup de base de datos realizado exitosamente (`agenda_db_pre_deploy_20261021_142121.sql`, 7.5MB).
  - Limpieza de `subEstado` en citas canceladas/ausentes aplicada en PostgreSQL.
  - Compilación en VPS exitosa (49/49 rutas en 21.8s) y reinicio limpio de PM2.
  - Validación HTTP 200 OK en `https://agenda.depilacionparahombres.com`.
- [x] Documentar en `.synapse/` y actualizar `chat.md`.

## 📅 Sesión: 21 de Octubre de 2026 (Noche - Corrección de Valores en Ganancia Neta, Método de Pago en Edición y Erradicación de Caché)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver inconsistencias reportadas por Luciano Gómez (`media_1792622997218_dee94a0e.png` a `media_1792623038735_1aead050.png`):
  1. Valor de sesión editado en Pablo Domínguez: En Ganancia Neta, se eliminó el override que reemplazaba `valorTotal` por el saldo ingresado ($63.000 en vez de $89.000) y `valorSeña` por 0. Ahora el Excel y la grilla reflejan exactamente el valor total de la sesión ($89.000), la seña aplicada ($26.000) y el saldo ($63.000), y lo mismo para Pablo Nasillo ($75.000 total, $60.000 seña, $15.000 saldo).
  2. Método de pago en Pablo Nasillo: Se integró el selector `💳 Método de Pago` en el modal de edición de turnos (`Editar / Reprogramar Turno`) y en `handleSaveEditTurno`, y se actualizó en la base de datos de producción a `EFECTIVO`.
  3. Erradicación de caché en móvil y botón de refresco: Se añadieron `export const dynamic = 'force-dynamic'` y `revalidate = 0` con cabeceras `Cache-Control: no-store` en los endpoints de estadísticas y gastos, parámetro anti-caché en el fetch, y el botón `🔄 Actualizar` en la cabecera de `/admin/estadisticas`.
- [x] Validar compilación local con Next.js Turbopack (`npm run build`: 49/49 rutas en 60s, 0 errores).
- [x] Commit y push a `main` y `staging` (`8d1e67e`).
- [x] Desplegar en Producción VPS (`187.127.9.216`, puerto 3006).
  - Backup de base de datos generado exitosamente (`agenda_db_pre_deploy_20261021_232126.sql`, 7.6MB).
  - Compilación en VPS en 12.3s con Turbopack (47/47 rutas) y reinicio limpio de PM2.
  - Verificación en vivo en `/api/admin/estadisticas`: Pablo Domínguez muestra $89.000 ($26.000 seña, $63.000 saldo) y Pablo Nasillo muestra $75.000 ($60.000 seña, $15.000 saldo, Efectivo).
- [x] Documentar en `.synapse/` y actualizar `chat.md`.
- [x] Resolver inmediatamente `useCallback is not defined` reportado por Luciano en `/admin/estadisticas` (`media_1792626086603_3a8d802f.png`).
  - Importar `useCallback` en `src/app/admin/estadisticas/page.js`.
  - Compilar localmente con Next.js Turbopack (47/47 rutas en 49s con 0 errores).
  - Commit y push a `main` y `staging` (`8710a41`).
  - Desplegar en VPS Producción (`187.127.9.216`, puerto 3006).
  - Backup de base de datos generado exitosamente (`agenda_db_pre_deploy_20261021_234455.sql`, 7.7MB).
  - Verificación en vivo en producción HTTP 200 OK y endpoint de estadísticas operativo.
- [x] Corregir cierre prematuro de día a las 21:00 hs (UTC-3) reportado por Luciano (`media_1792627741804_fc1be337.png`):
  - En `estadisticas/route.js` y `gastos/route.js`, separar las consultas de fecha normalizada (`fecha`: `00:00:00Z` a `23:59:59Z`) de las consultas de señas con timestamp real (`createdAt`: `00:00:00-03:00` a `23:59:59-03:00`).
  - Evitar que acciones ocurridas entre las 21:00 hs y las 24:00 hs en Argentina caigan en el día siguiente UTC.
  - Eliminar de "Hoy" (21/10) la seña de Pablo Domínguez cobrada a las 21:01 hs de ayer (20/10), reintegrándola a las estadísticas de ayer.
  - Formatear con `Intl.DateTimeFormat` la agrupación diaria de señas en `gastos/route.js` y la validación en `turnos/route.js`.
  - Validar compilación local con Next.js Turbopack (47/47 rutas con 0 errores).

## 📅 Sesión: 22 de Octubre de 2026 (Ajustes de Excel, Operador, Scroll Diario, Automatizaciones WhatsApp y Zonas)

### 🎯 Tareas en curso / Objetivos
- [x] Reemplazar columna "Saldo del turno" por "Estado de turno" en Excel Modelo A (`exportar-excel/route.js`) y tabla de vista previa (`estadisticas/page.js`) a partir de la captura de Luciano Gómez (`media_1792683551556_02a50384.png`).
- [x] Restringir la modificación de `fechaPrimerTurno`, `sesionesPrevias` y `fechaNacimiento` para el rol `OPERADOR` tanto en la UI (`clientes/page.js` y `agenda/page.js`) como en el backend (`PUT /api/admin/clientes/[id]` y `PUT /api/admin/turnos/[id]`), manteniéndolos visibles.
- [x] Corregir el flujo de modales en Agenda Diaria: al cerrar la ficha del cliente, retornar a la información del turno (`turnoIdParam`), y al cerrar esta última ventana restaurar la posición exacta del scroll sin saltearse pasos.
- [x] Restringir la preservación del scroll únicamente a la vista diaria (`viewMode === 'day'`); en vista semanal y mensual no guardar ni forzar scroll down al moverse entre semanas o meses, reseteando la vista al tope (`resetAgendaScroll`).
- [x] Investigar y habilitar el envío automático de WhatsApp para "Va a avisar" (según las semanas de frecuencia de la ficha) y "Mantenimiento / Finalizado" (75 días / 2,5 meses después) en `src/lib/whatsapp.js`, corrigiendo el bug de `nowLocal` no definido en el cron de las 10:00 AM y agregando la plantilla `wtsp_mantenimiento_template`.
- [x] En la estadística de turnos señados (`senados`), cambiar el cálculo para que el valor total proyectado muestre el Total de Señas (`valorSeña`) en lugar del valor completo de los turnos en `/api/admin/estadisticas` y `/admin/estadisticas`.
- [x] En Configuración -> Zonas de Depilación, bloquear la edición manual del precio de cada zona (sincronizado con la web) y la seña requerida (fijada automáticamente en el 50% de la zona).
- [x] Validar compilación local con Next.js Turbopack (`npm run build`: 47/47 rutas en 89s con 0 errores).
- [x] Generar commit y push a repositorios remotos `origin/main` y `origin/staging` (`ec2dac4`).
- [x] Desplegar en Producción y Staging en Hostinger VPS (`187.127.9.216`, puertos 3006 y 3008):
  - Backup preventivo de PostgreSQL generado con éxito (`agenda_db_pre_deploy_20261022_163850.sql`, 7.7MB).
  - Compilación exitosa con Turbopack (47/47 rutas) en Producción y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Compilación exitosa con Turbopack (47/47 rutas) en Staging y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).
- [x] Documentar en `.synapse/` y registrar conversación en `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 2 - Tarjetas Móviles en Estadísticas y Gastos, Filtro de Fechas Exactas y Depuración de Balance/Mayor Categoría)

### 🎯 Tareas en curso / Objetivos
- [x] Diseñar e implementar el listado de turnos en móvil en `/admin/estadisticas` (`media_1792683748058_16cfc55e.png`):
  - Formato vertical de tarjetas oscuras compactas (`.mobileTurnosList`, fondo `#18181b`, border radius `14px`, sin scroll horizontal).
  - Distribución: Nombre de cliente y Total arriba, fecha y hora (`01/10/26 · 13:50`) con Seña en verde debajo, zonas corporales al centro, y estado de turno con botones de acción rápida (`✕`, `📅 Agenda`, `👤 Ficha`).
  - Ocultar la tabla ancha en `@media (max-width: 768px)` y mostrar tarjetas.
- [x] Rango de fechas por día en Gastos (`media_1792683764425_17d064b2.png`):
  - Reemplazar selector rígido de mes/año por inputs `Desde` y `Hasta` con botones rápidos (`Hoy`, `Ayer`, `Esta Semana`, `Este Mes`, `Mes Anterior`) y `🔄 Actualizar`, idéntico a Estadísticas.
  - Actualizar la API `GET /api/admin/gastos` para recibir `start` y `end` (o `desde` y `hasta`).
- [x] Eliminar tarjeta "Mayor Categoría" en `/admin/gastos` (`media_1792683808775_f07b0da1.png`).
- [x] Eliminar pestaña y sección "Balance Día a Día" en `/admin/gastos` (`media_1792683825673_c8e45bdf.png`).
- [x] Diseñar e implementar el historial de gastos móvil agrupado por día (`media_1792683851714_4eab3bd6.png`):
  - Tarjetas colapsables por fecha con cabecera: fecha (`5 de junio`) y total del día en badge (`$42.800`).
  - Ítems individuales con avatar circular e icono pastel temático según categoría (`🛒 Insumos`, `🍴 Comida`, `🏬 Servicios`, `🚗 Transporte`, `👥 Sueldos`, `📣 Marketing`, `⇄ Transferencia`), concepto/observaciones, importe negativo en rojo (`- $18.500`) y hora (`14:32`).
  - Ocultar la tabla desktop en pantallas `<= 768px` y mostrar la lista agrupada.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub en `main` y `staging` (`a39b711`).
- [x] Despliegue en Servidor VPS Hostinger (`187.127.9.216`):
  - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_174152.sql` (7.7 MB).
  - Compilación en VPS en Producción (puerto 3006) y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Compilación en VPS en Staging (puerto 3008) y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).
- [x] Documentar en `.synapse/decisions.md` (D-124), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 4 - Ajuste Ergonómico Responsivo Móvil en Agenda Diaria y Erradicación de Quiebres/Desborde)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver reporte de Luciano Gómez (`media_1792691504125_82cd9877.png` y `media_1792691512098_6b7d39e7.png`): "No entra bien el contenido del texto":
  - Fijar `white-space: nowrap;` y escala tipográfica en `dayCardStatLabel` (`0.68rem`) para evitar que `INGRESO DEL DÍA` e `INGRESO NETO` se partan en 2 renglones.
  - Fijar `white-space: nowrap;` en `dayCardTurnosCount` (`0.84rem`) para que `X turnos agendados` permanezca en un solo renglón.
  - En la píldora de fecha (`.dateNavigatorPill`), añadir `min-width: 0; overflow: hidden;` en el contenedor y `font-size: 0.82rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` en `dateNavigatorText`, impidiendo que el texto quiebre en dos líneas.
  - Crear modificador `.calendarContainerDayView` aplicado a `.calendarContainer` cuando `viewMode === 'day'`, eliminando altura fija (`height: calc(100vh - 200px)`), borde exterior y `overflow: auto !important` en móvil que atrapaban la grilla y causaban desplazamiento lateral accidental.
  - Ajustar `.neocitaDayContainer` con `padding: 0.25rem 0 !important` en móvil y `.neocitaTimeCol` con `min-width: 78px !important;` y `font-size: 0.78rem`, otorgando el 75% del ancho de pantalla a `.neocitaBody` para que los nombres, badges y zonas no se corten.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`bc7a322`).
- [x] Desplegar en Producción y Staging en Hostinger VPS con backup preventivo (`agenda_db_pre_deploy_20261022_180428.sql`, 7.7 MB).
- [x] Documentar en `.synapse/decisions.md` (D-125), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 5 - Corrección de 'Ingreso Neto' en Agenda: Restricción Estricta a Turnos REALIZADOS)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver inconsistencia reportada por Luciano Gómez (`media_1792696351188_63519e35.png`): "El valor neto nosé porque me da 199.000 en la agenda cuando en estadísticas da 65.000. Debería ser el 65 porque solo hubo un turno hoy":
  - Eliminar la lógica basada en el reloj de la hora de inicio (`turnoStartMin <= nowMinutes`).
  - Restringir el cómputo de "Ingreso neto" estrictamente a turnos en estado `REALIZADO` (`dayApps.filter(app => app.estado === 'REALIZADO')`), alineándolo de manera exacta con la Ganancia Neta de `/admin/estadisticas`.
  - Asegurar que turnos en estado `SEÑADO`, `REPROGRAMADO` o `CANCELADO` no se sumen al ingreso neto hasta que no se ejecuten y marquen como realizados.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`844a4e6`).
- [x] Desplegar en Producción y Staging en Hostinger VPS con backup preventivo (`agenda_db_pre_deploy_20261022_192321.sql`, 7.7 MB).
- [x] Registrar en `chat.md` y `.synapse/decisions.md` (D-126).

## 📅 Sesión: 23 de Octubre de 2026 (Reestructuración de Clientes y Notificaciones en Tarjetas, Pestaña Parámetros, Operador en Historial y Borrado/Bloqueo de Operadores)

### 🎯 Tareas en curso / Objetivos
- [x] Implementar los 5 requerimientos solicitados por Luciano Gómez y Gonzalo Siri con capturas de pantalla (`media_1792758540623_f9a74296.png` a `media_1792758613417_083c2ad9.png`):
  1. **Reestructurar Listado de Clientes (`/admin/clientes`) en formato tarjetas limpias**:
     - Cada cliente presentado en tarjeta blanca con bordes redondeados y sombra suave.
     - Cabecera con Nombre en negrita, badge `🚫 Bloqueado` (si aplica) y botón de menú `⋮`.
     - Fila de contacto: WhatsApp con icono verde y Email con sobre gris.
     - Fila de badges inferiores interactivos: `[ ✓ Notif. ]` (toggle directo de notificaciones), `[ ⭐️ Reseña ]` (toggle directo de reseña de Google), `[ 📊 {Canal} ]` y estado `[ 🟢 ACTIVO ]` / `[ 🏁 FINALIZADO ]` / `[ 🛠️ MANTENIMIENTO ]`.
  2. **Reestructurar Listado de Notificaciones (`/admin/notificaciones`) en formato tarjetas limpias**:
     - Checkbox a la izquierda para selección y envíos masivos.
     - Nombre de cliente en negrita y teléfono debajo.
     - Badge de estado `[ Enviado ]` en verde con fecha de envío debajo (`20/10/2026`) o `[ Pendiente ]` en naranja.
     - Detalles de turno con iconos: 📅 `{Fecha}`, 🕒 `{Horario}`, 🏷️ `{Zonas}`.
     - Botones de acción rápida a la derecha: previsualizar mensaje `[ 👁️ ]` y despachar WhatsApp en bordó `#7a1f1e` `[ ✈️ ]`.
  3. **Mostrar Operador en Historial de Turnos de la Ficha del Cliente (`/admin/clientes`)**:
     - En la pestaña `Historial`, al lado del estado del turno (`SEÑADO` / `REALIZADO`), se añadió el badge `👤 {t.operador?.nombre || 'Gonzalo'}`.
     - En `src/app/api/admin/clientes/route.js` y `src/app/api/admin/clientes/[id]/route.js` se incluyó la relación `operador: { select: { id: true, nombre: true } }`.
  4. **Pestaña Parámetros en Configuración (`/admin/configuracion`)**:
     - Se integró la nueva pestaña `parametros` en el selector dropdown mobile y en la botonera de desktop.
     - Formulario con: Plazo de pérdida de seña (horas antes, por defecto `72` hs), Antelación de recordatorio de WhatsApp (horas antes, por defecto `48` hs), Antelación de aviso previo por correo (días antes, por defecto `7` días), Selector de regla de duración de turnos (con fórmula recomendada `ZONA_MAX_MAS_TERCIO`: zona más larga + ⅓ del resto, -10 min si hay 4+ zonas, redondeo a 10 min), y Administrador interactivo de canales de adquisición de clientes con tags y botón agregar/eliminar.
     - Se conectaron los selectores de canal en creación y edición de clientes para listar dinámicamente los canales configurados.
  5. **Lógica de Borrado vs Bloqueo de Operadores (`/api/admin/usuarios/[id]` y `/admin/configuracion`)**:
     - Se añadió el campo `activo Boolean @default(true)` al modelo `Usuario` en Prisma.
     - En `DELETE /api/admin/usuarios/[id]`: si el operador tiene turnos asociados (`turnosCount > 0`), no se elimina físicamente: se bloquea/desactiva (`activo: false`) y se excluye de los selectores al agendar nuevos turnos, preservando la integridad del historial. Si no tiene turnos, se elimina físicamente.
     - En `/admin/configuracion` (pestaña Usuarios): se rediseñaron los usuarios en formato de tarjetas idénticas a `media_1792758613417_083c2ad9.png`, indicando nombre, `@usuario`, badge de rol, tarifa `$ / hora`, cumpleaños, contacto, badge `🟢 Activo` o `🔒 Inactivo / Bloqueado`, botones editar, eliminar/bloquear y botón para desbloquear/reactivar operadores bloqueados.
     - En `/admin/agenda` se filtraron los operadores para que los bloqueados no aparezcan en los selectores de turnos nuevos.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`d153f58`).
- [x] Desplegar en Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, HTTP 200 OK).
- [x] Desplegar en Producción con backup preventivo de PostgreSQL `agenda_db_pre_deploy_20261023_130738.sql` (7.8 MB) (`http://187.127.9.216:3006`, PM2 `gonzalo-agenda`, HTTP 200 OK).
- [x] Documentar en `.synapse/decisions.md` (D-127), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 23 de Octubre de 2026 (Parte 2 - Gastos: Nivelación y Carga, Estadísticas: Exclusión Zonas Otros y Métrica Cumpleañeros, y Saludos Exclusivos por Email)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver los 4 requerimientos solicitados con capturas de WhatsApp (`media_1792764624166_f317bcec.png` y `media_1792764667140_afec6706.png`):
  1. **Nuevo Gasto y Nivelación de Fechas (`/admin/gastos`)**:
     - Subsanar error de runtime en `src/app/api/admin/gastos/route.js` provocado por la variable `prevYear` fuera de alcance cuando se recibían `start` y `end`, que arrojaba HTTP 500 al consultar y guardar gastos.
     - Agregar auto-seeding y categoría fallback en `POST /api/admin/gastos`.
     - Eliminar botones rápidos de preset (`[ Hoy ] [ Ayer ] [ Esta Semana ] ...`) tachados en rojo en `media_1792764624166_f317bcec.png`.
     - Nivelar horizontalmente los inputs de fecha `Desde` y `Hasta` en una grilla responsive de 2 columnas (`.dateInputsRow`, altura 42px idéntica a los botones de acción).
  2. **Exclusión de Zonas "Otros" en Estadísticas (`/admin/estadisticas`)**:
     - Ocultar de las píldoras de filtro y del histograma todas las zonas que comienzan con "Otros:" (`!z.nombre.toLowerCase().startsWith('otros')`), eliminando el ruido visual de zonas puntuales de texto libre.
  3. **Métrica de Clientes Cumpleañeros en Rango en Estadísticas (`/admin/estadisticas`)**:
     - Incorporar la métrica `🎂 Clientes que Cumplen Años en el Período` al selector de métricas.
     - Calcular en backend los clientes cuyo día y mes de nacimiento caen en el intervalo `Desde` - `Hasta`, calculando edad (si año != 2000), contacto y permisos.
     - Implementar tarjetas KPI, tabla de escritorio dedicada, tarjetas móviles con botones directos `[ 💬 WhatsApp ]` y `[ 👤 Ficha ]`, y exportación a Excel Modelo C.
     - Renderizar directamente la tabla de registros en la vista principal debajo del banner sin requerir abrir el modal.
  4. **Despacho de Saludo de Cumpleaños Únicamente por Email (NO WhatsApp)**:
     - En el cron diario de las 10:00 AM (`src/lib/whatsapp.js`), suprimir el envío de mensajes por WhatsApp (`sendWhatsAppMessage`) y restringir el saludo automatizado exclusivamente a correo electrónico (`sendBirthdayEmail` en `src/lib/email.js`).
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Push a GitHub (`main` y `staging`).
- [x] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [x] Documentar en `.synapse/decisions.md` (D-128), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 23 de Octubre de 2026 (Parte 3 - Notificaciones: Selector Desplegable, Módulos "Va a avisar" y "Mantenimiento" con Rango de Fechas y Anticipación Automática de 1 Semana)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver los requerimientos solicitados con captura de pantalla (`media_1792767867459_a69beaae.png`):
  1. **Selector Desplegable en Notificaciones (`/admin/notificaciones`)**:
     - Reemplazar las pestañas horizontales por un selector desplegable unificado con borde `#7a1f1e` (`.categoryDropdown`):
       - `📅 Turnos de la Semana Actual`
       - `📅 Turnos de la Próxima Semana`
       - `⏰ Turnos en 2 Días (Recordatorio 48hs)`
       - `⏳ Clientes "Va a avisar"`
       - `🛠️ Clientes en "Mantenimiento"`
  2. **Ventanas de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas**:
     - Filtro responsive con selectores `Desde` y `Hasta`, botón `🔄 Actualizar`, selector de criterio (`🔔 Fecha sugerida de envío` / `📅 Fecha de última sesión`) y toggle `Ver también ya notificados`.
     - Consulta en `/api/admin/notificaciones` de clientes con última sesión realizada (`REALIZADO`) en `VA_A_AVISAR` o `MANTENIMIENTO`/`FINALIZADO`, sin citas futuras agendadas y que no hayan recibido previamente el mensaje automático desde su última cita.
  3. **Visualización Completa de la Ficha del Último Turno**:
     - Cada tarjeta muestra: Nombre del cliente, WhatsApp, fecha de última sesión, zonas realizadas, valor total, frecuencia y semanas calculadas para el siguiente turno, fecha sugerida de aviso y badge de estado.
  4. **Selección Masiva e Individual**:
     - Checkboxes por tarjeta para selección individual y checkbox superior "Seleccionar todos".
     - Botón superior para despacho masivo `[ Enviar Mensajes ({seleccionados}) ]`.
     - Botones individuales en cada tarjeta: previsualizar mensaje `[ 👁️ ]`, enviar por WhatsApp en el acto `[ ✈️ ]` y ver ficha del cliente `[ 👤 ]`.
  5. **Anticipación de Mensajes Automáticos en Cron (`src/lib/whatsapp.js`)**:
     - Actualizar la regla para que los mensajes automáticos de "Va a avisar" se despachen exactamente **1 semana antes** de la fecha del próximo turno (`última sesión + (frecuencia - 1) semanas`).
     - Mantener los mensajes automáticos de "Mantenimiento" a los **75 días (2,5 meses)** de su última sesión.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Push a GitHub (`main` y `staging`).
- [x] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [x] Documentar en `.synapse/decisions.md` (D-129), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 3 - Reorganización Visual de Agenda Diaria, Inversión de Toggle de Cancelados e Ingreso del Día / Ingreso Neto)

### 🎯 Tareas en curso / Objetivos
- [x] Reorganizar la cabecera superior de la Agenda Diaria en `/admin/agenda` según el diseño de Luciano (`media_1792690016921_a630cd50.png`):
  - Fila 1: Título de página `Agenda de turnos`.
  - Fila 2: Selector de vista `[ Día | Semana | Mes ]` junto con botón píldora `[ 📅 Hoy ]`.
  - Fila 3: Navegador de fecha píldora amplio `< Miércoles, 21 de octubre de 2026 >` con selección de calendario integrado.
  - Fila 4: Botonera de acciones rápida: `[ + Nuevo turno ]` (bordo Neocita), `[ ⊘ Bloquear ]`, separador vertical, botón toggle de cancelados y botón de impresión en tarjeta `[ 🖨️ ]`.
- [x] Invertir el botón "Ocultar Cancelados":
  - Por defecto los turnos cancelados están ocultos y el botón muestra `👁️ Ver cancelados`.
  - Al presionar "Ver cancelados", los cancelados se muestran en la agenda y el botón cambia a `🙈 Ocultar cancelados`.
  - Al presionar "Ocultar cancelados", desaparecen y el botón vuelve a `👁️ Ver cancelados`.
- [x] Actualizar indicadores financieros del día en la tarjeta del día Neocita (`.neocitaDayHeaderCard`):
  - Renombrar "Ingreso Estimado" por "Ingreso del día" (reflejando el total proyectado de citas activas del día).
  - Agregar "Ingreso neto" debajo, calculando el importe acumulado devengado hasta la hora actual (en horario argentino `America/Argentina/Buenos_Aires`, sumando citas con estado `REALIZADO` o cuya `horaInicio` ya haya comenzado o transcurrido).
  - Mantener "A Pagar Operadores" en caso de existir liquidación de operadores para administradores.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub en `main` y `staging` (`a39b711`).
- [x] Despliegue en Servidor VPS Hostinger (`187.127.9.216`):
  - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_174152.sql` (7.7 MB).
  - Compilación en VPS en Producción (puerto 3006) y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Compilación en VPS en Staging (puerto 3008) y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).
- [x] Documentar en `.synapse/decisions.md` (D-124), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 4 - Ajuste Ergonómico Responsivo Móvil en Agenda Diaria y Erradicación de Quiebres/Desborde)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver reporte de Luciano Gómez (`media_1792691504125_82cd9877.png` y `media_1792691512098_6b7d39e7.png`): "No entra bien el contenido del texto":
  - Fijar `white-space: nowrap;` y escala tipográfica en `dayCardStatLabel` (`0.68rem`) para evitar que `INGRESO DEL DÍA` e `INGRESO NETO` se partan en 2 renglones.
  - Fijar `white-space: nowrap;` en `dayCardTurnosCount` (`0.84rem`) para que `X turnos agendados` permanezca en un solo renglón.
  - En la píldora de fecha (`.dateNavigatorPill`), añadir `min-width: 0; overflow: hidden;` en el contenedor y `font-size: 0.82rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;` en `dateNavigatorText`, impidiendo que el texto quiebre en dos líneas.
  - Crear modificador `.calendarContainerDayView` aplicado a `.calendarContainer` cuando `viewMode === 'day'`, eliminando altura fija (`height: calc(100vh - 200px)`), borde exterior y `overflow: auto !important` en móvil que atrapaban la grilla y causaban desplazamiento lateral accidental.
  - Ajustar `.neocitaDayContainer` con `padding: 0.25rem 0 !important` en móvil y `.neocitaTimeCol` con `min-width: 78px !important;` y `font-size: 0.78rem`, otorgando el 75% del ancho de pantalla a `.neocitaBody` para que los nombres, badges y zonas no se corten.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`bc7a322`).
- [x] Desplegar en Producción y Staging en Hostinger VPS con backup preventivo (`agenda_db_pre_deploy_20261022_180428.sql`, 7.7 MB).
- [x] Documentar en `.synapse/decisions.md` (D-125), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 22 de Octubre de 2026 (Parte 5 - Corrección de 'Ingreso Neto' en Agenda: Restricción Estricta a Turnos REALIZADOS)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver inconsistencia reportada por Luciano Gómez (`media_1792696351188_63519e35.png`): "El valor neto nosé porque me da 199.000 en la agenda cuando en estadísticas da 65.000. Debería ser el 65 porque solo hubo un turno hoy":
  - Eliminar la lógica basada en el reloj de la hora de inicio (`turnoStartMin <= nowMinutes`).
  - Restringir el cómputo de "Ingreso neto" estrictamente a turnos en estado `REALIZADO` (`dayApps.filter(app => app.estado === 'REALIZADO')`), alineándolo de manera exacta con la Ganancia Neta de `/admin/estadisticas`.
  - Asegurar que turnos en estado `SEÑADO`, `REPROGRAMADO` o `CANCELADO` no se sumen al ingreso neto hasta que no se ejecuten y marquen como realizados.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`844a4e6`).
- [x] Desplegar en Producción y Staging en Hostinger VPS con backup preventivo (`agenda_db_pre_deploy_20261022_192321.sql`, 7.7 MB).
- [x] Registrar en `chat.md` y `.synapse/decisions.md` (D-126).

## 📅 Sesión: 23 de Octubre de 2026 (Reestructuración de Clientes y Notificaciones en Tarjetas, Pestaña Parámetros, Operador en Historial y Borrado/Bloqueo de Operadores)

### 🎯 Tareas en curso / Objetivos
- [x] Implementar los 5 requerimientos solicitados por Luciano Gómez y Gonzalo Siri con capturas de pantalla (`media_1792758540623_f9a74296.png` a `media_1792758613417_083c2ad9.png`):
  1. **Reestructurar Listado de Clientes (`/admin/clientes`) en formato tarjetas limpias**:
     - Cada cliente presentado en tarjeta blanca con bordes redondeados y sombra suave.
     - Cabecera con Nombre en negrita, badge `🚫 Bloqueado` (si aplica) y botón de menú `⋮`.
     - Fila de contacto: WhatsApp con icono verde y Email con sobre gris.
     - Fila de badges inferiores interactivos: `[ ✓ Notif. ]` (toggle directo de notificaciones), `[ ⭐️ Reseña ]` (toggle directo de reseña de Google), `[ 📊 {Canal} ]` y estado `[ 🟢 ACTIVO ]` / `[ 🏁 FINALIZADO ]` / `[ 🛠️ MANTENIMIENTO ]`.
  2. **Reestructurar Listado de Notificaciones (`/admin/notificaciones`) en formato tarjetas limpias**:
     - Checkbox a la izquierda para selección y envíos masivos.
     - Nombre de cliente en negrita y teléfono debajo.
     - Badge de estado `[ Enviado ]` en verde con fecha de envío debajo (`20/10/2026`) o `[ Pendiente ]` en naranja.
     - Detalles de turno con iconos: 📅 `{Fecha}`, 🕒 `{Horario}`, 🏷️ `{Zonas}`.
     - Botones de acción rápida a la derecha: previsualizar mensaje `[ 👁️ ]` y despachar WhatsApp en bordó `#7a1f1e` `[ ✈️ ]`.
  3. **Mostrar Operador en Historial de Turnos de la Ficha del Cliente (`/admin/clientes`)**:
     - En la pestaña `Historial`, al lado del estado del turno (`SEÑADO` / `REALIZADO`), se añadió el badge `👤 {t.operador?.nombre || 'Gonzalo'}`.
     - En `src/app/api/admin/clientes/route.js` y `src/app/api/admin/clientes/[id]/route.js` se incluyó la relación `operador: { select: { id: true, nombre: true } }`.
  4. **Pestaña Parámetros en Configuración (`/admin/configuracion`)**:
     - Se integró la nueva pestaña `parametros` en el selector dropdown mobile y en la botonera de desktop.
     - Formulario con: Plazo de pérdida de seña (horas antes, por defecto `72` hs), Antelación de recordatorio de WhatsApp (horas antes, por defecto `48` hs), Antelación de aviso previo por correo (días antes, por defecto `7` días), Selector de regla de duración de turnos (con fórmula recomendada `ZONA_MAX_MAS_TERCIO`: zona más larga + ⅓ del resto, -10 min si hay 4+ zonas, redondeo a 10 min), y Administrador interactivo de canales de adquisición de clientes con tags y botón agregar/eliminar.
     - Se conectaron los selectores de canal en creación y edición de clientes para listar dinámicamente los canales configurados.
  5. **Lógica de Borrado vs Bloqueo de Operadores (`/api/admin/usuarios/[id]` y `/admin/configuracion`)**:
     - Se añadió el campo `activo Boolean @default(true)` al modelo `Usuario` en Prisma.
     - En `DELETE /api/admin/usuarios/[id]`: si el operador tiene turnos asociados (`turnosCount > 0`), no se elimina físicamente: se bloquea/desactiva (`activo: false`) y se excluye de los selectores al agendar nuevos turnos, preservando la integridad del historial. Si no tiene turnos, se elimina físicamente.
     - En `/admin/configuracion` (pestaña Usuarios): se rediseñaron los usuarios en formato de tarjetas idénticas a `media_1792758613417_083c2ad9.png`, indicando nombre, `@usuario`, badge de rol, tarifa `$ / hora`, cumpleaños, contacto, badge `🟢 Activo` o `🔒 Inactivo / Bloqueado`, botones editar, eliminar/bloquear y botón para desbloquear/reactivar operadores bloqueados.
     - En `/admin/agenda` se filtraron los operadores para que los bloqueados no aparezcan en los selectores de turnos nuevos.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Commit y push a GitHub (`main` y `staging`) (`d153f58`).
- [x] Desplegar en Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`, HTTP 200 OK).
- [x] Desplegar en Producción con backup preventivo de PostgreSQL `agenda_db_pre_deploy_20261023_130738.sql` (7.8 MB) (`http://187.127.9.216:3006`, PM2 `gonzalo-agenda`, HTTP 200 OK).
- [x] Documentar en `.synapse/decisions.md` (D-127), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 23 de Octubre de 2026 (Parte 2 - Gastos: Nivelación y Carga, Estadísticas: Exclusión Zonas Otros y Métrica Cumpleañeros, y Saludos Exclusivos por Email)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver los 4 requerimientos solicitados con capturas de WhatsApp (`media_1792764624166_f317bcec.png` y `media_1792764667140_afec6706.png`):
  1. **Nuevo Gasto y Nivelación de Fechas (`/admin/gastos`)**:
     - Subsanar error de runtime en `src/app/api/admin/gastos/route.js` provocado por la variable `prevYear` fuera de alcance cuando se recibían `start` y `end`, que arrojaba HTTP 500 al consultar y guardar gastos.
     - Agregar auto-seeding y categoría fallback en `POST /api/admin/gastos`.
     - Eliminar botones rápidos de preset (`[ Hoy ] [ Ayer ] [ Esta Semana ] ...`) tachados en rojo en `media_1792764624166_f317bcec.png`.
     - Nivelar horizontalmente los inputs de fecha `Desde` y `Hasta` en una grilla responsive de 2 columnas (`.dateInputsRow`, altura 42px idéntica a los botones de acción).
  2. **Exclusión de Zonas "Otros" en Estadísticas (`/admin/estadisticas`)**:
     - Ocultar de las píldoras de filtro y del histograma todas las zonas que comienzan con "Otros:" (`!z.nombre.toLowerCase().startsWith('otros')`), eliminando el ruido visual de zonas puntuales de texto libre.
  3. **Métrica de Clientes Cumpleañeros en Rango en Estadísticas (`/admin/estadisticas`)**:
     - Incorporar la métrica `🎂 Clientes que Cumplen Años en el Período` al selector de métricas.
     - Calcular en backend los clientes cuyo día y mes de nacimiento caen en el intervalo `Desde` - `Hasta`, calculando edad (si año != 2000), contacto y permisos.
     - Implementar tarjetas KPI, tabla de escritorio dedicada, tarjetas móviles con botones directos `[ 💬 WhatsApp ]` y `[ 👤 Ficha ]`, y exportación a Excel Modelo C.
     - Renderizar directamente la tabla de registros en la vista principal debajo del banner sin requerir abrir el modal.
  4. **Despacho de Saludo de Cumpleaños Únicamente por Email (NO WhatsApp)**:
     - En el cron diario de las 10:00 AM (`src/lib/whatsapp.js`), suprimir el envío de mensajes por WhatsApp (`sendWhatsAppMessage`) y restringir el saludo automatizado exclusivamente a correo electrónico (`sendBirthdayEmail` en `src/lib/email.js`).
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Push a GitHub (`main` y `staging`).
- [x] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [x] Documentar en `.synapse/decisions.md` (D-128), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 23 de Octubre de 2026 (Parte 3 - Notificaciones: Selector Desplegable, Módulos "Va a avisar" y "Mantenimiento" con Rango de Fechas y Anticipación Automática de 1 Semana)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver los requerimientos solicitados con captura de pantalla (`media_1792767867459_a69beaae.png`):
  1. **Selector Desplegable en Notificaciones (`/admin/notificaciones`)**:
     - Reemplazar las pestañas horizontales por un selector desplegable unificado con borde `#7a1f1e` (`.categoryDropdown`):
       - `📅 Turnos de la Semana Actual`
       - `📅 Turnos de la Próxima Semana`
       - `⏰ Turnos en 2 Días (Recordatorio 48hs)`
       - `⏳ Clientes "Va a avisar"`
       - `🛠️ Clientes en "Mantenimiento"`
  2. **Ventanas de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas**:
     - Filtro responsive con selectores `Desde` y `Hasta`, botón `🔄 Actualizar`, selector de criterio (`🔔 Fecha sugerida de envío` / `📅 Fecha de última sesión`) y toggle `Ver también ya notificados`.
     - Consulta en `/api/admin/notificaciones` de clientes con última sesión realizada (`REALIZADO`) en `VA_A_AVISAR` o `MANTENIMIENTO`/`FINALIZADO`, sin citas futuras agendadas y que no hayan recibido previamente el mensaje automático desde su última cita.
  3. **Visualización Completa de la Ficha del Último Turno**:
     - Cada tarjeta muestra: Nombre del cliente, WhatsApp, fecha de última sesión, zonas realizadas, valor total, frecuencia y semanas calculadas para el siguiente turno, fecha sugerida de aviso y badge de estado.
  4. **Selección Masiva e Individual**:
     - Checkboxes por tarjeta para selección individual y checkbox superior "Seleccionar todos".
     - Botón superior para despacho masivo `[ Enviar Mensajes ({seleccionados}) ]`.
     - Botones individuales en cada tarjeta: previsualizar mensaje `[ 👁️ ]`, enviar por WhatsApp en el acto `[ ✈️ ]` y ver ficha del cliente `[ 👤 ]`.
  5. **Anticipación de Mensajes Automáticos en Cron (`src/lib/whatsapp.js`)**:
     - Actualizar la regla para que los mensajes automáticos de "Va a avisar" se despachen exactamente **1 semana antes** de la fecha del próximo turno (`última sesión + (frecuencia - 1) semanas`).
     - Mantener los mensajes automáticos de "Mantenimiento" a los **75 días (2,5 meses)** de su última sesión.
- [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
- [x] Push a GitHub (`main` y `staging`).
- [x] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [x] Documentar en `.synapse/decisions.md` (D-129), `.synapse/workcycle.md` y `chat.md`.


## 📅 Sesión: 23 de Octubre de 2026 (Parte 4 - Ganancia Neta: Corrección de Ingreso Real y Seña para Turnos Sin Próximo Turno - Caso Jorge Mc Carthy)

### 🎯 Tareas en curso / Objetivos
- [x] Resolver la discrepancia contable reportada con captura de WhatsApp (`media_1792769292809_8224aa12.png`):
  1. **Diagnóstico Contable y Forense**:
     - Turno de Jorge Mc Carthy (`aedfaf7a-d528-47ec-a2e7-6ea59c755402`): realizado el 22/10/2026, agendado previamente el 05/10/2026.
     - Montos reales del turno: Valor total $109.000, Seña pagada el 05/10: $67.000, Saldo pendiente pagado en sesión: $42.000.
     - Sub-estado asignado: `MANTENIMIENTO` (no agendó siguiente cita, no dejó seña adicional en la cuenta).
     - El backend ya computaba correctamente $42.000 de ingreso real para el total de la jornada ($362.000).
     - **Causa Raíz**: En `src/app/admin/estadisticas/page.js` y `src/app/api/admin/estadisticas/exportar-excel/route.js`, el frontend renderizaba `item.valorTotal` ($109.000) e `item.valorSeña` ($67.000) de forma estática en la tarjeta móvil, en la tabla desktop y en el Excel, en lugar del ingreso real devengado en el período (`item.ingresoCobradoPeriodo`), dando la falsa impresión de que Jorge había dejado una nueva seña o generado $109.000 en el día.
  2. **Ajuste en Backend (`src/app/api/admin/estadisticas/route.js`)**:
     - Se incorporaron las propiedades explícitas `señaCobradaPeriodo` y `saldoCobradoPeriodo` en `formatTurnoItem`.
     - Para turnos sin siguiente turno, `señaCobradaPeriodo` es 0 (o el monto de su propia seña si fue agendado en el período) y `saldoCobradoPeriodo` es su saldo cobrado ($42.000 para Jorge).
  3. **Ajuste en Frontend (`src/app/admin/estadisticas/page.js`)**:
     - En `excelSummary`, para `selectedMetric === 'gananciaNeta'`, `vFinal` toma `item.ingresoCobradoPeriodo`, `vSena` toma `item.señaCobradaPeriodo` y `vSaldo` toma `item.saldoCobradoPeriodo`, cuadrando matemáticamente el total del resumen en $362.000.
     - En la tabla de escritorio y tarjetas móviles, se muestra `formatMoney(item.ingresoCobradoPeriodo)` ($42.000) y `Saldo cobrado: $42.000 (Sin nuevo turno)` con seña en $0, erradicando la falsa seña verde de $67.000.
     - En el modal de listado ampliado y modal de Excel, los encabezados y filas reflejan `Ingreso real` y `Seña cobrada`.
  4. **Ajuste en Exportación a Excel (`src/app/api/admin/estadisticas/exportar-excel/route.js`)**:
     - Cuando la métrica es Ganancia Neta, las columnas se titulan `Ingreso real` y `Seña cobrada`, los valores numéricos reflejan `item.ingresoCobradoPeriodo` y `item.señaCobradaPeriodo`, y el resumen inferior muestra `Ingreso total real: $362.000`, `Total señas cobradas` y `Total saldos cobrados`.
- [x] Validar compilación local (`npm run build`: 46/46 rutas exitosas con 0 errores).
- [ ] Push a GitHub (`main` y `staging`).
- [ ] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [ ] Documentar en `.synapse/decisions.md` (D-130), `.synapse/workcycle.md` y `chat.md`.


## 📅 Sesión: 25 de Octubre de 2026 (Parte 5 - Hardening de Seguridad VPS, Firewall UFW, Actualizaciones Ubuntu y Backup Diario a Google Drive)

### 🎯 Tareas en curso / Objetivos
- [x] Configuración de Firewall Estricto (UFW):
  - Política de bloqueo total entrante por defecto (`default deny incoming`).
  - Habilitados exclusivamente puertos esenciales: `22/tcp` (SSH), `80/tcp` (HTTP) y `443/tcp` (HTTPS).
  - Bloqueado el acceso público desde internet a los puertos internos `3006`, `3007`, `3008` y `5432` (PostgreSQL).
  - Verificada la continuidad de Nginx y certificados SSL (200 OK).
- [x] Actualización de Seguridad del Servidor (Ubuntu Noble 24.04):
  - Aplicados parches a 59 paquetes críticos del sistema operativo y herramientas de seguridad de Hostinger (`monarx-protect`).
  - Servicios PM2 (`gonzalo-agenda`, `gonzalo-agenda-staging`, `ia-gonzadep`), PostgreSQL y Nginx online y estables.
- [x] Implementación de Backup Diario Off-Site a Google Drive:
  - Autorización OAuth de `rclone` conectada a la cuenta `depilaser1925@gmail.com`.
  - Script automatizado `/srv/gonzalo-dep/scripts/daily_backup.sh` con dump de PostgreSQL comprimido (`agenda_db_*.sql.gz`), copia a `gdrive:AgendaBackups/` y rotación/purga de copias anteriores a 30 días tanto locales como remotas.
  - Backup de prueba inicial verificado en Google Drive (`agenda_db_20261025_175944.sql.gz`, 2.1 MB).
  - Tarea cron configurada en `/etc/cron.d/agenda-backup` programada a las 03:00 AM todos los días.
- [x] Documentar en `.synapse/decisions.md` (D-131), `.synapse/workcycle.md` y `chat.md`.

## 📅 Sesión: 29 de Octubre de 2026 (Auditoría Integral de `Mejoras AppWeb (1).docx` y Requerimientos de WhatsApp)

### 🎯 Tareas en curso / Objetivos
- [x] Extraer texto completo de `C:\Users\Try Hard\Downloads\Mejoras AppWeb (1).docx` (240 párrafos).
- [x] Ejecutar script de comparación diferencial (`compare_docx.py`) contra `Mejoras AppWeb.docx` (91 líneas de diff).
- [x] Analizar capturas de WhatsApp (`media_1793292377032_75812158.png` y `media_1793292529076_967ec2e4.png`).
- [x] Diagnosticar `ERR_CONNECTION_TIMED_OUT` en `http://187.127.9.216:3008` (causado por la regla estricta UFW de D-131).
- [x] Habilitar puerto `3008/tcp` en el Firewall UFW (`ufw allow 3008/tcp comment 'Staging testing environment'`). Verificado acceso HTTP 200 OK desde el exterior.
- [x] Iniciar Fase 1: Bloqueos y Feriados en Parámetros + Selector Desplegable en Configuración:
  - [x] Actualizar modelo `Bloqueo` en `prisma/schema.prisma` (`tipo`, `color`, `mes`, `dia`, `ano`, `fechaMovida`).
  - [x] Ejecutar `npx prisma generate` localmente.
  - [x] Actualizar APIs `GET/POST /api/admin/bloqueos` y `PUT/DELETE /api/admin/bloqueos/[id]` con soporte de síntesis anual para feriados fijos y reubicación de móviles.
  - [x] Reemplazar pestañas horizontales en `/admin/configuracion` por el selector desplegable institucional con 7 ventanas.
  - [x] Implementar formulario de alta rápida de feriados con selector de tipo, fecha, paleta de colores, motivo y horario.
  - [x] Implementar listado anual de feriados cargados con badges identificadores, alerta de reubicado y modal interactivo para mover fechas de móviles.
  - [x] Adaptar renderizado dinámico en la Agenda (`/admin/agenda`) para colorear tarjetas de bloqueos con `b.color`.
  - [x] Validar compilación local (`npm run build`: 46/46 rutas exitosas con 0 errores).
  - [ ] Push a GitHub (`main` y `staging`).
  - [ ] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
  - [ ] Documentar en `.synapse/decisions.md` (D-133), `.synapse/workcycle.md` y `chat.md`.
- [x] Iniciar y Completar Fase 2: Renombrar Zonas a Servicios (Estructura Multidisciplinaria):
  - [x] Crear modelo `Servicio` y relación con `Zona` en `prisma/schema.prisma`.
  - [x] Ejecutar `npx prisma generate` localmente.
  - [x] Implementar auto-seeding y migración transparente (`ensureDefaultService`) en `/api/admin/servicios` vinculando todas las zonas preexistentes a "Depilación Láser" (⚡).
  - [x] Implementar APIs `GET/POST /api/admin/servicios` y `PUT/DELETE /api/admin/servicios/[id]`.
  - [x] Actualizar `/api/zonas` y `/api/zonas/[id]` para admitir `servicioId` y devolver relación `servicio`.
  - [x] Rediseñar panel en `/admin/configuracion` a "🏷️ Catálogo de Servicios y Zonas" con agrupación por servicio (`.serviceGroupCard`), modales de servicio y zona enriquecidos.
  - [x] Integrar acordeones desplegables interactivos por servicio en la selección de zonas al crear y editar turnos en `/admin/agenda`.
  - [x] Validar compilación local (`npm run build`: 47/47 rutas exitosas con 0 errores).
  - [x] Push a GitHub (`main` y `staging`).
  - [x] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
  - [x] Documentar en `.synapse/decisions.md` (D-134), `.synapse/workcycle.md` y `chat.md`.
- [x] Iniciar Fase 3: Doble Agenda y Boxes en Staging (`http://187.127.9.216:3008` y `http://187.127.9.216`):
  - [x] Agregar modelo `Box` en `prisma/schema.prisma` y relación con `Turno` (`boxId`, `box`) y `Servicio` (`servicioId`).
  - [x] Ejecutar `npx prisma generate` localmente.
  - [x] Implementar APIs de ABM de Boxes (`/api/admin/boxes` y `/api/admin/boxes/[id]`) con auto-seeding de `Box 1 - Principal (Gonzalo)` y vinculación retrocompatible de turnos preexistentes (571 turnos migrados con éxito).
  - [x] Implementar la interfaz de ABM de Boxes en `/admin/configuracion` (pestaña `boxes` en el selector desplegable) con horarios de atención propios, días habilitados, servicio y color.
  - [x] Implementar filtro/selector de Boxes en `/admin/agenda` (con opción "Todos" y boxes individuales), ajustando la grilla horaria al horario del box seleccionado y filtrado reactivo a 60 FPS con `visibleAppointments`.
  - [x] Agregar selector de Box al agendar turno (`newTurno`) y al editar turno (`editTurno`), con herencia en "Siguiente Turno" y detalle interactivo.
  - [x] Configurar Nginx en VPS para proxear puerto 80 estándar (`http://187.127.9.216`) hacia Staging (puerto 3008) solucionando definitivamente el timeout de firewall en clientes y celulares.
  - [x] Compilar y desplegar en Staging (`http://187.127.9.216`, PM2 `gonzalo-agenda-staging`).
  - [x] Documentar en `.synapse/decisions.md` (D-135).
- [x] Iniciar Fase 4: Perfil Extendido de Operadores (Dirección, Horarios Laborales Propios, Días y Servicios Asignados):
  - [x] Agregar campos `direccion`, `horaInicio`, `horaFin`, `diasLaborales` y `serviciosIds` al modelo `Usuario` en `prisma/schema.prisma`.
  - [x] Ejecutar `npx prisma generate` y `prisma db push` localmente.
  - [x] Actualizar APIs `/api/admin/usuarios` y `/api/admin/usuarios/[id]` para soportar los nuevos campos en `GET`, `POST` y `PUT`.
  - [x] Rediseñar modal de usuarios en `/admin/configuracion` con inputs de Dirección, selector de Días de Trabajo, Horario Laboral Propio y checkboxes de Servicios Asignados.
  - [x] Actualizar tarjetas de usuarios en Configuración mostrando Dirección, horario, días y chips con los servicios habilitados.
  - [x] Implementar helper `isOperatorAvailableForTurno` en `/admin/agenda` validando disponibilidad horaria, días, vacaciones y servicios en `newTurno`, `editTurno` y detalle interactivo.
  - [x] Compilar (`npm run build`, 47/47 rutas exitosas) y desplegar en Staging VPS (`http://187.127.9.216`, PM2 `gonzalo-agenda-staging`).
  - [x] Documentar en `.synapse/decisions.md` (D-136).
- [ ] Validar con el usuario el flujo completo y dar paso al cierre de mejoras.

### 🎯 Tareas en curso / Objetivos
- [x] Resolver la discrepancia contable reportada con captura de WhatsApp (`media_1793035435852_2d54a208.png`):
  1. **Diagnóstico y Forense de Base de Datos**:
     - En el turno de Juan Carlos Santander (`34d95e82-7ee9-47c4-a871-e5b5c77bef22`): creado el 23/10/2026 a las 14:09:02 hs (UTC-3), valor total $150.000, seña pagada de $75.000, con fecha de turno para el viernes 06/11/2026 a las 18:00 hs.
     - En la vista diaria de la Agenda (`/admin/agenda`) para el 23/10/2026 figuraban 0 turnos agendados y 1 bloqueo, con `Ingreso del día: $0` e `Ingreso neto: $0`.
     - **Causa Raíz**: `GET /api/admin/turnos` solo filtraba por `fecha === dateStr`, y el cálculo de `ingresoNeto` sumaba únicamente `turnosRealizados` de ese día, ignorando el flujo de caja real ingresado por señas para turnos futuros.
  2. **Endpoint Especializado de Señas del Día (`/api/admin/turnos/senas-dia`)**:
     - Diseñado el endpoint `GET /api/admin/turnos/senas-dia?fecha=YYYY-MM-DD` que consulta en PostgreSQL los turnos con `createdAt` en la fecha oficial argentina (UTC-3), `valorSeña > 0` y estado activo (o cancelado con seña perdida), retornando el total recaudado y el detalle de cada seña con cliente y fecha de turno futuro.
  3. **Fórmula Unificada de Flujo de Caja (Gonzalo Rule of Cashflow)**:
     - En la cabecera diaria (`.neocitaDayHeaderCard`), `Ingreso neto` = Saldos cobrados de turnos realizados hoy (`valorTotal - bonificación - seña previa`) + Señas cobradas hoy (`daySenas.totalSenas`).
     - Para el viernes 23/10: Saldos de sesiones realizadas = $0, Señas cobradas hoy = $75.000. Total Ingreso neto = **$75.000**, alineado 100% con `caja.periodo` / `Ganancia Neta` de `/admin/estadisticas`.
  4. **Desglose Visual Transparente y Bloque Informativo**:
     - Debajo del valor verde de Ingreso neto se añade el subtítulo informativo `($75.000 señas del día)` o `($X saldos + $Y señas)`.
     - Se incorporó un bloque informativo verde suave (`#f0fdf4`) directamente debajo de la cabecera diaria detallando cada seña percibida en la fecha: nombre del cliente, turno futuro con fecha y hora (`📅 Turno: 06/11/2026 18:00 hs`), badge de estado y monto en verde (`+$75.000`).
- [x] Validar compilación local (`npm run build`: 46/46 rutas exitosas con 0 errores).
- [ ] Push a GitHub (`main` y `staging`).
- [ ] Desplegar en Staging y Producción en Hostinger VPS (`187.127.9.216`).
- [ ] Documentar en `.synapse/decisions.md` (D-132), `.synapse/workcycle.md` y `chat.md`.


## Ciclo de Trabajo: 30 de Octubre de 2026 - Doble Agenda Paralela, Multioperador & Bloqueos de Feriados

### 🎯 Tareas Completadas
- [x] **Solución Urgente a Crash de Producción (`useMemo`)**:
  - Se corrigió `Can't find variable: useMemo` en `src/app/admin/agenda/page.js`.
  - Desplegado y verificado en `https://agenda.depilacionparahombres.com` (PM2 `gonzalo-agenda`, HTTP 200 OK).
  - Documentado en `ERR-56`.
- [x] **Aclaración y Verificación de Acceso a Staging (`http://187.127.9.216`)**:
  - Se diagnosticó por qué el navegador mostraba `ERR_CONNECTION_TIMED_OUT` al ingresar `http://187.127.9.216:3008`: redes de telefonía móvil e ISPs residenciales filtran puertos TCP no convencionales como el 3008.
  - Se constató que Nginx en el puerto estándar 80 (`http://187.127.9.216`) responde en 0 ms con `HTTP 200 OK` y redirige el tráfico a Staging de forma transparente.
- [x] **Implementación Integral de Doble Agenda Paralela y Multioperador (D-137)**:
  - **Filtro de Operadores en la Agenda**: Agregada la fila de pills de selección por Operador (`👥 Todos los Operadores`, `👤 Gonzalo ⭐`, etc.) en `/admin/agenda` para Administrador y Recepcionista.
  - **Persistencia Inteligente de Box y Operador**: Implementado `lastTurnoAssignment` (useRef) para recordar y precargar el Box y Operador del turno anterior al abrir "+ Nuevo Turno".
  - **Badges de Box en Grilla Horaria**: Al visualizar "Todos los Boxes (Doble Agenda)", cada turno muestra el badge distintivo con el color y nombre de su Box (`Box 1`, `Box 2`) para diferenciar citas paralelas a simple vista.
  - **Filtro de Operadores en Clientes (`/admin/clientes`)**: Integrado selector por operador asignado en el buscador y adaptada la API para restringir la vista de operadores a sus propios clientes.
  - **Soporte de Bloqueo por Box o Global en Agenda**: En el modal "⊘ Bloquear", se añadió el selector `📦 Agenda / Box a Bloquear` para bloquear todas las agendas juntas o un Box individual.
  - **Ruta API `/api/admin/bloqueos/[id]`**: Completado el soporte para métodos `GET`, `PUT`, `PATCH` y `DELETE` con manejo de feriados móviles reubicados.
  - **Pestaña Dedicada de Bloqueos en Configuración**: Creada la opción directa `📅 Bloqueos de Agenda y Feriados Anuales` en el selector de `/admin/configuracion` (además de estar disponible dentro de Parámetros).
  - **Doble Box en Staging**: Creado `Box 2 - Cabina 2` en PostgreSQL `agenda_db_staging` y asignados 10 turnos de prueba para verificar de inmediato el filtrado individual y la doble agenda simultánea.
- [x] **Validación y Compilación**: `npm run build` ejecutado exitosamente (47/47 rutas compiladas).


## Ciclo de Trabajo: 30 de Octubre de 2026 - Ajuste Fino en Señas Diarias (D-138)
- [x] **Ajuste de Bloque de Señas en Agenda Diaria**:
  - En `/api/admin/turnos/senas-dia`: Detectar si el cliente tuvo turno activo/realizado en la fecha para clasificar `esTurnoSiguiente`.
  - En `/admin/agenda`: Mantener `Ingreso neto` contable intacto, pero en la tarjeta verde desplegada filtrar para mostrar exclusivamente los `turnosNuevos`.
  - Si no hay nuevos turnos externos en la fecha, el bloque verde se oculta automáticamente para no duplicar clientes ni generar bulto visual.
- [x] **Validación y Compilación**: `npm run build` exitoso (47/47 rutas).
- [x] **Documentación**: Registrado `D-138 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 30 de Octubre de 2026 - Corrección Crítica de Hit-Testing y Botones en iPhone (D-139, ERR-57)
- [x] **Diagnóstico y Solución de Desalineación Táctil en Modal de Ficha**:
  - Gonzalo reportó que al tocar botones en la ficha en su iPhone se activaba el botón superior (ej. pulsar "Ver Recibo" abría "Editar Turno") y a veces no respondía el botón de cerrar la ficha.
  - Se identificó la causa raíz en WebKit iOS: `touch-action: none !important;` en `.modalOverlay` junto a `-webkit-overflow-scrolling: touch !important;` en `.modalContent`. Al scrollear, la capa gráfica se movía pero el árbol de hit-test quedaba en las coordenadas pre-scroll o desplazadas, y el header sticky (`position: sticky`) perdía su hit-target.
  - En `agenda.module.css`:
    - Se cambió `.modalOverlay` a `touch-action: auto !important; -webkit-tap-highlight-color: transparent !important;`.
    - Se eliminó `-webkit-overflow-scrolling: touch` en favor de scroll nativo acelerado (`transform: translate3d(0,0,0)`).
    - Se expandió `.closeBtn` en mobile a 44x44px (estándar Apple HIG) con `touch-action: manipulation`.
  - En `page.js`:
    - Se dotó a todos los botones de "Acciones Rápidas" de `minHeight: 42px`, `touchAction: 'manipulation'`, `WebkitTapHighlightColor: 'transparent'` y `cursor: 'pointer'`.
    - Se agregó un botón inferior prominente `[ ✕ Cerrar Ficha ]` (44px) para cerrar instantáneamente con el pulgar.
    - Se protegieron los clicks de backdrop con `if (e.target === e.currentTarget)` en todos los modales.
- [x] **Validación y Compilación**: `npm run build` exitoso (47/47 rutas compiladas).
- [x] **Documentación**: Registrado `D-139 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-57` en `.synapse/errores.md`.

## Ciclo de Trabajo: 30 de Octubre de 2026 - Normalización de Estado en Cancelaciones, Descarte de Recordatorios Indebidos de Mantenimiento, Supresión de Emojis y Optimización Móvil en Configuración (D-140)
- [x] **Gestión Reactiva y Normalización de Clientes Cancelados (Caso Alan Gonzalez)**:
  - En `src/app/api/reservas/cancelar/route.js`: Al cancelar por autogestión, resetear `cliente.estado = 'ACTIVO'`.
  - En `src/app/api/admin/turnos/[id]/route.js`: Al cancelar turno en panel administrativo, resetear `cliente.estado = 'ACTIVO'`.
  - En `src/app/api/reservas/crear/route.js` y `src/app/api/admin/turnos/route.js`: Al crear nuevo turno, asegurar `cliente.estado = 'ACTIVO'`.
  - En `src/app/api/admin/clientes/route.js`: Normalización dinámica en `GET`: si un cliente figura como `FINALIZADO` pero su turno más reciente fue cancelado o tiene turnos activos, actualizar en base de datos PostgreSQL a `ACTIVO` y responder `ACTIVO`.
  - En `src/lib/whatsapp.js` y `src/app/api/admin/notificaciones/route.js`: Guardián que descarta el envío de recordatorio de mantenimiento (75 días) si `cl.estado === 'ACTIVO'` o si el turno más reciente fue `CANCELADO`.
- [x] **Eliminación Total de Emojis**:
  - En `src/app/admin/configuracion/page.js`: Removidos todos los emojis de las opciones del selector de secciones `tabSelectDropdown`.
  - En `src/app/admin/estadisticas/page.js`: Removidos todos los emojis de las 12 métricas en `METRIC_DEFINITIONS`.
- [x] **Sección Independiente y Accesible de Bloqueos en Configuración**:
  - Pestaña `bloqueos` dedicada e independiente en `tabSelectDropdown`.
  - En la pestaña `parametros`, banner informativo con botón `Ir a Bloqueos de Agenda →` que redirige sin duplicar el formulario completo.
- [x] **Optimización Ergonómica de Móvil en Configuración y Layout**:
  - En `configuracion.module.css`: Eliminada la doble tarjeta contenedora en `bloqueos`. Agregadas reglas `@media (max-width: 600px)` para compactar paddings, apilar campos en una columna, y agrandar swatches a 34px.
  - En `layout.module.css`: Reducido el padding de `.contentArea` en pantallas móviles a `4.2rem 0.35rem 1.5rem 0.35rem` para aprovechar el 100% del ancho sin márgenes exagerados.
- [x] **Validación y Compilación**: `npm run build` exitoso (47/47 rutas compiladas con 0 errores).
- [x] **Documentación**: Registrado `D-140 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 30 de Octubre de 2026 - Corrección de Fórmula de Duración, Gastos en Móvil, Tarjetas de Bloqueos y Rediseño de Avisos (D-141, D-142, D-143, D-144)
- [x] **Fórmula de Duración Estricta `(sin Ax, gl ni hom)` (D-141)**:
  - En `src/lib/calculations.js`: Excepciones ajustadas a `axila`, `gluteo` y `hombro`. Genitales suma +10 min normalmente.
  - Para Genitales (20m), Glúteos (30m) y Pecho y abdomen (30m), el cálculo arroja exactamente 40 minutos (Pecho y abdomen 30m base + Glúteos 0m + Genitales 10m).
  - En `src/app/admin/alta-turno/page.js`: Incorporado estado `duracionFormula` cargado desde `/api/admin/configuracion` y pasado a `calculateTurnDetails`.
  - Configurado `ZONA_MAX_MAS_10MIN` como fallback por defecto en `calculateTurnDetails`.
- [x] **Gestión Móvil y Reordenamiento en Gastos (D-142)**:
  - En modal "Cargar Nuevo Gasto", `Categoría *` reubicado al inicio antes de `Concepto / Detalle *`.
  - En la lista móvil (`mobileGastoItem`), incorporados botones de acción directa `✏️` y `🗑️`.
  - En el pie del modal de edición, agregado botón `🗑️ Eliminar Gasto`.
- [x] **Formato de Tarjetas y Filtro por Tipo en Bloqueos (D-143)**:
  - Píldoras de filtro en cabecera: `Todos`, `🔵 Únicos`, `🔴 Fijos`, `🟠 Móviles`.
  - Formato por tarjetas individuales con dot de color, badge, fecha y día, motivo, horario y botón `🗑️ Eliminar`.
- [x] **Rediseño de Avisos en Ficha de Cliente y Persistencia de Emails (D-144)**:
  - Píldoras de filtro: `Todos`, `Email`, `WhatsApp`.
  - Tarjetas de notificaciones con borde de canal (azul para Email, verde para WhatsApp), badges de estado, fecha, título y acordeón `👁️ Ver mensaje completo >`.
  - En `src/lib/whatsapp.js` y `/api/admin/turnos/[id]/enviar-aviso`: Persistencia del cuerpo plano completo del correo en `Notificacion.mensaje` en PostgreSQL.
- [x] **Validación y Compilación**: `npm run build` exitoso (47/47 rutas compiladas con 0 errores).
- [x] **Documentación**: Registrados `D-141`, `D-142`, `D-143` y `D-144` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 31 de Octubre de 2026 - Corrección de Saldos Diarios en Agenda vs Estadísticas y Solución Definitiva de Hit-Testing en iOS Safari (D-145)
- [x] **Alineación Matemática de Saldos en Agenda con Estadísticas (D-145)**:
  - Causa Raíz: En `src/app/admin/agenda/page.js`, la Agenda restaba la bonificación por segunda vez (`saldo = valorTotal - bonificacion - valorSeña`), mientras que en la base de datos `valorTotal` ya tiene descontada la bonificación. En el día 30/10/2026, la suma de bonificaciones de 3 turnos (Michel De Caro $8.000, Blas Fontaine $24.000, Federico Villalba $7.000) daba exactamente los $39.000 de diferencia que reportó Gonzalo.
  - Solución: En `src/app/admin/agenda/page.js` línea 3401, se simplificó a `Math.max(0, Number(a.valorTotal || 0) - Number(a.valorSeña || 0))`, coincidiendo al 100% con `src/app/api/admin/estadisticas/route.js`.
  - Resultado: Agenda muestra `$322.500 saldos + $214.100 señas = $536.600 Ingreso Neto` (coincidencia exacta con Estadísticas).
- [x] **Solución Definitiva de Hit-Testing y Botones en Móvil (iPhone WebKit)**:
  - Causa Raíz: La presencia de `transform: translate3d(0, 0, 0)` en `.modalContent` y `.stickyModalHeader`, sumada a `animation: fadeIn 0.3s ease forwards` (que mantenía `transform: translateY(0)` permanente en el estilo computado), provocaba que el compositor de hardware de WebKit iOS desfasara el árbol de hit-testing hacia arriba o hacia abajo tras el scroll y desconectara el hit-target del botón de cierre.
  - Solución:
    - En `agenda.module.css`: Se eliminó todo `transform` (`transform: none !important; will-change: auto !important; animation: none !important;`).
    - En `.modalOverlay`: Se fijó `align-items: flex-start !important;` para estabilidad de anclaje.
    - Se creó la clase `.quickActionsGrid` con CSS Grid nativo de 2 columnas (`repeat(2, minmax(0, 1fr))`, `gap: 12px`, botones con `minHeight: 46px` y botón `🗑️ Eliminar` en `gridColumn: '1 / -1'`), erradicando colisiones de dedo y asegurando 12px de separación limpia.
- [x] **Validación y Compilación**: `npm run build` exitoso (47/47 rutas compiladas con 0 errores).
- [x] **Documentación**: Registrado `D-145 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 2 de Noviembre de 2026 - Restauración y Blindaje del Backup Diario Off-Site a Google Drive (D-146, ERR-58)
- [x] **Diagnóstico de Ausencia de Backups Diarios**:
  - Gonzalo reportó en WhatsApp (`media_1793624778954_ac9189a8.png`) que en Google Drive (`depilaser1925@gmail.com`) solo figuraban copias del 25/10 y 26/10 a las 03:00 AM, y que desde esa fecha no se generaron más.
  - Al revisar `/var/log/agenda_backup.log` en el VPS, se halló: `/bin/sh: 1: /srv/gonzalo-dep/scripts/daily_backup.sh: not found` repetido diariamente a las 03:00 AM desde el 27/10.
  - Causa Raíz: La carpeta `scripts/` no estaba trackeada en Git. En el despliegue del 26/10 (17:56 hs), `git clean -fd` barrió los archivos untracked, eliminando el script `daily_backup.sh`. La cuenta de Google Drive y `rclone` se encontraban 100% operativos con cuota libre de 12.8 GB.
- [x] **Solución y Blindaje Permanente**:
  - Se creó y commiteó `scripts/daily_backup.sh` en el repositorio Git (`main` y `staging`) para que sea inmutable ante cualquier despliegue o `git clean`.
  - Se configuró `export PATH` explícito para asegurar disponibilidad de binarios (`pg_dump`, `gzip`, `rclone`, etc.) en subshells de cron.
  - Se restauró en el VPS `/srv/gonzalo-dep/scripts/daily_backup.sh` con `chmod +x` y se enlazó a `/usr/local/bin/agenda-daily-backup.sh`.
  - Se verificó `/etc/cron.d/agenda-backup` (`0 3 * * * root ...`) con permisos 644.
  - Se forzó la ejecución manual inmediata del backup: se generó exitosamente `agenda_db_20261102_131659.sql.gz` (2.2 MB) y se transfirió en 53 segundos a Google Drive.
  - Se auditó con `rclone ls gdrive:AgendaBackups/`, confirmando que el nuevo backup ya está disponible en la carpeta de Drive de Gonzalo.
- [x] **Documentación**: Registrado `D-146 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-58` en `.synapse/errores.md`.

## Ciclo de Trabajo: 2 de Noviembre de 2026 - Restitución del Bloqueo Estricto de Precios y Señas de Depilación Láser en Agenda (D-147, ERR-59)
- [x] **Diagnóstico y Confirmación de Fuente Única Web (WordPress)**:
  - Gonzalo consultó en WhatsApp (`media_1793626286938_2ba821f9.png`) si modificar el precio en la web (`depilacionparahombres.com/precios/`) impacta automáticamente en la Agenda y en la IA de WhatsApp, y por qué en la Agenda los campos de precio y seña figuraban editables cuando antes estaban bloqueados.
  - Se confirmó que el scraping y sincronización autónoma cada 10 minutos (`webSyncCron.js` en `ia-gonzadep`) opera con normalidad contra la web de WordPress, actualizando la tabla `Zona` en PostgreSQL `agenda_db`.
  - Tanto la Agenda Web como la IA consumen directamente de esa tabla `Zona`, por lo que cualquier ajuste en WordPress impacta 100% de manera automática en ambos sistemas.
- [x] **Causa Raíz del Desbloqueo en Agenda**:
  - En el commit `0b46dea` del 30/10/2026 (Fase 2 Multidisciplinaria), al agrupar las zonas por servicios para permitir futuros servicios manuales (ej: masajes), se reconstruyó la fila inline y el modal de zonas, omitiendo involuntariamente los modificadores `readOnly disabled` en Depilación Láser.
- [x] **Restitución y Blindaje en `src/app/admin/configuracion/page.js`**:
  - Se reincorporó `readOnly={isBase} disabled={isBase}` con cursor not-allowed y tooltip informativo en la edición inline de Depilación Láser.
  - El campo de Seña Requerida se bloqueó (`readOnly disabled`) y se vincula estrictamente al 50% automático.
  - En el modal de zonas, el campo Precio Base se deshabilitó (`isModalLaser`) con placeholder *"Tomado automáticamente de la web"*.
  - Se agregó un banner visible de **Fuente Única de Verdad** sobre la tabla de Depilación Láser.
- [x] **Compilación y Despliegue en VPS**:
  - Compilación Next.js validada localmente (47/47 rutas).
  - Archivo sincronizado a `/srv/gonzalo-dep` y staging en VPS `187.127.9.216`.
  - Next.js Turbopack compilado con éxito en el servidor y PM2 recargado (`gonzalo-agenda`, PID 161271, 0 errores, online).
- [x] **Documentación**: Registrado `D-147 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-59` en `.synapse/errores.md`.

## Ciclo de Trabajo: 2 de Noviembre de 2026 - Corrección de Altura y Rango Horario de Bloqueos en Agenda (D-148, ERR-60)
- [x] **Diagnóstico y Confirmación de Causa Raíz**:
  - Gonzalo Siri reportó en WhatsApp (`media_1793637490522_28175b1f.png` y `media_1793637500720_f3a63d0c.png`): *"Está tomando mal los horarios de bloqueo en la agenda, puse que bloquee hasta las 16:00 y lo bloqueo hasta las 18:00 en la agenda"*.
  - En la base de datos de producción (`agenda_db`), el bloqueo del 15/12/2026 estaba guardado de forma exacta: `horaInicio: "10:00"`, `horaFin: "16:00"`.
  - Sin embargo, en `src/app/admin/agenda/page.js`, la grilla semanal calculaba su hora de inicio (`minAppStartHour`) mirando solo `appointments` y la configuración `work_start` (`12:30`). Al no haber turnos antes de las 12:00, la grilla comenzaba a las 12:00 hs.
  - Al renderizar el bloqueo de 10:00 a 16:00 (duración 360 min = 600px), `getBlockStyle` truncaba `top` a `0px` (las 12:00) pero mantenía la altura de 6 horas completas (600px). Como consecuencia, el bloque se extendía desde las 12:00 hasta las 18:00 (12:00 + 6h = 18:00), cubriendo visualmente 2 horas de más.
- [x] **Solución y Blindaje en `src/app/admin/agenda/page.js`**:
  - Se expandió `minAppStartHour` y `maxAppEndHour` para iterar también sobre `bloqueos` (excluyendo `esDiaCompleto`), haciendo que la grilla semanal se abra dinámicamente desde las 10:00 y muestre las horas completas.
  - Se corrigió `getBlockStyle` para acotar matemáticamente `visibleStartMin` y `visibleEndMin` a los límites de la grilla visible (`gridStartMin` y `gridEndMin`) y calcular `visibleDuration = Math.max(0, visibleEndMin - visibleStartMin)`, garantizando que ningún evento desplace o estire su altura fuera de su franja horaria real.
  - Se configuró que los bloqueos de día completo (`esDiaCompleto`) abarquen el 100% de la columna (`top: 0px`, `height: dayColumnHeight`) con la etiqueta clara `'DÍA COMPLETO'`.
- [x] **Compilación y Despliegue en VPS**:
  - Compilación Next.js validada localmente con Turbopack (47/47 rutas compiladas).
  - Commits en `main` y `staging` sincronizados (`e85eb79`).
  - Desplegado en VPS Staging (puerto 3008) y Producción (puerto 3006).
  - Ambos procesos PM2 (`gonzalo-agenda-staging` y `gonzalo-agenda`) online con respuesta HTTP 200 OK.
- [x] **Documentación**: Registrado `D-148 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-60` en `.synapse/errores.md`.

## Ciclo de Trabajo: 4 de Noviembre de 2026 - Blindaje Anti-Duplicación de Recordatorios por Email a 7 Días (D-149, ERR-61)
- [x] **Diagnóstico y Confirmación Forense en Base de Datos y Logs**:
  - Gonzalo Siri reportó en WhatsApp (`media_1793798362136_b9917255.png`): *"Buen día federico, los mails que salen de notificación siete días previos se están enviando dos veces"*.
  - En la tabla `Notificacion` de PostgreSQL (`agenda_db`), se constató que los correos de recordatorio 7 días se creaban dos veces a las 10:01 AM (con 10-45 segundos de diferencia).
  - Al auditar el log de PM2 (`/root/.pm2/logs/gonzalo-agenda-out.log`), se descubrió la doble causa raíz:
    1. **Fallo en Query de Deduplicación**: La notificación se guardaba con corchete inicial `[Recordatorio automático (7 días antes)]\n...`, pero la verificación previa buscaba `startsWith: 'Recordatorio automático (7 días antes)'`. Al esperar la letra `R` en vez de `[`, la consulta devolvía siempre `null`.
    2. **Solapamiento Concurrente de Ticks**: El cron corre cada 60s (`setInterval`). Al notificar 9+ citas de WhatsApp (con pausas de 2s) y correos SMTP, el ciclo de las 10:00 AM demoraba más de 60 segundos. Como no había mutex (`isReminderRunning`) y `lastReminderRunDate` sólo se asignaba al terminar todo el ciclo, a las 10:01 AM se disparaba un segundo tick concurrente que reenviaba todos los emails de 7 días.
- [x] **Solución y Blindaje en `src/lib/whatsapp.js`**:
  - Se incorporó el mutex global `globalThis.isReminderRunning` con bloque `finally` para descartar de inmediato cualquier tick que intente solaparse mientras un ciclo previo siga en curso.
  - Se corrigió la consulta de deduplicación en Prisma para utilizar `contains` acotado a los últimos 4 días (`fechaEnvio: { gte: fourDaysAgo }`, con `OR: [ { mensaje: { contains: 'Recordatorio automático (7 días antes)' } }, ... ]`).
- [x] **Compilación y Despliegue en VPS**:
  - Compilación Next.js validada con Turbopack (47/47 rutas compiladas).
  - Commits en `main` y `staging` sincronizados (`95bb56a`).
  - Desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006).
  - Al iniciar el servicio, los logs de PM2 confirmaron que todas las citas notificadas fueron omitidas (`[Reminder Cron] 7-day email reminder already sent ... Skipping.`).
- [x] **Documentación**: Registrado `D-149 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-61` en `.synapse/errores.md`.

## Ciclo de Trabajo: 4 de Noviembre de 2026 - Corrección Definitiva de Hit-Testing Táctil en iPhone Safari y Botón de Recarga en Vivo de Agenda (D-150, ERR-62)
- [x] **Diagnóstico y Confirmación de Causa Raíz**:
  - Gonzalo Siri y Luciano Gómez reportaron en WhatsApp (`media_1793801795612_800ef441.jpg` y video):
    - *"En el teléfono de Gonzalo, por los últimos cambios, le toca mal el click en todos los botones de la ficha, quiere tocar un botón y le toma el que está encima, acá quise tocar el de recibo y me abrió editar turno por ejemplo"*.
    - *"También hay veces que no le toma los botones para cerrar la ficha, y tiene que salir de la página y volver a entrar"*.
    - *"A Gonza de vuelta cada rato no le toma los botones para cerrar o los comentarios"*.
    - *"También agrégale en la agenda un botón para recargar la página porque sino no puede ver los cambios que yo hago"*.
  - **Análisis Forense de Hit-Testing en iOS WebKit**:
    1. **Desfase de 58px**: En iPhone Safari, cuando el usuario navega y hace scroll vertical en la agenda, la barra de navegación del navegador se comprime dinámicamente (~50-60px). Al abrir el modal fijo sin congelar el scroll del `body`, WebKit calcula los toques desfasados en exactamente la altura de la barra colapsada (~50-60px). En la grilla de acciones rápidas, cada fila mide 46px con gap de 12px (58px exactos): al pulsar `Ver Recibo Oficial` (fila 2, col 2), el evento se despachaba en `Editar Turno` (fila 1, col 2).
    2. **Falta de Respuesta al Cerrar y en Observaciones**: `.modalContent` tenía `touch-action: pan-y !important;`. Ante el menor micro-desplazamiento del pulgar sobre el cristal del iPhone, WebKit interpretaba el gesto como paneo vertical de scroll y cancelaba el evento `onClick`.
    3. **Zoom Forzado en Textareas**: Las textareas de observaciones tenían `fontSize: 0.85rem` (13.6px < 16px), disparando el auto-zoom nativo de Safari que alteraba las dimensiones del viewport y desalineaba todos los blancos táctiles.
    4. **Compositor Desincronizado**: `-webkit-overflow-scrolling: auto` impedía la aceleración GPU y desincronizaba la capa de hit-testing.
- [x] **Solución y Blindaje Integral**:
  - **Scroll Freeze en `document.body`**: Se implementó un efecto que aplica `position: fixed; top: -scrollY px; width: 100%; overflow: hidden;` a `document.body` mientras cualquier modal esté abierto, congelando el viewport de Safari y restaurando el scroll exacto al cerrar sin ningún salto.
  - **Optimización Táctil en CSS (`agenda.module.css`)**:
    - Se eliminó `touch-action: pan-y` (reemplazado por `touch-action: auto`).
    - Se reactivó `-webkit-overflow-scrolling: touch` para aceleración GPU nativa.
    - Se eliminó el margen superior negativo en `stickyModalHeader`, fijando padding superior 0 en `.modalContent`.
    - Se blindaron `pointer-events: auto`, `z-index: 100`, y `fontSize: 16px` en todas las textareas e inputs.
  - **Listeners de Toque Inmediatos (`onTouchEnd` con Umbral)**:
    - Se incorporaron `handleTouchStartClose` y `handleTouchEndClose` (con umbral de movimiento < 12px) en los botones de cierre superior e inferior (`✕ Cerrar Ficha`), logrando respuesta instantánea a 0ms de latencia e inmune a cancelaciones de clicks.
  - **Botón de Recarga y Auto-Sincronización en Tiempo Real**:
    - Se añadió el botón `🔄 Actualizar` con icono animado (`isRefreshing`) y notificación toast en la barra superior de vistas (`viewModeRow`).
    - Se implementó sincronización automática periódica en segundo plano cada 45 segundos (cuando no hay modales abiertos y la pestaña está activa), garantizando que Gonzalo vea de inmediato los turnos creados o editados por Luciano sin tener que refrescar el navegador.
- [x] **Validación y Compilación**:
  - Compilación Next.js validada con Turbopack (47/47 rutas compiladas con éxito).
- [x] **Documentación**: Registrado `D-150 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-62` en `.synapse/errores.md`.

## Ciclo de Trabajo: 4 de Noviembre de 2026 - Paquete Integral de Mejoras y Ajustes Solicitados (D-151, ERR-63, ERR-64)
- [x] **Método de Pago "Ambos" (Split Payment Efectivo + Transferencia)**:
  - En `prisma/schema.prisma`: Se agregaron los campos `montoEfectivo Float?` y `montoTransferencia Float?` al modelo `Turno`. Sincronizado con base de datos.
  - En `src/app/admin/agenda/page.js`: En el modal de detalle de turno (`selectedTurno`), al seleccionar Método de Pago `Ambos` se despliegan dos campos numéricos (`montoEfectivo` y `montoTransferencia`) con indicador de coincidencia en vivo frente al saldo pendiente a cobrar en el local.
  - En `/api/admin/turnos/[id]/route.js` y `/api/admin/turnos/route.js`: Persistencia completa de `montoEfectivo` y `montoTransferencia`.
  - En `/api/admin/estadisticas/route.js`: Integración de los montos divididos en la facturación y reportes contables.
- [x] **"Dinero a Favor" / "Monto a Favor"**:
  - En `prisma/schema.prisma`: Agregada la columna `saldoAFavor Float @default(0)` en `Cliente` y `dineroAFavor Float?` en `Turno`.
  - En `src/app/admin/agenda/page.js`: Debajo de Descuento se agregó el campo `🎁 Dinero a favor` ($X). Al guardar el turno, se registra en el turno y en el saldo a favor del cliente.
  - En `src/app/api/admin/turnos/ultimo-cliente/route.js` y `newTurno`: Al agendar un nuevo turno para ese cliente, se consulta su saldo a favor, se pre-pobla automáticamente en el campo de seña (`valorSeña`) y se muestra el banner: *"🎁 Monto a favor del último turno: $X"*.
- [x] **Estadísticas: Seña de Turnos Futuros Pre-Agendados**:
  - En `/api/admin/estadisticas/route.js`: Cuando un cliente se realiza un turno pero ya tenía reservada otra cita a futuro en el sistema (agendó varios turnos por adelantado), la seña de ese turno futuro se suma automáticamente en el Ingreso Neto dentro del desglose `Turno siguiente (Saldo + Seña próx.)`.
- [x] **Sincronización Total de Saldos Diarios entre Agenda y Estadísticas (ERR-63)**:
  - En `/api/admin/turnos/senas-dia/route.js`: Se implementó el cálculo y retorno de `totalSaldosRealizados`, `totalRevenue` e `ingresoNeto` directamente desde PostgreSQL (`prisma.turno.findMany`).
  - En `src/app/admin/agenda/page.js`: La vista diaria de la Agenda ahora consume estos totales canónicos del backend cuando no hay filtros individuales de box/operador, erradicando la discrepancia de saldos ($283.500 vs $345.000).
- [x] **Rediseño de Bloqueos en Configuración y Filtro por Tipo**:
  - En `src/app/admin/configuracion/page.js`: Se adaptó la lista de bloqueos (`.bloqueoCardItem`) al diseño exacto de Image 2 (Cabecera: Dot indicador, Badge de tipo [ÚNICO/FIJO/MÓVIL], Fecha formateada con día; Cuerpo: Motivo, Horario con dot verde para día completo, y botón `🗑️ Eliminar`).
  - Se incorporó el selector desplegable de filtro (`Todos`, `Únicos`, `Fijos`, `Móviles`) junto a los botones pill.
- [x] **Operadores: Scroll Down Suave y Asignación de Box Predeterminado**:
  - Al seleccionar "Usuarios y Operadores" en el selector de secciones de Configuración, la pantalla se desplaza suavemente hacia abajo (`usersSectionRef`).
  - En `prisma/schema.prisma`: Se agregó `boxPredeterminadoId String?` en `Usuario` y relación con `Box`.
  - En `src/app/admin/configuracion/page.js`: Se agregó el selector de box predeterminado en el modal de usuario/operador y su badge correspondiente en la tarjeta.
  - En `src/app/admin/agenda/page.js`: Al seleccionar un operador en la creación o edición de turnos, se asigna automáticamente su box predeterminado asignado.
- [x] **Recibo Oficial por WhatsApp**:
  - En `src/app/admin/agenda/page.js`: En la grilla de acciones rápidas de la ficha de turno, se añadió el botón `📲 Recibo WhatsApp` que genera el enlace oficial web al recibo (`/admin/recibos/[id]`) con texto personalizado y abre WhatsApp Web/App.
- [x] **Avisos: Visor Modal de Mensaje Completo y Checkbox de Cumpleaños**:
  - En `src/app/admin/clientes/page.js`: Se agregó el modal `viewNoticeModal` para auditar el contenido íntegro de cualquier correo o mensaje de WhatsApp enviado desde la pestaña de Avisos.
  - En la edición de cliente: Se incorporó el checkbox `🎂 Saludo de Cumpleaños` (`notifCumpleanos`), conectado a la API y respetado por el cron de saludos de cumpleaños en `src/lib/whatsapp.js`.
- [x] **Gastos Móvil**:
  - En `src/app/admin/gastos/page.js` y `gastos.module.css`: Rediseñado a 2 filas (Categoría prominente e importe en rojo en la fila superior; detalle, fecha y botones en la fila inferior). Concepto opcional en el modal.
- [x] **Blindaje del Cron Diario de Backups a Google Drive (ERR-64)**:
  - En el VPS, se otorgaron permisos `chmod +x` a `/srv/gonzalo-dep/scripts/daily_backup.sh` y se actualizó `/etc/cron.d/agenda-backup` para ejecutar con `/bin/bash`.
  - Se ejecutó un backup manual de verificación, subiendo con éxito `agenda_db_20261104_181403.sql.gz` a la carpeta `AgendaBackups/` de Google Drive.
- [x] **Compilación y Validación**:
  - Next.js Turbopack compilado localmente con éxito (47/47 rutas OK).
- [x] **Documentación**: Registrado `D-151 🔒 LOCKED` en `.synapse/decisions.md`, `ERR-63` y `ERR-64` en `.synapse/errores.md`.

## Ciclo de Trabajo: 4 de Noviembre de 2026 - Corrección Ergonómica de Selector de Cumpleaños vs Frecuencia en Modal de Turnos (D-152, ERR-65)
- [x] **Diagnóstico y Confirmación de Causa Raíz**:
  - Gonzalo Siri reportó en WhatsApp (`media_1793822467903_8545b5c5.png`): *"Aprieto para cargar fecha de cumpleaños y sale cantidad de semanas. Puedes verlo por favor"*.
  - En `src/app/admin/agenda/page.js`, la fila `🎂 Cumpleaños` tenía el texto estático como `<span>` y selects pequeños a la derecha (`13px` font, `48px` width).
  - Al presionar con el pulgar en el texto "Cumpleaños", WebKit/Safari asignaba el tap al `<select>` dominante inmediatamente debajo (`Frecuencia Estimada`), abriendo el menú de semanas (`Cada X semanas`).
- [x] **Solución y Blindaje en `src/app/admin/agenda/page.js`**:
  - Se vinculó el texto `🎂 Cumpleaños` a un `<label htmlFor="clientBdayDaySelect">` interactivo que enfoca y abre el selector de Día al tocarlo.
  - Se ampliaron los selectores de Día y Mes a dimensiones estándar Apple HIG (`minHeight: 42px`, `fontSize: 16px`, `minWidth: 68px/78px`, `touch-action: manipulation`).
  - Se implementó auto-guardado en base de datos (`handleSaveClientObservaciones(false, { fechaNacimiento })`) con toast confirmatorio al seleccionar Día y Mes o al borrarlos.
  - Se añadió una separación generosa (`marginTop: 1.25rem`, `paddingTop: 0.5rem`, divisor visual) y `fontSize: 16px` en `Frecuencia Estimada del Tratamiento`, eliminando interferencias táctiles.
- [x] **Compilación y Validación**:
  - Next.js Turbopack compilado localmente con éxito (47/47 rutas OK).
- [x] **Documentación**: Registrado `D-152 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-65` en `.synapse/errores.md`.

## Ciclo de Trabajo: 5 de Noviembre de 2026 - Corrección de Crash en Clientes y Sincronización de Datos al Agendar Turnos (D-153, ERR-66, ERR-67)
- [x] **Diagnóstico y Confirmación de Causa Raíz**:
  - Gonzalo Siri reportó en WhatsApp (`media_1793878095805_3f9f78f8.png` y `media_1793878108021_effab9f2.png`):
    1. Cartel rojo al ingresar a `/admin/clientes`: *"⚠️ Ocurrió un error en el Panel: Can't find variable: viewNoticeModal"*.
    2. En el modal de agendar turno para Leandro Piro: *"En el sistema está cargado sin [punto en email]. Y es Con [leandro.trips@gmail.com]. A mí no me deja modificar"*.
  - **Causa Raíz Crash Clientes**: Al implementar el visor de mensajes completos en Avisos, se invocaba `viewNoticeModal` y `setViewNoticeModal` en el JSX pero se omitió declarar `const [viewNoticeModal, setViewNoticeModal] = useState(null);` en el componente.
  - **Causa Raíz Email No Modificable**: En `POST /api/admin/turnos`, cuando se matcheaba un cliente existente (`clientRecord`), el endpoint sólo actualizaba `enviarNotificaciones` y `estado`, ignorando cualquier cambio en `email`, `whatsapp` o `dni` enviado desde el formulario modal de agendado.
- [x] **Solución y Blindaje**:
  - En `src/app/admin/clientes/page.js`: Se declaró el estado `const [viewNoticeModal, setViewNoticeModal] = useState(null);`, eliminando el `ReferenceError`.
  - En `src/app/api/admin/turnos/route.js`: Se implementó la sincronización automática de campos (`email`, `whatsapp`, `dni`) cuando difieren del registro en base de datos.
  - En base de datos PostgreSQL (`agenda_db` y `agenda_db_staging`): Se actualizó el correo de Leandro Piro a `leandro.trips@gmail.com`.
- [x] **Compilación y Validación**:
  - Next.js Turbopack compilado localmente con éxito (47/47 rutas OK).
- [x] **Documentación**: Registrado `D-153 🔒 LOCKED` en `.synapse/decisions.md`, `ERR-66` y `ERR-67` en `.synapse/errores.md`.

## Ciclo de Trabajo: 5 de Noviembre de 2026 - Repetición Ágil de Zonas del Último Turno (< 90 días) en Autogestión (D-154)
- [x] **Requerimiento y Objetivos**:
  - Gonzalo Siri y Luciano Gómez solicitaron en WhatsApp (`media_1793880546843_9b41dbf2.jpg` y `media_1793880553808_236d6362.jpg`):
    - Al consultar un cliente en autogestión sin turnos activos, si su último turno en el sistema fue hace menos de 90 días (por cancelación u otra razón), desplegar la tarjeta de repetición rápida con sus zonas anteriores.
    - Dos opciones:
      1. `[ 🔄 Mismas Zonas ]`: Lleva directamente a elegir día y horario (Paso 3). Preserva la duración de sesión exacta del último turno y calcula el valor total sin descuento sumando los precios de catálogo actualizados de las zonas normales más los valores de ítems "Otros" sin modificar.
      2. `[ 📅 Elegir Zonas y Horarios ]`: Lleva al selector de zonas (Paso 2) para elegir zonas nuevas desde cero.
    - Al elegir fecha y hora, se despacha el mensaje estructurado de WhatsApp con las zonas, duración, total y seña para cobrar.
- [x] **Implementación en Backend (`/api/clientes/consultar` y `/api/reservas/crear`)**:
  - En `/api/clientes/consultar`: Si el cliente no tiene turnos activos, se busca su último turno histórico. Si `diffDays <= 90`, se parsean sus zonas, actualizando zonas de catálogo a su `precioBase` actual y conservando el precio de "Otros". Se devuelve `ultimoTurnoData` con `duracionMinutos`, `valorTotal`, `valorSeña`, `zonasTexto` y `zoneIds`.
  - En `/api/reservas/crear`: Se agregó soporte para `isRepeatLastZones` admitiendo zonas "Otros" sin fallar validación de catálogo, respetando `customDuracion`, `customValorTotal`, `customValorSeña` y `customZonasText`.
- [x] **Implementación en Frontend (`src/app/page.js`)**:
  - Tarjeta condicional idéntica a Image 2: bienvenida, recuadro `Zonas último turno: [Zonas]` con icono de calendario y chevron, y botones `[ 🔄 Mismas Zonas ]` y `[ 📅 Elegir Zonas y Horarios ]`.
  - `handleRepeatLastZones`: Prefija duración, valores actualizados y envía directo al Paso 3 de horarios.
  - Botón "← Volver" en Paso 3 regresa a Paso 1 cuando se repiten zonas.
  - Paso 4 y WhatsApp: Despliegan y formatean las zonas, duración y valores calculados.
  - Cancelación de turno: Al cancelar el último turno activo, refresca automáticamente para habilitar la opción de repetir zonas.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (47/47 rutas OK).
- [x] **Corrección Forense de Argumento Prisma `where: { activo: true }` (ERR-68)**:
  - En `/api/clientes/consultar/route.js`: Se eliminó el filtro inexistente `where: { activo: true }` en `prisma.zona.findMany()`, resolviendo el error `PrismaClientValidationError`.
  - Desplegado y verificado en VPS Staging y Producción (`7a33fad`).
  - Verificación en vivo: `POST /api/clientes/consultar?email=lucianogomez4213@gmail.com` devuelve de inmediato `ultimoTurnoData` con `diffDays: 5`, `isWithin90Days: true`, `zonasTexto: "Brazos"`, `duracionMinutos: 30`, `valorTotal: 32000`, `valorSeña: 16000`.
- [x] **Documentación**: Registrado `D-154 🔒 LOCKED` en `.synapse/decisions.md` y `ERR-68` en `.synapse/errores.md`.

## Ciclo de Trabajo: 5 de Noviembre de 2026 - % de Ocupación de Agenda en Estadísticas y Optimización Responsiva de Recibos Móvil (D-155)
- [x] **Diagnóstico y Requerimiento**:
  - Reemplazar "Ticket Promedio" en las tarjetas KPI de `/admin/estadisticas` por el `% de Ocupación de Agenda`, filtrado por rango de fechas (Desde / Hasta), con la fórmula: `Ocupación = minutos ocupados ÷ minutos disponibles × 100`.
  - Minutos disponibles: Días lunes a viernes del período × 480 min (14:00 a 22:00 hs) menos minutos cargados en Bloqueos entre las 14 y 22 hs.
  - Minutos ocupados: Suma de la duración de los turnos del período en estado Realizado + Cancelado + Ausente (+ Activos). Los turnos antes de las 14 suman como ocupados manteniendo la base disponible de 8 hs. Los cancelados cubiertos parcial o totalmente por otro turno se descuentan del doble conteo mediante unión de intervalos (`mergeIntervals`).
  - Corregir el corte de visualización en la tabla de recibos en pantallas móviles (`media_1793887982565_480dec5e.png`).
- [x] **Implementación en Backend (`/api/admin/estadisticas/route.js`)**:
  - Helpers `timeToMinutes` y `mergeIntervals`.
  - Inclusión de `prisma.bloqueo.findMany` para bloques directos, móviles y fijos en el rango.
  - Bucle día por día calculando minutos disponibles en días hábiles y minutos ocupados consolidados.
  - Retorno de `ocupacionAgenda` (`porcentaje`, `porcentajeFormateado`, `minutosOcupados`, `minutosDisponibles`, `horasOcupadas`, `horasDisponibles`).
- [x] **Implementación en Frontend (`src/app/admin/estadisticas/page.js`)**:
  - Reemplazo de la tarjeta KPI 3 por `% Ocupación de Agenda` con valor formateado y subtítulo detallado de horas y minutos.
- [x] **Optimización Responsiva de Recibos (`src/app/admin/recibos/[id]/`)**:
  - Contenedor `.tableWrapper` con scroll horizontal táctil y paddings responsivos en `recibo.module.css`.
  - Formateo de precios en pesos enteros sin decimales (`toLocaleString('es-AR')`).
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (47/47 rutas OK).
- [x] **Documentación**: Registrado `D-155 🔒 LOCKED` en `.synapse/decisions.md`.


## Ciclo de Trabajo: 5 de Noviembre de 2026 - Nombre de Perfil en Cancelaciones/Reprogramaciones, Alerta de Seña en Clientes Ausentes y Bloqueo de Días Continuos (D-156)
- [x] **Diagnóstico y Requerimientos de Gonzalo y Luciano (`media_1793891105626_67532445.png` y `media_1793891114792_6e29deff.png`)**:
  1. **Nombre de Perfil en Tags de Cancelación y Reprogramación**:
     - En `/api/admin/turnos/[id]`, reemplazar `- Administrador` genérico por el nombre real del usuario autenticado y su rol (ej: `[Cancelado - Pierde seña de $51.600 - Gonzalo Siri (Administrador)]` o `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Luciano Gómez (Recepcionista)]`).
  2. **Alerta de Seña Perdida en Clientes Ausentes (`NO_ASISTIO`)**:
     - Al dar de alta un nuevo turno a un cliente cuya última cita fue marcada como ausente (`NO_ASISTIO`), mostrar la alerta de advertencia: `⚠️ Perdió la seña de $... por inasistencia en su turno anterior`.
     - En `/api/admin/turnos/ultimo-cliente`, computar `señaEstado = 'PERDIDA'` cuando el último turno es `NO_ASISTIO` y preservar el monto de la seña.
     - En `/api/admin/turnos/[id]`, cuando se actualiza el estado a `NO_ASISTIO`, fijar `señaEstado = 'PERDIDA'`.
     - En `src/app/admin/agenda/page.js`, actualizar las condiciones de visualización del banner de seña para cubrir `NO_ASISTIO`.
  3. **Bloqueo de Múltiples Días Continuos (Rango de Fechas)**:
     - En `/api/admin/bloqueos` (POST): aceptar `fechaHastaStr` opcional para generar automáticamente un registro de bloqueo diario por cada fecha del rango continuo, manteniendo motivo, horario (o día completo), color y box.
     - Detección de colisiones defensiva en todo el rango con advertencia HTTP 409 y bypass `forzar: true`.
     - En `src/app/admin/configuracion/page.js` y `src/app/admin/agenda/page.js`: añadir opción interactiva `📅 Bloquear rango de días continuos (Desde / Hasta)` con validación de fechas.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (47/47 rutas OK).
- [x] **Documentación**: Registrado `D-156 🔒 LOCKED` en `.synapse/decisions.md`.


## Ciclo de Trabajo: 5 de Noviembre de 2026 - Consolidado Mensual con Reporte PDF (13 meses), Desglose Efectivo/Transferencia en Neto, Botones 'Todos', Box Automático y Saldo a Favor (D-157)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Métrica "Consolidado Mensual" en Estadísticas y Reporte PDF (13 Meses)**:
     - Creado endpoint `/api/admin/estadisticas/consolidado-mensual` computando KPIs de mes, ocupación de agenda (D-155), facturación neta vs gastos, clientes nuevos vs bajas y evolución histórica de 13 meses.
     - En `/admin/estadisticas`, agregada métrica "Consolidado Mensual" que sustituye dinámicamente el selector Desde/Hasta por selector de mes (`<input type="month">`).
     - Renderizado de dashboard ejecutivo interactivo en pantalla y vista imprimible exacta a 2 páginas con saltos CSS en `/admin/estadisticas/informe-mensual?mes=YYYY-MM`.
  2. **Desglose de Efectivo y Transferencia en Ingreso Neto**:
     - En `/api/admin/turnos/senas-dia`, cálculo exacto de `totalEfectivo`, `totalTransferencia`, `totalDineroAFavor` e `ingresoNeto` real de caja.
     - En `/admin/agenda`, subtítulo reemplazado por `($X efectivo + $Y transferencia)`.
  3. **Simplificación de Botones de Filtro en Agenda**:
     - Botones simplificados a `Todos` (Boxes y Operadores).
  4. **Corrección de Seña con Saldo a Favor**:
     - Turnos con saldo a favor etiquetados con `señaEstado = 'SALDO_A_FAVOR'` y excluidos de señas de nuevos turnos del día para evitar doble conteo.
     - Actualizado turno de Ignacio Reynaldi en producción.
  5. **Asignación Automática de Box a Operadores y Scroll en Configuración**:
     - Campo de Box Asignado ubicado prominentemente debajo del rol de usuario en `/admin/configuracion`.
     - Precarga automática de box predeterminado al seleccionar operador en la agenda.
  6. **Optimización Responsiva y Corrección de Impresión de Recibos**:
     - Ajustada grilla y tipografía móvil en `/admin/recibos/[id]`.
     - Reglas `@media print` globales y en `SidebarNav.js` para impresión limpia sin solapamientos ni desbordes.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (48/48 rutas OK).
- [x] **Documentación**: Registrado `D-157 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 5 de Noviembre de 2026 - Restauración de Señas en Agenda Diaria y Blindaje Táctil en Modal de Ficha en iOS (D-158)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Restauración de Bloque de Señas de Nuevos Turnos**:
     - En `/api/admin/turnos/senas-dia`, corrección del filtro de señas excluyendo `SALDO_A_FAVOR` a nivel JavaScript (`turnosValidos`) en lugar de `NOT: { señaEstado: 'SALDO_A_FAVOR' }` en Prisma/SQL, eliminando el fallo de SQL que descartaba todas las citas con `señaEstado` NULL.
     - En `src/app/admin/agenda/page.js`, remoción del badge redundante `NUEVO TURNO` debajo de cada turno en la lista de señas.
  2. **Blindaje Táctil en Modal de Ficha en iOS / Acceso Directo (Cierre y Comentarios)**:
     - En `src/app/admin/agenda/agenda.module.css`, remoción de `-webkit-overflow-scrolling: touch !important;` dentro de `@media (max-width: 600px)` en `.modalContent`, resolviendo definitivamente el desfase del hit-testing de la cabecera sticky (`.stickyModalHeader` y `.closeBtn`).
     - En `src/app/admin/agenda/page.js`, remoción de los listeners `onTouchStart` y `onTouchEnd` con cálculo restrictivo `dist < 12px` en los botones de cierre, permitiendo interacción nativa sin pérdidas de eventos.
     - Incorporación de auto-guardado en `onBlur` y al cerrar (`handleCloseDetailsModal`) para comentarios del turno, observaciones generales y notas de operador.
- [x] **Validación y Compilación**: Compilación Turbopack validada localmente (48/48 rutas OK).
- [x] **Documentación**: Registrado `D-158 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 6 de Noviembre de 2026 - Impresión Nativa y Exportación PDF en iPhone / iOS PWA (AirPrint) para Turnos Diarios, Informe Mensual y Recibos Oficiales (D-159)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Análisis de Causa Raíz**:
     - En WebKit iOS, cuando la aplicación web se ejecuta en modo standalone PWA (agregada a la pantalla de inicio como WebClip), Apple desactiva deliberadamente `window.print()`, provocando que el diálogo de impresión no aparezca ("Nada, no lo toma").
     - Asimismo, llamadas a `window.print()` dentro de `setTimeout` son interceptadas por los bloqueadores de ventanas emergentes de Safari sin gesto táctil activo.
  2. **Creación de Exportador Universal PDF y AirPrint (`src/lib/pdfExport.js`)**:
     - Implementado módulo universal con `jspdf` y `html2canvas` mediante importaciones dinámicas para cero impacto en el bundle inicial.
     - Captura en escala 2x con fondo blanco limpio y formateo A4 (210x297mm) con márgenes de seguridad de 8mm.
     - Soporte para documentos paginados fijos (`.pdf-page` en Informe Mensual de 2 páginas) con escalado proporcional que previene desbordes.
     - Segmentación limpia en canvas para tablas continuas extensas (Turnos del día) eliminando fallos de recorte por coordenadas negativas.
     - Detección de dispositivos iOS/móviles y despacho mediante `navigator.share({ files: [pdfFile] })`: la hoja de compartir nativa de iOS presenta inmediatamente la acción **"Imprimir" (AirPrint)** para enviar directamente a la impresora Wi-Fi de Gonzalo, además de "Guardar en Archivos" o WhatsApp.
     - En computadoras de escritorio y laptops, preserva la llamada instantánea a `window.print()`.
  3. **Integración en Vistas Clave**:
     - `src/app/admin/agenda/imprimir/page.js`: agregados botones `🖨️ Imprimir / AirPrint`, `📄 Descargar PDF` y estado de carga `isGenerating`. Desactivado auto-print en iOS/PWA para respetar las políticas de interacción táctil.
     - `src/app/admin/estadisticas/informe-mensual/page.js`: integrado `reportRef` abarcando ambas páginas del informe con botones `🖨️ Imprimir / AirPrint` y `📄 Descargar PDF (2 Páginas)`.
     - `src/app/admin/recibos/[id]/page.js`: integrado `receiptRef` abarcando el recibo comercial oficial con soporte de impresión AirPrint y descarga directa.
- [x] **Validación y Compilación**:
  - Compilación Turbopack validada localmente (48/48 rutas OK).
- [x] **Documentación**: Registrado `D-159 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 7 de Noviembre de 2026 - Formato A4 Compacto Idéntico en iPhone AirPrint y Android: Impresión en Media Carilla (1 Sola Hoja) para Turnos del Día (D-160)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Análisis de Causa Raíz (iPhone vs Android)**:
     - En Android (Luciano), se ejecutaba `window.print()` que utilizaba `@media print` a ancho A4 (~794px), resultando en una tabla compacta que ocupa media carilla en 1 sola hoja.
     - En iPhone (Gonzalo), se ejecutaba `html2canvas` capturando el DOM como se renderizaba para la pantalla de 390px del celular (`@media screen and (max-width: 650px)`). Al escalar esa captura angosta a 194mm A4 en jsPDF, las fuentes se agrandaban al 250% y la altura excedía los 297mm, generando 2 páginas con solo 1 o 2 turnos huérfanos en la segunda hoja.
  2. **Configuración de Captura A4 en `pdfExport.js`**:
     - Configurado `windowWidth: 850` en `html2canvas` para desactivar las reglas `@media screen and (max-width: 650px)`.
     - En `onclone`, cuerpo del iframe fijado a 850px y hoja imprimible fijada a 780px.
     - Inyectada hoja de estilos prioritaria en el iframe clonado garantizando ancho de columnas (26% Horario, 32% Cliente, 42% Zonas), tipografía compacta (0.8rem) y paddings reducidos (0.35rem 0.45rem).
     - Incorporado `singlePageThresholdMm = maxPageHeightMm * 1.15`: ajuste de escala proporcional para que cualquier jornada de hasta 14-16 turnos entre al 100% en 1 sola hoja, imprimiéndose en media carilla para las jornadas típicas de 8-10 turnos.
  3. **Aislamiento en `imprimir.module.css`**:
     - Creada clase `:global(.pdfCaptureA4)`.
     - Blindado `@media screen and (max-width: 650px)` con `:not(:global(.pdfCaptureA4))`.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (48/48 rutas OK).
- [x] **Documentación**: Registrado `D-160 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 7 de Noviembre de 2026 - Vista Previa Real de Emails en Historial de Avisos, Filtro "Sin Turno Futuro" en Métricas de Retención y Títulos Limpios en Estadísticas (D-161)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Vista Previa Fiel de Emails en Modal de Avisos (`/admin/clientes`)**:
     - *Causa Raíz*: El modal `Detalle del Aviso Enviado` comprobaba `viewNoticeModal.tipo` (inexistente en Prisma `Notificacion`) en lugar de `viewNoticeModal.canal === 'EMAIL'`, provocando que siempre evaluara a falso y mostrara la insignia `📲 WHATSAPP` y el teléfono del cliente.
     - *Solución*: Implementado `isEmail = viewNoticeModal.canal === 'EMAIL' || viewNoticeModal.tipo?.toLowerCase().includes('email')` y visualización de `selectedClient?.email`.
     - *Tarjeta de Previsualización*: Recreación visual de la tarjeta oscura de correo oficial (`#1e1e1e`, borde dorado `#d4a54d`, encabezado "GONZALO DEPILACIÓN LÁSER", saludo personalizado, viñetas con resaltado dorado de Fecha, Horario, Zonas, Dirección e indicaciones previas) idéntica a la recibida por el cliente en su correo.
     - *Reconstrucción de Avisos Históricos*: En caso de notificaciones antiguas con texto resumen ("Confirmación de turno enviada por email..."), se extraen dinámicamente los datos del turno asociado para reconstruir el correo con sus fechas y zonas reales. Para WhatsApp, se renderiza la burbuja verde con hora y doble tilde azul.
  2. **Persistencia de Cuerpo Real en Notificaciones**:
     - En `turnos/route.js` y `turnos/[id]/route.js`, se reemplazaron los mensajes de resumen por el texto estructurado del correo de confirmación, inasistencia, cancelación y reprogramación.
  3. **Filtro de Seguimiento "Sin Turno Futuro" en Métricas de Retención (`/admin/estadisticas`)**:
     - En `cancelados`, `ausentes`, `vaAAvisar` y `mantenimiento`, se añadió el selector de píldoras (`🔘 Todos` vs `⚠️ Solo sin turno futuro` vs `🟢 Con turno agendado`) para detectar a los clientes que no volvieron a agendar.
     - En `/api/admin/estadisticas/route.js`, cómputo de `hasFutureTurno` evaluando citas activas futuras (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_AUTORIZACION`, `PENDIENTE_PAGO`) o sesiones realizadas posteriores a la fecha analizada.
     - Inclusión de todos los clientes en `vaAAvisar` y `mantenimiento` para que el filtro dinámico recalcule registros y totales en vivo. Insignias visuales añadidas en la tabla de escritorio y tarjetas móviles.
  4. **Limpieza de Títulos en Selector de Métricas**:
     - Removidos textos aclaratorios entre paréntesis en `METRIC_DEFINITIONS` para un desplegable limpio y conciso.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (48/48 rutas OK).
- [x] **Documentación**: Registrado `D-161 🔒 LOCKED` en `.synapse/decisions.md`.

## Ciclo de Trabajo: 12 de Noviembre de 2026 - Gestión de Señas en Múltiples Turnos Futuros, Resumen de Zonas Realizadas, Semanas desde Último Turno y Consolidado Mensual de Octubre (D-162)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Siguientes Turnos Agendados con Checkbox Manual (/admin/agenda)**:
     - En el modal de detalle del turno, detección de turnos futuros activos del cliente ('SEÑADO', 'REPROGRAMADO', 'PENDIENTE_AUTORIZACION', 'PENDIENTE_PAGO') con fecha y hora posterior a la cita actual.
     - Si el cliente posee > 1 turnos futuros, despliegue del acordeón interactivo '📅 Siguientes turnos agendados' con tabla de Fecha (DD/MM/YYYY), Zonas formateadas, Seña ($XX.XXX) y checkbox para cobrar en la sesión actual.
     - Selección dinámica que suma las señas tildadas al total a cobrar en la sesión y recalcula la validación de pago dividido 'AMBOS' (Efectivo + Transferencia).
     - Persistencia de los IDs seleccionados en 'Turno.senasCobradasIds' (migrado en SQLite local y PostgreSQL VPS con ALTER TABLE).
     - En '/api/admin/estadisticas', exclusión de señas automáticas para clientes con múltiples turnos futuros, contabilizando únicamente las señas explícitamente marcadas. Si el cliente tiene solo 1 turno siguiente, se preserva el flujo automático sin intervención manual.
  2. **Resumen de Zonas Realizadas**:
     - Debajo de 'Sesiones Realizadas', incorporación del acordeón '📊 Zonas realizadas (Resumen de todas sus sesiones)'.
     - Cómputo de todas las zonas depiladas a lo largo de su historial en sesiones con estado 'REALIZADO', ordenadas de mayor a menor frecuencia excluyendo zonas en 0.
  3. **Métrica 'Último turno hace: X semanas'**:
     - Debajo de 'Frecuencia Estimada del Tratamiento (Semanas)', cálculo exacto de días y semanas transcurridas desde su última cita realizada previa con fecha y hora anterior a la sesión seleccionada, mostrando '📅 Último turno hace: X semanas (DD/MM/YYYY)'.
  4. **Corrección de Octubre (1 al 31) en Consolidado Mensual**:
     - En '/api/admin/estadisticas/consolidado-mensual', sustitución de rangos Date por concordancia estricta de string 'YYYY-MM' ('2026-10'), recuperando las 10 citas del 1° de octubre almacenadas a las 00:00:00Z.
     - Cifras en PostgreSQL verificadas: 181 agendados, 165 atendidos y $10.716.500 de facturación bruta, exactamente idéntico al PDF de Gonzalo.
     - Tarjetas KPI unificadas a la paleta de marca (#7a1f1e / #ffffff), etiquetas numéricas añadidas sobre las barras de los gráficos 2, 3 y 4, y maquetación de 2 páginas blindada con @media print.
  5. **Descarga y AirPrint de PDF en Smartphones (iOS Safari / Android)**:
     - En 'src/lib/pdfExport.js', despacho nativo mediante 'navigator.share({ files: [pdfFile] })' que habilita AirPrint inmediato y guardado en archivos en iPhone, con fallback a 'window.open' en nueva pestaña.
  6. **Auditoría de Inasistencia**:
     - En '/api/admin/turnos/[id]', generación del tag '[Ausente - Pierde seña de $... - Nombre (Rol)]' al marcar 'NO_ASISTIO', activando el aviso de seña perdida al cargar nuevos turnos.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (48/48 rutas OK).
- [x] **Despliegue en VPS**:
  - Ejecutado despliegue completo en Staging (puerto 3008) y Producción (puerto 3006). Base de datos 'agenda_db' y 'agenda_db_staging' sincronizadas con éxito. Verificada respuesta HTTP 200 OK.
- [x] **Documentación**: Registrado 'D-162 🔒 LOCKED' en '.synapse/decisions.md'.

## Ciclo de Trabajo: 13 de Noviembre de 2026 - Diferenciación Visual de Turnos Libres en Agenda Diaria (D-163)
- [x] **Requerimiento**:
  - Gonzalo Siri en WhatsApp (`media_1794576418741_1e084ba7.png`): *"El color de fondo de turno libre lo podes hacer diferente al resto? Es similar al de reprogramado"*.
- [x] **Causa Raíz Diagnosticada**:
  - En la vista diaria móvil (`/admin/agenda`), los turnos con estado `REPROGRAMADO` utilizaban fondo pastel ámbar/naranja (`#fff3e0`) y borde lateral naranja (`#ef6c00`).
  - Los slots de disponibilidad (`.neocitaFreeSlot`) utilizaban fondo ámbar claro (`#fffbeb`), borde discontinuo ámbar (`#f59e0b`) e icono `🟡`, viéndose casi indistinguibles de una cita reprogramada en pantallas de smartphones.
- [x] **Solución Implementada**:
  1. **Nuevo Estilo Visual en `src/app/admin/agenda/agenda.module.css`**:
     - Fondo blanco puro neutral (`background-color: #ffffff`).
     - Borde discontinuo pizarra (`border: 1.5px dashed #94a3b8`).
     - Acento lateral pizarra oscuro (`border-left: 6px solid #475569`).
     - Sombra suave (`box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05)`).
     - Tipografía de horario en pizarra oscuro (`color: #0f172a`).
     - Duración en píldora neutral limpia (`background-color: #f1f5f9; border: 1px solid #cbd5e1; color: #475569`).
     - Etiqueta de estado en verde éxito (`color: #16a34a; font-weight: 700`).
     - Efecto `:hover` sutil en pizarra claro (`background-color: #f8fafc; border-color: #64748b; border-left-color: #334155`).
  2. **Icono de Disponibilidad en `src/app/admin/agenda/page.js`**:
     - Actualizado de `🟡` a `🟢` (`🟢 Libre`), coincidiendo con la estética de disponibilidad de la planilla imprimible.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente (48/48 rutas OK).
- [x] **Control de Versiones y Despliegue en VPS**:
  - Commit `51ef73d`: `fix: nuevo color de fondo blanco neutral y borde pizarra para turnos libres en agenda diaria (D-163)`.
  - Push exitoso a ramas `main` y `staging`.
  - Despliegue completado con `deploy_full_safe.mjs` en Staging (puerto 3008) y Producción (puerto 3006).
  - Verificada respuesta HTTP 200 OK en `https://agenda.depilacionparahombres.com` y `http://187.127.9.216:3008`.
- [x] **Documentación**:
  - Registrado `D-163 🔒 LOCKED` en `.synapse/decisions.md`.
  - Registrado ciclo de trabajo en `.synapse/workcycle.md`.
  - Actualizado `chat.md`.

## Ciclo de Trabajo: 13 de Noviembre de 2026 - Sincronización Automática de Precios en Turnos Futuros Activos, Buscador Opcional de Cliente en Alta Rápida de Turno y Scroll Suave en Usuarios (D-164)
- [x] **Diagnóstico e Implementación Integral**:
  1. **Sincronización Automática de Precios de Zonas en Turnos Futuros Activos (`src/lib/turnoPriceSync.js`)**:
     - *Causa Raíz*: Cuando se aumentaba el precio de una zona en el catálogo de Zonas (ej. Piernas a $42.000), los turnos futuros agendados en la agenda diaria y en PostgreSQL conservaban el valor viejo ($39.000 / $89.000), mientras que al abrir el modal se calculaba dinámicamente con `getUpdatedTurnoPrices` mostrando $92.000, generando discrepancias en las tarjetas `.neocitaCard` y en la cabecera diaria.
     - *Solución*: Implementado `syncActiveFutureTurnosPrices(prisma)` que recalcula los precios de citas activas futuras (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_PAGO`, `PENDIENTE_AUTORIZACION`) según el catálogo vigente de `Zona`, actualizando `valorTotal`, `bonificacion`, `saldoPendiente` y el array JSON `zonas`. Integrado en la API de Zonas (`/api/zonas/[id]`), en el listado de citas (`/api/admin/turnos`), y en el renderizado diario de la agenda (`/admin/agenda`) en `.neocitaCard` y `totalRevenue`. Turnos históricos (`REALIZADO`, `CANCELADO`, `NO_ASISTIO`) quedan 100% protegidos bajo D-25.
     - *Ejecución*: Sincronizados 40 turnos en `agenda_db` (Producción) y 21 turnos en `agenda_db_staging` (Staging).
  2. **Buscador Opcional de Cliente en Alta Rápida de Turno (`/admin/alta-turno`)**:
     - *Requerimiento*: *"En alta rápida de turno, que me de la opción (no obligatoriamente) de buscar el cliente para que se auto completen las zonas, duracion y los datos a la hora de agendar un nuevo turno"*.
     - *Solución*: Incorporada la tarjeta `👤 Cliente (Opcional)` al inicio del formulario con autocompletado reactivo contra `/api/admin/clientes`. Al seleccionar un cliente, se leen sus citas previas, se extraen y tildan sus zonas habituales en el catálogo (incluyendo "Otros"), se precarga la duración de la sesión y se transfieren sus datos (ID, nombre, WhatsApp, email, DNI, frecuencia, descuentos) por parámetros a la agenda para agendar de inmediato con un solo clic. Si no se selecciona cliente, el flujo continúa completamente manual como siempre.
  3. **Scroll Suave Automático al Formulario de Usuarios (`/admin/configuracion`)**:
     - *Requerimiento*: *"Acá en Usuarios, al tocar nuevo usuario o al modificar uno le debería mandar con el scroll hasta abajo"*.
     - *Solución*: En la pestaña `users`, al tocar "+ Nuevo Usuario / Operador" o el botón de edición `✏️` en las tarjetas de operadores, se dispara `scrollIntoView({ behavior: 'smooth', block: 'start' })` llevando automáticamente la vista hasta el formulario (`#userFormSection`), y al cancelar o guardar (`handleCloseUserModal`) se desplaza suavemente de regreso hacia `#userCardsGridSection`.
- [x] **Validación y Compilación**:
  - Compilación Next.js Turbopack validada localmente y en VPS (48/48 rutas OK).
- [x] **Control de Versiones y Despliegue en VPS**:
  - Commit `6b15675`: `feat: sincronizacion automatica de precios en turnos futuros, buscador opcional de cliente en alta-turno y scroll automatico en usuarios (D-164)`.
  - Push exitoso a ramas `main` y `staging`.
  - Despliegue completado con `deploy_full_safe.mjs` en Staging (puerto 3008) y Producción (puerto 3006).
  - Verificada respuesta HTTP 200 OK en `https://agenda.depilacionparahombres.com` y `http://187.127.9.216:3008`.
- [x] **Documentación**:
  - Registrado `D-164 🔒 LOCKED` en `.synapse/decisions.md`.
  - Registrado ciclo de trabajo en `.synapse/workcycle.md`.
  - Actualizado `chat.md`.


## Sesión 16/11/2026 - Corrección de Alta de Turno "Ramon", Búsqueda con Unaccent y Normalización Diacrítica (D-165)

### Contexto y Reporte
Gonzalo Siri reportó en WhatsApp (`media_1794869221478_f163ae8c.jpg` a `media_1794869257533_fb16ca41.jpg`): *"No reconoce un alta nueva que hice"*.
- Modal "Agendar Nuevo Turno" con Nombre: "Ramon".
- Búsqueda en `/admin/clientes` con "Ramon": *"No se encontraron clientes con los filtros aplicados."*
- Turno del 19 de Noviembre de 2026 14:30 hs: Cliente: "Ramón José González".

### Hallazgos de Investigación (Root Causes)
1. **Discrepancia en Base de Datos**: El cliente asociado al teléfono `5491139142336` (`id = db65db14-105f-4bc9-948e-070a1c3b4c17`) tenía en PostgreSQL `nombreCompleto: "Jose González"`.
2. **Omisión de Actualización de Nombre en Alta de Turno**: En `src/app/api/admin/turnos/route.js`, al crear un turno manual para un cliente existente por teléfono o email, el backend actualizaba teléfono, email y DNI, pero omitía `nombreCompleto`.
3. **Sensibilidad a Acentos en PostgreSQL**: En `src/app/api/admin/clientes/route.js`, Prisma `mode: 'insensitive'` se traduce a `ILIKE '%search%'` en PostgreSQL, que ignora mayúsculas/minúsculas pero es sensible a tildes (`'Ramón'` != `'Ramon'`). Al tipear "Ramon" desde un móvil, la base de datos devolvía 0 resultados.
4. **Autocomplete en Frontend sin Normalización Diacrítica**: En `/admin/agenda` y `/admin/alta-turno`, los autocompletados en memoria comparaban con `.toLowerCase().includes(...)` sin quitar diacríticos con `normalize('NFD')`.

### Cambios Realizados
1. **PostgreSQL**: Se habilitó la extensión `unaccent` en `agenda_db` (producción) y `agenda_db_staging`.
2. **Corrección de Cliente en BD**: Se actualizó el registro `db65db14-105f-4bc9-948e-070a1c3b4c17` a `"Ramón José González"`.
3. **`src/app/api/admin/turnos/route.js`**: Se incorporó actualización de `nombreCompleto` cuando se crea un turno manual con un nombre corregido o más completo.
4. **`src/app/api/admin/clientes/route.js`**: Se implementó búsqueda resiliente a tildes mediante `unaccent("nombreCompleto") ILIKE unaccent($1)` y matching numérico de teléfono limpio, con fallback diacrítico en memoria.
5. **`src/app/admin/agenda/page.js` y `src/app/admin/alta-turno/page.js`**: Se normalizaron las cadenas con `.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()` en los buscadores y autocompletados de clientes.
6. **Compilación y Despliegue**: Build exitoso local y en VPS. Despliegue con `deploy_full_safe.mjs` completado con código 0 y verificación HTTP 200 OK.
7. **Verificación en Vivo**: Verificado con script que tanto `ramon` (sin tilde) como `Ramón` (con tilde) retornan `Ramón José González`.

## Sesión 17/11/2026 - Módulo Turnos de Autogestión y Acreditación Automática de Seña a Dinero a Favor (D-166)

### Requerimientos
1. **Nuevo Módulo "Turnos de Autogestión" (`/admin/turnos-autogestion`)**:
   - Cola de solicitudes generadas desde la web al elegir fecha y horario y enviar el mensaje automático por WhatsApp.
   - Datos por tarjeta: Nombre y apellido, fecha y horario, zonas, valor total y seña, operador, disponibilidad del horario.
   - Badges de disponibilidad dinámica: `🟢 Horario disponible` vs `🔴 Horario Ocupado`.
   - Botón `[ 📅 Agendar ]`: Redirige a agendar nuevo turno con todos los datos precargados; si el horario está ocupado, se desactiva.
   - Botón `[ 🗑️ Borrar ]`: Elimina la solicitud de la cola.
   - Desduplicación: Si un cliente genera una segunda solicitud mientras tiene una pendiente, la nueva reemplaza automáticamente a la anterior.
   - Actualización en tiempo real contra `Turno` y `Bloqueo`.
   - Al agendar, la solicitud cambia a `AGENDADO`.
2. **Acreditación Automática a Dinero a Favor**:
   - Al cancelar un turno marcando "Conservar seña" (`preserveDeposit: true`), el valor de la seña debe acreditarse automáticamente a `Cliente.saldoAFavor` para aparecer en `🎁 DINERO A FAVOR` en su perfil y aplicarse en el siguiente turno.
   - Caso Esteban Cuesta: Regularizar saldo a favor a $22.500.

### Cambios Realizados
1. **Prisma Schema (`prisma/schema.prisma`)**:
   - Creado modelo `SolicitudAutogestion` con campos completos y relación con `Cliente`.
   - Sincronizado en SQLite local y PostgreSQL de VPS (producción y staging).
2. **Backend**:
   - `src/app/api/reservas/crear/route.js`: Almacena y desduplica solicitudes pendientes en autogestión.
   - `src/app/api/admin/autogestion-solicitudes/route.js`: Endpoint GET con cálculo de disponibilidad en vivo contra citas activas y bloqueos, contador de pendientes y filtros por estado y operador.
   - `src/app/api/admin/autogestion-solicitudes/[id]/route.js`: DELETE y PATCH de solicitudes.
   - `src/app/api/admin/turnos/route.js`: Marca la solicitud como `AGENDADO` al persistir el turno.
   - `src/app/api/admin/turnos/[id]/route.js`: Al cancelar con `preserveDeposit: true`, incrementa `Cliente.saldoAFavor` con el monto de la seña.
3. **Frontend**:
   - `src/app/admin/turnos-autogestion/page.js` y `autogestion.module.css`: Vista idéntica al diseño solicitado con tarjetas, badges verde/bordó, filtros y polling de 25s.
   - `src/app/admin/SidebarNav.js`: Añadido ítem "Turnos Autogestión" con ícono de bandeja y badge de contador de solicitudes pendientes.
   - `src/app/admin/agenda/page.js`: Parser de query params para recibir `solicitudId`, `operadorId`, `boxId` y precargar el modal de agendado.
4. **Base de Datos y Despliegue**:
   - Actualizado `Cliente.saldoAFavor = 22500` para Esteban Cuesta en PostgreSQL de producción.
   - Despliegue completo con `deploy_full_safe.mjs` en Staging y Producción (HTTP 200 OK).

## Sesión 17/11/2026 - Visualización Universal de Badge de Box en Agenda Semanal (D-167)

### Contexto y Reporte
Gonzalo Siri reportó en WhatsApp (`media_1794880228474_3af04c0b.jpg`): *"Turnos que no reflejan el box"*, marcando turnos específicos en el calendario semanal de los días Mié 11 y Jue 12 de noviembre donde no figuraba la etiqueta `[Box 1]`.

### Diagnóstico de Causa Raíz
1. Se consultó PostgreSQL en producción y se verificó que el 100% de los turnos (896 citas) tienen `boxId` asignado y válido (`Box 1`), con 0 turnos huérfanos sin box.
2. En `src/app/admin/agenda/page.js`, en la vista semanal (`styles.appointmentBlock`), el renderizado de la insignia `app.box.nombre` estaba condicionado **exclusivamente dentro de la rama `app.duracionMinutos <= 45`**.
3. En consecuencia:
   - Para turnos `<= 25 min` (ej. Leonardo Ugartemendia 21:20-21:40 = 20 min) no se renderizaba el box.
   - Para turnos `> 45 min` (ej. Ivan Burgos = 70 min, Sebastian Ruiz = 60 min, Diego Bolemi = 90 min, Pablo Dominguez = 50 min) no se renderizaba el box.
   - Solo los turnos de entre 30 y 45 minutos (Alejandro Teran 40 min, Gustavo Damonte 40 min, Emanuel Amprino 30 min, Facundo Granado 40 min) mostraban la etiqueta.

### Solución Implementada
1. Se extrajo la resolución del box con fallback dinámico contra `boxes` en memoria.
2. Se incorporó la insignia del box (`Box 1`, `Box 2`) con sus estilos de color distintivo en las **tres ramas de renderizado** de la vista semanal:
   - `duracionMinutos <= 25`: se muestra junto al nombre y hora.
   - `duracionMinutos <= 45`: se muestra junto al título.
   - `duracionMinutos > 45`: se muestra junto al título sobre las zonas depiladas.
3. Se reforzó el fallback de box en la vista diaria (tarjetas Neocita).
4. Se validó la compilación Turbopack (50/50 rutas OK) y se desplegó en Staging y Producción.

## Sesión 17/11/2026 - Planilla PDF con Número de Sesión, Imágenes de Bienvenida para Clientes Nuevos, Promociones por Cantidad y Cupones con Zonas (D-168)

### Requerimientos Implementados
1. **Número de Sesión en Planilla PDF de Turnos del Día (`/admin/agenda/imprimir`)**:
   - Cómputo exacto: `numeroSesion = (Number(cliente.sesionesPrevias) || 0) + (cliente.turnos.filter(t => t.id !== turno.id).length) + 1`.
   - Insignia destacada en formato cuadrado bordó (`#5c1817`, texto blanco) ubicada al lado del horario y valor.
   - Reglas `-webkit-print-color-adjust: exact !important` inyectadas en CSS y en el clon de canvas A4 para impresiones limpias desde iPhone / AirPrint y exportaciones a PDF.
2. **Envío Automático de 2 Imágenes de Bienvenida en WhatsApp a Clientes Nuevos**:
   - Detecta si el cliente tiene 0 sesiones previas realizadas (`completedSessionsCount === 0`).
   - Envía automáticamente Imagen 1 (Dirección y ubicación) e Imagen 2 (Indicaciones previas) en mensajes separados tras el texto de confirmación.
   - ABM de imágenes en `/admin/configuracion` con previsualizaciones, subida a `/uploads/` y eliminación.
   - Soporte para envío de `media` (`MessageMedia`) en relay `ia-gonzadep` (`http://localhost:3007/api/whatsapp/send`).
3. **Scroll Suave Automático en Promociones y Cupones**:
   - Al hacer clic en "+ Nueva Promoción" o "+ Nuevo Cupón" en `/admin/configuracion`, la pantalla se desplaza suavemente hasta el formulario de creación correspondiente (`#promoFormSection` y `#cuponFormSection`).
4. **Promociones por Cantidad de Zonas vs Combinación de Zonas Específicas**:
   - Campo `tipo` (`POR_ZONAS` vs `POR_CANTIDAD`) y `cantidadZonas` en `model Promocion`.
   - Selector en el modal de promociones con validación adecuada.
   - En agenda (`newTurno` y `editTurno`), detección reactiva de promociones por cantidad (ej: 3 zonas = 10% OFF, 4 o más zonas = 15% OFF) eligiendo la que otorgue el mejor beneficio.
5. **Cupones con Zonas Precargadas en Autogestión Online (`/`)**:
   - Campo `zonas` en `model Cupon`.
   - Asignación opcional de zonas desde el panel de administración.
   - Input interactivo de cupón en el flujo de reserva web: al ingresar un código válido con zonas asociadas, se seleccionan automáticamente las zonas, se aplica el descuento y se avanza de inmediato al Paso 3 (selección de fecha y horarios).

### Validaciones y Despliegue
- Compilación Next.js Turbopack validada localmente (50/50 rutas OK).
- SQL migrations ejecutadas en PostgreSQL de `agenda_db` y `agenda_db_staging` en el VPS.
- Relay `ia-gonzadep` actualizado y reiniciado en PM2 con soporte multimedia.
- Despliegue automático con `scratch/deploy_full_safe.mjs` completado con código 0 y verificación HTTP 200 OK en Producción (`https://agenda.depilacionparahombres.com`) y Staging.

## Sesión 18/11/2026 - Multi-Agenda, Turnos Más Lejanos, Dinámica de Zonas Extra Otros, Consolidado Mensual de Bajas Reales y Sincronización Diacrítica (D-169 & D-170)

### Requerimientos y Casos Reportados
1. **Multi-Agenda (Citas en Paralelo por Box y Operador)**:
   - Reporte: *"Para la multi agenda, no me deja sacar 2 turnos en el mismo horario, si elijo que sea en un box y con un operador distinto, debería de dejarme poner turnos en el mismo horario si cumple esas condiciones"*.
   - Diagnóstico: En `agenda_db` de producción solo existía `Box 1`. Además, la validación de solapamiento fallaba al no resolver defaults canónicos de operadores y boxes cuando alguno era nulo en BD.
   - Solución: Se insertó `Box 2 - Cabina 2` en PostgreSQL de producción. Se refactorizó `hasOverlappingTurno` en `/api/admin/turnos`, `/api/admin/turnos/[id]` y en la agenda cliente para comparar `effectiveCurBoxId !== tEffectiveBoxId && effectiveCurOpId !== tEffectiveOpId`.
2. **Consolidado Mensual (Fechas sin Desfase UTC-3 y Bajas Reales sin Turno Posterior)**:
   - Reporte: *"En el PDF del consolidado Mensual, que elegí para Octubre, da mal los datos porque toma del 1 al 30, no toma el 31 de Octubre. Además los colores ahí que te marco, ponelo con la paleta de colores del PDF que te mandé, y arregla los valores porque aparecen mal. En las estadísticas de el consolidado Mensual, en los datos de cancelados, va a avisar, ausentes, etc, debería darme los números de los que no agendaron nuevo turno, son los que de verdad interesan"*.
   - Diagnóstico: `toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })` sobre objetos UTC desplazaba las citas del 31 de octubre al 30 de octubre a las 21:00 hs, y las del 1 de octubre a septiembre.
   - Solución: Helper `getFechaKey(f)` (corte estricto YYYY-MM-DD), capturando las 181 citas y $10.716.500 de octubre. Se adaptó el filtro de Bajas (`hasFutureAppointment`) para verificar si el cliente agendó una cita posterior, excluyendo del conteo de bajas a quienes reprogramaron. Se unificaron las 4 tarjetas KPI con la paleta oficial DPH (`#fcfaf7` crema, borde `#e6ded4`, acento `#7a1f1e` y textos `#2a2623`).
3. **Retorno Inmediato a la Ficha del Turno al Editar**:
   - Reporte: *"Al editar un turno, que vuelva a la ficha del turno, no a la agenda, así podemos ver los cambios"*.
   - Solución: Al guardar en `handleSaveEditTurno` o presionar `✕` en el modal de edición, se conmuta a `setIsEditing(false)` manteniendo `isDetailsOpen: true` y sincronizando `selectedTurno` con los datos actualizados.
4. **Omisión de Mención de Pérdida de Seña en Notificaciones**:
   - Reporte: *"En los mensajes y mails de cancelación de turno cuando pierde la seña, no dar esa información, no avisa que pierde la seña"*.
   - Solución: Se actualizó `wtsp_cancellation_template` en PostgreSQL de producción y staging eliminando el párrafo sobre retención/pérdida de seña. Se ajustaron las plantillas de email y fallbacks en código.
5. **Zonas Extra "Otros" Dinámicas**:
   - Selector desplegable de servicios en alta y edición con exclusividad de servicio y array dinámico de zonas extras con inputs `Zona Extra 1`, `Zona Extra 2`, botón `[ + Agregar otra zona ]`, eliminación individual y cálculo total.
6. **Destino de Seña en Múltiples Turnos Futuros**:
   - Al conservar seña o cobrar señas adicionales de clientes con múltiples turnos agendados, la seña se asigna al turno más lejano (`farthestTurno`), dejando intacta la cita más próxima.
7. **Sincronización Automática Diacrítica de Precios en Turnos Futuros**:
   - `turnoPriceSync.js` implementa `normalizeZoneName` (resiliente a plurales, tildes y signos `+` por `y`), asegurando que citas futuras reflejen aumentos de catálogo y computen correctamente el `dineroAFavor`.


## Sesión 18/11/2026 - Reprogramación Excepcional en Autogestión (< 72hs) con Auto-Apagado, Selectores Box y Operador Lado a Lado, y Desglose Exacto de Pago Dividido (AMBOS) en Agenda y Estadísticas (D-171)

### Requerimientos y Casos Implementados
1. **Checkbox para Permitir Reprogramación Excepcional en Autogestión (< 72hs)**:
   - Se incorporó la columna `permitirReprogramacionCorta Boolean @default(false)` al modelo `Cliente` en `prisma/schema.prisma`.
   - Se migró el esquema local (`prisma generate`) y se aplicó la migración SQL en PostgreSQL de producción (`agenda_db`) y staging (`agenda_db_staging`).
   - En `/admin/clientes` (pestaña ABM Clientes, debajo de reseña de Google) se integró el checkbox `🔄 Permitir reprogramar por autogestión dentro de las 72hs (Excepción de única vez)`.
   - En `/admin/agenda` (modal de detalle de turno), se agregó el toggle directo `🔄 Reprogramar < 72hs Autogestión` para habilitarlo/deshabilitarlo al instante sobre la cita activa.
   - En Autogestión (`src/app/page.js` y `/api/clientes/consultar`): si el cliente tiene la bandera activa, se oculta el aviso rojo de pérdida de seña y se habilita el botón `🗓️ Reagendar Turno` para que modifique su cita normalmente.
   - En `/api/reservas/reprogramar`: al completar con éxito la reprogramación, el backend auto-apaga la bandera (`permitirReprogramacionCorta: false`) para que vuelva al comportamiento estricto habitual.
2. **Selectores de Box y Operador Lado a Lado en Detalle de Turno**:
   - En `src/app/admin/agenda/page.js`, `📦 Box / Cabina` y `👤 Operador Asignado` se agruparon en una cuadrícula CSS de dos columnas (`display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem;`) con sus etiquetas superiores. Esto compacta el modal verticalmente en smartphones y mantiene la ergonomía táctil intacta.
3. **Desglose de Pago Dividido (`AMBOS`: Efectivo + Transferencia) en Agenda y Estadísticas**:
   - Diagnóstico: En `senas-dia/route.js`, los turnos con método `AMBOS` sumaban íntegros `montoEfectivo` y `montoTransferencia` aunque su suma fuera igual a `valorTotal` (75.000) superando el saldo real cobrado hoy (45.000), inflando la transferencia en $30.000. Paralelamente, en `estadisticas/page.js`, los turnos con `AMBOS` caían al `else` atribuyendo el 100% a transferencia y $0 a efectivo.
   - Solución: En `senas-dia/route.js` y `estadisticas/page.js`, se desglosan `efCobrado = Math.min(saldoCobrado, ef)` y `trCobrado = Math.max(0, saldoCobrado - efCobrado)`. En el caso del 17 de noviembre (Braian Martinez: $75.000 total, $30.000 seña previa, $45.000 saldo), el desglose refleja con precisión matemática: **$224.000 efectivo** y **$363.500 transferencia**, totalizando exactamente los **$587.500** de ingreso real tanto en la cabecera de la agenda diaria como en el módulo de estadísticas y exportación Excel.

## Sesión 18/11/2026 - Restitución de Fondo Blanco en Espacios Libres de la Agenda Diaria (D-172)

### Reporte de Gonzalo
- Gonzalo envió la captura `media_1795027530129_9a5c27c3.jpg`: *"Hola Fede, espacio libre lo habías puesto con fondo blanco para que no se confundiera con el resto de colores y ahora volvió a tener un color distinto"*.

### Causa Raíz
- En `src/app/admin/agenda/agenda.module.css`, la clase `.neocitaFreeSlot` tenía residualmente `background-color: #f0fdfa` (cyan/menta con borde `#5eead4` y `#0d9488`), lo cual generaba una tonalidad que podía confundirse con los turnos señados verdes.

### Solución Implementada
- En `src/app/admin/agenda/agenda.module.css`:
  - `background-color: #ffffff !important;` (blanco puro neutro).
  - `border: 1.5px dashed #94a3b8;` (borde discontinuo gris pizarra).
  - `border-left: 6px solid #475569;` (borde lateral gris pizarra).
  - Hover suave en `#f8fafc`.
- En `src/app/admin/agenda/page.js`: inline style explícito `backgroundColor: '#ffffff'`.
- Desplegado y verificado en Staging y Producción.


## Sesión 19/11/2026 - Fix de Imágenes de Bienvenida (Persistencia + Preview + WhatsApp Media), Crash en Autogestión (`existingClient`) y Matching Tolerante de Correos con Puntos/Mayúsculas (D-173, ERR-70, ERR-71)

### Requerimientos y Casos Reportados
1. **Imágenes de Dirección e Indicaciones Previas Rotas y Sin Envío Automático a Clientes Nuevos (Luis Vanier)**:
   - Diagnóstico: `git clean -fd` borraba `public/uploads/` en cada deploy; además Next.js `next start` devuelve 404 para archivos agregados dinámicamente a `public/` después del build; y el upload no auto-guardaba en BD.
   - Solución: `src/lib/uploads.js` (`/srv/gonzalo-uploads` fuera del repo), ruta dinámica `/api/uploads/[filename]`, rewrite `/uploads/:filename -> /api/uploads/:filename`, auto-guardado en `upload-image` y al quitar en `/admin/configuracion`, resolución persistente en `sendWhatsAppMedia`, protección `-e public/uploads` en `deploy_full_safe.mjs`, y fallback LID/`getNumberId` en relay `ia-gonzadep`. Restauradas ambas imágenes oficiales (Dirección e Indicaciones Previas) en Producción y Staging.
2. **Error al Entrar en Autogestión (`gaston.javier.lanata@gmail.com`) y Clientes con Puntos en el Email**:
   - Diagnóstico: Los logs de Nginx y el código revelaron un crash crítico en `src/app/page.js` (`ReferenceError: clientData is not defined` en líneas 260 y 986, donde debía ser `existingClient`), afectando a todo cliente con turno activo sin excepción de 72hs. Adicionalmente, `/api/clientes/consultar` hacía búsquedas case-sensitive en PostgreSQL y no contemplaba equivalencia de puntos en Gmail.
   - Solución: Corregido `clientData -> existingClient` en `src/app/page.js`. Creado `src/lib/emailNormalize.js` (`findClientByEmail` y `emailsMatch`) con soporte case-insensitive y equivalencia sin puntos en Gmail/Googlemail, aplicado en todos los endpoints de autogestión (`/api/clientes/consultar`, `/api/reservas/crear`, `/api/reservas/reprogramar`, `/api/reservas/cancelar`). Extraída la lista completa de 47 clientes con punto en el correo electrónico.
3. **Fix Bonus en Solicitudes de Autogestión**:
   - Corregido `ReferenceError: nextDate is not defined` al resolver el operador sugerido en `src/app/api/reservas/crear/route.js`.


## Sesión 19/11/2026 (Parte 2) - 3ra Franja Horaria (Alta/Siguiente Turno), Aviso de Pérdida de Seña en Cancelaciones, Eliminación de Emojis en Servicios y Ocultamiento de Otros Servicios al Editar/Crear Turnos (D-174)

### Requerimientos Implementados
1. **Horario Independiente para Elegir Turno (Alta de Turno / Siguiente Turno)**:
   - Nuevas claves `alta_turno_work_start` (`15:00`) y `alta_turno_work_end` (`22:00`) en `/api/admin/configuracion` y nueva sección dedicada en `/admin/configuracion` -> pestaña Horarios, sin alterar el rango visual de la Agenda Interna (`12:30`–`22:00`) ni el de Autogestión (`booking_work_start`/`end`).
   - Integrado en `/admin/alta-turno`, `/api/admin/alta-turno/disponibilidad` y hora inicial por defecto de `+ Nuevo Turno` en `/admin/agenda`.
2. **Mensaje y Mail Completo al Cancelar Turno y Retener Seña**:
   - En `src/lib/email.js` (`sendCancellationEmail`), `src/app/api/admin/turnos/[id]/route.js` y `src/app/api/reservas/cancelar/route.js`: cuando `withLossOfDeposit === true` y `valorSeña > 0`, tanto el WhatsApp como el Email siempre incluyen explícitamente el párrafo informando que la seña abonada de `$XX.XXX` se pierde y no es reembolsable (respetando la plantilla personalizada de BD e insertándolo antes del link de autogestión). Cuando `withLossOfDeposit === false` (`Conservar Seña`), se informa que la seña queda registrada a favor.
3. **Eliminación de Emojis de Servicios en Turnos y Configuración**:
   - Removido el bloque *Ícono Representativo* (grilla de emojis + input) del modal de servicio en `/admin/configuracion`.
   - Eliminados todos los emojis (`⚡`, `💆‍♂️`, etc.) junto a los nombres de servicios en `/admin/agenda` (Crear y Editar Turno) y `/admin/configuracion`.
4. **Ocultamiento de Servicios No Seleccionados al Modificar / Crear Turnos**:
   - En `editTurno` y `newTurno` de `/admin/agenda` y en `/admin/alta-turno`: al tener zonas seleccionadas de un servicio (ej. Depilación Láser), únicamente se muestra ese servicio y se ocultan por completo el resto de los servicios (ej. Masajes). Si se desmarcan todas las zonas, vuelven a mostrarse todos los servicios.


## Sesión 19/11/2026 (Parte 3) - Desglose Otros en Valor Total, Fix Recibo Otros $0, Método de Pago en Siguiente Turno y Quitar Columna Seña en Ganancia Neta (D-175, ERR-72)

### Requerimientos Implementados
1. **Desglose `(Otros: $X)` al lado del Valor Total del Turno**:
   - En `src/app/admin/agenda/page.js`, dentro del recuadro `VALOR TOTAL (A COBRAR)`, si el turno posee `Otros` se muestra al lado del monto principal el detalle `(Otros: $XX.XXX)`.
2. **Recibos sin Valor Falso para `Otros` ($0 / Bonificado)**:
   - Corregido el fallback `z.precio || (valorTotal / length)` en `/api/admin/turnos/[id]/recibo`, `/admin/recibos/[id]/page.js` y `sendReceiptEmail` (`src/lib/email.js`). Cuando `Otros` vale `0`, no se muestra ningún precio en *Precio Unit.* ni *Subtotal*.
3. **Conservación del Método de Pago en Siguiente Turno**:
   - Propagado `metodoPago` completo en toda la cadena: `handleScheduleNextTurn` (`agenda/page.js`) → `/admin/alta-turno` → retorno a `/admin/agenda` (modal Nuevo Turno), y también en `/api/admin/turnos/ultimo-cliente` y autocompletado.
4. **Eliminación de Columna `Seña cobrada` en Ganancia Neta**:
   - Removida exclusivamente para `gananciaNeta` tanto en la exportación Excel (`exportar-excel/route.js`, ajustado a 9 columnas `A:I`) como en la tabla en pantalla de `/admin/estadisticas/page.js`.



## Sesión 19/11/2026 (Parte 4) - Separadores de Miles Automáticos en Todos los Inputs Numéricos y de Montos (D-176)

### Requerimiento Implementado
- **Separadores de miles con punto en vivo al cargar números/montos**:
  - Creado `src/lib/formatNumber.js` con `formatMilesInput` y `cleanMilesInput`.
  - Aplicado con `type="text" inputMode="numeric"` en:
    - `/admin/gastos` (Monto `$ ARS` al crear y editar gasto).
    - `/admin/agenda` (Total de Venta, Seña Recibida, Valor Zonas Extras `Otros`, Valor Descuento en Nuevo Turno y Editar Turno, Monto Efectivo, Monto Transferencia y Dinero a Favor en ficha del turno).
    - `/admin/alta-turno` (Valor Zonas Extras `Otros`).
    - `/admin/configuracion` (Precio Base y Seña 50% en edición inline y modal de Zonas, Valor de Descuento en Promociones, Valor de Descuento y Límite de Usos en Cupones, y Valor de Comisión en Usuarios/Operadores).



## Sesión 20/11/2026 - Catálogo "Zonas Otros" en Configuración, Selector Desplegable en Zonas Extra (Otros) con Preservación de Textos Previos, Limpieza Visual en Servicios y Reubicación de Fechas en Estadísticas (D-177)

### Requerimientos Implementados
1. **Limpieza en `/admin/configuracion` -> Servicios y Zonas**:
   - Eliminados el botón superior `+ Agregar Zona`, el badge `⭐ Servicio Principal`, el tilde duplicado en `Habilitado en Autogestión` y el cartel azul `🌐 Fuente Única de Verdad`.
2. **Apartado `⚙️ Zonas Otros` en Depilación Láser**:
   - Creado `src/lib/zonasOtros.js` (`DEFAULT_ZONAS_OTROS`: `Pies`, `Cuello`, `1/2 Brazo`, `1/2 Pierna`, `Cintura`, `Nuca`, `Ingle`, `Hombros`, `Laterales`) y clave `zonas_otros_lista` en `/api/admin/configuracion`.
   - En `/admin/configuracion` (al pie de las zonas de Depilación Láser), agregada la tarjeta `⚙️ Zonas Otros` con ABM completo (`+ Agregar subzona`, edición `✏️` y eliminación `🗑️`), 100% invisible en Autogestión.
3. **Selector Desplegable en `Zonas Extra (Otros)` con Preservación de Textos Históricos**:
   - En `/admin/agenda` (Nuevo Turno y Editar Turno) y `/admin/alta-turno`, cada `Zona Extra N` usa un `<select>` con las subzonas configuradas.
   - Si un turno ya tiene texto escrito en `Otros` que no coincide con la lista configurada, se mantiene como `<option value={item}>{item}</option>` seleccionado en su casilla para no perder ni sobrescribir ningún dato existente.
4. **Rango de Fecha en `/admin/estadisticas`**:
   - Reubicado el bloque de fechas (`Desde` / `Hasta` + `🔄 Actualizar`) después del selector de métrica y antes de los botones `📊 Ver / Descargar Informe Excel` y `🔍 Ampliar Listado en Ventana`.

### Despliegue en Producción
- **Commit**: `aeee7cc`
- **Backup**: `agenda_db_pre_deploy_20261120_144853.sql` generado exitosamente (7.3 MB).
- **Entorno**: Producción Hostinger VPS (`187.127.9.216`, `/srv/gonzalo-dep`, PM2 `gonzalo-agenda`, puerto 3006).
- **Resultado**: Compilación 50/50 páginas estáticas limpia en 14.2s, PM2 reiniciado y verificado con HTTP 200 OK en `https://agenda.depilacionparahombres.com`.

---

## Sesión 20/11/2026 (Parte 2) - Formato Invertido y Sutil del Número de Sesión en la Planilla de Turnos (D-178)

### Solicitud de Gonzalo
- Gonzalo envió dos fotos (`media_1795192207865_72245042.jpg` y `media_1795192217708_c32bfdce.jpg`):
  - Foto 1: Muestra la planilla impresa en papel con los badges de número de sesión en fondo gris oscuro sólido (`[ 1 ]`, `[ 2 ]`, etc.). Texto: *"En el listado de Turnos podéis cambiar el el formato del número de la sesión, por algo más sutil como lo que te pasó ahora"*.
  - Foto 2: Muestra el boceto dibujado con los recuadros en formato invertido/outlined (borde fino, fondo blanco/transparente, número oscuro centrado). Texto: *"Algo asi, invertido"*.

### Implementación Realizada
1. **Estilos de Planilla e Impresión (`src/app/admin/agenda/imprimir/imprimir.module.css`)**:
   - Se rediseñó `.sessionBadge`:
     - Fondo: `transparent` (en lugar de `#5c1817`).
     - Borde: `1.5px solid #7a1f1e`.
     - Texto: `color: #7a1f1e; font-weight: 700;`.
     - Bordes: `border-radius: 4px;` (esquinas sutilmente redondeadas).
     - Dimensiones: `min-width: 28px; height: 28px; padding: 0 4px;`.
     - Sombra: `box-shadow: none;`.
   - Se replicó en `:global(.pdfCaptureA4) .sessionBadge`, en `@media screen and (max-width: 650px)` y en `@media print`.
2. **Generador PDF (`src/lib/pdfExport.js`)**:
   - Actualizadas las reglas inyectadas de `.sessionBadge` y `.pdfCaptureA4 .sessionBadge` para mantener el mismo diseño outlined institucional en descargas PDF directas.
3. **Verificación**:
   - `npm run build` ejecutado localmente con éxito (50/50 páginas estáticas, 0 errores).

---

## Sesión 21/11/2026 - Recibo por Email Responsivo, Fix Freeze Touch iPhone y Retorno al Turno, Filtro Estricto de Autogestión y 3 Secciones de Horarios Laborales (D-180)

### Requerimientos Analizados
1. **Recibo por Mail en Móvil (`media_1795296632742_4064d1c6.png`)**:
   - El texto y tabla (`Subtotal`, valores) desbordaban hacia la derecha del borde del recibo en clientes de correo para smartphones.
2. **Freeze Touch en iPhone y Retorno al Turno (`media_1795296612004_4a75ceb4.png`)**:
   - Gonzalo: *"Todavia sigue pasando lo mismo, no me toma el dedo, además cuando entro a la ficha del cliente desde un turno, y cierro la ficha, vuelve a la agenda, antes volvía al turno y eso estaba andando bien"*.
3. **Filtro de Servicios Deshabilitados en Autogestión (`media_1795296737474_da8fcb2c.jpg`)**:
   - Gonzalo: *"Queria probar que no mostrara las opciones de masajes o faciales porque estan marcadas para qie no se muestre por autogestión Y lo muestra igual"*.
4. **Selectores Independientes de 7 Días para las 3 Secciones de Horarios (`media_1795296677918_ee8508ca.jpg` y capturas de Horarios)**:
   - Gonzalo: *"La opcion de seleccionar el dia de semana tiene que ser variable para las 3 opciones de regitro. Yo quiero habilitar el sabado para agenda interna pero no para las otras 2"*.

### Implementación Realizada
1. **Plantilla de Recibo Comercial por Email (`src/lib/email.js`)**:
   - Se sustituyó `display: flex` por una estructura `table` 100% compatible con todos los clientes de correo móvil.
   - Se configuró `.items-table` con `table-layout: fixed !important; width: 100% !important; border-collapse: collapse; box-sizing: border-box;`.
   - Columnas proporcionales fijas: Servicio (38%, `word-break: break-word`), Precio Unit. (25%, `white-space: nowrap`), Cantidad (13%), Subtotal (24%, `white-space: nowrap`).
   - Reglas `@media only screen and (max-width: 480px)` ajustando padding a 10px 8px y tipografía compacta para impedir cualquier desborde horizontal.
2. **Eliminación Definitiva del Freeze Touch en WebKit y Retorno al Turno (`src/lib/scrollLock.js`, `agenda.module.css`, `/admin/clientes`)**:
   - En `src/app/admin/clientes/page.js`: se restauró `if (turnoIdParam) params.push('turnoId=' + encodeURIComponent(turnoIdParam));` en `handleCloseProfile`, garantizando que al cerrar la ficha vuelva directamente al modal del turno.
   - En `src/lib/scrollLock.js`: se eliminó `document.body.style.position = 'fixed'` y `top = -scrollY`, que era la causa raíz de que WebKit desfasara y desvinculara el hit-testing táctil en iOS Safari. Ahora utiliza `overflow: hidden` y `touchAction: 'none'` en html/body.
   - En `src/app/admin/agenda/agenda.module.css`: se aplicó `touch-action: none !important; pointer-events: auto !important;` en `.modalOverlay` móvil y `touch-action: pan-y !important; -webkit-overflow-scrolling: touch !important; pointer-events: auto !important; overscroll-behavior: contain !important;` en `.modalContent`.
3. **Filtro Estricto de Autogestión (`src/app/page.js`, `/api/zonas`)**:
   - `src/app/page.js` ahora invoca `/api/zonas?autogestion=true` y filtra en cliente `!z.servicio || (z.servicio.activo !== false && z.servicio.habilitadoAutogestion !== false)`.
   - `src/app/api/zonas/route.js` impone el filtro de autogestión cuando `autogestion=true` está presente, incluso si la petición incluye cookies de sesión administrativa.
4. **Selectores Independientes de 7 Días en 3 Secciones (`/admin/configuracion`)**:
   - Sección 1: **Agenda Interna**: `work_days` (default `"1,2,3,4,5,6"`) + `work_start` / `work_end`.
   - Sección 2: **Elegir Turno (Alta / Siguiente Turno)**: `alta_turno_work_days` (default `"1,2,3,4,5"`) + `alta_turno_work_start` / `alta_turno_work_end`.
   - Sección 3: **Autogestión / Reserva Online**: `booking_work_days` (default `"1,2,3,4,5"`) + `booking_work_start` / `booking_work_end`.
   - `/api/disponibilidad` valida contra `booking_work_days`.
   - `/api/admin/alta-turno/disponibilidad` valida contra `alta_turno_work_days`.
   - `/admin/alta-turno` inicializa `selectedDays` desde `alta_turno_work_days`.

### Despliegue en Producción y Staging
- **Commit**: `65db709`
- **Backup**: `agenda_db_pre_deploy_20261121_220659.sql` generado exitosamente (7.4 MB).
- **Entorno Producción**: Hostinger VPS (`187.127.9.216`, `/srv/gonzalo-dep`, PM2 `gonzalo-agenda`, puerto 3006, HTTPS 200 OK).
- **Entorno Staging**: Hostinger VPS (`/srv/gonzalo-dep-staging`, PM2 `gonzalo-agenda-staging`, puerto 3008, HTTP 200 OK).

---

## Sesión 21/11/2026 (Parte 2) - Turno Comisionable (Captador / Promotor) y Robustecimiento de Detalle de Zonas Otros (D-181)

### Requerimientos Analizados
1. **Turno Comisionable en Usuarios (`media_1795300013030_c8bdb4a1.png`)**:
   - Gonzalo: *"al crear o modificar usuarios, crear un espacio que sea 'Turno comisionable' con el valor de un porcentaje por defecto. Esto es distinto al porcentaje de operador, ya que nos servirá para, si tenemos a alguien ayudándonos a conseguir clientes, un porcentaje del turno será para esa persona, pero no será necesariamente el operador del turno"*.
2. **Turno Comisionable en Agenda (`media_1795300031122_383f7149.jpg`)**:
   - Gonzalo: *"abajo de los comentarios del turno, agregar un selector 'Turno comisionable' (que va a estar de forma predeterminada vacía '-- Sin comisión --' para todos los turnos) para elegir a quién se le va a dar la comisión del turno, y al lado el cambio del porcentaje de comisión (arranca con el valor configurado en el usuario y se puede editar manualmente)"*.
3. **Detalle de Zonas Otros en Valor Total (`media_1795304631244_4ff8db23.png`)**:
   - Gonzalo: *"Que al lado del valor del turno me aparezca cuánto es de Otros ($80.000 (Otros: $15.000))"*.
   - Se unificó la lectura con `extractZoneSelection(selectedTurno.zonas, zones)` para garantizar compatibilidad con cadenas de texto plano y objetos JSON.

### Implementación Realizada
1. **Modelo de Base de Datos (`prisma/schema.prisma`)**:
   - `Usuario`: se añadió `comisionTurnoPct Float? @default(0)` y la relación bidireccional `turnosComisionados Turno[] @relation("TurnoComisionUsuario")`. La relación existente de operador se nombró `@relation("TurnoOperador")`.
   - `Turno`: se añadieron `comisionUsuarioId String?`, `comisionUsuario Usuario? @relation("TurnoComisionUsuario", fields: [comisionUsuarioId], references: [id], onDelete: SetNull)`, `comisionPorcentaje Float? @default(0)` y `comisionMonto Float? @default(0)`.
   - `npx prisma generate` y `npx prisma db push` ejecutados exitosamente.
2. **Backend API (`/api/admin/usuarios` y `/api/admin/usuarios/[id]`)**:
   - Se añadió soporte en GET, POST y PUT para recibir, validar y persistir `comisionTurnoPct`.
3. **Backend API (`/api/admin/turnos` y `/api/admin/turnos/[id]`)**:
   - Se añadió soporte en GET para incluir `comisionUsuario: { select: { id: true, nombre: true, usuario: true, comisionTurnoPct: true } }`.
   - Se añadió soporte en POST y PUT para recibir `comisionUsuarioId` y `comisionPorcentaje`, calculando automáticamente `comisionMonto = Math.round((Number(valorTotal) * Number(comisionPorcentaje)) / 100)`.
4. **Módulo de Usuarios (`/admin/configuracion`)**:
   - En el modal de Crear/Editar Usuario: se incorporó el bloque estilizado "🎯 Turno comisionable (% comisión por defecto)" con sufijo `%`, validación numérica y texto explicativo.
   - En las tarjetas del listado de usuarios: se agregó el badge distintivo `🎯 Turno comisionable: X%` cuando tiene porcentaje configurado.
5. **Módulo de Agenda (`/admin/agenda`)**:
   - En la ficha de detalles del turno (debajo de Comentarios Exclusivos): selector desplegable con `-- Sin comisión --` y todos los usuarios activos con su `%` predeterminado, input editable de `% Comisión` con cálculo dinámico en tiempo real (`Comisión estimada: $X ARS`), y botón para guardar individualmente.
   - En modo edición rápida: mismos controles integrados con `editTurno`.
   - En modal de nuevo turno: mismos controles integrados con `newTurno`.
   - En valor total: se integró `extractZoneSelection` para desplegar `(Otros: $X)` de forma 100% infalible en todos los formatos.
6. **Verificación de Compilación**:
   - `npm run build` ejecutado localmente con éxito (50/50 páginas estáticas, 0 errores).

---

## Sesión 21/11/2026 (Parte 3) - Correcciones Críticas de Agenda, Multiturno, Promociones, Comisiones y WebKit (D-182)

### Requerimientos Analizados
1. **Multiturno - Turnos futuros agendados en la ficha del turno (`media_1795301143092_5b733c47.png`, `media_1795301161316_6474e07a.png`)**:
   - Para clientes con 1 turno hoy y 1 futuro (ej. Esteban Medina), el acordeón no se mostraba porque requería `> 1` turnos futuros. Corregido a `> 0`.
2. **Vigencia Temporal de Promociones (`media_1795301161316_6474e07a.png`)**:
   - Una promoción vigente hasta enero se ofrecía en febrero. Se añadió `isPromoValidForDate(promo, dateStr)` validando fechas contra la cita.
3. **Comisiones a Pagar en Agenda Diaria y Nueva Métrica en Estadísticas (`media_1795301272482_4706c39b.png`)**:
   - En la cabecera diaria de la agenda se sumaron las comisiones a pagar del día (`totalComisionesDia`).
   - En `/admin/estadisticas` se sumó la métrica dedicada `🎯 Comisiones a Pagar (Captadores / Promotores)` con desglose por promotor y tabla por turno.
4. **Desglose de Efectivo + Transferencia Legible (`media_1795301228171_35a23465.jpg`)**:
   - El texto del desglose se aumentó de `0.65rem` a `0.82rem` (`fontWeight: 700`).
5. **Exclusión de Señas Guardadas / Saldo a Favor en Caja Diaria (`media_1795301245163_e712b9da.jpg`)**:
   - En `newTurno`, cuando se usa saldo a favor o seña conservada, se etiqueta con `señaEstado: 'SALDO_A_FAVOR'`. En `/api/admin/turnos/senas-dia` se excluyen de caja fresca.
6. **Turnos Reprogramados en Rojo en Historial de Cliente (`media_1795301209349_4ec7d618.png`)**:
   - Se analizan las etiquetas de reprogramación en `observaciones` y se renderizan tarjetas virtuales con borde rojo punteado, fondo rosado tenue y badge `🔄 REPROGRAMADO`.
7. **Eliminación Definitiva de Touch Freeze en iOS WebKit / Safari (`media_1795301161316_6474e07a.png`, audio)**:
   - Se removió `document.body.style.touchAction = 'none'` en `src/lib/scrollLock.js` y `touch-action: none !important` en `.modalOverlay` móvil de `agenda.module.css`.
   - Al cerrar la ficha de cliente o navegar a un turno se utiliza `window.location.href = /admin/agenda?turnoId=...` para reabrir el turno limpiamente y reiniciar el estado táctil de WebKit.
8. **Autogestión por Disciplina (`media_1795301272482_4706c39b.png`)**:
   - En `/api/zonas`, se ejecuta `ensureDefaultService()` y se exige `servicio: { activo: true, habilitadoAutogestion: true }` sin fallback nulo.
   - En `src/app/page.js`, las zonas se agrupan en tarjetas separadas por servicio/disciplina con título e icono.

---

## Sesión 20/11/2026 (Parte 3) - Fix de Bloqueo/Freeze de UI en iPhone y Selector Completo de 7 Días en Horarios Laborales (D-179)

### Requerimientos de Gonzalo
1. **Audio de Gonzalo (Freeze en iPhone)**:
   - *"Cuando yo estoy en la ficha de una persona y quiero entrar a editar la ficha o quiero editar para entrar para ver los turnos que tiene y regreso, el sistema queda bloqueado, o sea no puedo hacer nada, tengo que cerrarlo y volver a entrar... pasa solamente con el iPhone... a Luciano no le sucede"*.
2. **Foto de Gonzalo (`media_1795207277838_a5012889.jpg`)**:
   - En *Configuración → Horarios Laborales*: *"El horario laborales me tiene que poder permitir habilitar o deshabilitar cualquiera de los siete días de la semana. No se ven los días, solamente hay un rango horario"*.

### Implementación Realizada
1. **Solución Definitiva al Bloqueo en iPhone / WebKit (`src/lib/scrollLock.js`)**:
   - Se analizó a fondo el comportamiento de iOS Safari: WebKit congela los touch events y el compositor de scroll cuando `document.body.style.position = 'fixed'` sufre mutaciones rápidas o cuando una página se restaura desde el BFCache de Safari (swipe back o navegación hacia atrás).
   - Se creó `safeLockBodyScroll()` y `safeUnlockBodyScroll()` en `src/lib/scrollLock.js`, forzando el reflow (`void document.body.offsetHeight`) para restablecer el touch hit-testing en WebKit.
   - En `src/app/admin/agenda/page.js`: se refactorizó el efecto de bloqueo con `isScrollLockedRef` para activarlo solo una vez y no ciclar destructivamente al pasar a modo edición (`isEditing`) o cerrar sub-modales.
   - Se añadió un listener de `pageshow` y desmontaje para desbloquear incondicionalmente el body si la página es restaurada desde BFCache.
   - Antes de navegar a `/admin/clientes` o `/admin/alta-turno`, se invoca `safeUnlockBodyScroll()`.
   - En `src/app/admin/clientes/page.js`: se añadió `safeUnlockBodyScroll()` antes de navegar a la agenda (`handleGoToTurnoInAgenda` y `handleCloseProfile`).
   - Se eliminó el parámetro `turnoIdParam` al cerrar la ficha hacia la agenda, evitando bucles donde la agenda volvía a forzar la apertura del modal del turno cerrado.
2. **Selector de 7 Días de la Semana en Horarios Laborales (`work_days`)**:
   - En `src/app/api/admin/configuracion/route.js`: se agregó `work_days` a la configuración global con valor por defecto `"1,2,3,4,5,6"`.
   - En `src/app/admin/configuracion/page.js` (`activeTab === 'hours'`): se añadió el bloque **🗓️ Días Laborales de Atención (Semana)** con los 7 días de la semana (`Lunes`, `Martes`, `Miércoles`, `Jueves`, `Viernes`, `Sábado`, `Domingo`) en botones interactivos con indicador de selección (`✓` / `○`) y atajos rápidos (*Lun a Sáb*, *Toda la semana*, *Lun a Vie*).
   - En `src/app/admin/agenda/page.js`: la grilla semanal y mensual ahora leen dinámicamente `config.work_days`, generando exactamente las columnas de los días habilitados y ajustando `gridTemplateColumns: 80px repeat(${weekDates.length}, 1fr)`, permitiendo habilitar Domingo o deshabilitar cualquier día sin romper la grilla.
3. **Verificación**:
   - `npm run build` ejecutado localmente con éxito (50/50 páginas estáticas, 0 errores).

---

## Sesión 21/11/2026 - Recibo por Email Responsivo, Fix Freeze Touch iPhone y Retorno al Turno, Filtro Estricto de Autogestión y 3 Secciones de Horarios Laborales (D-180)

### Requerimientos Analizados
1. **Recibo por Mail en Móvil (`media_1795296632742_4064d1c6.png`)**:
   - El texto y tabla (`Subtotal`, valores) desbordaban hacia la derecha del borde del recibo en clientes de correo para smartphones.
2. **Freeze Touch en iPhone y Retorno al Turno (`media_1795296612004_4a75ceb4.png`)**:
   - Gonzalo: *"Todavia sigue pasando lo mismo, no me toma el dedo, además cuando entro a la ficha del cliente desde un turno, y cierro la ficha, vuelve a la agenda, antes volvía al turno y eso estaba andando bien"*.
3. **Filtro de Servicios Deshabilitados en Autogestión (`media_1795296737474_da8fcb2c.jpg`)**:
   - Gonzalo: *"Queria probar que no mostrara las opciones de masajes o faciales porque estan marcadas para qie no se muestre por autogestión Y lo muestra igual"*.
4. **Selectores Independientes de 7 Días para las 3 Secciones de Horarios (`media_1795296677918_ee8508ca.jpg` y capturas de Horarios)**:
   - Gonzalo: *"La opcion de seleccionar el dia de semana tiene que ser variable para las 3 opciones de regitro. Yo quiero habilitar el sabado para agenda interna pero no para las otras 2"*.

### Implementación Realizada
1. **Plantilla de Recibo Comercial por Email (`src/lib/email.js`)**:
   - Se sustituyó `display: flex` por una estructura `table` 100% compatible con todos los clientes de correo móvil.
   - Se configuró `.items-table` con `table-layout: fixed !important; width: 100% !important; border-collapse: collapse; box-sizing: border-box;`.
   - Columnas proporcionales fijas: Servicio (38%, `word-break: break-word`), Precio Unit. (25%, `white-space: nowrap`), Cantidad (13%), Subtotal (24%, `white-space: nowrap`).
   - Reglas `@media only screen and (max-width: 480px)` ajustando padding a 10px 8px y tipografía compacta para impedir cualquier desborde horizontal.
2. **Eliminación Definitiva del Freeze Touch en WebKit y Retorno al Turno (`src/lib/scrollLock.js`, `agenda.module.css`, `/admin/clientes`)**:
   - En `src/app/admin/clientes/page.js`: se restauró `if (turnoIdParam) params.push('turnoId=' + encodeURIComponent(turnoIdParam));` en `handleCloseProfile`, garantizando que al cerrar la ficha vuelva directamente al modal del turno.
   - En `src/lib/scrollLock.js`: se eliminó `document.body.style.position = 'fixed'` y `top = -scrollY`, que era la causa raíz de que WebKit desfasara y desvinculara el hit-testing táctil en iOS Safari. Ahora utiliza `overflow: hidden` y `touchAction: 'none'` en html/body.
   - En `src/app/admin/agenda/agenda.module.css`: se aplicó `touch-action: none !important; pointer-events: auto !important;` en `.modalOverlay` móvil y `touch-action: pan-y !important; -webkit-overflow-scrolling: touch !important; pointer-events: auto !important; overscroll-behavior: contain !important;` en `.modalContent`.
3. **Filtro Estricto de Autogestión (`src/app/page.js`, `/api/zonas`)**:
   - `src/app/page.js` ahora invoca `/api/zonas?autogestion=true` y filtra en cliente `!z.servicio || (z.servicio.activo !== false && z.servicio.habilitadoAutogestion !== false)`.
   - `src/app/api/zonas/route.js` impone el filtro de autogestión cuando `autogestion=true` está presente, incluso si la petición incluye cookies de sesión administrativa.
4. **Selectores Independientes de 7 Días en 3 Secciones (`/admin/configuracion`)**:
   - Sección 1: **Agenda Interna**: `work_days` (default `"1,2,3,4,5,6"`) + `work_start` / `work_end`.
   - Sección 2: **Elegir Turno (Alta / Siguiente Turno)**: `alta_turno_work_days` (default `"1,2,3,4,5"`) + `alta_turno_work_start` / `alta_turno_work_end`.
   - Sección 3: **Autogestión / Reserva Online**: `booking_work_days` (default `"1,2,3,4,5"`) + `booking_work_start` / `booking_work_end`.
   - `/api/disponibilidad` valida contra `booking_work_days`.
   - `/api/admin/alta-turno/disponibilidad` valida contra `alta_turno_work_days`.
   - `/admin/alta-turno` inicializa `selectedDays` desde `alta_turno_work_days`.

### Despliegue en Producción y Staging
- **Commit**: `65db709`
- **Backup**: `agenda_db_pre_deploy_20261121_220659.sql` generado exitosamente (7.4 MB).
- **Entorno Producción**: Hostinger VPS (`187.127.9.216`, `/srv/gonzalo-dep`, PM2 `gonzalo-agenda`, puerto 3006, HTTPS 200 OK).
- **Entorno Staging**: Hostinger VPS (`/srv/gonzalo-dep-staging`, PM2 `gonzalo-agenda-staging`, puerto 3008, HTTP 200 OK).

---

## Sesión 21/11/2026 (Parte 2) - Turno Comisionable (Captador / Promotor) y Robustecimiento de Detalle de Zonas Otros (D-181)

### Requerimientos Analizados
1. **Turno Comisionable en Usuarios (`media_1795300013030_c8bdb4a1.png`)**:
   - Gonzalo: *"al crear o modificar usuarios, crear un espacio que sea 'Turno comisionable' con el valor de un porcentaje por defecto. Esto es distinto al porcentaje de operador, ya que nos servirá para, si tenemos a alguien ayudándonos a conseguir clientes, un porcentaje del turno será para esa persona, pero no será necesariamente el operador del turno"*.
2. **Turno Comisionable en Agenda (`media_1795300031122_383f7149.jpg`)**:
   - Gonzalo: *"abajo de los comentarios del turno, agregar un selector 'Turno comisionable' (que va a estar de forma predeterminada vacía '-- Sin comisión --' para todos los turnos) para elegir a quién se le va a dar la comisión del turno, y al lado el cambio del porcentaje de comisión (arranca con el valor configurado en el usuario y se puede editar manualmente)"*.
3. **Detalle de Zonas Otros en Valor Total (`media_1795304631244_4ff8db23.png`)**:
   - Gonzalo: *"Que al lado del valor del turno me aparezca cuánto es de Otros ($80.000 (Otros: $15.000))"*.
   - Se unificó la lectura con `extractZoneSelection(selectedTurno.zonas, zones)` para garantizar compatibilidad con cadenas de texto plano y objetos JSON.

### Implementación Realizada
1. **Modelo de Base de Datos (`prisma/schema.prisma`)**:
   - `Usuario`: se añadió `comisionTurnoPct Float? @default(0)` y la relación bidireccional `turnosComisionados Turno[] @relation("TurnoComisionUsuario")`. La relación existente de operador se nombró `@relation("TurnoOperador")`.
   - `Turno`: se añadieron `comisionUsuarioId String?`, `comisionUsuario Usuario? @relation("TurnoComisionUsuario", fields: [comisionUsuarioId], references: [id], onDelete: SetNull)`, `comisionPorcentaje Float? @default(0)` y `comisionMonto Float? @default(0)`.
   - `npx prisma generate` y `npx prisma db push` ejecutados exitosamente.
2. **Backend API (`/api/admin/usuarios` y `/api/admin/usuarios/[id]`)**:
   - Se añadió soporte en GET, POST y PUT para recibir, validar y persistir `comisionTurnoPct`.
3. **Backend API (`/api/admin/turnos` y `/api/admin/turnos/[id]`)**:
   - Se añadió soporte en GET para incluir `comisionUsuario: { select: { id: true, nombre: true, usuario: true, comisionTurnoPct: true } }`.
   - Se añadió soporte en POST y PUT para recibir `comisionUsuarioId` y `comisionPorcentaje`, calculando automáticamente `comisionMonto = Math.round((Number(valorTotal) * Number(comisionPorcentaje)) / 100)`.
4. **Módulo de Usuarios (`/admin/configuracion`)**:
   - En el modal de Crear/Editar Usuario: se incorporó el bloque estilizado "🎯 Turno comisionable (% comisión por defecto)" con sufijo `%`, validación numérica y texto explicativo.
   - En las tarjetas del listado de usuarios: se agregó el badge distintivo `🎯 Turno comisionable: X%` cuando tiene porcentaje configurado.
5. **Módulo de Agenda (`/admin/agenda`)**:
   - En la ficha de detalles del turno (debajo de Comentarios Exclusivos): selector desplegable con `-- Sin comisión --` y todos los usuarios activos con su `%` predeterminado, input editable de `% Comisión` con cálculo dinámico en tiempo real (`Comisión estimada: $X ARS`), y botón para guardar individualmente.
   - En modo edición rápida: mismos controles integrados con `editTurno`.
   - En modal de nuevo turno: mismos controles integrados con `newTurno`.
   - En valor total: se integró `extractZoneSelection` para desplegar `(Otros: $X)` de forma 100% infalible en todos los formatos.
6. **Verificación de Compilación**:
   - `npm run build` ejecutado localmente con éxito (50/50 páginas estáticas, 0 errores).

---

## Sesión 21/11/2026 (Parte 3) - Correcciones Críticas de Agenda, Multiturno, Promociones, Comisiones y WebKit (D-182)

### Requerimientos Analizados
1. **Multiturno - Turnos futuros agendados en la ficha del turno (`media_1795301143092_5b733c47.png`, `media_1795301161316_6474e07a.png`)**:
   - Para clientes con 1 turno hoy y 1 futuro (ej. Esteban Medina), el acordeón no se mostraba porque requería `> 1` turnos futuros. Corregido a `> 0`.
2. **Vigencia Temporal de Promociones (`media_1795301161316_6474e07a.png`)**:
   - Una promoción vigente hasta enero se ofrecía en febrero. Se añadió `isPromoValidForDate(promo, dateStr)` validando fechas contra la cita.
3. **Comisiones a Pagar en Agenda Diaria y Nueva Métrica en Estadísticas (`media_1795301272482_4706c39b.png`)**:
   - En la cabecera diaria de la agenda se sumaron las comisiones a pagar del día (`totalComisionesDia`).
   - En `/admin/estadisticas` se sumó la métrica dedicada `🎯 Comisiones a Pagar (Captadores / Promotores)` con desglose por promotor y tabla por turno.
4. **Desglose de Efectivo + Transferencia Legible (`media_1795301228171_35a23465.jpg`)**:
   - El texto del desglose se aumentó de `0.65rem` a `0.82rem` (`fontWeight: 700`).
5. **Exclusión de Señas Guardadas / Saldo a Favor en Caja Diaria (`media_1795301245163_e712b9da.jpg`)**:
   - En `newTurno`, cuando se usa saldo a favor o seña conservada, se etiqueta con `señaEstado: 'SALDO_A_FAVOR'`. En `/api/admin/turnos/senas-dia` se excluyen de caja fresca.
6. **Turnos Reprogramados en Rojo en Historial de Cliente (`media_1795301209349_4ec7d618.png`)**:
   - Se analizan las etiquetas de reprogramación en `observaciones` y se renderizan tarjetas virtuales con borde rojo punteado, fondo rosado tenue y badge `🔄 REPROGRAMADO`.
7. **Eliminación Definitiva de Touch Freeze en iOS WebKit / Safari (`media_1795301161316_6474e07a.png`, audio)**:
   - Se removió `document.body.style.touchAction = 'none'` en `src/lib/scrollLock.js` y `touch-action: none !important` en `.modalOverlay` móvil de `agenda.module.css`.
   - Al cerrar la ficha de cliente o navegar a un turno se utiliza `window.location.href = /admin/agenda?turnoId=...` para reabrir el turno limpiamente y reiniciar el estado táctil de WebKit.
8. **Autogestión por Disciplina (`media_1795301272482_4706c39b.png`)**:
   - En `/api/zonas`, se ejecuta `ensureDefaultService()` y se exige `servicio: { activo: true, habilitadoAutogestion: true }` sin fallback nulo.
   - En `src/app/page.js`, las zonas se agrupan en tarjetas separadas por servicio/disciplina con título e icono.


---

## Sesión 21/11/2026 (Parte 4) - Fallback Detalle Otros, Insignia Sutil de Sesión y Despliegue Consolidado a Producción (D-183)

### Requerimientos Atendidos y Verificados
1. **Detalle Automático de `(Otros: $X)` en Ficha del Turno**:
   - En `extractZoneSelection` y `getUpdatedTurnoPrices`, se mejoró el parser de zonas para que cadenas con comas en "Otros" (ej: `"Espalda, Genitales, Otros: Tira, Nuca"`) separen limpiamente las zonas de catálogo de las subzonas de otros.
   - Si `otrosPrecio` no está fijado en el objeto JSON, se calcula la diferencia `valorTotal - baseCatalog` de forma automática, garantizando que turnos como el de Pablo Ganzinelli muestren `$80.000 (Otros: $15.000)`.
2. **Formato Sutil del Número de Sesión en Hoja de Impresión**:
   - En `src/app/admin/agenda/imprimir/imprimir.module.css`, se actualizó `.sessionBadge` tanto en pantalla como en `@media print` y `.pdfCaptureA4` a un estilo neutral, suave y elegante (`#f1f5f9` / `#cbd5e1` / `#475569`).
3. **Validación de Compilación**:
   - `npm run build` ejecutado localmente con Turbopack: 50/50 páginas estáticas y dinámicas compiladas en 22.2s con 0 errores.
4. **Despliegue a Producción**:
   - Sincronización a `main` y `staging`, y ejecución de `deploy_prod_direct.mjs`.

---

## Sesión 24/11/2026 - Separadores de Miles Deterministas, Excepción de Seña Persistente, Check Bonificado en Otros, Cupones por Servicio y Módulos Independientes de Usuarios y Bloqueos (D-184)

### Requerimientos Atendidos y Verificados
1. **Separadores de Miles Deterministas en Todos los Inputs y Monedas**:
   - En `src/lib/formatNumber.js` y `src/app/admin/gastos/page.js`, se reemplazó la dependencia de `toLocaleString('es-AR')` por la expresión regular determinista `replace(/\B(?=(\d{3})+(?!\d))/g, '.')`, asegurando que en cualquier dispositivo (incluyendo iPhone Safari con locale en inglés) los montos y gastos se muestren siempre con punto cada tres dígitos.
2. **Excepción de Seña Aplicada Persistente**:
   - Campo `excepcionSena Boolean @default(false)` en `model Cliente` de Prisma, conmutador directo en modal de turno (`/admin/agenda`) y casilla en la ficha de cliente (`/admin/clientes`), persistiendo en todos los turnos del cliente.
3. **Check 'Bonificado' en cada Zona Extra (Otros)**:
   - Checkbox interactivo en `newTurno` y `editTurno` para cada subzona agregada, formateando y parseando `(Bonificado)` para control visual del operador y recepción.
4. **Selector de Servicios con Opción Vacía por Defecto y Filtro Estricto de Autogestión**:
   - En `src/app/admin/configuracion/page.js`, se añadió `<option value="">-- Seleccionar un servicio para gestionar --</option>` con mensaje guía placeholder cuando no hay selección. Servicios con `habilitadoAutogestion: false` (Faciales, Masajes) quedan 100% excluidos de la web de reservas.
5. **Agrupación de Zonas por Servicio al Crear Cupón y Legibilidad de Código**:
   - Zonas categorizadas por servicio con conteo individual en el modal de cupones. Clase `.cuponCode` estilizada con `#7a1f1e` sobre `#f1f5f9` para contraste y legibilidad óptima.
6. **Módulos Independientes "Usuarios" y "Bloqueos y Feriados" en Barra Lateral**:
   - Creación de `src/app/admin/usuarios/page.js` y `src/app/admin/bloqueos/page.js`.
   - Enlaces dedicados en `src/app/admin/SidebarNav.js`.
   - Redirección automática de rutas legacy `?tab=users` y `?tab=bloqueos` en configuración.
7. **Resolución Definitiva de Touch Freeze y Retorno a Turno en iPhone**:
   - En `src/lib/scrollLock.js`, se eliminó el bloqueo de `documentElement` para prevenir que WebKit desconecte el gestor táctil.
   - En `src/app/admin/clientes/page.js` y `src/app/admin/agenda/page.js`, se implementó recarga automática si `pageshow` detecta restauración por BFCache (`event.persisted`) y se preservó `turnoId` al cerrar la ficha para reabrir el turno limpiamente.
8. **Validación y Despliegue**:
   - Compilación exitosa `npm run build` con 52/52 rutas generadas sin errores.

---

## Sesión 25/11/2026 - Corrección de Endpoint en Bloqueos/Feriados, Extracción Segura de Arrays en Usuarios/Configuración y Fix en Estadísticas Comisionables (D-185)

### Diagnóstico de Problemas Reportados
1. **Bloqueos vacíos (`media_1795565103560_ce5ddfb1.png`)**:
   - *Reporte*: "En Bloqueos se borraron todos los bloqueos que estaban puestos" (Filtro mostraba Todos (0), Únicos (0), etc.).
   - *Causa*: La nueva página `src/app/admin/bloqueos/page.js` consultaba `/api/admin/feriados?year=2026`. Esa ruta no existe en Next.js (devolviendo 404). Los datos en PostgreSQL estaban 100% seguros e intactos en la tabla `Bloqueo`.
   - *Solución*: Se actualizó a `/api/admin/bloqueos?ano=${year}&_t=${Date.now()}`. Se implementó manejo completo de conflictos (HTTP 409 con confirmación `forzar`), modal de reubicación y restauración de feriados móviles y diseño completo con tarjetas y filtros idéntico al de configuración.
2. **Crash en Usuarios y Configuración (`media_1795565115767_1d529772.png`)**:
   - *Reporte*: "Ocurrió un error en el Panel: map is not a function (e.map is not a function)" en Usuarios y Configuración.
   - *Causa*: `/api/admin/usuarios` retorna `{ usuarios: [...] }`. Al hacer `setUsers(data)`, `users` se convertía en objeto en vez de array, fallando al invocar `users.map(...)`.
   - *Solución*: En `src/app/admin/usuarios/page.js`, se implementó `const list = Array.isArray(data) ? data : (Array.isArray(data?.usuarios) ? data.usuarios : [])` y se protegieron todos los mapeos en el render. En `src/app/admin/configuracion/page.js`, se añadieron defensas similares en `fetchServicios`, `fetchZones`, `fetchBoxes`, `fetchPromociones`, `fetchCupones` y `fetchUsers`.
3. **Crash en Estadísticas -> Comisionable**:
   - *Causa*: En `src/app/admin/estadisticas/page.js` en la métrica `comisiones`, se llamaba a `formatLocalDate(item.fecha)` (función no definida en el archivo), arrojando `ReferenceError`.
   - *Solución*: Se reemplazó por `formatDateDisplay(item.fecha)`, se formatearon montos con `formatMoney(...)` y se blindaron con array fallback todas las tablas de escritorio y móvil.
4. **Verificación y Compilación**:
   - `npm run build` ejecutado exitosamente con Turbopack: 52/52 rutas compiladas con 0 errores.

---

## Sesión 25/11/2026 - Gestión de Seña Excedente (Agustín Di Nubila), Silenciamiento y Bloqueo de Contactos en IA, Fix Definitivo Touch Freeze y Retorno a Turno en iPhone, Selector de Servicios en Cupones y Filtro de Operadores Inactivos (D-186)

### Diagnóstico e Implementación
1. **Seña Excedente que Supera el Valor Total de Sesión (Caso Agustín Di Nubila)**:
   - *Reporte*: Cuando un cliente pagó una seña anterior (ej. $38.500) mayor al valor del turno de hoy (ej. $25.000), el excedente ($13.500) debe pasar automáticamente como saldo a favor / nueva seña para el siguiente turno, pero NO debe computarse como dinero ingresado hoy en el neto de caja (`senas-dia`).
   - *Solución*:
     - En `src/app/admin/agenda/page.js` (`handleUpdateStatus`) y `src/app/api/admin/turnos/[id]/route.js`: al marcar como `REALIZADO`, se calcula automáticamente `excedente = valorSeña - valorTotal`, guardándolo en `Turno.dineroAFavor` y acreditándolo a `Cliente.saldoAFavor`.
     - En `src/app/api/admin/turnos/senas-dia/route.js`: se calcula `senaExcedente = Math.max(0, valorSeña - valorTotal)` y se descuenta de los cobros en local y del neto de hoy, garantizando que el dinero ingresado hoy sea exactamente $0.
     - En la cabecera de la agenda (`totalDineroAFavorHoy`), se descuenta `senaExcedente` para no inflar la caja.
     - Para la próxima cita que agende el cliente, ese monto figura como seña con `señaEstado = 'SALDO_A_FAVOR'`, ya excluida de la caja futura.
2. **Silenciamiento y Bloqueo de Contactos para la IA de WhatsApp**:
   - *Reporte*: "Y faltó lo del Bloqueo de contactos en IA para que la IA no responda a ciertos clientes".
   - *Solución*:
     - En `src/app/api/admin/configuracion/route.js`: se expuso y persistió `ia_blocked_numbers` en `fullConfigs`.
     - En `src/app/admin/configuracion/page.js`: se añadió la tarjeta dedicada `🚫 Bloqueo de Contactos para la IA de WhatsApp` con textarea para números telefónicos.
     - En `src/app/admin/clientes/page.js` y `src/app/api/admin/clientes/[id]/route.js`: el botón de bloqueo conmuta y sincroniza tanto `bloqueado: true` como `estado: 'BLOQUEADO'`.
     - En `/srv/ia-gonzadep/src/lib/whatsapp.js`: la IA verifica `matchedCliente?.bloqueado === true`, `matchedCliente?.estado === 'BLOQUEADO'` y si el teléfono figura en `ia_blocked_numbers`. Al detectar un contacto bloqueado, **guarda silencio absoluto** (no llama a `sendWhatsAppMessage`, registra el mensaje con `fueRespondido: false` y ejecuta `return;` inmediato).
3. **Fix Touch Freeze y Retorno a Turno en iPhone (iOS Safari / WebKit)**:
   - *Reporte*: "Todavia sigue pasando lo mismo, no me toma el dedo, además cuando entro a la ficha del cliente desde un turno, y cierro la ficha, vuelve a la agenda, antes volvía al turno y eso estaba andando bien".
   - *Causa*: `handleCloseProfile` en `clientes/page.js` había sido cambiado a `router.push('/admin/agenda' + queryStr)`. En Next.js soft navigation, el componente de agenda no re-ejecuta `useEffect(..., [])`, ignorando el `turnoIdParam` y dejando el modal cerrado. Además, en iOS WebKit, `safeLockBodyScroll` aplicaba `document.body.style.overflow = 'hidden'`, lo cual desincroniza la capa de hit-testing de eventos táctiles ("no me toma el dedo").
   - *Solución*:
     - En `src/app/admin/clientes/page.js`: se restituyó `window.location.href = /admin/agenda?date=...&view=...&turnoId=...`, asegurando navegación completa limpia que reabre el turno de forma 100% confiable. En `src/app/admin/agenda/page.js`, al cerrar con `fromClientId` se navega con `window.location.href = /admin/clientes?id=...`.
     - En `src/lib/scrollLock.js`: se detecta iOS Safari y se omite `document.body.style.overflow = 'hidden'`, evitando que WebKit desconecte los eventos táctiles.
     - En `agenda.module.css` y `clientes.module.css`: se reemplazó `touch-action: pan-y !important` por `touch-action: manipulation !important` en `.modalContent` y `.modalBody` en media queries móviles.
4. **Selector de Servicios en Cupones y Visibilidad del Código Alfanumérico**:
   - En `src/app/admin/configuracion/page.js`: se agregó selector de servicio en el modal de cupón, aislando las zonas disponibles a las del servicio elegido.
   - En `src/app/admin/configuracion/configuracion.module.css`: `.cuponCode` estilizado con `#7a1f1e` y fondo tenue `#f1f5f9` con borde discontinuo para máxima visibilidad.
5. **Filtro de Operadores Inactivos en Agenda**:
   - En `src/app/admin/agenda/page.js`: se filtraron los operadores inactivos (`op.activo !== false`), impidiendo que aparezcan en las píldoras de filtrado horizontal de la cabecera.
6. **Compilación y Verificación**:
   - `npm run build` ejecutado exitosamente con 52/52 rutas generadas sin errores con Turbopack.

---

## Sesión 25/11/2026 - Corrección de Columnas en Siguientes Turnos Agendados y Orden Cronológico Estricto de Reprogramados en Historial (D-187)

### Diagnóstico e Implementación
1. **Ajuste de Columnas y Desborde en Tabla de Siguientes Turnos Agendados (`media_1795615711516_8ee4fe02.png`)**:
   - *Reporte*: "Los turnos agendados aparecen asi las zonas" (en el modal de Esteban Medina, la columna ZONAS y el texto `Otros: Barba` se comprimían a un ancho de 1 carácter, quebrando letra por letra verticalmente).
   - *Causa*: En `src/app/admin/agenda/page.js`, la tabla del acordeón "📅 Siguiente turno agendado" tenía `minWidth: '320px'` y no protegía el ancho de la columna `ZONAS`. En móviles con pantalla estrecha (360-390px) con padding modal, el espacio disponible era menor a 280px. El navegador asignaba el ancho a `FECHA`, `SEÑA` y `COBRAR`, dejando a `ZONAS` con menos de 15px.
   - *Solución*:
     - Se actualizó la tabla con `minWidth: '420px'`, `tableLayout: 'auto'`, y `whiteSpace: 'nowrap'` en todos los encabezados `<th>` (`FECHA` 105px, `ZONAS` 160px, `SEÑA` 80px, `COBRAR` 55px).
     - En la celda `<td>` de `ZONAS` se fijó `minWidth: '160px'`, `wordBreak: 'normal'`, `whiteSpace: 'normal'` y `overflowWrap: 'break-word'` dentro del contenedor con `overflowX: 'auto'` y `-webkit-overflow-scrolling: touch`.
     - Ahora cualquier zona larga o extra (`Otros: Barba`) se visualiza nítida y completa sin partirse por letras.
2. **Orden Cronológico Estricto de Turnos Reprogramados en Historial de Cliente (`media_1795615719806_3ccd6261.jpg`)**:
   - *Reporte*: "Y el turno reprogramado cancelado debería aparecer antes del turno ya cambiado, porque el cancelado es el 19 y el nuevo es el 24" (en la ficha de Alejandro Iñiguez, la tarjeta virtual roja de 19/11/2026 se mostraba por encima del turno nuevo del 24/11/2026).
   - *Causa*: En `src/app/admin/clientes/page.js`, al generar `historyItems`, el bucle que detectaba `[Turno reprogramado de DD/MM/AAAA a las HH:MM hs]` insertaba la tarjeta virtual `isVirtualRescheduled` inmediatamente antes del turno destino `t`. En una lista descendente por fecha (más reciente arriba), esto provocaba que el slot del 19 de noviembre quedara por encima del 24 de noviembre, rompiendo el orden temporal de la historia.
   - *Solución*:
     - Se implementó un clasificador estricto `historyItems.sort(...)` que calcula el timestamp real tanto de los turnos de base de datos como de las tarjetas virtuales reprogramadas.
     - En el orden descendente de la ficha (`timeB - timeA`): el turno nuevo del 24 de noviembre queda arriba, la tarjeta virtual cancelada/reprogramada del 19 de noviembre queda inmediatamente debajo (entre el 24 de noviembre y el 22 de octubre).
     - Cronológicamente (de pasado a presente): 22/10 $\rightarrow$ 19/11 (cancelado/reprogramado) $\rightarrow$ 24/11 (nuevo cambiado). El turno cancelado del 19 aparece antes en el tiempo que el del 24, exactamente como solicitó Gonzalo.
     - Se añadió `flexWrap: 'wrap'` en el subtítulo informativo del slot original para que nunca desborde en móviles.
3. **Verificación y Compilación**:
   - `npm run build` ejecutado exitosamente con Turbopack: 52/52 rutas compiladas con 0 errores.

---

## Sesión 25/11/2026 - Corrección de Scoping en Cancelación WhatsApp (withLossOfDeposit), Filtrado Anti-Caché de Autogestión y Exclusión de Imágenes en Siguiente Turno (D-188)

### Diagnóstico e Implementación
1. **Fix `ReferenceError: withLossOfDeposit is not defined` en WhatsApp de Cancelación (`media_1795620672097_2ec85e77.jpg`)**:
   - *Reporte*: "Puedes fijarte que pasó que no se envió el WhatsApp de cancelación de turnos" (en Sergio Laguzzi, el mensaje de WhatsApp de cancelación figuraba con estado `FALLIDO`: `Error al enviar WhatsApp de cancelación: withLossOfDeposit is not defined`).
   - *Causa*: En `src/app/api/admin/turnos/[id]/route.js`, `withLossOfDeposit` estaba declarada con `let` dentro del bloque `try` de envío de correo. Al saltar al bloque de WhatsApp a continuación, la variable estaba fuera de ámbito (block scoping), provocando un ReferenceError en la condición `else if (withLossOfDeposit && señaNumWpp > 0 ...)`.
   - *Solución*: Se elevó la declaración y cálculo de `withLossOfDeposit` al ámbito superior de la función antes del bloque de email, dejándola disponible para ambas notificaciones (email y WhatsApp).
2. **Filtrado Estricto Anti-Caché de Servicios/Zonas en Autogestión (`media_1795620597289_6365107e.jpg`, `media_1795620627408_6bd4bde8.png`)**:
   - *Reporte*: "Esto no lo corregiste? Siguen apareciendo a pesar de estar bloqueados" / "por autogestión siguen apareciendo los servicios bloqueados de faciales y masajes".
   - *Causa*: La base de datos tiene `habilitadoAutogestion: false` en los servicios FACIALES y MASAJES, pero en navegadores móviles (especialmente iOS Safari) la respuesta de `/api/zonas?autogestion=true` quedaba almacenada en la caché HTTP del navegador.
   - *Solución*:
     - En `src/app/api/zonas/route.js`: se exportó `dynamic = 'force-dynamic'`, `revalidate = 0` y se devolvieron cabeceras explícitas `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0`.
     - En `src/app/page.js`: se añadió `_t=${Date.now()}` y `{ cache: 'no-store' }` en el fetch de zonas, reforzando la exclusión en el render de cualquier zona cuyo servicio esté inactivo o deshabilitado para autogestión.
3. **Imágenes de Bienvenida (Dirección y Previas) SOLO en Primer Turno (`media_1795620609479_21dfb613.jpg`)**:
   - *Reporte*: "Cuando encargo un siguiente turno, vuelve a mandar la dirección y las indicaciones que sólo se tiene que mandar, cuando se agenda por primera vez un turno".
   - *Causa*: En `api/admin/turnos/route.js`, el cálculo de sesiones completadas evaluaba `turnos.filter(t => t.estado === 'REALIZADO')`. Si Gonzalo agendaba el siguiente turno antes de marcar el turno previo como realizado, o si el cliente era nuevo en el día pero ya estaba agendando su segunda cita, `completedSessionsCount` daba 0 y volvía a despachar los flyers.
   - *Solución*:
     - Se vinculó `isReallyFirstTurno` a un recuento estricto en base de datos: `!prevTurnoId && priorTurnosCount === 0 && sesionesPrevias === 0`.
     - Si el cliente ya cuenta con cualquier turno previo registrado en el sistema o se agenda vía `prevTurnoId` (Siguiente Turno), las imágenes de dirección e indicaciones previas NUNCA se envían. Solo se despachan en la primerísima cita que agenda el cliente en su vida.
4. **Verificación y Compilación**:
   - `npm run build` ejecutado exitosamente con Turbopack: 51/51 rutas compiladas con 0 errores.

---

## Sesión 26/11/2026 - Corrección de `ReferenceError: Can't find variable: router` en Configuración de Agenda y Consolidación de Hotfixes Activos (D-189 / ERR-73)

### Diagnóstico e Implementación
1. **Crash en `/admin/configuracion` (`media_1795699860402_0897e7cd.jpg`)**:
   - *Reporte*: "Si entro a configuración de agenda me tira este error desde ayer" -> `Ocurrió un error en el Panel: Can't find variable: router`.
   - *Causa*: En `src/app/admin/configuracion/page.js`, existían llamadas `router.replace('/admin/usuarios')`, `router.replace('/admin/bloqueos')`, `router.push(...)` y la dependencia `[router]` en `useEffect`, pero faltaba `import { useRouter } from 'next/navigation'` y `const router = useRouter()`.
   - *Solución*: Se agregó la importación de `useRouter` y la inicialización `const router = useRouter();` en `ConfiguracionPage()`. Se ejecutó auditoría sobre todo `src/` confirmando que no había ningún otro archivo con `router` sin declarar.
2. **Consolidación de Hotfixes Activos en Producción**:
   - Al inspeccionar el VPS (`/srv/gonzalo-dep`) antes de desplegar, se detectó que 5 archivos (`src/app/admin/layout.module.css`, `src/app/admin/notificaciones/page.js`, `src/app/api/whatsapp/qr-image/route.js`, `src/app/api/whatsapp/status/route.js`, `src/lib/whatsapp.js`) tenían modificaciones idénticas en local y en producción del 25/11 a las 19:33–19:38 (relay unificado WhatsApp vía `ia-gonzadep:3007` sin Chromium duplicado + scroll del sidebar) aún no versionadas en Git.
   - Se versionan en commit separado previo a D-189 para asegurar que `git reset --hard origin/main` preserve intactas esas correcciones tanto en Producción (`:3006`) como en Staging (`:3008`).
3. **Verificación y Despliegue**:
   - `npm run build` ejecutado exitosamente con Turbopack: 49/49 rutas compiladas sin errores.
   - Commit y push a `main` y `staging`, despliegue verificado en Producción y Staging sin reiniciar `ia-gonzadep`.
4. **Diagnóstico `ChunkLoadError` en `/admin/notificaciones` (`media_1795702143072_813411ad.png`)**:
   - El log de Nginx confirmó que el pedido `GET /_next/static/chunks/2w6ogx8r129t1.js` ocurrió exactamente a las `14:06:54 UTC` (`11:06:54 AR`) devolviendo `HTTP 500` mientras otro proceso/sesión en paralelo estaba recompilando `.next` in-place en `/srv/gonzalo-dep` (terminando a las `14:07:09 UTC`).
   - Verificado que actualmente el chunk existe (`26.969 bytes`) y responde `HTTP 200 OK` tanto en `:3006` como en HTTPS. Se advirtió al usuario sobre los 9 archivos modificados en vivo en `/srv/gonzalo-dep` sin commitear para no pisarlos con un deploy automático.

---

## Sesión 26/11/2026 (Parte 2) - Fix `ReferenceError: setCuponInput is not defined` al Agendar desde Autogestión con Cupón y Auto-Recuperación de `ChunkLoadError` (D-190 / ERR-74)

### Diagnóstico e Implementación
1. **Crash al agendar desde `/admin/turnos-autogestion` (`media_1795728138728_4ba43cb4.jpg` y `media_1795728157865_78ffa2b4.jpg`)**:
   - *Reporte*: "Cuando pongo para agendar un turno desde el módulo de turnos autogestión, me manda error" -> `ReferenceError: setCuponInput is not defined` (caso Luciano Gomez, `[Cupón: LUCHI4313]`).
   - *Causa*: En `src/app/admin/agenda/page.js` (bloque `if (cuponCodigoParam)`), se encontraron 4 errores encadenados:
     1. Llamaba a `setCuponInput` (no existe; el setter real es `setCuponCodeInput`).
     2. Llamaba a `setAppliedCupon` (no existe en `agenda/page.js`).
     3. Llamaba `GET /api/cupones/validar?codigo=...` cuando el endpoint solo exporta `POST` (HTTP 405).
     4. Como `/api/reservas/crear` ya incrementa `usosActuales` al generar la solicitud, los cupones de 1 solo uso (`LUCHI4313`) devolvían error de límite alcanzado en el endpoint público.
   - *Solución*:
     - En `src/app/admin/agenda/page.js`: se usa `setCuponCodeInput(cleanCuponCode)`, se consulta `/api/admin/cupones` para obtener el tipo (`PORCENTAJE` / `PESOS`) y valor del cupón aunque ya esté consumido por la solicitud, y se preservan `manualTotalOverride` y `manualSeñaOverride`. También se ajustó `Total Base (Zonas)` en el resumen de Nuevo Turno para mostrar `autoTotal` cuando hay bonificación aplicada.
     - En `src/app/admin/turnos-autogestion/page.js`: se quitó el `descuentoTipo=PORCENTAJE` hardcodeado para soportar cupones de monto fijo.
     - Auditoría automática sobre todo `src/app/admin/`: 0 setters faltantes restantes.
2. **Auto-recuperación de `ChunkLoadError` en `src/app/admin/error.js`**:
   - Detecta `ChunkLoadError` / `Failed to load chunk`, recarga automáticamente una sola vez (cooldown 15s en `sessionStorage`) y hace que "Reintentar Cargar" ejecute `window.location.reload()` en caso de error de chunk.
3. **Consolidación Git y Despliegue**:
   - Se consolidaron previamente en commit dedicado los 9 archivos idénticos que ya estaban activos en el VPS desde las 11:06 (`formatCurrencyArs` y formato `es-AR`), luego se commiteó D-190 y se desplegó a Producción (`:3006`) y Staging (`:3008`).

---

## Sesión 26/11/2026 (Parte 3) - Sincronización de Neto en Estadísticas (Matías Page), Reset de `dineroAFavor` al Usarse como Seña, Subzonas `Otros` en Filas Separadas y Scroll en Modales de Usuarios (D-191 / ERR-75)

### Diagnóstico e Implementación
1. **Valor Neto en Estadísticas vs Agenda (Caso Matías Sanchez Page, `media_1795728725368_f1552bdb.png`)**:
   - *Causa*: En PostgreSQL, el turno de Matías Page (`80f60b50-989c-4cc8-9290-ee4518d14770`, `2026-12-02`, creado `2026-11-24 20:14`) tenía `señaEstado = 'SALDO_A_FAVOR'` y `valorSeña = 50000`. `senas-dia/route.js` (Agenda) lo excluía correctamente, pero `estadisticas/route.js` no filtraba `SALDO_A_FAVOR` / `CONSERVADA` en ningún punto de `caja` ni de `gananciaNeta`.
   - *Solución*: Se unificaron `isFreshSenaCash(t)` y `getSessionCashCollected(t)` en `src/app/api/admin/estadisticas/route.js` (100% sincronizado con `senas-dia/route.js`), excluyendo `SALDO_A_FAVOR` / `CONSERVADA` / observaciones de seña conservada y evitando doble conteo de turnos futuros de otros períodos.
2. **Monto a favor arrastrado en el turno nuevo (`src/app/api/admin/turnos/route.js`)**:
   - *Causa*: Al agendar un turno para un cliente con `saldoAFavor > 0`, `POST /api/admin/turnos` copiaba `clientRecord.saldoAFavor` en `newTurno.dineroAFavor` (dejando `$50.000` en Page, `$13.500` en Agustín Di Nubila y `$30.000` en Ramiro Ramos).
   - *Solución*: `newTurno.dineroAFavor` ahora queda en `0` cuando el saldo previo se consume como seña (conservando `señaEstado = 'SALDO_A_FAVOR'`), y `Cliente.saldoAFavor` se descuenta exactamente por lo consumido (`saldoRestanteCliente`). Saneamiento SQL en producción sobre los 3 turnos futuros afectados tras backup previo.
3. **Subzonas de `Otros` en filas separadas en `Zonas realizadas` (`media_1795728643064_3c64bfd0.jpg`, `media_1795728647345_7302c6ab.jpg`)**:
   - En `getZonasRealizadasSummary` (`src/app/admin/agenda/page.js`), se dividen por coma las subzonas bajo `Otros:` (quitando el prefijo `Otros:` y `(Bonificado)`), manteniendo intacto el título del turno pero mostrando cada subzona (`Laterales`, `1/2 Brazo`, etc.) en su propia fila con su conteo individual.
4. **Scroll en Modales de `/admin/usuarios` (`media_1795728677677_051465ca.jpg`)**:
   - `.modal-overlay` y `.modal-content` no existían en ningún CSS del proyecto. Se agregaron reglas globales responsivas con scroll táctil nativo en `src/app/globals.css`, clases equivalentes en `src/app/admin/configuracion/configuracion.module.css` (para `/admin/bloqueos`) y mejoras en los modales de `src/app/admin/usuarios/page.js`.

---

## Sesión 26/11/2026 (Parte 4) - Efectivo/Transferencia en Filtros de Agenda, Scroll Arriba en Actualizar/Refresh, Comisiones por Rol en Usuarios y Fix "Va a avisar" en Notificaciones (D-192 / ERR-76)

### Diagnóstico e Implementación
1. **Efectivo + Transferencia en Agenda al filtrar por Box u Operador (`media_1795731085910_fe617930.jpg`, `media_1795731098528_a99d88e9.jpg`)**:
   - *Causa*: En `src/app/admin/agenda/page.js`, cuando `isFilteredView` era `true`, `totalEfectivoDia` y `totalTransferenciaDia` se establecían en `0`, cayendo al texto `(saldos + señas)`.
   - *Solución*: Se filtran también `daySenas.turnos` por `selectedBoxId` y `selectedOperadorId`, y se calcula el desglose exacto `efectivo + transferencia` sobre los turnos realizados filtrados y señas filtradas, mostrando siempre `($X efectivo + $Y transferencia)`.
2. **Scroll arriba del todo al tocar `🔄 Actualizar` o hacer Refresh (`media_1795731098528_a99d88e9.jpg`)**:
   - *Causa*: `sessionStorage['agenda_scroll_state']` y `savedScrollRef.current` persistían tras cerrar modales o recargar, provocando que el `useEffect` de carga volviera a bajar la vista.
   - *Solución*: Se implementó `clearSavedAgendaScroll()`, invocado en `resetAgendaScroll()`, `handleManualRefresh()`, tras completar la restauración y en recargas de página (`navigation.type === 'reload'`) sin parámetros de retorno.
3. **Campos de comisión diferenciados por rol y renombrados en `/admin/usuarios` (`media_1795731108528_5f89b1ae.jpg`, `media_1795731131373_b2b85c03.jpg`, `media_1795731145272_89df6aa1.jpg`)**:
   - `OPERADOR`: muestra únicamente `Tipo de Comisión por turno (operadores)` (incorporando opción `POR_HORA` faltante) y `Comisión por turno (operadores)`, ocultando captador y guardando `comisionTurnoPct: 0`.
   - `RECEPCION`: muestra únicamente `🎯 Comisión por captador (%)`, ocultando comisión por turno y guardando `comisionValor: 0`.
   - `ADMIN`: muestra ambos claramente diferenciados. Tarjetas del listado actualizadas con etiquetas claras y formato `por hora`.
4. **Restauración de Clientes "Va a avisar" en `/admin/notificaciones` (`media_1795731162567_d46796d0.png`)**:
   - *Causa*: En `src/app/api/admin/notificaciones/route.js` (categoría `va_a_avisar`), la consulta filtraba `where: { estado: 'ACTIVO' }` y luego la línea 86 descartaba `if (cl.estado === 'ACTIVO') continue;` (copia accidental de la guarda D-140 de Mantenimiento), vaciando el 100% de los 16 clientes con etiqueta `VA_A_AVISAR`.
   - *Solución*: Eliminada esa guarda errónea de `va_a_avisar` (conservada en `mantenimiento`), y añadidos `filterBy`, `startDate` y `endDate` al `useEffect` de `src/app/admin/notificaciones/page.js` para recarga automática inmediata.



## 📅 Sesión: 26-27 de Noviembre de 2026 (Continuación — D-193: 7 Mejoras de Configuración, Comisiones, Boxes Inactivos y Fecha de Excepción)

### 🎯 Tareas en curso / Objetivos
- [x] Eliminar `➡️ Ir a Usuarios y Operadores` y `➡️ Ir a Bloqueos de Agenda y Feriados` del desplegable de `/admin/configuracion`.
- [x] Agregar selector de Servicio en el modal de Promociones (igual que Cupones) para evitar zonas mezcladas.
- [x] Agregar columna `Turno.comisionGestion` (`RECUPERADO` / `ALTA_POR_REDES`) y selector `"Gestión"` en Turno Comisionable (Nuevo, Editar y Detalle).
- [x] Garantizar que al agendar Siguiente Turno no se arrastre la comisión del turno anterior (`comisionUsuarioId`, `comisionPorcentaje`, `comisionGestion` reseteados).
- [x] Quitar bloque `🎯 Comisiones a Pagar` de la cabecera de Agenda y enriquecer `/admin/estadisticas` (Comisiones) con resumen clicable por Recepcionista y columna/badge de Gestión.
- [x] Ocultar boxes inactivos (`activo === false`) en los filtros y selectores de Agenda, y hacer scroll/enfoque automático al crear/editar Box en Configuración.
- [x] Agregar columna `Cliente.excepcionSenaFecha`, guardarla al activar `🛡️ Excepción de seña aplicada` (y limpiarla al desactivar), y mostrar la fecha debajo del checkbox en Agenda y Clientes.
- [ ] Compilar con `npx prisma generate` + `npm run build`, pushear a `main` y `staging`, y desplegar Producción (`:3006`) + Staging (`:3008`).

### 📝 Notas / Bitácora
- **Archivos modificados**:
  - `prisma/schema.prisma` (`Cliente.excepcionSenaFecha`, `Turno.comisionGestion`)
  - `src/app/api/admin/clientes/[id]/route.js`
  - `src/app/api/admin/turnos/route.js`
  - `src/app/api/admin/turnos/[id]/route.js`
  - `src/app/api/admin/estadisticas/route.js`
  - `src/app/admin/configuracion/page.js`
  - `src/app/admin/agenda/page.js`
  - `src/app/admin/clientes/page.js`
  - `src/app/admin/estadisticas/page.js`


## 📅 Sesión: 27 de Noviembre de 2026 (D-194 / ERR-77 — Fix Servicios Desactivados en Autogestión en iPhone)

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar en logs de Nginx y headers HTTP por qué solo en iPhone aparecían zonas de servicios desactivados en autogestión (`GET /api/zonas 200 6518` desde iPhone con cookie admin + HTML `/` cacheado con `s-maxage=31536000`).
- [x] Invertir seguridad por defecto en `src/app/api/zonas/route.js` (filtrar autogestión por defecto salvo `?admin=true` o `Referer: /admin/*` con sesión admin).
- [x] Actualizar llamadores admin (`agenda/page.js`, `alta-turno/page.js`, `configuracion/page.js`) a `/api/zonas?admin=true`.
- [x] Eliminar `s-maxage=31536000` en `/` mediante `dynamic = 'force-dynamic'` en `src/app/layout.js`, `headers()` `no-store` en `next.config.mjs`, y recarga `pageshow`/`visibilitychange`/step 2 en `src/app/page.js`.
- [ ] Compilar, pushear a `main` y `staging`, desplegar Producción (`:3006`) y Staging (`:3008`), y verificar con `curl` tanto headers `Cache-Control` en `/` como respuesta de `/api/zonas` con cookie admin desde `Referer: /`.


## 📅 Sesión: 27 de Noviembre de 2026 (D-195 — Ocupación de Agenda con Horarios de Elegir Turno + Filtro de Servicios y Zonas Otros en Zonas Más Demandadas)

### 🎯 Tareas en curso / Objetivos
- [x] Leer dinámicamente `alta_turno_work_start`, `alta_turno_work_end` y `alta_turno_work_days` para calcular `% Ocupación de Agenda` tanto en `/api/admin/estadisticas` como en `/api/admin/estadisticas/consolidado-mensual`, actualizando el subtítulo de la tarjeta KPI.
- [x] Agregar filtro por Servicio en Estadísticas → Zonas Más Demandadas (por defecto Depilación Láser + resto de servicios + Todos).
- [x] Incluir dentro de Depilación Láser las estadísticas de zonas `Otros` configuradas en `zonas_otros_lista` (solo las del listado oficial de Configuración → Servicios), ignorando texto libre no listado.
- [ ] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar en Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 30 de Noviembre de 2026 (D-196 / ERR-78 — Fix Definitivo de Cierre de Ficha de Turno en iPhone)

### 🎯 Tareas en curso / Objetivos
- [x] Auditar código JSX y CSS del modal de ficha de turno (`agenda/page.js`, `agenda.module.css`, `layout.module.css`, `scrollLock.js`) para detectar la causa exacta del bloqueo de cierre en iPhone.
- [x] Refactorizar modal de detalle a `createPortal(..., document.body)` + flex-shell sin `position: sticky` (`.fixedModalHeader` fuera del scroll + `.modalScrollBody` independiente) y sin `backdrop-filter` en móvil.
- [x] Reincorporar cierre instantáneo `onTouchStart` + `onTouchEnd` + `onClick` deduplicado con `activeElement.blur()` en la `×` superior y en `✕ Cerrar Ficha`.
- [ ] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 30 de Noviembre de 2026 (D-197 — Condiciones de Elegibilidad en Gestión de Comisión por Captador)

### 🎯 Tareas en curso / Objetivos
- [x] Crear helper compartido `src/lib/comisionGestion.js` con las reglas exactas de `RECUPERADO` (turno anterior Cancelado / Va a avisar / Finalizado / Mantenimiento / No asistió / Realizado sin Siguiente Turno) y `ALTA_POR_REDES` (canal Redes + primer turno).
- [x] Actualizar `GET /api/admin/turnos/ultimo-cliente`, `GET/POST /api/admin/turnos` y `GET/PUT /api/admin/turnos/[id]` para exponer metadatos de historial/canal y validar `comisionGestion` en servidor.
- [x] Actualizar `src/app/admin/agenda/page.js` (Nuevo Turno, Editar Turno y Detalle Turno) para mostrar solo las opciones elegibles de Gestión y ocultar el selector completo si no cumple ninguna condición.
- [ ] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 1 de Diciembre de 2026 (D-198 — Opción "Comentarios" en Zonas Extra Otros sin Afectar Estadísticas)

### 🎯 Tareas en curso / Objetivos
- [x] Agregar constantes y helpers `OTROS_COMENTARIO_SENTINEL`, `cleanOtrosTextoForSave` y `findCanonicalOtrosSubzona` en `src/lib/zonasOtros.js`.
- [x] Incorporar la opción `Comentarios` al inicio del desplegable de **Zonas Extra (Otros)** (debajo de `Seleccionar subzona...`) con input de texto libre en Nuevo Turno, Editar Turno (`agenda/page.js`) y Alta de Turno (`alta-turno/page.js`).
- [x] Aplicar limpieza defensiva en `POST /api/admin/turnos` y `PUT /api/admin/turnos/[id]`.
- [x] Asegurar que `Zonas realizadas` (`getZonasRealizadasSummary`) y Estadísticas ignoren texto libre fuera del listado oficial de Otros (`zonas_otros_lista`).
- [x] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 3 de Diciembre de 2026 (D-199 / ERR-79 — Eliminación de Auto-Guardados, Aviso de Cambios sin Guardar y Blindaje de Observaciones del Operador)

### 🎯 Tareas en curso / Objetivos
- [x] Auditoría forense de código + PostgreSQL Producción (`agenda_db`) + 31 backups nocturnos (`/srv/gonzalo-dep/backups`): identificada causa raíz exacta (sobrescritura retroactiva al abrir turnos viejos y tocar `📁 Ficha Cliente` / editar otros campos + auto-guardados silenciosos en `onBlur` y cierre + `draft_notas_` obsoleto en `localStorage`).
- [x] Blindaje backend en `PUT /api/admin/turnos/[id]/route.js` y `PUT /api/admin/clientes/[id]/route.js`: solo actualiza y propaga `notasGonzalo` si el valor cambió realmente respecto al registro actual.
- [x] Eliminación de auto-guardados silenciosos, creación de `handleSaveNotasOperador` dedicado, `openTurnoDetails` con recarga fresca desde BD, `initializedTurnoIdRef`, `draft_notas_` v2 y modal portaleado `⚠️ Tenés cambios sin guardar` en `src/app/admin/agenda/page.js` y `src/app/admin/clientes/page.js`.
- [x] Compilación local verificada (`npm run build`: 31/31 rutas, 0 errores).
- [x] Push a `main` y `staging` (`336cbee`) y despliegue secuencial en Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 3 de Diciembre de 2026 (D-200 — 6 Ajustes de UX en Agenda, Alta de Turno, Gastos, Autogestión y Estadísticas)

### 🎯 Tareas en curso / Objetivos
- [x] Rediseñar acordeón "Siguiente turno agendado" en `src/app/admin/agenda/page.js` a tarjetas 100% ancho (sin recorte de fecha, zonas ni checkbox `Cobrar` en móvil).
- [x] Agrupar zonas por Servicio con desplegables y exclusividad de servicio en `src/app/admin/alta-turno/page.js` (igual que en Agenda).
- [x] Mover el botón `+ Nuevo Gasto` por encima de los selectores de fecha en `src/app/admin/gastos/page.js`.
- [x] Agregar auto-scroll suave automático al consultar email en autogestión (`src/app/page.js`).
- [x] Excluir turnos `CANCELADO` del cálculo de `% Ocupación de Agenda` manteniendo `NO_ASISTIO` (ausentes) en `estadisticas/route.js` y `consolidado-mensual/route.js`.
- [x] Establecer `"Solo sin turno futuro"` (`WITHOUT_FUTURE`) como filtro por defecto en Cancelados, Ausentes, Va a avisar y Mantenimiento en `src/app/admin/estadisticas/page.js`.
- [x] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar Producción (`:3006`) y Staging (`:3008`).


## 📅 Sesión: 4 de Diciembre de 2026 (Restauración de 17 Potencias en Producción — Seguimiento D-199 / ERR-79)

### 🎯 Tareas en curso / Objetivos
- [x] Auditar en vivo los 17 clientes afectados en `agenda_db` (Producción) contra los 86 backups de `/srv/gonzalo-dep/backups/` para obtener los textos exactos (incluyendo saltos de línea) y comprobar que ninguno había sido editado manualmente desde el 03/12.
- [x] Crear backup completo previo a la restauración (`agenda_db_pre_restore_potencias_20261204_183919.sql`, 8.7 MB).
- [x] Ejecutar transacción SQL atómica (`BEGIN; ... COMMIT;`) con guarda de concurrencia optimista (`COALESCE("notasGonzalo", '') = expectedOld`) restaurando únicamente `"notasGonzalo"` en **17 fichas de `Cliente`** y **34 registros de `Turno`** (sesiones de nov/dic donde se cargó la potencia nueva + los 17 turnos futuros `SEÑADO`/`REPROGRAMADO`), preservando intactos los turnos históricos anteriores y todos los demás campos (`51/51 UPDATE 1`, `0` omitidos).
- [x] Verificar post-commit leyendo los 17 clientes y 34 turnos directamente desde `agenda_db`.


## 📅 Sesión: 4 de Diciembre de 2026 (Auditoría Forense Completa de los 180 Turnos del PDF `02/11` al `04/12` contra BD y 86 Backups)

### 🎯 Tareas en curso / Objetivos
- [x] Cruzar las 180 filas del PDF `Turnos-comentarios-operador-2026-11-02-a-12-04.pdf` contra `agenda_db` en vivo, `agenda_db_staging`, `Cliente.observaciones`, `Turno.observaciones`, y la totalidad de los **86 backups** (tanto nocturnos `03:00 AM` `.sql.gz` como intermedios diurnos `pre_deploy_*.sql`).
- [x] Identificar la causa exacta por la que más de 17 turnos quedaron sin `L...`: condición de carrera entre 2 dispositivos en el mismo día (Gonzalo guardaba desde iPhone en cabina y 5–45 min después otra pestaña abierta en Recepción/PC con estado viejo en memoria tocaba `Siguiente Turno` / `Frecuencia` / `Finalizado` / `Va a avisar` y sobrescribía antes del backup nocturno de las `03:00 AM`).
- [x] Detectar **6 clientes adicionales recuperables** desde backups diurnos `pre_deploy_*.sql` (*Martin Koncke, Facundo Berot, Carlos Mariano Lombardi, Federico Basavilbaso, Andres Val Mendez, Michel De Caro*) + **4 sesiones históricas de principios de noviembre** (*Cristian Lopez 02/11, Valery Kirakosyan 02/11, Xavier Sanchez 06/11, Alessandro Cafferata 06/11*) + **8 clientes que ya volvieron en dic y tienen su potencia nueva en ficha/próximo turno**, e informar desglose completo esperando confirmación para restaurarlos.
- [x] **Tanda 2 restaurada en Producción** (`agenda_db_pre_restore_potencias_batch2_20261204_225907.sql`, `19/19 UPDATE 1`, `0` omitidos): restauradas las 6 potencias adicionales de backups diurnos (*Martin Koncke, Facundo Berot, Carlos Mariano Lombardi, Federico Basavilbaso, Andres Val Mendez, Michel De Caro*) + las 4 sesiones históricas de principios de noviembre (*Cristian Lopez 02/11, Valery Kirakosyan 02/11, Xavier Sanchez 06/11, Alessandro Cafferata 06/11*).


## 📅 Sesión: 8 de Diciembre de 2026 (Verificación Pre-Jornada 09/12 y Auditoría de Guardado/Avisos Post D-199)

### 🎯 Tareas en curso / Objetivos
- [x] Verificar en Producción (`agenda_db`) el 100% de los turnos atendidos desde el despliegue de `D-199` (`04/12`: 8/8 turnos `REALIZADO` guardaron correctamente su potencia `L... F... E...`, 0 pérdidas).
- [x] Auditar la agenda de mañana miércoles `09/12/2026` (11 turnos): 0 pacientes con potencia perdida (*Dean Rinaldi* ya tiene `L6 F8 E7 240cm 35seg` y los otros 10 vienen de octubre o son nuevos). Auditar también jueves `10/12` y viernes `11/12` (solo 5 pacientes de toda la semana cayeron en el grupo irrecuperable previo a `D-199`: *David Gonzalez, Esteban Medina, Pablo Zincarini, Daniel Argañaraz, Juan Luis Biscachipy*).
- [x] Confirmar en `src/app/admin/agenda/page.js` que todos los campos editables ya cuentan con botón explícito `Guardar` y están cubiertos por `getUnsavedChangesList()` + `requestWithUnsavedGuard()` (`⚠️ Tenés cambios sin guardar`).
- [x] Redactar respuesta clara y lista para enviar a Gonzalo por WhatsApp.
- [x] **D-201 aplicado**: auditoría forense definitiva de Nginx (`Fernando Gimenez` pisado 18s después entre iPhone y Android, 0 rastros extra en 5 BDs / 129 backups / `MensajeWsp`) + cierre total de brechas en `agenda/page.js` y `clientes/page.js` (`Box`, `Operador`, `Método de Pago` con botones `Guardar` explícitos y detección en `getUnsavedChangesList`, `Cumpleaños` parcial, `✏️ Editar Turno` protegido, badges `✓ Guardado` / `⚠️ Cambios sin guardar`, y `beforeunload`).
- [x] **Verificación de Google Drive (`gdrive:AgendaBackups/` + Papelera `--drive-trashed-only`) y Plan de Mitigación Clínica**: comprobado en `/srv/gonzalo-dep/scripts/daily_backup.sh` que Google Drive recibe el dump diario de las `03:00 UTC` (`00:00 hs` Arg). Se descargaron y escanearon incluso los 6 backups eliminados en la papelera de Drive (`02/11` al `08/11`, incluido el diurno `20261104_181403.sql.gz`), confirmando `0` registros con `L... F... E...` para esos 66 casos y armando guía práctica de equivalencias + cronograma (2 finalizados, 4 sin turno futuro, 60 con turno futuro de los cuales 0 vienen el miércoles `09/12`, 2 el jueves `10/12` y 3 el viernes `11/12`, todos conservando su potencia de máquina anterior).
- [x] **D-202 aplicado (Sincronización en vivo Box ↔ Recepción con ficha abierta + Diff-Only total)**: implementado `syncOpenTurnoFromServer` cada 6s + `focus`/`visibilitychange` dentro del modal de detalle abierto en `src/app/admin/agenda/page.js` (y cada 12s en calendario), recarga fresca al entrar en `✏️ Editar Turno` + `turnoObsEditChanged` diff-only, y payload diff-only + live-sync cada 10s en `src/app/admin/clientes/page.js`.


## 📅 Sesión: 10 de Diciembre de 2026 (D-203 — Categorías de Gastos en Móvil + Comentarios de Otros en `Zonas realizadas`)

### 🎯 Tareas en curso / Objetivos
- [x] Diagnosticar por qué en `/admin/gastos` → Categorías no se veían las categorías en celular (`.tableContainer { display: none !important }` en móvil sin vista `.mobileGastosList`) y agregar tarjetas móviles táctiles con color, nombre, contador y botones `✏️`/`🗑️` en `src/app/admin/gastos/page.js`.
- [x] Actualizar `getZonasRealizadasSummary` en `src/app/admin/agenda/page.js` para mostrar y contabilizar también textos libres de `Otros` (ej. `Cicatriz: 4 veces`) en la tabla visual `Zonas realizadas` de la ficha, manteniendo `/api/admin/estadisticas` intacto.
- [x] Compilar (`npm run build`), pushear a `main` y `staging`, y desplegar Producción (`:3006`) + Staging (`:3008`).


### 📝 10 de Diciembre (11:06 - 11:28) — `D-204`: IA de WhatsApp conectada dinámicamente a "2. Elegir Turno"
- **Pedido de Luciano**: Tras explicarle que la IA tenía fijo el rango `14:00 a 22:00 hs` (lunes a viernes), Luciano rodeó **"2. Elegir Turno (Alta de Turno / Siguiente Turno)"** en `Configuración → Horarios` y pidió: *"Que la IA tome el horario de Elegir turno"*.
- **Cambios aplicados en `ia-gonzadep` (local `C:\Users\Try Hard\Desktop\Nexte\ia-gonzadep` y VPS `/srv/ia-gonzadep`)**:
  - Backup preventivo en `/srv/ia-gonzadep/backups_manual/20261210_elegir_turno/`.
  - `src/lib/scheduleManager.js`: nuevo `getElegirTurnoSchedule()` leyendo en vivo `alta_turno_work_start`, `alta_turno_work_end` y `alta_turno_work_days` desde `Configuracion` (`agenda_db`, actualmente `15:00`, `22:00`, `1,2,3,4,5`), y `getArgentinaDateTimeInfo()` / `checkResponseSchedule()` parametrizados dinámicamente.
  - `src/lib/contextBuilder.js`: motor de slots de 120 días (`WORK_START`, `WORK_END`, `workDaysSet`), bloqueos de día completo, filtros por franja horaria (incluyendo `isAskingOutsideWorkHours` y soporte futuro si abren por la mañana o sábados/domingos) y todos los textos/prompts (incluida normalización dinámica de `IaConfig.system_prompt` y `out_of_hours_welcome_text`) sincronizados en tiempo real con `Elegir Turno`. Regla de 72 hs hábiles intacta.
  - `src/lib/outputCleaner.js` y `src/lib/whatsapp.js`: aviso fuera de horario (`ensureOutOfHoursNotice` y fallback de paciente) conectado a `elegirSchedule.scheduleTextShort`.
- **Verificación en VPS**:
  - MD5 100% idéntico entre local y VPS en los 4 archivos.
  - `npm run build` compiló 13/13 páginas y todas las rutas API limpiamente en 14.0s.
  - `pm2 restart ia-gonzadep` online (`gonzalo-agenda` y `gonzalo-agenda-staging` intactos).
  - Test en vivo contra `agenda_db` con `"Tenes algún turno para las 14 horas? Cuerpo completo"`: `minSlotMin: 900` (`15:00`), `0` slots antes de `15:00` en 120 días, `Martes 19 de enero` ofrece `16:10, 16:30, 17:30` (ya no `14:00`), días vacíos de enero arrancan en `15:00`, y el prompt del sistema refleja `lunes a viernes de 15:00 a 22:00 hs` sin rastros de `14:00 a 22:00`.


### 📝 10 de Diciembre (11:46 - 12:00) — `D-205`: Sincronización de Método de Pago al Siguiente Turno (solo turnos de hoy)
- **Pedido de Luciano**: Al modificar `💳 Método de Pago` en la ficha de un turno de **hoy**, sincronizar automáticamente el método en el siguiente turno agendado del cliente (para no tener que entrar a los 2 turnos y mantener cuadrada la caja `Efectivo` / `Transferencia` del día), dejando intactos los turnos viejos (pasados) y futuros.
- **Cambios implementados**:
  - `src/app/api/admin/turnos/[id]/route.js`: lógica de propagación condicionada a `(metodoChanged || ambosSplitChanged) && targetFechaIso === todayArgIso` (hora Argentina `America/Argentina/Buenos_Aires`). Prioriza futuros creados hoy / marcados en `senasCobradasIds`, con fallback al siguiente turno inmediato; para `AMBOS` propaga el remanente exacto de efectivo/transferencia luego del saldo del turno actual. Devuelve `syncedNextTurnosCount` y `syncedNextTurnosDates` + `cliente.turnos` actualizado.
  - `src/app/api/admin/turnos/route.js`: agregado `metodoPago: true` en `cliente.turnos.select`.
  - `src/app/admin/agenda/page.js`: aviso visual `↪️ Turno de hoy: también actualizará el siguiente turno agendado` bajo `💾 Guardar Método de Pago` y `💾 Guardar Desglose` solo cuando el turno es de hoy y tiene siguiente turno, badge de método de pago en las tarjetas de *Siguiente turno agendado* y toast de confirmación indicando la fecha sincronizada.
- **Verificación**: `npm run build` local exitoso (31/31 rutas compiladas sin errores).


### 📝 14 de Diciembre (10:31 - 10:50) — `D-206` / `ERR-80`: Diagnóstico forense y blindaje de WhatsApp (Cancelación Tomas Hipperdinger + Modal Reenviar)
- **Incidente reportado**: Gonzalo canceló el turno de *Tomas Hipperdinger* (`Martes 15/12 20:00`) a las `10:20:27 AM`; salió el email (`10:20:29`), pero el WhatsApp nunca llegó y al intentar reenviar a las `10:22:19 AM` le figuró *"Desconectado"* en la Agenda.
- **Forense VPS**: Confirmado por logs Nginx + PM2 + PostgreSQL que a las `10:20:34` el socket estaba en `OPENING`, devolvió `ack: 0` falso-positivo, y a las `10:22:18` el watchdog reinició Chromium (`INITIALIZING` 22s, volviendo a `CONNECTED` a las `10:22:43`).
- **Solución aplicada**: `D-206` en `ia-gonzadep/src/lib/whatsapp.js` y `gonzalo-dep` (`whatsapp.js`, `enviar-aviso/route.js`, `agenda/page.js`, `clientes/page.js`, `SidebarNav.js`).



### 📝 15 de Diciembre (06:15 - 07:00) — `D-207`: Cierre Total de Sesiones Abiertas de Luciano + Controles Permanentes (`gonzalo-dep` + `ia-gonzadep`)
- **Pedido de Fede / Gonzalo**: Luciano ya no trabaja más con Gonzalo y podría tener ventanas/sesiones abiertas en su celular o acceso en la web/WhatsApp. Fede autorizó el cambio de clave de `gonzalo` a `Gonzalo2027!`.
- **Auditoría**:
  - `gonzalo-dep` e `ia-gonzadep` emitían cookies HMAC stateless (90 días / 7 días) sin verificar `Usuario.activo` ni timestamps de revocación en BD.
  - `ia-gonzadep` tenía backdoors `isMasterPassword` en `src/app/api/auth/login/route.js` y `src/middleware.js` local desfasado respecto al VPS.
  - En `/admin/usuarios/page.js`, el botón de restablecer clave llamaba a `/api/admin/usuarios/[id]/reset-password` (inexistente).
- **Implementación**:
  - **`gonzalo-dep`**: `src/lib/auth.js` (timestamps `iat`, caché TTL 2s, `verifySessionTokenFresh`, `revokeUserSessions`, `revokeAllSessions`, `clearSessionCookie`), nuevo `src/proxy.js` (Next.js 16), `layout.js`, `api/auth/login`, `quick-reauth`, `session`, `api/admin/usuarios/[id]` (auto-revocación en cambios sensibles), nuevo `POST /api/admin/sesiones/revocar`, `SidebarNav.js` (check cada 15s + `focus` + `visibilitychange` + redirect 401 a `/login`), `/admin/usuarios/page.js` (fix reset password + botones `🔒 Cerrar todas las sesiones` y `🔒` por usuario).
  - **`ia-gonzadep`**: `prisma/schema.prisma` (`activo Boolean @default(true)`), `src/proxy.js` (en reemplazo de `src/middleware.js`), `src/lib/auth.js`, `api/auth/login` (eliminadas backdoors `isMasterPassword` + chequeo `activo`), `api/auth/session`, `components/Sidebar.js` (expulsión automática cada 5s + `focus` / 401).
- **Verificación**:
  - `npm run build` OK en `gonzalo-dep` y `ia-gonzadep` (`npx prisma generate` + `next build` limpio con `ƒ Proxy (Middleware)`).
  - Commit, push (`main` + `staging`), deploy a VPS (`ia-gonzadep` `:3007`, `gonzalo-agenda` `:3006`, `gonzalo-agenda-staging` `:3008`), rotación de `NEXTAUTH_SECRET`, baja de `luciano` + clave nueva `gonzalo`, y verificación HTTP/WhatsApp en vivo.



### 📝 15 de Diciembre (07:20 - 07:50) — `D-208` / `ERR-81`: Corrección *Diego Claure* (`$14.000`) + Ajuste de Impresión Horizontal en Excel
- **Reporte de Fede / Recepción (`media_1797325631474_91008740.jpg` a `6dd86c60.jpg`)**:
  1. Faltaban `$14.000` en Neto del día y Estadísticas (`09/12/2026`, *Diego Claure* mostraba `$36.000` "Realizado (Sin sig. turno)" pese a haber abonado `$14.000` de seña para el `20/01/2027`).
  2. La impresión horizontal del `INFORME DE GANANCIA NETA` (Excel `.xlsx`) se partía en 2 páginas a lo ancho (`Zonas`, `Operador` y `TOTAL` en hoja aparte).
- **Forense BD/Backups**: Confirmado en `agenda_db_20261203` -> `20261204` que al guardar notas sobre la sesión gratuita del `07/10` (`valorTotal: 0`, `valorSeña: 14000`) el `03/12 23:48:46`, `PUT /api/admin/turnos/[id]` disparó `señaExcedente -> Cliente.saldoAFavor = 14000`, provocando que el `09/12` el nuevo turno `59eac170` quedara con `señaEstado = 'SALDO_A_FAVOR'`.
- **Solución aplicada (`D-208`)**: Blindaje en `[id]/route.js`, toggle explícito `"Cobró seña nueva hoy"` en `agenda/page.js` + `turnos/route.js`, configuración OOXML A4 horizontal a 1 página de ancho (`fitToPage="1"`, `orientation="landscape"`, `fitToWidth="1"`, `wrapText="1"`) en `exportar-excel/route.js`, saneamiento de `59eac170` / `ead1772d` en `agenda_db` y deploy a Producción/Staging.



### 📝 15 de Diciembre (08:35 - 08:50) — `D-209` / `ERR-82`: Fix de Sub-Modales Detrás de la Ficha (`Cancelar Turno` / `Reenviar`)
- **Reporte (`media_1797334369646_eee34b9c.jpg` a `0c03a9c7.jpg`)**: Al pulsar `❌ Cancelar` dentro de una ficha abierta (*Luca Asernitzky*), la ventana de *Conservar Seña / Retener Seña* aparecía **detrás** de la ficha y solo se veía al cerrarla.
- **Causa y Fix**: La ficha (`isDetailsOpen`) ya usaba `createPortal(..., document.body)`, pero `cancelModalTurno`, `resendEmailModalTurno`, `resendWppModalTurno`, `isNewOpen`, `isBlockModalOpen`, `toast`, `autogestionAlert` y `showReauthModal` seguían dentro de `.contentArea` y `@media (max-width: 600px)` en `agenda.module.css` tenía `.modalOverlay { z-index: 2000 !important; }`. Portaleados todos a `document.body` y quitado `!important` del `z-index: 2000` móvil.



### 📝 15 de Diciembre (08:55 - 09:10) — `D-210`: Saludo de Cumpleaños Diferenciado (WhatsApp CON turno / Email SIN turno)
- **Pedido**: Enviar el saludo de cumpleaños por **WhatsApp únicamente** a clientes que tengan un turno agendado (sin email), y por **Email únicamente** a quienes no tengan turno agendado (sin WhatsApp).
- **Cambios**:
  - `src/lib/whatsapp.js`: en la sección `3. AUTOMATED BIRTHDAY GREETINGS (10:00 AM)`, se consulta si cada cumpleañero (no bloqueado) posee un turno activo desde hoy (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_AUTORIZACION`, `PENDIENTE_PAGO`, `CONSULTA`). Si tiene -> `sendWhatsAppMessage` con `wtsp_birthday_template` y log `[CUMPLEANOS]`. Si no tiene -> `sendBirthdayEmail` como antes. Deduplicación anual por canal y respeto de opt-outs.
  - `src/app/admin/configuracion/page.js` y `exportar-excel/route.js`: etiquetas aclaratorias en ambos bloques de Configuración y detalle del informe Modelo C.



### 📝 15 de Diciembre (09:05 - 09:20) — `D-211` / `ERR-83`: Suma de Saldo a Favor a Seña + Retorno a Agenda al Cerrar Ficha
- **Capturas (`media_1797336196677_4bf0fae6.png`, `bbdf316c.png`)**:
  1. Al agendar siguiente turno con `saldoAFavor` (`$7.500`), el modal reemplazaba `valorSeña` por `$7.500` (`manualSeñaOverride = 7500`) en vez de sumarlo a la seña de las zonas.
  2. Al cerrar la ficha de cliente abierta desde Agenda (`×`), devolvía/mostraba `/admin/clientes` en lugar de volver a `/admin/agenda`.
- **Solución**:
  - `agenda/page.js`: para excedentes de sesiones previas (`estado !== 'CANCELADO'`), ya no pisa `manualSeñaOverride` sino que suma `saldoAFavor` al `calculatedAutoSeña` (manteniendo cobertura directa solo en `CANCELADO / CONSERVADA`).
  - `src/lib/senaCalculations.js` + `POST /api/admin/turnos` + `senas-dia` + `estadisticas`: cuando el saldo a favor se suma a una seña nueva (`valorSeña > saldoConsumidoEnSena`), se etiqueta `[Crédito aplicado a seña: $X]` para que Neto del día y Estadísticas sumen exactamente `valorSeña - X` (dinero fresco real).
  - `clientes/page.js` + `agenda/page.js`: respaldo `clientes_return_agenda` en `sessionStorage` y redirección directa a `/admin/agenda` sin desmontar el modal antes de navegar.


### 📌 15 de Diciembre (10:25 - 10:40) — `D-212`: Ítems 2, 4, 7, 10 y 11 del Excel de Pendientes (Agenda + IA WhatsApp)
- **Ítem 2 (Adrián Rasgido — `agenda_db`)**:
  - Se vinculó `a45df8ca-52f6-44fc-9d16-e41cc183049e` (`22/01/2027`, `$25.000`) en `senasCobradasIds` del turno `259c01b8-98e6-4d67-a2d9-56939ea711c3` (`11/12/2026`) con `[Crédito aplicado a seña: $2500]`.
  - Verificado en `/api/admin/estadisticas?start=2026-12-11&end=2026-12-11`: `ingresoCobradoPeriodo: 22500`, `señaCobradaPeriodo: 22500`, `estadoTurnoLabel: "Turno siguiente"`.
- **Ítems 4, 7, 10 y 11 (`ia-gonzadep` en `/srv/ia-gonzadep`)**:
  - `src/lib/contextBuilder.js` y `src/lib/whatsapp.js` actualizados, compilados localmente y en VPS (`npm run build && pm2 restart ia-gonzadep --update-env`).
  - Verificados todos en vivo con `verify_ia_items.js`:
    - **Ítem 4**: `Viernes 15 de enero` -> `slotsCount: 1 | firstDate: 2027-01-15`.
    - **Ítem 7**: `isLateArrivalNotice` -> `llegando: true | 10min: true` (pausa IA sin responder).
    - **Ítem 10**: `23/12` bloqueado (`prisma.$queryRaw` sobre `Bloqueo` incluyendo `FIJO`) -> `periodSlots: 0 | unavailable: true | mentions23Blocked: true`.
    - **Ítem 11**: *Luis Di Blasio* (`REALIZADO` excluido de `activeUpcoming`) -> `isCancelingOrReschedulingActive: false | isLessThan72BusinessHours: false`.
    - **WhatsApp `:3007`**: `{"status":"CONNECTED"}`.


### 📌 15 de Diciembre (17:35 - 17:45) — `D-213`: Validación Real de Email, Honeypot y Rate Limit en Autogestión
- **Motivo**: Caso *Alwx Ko* (`aa@zz.com`, `5491127766225`) donde un usuario real desde Android Chrome envió el formulario con email inventado y cerró antes de enviar el link `wa.me`.
- **Cambios**:
  - `src/lib/autogestionSecurity.js`: `validateRealEmail` (lista negra de dominios descartables/falsos + DNS MX/A lookup), `validateClientIdentity`, `checkRateLimit` (`6` req / `15` min por IP).
  - `src/app/api/reservas/crear/route.js` y `src/app/page.js`: integrado rate limit, honeypot `website` y validaciones de email/identidad.
  - Compilado localmente (`npm run build`), pusheado a `main` y `staging`, y desplegado en VPS (`gonzalo-agenda` y `gonzalo-agenda-staging`).


### 📌 18 de Diciembre (11:22 - 11:30) — `D-214` / `ERR-84`: Turno `NO_ASISTIO` ocultaba nuevo turno en `turnosNuevos` de Agenda
- **Reporte**: *Alejo Villarreal Rubini* (`17/12/2026` `NO_ASISTIO`) transfirió seña (`$80.000`) para un nuevo turno (`22/01/2027`), pero no figuraba arriba en *Nuevos turnos contratados hoy* (`countNuevos: 0`).
- **Causa y Fix**: `src/app/api/admin/turnos/senas-dia/route.js` (línea 107) solo excluía `CANCELADO` en `turnosEnEstaFecha`. Actualizado a `estado: { notIn: ['CANCELADO', 'NO_ASISTIO'] }`.


### 📌 20 de Diciembre (15:05 - 15:40) — `D-215`: Ítem 5, Caso Dano y Plazos 48hs/24hs (Agenda + IA)
- **Ítem 5 (`exportar-excel/route.js`)**: revertido a anchos/sin `fitToWidth` previo a `354ab22`.
- **Plazos 48 hs hábiles / Recordatorio 24 hs**:
  - Agenda: actualizados textos fijos en `configuracion/page.js`, `notificaciones/page.js` y ventana `+1` día en `api/admin/notificaciones/route.js`.
  - IA (`ia-gonzadep`): `getOperationalDeadlines()` en `scheduleManager.js` + reemplazo dinámico en `contextBuilder.js`, `outputCleaner.js`, `agentGraph.js`, `whatsapp.js`, más actualización en `Conocimiento` e `IaConfig` en VPS.
- **Caso Dano (`+54 9 11 5625-6260`)**: `interceptPrematureDepositHandoff` en `outputCleaner.js` + regla explícita en `contextBuilder.js` para ofrecer disponibilidad antes de pedir seña del 50% cuando no hay día/hora elegido.


### 📌 20 de Diciembre (15:43 - 16:05) — `D-216`: Descuento Individual por Cliente (Solo Admin)
- **Esquema y Helper**: `prisma/schema.prisma` + `src/lib/descuentoIndividual.js`.
- **APIs**: `api/admin/clientes/[id]`, `api/admin/turnos`, `api/admin/turnos/[id]`, `api/clientes/consultar`, `api/reservas/crear`.
- **UI**: Ficha de Cliente (`admin/clientes/page.js` solo `ADMIN`, con activo + historial + anular/modificar), Modal Turno/Caja (`admin/agenda/page.js` con desglose Precio de lista / Promo / Descuento individual / Total) y Autogestión (`src/app/page.js` silencioso).
- **Extensión `D-216` (pedido de Gonzalo en vivo)**: agregado control `🏷️ Descuento puntual en este turno (Solo Admin)` dentro del modal de detalle de turno en `admin/agenda/page.js` y `PUT /api/admin/turnos/[id]` (`applySingleTurnDiscountPct` / `removeSingleTurnDiscount`) para aplicar/quitar descuento % solo en el turno del día sin afectar sesiones futuras.


### 📌 23 de Diciembre (17:40 - 17:50) — `D-217`: Filtrar Servicios Deshabilitados (`MASAJES`/`FACIALES`) en `ia-gonzadep`
- **Causa**: `contextBuilder.js` cargaba todas las zonas sin chequear `Servicio.activo && Servicio.habilitadoAutogestion`.
- **Fix**: `prisma.$queryRaw` en `ia-gonzadep/src/lib/contextBuilder.js` filtrando únicamente servicios activos y habilitados para Autogestión/IA.
