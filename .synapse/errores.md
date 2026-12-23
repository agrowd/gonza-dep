# errores.md - Registro de Errores Encontrados y Soluciones

## ERR-01: Colisión de Puertos con landing page (2026-06-18)
**Síntoma:** Al entrar a la agenda se veía la landing page de Nexte.
**Root Cause:** El puerto 3005 ya estaba tomado en el VPS por la web principal.
**Solución:** Se cambió el puerto interno a 3006 en la configuración de PM2, Nginx y deploy.sh.
**Estado:** ✅ FIXED

## ERR-02: TypeError en SidebarNav por usePathname() retornando null en SSR (2026-06-23)
**Síntoma:** Crash del cliente mostrando "This page couldn't load" inmediatamente después del login.
**Root Cause:** `usePathname()` devuelve `null` temporalmente durante la fase inicial de hidratación/SSR, lo que hacía fallar a `pathname.startsWith()`.
**Solución:** Se aplicó validación condicional `pathname ? pathname.startsWith(...) : false` en `SidebarNav.js`.
**Estado:** ✅ FIXED

## ERR-03: ReferenceError: zonasText is not defined (2026-06-23)
**Síntoma:** La página de la agenda del administrador se rompe mostrando un error de renderizado en React.
**Root Cause:** Typo en `src/app/admin/agenda/page.js`, la variable se declaró como `zonesText` pero se renderizó como `zonasText`.
**Solución:** Se renombraron las referencias de declaración a `zonasText` para coincidir con el llamado del render.
**Estado:** ✅ FIXED
## ERR-04: Fallo en creación de preferencia de MercadoPago por auto_return (2026-06-23)
**Síntoma:** Al finalizar el proceso de reserva en la landing, el botón de MercadoPago no abría la pasarela de pagos.
**Root Cause:** La API de MercadoPago rechaza la creación de preferencias con `auto_return: 'approved'` si los `back_urls` no son dominios HTTPS válidos (nuestro `.env` tenía configurado el IP local `http://187.127.9.216:3006`).
**Solución:** Se actualizó `NEXT_PUBLIC_APP_URL` en el archivo `.env` del VPS a `https://agenda.depilacionparahombres.com` y se recompiló la aplicación en producción.
**Estado:** ✅ FIXED

## ERR-05: ReferenceError: endOfWeek is not defined en notificaciones (2026-06-23)
**Síntoma:** Al ingresar a la sección de notificaciones, la lista de turnos para enviar recordatorios aparece vacía.
**Root Cause:** En el endpoint de la API `src/app/api/admin/notificaciones/route.js`, el JSON devuelto intentaba acceder a `startOfWeek` y `endOfWeek`, variables que no estaban declaradas en todos los scopes del método GET.
**Solución:** Se reemplazaron las variables devueltas por `startRange` y `endRange`, las cuales están siempre definidas en la firma del método.
**Estado:** ✅ FIXED

## ERR-06: ReferenceError: timeToMinutes is not defined en creación/edición de turnos (2026-06-23)
**Síntoma:** Al intentar guardar un bloqueo manual o reprogramar un turno, la petición devuelve error 500 y no guarda los datos.
**Root Cause:** En `src/app/api/admin/turnos/route.js` y `src/app/api/admin/turnos/[id]/route.js` se utilizó la función auxiliar `timeToMinutes` para calcular la duración, pero la función no estaba declarada ni importada en ninguno de los dos archivos.
**Solución:** Se declaró el helper `timeToMinutes` al inicio de ambos archivos de ruta.
**Estado:** ✅ FIXED

## ERR-07: 501 5.1.7 Bad sender address syntax - Emails no se envían (2026-06-25)
**Síntoma:** Los emails de confirmación, cancelación e inasistencia nunca llegan al cliente. Los logs de PM2 muestran `Mail command failed: 501 5.1.7 Bad sender address syntax` en el comando `MAIL FROM`.
**Root Cause:** La variable `SMTP_FROM` en el `.env` del VPS contenía comillas escapadas con backslash (`\"Gonzalo Depilación\" <turnos@...>`) que dotenv de Node.js interpretaba literalmente, produciendo un valor `"Gonzalo Depilación" <turnos@...>` (con comillas literales dentro), lo cual es una dirección de remitente inválida para el servidor SMTP de Hostinger.
**Solución:** Se refactorizó `src/lib/email.js` para usar el formato de objeto de dirección de Nodemailer `{name: 'Gonzalo Depilacion', address: 'turnos@...'}` en vez de construir la dirección desde una variable de entorno con caracteres especiales. Se simplificó `SMTP_FROM` en el VPS a solo la dirección de email.
**Estado:** ✅ FIXED

## ERR-08: Duración de turno inconsistente entre disponibilidad y resumen (2026-06-25)
**Síntoma:** En la pantalla de confirmación de reserva, el resumen muestra "14:00 a 14:30 (40 min)" — la hora fin dice 14:30 (30 min de duración) pero el texto dice 40 min.
**Root Cause:** La API de disponibilidad (`/api/disponibilidad`) calculaba los slots con `calculateTurnDetails(zones, false)` (sin bonus de nuevo cliente = 30 min para Brazos), pero la pantalla de resumen usaba `calculateTurnDetails(zones, true)` (con bonus = 40 min). El `horaFin` del slot era correcto (14:30) pero la duración mostrada era la del cálculo con bonus (40 min). Además, la API de creación de reservas (`/api/reservas/crear`) también usaba el flag `isNewClient` basado en si el cliente era nuevo en la DB, lo que generaba un `horaFin` diferente al que se mostraba al usuario.
**Solución:** Se unificó el cálculo usando `isNewClient=false` consistentemente en: (1) la búsqueda de disponibilidad, (2) el resumen del frontend, y (3) la API de creación de reservas. El bonus de nuevo cliente es un margen operativo interno, no debe afectar lo que ve el cliente.
**Estado:** ✅ FIXED

## ERR-09: ReferenceError: valorTotal is not defined al abrir turno en la Agenda (2026-08-12)
**Síntoma:** Cartel rojo de "Ocurrió un error en el sistema" con "Error: valorTotal is not defined" al hacer clic en cualquier turno de la agenda.
**Root Cause:** En la función `getUpdatedTurnoPrices` de `src/app/admin/agenda/page.js`, las variables `valorTotal` y `bonificacion` no estaban declaradas con `let` antes del bloque condicional `if (hasDiscount) ... else ...`, provocando un ReferenceError en tiempo de ejecución de React al abrir el detalle del turno.
**Solución:** Se declararon explícitamente `let valorTotal = currentBaseTotal;` y `let bonificacion = 0;` al inicio del cálculo de precios actualizados.
**Estado:** ✅ FIXED

## ERR-10: Inyección de Zonas Duplicadas por Seed de Proyecto IA (`ia-gonzadep`) (2026-08-14)
**Síntoma:** En la agenda aparecieron zonas duplicadas ("Espalda Completa", "Pecho", "Abdomen", "Piernas Completas", "Barba y Cuello", etc.) con precios y nombres no oficiales.
**Root Cause:** El nuevo proyecto `/srv/ia-gonzadep` se conectaba a la misma base de datos PostgreSQL `agenda_db` y su `seed.js` ejecutaba un catálogo de zonas genéricas en cada inicio/despliegue.
**Solución:** Se eliminaron las 8 zonas duplicadas de la base de datos PostgreSQL, se desactivó el seeding de zonas en `/srv/ia-gonzadep/prisma/seed.js` y se reinició la aplicación. La base de datos ahora contiene exclusivamente las 10 zonas oficiales.
**Estado:** ✅ FIXED

## ERR-11: Capping a las 20:00 hs al buscar disponibilidad en Alta de Turno (2026-09-04)
**Síntoma:** Al buscar turnos en `/admin/alta-turno` con franja horaria "Hasta las: 10:00 p.m." (22:00) y duración de 90 min, el último turno retornado era `18:30 hs ➔ 20:00 hs`, no mostrando horarios posteriores como `20:30 hs ➔ 22:00 hs`.
**Root Cause:** En `src/app/api/admin/alta-turno/disponibilidad/route.js`, el cálculo de `filterEndMin` utilizaba `Math.min(workEndMin, timeToMinutes(horaHasta))`. Dado que la configuración general de atención en base de datos tiene `work_end = '20:00'`, `Math.min('20:00', '22:00')` se limitaba a las 20:00 hs ignorando la búsqueda extendida del operador.
**Solución:** Se actualizó la API para utilizar directamente los minutos provistos por el operador (`timeToMinutes(horaHasta)` y `timeToMinutes(horaDesde)`) sin recortar con `work_start`/`work_end` cuando son ingresados manualmente.
**Commit:** `b4acae3`
**Estado:** ✅ FIXED

## ERR-12: Desfase en recordatorios automáticos de WhatsApp por intervalo de polling (2026-09-06)
**Síntoma:** Los recordatorios de 48hs de WhatsApp salieron a las 10:08 hs en vez de a las 10:00 hs en punto.
**Root Cause:** `startReminderCron` utilizaba `setInterval` de 15 minutos (`15 * 60 * 1000`). Si el servidor se iniciaba a las XX:08 (o XX:23, etc.), el primer chequeo dentro de la ventana de las 10:00 AM caía a las 10:08 AM.
**Solución:** Se redujo el intervalo de polling a 1 minuto (`60 * 1000`), ejecutando el despacho inmediatamente en el minuto 10:00:xx AM.
**Estado:** ✅ FIXED

## ERR-13: Modal de edición cerrado al reprogramar turno desde Alta de Turno (2026-09-06)
**Síntoma:** Al seleccionar un nuevo horario en Alta de Turno con `modo=reprogramar`, la pantalla regresaba a la agenda pero no mostraba ninguna ventana modal para confirmar los cambios.
**Root Cause:** En `src/app/admin/agenda/page.js`, al procesar `reprogramarTurnoId`, se invocaba `setIsEditing(true)` pero se omitía `setIsDetailsOpen(true)`. El modal principal solo se renderiza si `isDetailsOpen && selectedTurno` es verdadero.
**Solución:** Se agregó la llamada a `setIsDetailsOpen(true)` y se sincronizó `selectedDate` y `currentWeekStart` con la nueva fecha seleccionada.
**Estado:** ✅ FIXED

## ERR-14: Error interno al guardar turno desde "Programar Siguiente Turno" por truncamiento con parseInt (2026-09-07)
**Síntoma:** Al agendar un turno mediante "Programar Siguiente Turno", tras seleccionar el nuevo horario y tocar "Guardar Turno" en el modal, saltaba un popup rojo con "⚠️ Error interno" y el turno no se guardaba.
**Root Cause:** En `src/app/admin/agenda/page.js`, al leer `clienteIdParam` de la URL, se hacía `(parseInt(clienteIdParam, 10) || clienteIdParam)`. Cuando el UUID del cliente en PostgreSQL iniciaba con dígitos (ej: `24ae95df-...`), `parseInt` truncaba el UUID extrayendo únicamente el número entero `24`. Al enviar `{ clienteId: 24 }` (tipo Int) a `POST /api/admin/turnos`, Prisma fallaba con `PrismaClientValidationError: Expected String, provided Int` en `prisma.cliente.findUnique({ where: { id: finalClienteId } })`.
**Solución:** 
1. Se reemplazó el casteo erróneo en `src/app/admin/agenda/page.js` por `String(clienteIdParam)`, preservando íntegramente el UUID del cliente.
2. En `src/app/api/admin/turnos/route.js`, se aseguró `finalClienteId = clienteId ? String(clienteId) : null`, y se implementó un mecanismo resiliente de resolución de cliente (búsqueda por ID, fallback por DNI/email/WhatsApp, y chequeo seguro de `turnos.length`).
**Estado:** ✅ FIXED

## ERR-15: Endpoint GET /api/admin/turnos/[id] inexistente (405 Method Not Allowed) y rango administrativo restrictivo al reprogramar (2026-09-07)
**Síntoma:** Al tocar "Reprogramar" en un turno y elegir fecha/hora en Alta de Turno, al volver a la agenda no se abre la ventana para guardar o agendar el turno reprogramado, mostrándose la agenda vacía.
**Root Cause:**
1. `src/app/api/admin/turnos/[id]/route.js` no disponía del método `GET` (solo tenía `PUT` y `DELETE`). Al ejecutar `fetch('/api/admin/turnos/' + reprogramarTurnoId)` en la agenda, el servidor devolvía `405 Method Not Allowed`. Como la respuesta no traía el objeto del turno sino un JSON de error o HTML, `setSelectedTurno(turno)` nunca se invocaba y la condición `{isDetailsOpen && selectedTurno && (...)}` permanecía en falso, impidiendo que el modal se renderice.
2. `alta-turno/page.js` utilizaba `router.push()` con query params parciales en lugar de navegación de página completa `window.location.href`, lo que en navegadores móviles causaba transiciones superficiales sin remontar correctamente los hooks.
3. `PUT /api/admin/turnos/[id]` y `POST /api/admin/turnos` validaban rígidamente contra `work_start` y `work_end` de la configuración (12:30 a 22:00 hs), rechazando turnos administrativos en horarios especiales fuera de esa franja (ej. 11:30 o 22:00 a 23:00 hs).
4. `alta-turno/disponibilidad` consideraba como ocupado el propio turno que se estaba reprogramando si el operador deseaba moverlo en el mismo día, y excluía indebidamente turnos activos con estado `REPROGRAMADO`.
**Solución:**
1. Se implementó el método `GET` con autenticación de sesión en `src/app/api/admin/turnos/[id]/route.js` retornando el turno completo con su relación `cliente`.
2. Se flexibilizó el rango horario permitido para operaciones del administrador a `07:00` a `23:00` hs en `PUT /api/admin/turnos/[id]` y `POST /api/admin/turnos`.
3. Se actualizó `alta-turno/page.js` para usar `window.location.href` garantizando montaje fresco con todos los parámetros (`date`, `newDate`, `newTime`, `newHoraFin`, `zones`, `hasOtros`).
4. Se agregó soporte para `excludeTurnoId` en `/api/admin/alta-turno/disponibilidad` y se corrigió el filtro de estados para considerar `REPROGRAMADO` como turno activo que ocupa franja horaria.
## ERR-16: Recálculo automático de seña persistente y fallo silencioso de despliegue en VPS (2026-09-08)
**Síntoma:** Al usar "Programar Siguiente Turno", el modal de agendado de la agenda continúa recalculando automáticamente la seña al 50% de las zonas (ej: $34.500 en vez de $15.500).
**Root Cause:**
1. En el VPS de producción (`/srv/gonzalo-dep`), existía un commit local `9e4884c` no integrado en GitHub, lo cual provocó que `git pull origin main` en `deploy_vps_workspace.js` fallara por divergencia de ramas (`Your branch and origin/main have diverged`). Como consecuencia, el commit `da7f8eb` nunca se desplegó en producción y el servidor siguió ejecutando el build anterior.
2. En `src/app/admin/agenda/page.js`, existía una segunda llamada asíncrona redundante a `setNewTurno` dentro de `fetch('/api/zonas')` que calculaba `calcs.valorSeña` en paralelo al efecto principal de recálculo de precios, y el chequeo de zonas vacías reseteaba `valorSeña: 0` antes de procesar el parámetro de seña.
**Solución:**
1. Se integraron en local los cambios de `9e4884c` de WhatsApp (watchdog de liveness de Chromium, resolución de JID/LID con getNumberId y deduplicación de recordatorios con estado ENVIADO).
2. Se eliminó la llamada redundante a `setNewTurno` en `fetch('/api/zonas')`, dejando la responsabilidad unificada en el efecto centralizado de precios, y se protegió `manualSeñaOverride` contra cualquier reseteo a 0.
3. Se sincronizó el repositorio y se recompiló y desplegó tanto en el entorno de producción (puerto 3006) como en staging (puerto 3008).
**Estado:** ✅ FIXED

## ERR-17: Seña calculada sobre el total original sin descuento (2026-09-09)
**Síntoma:** Al agendar un turno con descuento (ej: 10%), el total se reducía a $68.000 pero la seña se calculaba sobre el valor base de catálogo ($75.000), resultando en $37.500 en lugar del 50% del valor bonificado ($34.000).
**Root Cause:** En el `useEffect` de cálculo de importes, `autoSeña` se obtenía de `calcs.valorSeña`, valor que no contemplaba bonificaciones porcentuales ni fijas.
**Solución:** Se unificó `calculatedAutoSeña = Math.round(finalTotal * 0.5)` y se ajustó la lógica para actualizar señas desfasadas cuando se activa o cambia un descuento.
**Estado:** ✅ FIXED

## ERR-18: Recálculo involuntario de duración al seleccionar horario en Siguiente Turno (2026-09-09)
**Síntoma:** Al presionar "Agendar Siguiente Turno" para un turno de duración personalizada (ej. 30 min para una zona de 20 min de catálogo), en Alta de Turno la duración se visualiza correctamente en 30 min, pero al seleccionar el slot y abrir el modal en la agenda, la hora fin se recalculaba automáticamente a 20 min.
**Root Cause:** Al recibir los parámetros en `/admin/agenda`, `manualHoraFinOverride` se inicializaba rígidamente en `false`. En consecuencia, el efecto de React `newTurno` recalculaba `horaFin` en base a la duración del catálogo de zonas base.
**Solución:** Se activó `manualHoraFinOverride: Boolean(horaFinParam || (timeParam && searchParams.has('duracion')))` y se sincronizó `autoHoraFin`. Si el operador cambia las zonas en el modal (`toggleNewTurnoZone`), se reactiva el recálculo dinámico.
**Estado:** ✅ FIXED

## ERR-19: Sobrescritura de nombres de clientes con notas de WhatsApp por el bot de IA (2026-09-10)
**Síntoma:** Varios turnos en la Agenda Web (`agenda.depilacionparahombres.com`) aparecían con los nombres de contacto crudos del celular de Gonzalo (ej. `Laser Alan Taborda 23-7-26 Abd $20...`, `Laser Pablo Zincarini 13-8-16 Pier Esp Gl $79k`, `Laser Claudio Maidana`, `Cancelo Laser Ariel Benitez...`).
**Root Cause:** En el servicio `ia-gonzadep` (`/srv/ia-gonzadep/src/lib/whatsapp.js`), la función `syncWhatsAppContactsToDb` ejecutaba `prisma.cliente.update({ where: { id: conv.clienteId }, data: { nombreCompleto: targetName } })` cada vez que el bot iniciaba o reconectaba con WhatsApp. Al leer los 10.335 contactos de la libreta telefónica de Gonzalo, sobreescribía directamente `Cliente.nombreCompleto` en `agenda_db` con las notas clínicas y de precios que Gonzalo anota en su agenda telefónica.
**Solución:**
1. En `/srv/ia-gonzadep/src/lib/whatsapp.js`, se eliminó la actualización a `Cliente.nombreCompleto` en `syncWhatsAppContactsToDb`, restringiendo `targetName` únicamente al modelo `ConversacionWsp.nombreContacto`.
2. Se protegió la auto-extracción de nombres en saludos de chat para que no sobreescriba nombres válidos existentes en `Cliente`.
3. Se ejecutó un script de saneamiento que restauró los nombres limpios de los 19 clientes afectados en `agenda_db` y migró de manera segura cualquier detalle o nota de precios/fechas al campo `Cliente.notasGonzalo`.
4. Se recompiló `ia-gonzadep` (`npm run build`) y se reinició el servicio en PM2, verificando en vivo que tras el sync no se altere ningún registro de `Cliente`.
**Estado:** ✅ FIXED

## ERR-20: Ranuras a 10 min en filtro de 30 min, fallo de notificaciones WhatsApp por doble sesión y sobreescritura de seña cargada (2026-09-10)
**Síntoma:**
1. En `/admin/alta-turno`, con "MOSTRAR TURNOS: Cada 30 min", el buscador ofrecía turnos espaciados por 10 minutos (ej: 14:00 -> 14:50 y 14:10 -> 15:00).
2. Los turnos creados no enviaban confirmaciones automáticas de WhatsApp (fallando con `FALLIDO: El servicio de WhatsApp no está conectado`), a pesar de que el operador veía WhatsApp conectado en el bot de IA (`admin.depilacionparahombres.com`).
3. Al agendar el siguiente turno para clientes con señas fijas históricas (ej: Sergio Escalante $13.000) y seleccionar zonas diferentes (Cuerpo Completo $150.000), la seña se recalculaba forzosamente al 50% ($75.000) en lugar de respetar la seña cargada.
**Root Cause:**
1. En `/api/admin/alta-turno/disponibilidad/route.js`, en huecos de 60 min con duración de 50 min, ni la búsqueda forward ni backward cumplían la condición limpia de remanente (`remAfter < 30`). El bloque de fallback agregaba automáticamente el inicio (`gap.start`, 14:00) y el final (`gap.end - duracion`, 14:10), creando ranuras a 10 min de separación.
2. `gonzalo-agenda` (puerto 3006) y `ia-gonzadep` (puerto 3007) corren como procesos independientes. El cliente WhatsApp de `gonzalo-agenda` quedó en `QR_RECEIVED`/desconectado mientras el de `ia-gonzadep` estaba 100% conectado en la misma máquina.
3. En `src/app/admin/alta-turno/page.js`, `displaySeña` dependía de `!userModifiedZones`. Al tildar zonas, `userModifiedZones` pasaba a `true`, anulando `señaParam`. En `src/app/admin/agenda/page.js`, `toggleNewTurnoZone` borraba `manualSeñaOverride: undefined`.
**Solución:**
1. Se reemplazó el algoritmo en disponibilidad por un avance estricto de 30 en 30 minutos desde el inicio del hueco disponible sin bifurcaciones forward/backward ni fallbacks que generen desfases menores a 30 min.
2. Se implementó el endpoint `/api/whatsapp/send` en `ia-gonzadep` y se configuró un relay transparente en `gonzalo-dep` (`src/lib/whatsapp.js`) que delega el envío a dicho endpoint si el cliente local no está conectado, sincronizando además el estado de conexión entre ambos paneles.
3. En `alta-turno`, `displaySeña` preserva incondicionalmente `señaParam` ("traer el valor cargado"). En la agenda, `toggleNewTurnoZone`, `toggleEditTurnoZone`, `setEditTurno` y los selectores de extras preservan `manualSeñaOverride`.
**Estado:** ✅ FIXED
## ERR-21: ReferenceError: setUserModifiedZones is not defined al tocar Otros en Alta de Turno (2026-09-11)
**Síntoma:** Al tocar la tarjeta "Otros (Extras)" en `/admin/alta-turno`, no se abrían los campos de texto y precio para escribir la zona extra.
**Root Cause:** En la limpieza del estado no utilizado de `userModifiedZones`, se eliminó la declaración `const [userModifiedZones, setUserModifiedZones] = useState(false);` pero quedaron dos llamadas activas a `setUserModifiedZones(true)` en el `onClick` de la tarjeta "Otros" y en el `onChange` de `otrosPrecio`. Esto producía un `ReferenceError: setUserModifiedZones is not defined` en tiempo de ejecución al interactuar con el elemento, impidiendo la alternancia de `hasOtros`.
**Solución:** Se eliminaron las dos llamadas residuales a `setUserModifiedZones(true)` en `src/app/admin/alta-turno/page.js`.
**Estado:** ✅ FIXED

## ERR-22: Fallo en el Cron de Recordatorios de 48 Horas por falta de soporte de Relay (2026-09-12)
**Síntoma:** Gonzalo reporta el sábado 12 de septiembre a las 10:41 hs: *"Hola fede hoy no salieron los WhatsApp de 48hs , podrías revisar gracias!"*. Los 8 clientes con turno para el lunes 14 de septiembre no recibieron sus recordatorios automáticos de 48hs a las 10:00 AM.
**Root Cause:**
1. `checkAndSendReminders()` en `src/lib/whatsapp.js` comprobaba `if (globalThis.whatsappStatus !== 'CONNECTED') return;`. En el servidor de producción (puerto 3006), `globalThis.whatsappStatus` está en `QR_RECEIVED` porque la sesión de WhatsApp Web compartida está autenticada y activa en el proceso `ia-gonzadep` (puerto 3007).
2. El cron ignoraba la disponibilidad del relay `http://localhost:3007/api/whatsapp/send`.
3. En la línea 568, existía otra guarda `if (globalThis.whatsappStatus === 'CONNECTED')` que impedía llamar a `sendWhatsAppMessage()`, el cual sí contenía la lógica de reenvío por relay.
4. En la consulta de `existingNotification`, se verificaba `turnoId: t.id` sin restricción temporal, causando que turnos reprogramados de semanas anteriores fuesen ignorados si tenían un log antiguo.
**Solución:**
1. `checkAndSendReminders` ahora llama a `await checkRelayStatus()` y obtiene el estado unificado con `getWhatsAppStatus()`. Si el relay está conectado, procede con el despacho.
2. Se removió la guarda local en el bucle de envío para invocar directamente `sendWhatsAppMessage(t.cliente.whatsapp, rawMessage)`.
3. Se añadió filtro de ventana temporal (`fechaEnvio: { gte: threeDaysAgo }`) para `existingNotification`.
4. Se agregó parámetro `force = false` a `checkAndSendReminders` para permitir ejecuciones forzadas on-demand sin importar la franja horaria.
5. Se protegió el watchdog para no disparar alertas por email ni reintentos agresivos si el relay está conectado.
**Estado:** ✅ FIXED

## ERR-23: Reincidencia en la sobrescritura de nombres de clientes por syncWhatsAppContactsToDb en ia-gonzadep (2026-09-15)
**Síntoma:** Gonzalo envía captura de pantalla de la agenda web donde reaparecieron turnos con prefijo "Laser " y notas de libreta telefónica (ej. "Laser Claudio M...", "Laser Juan P...", "Laser Sergio Escalante...").
**Root Cause:** En el servicio `ia-gonzadep` (`/srv/ia-gonzadep/src/lib/whatsapp.js`), la línea 1507 todavía conservaba la llamada `await prisma.cliente.update({ where: { id: conv.clienteId }, data: { nombreCompleto: targetName } })`. Al sufrir el bot un microcorte y reinicio por watchdog a las 19:55 hs, leyó la libreta de contactos y sobreescribió en masa los nombres de 50 clientes en `agenda_db`.
**Solución:**
1. En `ia-gonzadep` (local y VPS), se eliminó incondicionalmente la llamada a `prisma.cliente.update` de `syncWhatsAppContactsToDb`. Los contactos de la libreta ahora actualizan única y exclusivamente `ConversacionWsp.nombreContacto` y `estadoIa`.
2. Se blindó la extracción de nombres de saludos para que verifique si el cliente ya cuenta con un nombre válido en `Cliente` antes de tocar `Cliente.nombreCompleto`.
3. Se recompiló `ia-gonzadep` en el VPS (`npm run build`, 20.2s) y se reinició el proceso PM2 (ID 134).
4. Se ejecutó un script transaccional en `agenda_db` que saneó a los 50 clientes afectados: removió prefijos ("Laser ", "Va a avisar ", etc.) y migró de forma segura todas las notas clínicas y de precios a `Cliente.notasGonzalo`.
5. Se verificó que la consulta de nombres alterados ahora retorna 0 registros.
**Estado:** ✅ FIXED

## ERR-24: Botones de estado sin respuesta por ReferenceError, turno previo no se marca Realizado en Siguiente Turno y botones duplicados (2026-09-18)
**Síntoma:** 
1. Al tocar los botones rápidos `[ Realizado ]`, `[ Finalizar ]`, `[ Mantenimiento ]` o `[ Va a Avisar ]` en el detalle del turno, la interfaz no responde ("no pasa nada").
2. Al agendar un nuevo turno con `[ Siguiente Turno ]`, la cita recién atendida permanecía en estado `SEÑADO` (azul) en lugar de pasar automáticamente a `REALIZADO` (verde).
3. Los botones de `[ Reenviar WhatsApp (48hs) ]` y `[ Reenviar Aviso Email ]` aparecían duplicados al pie del modal de detalles.
**Root Cause:**
1. En `src/app/api/admin/turnos/[id]/route.js`, en el método `PUT`, faltaba la línea `const body = await request.json();` antes de la desestructuración de campos, lanzando un `ReferenceError: body is not defined` no controlado y retornando HTTP 500 en todas las actualizaciones de estado. En el frontend `handleUpdateStatus` fallaba silenciosamente al no cumplir `res.ok`, sumado a confirmaciones nativas `confirm(...)` que bloqueaban la interacción táctil en navegadores móviles.
2. Al pulsar `[ Siguiente Turno ]`, ni `handleAgendarSiguienteTurno` ni `alta-turno` transferían el ID del turno previo (`prevTurnoId`). `POST /api/admin/turnos` creaba la nueva cita pero carecía de referencia a la cita anterior para actualizarla en la base de datos.
3. El pie del modal de detalles contenía botones de reenvío duplicados que ya se encontraban presentes de forma interactiva junto a los campos de WhatsApp e Email.
**Solución:**
1. En `src/app/api/admin/turnos/[id]/route.js`, se añadió `const body = await request.json();` y se optimizaron las validaciones de solapamiento y pasado para que solo apliquen cuando fecha/hora o reactivación cambian efectivamente. En `src/app/admin/agenda/page.js`, se eliminaron los `confirm(...)` bloqueantes de `FINALIZADO`, `MANTENIMIENTO` y `VA_A_AVISAR`, y se envió `subEstado` en el payload de actualización.
2. Se transmitió `prevTurnoId` en el flujo de `Siguiente Turno` (`agenda` -> `alta-turno` -> `agenda` -> `POST /api/admin/turnos`), actualizando automáticamente en la base de datos la cita anterior a `estado: 'REALIZADO'` y `subEstado: 'SIGUIENTE_TURNO'`.
3. Se eliminaron los botones duplicados del pie del modal y se añadió el badge de `subEstado` visible en la cabecera de detalles.
**Estado:** ✅ FIXED

## ERR-25: Desconexión de WhatsApp por colisión de procesos Chromium en reinicio de watchdog (2026-09-21)
**Síntoma:** La Agenda Web (`agenda.depilacionparahombres.com`) muestra el indicador de WhatsApp en estado Desconectado / rojo.
**Root Cause:**
1. En el VPS, la Agenda (`gonzalo-agenda`, puerto 3006) utiliza como relay el bot de WhatsApp en `ia-gonzadep` (puerto 3007) para evitar sesiones dobles de WhatsApp Web concurrentes.
2. El domingo 20 de septiembre a las 22:21 hs (Arg), el watchdog de `ia-gonzadep` registró 3 timeouts de verificación de socket y forzó el reinicio de la instancia (`initWhatsAppClient(true)`).
3. `destroy()` no fue esperado de forma asíncrona ni se cerró forzosamente el navegador anterior. El proceso viejo de Chromium (`PID 1156480`, activo desde el 17 de septiembre con 1.6 GB de RAM) quedó zombi reteniendo los bloqueos de perfil (`SingletonLock`).
4. Una nueva instancia de Chromium (`PID 1206509`) intentó montar la misma carpeta bloqueada, generando colisiones (`Protocol error: Execution context was destroyed` y `Failed to add page binding with name onQRChangedEvent`), consumiendo 23% de CPU y forzando a los servidores de WhatsApp Web a desvincular la sesión.
5. Al quedar `ia-gonzadep` en estado `QR_RECEIVED`, el relay reportó inmediatamente desconexión a la Agenda Web.
**Solución:**
1. Se terminaron los procesos zombi huérfanos de Chromium (`PID 1156480` y `1206509`), se eliminaron los bloqueos residuales (`Singleton*`) y se reinició `ia-gonzadep` limpiamente (consumo normal: 0% CPU, 18 MB RAM).
2. Se verificó que los recordatorios de 48hs del domingo salieron todos correctamente y que el lunes 21 estuvo marcado como bloqueado (no se perdieron turnos).
## ERR-26: Deformación de cabecera en modal de Ficha en móviles y visualización no deseada de datos financieros/teléfonos en planilla de impresión (2026-09-21)
**Síntoma:** Gonzalo envía 2 capturas de pantalla de WhatsApp con feedback:
1. En celulares, al abrir la ficha del cliente en `/admin/clientes`, el nombre y datos se comprimían verticalmente en una columna de 1 letra de ancho ("N \n i \n 3 \n r \n e \n g \n i...").
2. En la planilla imprimible (`/admin/agenda/imprimir`), aparecían el teléfono del cliente, la seña y el saldo (que no deben verse en la hoja física de la clínica), y no se distinguían los espacios libres/vacíos entre turnos.
**Root Cause:**
1. En `src/app/admin/clientes/page.js`, `agendaStyles.modalHeader` utilizaba flexbox con `justify-content: space-between` conteniendo en la misma fila el nombre del cliente y el botón con texto rígido `📄 Descargar PDF / Imprimir`. En pantallas de menos de 400px, el botón empujaba al contenedor del título a encogerse hasta ~20px de ancho forzando quiebre carácter por carácter.
2. En `/admin/agenda/imprimir`, la plantilla mostraba teléfono, seña y saldo tanto en las filas como en el pie de tabla (`<tfoot>`), y solo iteraba turnos sin calcular huecos vacíos ni consultar bloqueos.
**Solución:**
1. En `src/app/admin/clientes/page.js`, se reestructuró la cabecera del modal en capas responsivas: Fila 1 con título del cliente (`wordBreak: 'break-word'`) y botón de cerrar (`&times;`), Fila 2 con metadatos (DNI, Alta, Edad, Canal), y Fila 3 con el botón de Descargar PDF en su propia línea completa. Se agregaron reglas `@media (max-width: 640px)` en `clientes.module.css` y scroll horizontal suave en las pestañas (`.tabs`).
2. En `src/app/api/admin/turnos/imprimir/route.js`, se incorporó la consulta de `bloqueos` de la fecha y se retorna `{ turnos, bloqueos }`.
3. En `src/app/admin/agenda/imprimir/page.js`, se eliminaron el teléfono, la seña y el saldo de las filas de turnos y del `<tfoot>` (dejando solo `Total Estimado`). En la columna de Zonas se muestran exclusivamente las notas clínicas (`Obs. Operador`) y comentarios de la sesión (`Comentario Turno`). Se implementó el cálculo de huecos de tiempo entre eventos (turnos y bloqueos), renderizando filas con fondo gris claro (`#f1f3f5`) con etiqueta `🟢 Libre (X min)` y "Espacio Disponible".
**Estado:** ✅ FIXED

## ERR-27: Sobrescritura no deseada de observaciones del operador históricas al editar turnos recientes (2026-09-21)
**Síntoma:** Gonzalo envía captura de WhatsApp de la ficha de Luciano Gomez: al cambiar las Observaciones del Operador (potencia de láser `124/22`) en un turno reciente (arriba en el historial), el turno antiguo previo (abajo, `16 de julio`) también cambió a `124/22`. Gonzalo señaló: *"En observaciones del operador, cuando cambio el valor, solo quiero que se cambie para ese turno y todos los siguientes, no los anteriores... Tuvo que haberse quedado el anterior valor sin cambiar"*.
**Root Cause:**
1. En `prisma/schema.prisma`, `notasGonzalo` existía exclusivamente a nivel de `Cliente`. `Turno` no almacenaba sus propias notas clínicas de operador.
2. En `src/app/admin/clientes/page.js`, cada tarjeta del historial de turnos renderizaba indiscriminadamente `{selectedClient.notasGonzalo}`, mostrando la misma nota clínica para todas las sesiones sin importar la fecha.
3. Al editar un turno en la agenda (`PUT /api/admin/turnos/[id]`), solo se actualizaba `Cliente.notasGonzalo`, distorsionando el registro histórico de potencias de sesiones pasadas.
**Solución:**
1. Se agregó `notasGonzalo String?` a `model Turno` en `prisma/schema.prisma` y se ejecutó `npx prisma db push`.
2. En `PUT /api/admin/turnos/[id]`, cuando se actualiza `notasGonzalo` para el turno $T$:
   - Se actualiza $T$: `notasGonzalo = newNotas`.
   - Se identifican y actualizan en masa todos los turnos cronológicamente POSTERIORES (`fecha > T.fecha` o (`fecha == T.fecha` y `horaInicio >= T.horaInicio`)).
   - Los turnos ANTERIORES (`fecha < T.fecha` o hora previa) permanecen 100% INTACTOS con sus valores originales.
   - Se sincroniza `Cliente.notasGonzalo` para que nuevos turnos futuros hereden este último valor.
3. En `POST /api/admin/turnos`, los nuevos turnos heredan la nota del turno anterior o del baseline del cliente.
4. En `src/app/admin/clientes/page.js`, cada tarjeta de sesión renderiza su nota específica `{t.notasGonzalo || selectedClient.notasGonzalo}`.
5. En `agenda_db_staging`, se sincronizaron las notas a los turnos y se mantuvieron limpias/inmodificadas las sesiones de julio de Luciano Gomez.
**Estado:** ✅ FIXED

## ERR-28: Sobreescritura masiva de notas al editar cliente y colapso de tarjeta de turno en móviles (2026-09-21)
**Síntoma:** 
1. Al editar las notas de operador de un turno (14/16 de noviembre a 127/22), turnos anteriores (20 de octubre y 26 de septiembre) también se modificaron a 127/22 en lugar de retener 126/22.
2. En teléfonos móviles, la tarjeta de turno en el modal de ficha del cliente se colapsaba: la píldora `SEÑADO` se estiraba verticalmente letra por letra (`S\nE\nÑ\nA\nD\nO`), `↗ Ver en Agenda` se partía en 4 renglones, y se generaba una trampa de doble scrollbar (`max-height: 400px; overflow-y: auto;`).
**Root Cause:**
1. En `src/app/api/admin/clientes/[id]/route.js`, el bloque de actualización contenía `prisma.turno.updateMany({ where: { clienteId: id, fecha: { gte: todayIso } }, data: { notasGonzalo } })`. Como la fecha actual es 21 de septiembre, tanto el turno del 26 de septiembre como el del 20 de octubre y el de noviembre cumplían `fecha >= todayIso`, sobreescribiendo indiscriminadamente todos los turnos futuros a la fecha de hoy. Además, en `src/app/admin/agenda/page.js` (`handleSaveClientObservaciones`), se enviaba redundadamente `notasGonzalo` a la API de clientes tras haberlo enviado a la de turnos.
2. En `src/app/admin/clientes/page.js`, `.paperItemHeader` agrupaba la fecha, `↗ Ver en Agenda` y la píldora en una sola fila flex. En viewports móviles (< 400px), el padding excesivo (>120px) dejaba apenas 240px útiles, aplastando los textos sin `white-space: nowrap`. Además, `.paperList` tenía `max-height: 400px; overflow-y: auto;`, creando un scroll anidado dentro del modal.
**Solución:**
1. Se eliminó el `updateMany` masivo en `src/app/api/admin/clientes/[id]/route.js` (la nota del cliente es estrictamente el baseline para nuevas citas). En `src/app/admin/agenda/page.js`, se removió `notasGonzalo` del payload a la API de clientes, delegando el guardado exclusivamente a `PUT /api/admin/turnos/[id]` con su lógica estricta de avance cronológico hacia adelante.
2. En `agenda.module.css`, se agregó `white-space: nowrap !important; flex-shrink: 0 !important;` a `.statusPill`.
3. En `clientes.module.css`, se añadió `.modalBody` con padding responsivo, `.clientMetaList` y `.clientMetaItem` con pseudo-elemento `::after` (evitando viñetas huérfanas), y en `@media (max-width: 768px)` se eliminó el scroll interno de `.paperList` (`max-height: none; overflow-y: visible;`).
4. En `src/app/admin/clientes/page.js`, se reestructuró la tarjeta de turno: Fila 1 con Fecha + Píldora de estado, y Fila 2 con `↗ Ver en Agenda`.
5. Se corrigieron los datos en `agenda_db_staging` para Luciano Gomez (20 oct y 26 sep a `126/22`, nov a `127/22`).
**Estado:** ✅ FIXED

## ERR-29: Solapamiento visual de nombres, horarios y valores en la planilla de impresión en móviles (2026-09-21)
**Síntoma:** Gonzalo envía captura de pantalla de su celular al abrir la planilla diaria `/admin/agenda/imprimir`: el nombre del cliente ("Carlos Mariano Gilardi") aparece encimado y superpuesto arriba del horario ("12:30 - 13:20") y del valor ("Valor: $77.000"). Asimismo, en los huecos libres, "Espacio Disponible" se monta sobre "13:20 - 14:00".
**Root Cause:** 
1. En `src/app/admin/agenda/imprimir/page.js`, `<colgroup>` fijaba inline un ancho de apenas `24%` para la columna de Horarios, `36%` para Clientes y `40%` para Zonas.
2. En `imprimir.module.css`, `.printTable` tiene `table-layout: fixed;` y `.timeCol` tenía `white-space: nowrap;`. En pantallas de smartphones de ~360px de ancho, el 24% equivale a escasos 84px.
3. El texto `12:30 - 13:20` mide 95px, y `Valor: $77.000` con `fontSize: 0.9rem` inline mide 110px. Sumado a paddings inline rígidos (`padding: '6px 10px'`), el contenido del Horario no cabía en 84px y se desbordaba hacia la derecha, superponiéndose directamente sobre la celda de Cliente que comenzaba en ese mismo punto.
**Solución:**
1. En `imprimir.module.css`, se crearon las clases `.colTime`, `.colClient` y `.colZones`. En pantallas móviles (< 650px), Horario recibe el 35% del ancho (~120px), Cliente el 28% y Zonas el 37%.
2. Se eliminó `white-space: nowrap;` global de `.timeCol`. Se encapsuló la franja horaria en `.timeRange` y el valor en `.timeValor` con tamaño de fuente escalable y proporcional (`0.74rem` en móviles = 86px, cabiendo perfectamente dentro de los 120px con más de 25px de margen).
3. Se eliminaron los paddings inline fijos (`6px 10px`, `8px 10px`, `10px 12px`).
4. Se incorporó `.tableWrapper` con `overflow-x: auto` para garantizar una lectura fluida sin desbordamientos en cualquier resolución móvil.
**Estado:** ✅ FIXED

## ERR-30: Detección fallida de clientes agendados y nombres ruidosos de contactos en IA WhatsApp (2026-09-21)
**Síntoma:** Clientes registrados en la agenda (ej: Alberto Kliphart, `+54 9 29 8469-6364`) aparecían en el panel de chats de la IA con nombres ruidosos de Google Contacts (`Laser Alberto Kliphart 17-9-26 Comp 150k`), y 82 conversaciones de clientes agendados figuraban con `clienteId: null`. La IA respondía con nombres extensos o sin presentarse adecuadamente como asistente virtual.
**Root Cause:** 
1. `contextBuilder.js` y `whatsapp.js` priorizaban `contactName` / `addressBookName` por sobre `Cliente.nombreCompleto`.
2. `autoMergeDuplicateConversations()` limitaba la vinculación a `take: 50`, dejando 82 conversaciones con clientes existentes sin `clienteId`.
3. `outputCleaner.js` eliminaba la presentación del asistente virtual ("Soy el asistente virtual de Gonzalo...") cuando la conversación ya tenía mensajes previos (`!isFirstMessage`), contradiciendo la exigencia de Gonzalo de presentarse siempre ante clientes en tratamiento.
**Solución:**
1. Se creó `src/lib/clienteResolver.js` con `findClientByPhone` (evaluando todas las variantes de dígitos con y sin prefijos internacionales) y `syncAllUnlinkedConversations()` para vincular el 100% de las conversaciones huérfanas con la tabla `Cliente`.
2. Regla de oro de Gonzalo: si el teléfono coincide con `Cliente` (activo, mantenimiento, etc.), se clasifica incondicionalmente como `CLIENTE_PACIENTE`, usando prioritariamente `Cliente.nombreCompleto` y su primer nombre para el saludo.
3. En `outputCleaner.js`, se añadió `isPatient = false` a `cleanOngoingGreetings`, preservando la presentación de asistente virtual ante pacientes.
4. En `/chats`, `getBestDisplayName` y las filas de chat priorizan el nombre oficial del cliente, con iniciales limpias ("AK"), badge `⚡ Cliente`, y panel de ficha con observaciones, notas del operador y link a la agenda.
**Estado:** ✅ FIXED

## ERR-31: Crash de Panel con 'ReferenceError: Can't find variable: sendingWppNotice' al pulsar Reenviar WhatsApp (2026-09-29)
**Síntoma:** Al abrir el modal de un turno en la Agenda (`/admin/agenda`) y presionar el botón `[📲 Reenviar]` junto al número de WhatsApp del cliente para reenviar el aviso de alta/confirmación del turno, la pantalla se rompe de inmediato mostrando el Error Boundary: `⚠️ Ocurrió un error en el Panel` con `Can't find variable: sendingWppNotice`.
**Root Cause:** En `src/app/admin/agenda/page.js`, el estado `sendingWppNotice` se utilizó en el handler `handleSendWppNotice` y en el JSX del modal de reenvío de WhatsApp (`disabled={sendingWppNotice}`), pero nunca se declaró con `useState` en las cabeceras del componente (a diferencia de `sendingEmailNotice` que sí estaba declarado). Al abrir el modal, la evaluación de JSX detonó un ReferenceError no capturado en React. Además, el endpoint `/api/admin/turnos/[id]/enviar-aviso` no contemplaba las plantillas de alta manual (`wtsp_confirmation_manual_template`) ni de reprogramación (`wtsp_reschedule_template`).
**Solución:** 
1. En `src/app/admin/agenda/page.js`, se declaró `const [sendingWppNotice, setSendingWppNotice] = useState(false);`.
2. Se actualizaron los radios del modal para permitir elegir entre: `🎉 Alta / Confirmación de Turno`, `⏰ Recordatorio de Turno (48 hs)` y `🔄 Turno Reprogramado`.
3. En `/api/admin/turnos/[id]/enviar-aviso/route.js`, se implementó soporte completo para `CONFIRMACION` (buscando `wtsp_confirmation_manual_template` para altas de admin o `wtsp_confirmation_template`) y `REPROGRAMADO` (`wtsp_reschedule_template`).
4. Se agregó `credentials: 'include'` en los fetches de reenvío y en `/api/whatsapp/status`.
**Commit:** `b607ce7` (próximo commit)
**Estado:** ✅ FIXED

## ERR-32: Plantillas de Correo de Confirmación, Cancelación y Reprogramación ignoraban textos configurados en el Panel Admin (2026-09-30)
**Síntoma:** Luciano Gómez reportó que al modificar los textos de correo de confirmación de turno en la sección `/admin/configuracion`, los mails enviados a los clientes continuaban llegando con el texto antiguo/estático sin tomar los cambios guardados.
**Root Cause:** En `src/lib/email.js`, las funciones `sendConfirmationEmail`, `sendCancellationEmail`, `sendNoShowEmail`, `sendRescheduleEmail` y `sendMaintenanceEmail` utilizaban cadenas HTML *hardcodeadas* dentro del código fuente y nunca consultaban la base de datos `prisma.configuracion` (únicamente `sendReminder7DaysEmail` realizaba la consulta a DB).
**Solución:** 
1. Se importó `prisma` en `src/lib/email.js`.
2. Se crearon los helpers `applyEmailTemplatePlaceholdersPlain` (para asuntos sin etiquetas HTML) y `applyEmailTemplatePlaceholders` (para cuerpos HTML con resaltado en dorado/blanco de `{fecha}`, `{horario}`, `{zonas}`, `{seña}`, `{saldo}`, `{total}`, `{direccion}`, `{cliente}`, `{dia}`).
3. Se refactorizaron `sendConfirmationEmail`, `sendCancellationEmail`, `sendNoShowEmail`, `sendRescheduleEmail` y `sendMaintenanceEmail` para consultar automáticamente `prisma.configuracion` cuando no reciban plantillas personalizadas explícitas, usando textos legibles como fallback seguro.
**Estado:** ✅ FIXED

## ERR-33: Alertas de Cancelación y Reprogramación de Autogestión Omitidas por Filtro de Fecha de Creación (2026-10-01)
**Síntoma:** Cuando un cliente reprogramaba o cancelaba un turno activo previamente agendado a través de la autogestión, la Agenda administrativa en el panel no mostraba el cartel emergente de alerta ("Turno Reprogramado" o "Turno Cancelado").
**Root Cause:** En `/api/admin/autogestion-alertas/route.js`, la consulta Prisma utilizaba exclusivamente `createdAt: { gte: sinceDate }`. Si el turno original había sido creado hace más de 24/48 hs, al reprogramar o cancelar se actualizaba `updatedAt`, pero el filtro por `createdAt` lo descartaba por completo.
**Solución:** Se incluyó `updatedAt: { gte: sinceDate }` en el filtro `where.AND`, se agregaron las condiciones para `REPROGRAMADO` y `CANCELADO`, y se ordenaron los resultados por `updatedAt: 'desc'`, permitiendo la aparición inmediata del popup emergente en la agenda.
**Estado:** ✅ FIXED

## ERR-34: Fichas de Turno y Perfil Recortadas en Dispositivos Móviles ("Las fichas se ven cortadas") (2026-10-01)
**Síntoma:** Damián Parapugno reportó mediante capturas de pantalla de móvil (`media_1790888095235.png` y `media_1790888108916.png`) que al abrir las fichas de turno en la agenda móvil (`https://agenda.depilacionparahombres.com`), los valores monetarios del lateral derecho (`$75.0...`, `$34.0...`, `-$7000 (10...`) aparecían recortados en su último dígito; los inputs de fecha quedaban al ras del borde; la información de horario quedaba solapada bajo la cabecera; y el modal se cortaba al medio en la parte inferior sin permitir ver ni pulsar las acciones rápidas ni el botón de eliminar.
**Root Cause:**
1. En `agenda.module.css`, `.modalContent` tenía `width: calc(100vw - 0.75rem)` dentro de un `.modalOverlay` con `padding: 1rem 0.4rem` (0.8rem horizontal), desbordando físicamente los 360px de pantalla y provocando que `overflow-x: hidden` cercenara los números a la derecha.
2. En `.detailRowBetween`, el label sin `min-width: 0` competía con números con `whiteSpace: nowrap`, empujándolos fuera de la tarjeta.
3. Trampa de doble scroll: `.modalOverlay` tenía `overflow-y: auto` y `padding-bottom: 50vh`, mientras que `.modalContent` también tenía `overflow-y: auto` y `max-height: calc(100dvh - 1.5rem)`. Los gestos táctiles competían entre ambos contenedores y la tarjeta quedaba visualmente partida a la mitad de la pantalla.
4. La cabecera sticky medía casi 145px de alto y `.glass-card` semi-transparente permitía que el texto del calendario subyacente interfiriera visualmente.
**Solución:**
1. `.modalOverlay` bloqueado con `overflow: hidden !important` y centrado flex, dejando a `.modalContent` como único contenedor con scroll táctil nativo suave y padding inferior de `3.5rem`.
2. Modal y cabecera con fondo 100% sólido opaco (`var(--bg-card, #ffffff) !important`).
3. `.detailRowBetween` con `detailLabel` flexible (`flex: 1 1 auto; min-width: 0; word-break: break-word`) y `detailValue` protegido (`flex: 0 0 auto; max-width: 55%; white-space: nowrap`), impidiendo cualquier desborde o recorte de números.
4. Rediseño responsivo de inputs de fecha y sesiones en la tarjeta clínica y compactación vertical de `stickyModalHeader`.
**Commit:** `1a64f43` (próximo commit)
**Estado:** ✅ FIXED

## ERR-35: Error 500 "Error interno del servidor" en Reprogramación de Autogestión por ausencia de updatedAt en modelo Turno (2026-10-02)
**Síntoma:** Al intentar confirmar la reprogramación de un turno en el portal web de autogestión (`agenda.depilacionparahombres.com`), la interfaz arrojaba el cartel de alerta en rojo: `⚠️ Error interno del servidor` al pulsar `[Confirmar reprogramación]`.
**Root Cause:** En `src/app/api/reservas/reprogramar/route.js`, la llamada `prisma.turno.update(...)` pasaba `updatedAt: new Date()`, y en `/api/admin/autogestion-alertas/route.js` la consulta Prisma utilizaba `updatedAt: { gte: sinceDate }` y `orderBy: { updatedAt: 'desc' }`. Sin embargo, el modelo `Turno` en `prisma/schema.prisma` y la tabla `"Turno"` en PostgreSQL no tenían definida la columna `updatedAt`. Al ejecutarse, Prisma arrojaba una excepción `PrismaClientValidationError: Unknown argument updatedAt. Did you mean createdAt?`, detonando el bloque `catch (error)` global de la ruta con HTTP 500.
**Solución:** 
1. Se agregó `updatedAt DateTime @default(now()) @updatedAt` al modelo `Turno` en `prisma/schema.prisma`.
2. Se ejecutó la migración SQL `ALTER TABLE "Turno" ADD COLUMN IF NOT EXISTS "updatedAt" timestamp(3) without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP;` en PostgreSQL.
3. Se recompilaron los bindings con `npx prisma generate` y se realizó el despliegue tanto en producción (`gonzalo-agenda`) como en staging (`gonzalo-agenda-staging`).
4. Se verificó con un test directo a la API que responde HTTP 200 OK y devuelve las alertas de autogestión sin errores.
## ERR-36: Alertas emergentes recurrentes de turnos antiguos en agenda tras migración SQL (2026-10-02)
**Síntoma:** Gonzalo Siri reportó que al abrir la agenda (`/admin/agenda`) se repetían una y otra vez alertas emergentes de turnos ya pasados de agosto y septiembre (`media_1790963963058.png`).
**Root Cause:** La migración SQL que añadió la columna `updatedAt` inicializó 641 turnos históricos con la fecha actual `2026-10-02`, engañando al endpoint `/api/admin/autogestion-alertas` que evalúa `updatedAt >= sinceDate`.
**Solución:**
1. Se ejecutó saneamiento SQL en PostgreSQL (`agenda_db` y `agenda_db_staging`): `UPDATE "Turno" SET "updatedAt" = "createdAt" WHERE "createdAt" < '2026-10-01 00:00:00';`.
2. Se persistieron los IDs descartados en `localStorage` (`dismissed_autogestion_alerts`) para que nunca vuelvan a aparecer tras cerrarse.
3. Se blindó el filtro de autogestión para ignorar modificaciones de administradores y mostrar fechas en formato `DD/MM/YYYY`.
**Commit:** `0dacea4`
**Estado:** ✅ FIXED

## ERR-37: Apertura de Agenda en Fecha Pasada (23 de Julio) por Accesos Directos Obsoletos en Móvil (2026-10-02)
**Síntoma:** Gonzalo Siri reportó: *"Otro error que tira, ahora es que al abrir la agenda me muestra la fecha 23 de julio, en lugar de la fecha del día de hoy"* (`media_1790965811260.png`).
**Root Cause:** Los logs de Nginx revelaron que el acceso directo guardado en la pantalla de inicio del iPhone de Gonzalo apuntaba a `GET /admin/agenda?date=2026-07-23&view=week` desde las pruebas de julio. La inicialización de la agenda leía `dateParam` y `viewParam` sin validar si la fecha era anterior a hoy.
**Solución:**
1. En `src/app/admin/agenda/page.js`, se implementó detección de fechas obsoletas en el hook de montaje inicial: si `dateParam` es estrictamente anterior a hoy y no viene acompañado de un contexto explícito (`turnoId`, `reprogramarTurnoId`, `newTurno`, `fromClient`, `fromStats`), se descarta automáticamente y se fija `initialDate = new Date()` (HOY en UTC-3).
2. En dispositivos móviles (< 768px), se fuerza `initialView = 'day'` (vista diaria Neocita) si proviene de un enlace obsoleto.
3. Se limpian los parámetros residuales de la barra de direcciones con `window.history.replaceState({}, '', window.location.pathname)`.
4. Se rediseñó el componente de espacio libre (`.neocitaFreeSlot`) en `agenda.module.css` con paleta ámbar/oro de alto contraste (`#fffbeb`, `#d97706`, `#f59e0b`, `🟡`, botón vino `#7a1e1e`) para que contraste inmediatamente con los turnos señados verdes.
**Commit:** `próximo commit`
**Estado:** ✅ FIXED

## ERR-36: Alertas emergentes reaparecían en cada apertura de la agenda, mostraban turnos viejos de agosto y fecha en formato YYYY-MM-DD (2026-10-02)
**Síntoma:** Gonzalo Siri y Luciano Gómez reportaron en WhatsApp (`media_1790953830917.png` y `media_1790953845208.png`): 1) "Cada vez que abro la agenda me vuelve a mostrar los mensajes emergentes", 2) "Y nos aparecen notificaciones de cambios que se hicieron en agosto incluso", 3) "La fecha de las notificaciones está como año-mes-dia, ponelo como dia-mes-año" (`YYYY-MM-DD` en vez de `DD/MM/YYYY`), 4) "Y esas notificaciones solo aparecen con cambios que se hacen por autogestion no?".
**Root Cause:**
1. En `src/app/admin/agenda/page.js`, `dismissedAlerts` se almacenaba únicamente en memoria de React (`useState(new Set())`). Al recargar la página, cerrar el navegador o reabrir la app, el set se reiniciaba a vacío, mostrando nuevamente el popup.
2. En `src/app/api/admin/autogestion-alertas/route.js`, el filtro incluía `{ estado: 'CANCELADO' }` y `{ estado: 'REPROGRAMADO' }` genéricamente. Al haberse agregado la columna `updatedAt` con `DEFAULT CURRENT_TIMESTAMP`, todos los turnos históricos de agosto y meses anteriores tenían `updatedAt = hoy`, capturando cancelaciones antiguas e intervenciones administrativas manuales.
3. El endpoint devolvía `dateStr = t.fecha.toISOString().split('T')[0]` (`YYYY-MM-DD`), renderizándose textualmente como `2026-10-14`.
**Solución:**
1. Persistencia de `dismissed_autogestion_alerts` en `localStorage` con lectura inicial y escritura atómica al pulsar "Entendido", "✕" o "Ver Turno ↗".
2. En `/api/admin/autogestion-alertas`, se eliminaron `{ estado: 'CANCELADO' }` y `{ estado: 'REPROGRAMADO' }` genéricos; se filtró exclusivamente por tags de autogestión (`[CANCELADO_AUTOGESTION]`, `[REPROGRAMADO_AUTOGESTION]`, `- Autogestión]`); se excluyeron explícitamente cambios administrativos (`NOT: { observaciones: { contains: 'Administrador' } }`); y se acotó la fecha del turno a `fecha >= minTurnoDate` (48hs) para descartar citas pasadas de agosto.
3. Formateo de fecha a `DD/MM/YYYY` (`dia/mes/año`) en backend (`fechaFormateada`) y helper de respaldo `formatAlertDate` en frontend.
**Commit:** `8e52e10`
**Estado:** ✅ FIXED

## ERR-37: Encogimiento de ficha de cliente y scrolls laterales/horizontales en móviles (2026-10-02)
**Síntoma:** El usuario envió 4 capturas de pantalla de la ficha de cliente en `/admin/clientes` (pestaña `⚙️ ABM Clientes`) reportando: *"Arregla este error por el cual esto en vez de adaptarse se hace pequeño y añade scrolls laterales y horizontales"*. En móviles de 360-390px, el modal presentaba: 1) Las tarjetas blancas interiores comprimidas a ~280px con márgenes grises gigantescos a los costados; 2) Scroll horizontal parásito donde el usuario podía arrastrar la pantalla a los lados; 3) El selector nativo de fecha (`input[type="date"]`) desbordaba el borde derecho de la tarjeta; 4) Los checkboxes de canales rompían las etiquetas o se deformaban por estiramiento al 100%; 5) El título "Acciones Rápidas" se recortaba a "Ac"; 6) La sección de sesiones clínicas colapsaba en 3 columnas minúsculas ilegibles.
**Root Cause:**
1. **Triple padding anidado**: `.modalOverlay` (`padding: 0.5rem`) + `.modalContent` (`padding: 1.25rem`) + `.modalBody` (`padding: 0.75rem`) + `.cardSection` (`padding: 1.25rem`) consumían más de 70px de espacio útil lateral, estrangulando las tarjetas en viewports angostos.
2. **Trampa de doble scroll**: `.modalContent` tenía `overflow-y: auto !important` mientras que `.modalBody` tenía `overflow-y: auto`, provocando competencia de gestos táctiles en WebKit iOS/Android y desbordes con scroll horizontal por default.
3. **Desborde de inputs de fecha**: `<input type="date">` en WebKit no respeta el ancho del contenedor a menos que se fuerce `box-sizing: border-box`, `width: 100%`, `min-width: 0`, `max-width: 100%` y `-webkit-appearance: none`.
4. **Regla global de inputs**: En `src/app/globals.css`, la regla `input, select, textarea { width: 100% }` afectaba indiscriminadamente a los checkboxes (`type="checkbox"`), forzándolos al 100% de ancho del flex container y descolocando los textos de los labels.
5. **Grillas inline rígidas**: `display: flex` con `repeat(auto-fit, minmax(200px, 1fr))` forzaba anchos mínimos superiores al ancho interno de la tarjeta, rompiendo el contenedor hacia la derecha.
**Solución:**
1. En `src/app/globals.css`, se refinó el selector a `input:not([type="checkbox"]):not([type="radio"])` y se estilaron checkboxes con `width: auto !important` y `accent-color: var(--color-gold)`.
2. En `src/app/admin/clientes/clientes.module.css`, se creó `.profileModalContent` con `padding: 0 !important; overflow: hidden !important; width: calc(100vw - 0.5rem) !important;` y se delegó el scroll exclusivamente a `.modalBody` (`overflow-y: auto !important; overflow-x: hidden !important; touch-action: pan-y !important; overscroll-behavior: contain !important;`).
3. Se blindaron `.cardSection` y `.inputGroup` con `width: 100% !important; max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;`.
4. Se implementaron clases responsivas `.quickActionsGrid`, `.notifTypesGrid` y `.clinicalSessionsGrid` que colapsan a 1 columna (`grid-template-columns: 1fr !important`) en pantallas móviles `<= 600px`.
5. Se creó `.checkboxRow` para alinear horizontalmente cada casilla con su texto correspondiente sin saltos de línea.
6. Verificado con Puppeteer en Staging (`http://187.127.9.216:3008`): ancho de tarjeta 340px (94% del ancho de iPhone de 390px), 0px de scroll horizontal (`hasHorizontalScroll: false`) y scroll vertical fluido.
**Commit:** `9d99cb7`, `98c88bd`, `3ccf069`
**Estado:** ✅ FIXED




## ERR-38: Discrepancia en Comentarios de Cancelación de Turnos (Omisión de Fórmula Clásica de Seña Guardada / Retenida) (2026-10-05)
**Síntoma:** Luciano Gómez reportó (`media_1791233226570.png`): *"Y en los comentarios del turno del día, nosé si se perdió en alguna actualizacion pero al cancelar el turno, ya no dice si se retuvo la seña o si se guardo. Antes decía [Cancelado - Seña de $... Guardada para siguiente turno]. Ahora debería tener esa info (más lo que ya sumaste de que si se hizo por autogestion o por administración)"*.
**Root Cause:** En la actualización previa del 2 de octubre, las etiquetas de cancelación se habían reformulado como `[Seña a favor: $... (Guardada por cancelación ...) - Administrador]` y `[Pierde seña: $... - Autogestión]`. Al no incluir la redacción clásica `[Cancelado - Seña de $... Guardada para siguiente turno]`, generaba confusión visual en los operadores sobre el destino de la seña.
**Solución:**
1. En `src/app/api/admin/turnos/[id]/route.js` y `src/app/api/reservas/cancelar/route.js`, se unificaron las etiquetas exactas requeridas:
   - Seña conservada: `[Cancelado - Seña de $... Guardada para siguiente turno - {Actor}]`.
   - Seña retenida / perdida: `[Cancelado - Pierde seña de $... - {Actor}]`.
   - Sin seña: `[Cancelado - {Actor}]`.
   Donde `{Actor}` es `Administrador` o `Autogestión`.
2. Compilado con Next.js Turbopack y desplegado en el VPS (`gonzalo-agenda`, puerto 3006).
**Commit:** `65a6120`
**Estado:** ✅ FIXED

## ERR-39: Pérdida de Seña y Descuento al Editar Turno en Agenda (2026-10-05)
**Síntoma:** Luciano Gómez reportó con capturas (`media_1791234505546.png`, `media_1791234515617.png`, `media_1791234522094.png`) que al editar un turno en `/admin/agenda` modificando la seña (ej: $10.000) o aplicando una bonificación (ej: $1.000), tras pulsar "Guardar Cambios" y reabrir el turno, la seña volvía a $0 y el valor total se restablecía al precio de lista ($25.000).
**Root Cause:**
1. En `PUT /api/admin/turnos/[id]/route.js`, el backend extraía `valorTotal, valorSeña, bonificacion, descuentoTipo, descuentoValor` del `body`, y calculaba `updateData.saldoPendiente = Math.max(0, finalTotal - finalSeña)`. Sin embargo, nunca asignaba dichos campos a `updateData`. En consecuencia, Prisma actualizaba únicamente el saldo restante, pero conservaba los valores anteriores en PostgreSQL.
2. En `src/app/admin/agenda/page.js`, `handleSaveEditTurno` no parseaba el JSON retornado por la API ni actualizaba `selectedTurno` con los valores de seña y totales, manteniendo los datos viejos en el estado de React.
**Solución:**
1. En `src/app/api/admin/turnos/[id]/route.js`, se inyectaron explícitamente `updateData.valorTotal`, `updateData.valorSeña`, `updateData.bonificacion`, `updateData.descuentoTipo` y `updateData.descuentoValor`.
2. En `src/app/admin/agenda/page.js`, se sincronizó `selectedTurno` con los datos actualizados retornados por la respuesta `res.json()`.
**Estado:** ✅ FIXED

## ERR-40: Retroceso de Año al Navegar de Diciembre a Enero en Calendario de Autogestión (2026-10-05)
**Síntoma:** Al estar en Diciembre 2026 y presionar la flecha `→ Siguiente`, el calendario saltaba a Enero 2025 en vez de Enero 2027 (`media_1791233180862.png`).
**Root Cause:** En `src/app/page.js`, la función `handleNextMonth` tenía una errata: `if (calendarMonth === 12) setCalendarYear(prev => prev - 1)` (restaba un año en lugar de sumarlo).
**Solución:** Se corrigió a `setCalendarYear(prev => prev + 1)` y se acotó la navegación con `isMaxMonth` respetando el límite máximo de anticipación de 45 días.
**Estado:** ✅ FIXED

## ERR-41: Timeout y Mensaje de Error Confuso en Reenvío Manual de WhatsApp (2026-10-05)
**Síntoma:** Al reenviar un WhatsApp manual a Andres Martinez (`+54 2494482082`), la agenda mostraba: `Fallo al enviar WhatsApp: El servicio de WhatsApp no está conectado (Local: CONNECTED, Relay: The operation was aborted due to timeout)` (`media_1791234546220.png`, `media_1791234563500.png`).
**Root Cause:**
1. En el cliente local Puppeteer (`port 3006`), `client.getNumberId` se colgó o demoró en resolver el número de Tandil, cayendo al fallback de Relay (`ia-gonzadep`, puerto 3007).
2. El relay enviaba el target telefónico sin normalizar (`phone` en crudo, con espacios o formato no estándar), detonando un timeout de 15s.
3. El bloque `catch` de `sendWhatsAppMessage` lanzaba un mensaje genérico `"El servicio de WhatsApp no está conectado"`, confundiéndose con una desconexión real del servicio.
**Solución:**
1. Se envolvió `client.getNumberId` con un timeout preventivo de 4s para evitar demoras en Puppeteer.
2. Se aplicó `normalizeWhatsApp(phone)` al payload enviado al servicio relay en el puerto 3007.
3. Se refinó el mensaje de error para clarificar que el fallo se debió a un timeout de entrega al número particular y no a una desconexión del servicio.
**Estado:** ✅ FIXED

## ERR-42: Recorte Lateral Derecho y Desborde en Modal de Detalle de Turno en iPhone Móvil (2026-10-05)
**Síntoma:** Gonzalo Siri reportó con captura de pantalla (`media_1791240587728.png`): *"Veo la pantalla cortada"*. En el modal de detalle del turno de la agenda en iPhone, todos los elementos del margen derecho aparecían recortados/truncados contra el borde de la pantalla: el saldo pendiente `$57.000` se leía `$5`, el selector de método de pago se cortaba al medio, los botones de reenvío de WhatsApp y Email estaban cercenados, los selectores de fecha de primer turno y cumpleaños salían del viewport, y el botón de cerrar `✕` quedaba completamente fuera de pantalla.
**Root Cause:**
1. Falta de configuración explícita de `viewport` en `src/app/layout.js`: iOS Safari/WebKit activa zoom automático agresivo (~1.25x) cuando el usuario interactúa con inputs o selectores con tipografías menores a 16px (como selectores clínicos a 12px), desplazando el viewport visual y desbordando el modal hacia la derecha.
2. Ancho forzado con `width: calc(100vw - 0.7rem)` y `padding` en `.modalOverlay`: En WebKit iOS, `100vw` incluye el scrollbar invisible del layout viewport y no descuenta las safe-areas, empujando los contenedores fuera de la pantalla.
3. Regla rígida `min-width: fit-content !important` en `.detailRowBetween .detailLabel`: Impedía que las etiquetas financieras flexibilizaran su ancho, empujando los valores con `white-space: nowrap` más allá del margen visible.
4. Falta de envoltura flexible (`flex-wrap: wrap`) y recorte defensivo (`word-break: break-all`) en filas de WhatsApp y Email para direcciones largas (`federico.villalba997@gmail.com`).
**Solución:**
1. Se declaró el objeto `viewport` en `src/app/layout.js` con `width: 'device-width'`, `initialScale: 1`, `maximumScale: 1`, `userScalable: false`, `viewportFit: 'cover'`, erradicando el auto-zoom de iOS.
2. En `src/app/admin/agenda/agenda.module.css`, se actualizó `.modalOverlay` con `width: 100% !important`, `height: 100% !important`, `height: 100dvh !important` y `.modalContent` con `width: 100% !important`, `max-width: calc(100vw - 0.7rem) !important`, `overflow-x: hidden !important`.
3. En `.detailRowBetween`, se eliminó `min-width: fit-content` reemplazándolo por `min-width: 0 !important; flex: 1 1 auto !important; word-break: break-word !important;`, y `.detailValue` con `max-width: 50% !important`.
4. En `src/app/admin/agenda/page.js`, se flexibilizaron las filas de WhatsApp, Email y la tarjeta clínica con `min-width: 0`, `wordBreak: 'break-all'`, `flexShrink: 0` y fuentes de 13-14px para selectors e inputs nativos.
**Commit:** `d9c0e21`
**Estado:** ✅ FIXED

## ERR-43: Enlace Obsoleto de Google Maps / Reseña en Botón "⭐ Mandar Reseña" de la Agenda (06/10/2026)
**Síntoma:** Luciano Gómez reportó (`media_1791292895762.png`): *"Y el mensaje de la reseña sigue llevando a un link incorrecto"*. En el mensaje enviado por WhatsApp figuraba `https://g.page/r/gonzalo-depilacion/review`, el cual no abría la ficha de reseñas.
**Root Cause:** Google Business discontinuó el dominio abreviado `g.page/r/...`. En `src/app/admin/agenda/page.js` (línea 4554), el botón interactivo de pedir reseña seguía usando la URL estática antigua en la plantilla del mensaje de WhatsApp.
**Solución:** Se reemplazó por la URL oficial de la ficha de Google Maps provista por Gonzalo y Luciano: `https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb`. Se compiló con Turbopack y desplegó en producción (`gonzalo-agenda`, puerto 3006) y staging (`gonzalo-agenda-staging`, puerto 3008).
**Estado:** ✅ FIXED

## ERR-44: Letras y enlaces azules oscuros ilegibles en correos transaccionales por detectores de Apple Mail y estilos por defecto (2026-10-06)
**Síntoma:** Gonzalo Siri envió 3 capturas de correos en modo oscuro recibidos en su iPhone (`media_1791315239420.png`, `media_1791315253717.png`, `media_1791315270876.png`) reportando: *"Puedes sacarle las letras azules y ponerlas con otro color para que haga contraste"*, *"En confirmación de retorno, pasa lo mismo. Fíjate que debe estar pasando con todos los mails antes, estaba resuelto con un kolor que se leía"*, *"Pero hasta hace una semana atrás lo tomaba perfecto, creo que era un color naranja que ponía"*. En los correos de inasistencia, confirmación, etc., las fechas (ej: `Martes, 24 De Noviembre De 2026`), horarios (`14:00 hs`) y URLs de autogestión aparecían en azul oscuro, volviéndose completamente invisibles contra el fondo `#1d1d1d`.
**Root Cause:**
1. Al refactorizar las plantillas de email a dinámicas desde BD (`prisma.configuracion`, decisión D-85), se habían simplificado los wrappers de marcado HTML, perdiéndose los dummy-links (`<a href="#" class="dummy-link">`) que blindaban fechas y horas.
2. Los clientes de correo WebKit / iOS Mail analizan el texto con heurísticas de "Data Detectors", convirtiendo automáticamente cualquier fecha u hora en un enlace `calendar:` nativo y asignándole el color azul del sistema (`#007aff` o azul oscuro).
3. En `sendNoShowEmail`, la URL del portal de autogestión `https://agenda.depilacionparahombres.com/` se incluía como texto plano; los clientes de correo la autolinkeaban con el azul por defecto de HTML (`#0000ee`), casi invisible sobre `#1d1d1d`.
4. El encabezado de los correos carecía de la etiqueta `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">` y reglas CSS específicas para `x-apple-data-detectors` y clientes de Gmail/Outlook.
**Solución:**
1. En `src/lib/email.js`, se creó el helper unificado `buildDarkTemplateEmailHtml` con directivas anti-detección: meta tag `format-detection`, estilos CSS específicos para `x-apple-data-detectors`, `a[href^="calendar:"]`, `u + #body a` y `#MessageViewBody a` forzando `#d4a54d !important;`.
2. En `applyEmailTemplatePlaceholders`, se envolvieron `{fecha}`, `{día}` y `{horario}` en dummy-links con `style="color: #d4a54d !important; text-decoration: none !important; pointer-events: none;"` impidiendo que WebKit inyecte etiquetas con estilos propios.
3. En `formatEmailParagraphs`, se agregó detección por regex de URLs planas transformándolas en enlaces explícitos con `color: #d4a54d !important; font-weight: bold;`.
4. Se migraron todos los correos transaccionales a `buildDarkTemplateEmailHtml`.
## ERR-45: Checkbox de Reseña en Agenda Modal no persitía por ReferenceError: setTurnos is not defined (2026-10-07)
**Síntoma:** Gonzalo Siri reportó con captura de pantalla (`media_1791402558842.png`): *"cuando prendo el check de las reseñas, o se prende automático al mandar la seña [reseña], al salir de la ficha y volver a entrar, vuelve a estar apagado como si no se hubiera mandado, no mantiene el check"*.
**Root Cause:**
En `src/app/admin/agenda/page.js`, en el evento `onChange` del checkbox (línea 4198) y en el callback del botón "⭐ Mandar Reseña" (línea 4572), el código intentaba invocar `setTurnos(prevList => ...)` para actualizar el listado en caliente. Sin embargo, en `AgendaPage` el estado de React para las citas se llama `appointments, setAppointments`. La invocación de `setTurnos` arrojaba una excepción no capturada `ReferenceError: setTurnos is not defined`, abortando inmediatamente el hilo de ejecución antes de alcanzar la llamada asíncrona `fetch(/api/admin/clientes/${id}, { method: 'PUT', body: JSON.stringify({ recibioResena }) })`. En consecuencia, la actualización nunca se enviaba al servidor ni persistía en PostgreSQL.
**Solución:**
1. En `src/app/admin/agenda/page.js`, se reemplazó `setTurnos` por `setAppointments` tanto en el manejador del checkbox (línea 4198) como en el botón "⭐ Mandar Reseña" (línea 4572).
2. Se verificó que `PUT /api/admin/clientes/[id]` actualice y persista el campo booleano `recibioResena` en la tabla `Cliente` de la base de datos PostgreSQL.
**Commit:** `b96cbab`
**Estado:** ✅ FIXED

## ERR-46: Enlace Azul de Calendario de Gmail en "dentro de 7 días", "hs hs" Duplicado y Saludo Redundante en Correos de Recordatorio (2026-10-08)
**Síntoma:** Gonzalo Siri envió captura de WhatsApp (`media_1791462375107.png`) de un correo de recordatorio a 7 días recibido por un cliente (`deanrinaldi1973@gmail.com`), donde la frase `"dentro de 7 días"` aparecía en azul subrayado `#1a73e8` contra el fondo oscuro, consultando: *"¿Podemos pasar esto a naranja también?"*. Adicionalmente, se apreciaba `"Horario: 13:40 a 14:00 hs hs"` con doble "hs" y un doble saludo al inicio ("Hola Dean Rinaldi," + "¡Hola Dean Rinaldi!").
**Root Cause:**
1. Gmail (web y móvil) cuenta con algoritmos client-side de análisis heurístico de fechas que buscan frases temporales relativas en texto plano (como `"dentro de 7 días"` o `"en 7 días"`) y las convierte automáticamente en un elemento `<a href="https://calendar.google.com/..." class="...">dentro de 7 días</a>` para añadir el evento a Google Calendar. Al no estar envuelto en un tag `<a>` en el HTML de origen y al carecer de estilos en línea forzados, Gmail aplicaba su color azul de enlace predeterminado `#1a73e8`.
2. En `applyEmailTemplatePlaceholders`, el marcador `{horario}` inyectaba `${horaStr} hs`. Sin embargo, la plantilla predeterminada en base de datos (`email_reminder_7days_body`) contenía `- Horario: {horario} hs`. Al concatenar, se generaba el sufijo redundante `hs hs`.
3. En `buildDarkTemplateEmailHtml`, se renderizaba `<div class="greeting">Hola ${clientName},</div>` de forma incondicional (`includeGreeting: true`), mientras que el cuerpo del mensaje configurado en `email_reminder_7days_body` ya comenzaba con `¡Hola {cliente}!`, mostrando dos saludos sucesivos.
**Solución:**
1. En `src/lib/email.js`, `formatEmailParagraphs` detecta automáticamente expresiones temporales relativas (`\b(?:dentro\s+de|en)\s+\d+\s+(?:d[ií]as?|horas?|hs)\b`) y las envuelve en un dummy-link inerte con estilo inline `style="color: #d4a54d !important; text-decoration: none !important; pointer-events: none; cursor: default;"` y `<strong>` en dorado cálido (`#d4a54d`). Al ser ya un tag `<a>`, el detector de Gmail descarta la inyección de enlaces y respeta el color de la marca.
2. Se reforzó `buildDarkTemplateEmailHtml` con selectores específicos de Gmail (`.a3s a`, `div.a3s a`, `a[href*="calendar.google.com"]`, `a[data-date]`) forzando `#d4a54d !important`.
3. En `applyEmailTemplatePlaceholders` y `applyEmailTemplatePlaceholdersPlain`, la expresión regular `(\{|\[)(horario|...)\}(\s*hs\b)?` ahora consume cualquier sufijo `hs` adyacente, impidiendo el duplicado `"hs hs"`.
4. En todos los despachadores de correos (`sendReminder7DaysEmail`, `sendConfirmationEmail`, etc.), se condicionó `includeGreeting: !hasGreetingInBody` suprimiendo el saludo doble si el texto ya contiene "Hola".
## ERR-47: Texto en Azul 'de la noche' en iOS Mail y Seña Corrupta 'seña5.000' por Regex Replacement Trap con Símbolo Dólar ($) (2026-10-08)
**Síntoma:** Gonzalo Siri compartió captura de pantalla de WhatsApp (`media_1791480481369.png`) mostrando un correo de confirmación de turno recibido por el paciente *Agustín Tamagno* en Apple Mail / iOS. En la captura, la frase `"de la noche"` dentro de `"Recordá que tenés que venir afeitado al ras de la noche anterior."` aparecía en azul y subrayada por detectores automáticos de iOS, solicitando Gonzalo: *"En el Mail de confirmacion de turno, le podés sacar este texto que está en azul por favor"*. Además, el renglón de seña mostraba `"- Seña abonada: seña5.000"` (en verde), en vez de `"$25.000"`.
**Root Cause:**
1. En iOS / Apple Mail / WebKit Data Detectors, cualquier mención de partes del día ("de la noche", "de la mañana", "de la tarde") es interpretada como un descriptor de horario y convertida en un enlace de evento en azul si no está previamente envuelta en un elemento `<a>`. Adicionalmente, el texto pedía "venir afeitado al ras de la noche anterior" a diferencia del resto de las plantillas del sistema que dicen de forma concisa "Recordá venir afeitado al ras.".
2. En JavaScript, el método `string.replace(regex, replacementString)` reserva el carácter `$` para referencias a grupos de captura (`$1`, `$2`, `$&`, etc.). En `src/lib/email.js`, la regex era `(\{|\[)(seña|Seña)(\}|\])` donde el grupo 1 es `{` o `[`, y el grupo 2 es `(seña|Seña)`. Al formatear el valor como `$25.000`, la cadena de reemplazo `<strong style="...">$25.000</strong>` contenía `$2`. El motor de JavaScript sustituyó `$2` por el contenido capturado por el grupo 2 (`"seña"`), y concatenó el resto `"5.000"`, resultando en `"seña5.000"`.
**Solución:**
1. Se removió la frase `"de la noche anterior."` del texto de confirmación en `src/lib/email.js`, `src/app/api/admin/configuracion/route.js`, `prisma/seed.js` y en la base de datos PostgreSQL de Producción y Staging (`Configuracion.email_confirmation_body`).
2. En `formatEmailParagraphs` de `src/lib/email.js`, se implementó una regla regex protectora que intercepta expresiones horarias y diarias (`\b(?:(?:de|a|por)\s+la\s+(?:noche|tarde|mañana)|la\s+noche\s+anterior)\b`) y las envuelve en un dummy-link inerte `<a href="#" class="dummy-link" style="color: inherit !important; text-decoration: none !important; pointer-events: none; cursor: default;"><span style="color: inherit !important;">...</span></a>`, desactivando los data detectors de WebKit/Apple Mail.
3. En `applyEmailTemplatePlaceholders` y `applyEmailTemplatePlaceholdersPlain`, se reemplazaron los strings estáticos de reemplazo por funciones replacer `() => ...` para `seña`, `saldo` y `total`. Al usar una función que retorna el string, JavaScript jamás procesa los tokens de sustitución `$n`, garantizando que `$25.000` se imprima literalmente y sin alteraciones.
## ERR-48: Etiqueta de Reprogramación registraba erróneamente la fecha actual en lugar de la anterior en observaciones del turno (2026-10-15)
**Síntoma:** Gonzalo Siri y Luciano Gómez reportaron mediante 3 capturas de pantalla de WhatsApp (`media_1792068878423_522902e1.png` a `media_1792068895829_78c9f292.png`) que en el turno de Evgenii Morgunov (agendado para el 20/10/2026 a las 16:30 hs) los comentarios decían `[Turno reprogramado de 20/10/2026 a las 16:30 hs - Administrador]`, mostrando la fecha nueva/actual en lugar de la fecha original previa.
**Root Cause:**
1. En `src/app/api/admin/turnos/[id]/route.js`, el bloque de generación de la etiqueta evaluaba: `if (isDateChanged || isTimeChanged || estado === 'REPROGRAMADO')`. Cuando un turno ya poseía estado `REPROGRAMADO` y el operador realizaba cualquier edición menor posterior (editar notas del operador `notasGonzalo`, observaciones, método de pago o registrar asistencia), la condición `estado === 'REPROGRAMADO'` se evaluaba en `true`. En ese instante, `oldTurn.fecha` y `oldTurn.horaInicio` eran la fecha y hora *actuales* del turno, inyectando una etiqueta autorreferencial redundante con la propia fecha destino (`20/10/2026 a las 16:30 hs`).
2. Adicionalmente, `isTimeChanged` incluía `horaFin !== oldTurn.horaFin`. Si solo cambiaba la duración (por ajuste de zonas o minutos finales), se gatillaba la condición sin haber cambiado la fecha ni la hora de inicio.
3. En `src/app/admin/alta-turno/page.js`, al seleccionar el nuevo slot y redirigir a `/admin/agenda`, no se re-propagaban `fechaOriginal` ni `horaOriginal`, dependiendo exclusivamente del estado intermedio de la base de datos.
**Solución:**
1. En `src/app/api/admin/turnos/[id]/route.js`, se eliminó `|| estado === 'REPROGRAMADO'`. Se implementaron helpers canónicos `toUtcDateStr` y `toDisplayDateStr`, y se definió que una reprogramación SOLO ocurre si existe una alteración real de fecha o de hora de inicio (`isDateActuallyChanged || isStartTimeActuallyChanged`) o si `body.isReprogramacion === true`, exigiendo que el destino sea estrictamente diferente del origen (`targetFechaIso !== originFechaIso || checkHoraInicio !== originHoraInicio`).
2. Se implementó una función desinfectante con expresión regular en `PUT /api/admin/turnos/[id]` y en autogestión `/api/reservas/reprogramar` que detecta y extirpa de raíz cualquier etiqueta autorreferencial existente donde la fecha y hora de la etiqueta coincidan con las del propio turno.
3. En `alta-turno` y `agenda`, se integró la propagación y captura formal de `fechaOriginal`, `horaOriginal` e `isReprogramacion: true` en el payload.
4. En `/api/reservas/reprogramar`, se añadió validación defensiva que rechaza con HTTP 400 si el paciente intenta reagendar seleccionando exactamente el mismo día y horario de inicio de su turno actual.
5. Mediante script SQL en PostgreSQL para `agenda_db` y `agenda_db_staging`, se auditó el 100% de los turnos históricos con notificaciones, restaurando la fecha original canónica de Evgenii Morgunov (`07/10/2026 a las 15:30 hs`), Joao De Oliveira (`15/10/2026 a las 20:30 hs`) y Gaston Sanchez (`22/09/2026 a las 19:20 hs`), y purgando las etiquetas autorreferenciales espurias de los turnos que nunca habían sido reprogramados (Horacio Smidt, Daniel Argañaraz, Pedro Laurenz, Alan Gonzalez, Carlos Boscherino, Mauro Castiglioni, Emiliano Sack).
**Commit:** `73c0ed2` (main) / `8ac0eca` (staging)
**Estado:** ✅ FIXED

## ERR-49: Caída General 502 Bad Gateway por reinicio no programado del VPS y PM2 sin persistencia de arranque en systemd (2026-10-17)
**Síntoma:** Gonzalo Siri reportó con capturas de pantalla de móvil y escritorio (`media_1792264045157_8c468b36.png`, `media_1792264079220_5389b28c.png`, `media_1792264113799_8050c508.png`): *"La página de autogestión está tirando error 502 Bad Gateway, lo podés revisar por favor. Tampoco abre la agenda. Y claro que eso hizo que no salieran los mensajes de 48hs antes"*.
**Root Cause:**
1. El servidor VPS de Hostinger (`187.127.9.216`) sufrió un reinicio a las ~06:57 AM hora Argentina (~09:57 UTC).
2. Tras el arranque del sistema operativo, el servicio web Nginx inició automáticamente, pero el gestor de procesos PM2 no contaba con la unidad de arranque habilitada en `systemd` (`pm2 startup` / `systemctl enable pm2-root`). En consecuencia, el daemon de PM2 no se levantó y los procesos `gonzalo-agenda` (puerto 3006), `gonzalo-agenda-staging` (puerto 3008) e `ia-gonzadep` (puerto 3007) quedaron inactivos.
3. Al recibir peticiones web en `agenda.depilacionparahombres.com`, Nginx intentó reenviar el tráfico al puerto 3006; al encontrar el socket cerrado, respondió con `502 Bad Gateway`.
4. Al estar caído el proceso de Next.js durante la franja de las 10:00 AM hora Argentina, el cron de recordatorios de 48hs (`checkAndSendReminders`) no pudo ejecutarse, dejando 8 turnos del lunes 19 de octubre sin su notificación automática de WhatsApp.
**Solución:**
1. Se conectó por SSH al VPS y se restauraron inmediatamente los procesos mediante `pm2 resurrect`.
2. Se ejecutó `pm2 startup` generando `/etc/systemd/system/pm2-root.service` y se habilitó el servicio con `systemctl enable pm2-root`, garantizando que ante cualquier futuro reinicio del VPS los servicios inicien automáticamente.
3. Se congeló la lista de procesos con `pm2 save`.
4. Se auditó la base de datos de producción (`agenda_db`), identificando los 8 turnos del lunes 19/10/2026 pendientes de recordatorio: Alejandro Souto, Matias Ramos, Javier Picca, Pablo Nasillo, Lautaro Cocca, Gaston Rios, David Acosta y Sergio Laguzzi.
5. Se forzó la ejecución de `checkAndSendReminders(true)`, despachando exitosamente los 8 recordatorios de WhatsApp vía el relay `ia-gonzadep` y registrando sus respectivas entradas en la tabla `Notificacion`.
6. Se verificó con `curl` que el portal de autogestión (`/`) y el panel administrativo (`/login`) responden con HTTP 200 OK.
**Estado:** ✅ FIXED



## ERR-50: Error "La hoja de cálculo está dañada" al abrir el Excel descargado en celulares Android/iOS (20/10/2026)
**Síntoma:** Al descargar el informe de Estadísticas y abrirlo en el celular (Google Sheets / Excel Mobile / visor de Android), aparece el mensaje *"No se puede abrir este documento. Aparentemente, la hoja de cálculo está dañada."*
**Root Cause:** La descarga anterior generaba una tabla HTML con extensión `.xls` (`application/vnd.ms-excel`) mediante un `Blob` URL en el navegador. Mientras Excel de escritorio interpreta tablas HTML dentro de archivos `.xls`, las aplicaciones móviles (Google Sheets, Excel Mobile, visores de Android/iOS) exigen un archivo binario OpenXML `.xlsx` real (contenedor ZIP con compresión DEFLATE y esquema `xl/workbook.xml`, `xl/styles.xml`, `xl/sharedStrings.xml`, `xl/worksheets/sheet1.xml`).
**Solución:** Se creó el endpoint `/api/admin/estadisticas/exportar-excel` (`src/app/api/admin/estadisticas/exportar-excel/route.js`) que empaqueta un binario OpenXML `.xlsx` 100% estándar con compresión `DEFLATE`, estilos completos (encabezado bordó `#6B1D1D`, cabecera azul marino `#1F2D3D`, filas cebradas, celdas combinadas y valores numéricos con formato de moneda `"$ "#,##0`) y se descarga vía `POST` nativo con `Content-Disposition: attachment; filename="Informe_... .xlsx"`.
**Commit:** `dda0084`
**Estado:** ✅ FIXED

## ERR-51: Duración de citas desfasada (`duracionMinutos`) y reseteo del scroll al entrar y salir de una ficha desde la Agenda (20/10/2026)
**Síntoma:**
1. En la vista diaria de la Agenda (`media_1792524920683_c575bed6.png`), turnos de 50 min (`14:00 - 14:50`) mostraban `⏱ 60 min` y turnos de 30 min (`16:00 - 16:30`) mostraban `⏱ 40 min`.
2. Al ingresar a la ficha de un cliente desde la Agenda (`📁 Ficha Cliente`) y luego cerrarla, la página de la Agenda se desplazaba arriba de todo perdiendo la posición exacta donde el operador estaba scrolleando.
**Root Cause:**
1. En `POST /api/admin/turnos`, si el cliente tenía 0 turnos registrados en el sistema, `isNew = true` agregaba automáticamente +10 min de bonus por primer turno en `calculateTurnDetails`, sobrescribiendo la duración real calculada entre `horaFin` y `horaInicio`.
2. En `src/app/admin/agenda/page.js`, el scroll se guardaba únicamente en `gridBodyRef.current.scrollTop` (el cual es `null` en vista diaria Neocita). Además, en móviles el contenedor con scroll es `.calendarContainer` (`calendarRef.current`) y `<main>`, los cuales nunca se guardaban ni restauraban. Al volver de `/admin/clientes`, `handleCloseProfile` tampoco preservaba la bandera de contexto de fecha, reiniciando fechas pasadas a "Hoy" en la agenda.
**Solución:**
1. En `POST /api/admin/turnos`, se fijó `computedDuration` estrictamente a `endMin - startMin` cuando `horaInicio` y `horaFin` están presentes. En `GET /api/admin/turnos` y en la UI de la Agenda, se sanitizó dinámicamente `duracionMinutos` a `timeToMinutes(horaFin) - timeToMinutes(horaInicio)` asegurando que todas las citas existentes y nuevas muestren su duración exacta.
2. Se implementaron los helpers `captureAgendaScroll` y `restoreAgendaScroll` que guardan y recuperan las posiciones de `<main>`, `calendarRef.current`, `gridBodyRef.current` y `window`, asociando el ID del turno (`agenda-turno-${app.id}`) para restaurar el scroll de inmediato en el cierre de modal y tras la recarga de citas. En `handleCloseProfile` de `/admin/clientes` se agregó el parámetro `fromAgendaReturn=true` para no perder la fecha al retornar a la agenda.
**Commit:** `9cf1acc` / `31eead3`
**Estado:** ✅ FIXED

## ERR-52: Turnos cancelados con `subEstado` contabilizados falsamente como sesiones realizadas en Estadísticas y Excel de Realizados (21/10/2026)
**Síntoma:** Al descargar el Excel de "Turnos Realizados" o consultar la métrica de Realizados en `/admin/estadisticas` para el 19/10/2026 (`media_1792591327262_33ac0be2.png`), la cita de Diego Bolemi ($150.000) figuraba en la fila 8 y se sumaba a Facturación Realizada ($645.000 en lugar de $495.000), a pesar de estar marcada como `CANCELADO` en la Agenda.
**Root Cause:** En `src/app/api/admin/estadisticas/route.js` y `src/app/api/admin/gastos/route.js`, la función `isCompletedSession(t)` contenía `return t.estado === 'REALIZADO' || ['SIGUIENTE_TURNO', 'VA_A_AVISAR', 'MANTENIMIENTO', 'FINALIZADO'].includes(t.subEstado);`. Debido a esa disyunción lógica, cualquier turno que tuviera un `subEstado` asignado (como Diego Bolemi que tenía `subEstado: 'VA_A_AVISAR'`) era evaluado como sesión realizada y completada, ignorando por completo que `t.estado === 'CANCELADO'`.
**Solución:**
1. Se reescribió `isCompletedSession(t)` tanto en `estadisticas/route.js` como en `gastos/route.js` para exigir estrictamente `t.estado === 'REALIZADO'`, devolviendo `false` inmediatamente si el estado es `'CANCELADO'`, `'NO_ASISTIO'` o `'BLOQUEADO'`.
2. En `formatTurnoItem`, se dio precedencia absoluta a `t.estado === 'CANCELADO'` y `'NO_ASISTIO'` antes de evaluar `subEstado`.
3. En `PUT /api/admin/turnos/[id]` y `executeCancelTurno` en `src/app/admin/agenda/page.js`, al cancelar o marcar inasistencia se setea preventivamente `subEstado = null`.
4. En `src/app/admin/estadisticas/page.js`, se eliminó el bloque redundante `.detailsSection` ubicado bajo las tarjetas KPI (`media_1792591617080_31297eec.png`), conservando únicamente los controles superiores.
**Commit:** `da4f057`
**Estado:** ✅ FIXED

## ERR-53: Filas de Ganancia Neta sobrescribían valores reales de turno por saldo cobrado y ausencia de selector de Método de Pago en edición (21/10/2026)
**Síntoma:** Luciano Gómez reportó (`media_1792622997218_dee94a0e.png`, `media_1792623022115_14b32b1c.png`): 1) Al editar el valor de la sesión de Pablo Domínguez a $89.000, en el Excel y listado de Ganancia Neta seguía figurando en $63.000 y seña en $0; 2) Al pasar a Pablo Nasillo a Efectivo, seguía figurando como Transferencia; 3) El Excel descargado no reflejaba los cambios frescos de inmediato.
**Root Cause:**
1. En `src/app/api/admin/estadisticas/route.js`, al mapear `itemsGananciaNeta` para sesiones agendadas con anterioridad, se aplicaba `overrideValorTotal = saldo` ($63.000 en vez de $89.000) y `overrideValorSeña = 0` (en vez de $26.000), desvirtuando el valor real del turno en la grilla y en el Excel.
2. En `src/app/admin/agenda/page.js`, el modal de edición (`Editar / Reprogramar Turno`) no contaba con el campo `metodoPago` en su formulario ni en `handleSaveEditTurno`, impidiendo actualizar la modalidad de cobro al editar el turno.
3. La ruta de estadísticas no tenía declaradas las directivas `force-dynamic` ni cabeceras `Cache-Control: no-store`, provocando que navegadores móviles cachearan las peticiones GET.
**Solución:**
1. Se removió el override de `valorTotal` y `valorSeña` en las filas de `itemsGananciaNeta`, conservando los valores reales del turno ($89.000 y $75.000) y derivando el flujo de caja del período a `ingresoCobradoPeriodo` para las tarjetas KPI.
2. Se integró el selector `💳 Método de Pago` en el modal de edición y en el payload de guardado de turnos, y se actualizó el turno de Pablo Nasillo a `EFECTIVO` en la base de datos de producción.
3. Se agregaron `export const dynamic = 'force-dynamic'`, `revalidate = 0` y `Cache-Control: no-store` en los endpoints, y se sumó el botón `🔄 Actualizar` con parámetro anti-caché en `/admin/estadisticas`.
**Commit:** `8d1e67e`
**Estado:** ✅ FIXED

## ERR-54: Error de cliente `useCallback is not defined` en `/admin/estadisticas` (21/10/2026)
**Síntoma:** Al ingresar a `/admin/estadisticas` (`media_1792626086603_3a8d802f.png`), la pantalla mostraba el Error Boundary: *"Ocurrió un error en el Panel: useCallback is not defined"*.
**Root Cause:** Al refactorizar la función `fetchEstadisticas` para memoizarla con `useCallback`, faltó incluir `useCallback` en la desestructuración de `import { useState, useEffect, useMemo } from 'react'` en `src/app/admin/estadisticas/page.js`.
**Solución:** Se añadió `useCallback` a los imports de React en `src/app/admin/estadisticas/page.js`.
**Commit:** `8710a41`
**Estado:** ✅ FIXED

## ERR-55: Cierre de día prematuro a las 21:00 hs por desfasaje UTC en queries de señas (`createdAt`) (21/10/2026)
**Síntoma:** En `/admin/estadisticas`, al filtrar por "Hoy" (21/10/2026), figuraba Pablo Domínguez en Ganancia Neta con fecha de turno 12/11/2026 y seña de $26.000 (`media_1792627741804_fc1be337.png`), a pesar de haberse atendido ayer (20/10). Luciano reportó: *"Yo sospecho que el sistema tiene mal el horario de cierre de día, por eso toma este cliente como hoy, tipo cierra el día alrededor de las 21:00 y no a las 24:00"*.
**Root Cause:** El servidor VPS corre en hora UTC. En `estadisticas/route.js` y `gastos/route.js`, las consultas sobre `createdAt` (`turnosCreatedPeriodo`) se hacían contra `00:00:00Z` a `23:59:59Z`. En Argentina (`UTC-3`), las 21:00 hs corresponden a las 00:00 UTC del día siguiente. Todo turno agendado después de las 21:00 hs (como el próximo turno de Pablo agendado a las 21:01 hs del 20/10 con `createdAt = 2026-10-21 00:01:39 UTC`) caía dentro del rango de "Hoy" en lugar de "Ayer".
**Solución:** Se diferenciaron los rangos de consulta de Prisma: 1) Campo `fecha` (normalizado en UTC): `[YYYY-MM-DDT00:00:00.000Z, YYYY-MM-DDT23:59:59.999Z]`; 2) Campo `createdAt` (timestamps reales UTC): se evalúa con el huso oficial de Argentina `[YYYY-MM-DDT00:00:00.000-03:00, YYYY-MM-DDT23:59:59.999-03:00]`. De esta forma, el cierre de día opera estrictamente a las 24:00 hs (medianoche argentina). En `gastos/route.js`, el agrupador diario de señas se formateó con `Intl.DateTimeFormat` en `America/Argentina/Buenos_Aires`.
**Commit:** `d9cfa42`
**Estado:** ✅ FIXED

## ERR-56: Crash de cliente en Producción `Can't find variable: useMemo` en `/admin/agenda` (30/10/2026)
**Síntoma:** Gonzalo reportó de urgencia en WhatsApp con capturas de pantalla de iPhone (`media_1793370988459_19bd61a8.png` y `media_1793371009884_3194f146.png`): Error Boundary *"⚠️ Ocurrió un error en el Panel - Can't find variable: useMemo"* impidiendo abrir la agenda en `https://agenda.depilacionparahombres.com`.
**Root Cause:** En el commit `0b46dea` (Fase 2 de Servicios), se incorporó `groupedZonesByService = useMemo(...)` en `src/app/admin/agenda/page.js`, pero la línea de importación era `import { useState, useEffect, useRef, useCallback } from 'react'`, omitiendo `useMemo`. En WebKit (Safari iOS), esto detona un `ReferenceError` inmediato al montar el componente en el navegador del cliente.
**Solución:** Se agregó `useMemo` a la desestructuración de React en `src/app/admin/agenda/page.js`, se validó la compilación estática y se desplegó inmediatamente a Producción (`https://agenda.depilacionparahombres.com`) y Staging (`http://187.127.9.216`), restaurando la operatividad total.
**Commit:** `787aaf7`
**Estado:** ✅ FIXED

## ERR-57: Desfasaje de Hit-Testing y Botones Desalineados / Inoperantes en Modal de Ficha en iPhone (30/10/2026)
**Síntoma:** Gonzalo reportó en WhatsApp con captura de video/foto (`media_1793393752732_bff7542f.png`): *"En el teléfono de Gonzalo, por los últimos cambios, le toca mal el click en todos los botones de la ficha, quiere tocar un botón y le toma el que está encima, acá quise tocar el de recibo y me abrió editar turno por ejemplo. También hay veces que no le toma los botones para cerrar la ficha, y tiene que salir de la página y volver a entrar"*.
**Root Cause:** Doble anomalía en el motor WebKit de iOS Safari: 1) `touch-action: none !important;` en `.modalOverlay` junto a `-webkit-overflow-scrolling: touch !important;` en `.modalContent`: al scrollear la ficha, el compositor gráfico asíncrono desplaza los píxeles renderizados pero desincroniza las coordenadas del árbol de hit-testing del DOM. Al pulsar "📄 Ver Recibo", el evento de toque impacta las coordenadas pre-scroll correspondientes a "✏️ Editar Turno" que está ubicado en el renglón superior; 2) `.stickyModalHeader` con `position: sticky; top: 0;` dentro de un contenedor con `-webkit-overflow-scrolling: touch`: WebKit desacopla la capa de hit-test del header pegajoso al scrollear hacia abajo, haciendo que la caja de impacto del botón cerrar (`.closeBtn`) se desplace fuera de pantalla y el toque en la cruz no responda; además el botón medía solo 36px (por debajo de la pauta Apple HIG de 44px).
**Solución:** 1) Se removió `touch-action: none` de `.modalOverlay` cambiando a `touch-action: auto !important; -webkit-tap-highlight-color: transparent;`; 2) Se reemplazó `-webkit-overflow-scrolling: touch` por `-webkit-overflow-scrolling: auto !important;` con aceleración por hardware sincronizada (`transform: translate3d(0, 0, 0) !important;`) tanto en `.modalContent` como en `.stickyModalHeader`; 3) Se amplió `.closeBtn` en mobile a 44x44px con `touch-action: manipulation !important; cursor: pointer !important;`; 4) Se aplicó `touch-action: manipulation`, altura mínima (42px) y protección `WebkitTapHighlightColor` en todos los botones de "Acciones Rápidas", y se agregó un botón ergonómico full-width `[ ✕ Cerrar Ficha ]` (44px) al final del modal para cierre inmediato con el pulgar; 5) Se protegieron los listeners de backdrop en overlay con `if (e.target === e.currentTarget)` en todos los modales.
**Commit:** `f7005a8`
**Estado:** ✅ FIXED

## ERR-58: Interrupción del Backup Diario a Google Drive por Eliminación de Script No Trackeado en Deploy (02/11/2026)
**Síntoma:** Gonzalo reportó en WhatsApp (`media_1793624778954_ac9189a8.png`): *"Fede, ¿cómo va? Te aviso que el backup diario de la agenda no se está haciendo. En la carpeta AgendaBackups del Drive (depilaser1925) hay solo dos copias: la del 25/10 y la del 26/10 a las 03:00. Desde ese día no se generó ninguna más. ¿Lo podés revisar y dejarlo andando de nuevo? Avisame cuando esté, así controlo que aparezca la copia del día siguiente. ¡Gracias!"*.
**Root Cause:**
1. El script `/srv/gonzalo-dep/scripts/daily_backup.sh` fue configurado originalmente directo en el servidor VPS sin commitearse al repositorio Git (`scripts/` estaba vacío/untracked).
2. Durante el despliegue del 26/10 a las 17:56 hs (y posteriores), los scripts de despliegue ejecutaron `git clean -fd -e .env -e .wwebjs_auth -e .wwebjs_cache -e backups`, lo que eliminó el directorio untracked `scripts/`.
3. A partir de las 03:00 AM del 27/10, la tarea cron de `/etc/cron.d/agenda-backup` fallaba silenciosamente registrando en `/var/log/agenda_backup.log`: `/bin/sh: 1: /srv/gonzalo-dep/scripts/daily_backup.sh: not found`.
4. La conexión de `rclone` con Google Drive (`depilaser1925@gmail.com`) y los tokens OAuth se encontraban 100% íntegros y vigentes.
**Solución:**
1. Se incorporó `scripts/daily_backup.sh` formalmente al repositorio Git (`main` y `staging`), definiendo `export PATH` explícito para entornos cron, permisos de ejecución y compresión `.sql.gz`.
2. Se desplegó en el VPS en `/srv/gonzalo-dep/scripts/daily_backup.sh`, se generó un symlink en `/usr/local/bin/agenda-daily-backup.sh` y se restableció `/etc/cron.d/agenda-backup`.
3. Se ejecutó una prueba manual inmediata: se generó y subió a Google Drive el archivo `agenda_db_20261102_131659.sql.gz` (2.2 MB), verificando con `rclone ls gdrive:AgendaBackups/` su presencia efectiva.
**Commit:** `b46fc59` (siguiente)
**Estado:** ✅ FIXED

## ERR-59: Desbloqueo Inadvertido de Campos Precio Base y Seña en Configuración de Agenda tras Refactorización Multidisciplinaria (02/11/2026)
**Síntoma:** Gonzalo reportó en WhatsApp (`media_1793626286938_2ba821f9.png`): *"esta es la regla que pusimos fija, pero en la agenda, tanto los precios como la se;a, esta puesto para que se edite, siendo que antes estaba bloqueado porque lo chupaba de la web, que paso?"*. Al ingresar a `/admin/configuracion` en la pestaña de Zonas, los campos de Precio Base y Seña aparecían como inputs numéricos editables en lugar de estar bloqueados en sólo lectura.
**Root Cause:**
1. En el commit `0b46dea` del 30/10/2026 (`feat(servicios): renombrar zonas a servicios y acordeon desplegable en agenda`), la interfaz de Zonas se refactorizó para agrupar los tratamientos según su Servicio correspondiente (preparando la Fase 2 Multidisciplinaria para servicios adicionales como Masajes o Faciales con precios manuales).
2. Al reconstruir la fila de edición inline en la tabla y los campos del modal de alta de zona, se reemplazaron los inputs estáticos originales y se omitieron involuntariamente los atributos `readOnly={isBase}` y `disabled={isBase}` en los tratamientos de Depilación Láser.
3. Si un administrador hubiera editado manualmente un precio desde la agenda, el daemon autónomo de fondo (`webSyncCron.js` en `ia-gonzadep`) lo habría sobreescrito a los 10 minutos devolviéndolo al valor oficial de WordPress (`depilacionparahombres.com/precios/`).
**Solución:**
1. En `src/app/admin/configuracion/page.js`:
   - Se reincorporó `readOnly={isBase} disabled={isBase}` con cursor not-allowed y tooltip explicativo para el Precio Base en la edición inline de Depilación Láser.
   - Se bloqueó el campo de Seña Requerida (`readOnly disabled`) vinculándolo estrictamente a la fórmula automática del 50% (`Math.round(precioBase * 0.5)`).
   - En el modal de zonas, se evaluó `isModalLaser`: si el servicio es Depilación Láser, el precio base permanece deshabilitado/bloqueado con placeholder *"Tomado automáticamente de la web"*.
   - Se añadió un banner informativo destacado de **Fuente Única de Verdad** sobre la tabla de Depilación Láser indicando que los precios se sincronizan automáticamente cada 10 minutos desde WordPress.
2. Se compiló el proyecto con Next.js Turbopack y se desplegó en el servidor VPS (`187.127.9.216`, puerto 3006), reiniciando PM2 (`gonzalo-agenda`).
**Commit:** `b46fc59`
**Estado:** ✅ FIXED

## ERR-60: Desplazamiento y Sobredimensión Visual de Bloqueos Horarios en la Grilla Semanal de la Agenda (02/11/2026)
**Síntoma:** Gonzalo Siri reportó en WhatsApp (`media_1793637490522_28175b1f.png` y `media_1793637500720_f3a63d0c.png`): *"Está tomando mal los horarios de bloqueo en la agenda, puse que bloquee hasta las 16:00 y lo bloqueo hasta las 18:00 en la agenda"*. En la captura, un bloqueo de 10:00 a 16:00 aparecía comenzando a las 12:00 y extendiéndose hasta las 18:00, cubriendo 2 horas de más y tocando el turno de las 18:00.
**Root Cause:**
1. En `src/app/admin/agenda/page.js`, el cálculo dinámico de franjas horarias de la grilla (`minAppStartHour` y `maxAppEndHour`) sólo recorría `appointments`, sin verificar la lista de `bloqueos`. Como en la semana del 14 al 19 de diciembre no había turnos antes de las 12:00 y la configuración `work_start` estaba fijada en `12:30`, la grilla horaria se inicializaba a partir de las 12:00.
2. En `getBlockStyle`, al recibir `horaInicio: '10:00'` (600 min) contra `gridStartMin = 12 * 60 = 720 min`, calculaba `top = Math.max(0, (600 - 720) * 1.666) = 0px` (anclando el bloque a las 12:00).
3. Sin embargo, la altura se calculaba con la duración absoluta `duration = 960 - 600 = 360 min` (6 horas = 600px), sin recortar la porción previa al inicio visible de la grilla. Como resultado, un bloque de 6 horas se graficaba desde las 12:00 hasta las 18:00 (12:00 + 6h = 18:00), dando la apariencia visual errónea de que bloqueaba hasta las 18:00.
**Solución:**
1. En `src/app/admin/agenda/page.js`, se integró la iteración sobre `bloqueos` (ignorando `esDiaCompleto`) en el cálculo de `minAppStartHour` y `maxAppEndHour`, asegurando que la grilla semanal se abra dinámicamente desde las 10:00 cuando haya bloqueos matutinos.
2. En `getBlockStyle`, se acotó matemáticamente el rango visible con `visibleStartMin = Math.max(gridStartMin, startMin)`, `visibleEndMin = Math.min(gridEndMin, endMin)` y `visibleDuration = Math.max(0, visibleEndMin - visibleStartMin)`, impidiendo desbordes o desfases en cualquier evento que caiga parcial o totalmente fuera de los límites de la grilla.
3. Para bloqueos de día completo (`esDiaCompleto`), se fijó estilo estricto `top: 0px` y `height: dayColumnHeight` con leyenda `'DÍA COMPLETO'`.
4. Compilado con Next.js Turbopack y desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006).
**Commit:** `e85eb79`
**Estado:** ✅ FIXED

## ERR-61: Envío Duplicado de Correos de Recordatorio Automático 7 Días Previos (04/11/2026)
**Síntoma:** Gonzalo Siri reportó en WhatsApp (`media_1793798362136_b9917255.png`): *"Buen día federico, los mails que salen de notificación siete días previos se están enviando dos veces"*. En la base de datos se constató que a las 10:01 AM (13:01 UTC) del 03/11 y 04/11, todos los clientes con turnos a 7 días recibieron dos correos idénticos con una separación de apenas 10 a 45 segundos.
**Root Cause:**
1. **Fallo en Query de Deduplicación en Base de Datos**: En `src/lib/whatsapp.js`, la notificación enviada se guardaba como `[Recordatorio automático (7 días antes)]\n${emailPlainText}` (con corchete inicial `[`). Sin embargo, la verificación previa buscaba `mensaje: { startsWith: 'Recordatorio automático (7 días antes)' }`. Al esperar que la cadena comenzara con la letra `R` en vez de `[`, la consulta retornaba siempre `null`, considerando que el correo nunca había sido enviado.
2. **Solapamiento Concurrente de Ticks (Falta de Mutex)**: El cron de recordatorios corre en un `setInterval` cada 60 segundos. En jornadas con 9 o más citas, el despacho de recordatorios por WhatsApp (con pausas de cortesía de 2s) sumado a la latencia de envíos por SMTP demoraba entre 65 y 75 segundos. Dado que `lastReminderRunDate` sólo se asignaba al finalizar exitosamente toda la función y no existía un mutex de ejecución (`isReminderRunning`), a las 10:01:00 AM se disparaba un segundo tick concurrente. Mientras que para WhatsApp el segundo tick salteaba los turnos porque su chequeo usaba `contains`, al llegar a los correos de 7 días, la query fallida con `startsWith` permitía que el segundo tick reenviara todos los correos una segunda vez.
**Solución:**
1. En `src/lib/whatsapp.js`, se implementó el guardián de concurrencia `globalThis.isReminderRunning` con bloque `finally` para descartar de inmediato cualquier tick que intente solaparse mientras un ciclo previo siga en curso.
2. Se corrigió la consulta de deduplicación de 7 días en Prisma para utilizar `contains` acotado a los últimos 4 días (`fechaEnvio: { gte: fourDaysAgo }`, con `OR: [ { mensaje: { contains: 'Recordatorio automático (7 días antes)' } }, ... ]`), garantizando que cualquier correo ya enviado para la cita se detecte y omita (`Skipping`).
3. Compilado con Next.js Turbopack y desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006). Al reiniciar, los logs confirmaron que todas las citas notificadas fueron omitidas con éxito.
**Commit:** `95bb56a`
**Estado:** ✅ FIXED

## ERR-62: Desfase Vertical de 58px en Hit-Testing Táctil y Bloqueo de Toques en Modales de iPhone (04/11/2026)
**Síntoma:** Gonzalo Siri y Luciano Gómez reportaron en WhatsApp (`media_1793801795612_800ef441.jpg` y video): *"En el teléfono de Gonzalo, por los últimos cambios, le toca mal el click en todos los botones de la ficha, quiere tocar un botón y le toma el que está encima, acá quise tocar el de recibo y me abrió editar turno por ejemplo. También hay veces que no le toma los botones para cerrar la ficha, y tiene que salir de la página y volver a entrar. A Gonza de vuelta cada rato no le toma los botones para cerrar o los comentarios. También agrégale en la agenda un botón para recargar la página porque sino no puede ver los cambios que yo hago"*.
**Root Cause:**
1. **Desfase de Hit-Testing por Redimensionamiento de Viewport en Safari iOS**: En iPhone Safari, cuando el usuario hace scroll vertical por la agenda, la barra de navegación del navegador se colapsa dinámicamente (~50-60px). Al abrir el modal (`position: fixed`) sin congelar el scroll del `body`, WebKit sufre de un bug conocido donde las coordenadas táctiles del viewport quedan desfasadas por la altura de la barra colapsada (~50-60px). Como la grilla de acciones rápidas tiene filas de 46px con gap de 12px (total 58px), tocar `Ver Recibo Oficial` (fila 2, columna 2) impactaba el área táctil de `Editar Turno` (fila 1, columna 2), ubicada exactamente 58px arriba.
2. **Cancelación de Eventos `click` por `touch-action: pan-y`**: En `.modalContent`, la regla `touch-action: pan-y !important` instruía al motor de gestos de WebKit a priorizar el scroll vertical ante cualquier mínimo desplazamiento del pulgar (común al tocar una pantalla de vidrio), cancelando el evento `onClick` del botón de cierre (`closeBtn`) y de las textareas de observaciones.
3. **Zoom Involuntario en Textareas**: Las textareas de observaciones tenían un tamaño de fuente de `0.85rem` (13.6px < 16px). En iOS Safari, tocar cualquier campo de texto menor a 16px dispara automáticamente un zoom que altera la escala del viewport y desalinea los blancos táctiles en toda la pantalla.
4. **Desconexión Compositor/Render**: `-webkit-overflow-scrolling: auto` desactivaba la aceleración de hardware en el subárbol del modal, haciendo que la caja táctil se retrasara respecto al renderizado visual.
**Solución:**
1. En `src/app/admin/agenda/page.js`:
   - Se añadió un efecto de congelamiento estricto de scroll en `document.body` (`position: fixed; top: -scrollY px; width: 100%; overflow: hidden;`) mientras cualquier modal esté abierto, blindando el viewport de Safari contra redimensionamientos y restaurando el scroll exacto al cerrar.
   - Se implementaron listeners de toque con umbral (`onTouchStart={handleTouchStartClose}` y `onTouchEnd={handleTouchEndClose}` con distancia < 12px) tanto en la `&times;` superior como en el botón inferior `✕ Cerrar Ficha`, garantizando cierre instantáneo (0ms de latencia) e inmune a cancelaciones de `click`.
   - Se actualizaron las 3 textareas de observaciones para tener `fontSize: '16px'`, `touchAction: 'auto'` y `userSelect: 'text'`, evitando el zoom de Safari y permitiendo foco y edición inmediata.
   - Se añadió el botón `🔄 Actualizar` con spinner animado (`isRefreshing`) y toast en la barra de controles (`viewModeRow`), junto con sincronización automática en segundo plano cada 45 segundos.
2. En `src/app/admin/agenda/agenda.module.css`:
   - Se cambió `touch-action: pan-y` a `touch-action: auto` en `.modalContent`.
   - Se reactivó `-webkit-overflow-scrolling: touch` para aceleración GPU nativa.
   - Se removió el margen superior negativo en `stickyModalHeader`, fijando padding superior 0 en `.modalContent` y `pointer-events: auto`.
   - Se añadieron estilos para `.btnRefreshPill` en desktop y móvil.
3. Compilado con Next.js Turbopack (47/47 rutas OK) y desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006).
**Commit:** `b0a3359`
**Estado:** ✅ FIXED

## ERR-63: Discrepancia en Saldos del Día entre Agenda y Estadísticas (04/11/2026)
**Síntoma:** Gonzalo Siri y Luciano Gómez reportaron que en la vista diaria de la Agenda (`/admin/agenda`), los saldos del día mostraban $283.500 cuando en Estadísticas (`/admin/estadisticas`) figuraban $345.000 (diferencia de $61.500 en la fecha 30/10/2026).
**Root Cause:**
En el cliente React de `/admin/agenda`, `totalSaldosRealizados` se computaba sumando dinámicamente sobre el array `visibleAppointments` filtrado en memoria del navegador. Si algún turno de estado `REALIZADO` pertenecía a otro operador o box, o si no estaba en la vista visible por paginación/filtro, el cálculo cliente difería de la verdad canónica calculada por la base de datos PostgreSQL en Estadísticas.
**Solución:**
En `/api/admin/turnos/senas-dia/route.js`, se incorporó el cómputo de `totalSaldosRealizados`, `totalRevenue` e `ingresoNeto` directamente desde la base de datos (con `prisma.turno.findMany` para la fecha consultada), replicando la lógica exacta de Estadísticas. La vista diaria de la Agenda ahora consume prioritariamente estos totales canónicos del backend cuando no hay filtros individuales de box/operador activos, garantizando 100% de coincidencia al centavo.
**Estado:** ✅ FIXED

## ERR-64: Fallo de Ejecución en Cron Diario de Backup a Google Drive por Permisos de Shell (04/11/2026)
**Síntoma:** Gonzalo reportó que los backups automáticos de la base de datos en Google Drive (`AgendaBackups/`) no se generaban desde el 26/10.
**Root Cause:**
Al auditar los logs del sistema en `/var/log/agenda_backup.log`, se constató que la tarea cron en `/etc/cron.d/agenda-backup` intentaba ejecutar `/srv/gonzalo-dep/scripts/daily_backup.sh` de forma directa sin invocar `/bin/bash` explícito y sin el bit de ejecución (`chmod +x`), arrojando:
`/bin/sh: 1: /srv/gonzalo-dep/scripts/daily_backup.sh: Permission denied`.
**Solución:**
1. Se otorgaron permisos ejecutables con `chmod +x /srv/gonzalo-dep/scripts/daily_backup.sh`.
2. Se actualizó la definición en `/etc/cron.d/agenda-backup` para ejecutar `/bin/bash /srv/gonzalo-dep/scripts/daily_backup.sh >> /var/log/agenda_backup.log 2>&1`.
3. Se disparó una ejecución de prueba inmediata, confirmando la compresión y subida exitosa de `agenda_db_20261104_181403.sql.gz` a Google Drive (`rclone ls gdrive:AgendaBackups/`).
**Estado:** ✅ FIXED

## ERR-65: Apertura Involuntaria del Selector de Semanas al Pulsar Cumpleaños en Móvil (04/11/2026)
**Síntoma:** Gonzalo Siri reportó en WhatsApp (`media_1793822467903_8545b5c5.png`): *"Aprieto para cargar fecha de cumpleaños y sale cantidad de semanas. Puedes verlo por favor"*.
**Root Cause:**
En la ficha del turno (`selectedTurno`), la fila de Cumpleaños tenía una altura reducida (~24px) y su texto `🎂 Cumpleaños` era un `<span>` estático sin interacción. Los selects de Día y Mes tenían `fontSize: 13px` y estaban comprimidos en el extremo derecho. A escasos píxeles por debajo se ubicaba el selector de ancho completo de `Frecuencia Estimada del Tratamiento (Semanas)`. Al tocar sobre "🎂 Cumpleaños" con el pulgar en un smartphone, la zona de contacto (~44px) no encontraba un elemento interactivo en la fila y WebKit disparaba el evento táctil en el control de formulario dominante inmediatamente inferior (el select de frecuencia), abriendo el selector de "Cada X semanas".
**Solución:**
1. Se envolvió el título `🎂 Cumpleaños` en un `<label htmlFor="clientBdayDaySelect">` con cursor pointer para que pulsar en cualquier parte del texto o de la fila enfoque y abra de inmediato el selector de Día.
2. Se ampliaron los selectores de Día y Mes a dimensiones estándar Apple HIG (`minHeight: 42px`, `fontSize: 16px`, `minWidth: 68px` y `78px`, `touch-action: manipulation`), eliminando auto-zooms de Safari.
3. Se implementó auto-guardado inmediato en la base de datos con notificación toast al elegir Día y Mes (`handleSaveClientObservaciones(false, { fechaNacimiento })`).
4. Se agregó una separación física y visual generosa (`marginTop: 1.25rem`, `paddingTop: 0.5rem`, borde superior divisor) y `fontSize: 16px` en el selector de Frecuencia Estimada, eliminando cualquier posibilidad de solapamiento o error de pulsación.
**Estado:** ✅ FIXED

## ERR-66: Crash en Directorio de Clientes por Variable viewNoticeModal No Declarada (05/11/2026)
**Síntoma:** Gonzalo Siri reportó en WhatsApp (`media_1793878095805_3f9f78f8.png`): Cartel rojo con *"⚠️ Ocurrió un error en el Panel: Can't find variable: viewNoticeModal"* al ingresar a `/admin/clientes`.
**Root Cause:**
Durante la integración del modal de visualización de avisos (`viewNoticeModal`), se agregaron los bloques JSX que lo renderizan y lo abren en las filas de notificaciones, pero se omitió la declaración `const [viewNoticeModal, setViewNoticeModal] = useState(null);` dentro del componente `ClientesPageContent`. Al montar la página, el motor de JavaScript de Safari/V8 arrojó `ReferenceError: Can't find variable: viewNoticeModal`.
**Solución:**
Se declaró explícitamente el hook de estado `const [viewNoticeModal, setViewNoticeModal] = useState(null);` en `src/app/admin/clientes/page.js`.
**Estado:** ✅ FIXED

## ERR-67: Omisión de Actualización de Email y Teléfono de Cliente Existente al Agendar Turno (05/11/2026)
**Síntoma:** Gonzalo Siri reportó en WhatsApp (`media_1793878108021_effab9f2.png`): *"En el sistema está cargado sin [punto]. Y es Con [punto: leandro.trips@gmail.com]. A mí no me deja modificar"*.
**Root Cause:**
En `src/app/api/admin/turnos/route.js` (POST de creación manual), cuando se seleccionaba un cliente preexistente (`clientRecord`) y el operador corregía o editaba en el modal su correo electrónico (`email`), su teléfono (`whatsapp`) o su DNI (`dni`), el endpoint asignaba el `clienteId` pero omitía actualizar dichos campos en la tabla `Cliente` de la base de datos PostgreSQL, persistiendo únicamente los turnos con los datos desactualizados del cliente.
**Solución:**
1. En `src/app/api/admin/turnos/route.js`, se añadió lógica de detección de cambios en `email`, `whatsapp` y `dni` que actualiza de inmediato el registro del cliente (`prisma.cliente.update`) al guardar el turno.
2. Se corrigió manualmente en la base de datos el correo de Leandro Piro a `leandro.trips@gmail.com`.
**Estado:** ✅ FIXED

## ERR-68: PrismaClientValidationError en Búsqueda de Último Turno en Autogestión por Argumento Inexistente 'activo' en Modelo Zona (05/11/2026)
**Síntoma:** Al consultar un cliente sin turnos activos en autogestión (`/api/clientes/consultar`), `ultimoTurnoData` retornaba `null` a pesar de que el cliente tenía turnos realizados o cancelados en los últimos 90 días, mostrando la tarjeta genérica anterior en lugar de la nueva tarjeta de repetición rápida de zonas.
**Root Cause:**
En `src/app/api/clientes/consultar/route.js`, al obtener las zonas del catálogo para actualizar los precios de las zonas normales, se ejecutaba `prisma.zona.findMany({ where: { activo: true } })`. El modelo `Zona` en Prisma no cuenta con la columna `activo` (esta pertenece a `Servicio` y `Box`). Prisma arrojaba `PrismaClientValidationError: Unknown argument activo. Available options are marked with ?`, el cual era capturado silenciosamente por el bloque `try/catch` de `ultimoTurno`, dejando `ultimoTurnoData = null`.
**Solución:**
Se eliminó el filtro inválido `where: { activo: true }` en `prisma.zona.findMany()`, obteniendo todas las zonas activas del catálogo limpiamente. Se recompiló el bundle y se desplegó en producción y staging, validando que `/api/clientes/consultar?email=lucianogomez4213@gmail.com` responde inmediatamente con `ultimoTurnoData` (`isWithin90Days: true`, `zonasTexto: "Brazos"`, `duracionMinutos: 30`, `valorTotal: 32000`, `valorSeña: 16000`).
**Estado:** ✅ FIXED

## ERR-69: Fallo de Build Turbopack por Error de Resolución en next/font/google al Eliminar .next en el VPS (05/11/2026)
**Síntoma:** Al compilar Next.js 16 con Turbopack en el VPS Debian/Ubuntu tras un clean de archivos, el build fallaba arrojando 60 errores del tipo: `Module not found: Can't resolve '@vercel/turbopack-next/internal/font/google/font' ... next/font/google queries have exactly one entry`.
**Root Cause:**
Next.js 16.2.9 con Turbopack intenta descargar y procesar binarios tipográficos en tiempo de compilación a través del helper interno `@vercel/turbopack-next/internal/font/google/font`. Si el cache local de `.next` no existe o hay fluctuaciones con el API de Google Fonts desde servidores remotos, el loader interno falla y aborta la compilación de forma fatal.
**Solución:**
1. Se desacopló la dependencia frágil de `next/font/google` en `src/app/layout.js`.
2. Se importaron las tipografías Montserrat e Inter mediante `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Montserrat:wght@400;500;600;700;800&display=swap');` estándar en `src/app/globals.css`.
3. Se definieron las variables CSS nativas `--font-montserrat`, `--font-inter`, `--font-title` y `--font-body` con fallbacks robustos.
4. En `scratch/deploy_full_safe.mjs`, se añadió `-e .next` a `git clean` para proteger el caché de compilación en el VPS.
**Commit:** `057ecdd`
**Estado:** ✅ FIXED


## ERR-70: Imágenes de Bienvenida Rotas en Configuración y No Enviadas a Clientes Nuevos (19/11/2026)
**Síntoma:** En `/admin/configuracion` las miniaturas de *Imagen 1: Dirección* e *Imagen 2: Indicaciones Previas* mostraban ícono de imagen rota; al agendar el primer turno a un cliente nuevo (ej. Luis Vanier), solo salía el mensaje de texto y no llegaban las imágenes por WhatsApp.
**Root Cause:**
1. `scratch/deploy_full_safe.mjs` ejecutaba `git clean -fd -e .env -e .wwebjs_auth -e .wwebjs_cache -e .next -e backups` sin excluir `public/uploads`, eliminando las imágenes subidas el 17/11 en cada despliegue (`[WhatsApp Media] Image file not found on disk`).
2. Next.js en producción (`next start`) no sirve archivos creados dinámicamente en `public/uploads/` después del `next build`, respondiendo `HTTP 404 Not Found` aunque el archivo existiera en disco.
3. `upload-image` no auto-guardaba las claves `wtsp_new_client_img_*` en PostgreSQL, perdiéndose la referencia si no se pulsaba "Guardar Configuración" al pie de la página.
**Solución:**
1. Creado `src/lib/uploads.js` para persistir archivos en `/srv/gonzalo-uploads` (fuera del repositorio git, inmune a deploys) con espejo en `public/uploads`.
2. Creada la ruta dinámica `src/app/api/uploads/[filename]/route.js` y rewrite `/uploads/:filename -> /api/uploads/:filename` en `next.config.mjs`.
3. Auto-guardado inmediato en `Configuracion` al subir (`upload-image/route.js`) o quitar (`configuracion/page.js`) imágenes.
4. Actualizado `sendWhatsAppMedia` (`src/lib/whatsapp.js`), protegido `public/uploads` en `deploy_full_safe.mjs`, fortalecido el relay `ia-gonzadep` (`/api/whatsapp/send`) con fallback `getNumberId`/`@lid`, y restauradas ambas imágenes oficiales en `/srv/gonzalo-uploads`.
**Estado:** ✅ FIXED

## ERR-71: Crash de Autogestión para Clientes con Turno Activo (`ReferenceError: clientData is not defined`) y Fallo de Case/Puntos en Emails (19/11/2026)
**Síntoma:** Clientes con turno activo (ej. Gastón Lanata `gaston.javier.lanata@gmail.com`, Ramiro Ramos) no podían entrar a autogestión (la pantalla crasheaba / recargaba `GET /?`), llevando al equipo a sospechar de los puntos en el correo electrónico. Además, 18 clientes con mayúsculas en su email en PostgreSQL no eran encontrados por `/api/clientes/consultar`.
**Root Cause:**
1. En `src/app/page.js` (líneas 260 y 986, introducido en D-171), se referenció `clientData?.permitirReprogramacionCorta` cuando el estado real se llama `existingClient`. Al ser `false` los dos primeros términos del `||`, JavaScript evaluaba `clientData` y lanzaba `ReferenceError: clientData is not defined`, crasheando el render de React.
2. En `/api/clientes/consultar`, la búsqueda en PostgreSQL usaba `{ email: { equals: email } }` sin `mode: 'insensitive'` ni normalización de puntos en cuentas Gmail.
3. En `/api/reservas/crear` línea 294, se usaba `nextDate` fuera de scope (`ReferenceError: nextDate is not defined`).
**Solución:**
1. Reemplazado `clientData` por `existingClient` en `src/app/page.js` (líneas 260 y 986).
2. Creado `src/lib/emailNormalize.js` (`findClientByEmail` y `emailsMatch`) con búsqueda case-insensitive y equivalencia canónica sin puntos para Gmail/Googlemail, aplicado en `/api/clientes/consultar`, `/api/reservas/crear`, `/api/reservas/reprogramar` y `/api/reservas/cancelar`.
3. Corregida declaración de `nextDateObj` en `/api/reservas/crear`.
**Estado:** ✅ FIXED


## ERR-72: Recibo Mostraba Importe Promedio Falso en Zonas `Otros` con Valor $0 (19/11/2026)
**Síntoma:** En el Recibo Nº 00000618 (Ezequiel Garcia), la línea `Otros: Tira (Bonificado), Nuca (Bonificado)` con valor `$0` mostraba `$20.333` en *Precio Unit.* y *Subtotal*.
**Root Cause:** En `src/app/api/admin/turnos/[id]/recibo/route.js` y `src/lib/email.js` (`sendReceiptEmail`), se evaluaba `z.precio || (turno.valorTotal / parsedZonas.length)`. Al ser `0` falsy en JavaScript, se disparaba el fallback promediando `$122.000 / 6 = $20.333,33`.
**Solución:** Se valida explícitamente `z.precio !== undefined && z.precio !== null && z.precio !== ''`, y cuando un ítem es `Otros` con importe `<= 0` se devuelve `precioUnitario: null, subtotal: null` para que el recibo (PDF/web y email) deje las celdas vacías sin devolver ningún importe falso.
**Estado:** ✅ FIXED

## ERR-73: Crash en Configuración de Agenda (`ReferenceError: Can't find variable: router`) (26/11/2026)
**Síntoma:** Al ingresar a `/admin/configuracion` desde iPhone/Safari (`media_1795699860402_0897e7cd.jpg`), la pantalla fallaba inmediatamente en el Error Boundary administrativo mostrando: *"Ocurrió un error en el Panel - Can't find variable: router"*.
**Root Cause:** Al separar Usuarios y Bloqueos a módulos propios (D-184), en `src/app/admin/configuracion/page.js` se agregaron llamadas `router.replace(...)`, `router.push(...)` y la dependencia `[router]` en `useEffect`, pero se omitió `import { useRouter } from 'next/navigation'` y `const router = useRouter()` dentro de `ConfiguracionPage()`. Al montarse el componente, React evaluaba `[router]` y arrojaba `ReferenceError`.
**Solución:** Se agregó `import { useRouter } from 'next/navigation';` y `const router = useRouter();` en `src/app/admin/configuracion/page.js`. Se auditó todo `src/` confirmando que ningún otro componente presentaba referencias faltantes a `router`. Compilado con Turbopack (49/49 rutas sin errores) y desplegado en Producción y Staging (D-189).
**Estado:** ✅ FIXED

## ERR-74: Crash al Agendar Turno desde Autogestión con Cupón (`ReferenceError: setCuponInput is not defined`) (26/11/2026)
**Síntoma:** Al pulsar `📅 Agendar` en `/admin/turnos-autogestion` sobre una solicitud que incluye cupón (ej. Luciano Gomez `[Cupón: LUCHI4313]`, `media_1795728138728_4ba43cb4.jpg` y `media_1795728157865_78ffa2b4.jpg`), `/admin/agenda` crasheaba inmediatamente mostrando *"Ocurrió un error en el Panel: ReferenceError: setCuponInput is not defined"*.
**Root Cause:** En `src/app/admin/agenda/page.js` (bloque `if (cuponCodigoParam)`), se habían dejado 4 bugs encadenados: 1) llamaba a `setCuponInput` en vez del setter real `setCuponCodeInput`; 2) llamaba a `setAppliedCupon`, inexistente en `agenda/page.js`; 3) enviaba `GET /api/cupones/validar?codigo=...` cuando esa ruta solo soporta `POST`; 4) como `/api/reservas/crear` ya incrementa `usosActuales` al enviar la solicitud, los cupones de 1 solo uso fallaban al volver a validarse por el endpoint público.
**Solución:** Se reemplazó `setCuponInput` por `setCuponCodeInput`, se eliminó `setAppliedCupon`, y se consulta `/api/admin/cupones` para recuperar el tipo (`PORCENTAJE` / `PESOS`) y valor del cupón incluso si ya consumió su uso en la solicitud, conservando `manualTotalOverride` y `manualSeñaOverride`. Además, se auditó todo `src/app/admin/` confirmando 0 setters faltantes restantes y se añadió auto-recuperación de `ChunkLoadError` en `src/app/admin/error.js` (D-190).
**Estado:** ✅ FIXED

## ERR-75: Desfasaje de Valor Neto en Estadísticas por `SALDO_A_FAVOR` (Matías Page), Arrastre de `dineroAFavor` en Turnos Nuevos, `Otros` Agrupados en Zonas Realizadas y Sin Scroll en Modales de Usuarios (26/11/2026)
**Síntoma:** 1) En Estadísticas, el Valor Neto sumó `$50.000` como seña nueva de Matías Sanchez Page cuando había usado su seña conservada (`SALDO_A_FAVOR`), difiriendo del Neto de la cabecera de Agenda. 2) Al agendar el turno de Page con ese saldo a favor, `Turno.dineroAFavor` quedó en `$50.000` en vez de `$0`. 3) En `Zonas realizadas`, las zonas extras (`Otros: Laterales, 1/2 Brazo`) aparecían juntas en una sola fila. 4) En `/admin/usuarios`, al abrir Nuevo Usuario o Editar Usuario en móvil, no funcionaba el scroll.
**Root Cause:** 1) `estadisticas/route.js` no excluía `señaEstado IN ('SALDO_A_FAVOR', 'CONSERVADA')` ni `dineroAFavor` en turnos futuros, a diferencia de `senas-dia/route.js`. 2) `POST /api/admin/turnos` copiaba `clientRecord.saldoAFavor` en `newTurno.dineroAFavor` incluso cuando se estaba consumiendo como `valorSeña`. 3) `getZonasRealizadasSummary` tomaba el string `Otros: Laterales, 1/2 Brazo` completo como una sola clave. 4) Las clases globales `.modal-overlay` y `.modal-content` usadas por `usuarios/page.js` (y `.modalOverlay`/`.modalCard` en `configuracion.module.css`) no existían en ningún archivo CSS del proyecto.
**Solución:** Unificado `isFreshSenaCash` y `getSessionCashCollected` en `estadisticas/route.js` con `senas-dia/route.js`; corregido `POST /api/admin/turnos` para dejar `newTurno.dineroAFavor = 0` al consumir crédito como seña y saneados en DB los 3 turnos afectados (Matías Page, Agustín Di Nubila, Ramiro Ramos); desdobladas las subzonas de `Otros:` en filas individuales en `getZonasRealizadasSummary`; y definidas reglas CSS responsivas con scroll táctil en `globals.css`, `configuracion.module.css` y `usuarios/page.js` (D-191).
**Estado:** ✅ FIXED

## ERR-76: Listado Vacío en Notificaciones "Va a avisar" por Contradicción `estado: 'ACTIVO'`, Pérdida de Desglose Efectivo/Transferencia al Filtrar Agenda y Salto de Scroll al Actualizar (26/11/2026)
**Síntoma:** 1) En `/admin/notificaciones`, la pestaña `Clientes "Va a avisar"` devolvía siempre `0` resultados pese a existir 16 clientes activos con esa etiqueta. 2) En `/admin/agenda`, al filtrar por Box o por Operador, desaparecía `($X efectivo + $Y transferencia)` y se mostraba `(saldos + señas)`. 3) Al presionar `🔄 Actualizar` o refrescar la agenda, el scroll volvía a bajar a la última posición en vez de quedarse arriba. 4) En `/admin/usuarios`, faltaba la opción `POR_HORA` y se mostraban campos cruzados de comisión para Operador y Recepción.
**Root Cause:** 1) En `src/app/api/admin/notificaciones/route.js` (bloque `va_a_avisar`), la consulta filtraba `where: { estado: 'ACTIVO' }` y luego la línea 86 ejecutaba `if (cl.estado === 'ACTIVO') continue;` (copia accidental de la guarda D-140 de Mantenimiento), eliminando el 100% de resultados. 2) En `agenda/page.js`, cuando `isFilteredView` era verdadero, `totalEfectivoDia` y `totalTransferenciaDia` se fijaban en `0`. 3) `sessionStorage['agenda_scroll_state']` y `savedScrollRef.current` no se limpiaban en `handleManualRefresh` ni en reload. 4) `usuarios/page.js` no condicionaba campos por `userForm.rol` ni incluía `POR_HORA`.
**Solución:** Eliminada la guarda errónea de `va_a_avisar` (conservándola en `mantenimiento`) y agregada recarga reactiva al cambiar filtros en `notificaciones/page.js`; calculado efectivo/transferencia también en vistas filtradas por Box/Operador en `agenda/page.js`; agregado `clearSavedAgendaScroll()` en `handleManualRefresh`, `resetAgendaScroll` y reload; y separados/renombrados los campos `Comisión por turno (operadores)` y `Comisión por captador` según rol en `usuarios/page.js` (D-192).
**Estado:** ✅ FIXED


## ERR-77: Zonas de Servicios Desactivados Visibles en Autogestión Solo en iPhone por Caché HTML de 1 Año + Cookie Admin en `/api/zonas` (27/11/2026)
**Síntoma:** Gonzalo/Luciano reportaron (`media_1795735967850_826fbf00.png`): *"lo que te paso Gonza que en autogestion se ven las zonas de los servicios desactivados, lo estuvimos revisando, y solo está pasando en iPhone, en android se ve bien"*.
**Root Cause:** Verificado en `/var/log/nginx/access.log` (`186.131.31.1` iPhone CriOS a las 22:02:59 UTC):
1. La ruta `/` se compilaba estáticamente (`○ /`), por lo que Next.js emitía `Cache-Control: s-maxage=31536000` (1 año) sin directiva `no-store`. En iPhone (Safari y Chrome iOS, ambos sobre WebKit), el navegador retenía el HTML/JS antiguo y nunca pedía `GET /`, ejecutando un bundle previo a D-182/D-188 que llamaba a `GET /api/zonas` sin `?autogestion=true` (con `Referer: https://agenda.depilacionparahombres.com/`).
2. En `src/app/api/zonas/route.js`, la condición `isAutogestion = searchParams.get('autogestion') === 'true' || !isAdmin` devolvía las 15 zonas (`6518` bytes, incluyendo MASAJES y FACIALES deshabilitados para autogestión) cada vez que el dispositivo tenía la cookie de sesión admin (como el iPhone de Gonzalo), mientras en Android sin sesión admin devolvía correctamente las 9 zonas filtradas (`4161` bytes).
**Solución:**
1. En `src/app/api/zonas/route.js`: invertido el comportamiento por defecto para filtrar siempre por `activo: true, habilitadoAutogestion: true`, devolviendo catálogo completo solo si `isAdmin && !explicitAutogestion && (explicitAdminCatalog || isRefererFromAdmin)` (con `Vary: Cookie, Referer` y headers `no-store`). Esto corrige de inmediato incluso a iPhones que aún tengan el HTML/JS cacheado viejo sin necesidad de borrar caché.
2. En `agenda/page.js`, `alta-turno/page.js` y `configuracion/page.js`: actualizado el fetch a `/api/zonas?admin=true` con `{ cache: 'no-store' }`.
3. En `src/app/layout.js` (`export const dynamic = 'force-dynamic'`) y `next.config.mjs` (`headers()` con `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0` en `/` y `/admin/:path*`): eliminado definitivamente el `s-maxage=31536000`.
4. En `src/app/page.js`: recarga automática de `/api/zonas?autogestion=true` ante `pageshow` (BFCache de iOS), `visibilitychange` y entrada al paso 2.
**Estado:** ✅ FIXED


## ERR-78: Imposibilidad de Cerrar la Ficha de Turno en iPhone tras Scrollear por `position: sticky` + Triple `backdrop-filter` + Modal Anidado en `.contentArea` (30/11/2026)
**Síntoma:** Gonzalo/Luciano reportaron con video grabado del iPhone (`media_1796043221913_427e444a.jpg`): *"Y a Gonza le sigue pasando en el iPhone que cuando está en una ficha de un turno no le deja cerrar la ficha, no sabemos porque pasa. Porque pasa esto?"*. En la imagen se observa la ficha de Franco Rojas scrolleada levemente debajo de la cabecera sticky, con el botón `×` inoperante.
**Root Cause:** Cuatro anomalías simultáneas del compositor WebKit de iOS:
1. **Desacople de Hit-Testing en `position: sticky` dentro de `overflow-y: auto`**: `.stickyModalHeader` (`position: sticky !important; top: 0`) vivía dentro de `.modalContent` (`overflow-y: auto; -webkit-overflow-scrolling: touch`). En iOS WebKit, apenas se scrollea el contenedor, la capa visual sticky queda arriba pero su área de impacto táctil (hit-test box) queda desplazada/oculta o absorbida por el contenido que pasa por debajo, inutilizando el botón `×`.
2. **Triple `backdrop-filter: blur(...)` anidado**: `.modalOverlay` (`blur(6px)`), `.glass-card` en `.modalContent` (`blur(16px)`) y `.stickyModalHeader` (`blur(12px)`) creaban 3 capas compositadas GPU anidadas que agravan el bug de hit-test en WebKit.
3. **Modal montado dentro de `.contentArea` (`overflow-y: auto`)**: Al no usar `createPortal(..., document.body)`, `.modalOverlay` heredaba el árbol de scroll de `.contentArea` (`layout.module.css`), provocando bloqueos de eventos táctiles tras abrir un `<select>` nativo o teclado en iPhone.
4. **Cierre dependiente solo de `onClick`**: Se habían perdido los handlers `onTouchStart`/`onTouchEnd` en el botón `×` y `✕ Cerrar Ficha`; en iOS Safari, si hay inercia de scroll o foco activo en un input/select, WebKit descarta el evento sintético `click`.
**Solución:**
1. En `src/app/admin/agenda/page.js`: renderizado del modal de detalle mediante `createPortal(..., document.body)`; reemplazo de `.stickyModalHeader` por estructura flex de 2 hermanos (`.fixedModalHeader` fijo fuera del scroll + `.modalScrollBody` único scrolleable); agregado de `triggerSafeCloseDetails` con `onTouchStart`/`onTouchEnd` (umbral `< 18px`, deduplicación 350ms, `document.activeElement?.blur()`) y `onClick` en la `×` superior y en `✕ Cerrar Ficha`.
2. En `src/app/admin/agenda/agenda.module.css`: creadas `.modalContentFlexShell`, `.fixedModalHeader` y `.modalScrollBody`; desactivado `backdrop-filter` en móvil sobre overlay y tarjeta; aumentado el despeje superior bajo la Dynamic Island (`calc(max(0.7rem, env(safe-area-inset-top, 0px)) + 4px)`); `touch-action: pan-y` exclusivo en `.modalScrollBody`.
**Estado:** ✅ FIXED


## ERR-79: Auto-Guardados Silenciosos sin Aviso al Salir y Pérdida / Sobrescritura Retroactiva de Potencias (`Observaciones del Operador` / `notasGonzalo`) (03/12/2026)
**Síntoma:** Luciano/Gonzalo reportaron (`media_1796337142026_5f63eed6.png`, `media_1796337201565_ac69e2df.jpg`): 1) Al modificar observaciones u otros campos en la ficha de un turno, el sistema guardaba automáticamente sin presionar el botón Guardar o al salir sin guardar no mostraba el aviso *"Tenés cambios sin guardar"*; 2) Varias potencias cargadas por Gonzalo con la nueva máquina (`L... F... E...`) desaparecieron y volvieron a mostrar potencias viejas (`120,40,5`, etc.) en los turnos actuales/futuros.
**Root Cause:** Comprobado forensemente en código + timestamps `updatedAt` de PostgreSQL + escaneo de los 31 backups nocturnos (`/srv/gonzalo-dep/backups/agenda_db_202611*.sql.gz` a `20261203`):
1. **Sobrescritura en cascada desde `📁 Ficha Cliente` (`agenda/page.js:7508`)**: La condición `if (checkHasUnsavedChanges() || tempClientFechaPrimerTurno || tempClientSesionesPrevias !== undefined)` era **siempre verdadera** (`0 !== undefined`). Con solo abrir un turno histórico (octubre/noviembre) y pulsar `📁 Ficha Cliente` sin editar nada, se ejecutaba silenciosamente `handleSaveClientObservaciones(true)`, enviando la `notasGonzalo` vieja de ese turno histórico a `PUT /api/admin/turnos/[id]` y sobrescribiendo todos los turnos posteriores + `Cliente.notasGonzalo` (confirmado al segundo exacto en `Federico Rodriguez`, `Diego Alvarez`, `Federico Variglia`, `David Acosta`, `Christian Zarate`, `Adolfo Bertotti`, `Gabriel Abiusi`, `Lisandro Bieri`, etc.; 18+ clientes tenían su potencia nueva intacta en backups previos y fueron revertidos al tocar turnos anteriores).
2. **Envío incondicional de `notasGonzalo` al guardar otros campos**: `handleSaveClientObservaciones`, `handleSaveEditTurno` (`agenda/page.js`) y `handleSaveNotes` (`clientes/page.js`) enviaban siempre `notasGonzalo` aunque el usuario solo modificara Frecuencia, Cumpleaños, Observaciones Generales o Datos del Cliente; y ni `PUT /api/admin/turnos/[id]` ni `PUT /api/admin/clientes/[id]` verificaban si el valor realmente había cambiado antes de cascadear.
3. **Auto-guardados silenciosos múltiples**: `onBlur` en las 3 textareas (que además disparaba en carrera contra `onClick` de `💾 Guardar Notas Operador` en iPhone Safari y tragaba errores/`401` por `silent = true`), `onBlur` en Efectivo/Transferencia y Dinero a Favor, `onChange` en Cumpleaños, `handleCloseDetailsModal`, `handleScheduleNextTurn` y `handleReprogramarTurno`.
4. **Corrupción vía `localStorage` (`draft_notas_${id}`) y `useEffect([selectedTurno])`**: `draft_notas_${id}` escribía la nota de BD al solo abrir la ficha y luego resucitaba valores viejos sobre cambios nuevos hechos desde otro dispositivo; `useEffect([selectedTurno])` reseteaba textareas sin guardar ante cualquier toggle inline; y abrir una tarjeta usaba la caché en memoria de `appointments` sin refrescar desde BD.
5. **Falso positivo de dirty en `Fecha 1° Turno` + bug `SyntheticEvent`**: Cuando `cliente.fechaPrimerTurno` era `null`, se precargaba `earliestDate` y `checkHasUnsavedChanges()` lo comparaba contra `""` dando siempre `true`; además `onClick={handleSaveClientObservaciones}` en `Guardar Frecuencia` pasaba el `SyntheticEvent` como `silent = true`.
**Solución:**
1. Eliminados el 100% de auto-guardados silenciosos en `src/app/admin/agenda/page.js` (quitados todos los `onBlur` de guardado, auto-guardado de Cumpleaños, cierre, Ficha Cliente, Siguiente Turno, Reprogramar y actualización de estado); añadidos botones explícitos `💾 Guardar Observaciones`, `💾 Guardar Notas Operador`, `💾 Guardar Comentarios del Turno`, `💾 Guardar Desglose`, `💾 Guardar Monto a Favor`, `💾 Guardar Frecuencia`, `💾 Guardar Fecha y Sesiones` y `💾 Guardar Comisión` con estados `⏳ Guardando...`.
2. Creado `handleSaveNotasOperador` dedicado (envía solo `notasGonzalo` a `PUT /api/admin/turnos/[id]`, actualiza estado y lista local tras `200 OK`, muestra errores explícitos y re-auth en `401`). `handleSaveClientObservaciones` ya nunca envía `notasGonzalo`; `handleSaveEditTurno` y `handleSaveNotes` (`clientes/page.js`) envían `notasGonzalo` únicamente si cambió respecto al valor cargado.
3. Doble guarda en servidor (`src/app/api/admin/turnos/[id]/route.js` y `src/app/api/admin/clientes/[id]/route.js`): solo actualiza y propaga `notasGonzalo` si `(newNotas || '').trim() !== (prevNotas || '').trim()`.
4. Implementado `requestWithUnsavedGuard` + modal portaleado `⚠️ Tenés cambios sin guardar` (`zIndex: 10050`, iOS-safe) con lista exacta de secciones modificadas y 3 opciones (`💾 Guardar y continuar`, `🗑️ Descartar cambios y salir`, `Volver a la ficha`) en Agenda y Clientes.
5. Agregados `openTurnoDetails` (recarga fresca desde `GET /api/admin/turnos/[id]`), `initializedTurnoIdRef` (sin pisar textareas ante cambios inline) y `draft_notas_` v2 `{ value, baseValue }` guardado solo cuando hay edición local real (D-199).
6. **Restauración masiva autorizada en Producción (04/12/2026)**: Previo respaldo completo (`agenda_db_pre_restore_potencias_20261204_183919.sql` y `agenda_db_pre_restore_potencias_batch2_20261204_225907.sql`), se restauraron atómicamente todas las potencias rescatables desde backups nocturnos e intermedios diurnos (`pre_deploy_*.sql`): **Tanda 1** (`51/51 UPDATE 1`: 17 fichas + 34 turnos) y **Tanda 2** (`19/19 UPDATE 1`: 5 fichas + 14 turnos de *Martin Koncke, Facundo Berot, Carlos Mariano Lombardi, Federico Basavilbaso, Andres Val Mendez, Michel De Caro* y sesiones históricas de nov de *Cristian Lopez, Valery Kirakosyan, Xavier Sanchez y Alessandro Cafferata*), sin alterar ningún otro campo ni pisar potencias nuevas de diciembre.
**Estado:** ✅ FIXED


## ERR-80: Falso "ENVIADO" en WhatsApp de Cancelación y Falso "Desconectado" al Reenviar durante micro-reconexión de Chromium (2026-12-14)
**Síntoma:** Al cancelar el turno de *Tomas Hipperdinger* (`10:20:27 AM`), salió el email pero el WhatsApp de cancelación nunca llegó al cliente aunque `Notificacion` registró `ENVIADO`. Al intentar reenviar 2 minutos después (`10:22:19 AM`), la Agenda mostró *"Servicio de WhatsApp Desconectado (Vincula el QR en Notificaciones)"* aunque la sesión nunca perdió autenticación y a las `10:22:43 AM` ya estaba `CONNECTED`.
**Root Cause:** En `ia-gonzadep/src/lib/whatsapp.js`, `sendWhatsAppMessage()` no validaba `client.getState()` antes de enviar: aceptó el mensaje sobre un socket en estado `OPENING` (`ack: 0`) y 100s después (`10:22:18`) el watchdog reinició Chromium por 3 fallos consecutivos borrando el mensaje sin sincronizar. Durante los ~22s de reinicio (`INITIALIZING`), el modal `Reenviar` y `SidebarNav` mostraban cualquier estado `!== 'CONNECTED'` como *"Desconectado (Vincula el QR)"*, y el modal tampoco incluía la opción de reenviar `CANCELADO`.
**Solución:** Verificación real de `client.getState()` + espera ante `INITIALIZING`/`OPENING` en `ia-gonzadep/src/lib/whatsapp.js` (y tolerancia de 4 ticks en watchdog), reintento automático en `gonzalo-dep/src/lib/whatsapp.js`, estado `🟡 Reconectando automáticamente...` + auto-polling cada 3s en modal/sidebar, y opción `❌ Turno Cancelado` en `enviar-aviso/route.js` + `agenda/page.js` + `clientes/page.js` (`D-206`).
**Estado:** ✅ FIXED



## ERR-81: Faltante de \$14.000 en Neto del Día / Estadísticas para *Diego Claure* (`09/12`) + Impresión Horizontal Partida en 2 Páginas (2026-12-15)
**Síntoma:**
1. El `09/12/2026`, *Diego Claure* abonó su saldo (`\$36.000`) + la seña de su próximo turno `20/01/2027` (`\$14.000`, etiquetado `Siguiente Turno`), pero tanto el Neto del día como el Informe de Ganancia Neta mostraban `\$36.000` y `"Realizado (Sin sig. turno)"`.
2. Al imprimir horizontalmente el Excel de Estadísticas (`INFORME DE GANANCIA NETA`), las columnas finales (`Zonas`, `Operador` y `TOTAL`) quedaban cortadas en una segunda página a la derecha.
**Root Cause:**
1. En backups (`agenda_db_20261203` vs `agenda_db_20261204`), *Diego Claure* tenía `saldoAFavor = 0` hasta el `03/12 23:48:46`, cuando al restaurar notas en su turno histórico bonificado del `07/10` (`valorTotal: 0`, `valorSeña: 14000`), `PUT /api/admin/turnos/[id]` ejecutó incondicionalmente `señaExcedente = 14000 -> Cliente.saldoAFavor = 14000`. Luego el `09/12`, al agendar `20/01/2027`, `POST /api/admin/turnos` consumió ese saldo fantasma y marcó `señaEstado = 'SALDO_A_FAVOR'`, por lo que `senas-dia` y `estadisticas` excluyeron los `\$14.000`.
2. `src/app/api/admin/estadisticas/exportar-excel/route.js` no incluía `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>`, `<pageMargins>` ni `<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>`, y sumaba ancho de 179 caracteres sin ajuste a página.
**Solución:**
1. `src/app/api/admin/turnos/[id]/route.js`: restringida la asignación de `señaExcedente -> Cliente.saldoAFavor` a cambios reales de precio/seña o paso a `REALIZADO` sin turnos posteriores existentes.
2. `src/app/api/admin/turnos/route.js` + `src/app/admin/agenda/page.js`: soporte `ignoreSaldoAFavor` (`señaEstado = 'NUEVA'`) con botón visible `"Cobró seña nueva hoy"` al usar saldo/seña guardada.
3. `src/app/api/admin/estadisticas/exportar-excel/route.js`: agregada configuración OOXML A4 horizontal + `fitToWidth="1"` (`fitToPage="1"`), `wrapText="1"` con alto dinámico y anchos compactados.
4. En `agenda_db`: limpiado `señaEstado` de `59eac170` (`20/01/2027`) a `NULL` y vinculado en `ead1772d.senasCobradasIds` (`D-208`).
**Estado:** ✅ FIXED



## ERR-82: Modal *"Cancelar Turno (Conservar / Retener Seña)"* y Sub-Modales Quedaban Detrás de la Ficha Abierta (`agenda/page.js`, 2026-12-15)
**Síntoma:** Al pulsar `❌ Cancelar` dentro de la ficha abierta de un turno (*Luca Asernitzky* `11/12`), no se veía la ventana de *"Conservar Seña / Retener Seña"* y recién aparecía al cerrar la ficha (`media_1797334411986_0c03a9c7.jpg`).
**Root Cause:** Desde `D-196`, la ficha (`isDetailsOpen`) se renderiza vía `createPortal(..., document.body)`, pero `cancelModalTurno` (y `resendEmailModalTurno`, `resendWppModalTurno`, `isNewOpen`, `isBlockModalOpen`, `toast`, `autogestionAlert`, `showReauthModal`) seguían dentro de `.contentArea` (stacking context inferior) y además `agenda.module.css` (`@media (max-width: 600px)`) forzaba `.modalOverlay { z-index: 2000 !important; }`, pisando los `zIndex: 10000` inline.
**Solución:** Todos los modales secundarios y toasts/alertas de `src/app/admin/agenda/page.js` pasaron a `createPortal(..., document.body)` y se removió `!important` de `.modalOverlay` `z-index: 2000` en `src/app/admin/agenda/agenda.module.css` (`D-209`).
**Estado:** ✅ FIXED



## ERR-83: Saldo a Favor Sobrescribía la Seña del Siguiente Turno y Cierre de Ficha de Cliente Mostraba Módulo Clientes en Lugar de Agenda (2026-12-15)
**Síntoma:**
1. En *Adrian Rasgido* (`\$22.500` de seña en turno de `\$15.000` -> `\$7.500` a favor), al agendar el siguiente turno el sistema reemplazaba la seña calculada por `\$7.500` en lugar de sumárselo a la seña del nuevo turno (`media_1797336196677_4bf0fae6.png`).
2. Al abrir la ficha de un cliente desde Agenda y cerrarla (`×`), llevaba/mostraba el módulo Clientes en vez de volver a Agenda (`media_1797336217040_bbdf316c.png`).
**Root Cause:**
1. `agenda/page.js` (`4004` y `9234`) fijaba `manualSeñaOverride: saldoAFavor` al detectar `saldoAFavor > 0`, bloqueando el cálculo automático de seña de las zonas; además `senas-dia` y `estadisticas` excluían el 100% de cualquier turno con `señaEstado = 'SALDO_A_FAVOR'` sin descontar solo el crédito aplicado.
2. `executeCloseProfile()` en `clientes/page.js` ejecutaba `setIsProfileOpen(false)` antes de redirigir (mostrando el listado de Clientes) y dependía únicamente de query params sin respaldo en `sessionStorage` ante recargas o navegaciones intermedias.
**Solución:** Implementada suma `calculatedAutoSeña + saldoAFavor` (sin pisar `manualSeñaOverride`) para excedentes no cancelados, helper compartido `src/lib/senaCalculations.js` (`getFreshSenaCashAmount`) para contar exactamente la diferencia fresca en Neto/Estadísticas, y respaldo `clientes_return_agenda` + redirección directa en `executeCloseProfile()` sin desmontaje previo (`D-211`).
**Estado:** ✅ FIXED

## ERR-85: `ReferenceError: coreDetails is not defined` al crear próximo turno / alta manual (`POST /api/admin/turnos`) (21/12/2026)
**Síntoma:** Al agendar próximo turno o alta manual, el servidor devolvía `500 Error interno` y en PM2 figuraba `ReferenceError: coreDetails is not defined`.
**Root Cause:** En `D-216` (`src/app/api/admin/turnos/route.js` línea 471), `coreDetails?.valorTotal` se referenció fuera del bloque `else` donde `const coreDetails` estaba declarado.
**Solución:** Reemplazado por `Math.max(0, Number(finalValorTotal || 0))`, ya que `finalValorTotal` siempre está calculado en ambas ramas.
**Estado:** ✅ FIXED

## ERR-86: `Siguiente Turno` heredaba `TRANSFERENCIA` tras cambiar a `EFECTIVO` y guardar desde el modal (22/12/2026)
**Síntoma:** Al cambiar el método de pago de un turno a `EFECTIVO` y pulsar **Siguiente Turno** (guardando desde el aviso de cambios sin guardar), el nuevo turno seguía precargándose como `TRANSFERENCIA`.
**Root Cause:** `handleScheduleNextTurn` pasaba el objeto `turno` (closure anterior al `setSelectedTurno`) a `executeScheduleNextTurn`, por lo que `turno.metodoPago` seguía valiendo `'TRANSFERENCIA'`.
**Solución:** Pasar `didSave ? (tempMetodoPago || turno.metodoPago) : turno.metodoPago` como tercer argumento `useSavedMetodoPago` a `executeScheduleNextTurn` en `src/app/admin/agenda/page.js`.
**Estado:** ✅ FIXED

## ERR-87: `ReferenceError: session is not defined` en descuento puntual + fila `Bajas: va a avisar` faltante en Estadísticas + contraste título Observaciones (22/12/2026)
**Síntoma:** 1) Aplicar descuento puntual en un turno tiraba `500 Error interno`; 2) En Estadísticas → Consolidado Mensual, `Total bajas` (`27`) no coincidía con la suma visible (`1 + 11 + 4 = 16`); 3) Título `Observaciones Generales del Cliente` poco visible.
**Root Cause:** 1) `PUT /api/admin/turnos/[id]` usaba `session.rol` en lugar de `sessionUser.rol`; 2) `estadisticas/page.js` omitía renderizar `resumen.bajasVaAAvisar` (`11`) que sí sumaba en `totalBajas`; 3) faltaba color de contraste en `detailLabel`.
**Solución:** 1) `sessionUser.rol` en `turnos/[id]/route.js`; 2) fila `Bajas: va a avisar (sin siguiente turno)` agregada en `estadisticas/page.js`; 3) título en `#15803d` bold en `agenda/page.js`.
**Estado:** ✅ FIXED

## ERR-88: `getUpdatedTurnoPrices` pisaba `valorTotal` con descuento individual al catálogo (22/12/2026)
**Síntoma:** Al aplicar descuento puntual (ej. `100%` sobre `\$92.000`), la ficha mostraba `Descuento individual (100%): -\$92.000` pero arriba `VALOR TOTAL (A COBRAR)` y `Total final` seguían mostrando `\$92.000`.
**Root Cause:** `getUpdatedTurnoPrices(turno)` en `src/app/admin/agenda/page.js` solo preservaba `turno.valorTotal` para estados históricos (`REALIZADO`/`CANCELADO`/`NO_ASISTIO`), recalculando desde el catálogo de zonas para turnos `SEÑADO` e ignorando `descuentoIndividualMonto`.
**Solución:** Preservar `Number(turno.valorTotal || 0)` y `valorOriginal = precioLista` también cuando `descuentoIndividualPorcentaje > 0` o `descuentoIndividualMonto > 0`.
**Estado:** ✅ FIXED

## ERR-89: `turnoPriceSync.js` sobrescribía `valorTotal` con descuento individual + caja duplicada en `agenda/page.js` (23/12/2026)
**Síntoma:** Tras aplicar 35% de descuento puntual (`$59.800` sobre `$92.000`) en Pablo Dominguez, al recargar `valorTotal` volvió a `$96.000` en BD y el desglose aparecía duplicado en el modal.
**Root Cause:** `syncActiveFutureTurnosPrices` (`src/lib/turnoPriceSync.js`) recalculaba `newValorTotal` desde el catálogo sin aplicar `descuentoIndividualPorcentaje`/`descuentoIndividualMonto`, sobrescribiendo el monto descontado en PostgreSQL. Además, un reemplazo previo había duplicado el bloque de desglose en `src/app/admin/agenda/page.js`.
**Solución:** Aplicado `descuentoIndividualPorcentaje`/`descuentoIndividualMonto` en `turnoPriceSync.js`, eliminada la copia duplicada en `agenda/page.js`, y restaurado el turno `1d5f0a92-7c12-4809-b2e2-081e18d56ce7` de Pablo Dominguez a `$59.800`.
**Estado:** ✅ FIXED
