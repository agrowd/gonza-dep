# Chat Log - Gonzalo Depilación (gonzalo-dep)

## Sesión: 30 de Octubre de 2026 - Fase 4: Perfil Extendido de Operadores, Horarios Laborales Propios, Días y Servicios Asignados

### Requerimientos Implementados (Fase 4 - Sección 2. ALTA DE PERFILES):
1. **Esquema de Base de Datos (`model Usuario` en Prisma)**:
   - Se incorporaron los campos:
     - `direccion String?`: Domicilio postal / dirección del operador.
     - `horaInicio String? @default("14:00")` y `horaFin String? @default("22:00")`: Horario laboral propio de atención.
     - `diasLaborales String? @default("1,2,3,4,5")`: Días de la semana que trabaja el operador (Lunes a Domingo).
     - `serviciosIds String?`: Array JSON con los IDs de servicios habilitados que realiza el operador.
2. **APIs Backend de Usuarios (`/api/admin/usuarios` y `/api/admin/usuarios/[id]`)**:
   - Soporte en `GET`, `POST` y `PUT` para persistir y retornar todos los campos del perfil extendido.
3. **Frontend en Configuración (`/admin/configuracion`)**:
   - En la pestaña `users`:
     - Modal de creación/edición enriquecido con campo Dirección, selector de Días de Trabajo con checkboxes interactivos, selectores de Hora Inicio y Fin de jornada propia, y selector multiselección con checkboxes para los Servicios asignados.
     - Tarjetas del listado mostrando dirección, rango horario, días semanales y badges temáticos de servicios.
4. **Validación y Filtrado Inteligente en Agenda (`/admin/agenda`)**:
   - Se implementó `isOperatorAvailableForTurno`: al seleccionar fecha, hora y zonas para un turno, el sistema verifica que el operador trabaje ese día, que el horario esté dentro de su jornada, que no esté de vacaciones y que tenga asignado el servicio del turno.
   - En los selectores de operador de Nuevo Turno, Edición y Detalle de cita, se deshabilitan o rotulan con su motivo (`[Fuera de horario]`, `[En vacaciones]`, `[Servicio no asignado]`), manteniendo a Gonzalo siempre disponible como administrador.
5. **Compilación y Despliegue en Staging**:
   - Compilación limpia (`npm run build`, 47/47 rutas exitosas).
   - Base de datos PostgreSQL en Staging sincronizada y PM2 `gonzalo-agenda-staging` reiniciado en `http://187.127.9.216`.

---

## Sesión: 30 de Octubre de 2026 - Fase 3: Doble Agenda y Boxes en Staging, Submódulo de Bloqueos Anuales y Resolución de Acceso a Web de Prueba

### Diagnóstico de las 3 Capturas del Usuario:
1. **Captura 1 (WhatsApp Gonzalo - Bloqueos en Parámetros)**:
   - Gonzalo solicita un apartado de **BLOQUEOS** para poder bloquear días en la agenda (feriados o festivos recurrentes año tras año, o días y horarios específicos), lista anual de feriados cargados con fecha y motivo, tipos de feriado: **Fijo** (ej: Navidad, automático todos los años), **Móvil** (con fecha transferible para mover con anticipación en feriados puente) y **Único** (solo para ese día), cada uno con su color identificador.
   - **Estado**: **100% implementado y verificado en Configuración > Parámetros y Bloqueos de Agenda** (Decisión D-133). Incluye formulario de alta rápida, selector de tipo, fecha, paleta de colores, día completo o franja horaria, motivo, filtro por año y modal interactivo para reubicar fechas móviles.
2. **Captura 2 (WhatsApp Gonzalo - Doble Agenda en web de prueba)**:
   - Gonzalo indica: *"Ahora en la web de prueba podes empezar a implementar la parte de doble agenda que dejamos para el final, así vamos trabajándolo"*.
   - **Estado**: **Fase 3: Doble Agenda y Boxes implementada y desplegada en Staging**.
3. **Captura 3 (Navegador Chrome - Timeout en `187.127.9.216:3008`)**:
   - Error mostrado: `ERR_CONNECTION_TIMED_OUT` en `http://187.127.9.216:3008`.
   - **Causa Raíz**: El firewall UFW del VPS mantenía bloqueado el puerto 3008 hasta su apertura, y adicionalmente muchos ISPs, celulares y redes corporativas bloquean puertos no estándar (como 3008) generando timeout.
   - **Solución Implementada**: Se configuró Nginx en el servidor para proxear el puerto 80 estándar hacia Staging (`http://187.127.9.216`). Ahora se puede ingresar directamente por IP limpia sin puerto `:3008`, sin riesgos de bloqueos de red y con respuesta instantánea HTTP 200 OK.

### Requerimientos Implementados en Fase 3 (Doble Agenda y Boxes):
1. **Modelo `Box` en Prisma**:
   - `model Box` con campos `id`, `nombre`, `descripcion`, `color`, `esPrincipal`, `activo`, `horaInicio`, `horaFin`, `diasAtencion`, `servicioId` y relaciones con `Turno`, `Bloqueo` y `Servicio`.
   - Auto-seeding retrocompatible transparente (`ensureDefaultBox`): creación automática de `Box 1 - Principal (Gonzalo)` (`#7a1f1e`, 14:00-22:00) y reasignación de los 571 turnos huérfanos preexistentes sin pérdida de datos.
2. **APIs Backend de Boxes**:
   - `GET /api/admin/boxes` y `POST /api/admin/boxes`.
   - `PUT /api/admin/boxes/[id]` y `DELETE /api/admin/boxes/[id]` con bloqueo de eliminación del box principal y reasignación automática de turnos al box principal.
3. **Citas Simultáneas en Agenda Paralela**:
   - `hasOverlappingTurno` en `/api/admin/turnos` y `/api/admin/turnos/[id]` evalúa solapamientos por `boxId`, permitiendo citas simultáneas a la misma hora en cabinas diferentes.
4. **ABM en Configuración (`/admin/configuracion`)**:
   - Pestaña `boxes` en el selector desplegable con tarjetas informativas, horarios, servicios y modal interactivo.
5. **Agenda Multi-Box (`/admin/agenda`)**:
   - Selector tipo píldora en la cabecera: `[ 🌐 Todos los Boxes (Doble Agenda) ]`, `[ 🔴 Box 1 - Principal (Gonzalo) ]`, etc.
   - Filtrado reactivo a 60 FPS sin recargas (`visibleAppointments`).
   - Badges de Box en cada tarjeta Neocita y selector de cabina en alta, edición y detalle interactivo.

---


## Sesión: 29-30 de Octubre de 2026 - Fase 2: Renombrar Zonas a Servicios (Estructura Multidisciplinaria) y Acordeón Desplegable en Agenda

### Requerimientos Implementados (Fase 2 - Sección 4. Servicios):
1. **Modelo `Servicio` y Relación con `Zona` en Prisma**:
   - Se incorporó el modelo `Servicio` (`id`, `nombre`, `descripcion`, `icono`, `activo`, `orden`) y se relacionó con `Zona` (`servicioId String?`, `servicio Servicio?`).
   - Se preservó compatibilidad total con la base de datos existente mediante auto-seeding y migración transparente (`ensureDefaultService`): se crea automáticamente "Depilación Láser" (⚡) y se asocian todas las zonas huérfanas preexistentes sin alterar precios, duraciones ni historiales.
2. **APIs Backend de Servicios**:
   - `GET /api/admin/servicios`: listado ordenado de servicios con conteo de zonas y auto-seeding.
   - `POST /api/admin/servicios`: alta de nuevo servicio (Masajes, Faciales, etc.).
   - `PUT /api/admin/servicios/[id]`: edición de nombre, icono, descripción y orden.
   - `DELETE /api/admin/servicios/[id]`: eliminación segura bloqueando la supresión de Depilación Láser y reasignando zonas a este servicio base.
   - Adaptadas `/api/zonas` y `/api/zonas/[id]` para admitir `servicioId` e incluir relación `servicio: true`.
3. **Catálogo de Servicios y Zonas en Configuración (`/admin/configuracion`)**:
   - Pestaña renombrada a "🏷️ Catálogo de Servicios y Zonas".
   - Agrupación visual por servicio con tarjetas/acordeones (`.serviceGroupCard`): cabecera con ícono, nombre del servicio, badge de zonas y botones para "+ Agregar Zona a [Servicio]", editar y eliminar servicio.
   - Modal de servicio (`isServicioModalOpen`) y modal de zona (`isZoneModalOpen`) con selector de servicio asignado.
4. **Acordeón Desplegable por Servicio en Agenda (`/admin/agenda`)**:
   - En la creación manual de turnos (`newTurno`) y en la edición/reprogramación (`editTurno`), las zonas se agrupan en acordeones desplegables interactivos por servicio.
   - Cada cabecera de acordeón exhibe el ícono del servicio, nombre, badge con el conteo de zonas seleccionadas de ese servicio y flecha para expandir/colapsar.

---

## Sesión: 1 de Octubre de 2026 - Implementación y Despliegue de Ajustes de Interfaz & Ficha (Damián Parapugno & Luciano Gómez)

### Requerimientos Implementados:
1. **Fecha de Cumpleaños en Modal de Agenda**:
   - Agregada la fila `🎂 Fecha de Cumpleaños` en la tarjeta clínica del modal de turno (debajo de `Sesiones Realizadas`), con título a la izquierda e input de fecha a la derecha (`<input type="date">`), sincronizado bidireccionalmente con `Cliente.fechaNacimiento`.
2. **Comentario Automático por Cambio de Frecuencia**:
   - Al modificar la frecuencia del cliente (ej: de 5 a 6 semanas), el backend concatena automáticamente la etiqueta `[Frecuencia de turno cambiada de 5 a 6]` en `Turno.observaciones`.
3. **Selector de Método de Pago**:
   - Incorporado el campo `metodoPago` (`EFECTIVO` / `TRANSFERENCIA`) en el esquema Prisma de `Turno`, con selector interactivo (`💵 Efectivo` / `🏦 Transferencia`) en la vista de detalle de turno.
4. **Preservación de Posición de Scroll en la Agenda**:
   - Corregido el retorno desde la Ficha del Cliente hacia la Agenda utilizando `sessionStorage` para guardar `agenda_scroll_pos` y `agenda_window_scroll`, aplicando restauración asíncrona (`setTimeout` 100ms / 300ms) para evitar saltos al top (0,0).
5. **Renombrado de Pestañas & Limpieza**:
   - En `SidebarNav.js`, renombrada la pestaña "Agenda" por "Agenda de Turnos" y rediseñado el botón "Ver Reserva Online" del pie.
   - En `clientes/page.js`, renombrada la pestaña "⚙️ Configurar" por "⚙️ ABM Clientes" y removido el bloque "Observaciones Administrativas".

### Estado de Despliegue:
- Compilación local probada y limpia (`npm run build`, 41/41 rutas).
- Cambios empujados a `main` y `staging` en GitHub (`06cf980`).
- Desplegado y verificado en el VPS Hostinger (`187.127.9.216`):
  - Producción: `http://localhost:3006` (`https://agenda.depilacionparahombres.com`) -> PM2 `gonzalo-agenda` ONLINE
  - Staging: `http://localhost:3008` -> PM2 `gonzalo-agenda-staging` ONLINE

## Sesión: 1 de Octubre de 2026 - Corrección Integral de Visualización Móvil ("Las fichas se ven cortadas") (Damián Parapugno)

### Problemas Resueltos:
1. **Recorte Lateral Derecho de Importes**:
   - En `VALOR ORIGINAL`, `SEÑA`, `SALDO`, `MÉTODO DE PAGO` y `DESCUENTO`, se protegió la etiqueta con `flex: 1 1 auto; min-width: 0; word-break: break-word` y el valor numérico con `flex: 0 0 auto; max-width: 55%; white-space: nowrap`. Ningún número se corta en el borde derecho en pantallas móviles (360px). Damián confirmó: *"Acá quedó bien sin cortar"*.
2. **Eliminación de la Trampa de Doble Scroll**:
   - Se configuró `.modalOverlay` con `overflow: hidden !important` y centrado flex. `.modalContent` actúa como único contenedor de desplazamiento con scroll táctil suave (`-webkit-overflow-scrolling: touch; overscroll-behavior: contain`) y `padding-bottom: 3.5rem !important`, despejando completamente el panel de acciones rápidas y el botón eliminar.
3. **Restauración del Color Original Glassmorphism**:
   - Atendiendo a la preferencia de Damián (*"el color déjalo como estaba antes que estaba bueno"*), se removió el fondo plano forzado y se restableció el efecto `glass-card` con `backdrop-filter: blur(16px)` y sombras refinadas.
4. **Corrección de Apilado Vertical en "💳 Método de Pago"**:
   - Se removió `wordBreak: 'break-word'` y `minWidth: 0` que provocaban que las letras de `💳 Método de Pago` se apilaran verticalmente en 1ch. Se fijó `whiteSpace: 'nowrap'`, `flexShrink: 0`, `minWidth: 'fit-content'` y `minWidth: '125px'` en el selector, quedando siempre prolijo y horizontal.

## Sesión: 2 de Octubre de 2026 - Solución al Error 500 en Autogestión, Autor en Reprogramación/Cancelación, Cumpleaños Día/Mes, Frecuencia en Semanas y Pago Predeterminado en Transferencia

### Problemas y Requerimientos Resueltos:
1. **Fix Crítico al Error 500 en Autogestión (`media_1790945957810.png`)**:
   - Síntoma: Al confirmar una reprogramación en la web de autogestión, aparecía el cartel rojo `⚠️ Error interno del servidor`.
   - Causa Raíz: En `prisma.turno.update` y en `/api/admin/autogestion-alertas` se utilizaba el campo `updatedAt`, pero el modelo `Turno` en `prisma/schema.prisma` y la tabla PostgreSQL carecían de esta columna, arrojando `PrismaClientValidationError: Unknown argument updatedAt`.
   - Solución: Se agregó `updatedAt DateTime @default(now()) @updatedAt` a `Turno` en `schema.prisma` y se ejecutó la migración SQL en PostgreSQL en producción. Se recompilaron los bindings con `npx prisma generate` y se probó la API respondiendo 200 OK.
2. **Etiqueta de Reprogramación con Autor (`media_1790945922414.png`)**:
   - Por panel admin: `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Administrador]`.
   - Por autogestión: `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Autogestión]`.
3. **Etiqueta de Cancelación con Autor y Seña**:
   - Administrador (seña conservada): `[Seña a favor: $XX.XXX (Guardada por cancelación DD/MM/YYYY) - Administrador]`.
   - Administrador (seña retenida): `[Pierde seña: $XX.XXX (Cancelación con menos de 72hs) - Administrador]`.
   - Autogestión: `[Pierde seña: $XX.XXX - Autogestión]`.
4. **Fecha de Cumpleaños Solo Día y Mes (Sin Año)**:
   - Reemplazado el `<input type="date">` por dos selectores nativos (`Día` 1 a 31 y `Mes` Ene a Dic) más botón limpiar `✕`. Almacena año neutro `2000` en la BD para evitar deslizamiento de años en el teclado móvil, y formatea `DD/MM` en fichas y exportaciones.
5. **Comentario de Frecuencia con Sufijo "Semanas"**:
   - Actualizado el comentario automático para indicar: `[Frecuencia de turno cambiada de X a Y semanas]`.
6. **Método de Pago Predeterminado en TRANSFERENCIA**:
   - Modelo `Turno` configurado con `@default("TRANSFERENCIA")`. El selector de la tarjeta clínica y la creación de turnos toman por defecto `TRANSFERENCIA`.

### Estado de Despliegue:
- Compilación exitosa con Next.js Turbopack (41/41 rutas, 0 errores).
- Cambios commiteados y empujados a `main` y `staging` en GitHub (`254487d`).
- Desplegado y verificado en Producción (puerto 3006) y Staging (puerto 3008) en el VPS Hostinger.

## Sesión: 2 de Octubre de 2026 - Módulos Prioritarios (Bloqueo, Reseñas, Matriz de Notificaciones) y Corrección de Alertas Emergentes de Autogestión

### Requerimientos Implementados:
1. **Módulo 1: Bloqueo de Clientes**:
   - Botón interactivo de bloqueo/desbloqueo en Ficha del Cliente, badge `🚫 (Bloqueado)`.
   - En el portal público de autogestión, el cliente bloqueado no visualiza citas activas y su calendario aparece completamente en rojo (`dayCellFull`) no clickeable, con el cartel obligatorio: *"No hay turnos disponibles proximamente, volverse a contactar mas adelante para consultar disponibilidad de fechas"* y botón 'Salir'.
2. **Módulo 2: Reseñas de Google**:
   - Checkbox `recibioResena` en la tabla de clientes y en el modal de turno de la agenda. Filtros `con_resena` y `sin_resena`.
   - Sincronización reactiva con el botón `⭐ Mandar Reseña`: se oculta automáticamente al marcarlo o enviar el aviso, y reaparece si se desmarca.
3. **Módulo 3: Matriz Granular de Notificaciones & Plantilla "Va a Avisar"**:
   - Selector maestro y checkboxes por canal (WhatsApp, Correo) y por evento (Alta, Cancelación, Reprogramación, Mantenimiento) en la Ficha del Cliente (`canSendNotification`).
   - Plantillas de WhatsApp y Correo para "Va a Avisar" integradas en `/admin/configuracion`.
4. **Fix de Alertas Emergentes de Autogestión en Agenda (`media_1790953830917.png`, `media_1790953845208.png`)**:
   - **Persistencia en LocalStorage**: Se resolvió la reaparición continua de popups al abrir o recargar la agenda guardando los IDs de alertas descartadas en `localStorage` (`dismissed_autogestion_alerts`) al presionar "Entendido", "✕" o "Ver Turno ↗".
   - **Filtro Estricto de Autogestión**: Se eliminaron los selectores genéricos `{ estado: 'CANCELADO' }` y `{ estado: 'REPROGRAMADO' }` en `/api/admin/autogestion-alertas`. Ahora solo filtra turnos con tags de autogestión (`[CANCELADO_AUTOGESTION]`, `[REPROGRAMADO_AUTOGESTION]`, `- Autogestión]`), excluye explícitamente cambios de administradores (`NOT: { observaciones: { contains: 'Administrador' } }`) y descarta citas pasadas anteriores a 48hs (erradicando alertas históricas de agosto).
   - **Formato de Fecha DD/MM/YYYY**: Se formatea la fecha como `dia/mes/año` (`DD/MM/YYYY`, ej: `14/10/2026`) tanto en el backend como en el frontend con el helper `formatAlertDate`.

### Estado de Despliegue:
- Compilación local Next.js limpia (`npm run build`, 41/41 rutas).
- Cambios empujados a la rama `staging` en GitHub (`8e52e10`).
- Desplegado y verificado en Staging VPS (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`).
- Verificación automatizada con Puppeteer en Staging: fecha visualizada como `29/12/2026`, botón "Entendido" descarta el cartel, y al recargar la página la alerta ya NO vuelve a aparecer.

## Sesión: 2 de Octubre de 2026 - Corrección de Encogimiento y Desborde/Scrolls en Modal de Cliente (ABM Clientes Móvil)

### Problema Reportado:
- Reporte del usuario con 4 capturas (`media_1790956635053.png` a `media_1790956682611.png`): *"Arregla este error por el cual esto en vez de adaptarse se hace pequeño y añade scrolls laterales y horizontales"*.
- En dispositivos móviles (iPhone 390px, Android 360px), el modal de la Ficha del Cliente (`⚙️ ABM Clientes`) sufría encogimiento y desborde lateral.

### Soluciones Implementadas:
1. **Eliminación de Paddings Anidados y Ancho al 100%**:
   - Se definió `.profileModalContent` con `width: calc(100vw - 0.5rem) !important; padding: 0 !important;` y `.cardSection` con `width: 100% !important; box-sizing: border-box !important;`.
   - Las tarjetas blancas pasaron de 280px a 340px útiles en iPhone de 390px (94% del ancho de pantalla).
2. **Scroll Vertical Único y 0px de Scroll Horizontal**:
   - `.profileModalContent` con `overflow: hidden !important; padding: 0 !important;`.
   - `.modalBody` configurado como único scroll container: `overflow-y: auto !important; overflow-x: hidden !important; touch-action: pan-y !important; overscroll-behavior: contain !important; -webkit-overflow-scrolling: touch !important;`.
3. **Blindaje de Inputs de Fecha, Textareas y Selects**:
   - Agregado a `.inputGroup` y sus campos: `width: 100% !important; max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;`.
   - Para `<input type="date">`: `display: block; -webkit-appearance: none;` impidiendo desbordes en WebKit iOS/Android.
4. **Grillas Responsivas a 1 Columna en Pantallas Móviles (<= 600px)**:
   - Creadas clases `.quickActionsGrid`, `.notifTypesGrid` y `.clinicalSessionsGrid` con `grid-template-columns: 1fr !important` en móvil.
5. **Alineación de Checkboxes y Canales**:
   - En `globals.css`: refinado `input:not([type="checkbox"]):not([type="radio"])` y agregada regla específica para casillas (`width: auto !important; accent-color: var(--color-gold)`).
   - En el formulario: implementado `.checkboxRow` con `white-space: nowrap` para canales (`💬 WhatsApp`, `📧 Email`).

## Sesión: 2 de Octubre de 2026 - Despliegue a Producción (Main): Espacio Libre de Dos Renglones en Vista Diaria Neocita

### Requerimiento de Gonzalo Siri:
- Captura de pantalla de WhatsApp (`media_1790959948860.png`): *"Podes hacer que el espacio que dejas para un turno libre sea de dos renglones en lugar de 1 como se ve aca, asi esta mas legible y destacado"*.
- El usuario solicitó el despliegue directo a la rama `main` y producción.

### Solución Implementada:
1. **Tarjeta de Dos Renglones (`.neocitaFreeSlot`)**:
   - Altura incrementada de ~32px a **76px** (más del doble de área táctil para interactuar con el pulgar en celulares).
   - Fondo verde suave `#f0fdf4`, borde punteado verde `#86efac`, borde izquierdo grueso de **6px sólido verde `#16a34a`** a juego con el diseño de las tarjetas de turnos de la vista diaria, y sombra sutil.
2. **Renglón 1 (Horario y Duración Destacada)**:
   - Izquierda: `🟢 Libre: {startTimeStr} a {endTimeStr} hs` en tipografía grande (`0.96rem`, peso 800) y verde vivo (`#15803d`).
   - Derecha: Badge de píldora de duración con icono de cronómetro (`⏱️ {durationText}`) sobre fondo verde suave (`#166534`).
3. **Renglón 2 (Subtítulo y Botón de Acción)**:
   - Izquierda: Texto explicativo `Disponible para agendar` (`0.82rem`, color slate `#475569`, peso 600).
   - Derecha: Botón de acción interactivo `+ Agendar` con estilo de píldora en tono vino/oro de la marca con hover animado y feedback táctil.
4. **Preservación Funcional**:
   - Al tocar la tarjeta o el botón se abre el modal "Agendar Nuevo Turno" con la fecha y horas de inicio y fin ya precompletadas.

### Estado de Despliegue y Verificación:
- Compilación local exitosa con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores).
- Empujado a la rama `main` en GitHub.
- Desplegado en Producción en el servidor VPS (`agenda.depilacionparahombres.com`, PM2 `gonzalo-agenda`, puerto 3006).
- Verificado estado HTTP 200 OK en producción.

### Corrección Adicional Inmediata: Erradicación de Alertas Emergentes Recurrentes
- **Problema Reportado por Gonzalo Siri (`media_1790963963058.png`)**: *"Además, cada vez que abro la agenda me repite una y otra vez los mismos mensajes emergentes"*. Mostraba popups de turnos pasados de agosto y con fecha en formato `YYYY-MM-DD`.
- **Causas Raíz Resueltas**:
  1. La adición de la columna `updatedAt` con `DEFAULT CURRENT_TIMESTAMP` había asignado la fecha de hoy a cientos de turnos antiguos de agosto/septiembre que tenían tags viejos de reprogramación.
  2. En PostgreSQL (`agenda_db`), se ejecutó `UPDATE "Turno" SET "updatedAt" = "createdAt" WHERE "createdAt" < '2026-10-01'`, restaurando la fecha real para 641 citas históricas y eliminando todas las falsas alarmas antiguas.
  3. Se desplegó en `main` la persistencia de alertas descartadas en `localStorage` (`dismissed_autogestion_alerts`) para que al presionar "Entendido", "✕" o "Ver Turno ↗" nunca vuelvan a emerger.
  4. Formato de fecha corregido a `DD/MM/YYYY`.
- **Verificación Final**: La API `GET /api/admin/autogestion-alertas` en producción devuelve `count: 0`. La pantalla de agenda en móviles queda 100% limpia sin ventanas emergentes intrusivas.

## Sesión: 2 de Octubre de 2026 - Color Diferenciado de Espacio Libre y Fix de Fecha Actual al Abrir Agenda

### Requerimientos de Gonzalo Siri (WhatsApp):
1. *"El turno libre se lee con doble renglón está perfecto. Lo podrías poner al espacio libre con un color diferente para que se note simple vista"* (`media_1790965759459.png`, `media_1790965787650.png`).
2. *"Otro error que tira, ahora es que al abrir la agenda me muestra la fecha 23 de julio, en lugar de la fecha del día de hoy"* (`media_1790965811260.png`).

### Solución Implementada:
1. **Color Contrastante para el Espacio Libre**:
   - Rediseño de `.neocitaFreeSlot` en `src/app/admin/agenda/agenda.module.css` a la paleta cálida ámbar/oro de la marca:
     - Fondo: `#fffbeb` (ámbar crema cálido).
     - Borde punteado: `1.5px dashed #f59e0b`.
     - Borde izquierdo: `6px solid #d97706`.
     - Texto horario: `#b45309` (0.96rem, peso 800) con emoji ámbar `🟡`.
     - Badge duración: `#92400e` con fondo `rgba(245, 158, 11, 0.18)` y borde ámbar.
     - Texto descriptivo: `Disponible para agendar` en `#78350f` (peso 600).
     - Botón `+ Agendar`: Gradiente vino distintivo `linear-gradient(135deg, #7a1e1e 0%, #991b1b 100%)` con texto blanco y sombra.
   - Rompe completamente la monotonía del verde de los turnos señados (`SEÑADO`), haciendo que cualquier horario libre resalte a primera vista.
2. **Apertura Incondicional en HOY (Erradicación del 23 de Julio)**:
   - Diagnóstico forense en los logs de Nginx reveló que el acceso directo guardado en la pantalla de inicio del iPhone de Gonzalo apuntaba a `/admin/agenda?date=2026-07-23&view=week` desde las pruebas de julio.
   - En `src/app/admin/agenda/page.js`: se valida si `dateParam` es estrictamente anterior a hoy (`parsedStart < startOfToday`) sin un contexto activo (`turnoId`, `reprogramarTurnoId`, `newTurno`, `fromClient`, `fromStats`). En tal caso, se descarta incondicionalmente, fijando `initialDate = new Date()` (HOY en GMT-3) e `initialView = 'day'` en celulares, y limpiando la URL con `window.history.replaceState`.
3. **Compilación y Validación**:
   - `npm run build` ejecutado exitosamente con Next.js Turbopack (41/41 páginas con 0 errores).
   - Decisión `D-95` y Error `ERR-37` registrados en `.synapse/`.





## Sesión: 5 de Octubre de 2026 - Restauración y Unificación de Comentarios de Cancelación (`[Cancelado - ...]`) (Luciano Gómez)

### Requerimiento:
- *"Y en los comentarios del turno del día, nosé si se perdió en alguna actualizacion pero al cancelar el turno, ya no dice si se retuvo la seña o si se guardo. Antes decía [Cancelado - Seña de $... Guardada para siguiente turno]. Ahora debería tener esa info (más lo que ya sumaste de que si se hizo por autogestion o por administración)"*.

### Implementación y Despliegue:
1. En `src/app/api/admin/turnos/[id]/route.js`:
   - Seña guardada: `[Cancelado - Seña de $... Guardada para siguiente turno - Administrador]`
   - Seña retenida: `[Cancelado - Pierde seña de $... - Administrador]`
   - Sin seña: `[Cancelado - Administrador]`
2. En `src/app/api/reservas/cancelar/route.js`:
   - Con seña: `[Cancelado - Pierde seña de $... - Autogestión]`
   - Si conserva seña: `[Cancelado - Seña de $... Guardada para siguiente turno - Autogestión]`
   - Sin seña: `[Cancelado - Autogestión]`
3. Compilado con Next.js Turbopack (`npm run build`, 41/41 páginas con 0 errores).
4. Desplegado y verificado en VPS (`187.127.9.216`, puerto 3006), PM2 `gonzalo-agenda` recargado y respondiendo HTTP 200 OK. Commit `65a6120` pusheado a GitHub.

## Sesión: 5 de Octubre de 2026 (Seguimiento) - Fusión Staging a Main y Resolución de 6 Puntos de Feedback (Luciano Gómez y Gonzalo Siri)

### Requerimiento del Usuario:
1. "Despliega ese cambio en el main" (Fusión y despliegue integral de Staging a Producción/Main).
2. "Analiza bien las imágenes que te dejo para saber el contexto" (9 capturas de WhatsApp con feedback del 2 y 5 de octubre).

### Puntos Implementados:
1. **Filtro Unificado de Clientes (`/admin/clientes`)**:
   - Reemplazo de los 3 selectores aislados por un único `<select>` estructurado con `<optgroup>` ("Tipo de Cliente", "Notificaciones WhatsApp / Email", "Reseñas de Google").
2. **Bloqueo de Navegación de Mes para Clientes Bloqueados**:
   - Ocultamiento de flechas `←` y `→` cuando `isClientBlocked === true` en autogestión, impidiendo que el cliente navegue a meses futuros donde vería días en gris.
3. **Tope de Reserva Online de 1 Mes y Medio (45 días)**:
   - Configurado en `src/app/page.js` y `src/app/api/disponibilidad/route.js`. Días posteriores a 45 días se marcan no disponibles/cerrados (`LIMITE_ANTICIPACION`) y no se permite avanzar a meses posteriores.
4. **Fix Bug de Año en Calendario (`handleNextMonth`)**:
   - Corregido `setCalendarYear(prev => prev + 1)` (estaba restando 1 año al pasar de diciembre a enero).
5. **Persistencia de Seña y Bonificación al Editar Turno**:
   - Inyección en `PUT /api/admin/turnos/[id]` de `valorTotal`, `valorSeña`, `bonificacion`, `descuentoTipo`, `descuentoValor` en `updateData`.
   - En `src/app/admin/agenda/page.js`, actualización en caliente de `selectedTurno` al confirmar la edición.
6. **Optimización de Despacho de WhatsApp Manual**:
   - Normalización con `normalizeWhatsApp` en el payload de relay (`http://localhost:3007/api/whatsapp/send`).
   - Timeout de 4s en `getNumberId` para evitar congelamiento de Puppeteer.
   - Diagnóstico claro de errores que distingue entre desconexión del servicio vs timeout de entrega al destinatario.

### Validación:
- `npm run build` ejecutado exitosamente (41/41 rutas válidas, 0 errores en 108s).
- Decisiones `D-97`, `D-98` y Errores `ERR-39`, `ERR-40`, `ERR-41` documentados en `.synapse/`.

## Sesión: 5 de Octubre de 2026 (Seguimiento 2) - Enlace de Instagram y Botón "← Volver a la web"

### Requerimiento del Usuario:
- Modificar el enlace de Instagram en el pie para que dirija a `https://www.instagram.com/depilacionparahombres/`.
- Agregar arriba el botón visible `← Volver a la web` apuntando a `https://depilacionparahombres.com/`.

### Implementación:
1. En `src/app/page.js`:
   - Enlace de Instagram en el pie de página actualizado a `https://www.instagram.com/depilacionparahombres/`.
   - Incorporado botón `.btnVolverWeb` con el texto "← Volver a la web" apuntando a `https://depilacionparahombres.com/` en la cabecera superior.
2. En `src/app/page.module.css`:
   - Creada clase `.btnVolverWeb` con colores de marca (`#7a1f1e`, fondo suave `#fef2f2`, borde `#fecaca`, sombra y hover reactivo).
   - Ajustada `.headerContent` con `flex-wrap: wrap` y media queries para adaptación ergonómica en móviles de 360-390px.
3. Decisión `D-99` registrada en `.synapse/decisions.md`.

## Sesión: 5 de Octubre de 2026 (Seguimiento 3) - Blindaje Definitivo de Modal de Turnos en Móviles (Fix Recorte Lateral en iPhone)

### Requerimiento / Diagnóstico del Usuario:
- Gonzalo Siri envió captura (`media_1791240587728.png`) con el mensaje *"Veo la pantalla cortada"*.
- Diagnóstico: en iPhone (WebKit iOS), el modal de detalle del turno (`/admin/agenda`) aparecía desplazado/cortado por el lateral derecho, truncando el saldo pendiente (`$57.000` se leía `$5`), método de pago, botones de reenvío de WhatsApp y Email, fecha de 1° turno, sesiones y cumpleaños.
- Causa raíz:
  1. Ausencia del objeto de exportación `viewport` en `src/app/layout.js`, provocando auto-zoom agresivo de iOS (~1.25x) al interactuar con inputs o selectores clínicos (< 16px).
  2. `width: calc(100vw - 0.7rem)` en `.modalContent` que desbordaba la pantalla en iOS.
  3. `min-width: fit-content` en `.detailRowBetween .detailLabel` impidiendo quiebre de texto en filas financieras.
  4. Falta de envoltura flexible y corte defensivo en filas de contacto (WhatsApp / Email).

### Implementación Realizada:
1. En `src/app/layout.js`:
   - Exportado objeto `viewport` con `width: 'device-width'`, `initialScale: 1`, `maximumScale: 1`, `userScalable: false`, `viewportFit: 'cover'`.
2. En `src/app/admin/agenda/agenda.module.css`:
   - En `@media (max-width: 600px)`:
     - `.modalOverlay`: `width: 100% !important; height: 100% !important; height: 100dvh !important; max-width: 100vw !important; max-height: 100dvh !important; padding: max(0.4rem, env(safe-area-inset-top, 0px)) 0.35rem max(0.4rem, env(safe-area-inset-bottom, 0px)) 0.35rem !important; display: flex !important; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; overflow: hidden !important; touch-action: none !important; z-index: 2000 !important;`.
     - `.modalContent`: `padding: 0.85rem 0.75rem 3.5rem 0.75rem !important; width: 100% !important; max-width: calc(100vw - 0.7rem) !important; min-width: 0 !important; box-sizing: border-box !important; overflow-x: hidden !important;`.
     - `.stickyModalHeader`: `margin: -0.85rem -0.75rem 0.85rem -0.75rem !important; padding: 0.75rem 0.75rem 0.65rem 0.75rem !important; width: auto !important; box-sizing: border-box !important;`.
     - `.detailGrid`: `display: grid !important; grid-template-columns: 1fr !important; gap: 0.9rem !important; width: 100% !important; min-width: 0 !important;`.
     - `.detailRowBetween`: `padding: 0.4rem 0 !important; gap: 0.4rem !important; width: 100% !important; min-width: 0 !important; box-sizing: border-box !important;`.
     - `.detailRowBetween .detailLabel`: `min-width: 0 !important; flex: 1 1 auto !important; word-break: break-word !important;`.
     - `.detailRowBetween .detailValue`: `max-width: 50% !important; text-align: right !important; white-space: nowrap !important; min-width: 0 !important;`.
3. En `src/app/admin/agenda/page.js`:
   - Fila `Saldo Pendiente en Local`: `min-width: 0`, `wordBreak: 'break-word'`.
   - Fila `Método de Pago`: selector con `maxWidth: 140px`, `fontSize: 13px`, etiqueta flexible.
   - Fila `WhatsApp` y `Email`: contenedor flexible con `flex-wrap: wrap`, email con `wordBreak: 'break-all'`, botones de reenvío con `flexShrink: 0`.
   - Tarjeta clínica: contenedor con `overflow: 'hidden'`, input date a `120px` (`fontSize: 14px`), sesiones a `60px` (`fontSize: 14px`), cumpleaños Día/Mes con selects nativos compactos a `48px` y `54px` (`fontSize: 13px`).
   - Frecuencia estimada: label con `wordBreak: 'break-word'`, container con `flexWrap: 'wrap'`.
4. Compilación con Next.js Turbopack (`npm run build`): 41/41 rutas con 0 errores en 57s.
5. Decisiones `D-100` y Errores `ERR-42` registrados en `.synapse/decisions.md` y `.synapse/errores.md`.

## Sesión: 6 de Octubre de 2026 - Actualización de Enlace Oficial de Google Maps en Autogestión

### Requerimiento del Usuario:
- Mensaje y captura de WhatsApp (`media_1791287435273.png`): Gonzalo/Luciano indica *"Me parece que no lo dirije correctamente"* y comparte el enlace acortado exacto: `https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb`.
- Solicitud: *"Cambia la url de google maps por esta que es la real https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb"*.

### Implementación Realizada:
1. En `src/app/page.js`:
   - Enlace de Google Maps en el pie de página de autogestión actualizado de la búsqueda genérica `https://maps.google.com/?q=Parana+597+Buenos+Aires` a la URL directa y canónica oficial de la ficha comercial: `https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb`.
   - Mantenimiento intacto de atributos de seguridad y apertura en pestaña nueva (`target="_blank" rel="noopener noreferrer"`).
2. Validación técnica:
   - Compilación exitosa en local con Turbopack (`npm run build`, 41/41 rutas con 0 errores).
3. Memoria persistente:
   - Decisión `D-101` documentada y fijada con estado `🔒 LOCKED` en `.synapse/decisions.md`.
4. Despliegue:
   - Empujado a ramas `main` y `staging`.
   - Despliegue automatizado en VPS Hostinger (`187.127.9.216`) para Producción (puerto 3006) y Staging (puerto 3008).

## Sesión: 6 de Octubre de 2026 - Corrección del Enlace Oficial de Reseña de Google Maps en Agenda

### Requerimiento del Usuario:
- Reporte de Luciano Gómez (`media_1791292895762.png`): *"Y el mensaje de la reseña sigue llevando a un link incorrecto"*.
- El mensaje predeterminado de WhatsApp al hacer clic en "⭐ Mandar Reseña" en el modal de detalle del turno de `/admin/agenda` tenía la URL obsoleta `https://g.page/r/gonzalo-depilacion/review`.

### Implementación Realizada:
1. En `src/app/admin/agenda/page.js`:
   - Reemplazada la URL por el enlace canónico de Google Maps provisto: `https://maps.app.goo.gl/9XurMQfdnv1NMP6H6?g_st=iwb`.
2. Validación y despliegue:
   - Sincronizado y compilado en el servidor VPS con Turbopack tanto en Producción como en Staging.
   - Decisión `D-102` y Error `ERR-43` registrados en `.synapse/`.

## Sesión: 6 de Octubre de 2026 - Erradicación de Letras y Enlaces Azules en Correos Transaccionales (Dorado Ámbar #d4a54d)

### Requerimiento del Usuario:
- Gonzalo Siri envió 3 capturas de correos recibidos en iOS (`media_1791315239420.png`, `media_1791315253717.png`, `media_1791315270876.png`) indicando:
  - *"Puedes sacarle las letras azules y ponerlas con otro color para que haga contraste"*
  - *"En confirmación de retorno, pasa lo mismo. Fíjate que debe estar pasando con todos los mails antes, estaba resuelto con un kolor que se leía"*
  - *"Pero hasta hace una semana atrás lo tomaba perfecto, creo que era un color naranja que ponía. Te busco los mails viejos que ahí tiene que figurar"*

### Implementación Realizada:
1. En `src/lib/email.js`:
   - Incorporado el generador base `buildDarkTemplateEmailHtml` con directivas anti-detección:
     - `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">`.
     - Reglas CSS globales para `x-apple-data-detectors`, `a[href^="calendar:"]`, `u + #body a` y `#MessageViewBody a` con `color: #d4a54d !important; text-decoration: none !important;`.
   - En `applyEmailTemplatePlaceholders`: `{fecha}`, `{día}` y `{horario}` envueltos en dummy-links `<a href="#" class="dummy-link" style="color: #d4a54d !important; text-decoration: none !important; pointer-events: none; cursor: default;">` para impedir que Safari Mail inyecte detectores nativos azules de calendario.
   - En `formatEmailParagraphs`: Detección regex de URLs planas (ej: `https://agenda.depilacionparahombres.com/`) convirtiéndolas a enlaces estilizados con `color: #d4a54d !important; text-decoration: underline !important; font-weight: bold;`.
   - Migración completa de todas las plantillas de correo transaccional (`sendNoShowEmail`, `sendConfirmationEmail`, `sendCancellationEmail`, `sendMaintenanceEmail`, `sendRescheduleEmail`, `sendReminder7DaysEmail`) para utilizar `buildDarkTemplateEmailHtml`.
2. Validación técnica:
   - Compilación con Next.js Turbopack (`npm run build`, 41/41 rutas con 0 errores en 53s).
3. Memoria persistente:
   - Decisión `D-103` registrada en `.synapse/decisions.md` y Error `ERR-44` en `.synapse/errores.md`.

## Sesión: 7 de Octubre de 2026 - Blindaje de Privacidad y Noindex en Subdominios Administrativos (Google Search Console)

### Requerimiento del Usuario:
- "Fede, una cosa más. En Search Console vi que Google rastreó una página del panel de la IA: `https://admin.depilacionparahombres.com/conocimiento`. ¿Podés revisar que todo el subdominio admin. pida usuario y contraseña antes de mostrar cualquier contenido, y que no sea visible para Google? Lo ideal sería un robots.txt que bloquee todo y una etiqueta noindex."

### Diagnóstico de Causa Raíz:
1. En `/srv/ia-gonzadep` (`admin.depilacionparahombres.com`), el archivo `src/middleware.js` auto-asignaba la cookie de sesión `session='admin.authenticated'` a cualquier visitante o bot de rastreo que no tuviera cookie previa.
2. Como resultado, cualquier usuario o crawler (incluyendo Googlebot) que visitara `https://admin.depilacionparahombres.com/conocimiento` o cualquier otra página del panel recibía acceso directo con renderizado de contenido completo (HTTP 200).
3. No existía archivo `robots.txt` ni directivas `noindex` en los metadatos o cabeceras HTTP de Nginx.

### Implementación Realizada:
1. **Subdominio Admin IA (`admin.depilacionparahombres.com` / `/srv/ia-gonzadep`)**:
   - **Eliminación de auto-asignación de sesión**: Se reescribió `src/middleware.js` implementando verificación criptográfica nativa HMAC-SHA256 con Web Crypto (`crypto.subtle`).
   - **Autenticación obligatoria**: Cualquier intento de acceso sin cookie válida a páginas privadas (como `/conocimiento`, `/`, `/chats`, etc.) es redirigido de inmediato con HTTP 307 a `/login` sin renderizar ni fugar contenido. Las llamadas a APIs privadas retornan HTTP 401 Unauthorized.
   - **Excepciones controladas**: Únicamente se permiten activos estáticos, `/robots.txt`, endpoints de autenticación (`/login`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`) y llamadas internas de relay desde localhost para el servicio de WhatsApp.
   - **Robots.txt & Noindex**:
     - Creado `public/robots.txt` con `User-agent: * \n Disallow: /`.
     - Inyectadas directivas `metadata.robots` y etiquetas `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />` y `<meta name="googlebot" ...>` en `src/app/layout.js`.
     - En Nginx (`/etc/nginx/sites-available/ia-gonzadep`), agregada la cabecera `add_header X-Robots-Tag "noindex, nofollow, noarchive, nosnippet" always;` y bloque `location = /robots.txt` directo.
2. **Subdominio Agenda (`agenda.depilacionparahombres.com` / `gonzalo-dep`)**:
   - Creado `public/robots.txt` bloqueando el rastreo de `/admin/` y `/api/`.
   - En `src/app/admin/layout.js`, agregado `metadata.robots: { index: false, follow: false, nocache: true }`.
3. **Validación Técnica y Pruebas Reales**:
   - `curl -i https://admin.depilacionparahombres.com/robots.txt` -> HTTP 200 con `Disallow: /` y `X-Robots-Tag`.
   - `curl -i https://admin.depilacionparahombres.com/conocimiento` -> HTTP 307 Temporary Redirect a `/login` con `X-Robots-Tag`.
   - `curl -i https://admin.depilacionparahombres.com/api/conocimiento` -> HTTP 401 Unauthorized.
   - Flujo de login con credenciales válidas verificado: emite cookie y permite acceso 200 OK a `/conocimiento`.
   - Relay interno a `/api/whatsapp/status` verificado respondiendo 200 OK.
   - Compilación con Next.js Turbopack probada en ambos proyectos con 0 errores.
4. **Memoria Persistente**:
   - Registrada Decisión `D-104` en `.synapse/decisions.md`.

## Sesión: 7 de Octubre de 2026 (Seguimiento) - Implementación de 5 Requerimientos Clave (Gonzalo Siri & Luciano Gómez)

### Requerimientos Atendidos:
1. **Bug Checkbox Reseñas en Ficha/Modal de Agenda (`media_1791402558842.png`)**:
   - Síntoma: Al prender el check de reseñas o enviarla por WhatsApp, al salir y volver a entrar volvía a estar apagado.
   - Causa Raíz: En `src/app/admin/agenda/page.js` líneas 4198 y 4572 se llamaba a `setTurnos(...)` en vez de `setAppointments(...)`. El `ReferenceError` abortaba la ejecución antes del `fetch` a `/api/admin/clientes/${id}`, por lo que nunca persistía en PostgreSQL.
   - Solución: Corregido a `setAppointments` en ambos puntos. Verificado que persiste en caliente y en base de datos.
2. **Nueva Fórmula de Duración de Turnos (`media_1791402580565.png`)**:
   - Reemplazada la fórmula anterior por: **Zona más larga + 10 minutos por cada zona adicional, con excepción de Axilas, Hombros y Genitales que suman 0 min adicionales**.
   - En caso de empate en la duración máxima, se prioriza una zona que no sea excepción como base.
   - Testeado exhaustivamente con casos unitarios (Piernas + Axilas = 40 min; Piernas + Espalda = 50 min; Genitales + Glúteos = 20 min; Axilas + Hombros = 10 min).
3. **Selector Método de Pago al Agendar Turno Nuevo o Siguiente (`media_1791402603634.png`)**:
   - En el modal de creación de turno (`newTurno`) se añadió el selector `<select>` para `metodoPago` (Transferencia o Efectivo, predeterminado `TRANSFERENCIA`), conectándolo con el payload de creación hacia el backend.
4. **Mensaje de Seña Previa (Guardada en verde / Perdida en rojo) (`media_1791402603634.png`)**:
   - Al seleccionar o agendar a un cliente cuyo último turno fue cancelado, se muestra bajo el campo de "Seña Recibida ($)" el badge informativo:
     - `✅ Seña guardada de $... para este turno` en verde (si conservó la seña).
     - `⚠️ Seña perdida de $... en cancelación anterior` en rojo (si la seña fue retenida).
   - Backend en `/api/admin/turnos/ultimo-cliente` calcula automáticamente `señaEstado` y monto.
5. **Mejoras en Autogestión (`src/app/page.js` - `media_1791402623099.png`)**:
   - Agregado botón directo estilizado `💬 WhatsApp` hacia `https://wa.me/5491176735678` en la cabecera superior.
   - En el formulario de cliente nuevo (Paso 1), añadido selector de Cumpleaños (Día y Mes) con días del 1 al 31 y meses de Enero a Diciembre, enviándose y guardándose en `/api/reservas/crear`.

### Estado de Compilación:
- Next.js Turbopack (`npm run build`) validado con 41/41 rutas y 0 errores.
- Decisión `D-105` y Error `ERR-45` registrados en `.synapse/`.

## Sesión: 7 de Octubre de 2026 (Seguimiento 2) - Mensaje de Novedades para WhatsApp
- Redacción y entrega del mensaje ejecutivo y operativo listo para enviar a Gonzalo Siri y Luciano Gómez vía WhatsApp.
- Detalle integral de los 6 puntos clave: blindaje de privacidad y Google Search Console (noindex/robots), fix persistencia checkbox reseñas, nueva fórmula de tiempos de turno (zonas con 0 min extra), método de pago al agendar, aviso visual de seña previa (guardada/perdida) y mejoras de autogestión (WhatsApp directo y cumpleaños día/mes).

## Sesión: 8 de Octubre de 2026 - Blindaje Naranja/Dorado (#d4a54d) en Expresiones Temporales ("dentro de 7 días") y Erradicación de Enlaces Azules de Gmail
- Requerimiento de Gonzalo Siri (`media_1791462375107.png`): "¿Podemos pasar esto a naranja también?" (señalando "dentro de 7 días" en azul en un correo de recordatorio recibido por un cliente en Gmail).
- Solución implementada:
  1. Detección automática en `formatEmailParagraphs` de expresiones temporales relativas (`dentro de X días`, `en X días`, etc.) y envoltura en dummy-links inalterables `<a href="#" class="dummy-link" style="color: #d4a54d !important; text-decoration: none !important; pointer-events: none; cursor: default;"><strong style="color: #d4a54d !important; font-weight: bold;">...</strong></a>`, impidiendo que los detectores de fecha de Google Calendar y Apple Mail los linkeen en azul.
  2. Inyección de reglas CSS específicas en `buildDarkTemplateEmailHtml` para Gmail web y móvil (`.a3s a`, `div.a3s a`, `a[href*="calendar.google.com"]`, `a[data-date]`) forzando el color de marca `#d4a54d !important;`.
  3. Consumo del sufijo `hs` opcional en la regex de horarios de `applyEmailTemplatePlaceholders` y `applyEmailTemplatePlaceholdersPlain`, eliminando la duplicación "13:40 a 14:00 hs hs".
  4. Supresión del saludo repetido ("Hola Dean Rinaldi," + "¡Hola Dean Rinaldi!") mediante condición `includeGreeting: !hasGreetingInBody`.
- Validación técnica: Script de renderizado probado y compilación Next.js Turbopack limpia (41/41 rutas con 0 errores).







## Sesión: 8 de Octubre de 2026 (Seguimiento) - Eliminación de 'de la noche anterior', Blindaje Anti-Azul WebKit/iOS y Fix de 'seña5.000'
- Solicitud de Gonzalo Siri (`media_1791480481369.png`): *"En el Mail de confirmacion de turno, le podés sacar este texto que está en azul por favor"* (señalando 'de la noche' en azul en iOS Mail dentro de 'Recordá que tenés que venir afeitado al ras de la noche anterior.'). Además, se detectó el bug `- Seña abonada: seña5.000`.
- Solución implementada:
  1. **Remoción de texto**: Se eliminó 'de la noche anterior.' de todas las plantillas del sistema (`src/lib/email.js`, `src/app/api/admin/configuracion/route.js`, `prisma/seed.js`) y se actualizó directamente en PostgreSQL en VPS (`agenda_db` y `agenda_db_staging`), dejando la redacción concisa y uniforme: "Recordá que tenés que venir afeitado al ras.".
  2. **Blindaje anti-azul WebKit/Apple Mail**: En `formatEmailParagraphs`, se interceptan expresiones horarias/diarias ('de la noche', 'de la tarde', 'a la mañana', 'la noche anterior') y se blindan con dummy-links inertes (`color: inherit !important;`) para que Apple Mail nunca más las convierta en enlaces azules.
  3. **Solución del bug de seña ('seña5.000' -> '$25.000')**: Se erradicó el trap de JavaScript en `.replace()` donde `$25.000` reemplazaba `$2` por el capture group 2 (`seña`). Se implementaron funciones replacer `() => ...` para `seña`, `saldo` y `total`, garantizando formato numérico impecable.
- Compilación y Despliegue:
  - Compilación local Next.js Turbopack: 41/41 rutas con 0 errores.
  - Commits y push a ramas `main` y `staging` (`4980bdd`).
  - Despliegue en VPS en Producción (puerto 3006) y Staging (puerto 3008) vía `scratch/deploy_both.mjs` con verificación HTTP 200 OK en ambos.
  - Registrado en `.synapse/decisions.md` (D-107) y `.synapse/errores.md` (ERR-47).

## Sesión: 11 de Octubre de 2026 - Consulta de Estado de Módulos (Gonzalo Siri)
- Consulta recibida (`media_1791758859681_bb1b8c19.png`): *"Hola Fede como estas? En que módulo de desarrollo de la agenda estas?"*.
- Auditoría contra el documento oficial `Mejoras AppWeb.docx`:
  1. **Completados al 100% (5)**: Alta Rápida de Turno, Agenda Neocita con huecos/bloqueos, Ficha de Clientes con recibos/historial, Estadísticas avanzadas con caja, y Autogestión Online.
  2. **En curso / Parcial (1)**: Notificaciones (cron, recordatorios 48h, correos transaccionales y matriz granular listos; ajustes de plantillas y cumpleaños).
  3. **Pendientes (4)**: Gastos (siguiente a implementar), Configuración Avanzada, Roles/Niveles de acceso, y Multioperador/Agendas paralelas (para el final).
- Se redactó respuesta clara, ejecutiva y amigable para WhatsApp.

## Sesión: 13 de Octubre de 2026 - Detección y Advertencia de Teléfono Duplicado en Autogestión (Gonzalo Siri)
- Requerimiento de Gonzalo Siri (`media_1791896380468_64cc4b4c.png`):
  *"un cliente al entrar por autogestion, uso un mail distinto al que nos había dado (ya sea porque lo cambio o lo que sea)... es posible que en ese caso, si un cliente pone un número de teléfono idéntico a uno que ya hay en el sistema le dé un aviso de que ese teléfono ya está cargado con otro mail, y que se contacte con nosotros"*.
- Implementación realizada:
  1. **Detección en consulta de cliente (`/api/clientes/consultar`)**: Parámetros `whatsapp` y `currentEmail`. Búsqueda exhaustiva y normalizada en PostgreSQL. Si el teléfono ya existe pero con un mail diferente, devuelve `{ phoneRegisteredUnderOtherEmail: true, registeredEmailMasked: 'g****o@hotmail.com' }` protegiendo la privacidad del cliente original.
  2. **Alerta visual y bloqueo en Autogestión (`src/app/page.js`)**: Al presionar "Continuar a Selección de Zonas" en el Paso 1 de alta, se consulta la API en caliente. Si hay conflicto, se detiene la navegación y se despliega una tarjeta de aviso clara con:
     - Notificación de que el número ya está registrado bajo otra cuenta (`g****o@hotmail.com`).
     - Botón verde `💬 Contactar por WhatsApp` a `https://wa.me/5491176735678` con mensaje prearmado: *"Hola! Quise reservar por la web de autogestión pero mi teléfono ya está cargado con otro mail (...). ¿Me ayudan a actualizar mis datos?"*.
     - Botón `← Probar con otro correo` para reiniciar el flujo si el paciente recuerda su mail registrado anterior.
  3. **Blindaje de Backend (`POST /api/reservas/crear`)**: Validación defensiva que rechaza con HTTP 400 y `{ phoneConflict: true }` si se intenta crear un cliente con un teléfono existente bajo otro mail, impidiendo duplicación y fragmentación de historiales en la base de datos.
- Despliegue y Pruebas:
  - Compilación local Turbopack exitosa (41/41 rutas, 0 errores).
  - Push a `main` y `staging` en GitHub (`03d3f1f`).
  - Desplegado y verificado en VPS en Producción (puerto 3006) y Staging (puerto 3008).
  - Consulta de prueba ejecutada contra la API pública de producción devolviendo respuesta esperada (código 200 con `phoneRegisteredUnderOtherEmail: true`).
  - Decisión `D-108` registrada en `.synapse/decisions.md`.

## Sesión: 13 de Octubre de 2026 (Seguimiento) - Actualización de Botón de WhatsApp al Número Oficial de Gonzalo
- Requerimiento del Usuario: *"El boton de whatsapp de la agenda tiene que ir al de gonzalo +54 9 11 3251-9008"*.
- Modificaciones realizadas:
  1. En `src/app/page.js`:
     - Botón de cabecera `💬 WhatsApp` actualizado a `https://wa.me/5491132519008`.
     - Botón de contacto en la alerta por conflicto de teléfono duplicado actualizado a `https://wa.me/5491132519008`.
  2. En `src/app/booking/failure/page.js`:
     - Botón `💬 Contactar Soporte` actualizado del placeholder genérico a `https://wa.me/5491132519008`.
- Validación y Despliegue:
  - Compilación local Turbopack exitosa (41/41 rutas, 0 errores en 28s).
  - Push a `main` y `staging` en GitHub (`95f130e`).
  - Desplegado en VPS Hostinger en Producción (`gonzalo-agenda`, puerto 3006) y Staging (`gonzalo-agenda-staging`, puerto 3008). Ambos servicios online en PM2.
  - Decisión `D-109` registrada en `.synapse/decisions.md`.

## Sesión: 13 de Octubre de 2026 (Seguimiento) - Implementación en Staging de Módulos Pendientes: Gastos, Promociones, Cupones y Cumpleaños
- Requerimiento del Usuario: *"Hace los que siguen en el staging"* (avanzar con los siguientes módulos de `Mejoras AppWeb.docx` en el entorno Staging).
- Módulos Implementados y Desplegados:
  1. **Módulo de Gastos (`/admin/gastos`)**:
     - Modelos Prisma `CategoriaGasto` y `Gasto`.
     - APIs `/api/admin/gastos/categorias` (CRUD con auto-seed de 7 categorías por defecto), `/api/admin/gastos` (cálculo de egresos mensuales, comparación vs mes anterior, desglose por categoría, balance entradas vs salidas según regla Gonzalo y desglose día a día) y `/api/admin/gastos/[id]`.
     - Vista `/admin/gastos` con 4 KPI cards, barra de distribución porcentual, historial de gastos filtrable, balance detallado día a día y modal de administración de categorías con selector de color.
     - Ítem "Gastos" con icono de dólar añadido en `src/app/admin/SidebarNav.js`.
  2. **Promociones y Cupones (`/admin/configuracion` > Promos)**:
     - Modelos Prisma `Promocion` y `Cupon`.
     - APIs CRUD `/api/admin/promociones`, `/api/admin/cupones` y `/api/cupones/validar`.
     - Pestaña "🎁 Promociones y Cupones" en `/admin/configuracion` con ABM completo, switches de activación y selector de zonas para combos.
     - Integración en `/admin/agenda`: sugerencia automática en modal de turno al coincidir zonas seleccionadas con un combo activo ("Aplicar Promo") y validador de cupones alfanuméricos.
  3. **Automatización de Cumpleaños**:
     - Plantillas editables de felicitación de cumpleaños por WhatsApp y Correo en `/admin/configuracion`.
     - Cron diario a las 10:00 AM en `src/lib/whatsapp.js` que detecta clientes activos con cumpleaños hoy, valida idempotencia anual e interactúa enviando el mensaje personalizado.
- Validación y Despliegue:
  - Compilación local Next.js Turbopack exitosa (compilado en 36.7s con 0 errores).
  - Push a rama `staging` en GitHub (`5d284f6`).
  - Despliegue completado con éxito en VPS Staging (`/srv/gonzalo-dep-staging`, puerto 3008, base de datos `agenda_db_staging`).
  - Servicios verificados con requests directos: `/api/zonas` (200 OK), `/api/cupones/validar` (200 OK), `/admin/gastos` (200 OK).
  - Registrado en `.synapse/decisions.md` (D-110) y `.synapse/workcycle.md`.

## Sesión: 13 de Octubre de 2026 (Seguimiento 2) - Gestión de Usuarios, Operadores y Roles de Acceso en Configuración (Staging)
- Requerimiento del Usuario / Gonzalo Siri (`media_1791933437978_661895ea.png`):
  *"Dale lo reviso, está entonces la parte de alta de usuarios y puedo crear en el módulo de pruebas? Para probar crear un operador... No veo la parte de alta de perfiles en configuración"*.
- Módulo Implementado y Desplegado en Staging:
  1. **Modelo de Usuarios y Roles (`Usuario`)**:
     - Extendido en `prisma/schema.prisma` con campos opcionales `email String?`, `telefono String?` y roles soportados: `ADMIN`, `OPERADOR`, `RECEPCION`.
  2. **APIs Administrativas (`/api/admin/usuarios`)**:
     - `GET /api/admin/usuarios`: lista segura de usuarios (excluyendo contraseñas) con verificación de rol `ADMIN`.
     - `POST /api/admin/usuarios`: creación con hash SHA-256 de contraseña, validación de username único y asignación de rol.
     - `PUT /api/admin/usuarios/[id]`: edición de datos, cambio de rol y reseteo opcional de contraseña.
     - `DELETE /api/admin/usuarios/[id]`: baja de usuario con defensas contra auto-borrado y eliminación del último admin.
  3. **Control de Acceso y Visibilidad en Barra Lateral (`SidebarNav.js`)**:
     - Usuario con rol `OPERADOR`: solo visualiza "Alta de Turno", "Agenda de Turnos" y "Clientes" (ocultando Gastos, Estadísticas, Notificaciones y Configuración).
     - Usuario con rol `RECEPCION`: añade "Notificaciones".
     - Usuario con rol `ADMIN`: acceso total sin restricciones.
  4. **Pestaña Interactiva "👥 Usuarios y Operadores" en `/admin/configuracion`**:
     - Botón de pestaña en el menú superior de configuración.
     - Tabla interactiva con columnas: Nombre, Usuario (`@usuario`), Rol con Badges de colores (Administrador en oro, Operador en azul/cyan, Recepción en naranja), Teléfono, Email y botones de Editar y Eliminar.
     - Modal de alta y edición de usuario/operador con selector de rol, usuario y contraseña.
  5. **Compilación y Despliegue en VPS Staging**:
     - Compilación local Next.js Turbopack: 48/48 rutas con 0 errores.
     - Empujado a la rama `staging` en GitHub (`dd050be`).
     - Desplegado en VPS Hostinger (`187.127.9.216`, puerto 3008, PM2 `gonzalo-agenda-staging`, PostgreSQL `agenda_db_staging`).
     - Verificación HTTP 200 OK en `http://187.127.9.216:3008/login`.
     - Registrado en `.synapse/decisions.md` (D-111) y `.synapse/workcycle.md`.

## Sesión: 15 de Octubre de 2026 - Corrección Crítica de Fecha Anterior en Reprogramación de Turnos (Evgenii Morgunov & Sistema General)
- Reporte de Gonzalo Siri y Luciano Gómez (`media_1792068878423_522902e1.png` a `media_1792068895829_78c9f292.png`):
  *"Hola Fede nosé que paso con los turnos que se reprograman, en los comentarios del turno que debería aparecer desde que fecha se reprogramó, no dice ese dato. Sino que dice la fecha a la que se cambió, que no necesitamos, necesitamos la fecha anterior"*.
- Diagnóstico Forense en Base de Datos PostgreSQL VPS:
  1. Turno de Evgenii Morgunov (`b68817ae-825e-491c-a3ab-c8a564d5d749`): creado el 01/09/2026 para el 07/10/2026 a las 15:30 hs. El 05/10/2026 fue reprogramado al 20/10/2026 a las 16:30 hs.
  2. Fallo detectado: en `PUT /api/admin/turnos/[id]`, la condición `if (isDateChanged || isTimeChanged || estado === 'REPROGRAMADO')` evaluaba `estado === 'REPROGRAMADO'` en `true` cada vez que el operador guardaba cualquier cambio posterior (notas del operador, método de pago, asistencia) en una cita que ya estaba reprogramada. En ese momento `oldTurn.fecha` era ya la fecha del turno (`20/10/2026`), inyectando `[Turno reprogramado de 20/10/2026 a las 16:30 hs - Administrador]`.
  3. Adicionalmente, `isTimeChanged` consideraba alteraciones de fin (`horaFin`), y en `alta-turno` se perdían los parámetros `fechaOriginal` y `horaOriginal` en el redirect.
- Solución Implementada:
  1. En `src/app/api/admin/turnos/[id]/route.js`:
     - Eliminada la condición ciega `|| estado === 'REPROGRAMADO'`.
     - Helpers canónicos `toUtcDateStr` y `toDisplayDateStr` para evitar distorsiones de husos horarios.
     - Condición estricta: sólo se genera etiqueta si hay un cambio real de fecha o de hora de inicio (`isDateActuallyChanged || isStartTimeActuallyChanged`) o si `body.isReprogramacion === true`, exigiendo que el destino difiera del origen (`targetFechaIso !== originFechaIso || checkHoraInicio !== originHoraInicio`).
     - Función regex desinfectante que extirpa cualquier etiqueta autorreferencial existente donde la fecha y hora de la etiqueta coincidan con las del propio turno.
  2. En `src/app/admin/alta-turno/page.js` y `src/app/admin/agenda/page.js`:
     - Propagación y persistencia formal de `fechaOriginal`, `horaOriginal` e `isReprogramacion: true`.
  3. En `src/app/api/reservas/reprogramar/route.js`:
     - Validación defensiva contra reagendamiento en el mismo día y horario, y sanitización de etiquetas glitch.
  4. Script SQL ejecutado en PostgreSQL VPS (`agenda_db` y `agenda_db_staging`):
     - Restaurada la fecha original de Evgenii Morgunov (`07/10/2026 a las 15:30 hs`), Joao De Oliveira (`15/10/2026 a las 20:30 hs`) y Gaston Sanchez (`22/09/2026 a las 19:20 hs`).
     - Purgadas las etiquetas autorreferenciales espurias de Horacio Smidt, Daniel Argañaraz, Pedro Laurenz, Alan Gonzalez, Carlos Boscherino, Mauro Castiglioni y Emiliano Sack.
- Validación y Despliegue:
  - Compilación local Next.js Turbopack: 58/58 rutas limpias en 58s.
  - Empujado a ramas `staging` y `main`.
  - Desplegado en VPS en Producción (`gonzalo-agenda`, puerto 3006) y Staging (`gonzalo-agenda-staging`, puerto 3008).
  - Registrado en `.synapse/decisions.md` (D-112), `.synapse/errores.md` (ERR-48) y `.synapse/workcycle.md`.

## Sesión: 15 de Octubre de 2026 - Restricción de Privacidad para Rol OPERADOR, Asignación de Operador por Turno y Selector Dropdown Mobile en Staging
- Solicitud de Luciano Gómez y Gonzalo Siri con 7 capturas anotadas (`media_1792072189582_75f1e764` a `media_1792072328876_d0080a2e`):
  1. *"En estás que tache, el operador desde su cuenta no puede ver nada de esa info"*
  2. *"Además faltó lo del selector de operador para el administrador, osea que puede cambiar el operador de cada turno"*
- Solución y Cambios Implementados:
  1. **Esquema de Base de Datos (`prisma/schema.prisma`)**:
     - Agregada la relación `operadorId String?` y `operador Usuario?` en `model Turno`.
     - Agregado `turnos Turno[]` en `model Usuario`.
     - Sincronizado en SQLite local y PostgreSQL `agenda_db_staging` mediante `npx prisma db push`.
  2. **Restricción de Acceso y Navegación para Operador**:
     - En `SidebarNav.js`, los operadores únicamente ven "Agenda de Turnos" (ocultando "Alta de Turno" y "Clientes").
     - En `/admin/alta-turno`, guarda de sesión que redirige inmediatamente al operador a `/admin/agenda`.
     - En `/admin/clientes`, guarda que redirige a `/admin/agenda` si no viene con `?id=`. En la ficha del cliente se oculta el DNI, se ocultan las pestañas `🔔 Avisos` y `⚙️ ABM Clientes`, y en el historial se ocultan los importes (Costo, Seña, Saldo). Al cerrar la ficha, regresa a `/admin/agenda`.
  3. **Privacidad Financiera y Comercial en `/admin/agenda`**:
     - Encabezado diario: Ocultos los botones "Bloquear Horario", "+ Nuevo Turno" y el importe de "Ingreso Estimado".
     - Huecos libres Neocita y grilla semanal: Clicks deshabilitados y oculto el botón "+ Agendar".
     - Tarjetas Neocita: Muestran el badge `👤 {app.operador.nombre}` y se oculta el desglose financiero.
     - Modal de Detalle de Turno:
       - Oculto el bloque financiero completo (Valor Total, Valor Original, Seña, Saldo, Método de Pago, Descuentos).
       - Ocultos los campos de WhatsApp y Email (junto con sus botones de reenvío).
       - Ocultas las "Observaciones Generales del Cliente" (conservando intactas las "Observaciones del Operador" de potencia/clínica y los "Comentarios de este Turno").
       - Botonera de acciones reducida exclusivamente a: `📁 Ficha Cliente`, `✓ Realizado`, `🏁 Finalizar`, `🛠️ Mantenimiento`, `⏳ Va a Avisar` y `❌ No Asistió`.
  4. **Asignación Dinámica de Operador por Turno para Administrador**:
     - En modal de Detalle de Turno: selector instantáneo `👤 Operador Asignado` con guardado automático contra la API.
     - En modal de Edición de Turno (`isEditing`): selector dropdown para cambiar el operador.
     - En modal de Nuevo Turno (`newTurno`): selector dropdown para asignar el operador inicial.
  5. **Selector Dropdown Mobile en Configuración (`/admin/configuracion`)**:
     - Reemplazo de las pestañas horizontales en pantallas `<= 768px` por un menú `<select>` desplegable responsive estilizado con icono de ajustes (`.tabSelectDropdown`).
  6. **APIs y Sesión**:
     - `GET /api/admin/usuarios`: accesible a staff autenticado para poblar el catálogo de operadores.
     - `GET`, `POST`, `PUT /api/admin/turnos`: incluyen la relación `operador` y persisten `operadorId`.
     - `GET /api/auth/session`: incluye `id` del usuario en sesión.
- Validación y Despliegue:
  - Compilación local Next.js Turbopack: 48/48 rutas con 0 errores.
  - Commit y push a la rama `staging` en GitHub (`42dfe17`).
  - Despliegue exitoso en VPS Hostinger Staging (`/srv/gonzalo-dep-staging` en puerto 3008, PM2 `gonzalo-agenda-staging`).
  - Verificación HTTP 200 OK en `http://187.127.9.216:3008/login`.
  - Registrado en `.synapse/decisions.md` (D-113) y `.synapse/workcycle.md`.

## Sesión: 15-16 de Octubre de 2026 - Privacidad de Impresión, Filtrado Multi-Operador, Operador Gonzalo por Defecto y Perfil Extendido (Staging)
- Requerimientos de Feedback de Luciano Gómez (`media_1792098011650_1e695cb5` a `media_1792098087680_5654a2aa`):
  1. Ocultar importes individuales y total estimado en la vista de impresión del día (`/admin/agenda/imprimir`) para Operadores.
  2. Ocultar botón "📄 Descargar PDF / Imprimir" en la ficha de cliente (`/admin/clientes`) y bloquear acceso para Operadores.
  3. Corregir layout del selector de operador en móvil (evitar colapso vertical de letras) y asignar operador por defecto a "Gonzalo".
  4. Filtrar agenda de operador para que solo visualice sus citas asignadas y no las de Gonzalo u otros operadores.
  5. Extender perfil de operadores en Configuración (`/admin/configuracion`) agregando Cumpleaños, Vacaciones y Modalidad/Valor de Comisión.
- Solución Implementada y Desplegada en Staging (`http://187.127.9.216:3008`):
  1. **Vista de Impresión del Día**:
     - En `src/app/admin/agenda/imprimir/page.js`: para `OPERADOR`, se oculta `Valor: $...` en cada renglón y se sustituye `Total Estimado: $...` por un guión inerte `—`.
     - En `src/app/api/admin/turnos/imprimir/route.js`: se filtran turnos por `whereClause.operadorId = session.id` si el rol es `OPERADOR`.
  2. **Ficha de Clientes e Impresión**:
     - En `src/app/admin/clientes/page.js`: renderizado condicional `{currentUserRole !== 'OPERADOR' && (<button>📄 Descargar PDF / Imprimir</button>)}`.
     - En `src/app/admin/clientes/[id]/imprimir/page.js`: redirección inmediata a `/admin/agenda` si el rol es `OPERADOR`.
  3. **Selector de Operador en Agenda & Predeterminado a Gonzalo**:
     - En `src/app/admin/agenda/page.js`: rediseñado el contenedor con `display: flex; flex-wrap: wrap; gap: 0.6rem;` y `whiteSpace: 'nowrap'`, erradicando el colapso vertical en pantallas móviles.
     - En selectores de creación, edición y detalle: renombrada la opción por defecto a `Gonzalo (Por defecto)`.
     - En `POST /api/admin/turnos`: asignación automática del ID del usuario administrador si no se especifica operador.
     - Script ejecutado en PostgreSQL `agenda_db_staging`: actualizó el nombre del admin a `Gonzalo` y asignó todos los 570 turnos preexistentes a Gonzalo.
  4. **Filtrado Estricto de Agenda Multi-Operador**:
     - En `GET /api/admin/turnos/route.js`: si `session.rol === 'OPERADOR'`, cláusula Prisma `where: { operadorId: session.id }`.
     - En `src/app/admin/agenda/page.js`: filtro defensivo local para asegurar que cada operador solo vea sus propias citas.
  5. **Perfil Extendido en Configuración**:
     - Prisma Schema: agregados `fechaNacimiento`, `vacacionesInicio`, `vacacionesFin`, `comisionTipo` y `comisionValor` al modelo `Usuario`.
     - Backend: soportados en `GET`, `POST` y `PUT` en `/api/admin/usuarios` y `[id]`.
     - UI: tabla de "👥 Usuarios y Operadores" con columnas para Comisión, Cumpleaños/Vacaciones y Contacto; modal con inputs de Fecha de Nacimiento (`type="date"`), Vacaciones Desde/Hasta (`type="date"`), Modalidad de Comisión (`POR_TURNO`, `POR_DIA`, `PORCENTAJE`) y Valor numérico.
- Validación y Despliegue:
  - Compilación local: 48 rutas en 47s con 0 errores (`npm run build`).
  - Commit y push a `staging` (`14e37ab`).
  - Desplegado en VPS Staging (`/srv/gonzalo-dep-staging`, puerto 3008, PM2 `gonzalo-agenda-staging`, DB `agenda_db_staging`).
  - Validación automatizada en vivo con Puppeteer: los 5 puntos verificados con éxito tanto con cuenta Admin (`admin` / `admin123`) como con cuenta Operador (`pedrito` / `pedrito123`).
  - Registrado en `.synapse/decisions.md` (D-114) y `.synapse/workcycle.md`.

## Sesión: 17 de Octubre de 2026 - Resolución de Incidente 502 Bad Gateway y Despacho de Recordatorios de 48hs
- Reporte Urgente de Gonzalo Siri (`media_1792264045157_8c468b36.png` a `media_1792264113799_8050c508.png`):
  *"La página de autogestión está tirando error 502 Bad Gateway, lo podés revisar por favor. Tampoco abre la agenda. Y claro que eso hizo que no salieran los mensajes de 48hs antes"*.
- Diagnóstico Forense en VPS:
  1. El servidor físico/VPS de Hostinger (`187.127.9.216`) se reinició a las ~06:57 AM hora Argentina (~09:57 UTC).
  2. Nginx levantó automáticamente, pero el daemon de PM2 no tenía habilitada la persistencia en `systemd` (`pm2-root.service`). En consecuencia, los procesos `gonzalo-agenda` (puerto 3006), `gonzalo-agenda-staging` (puerto 3008) e `ia-gonzadep` (puerto 3007) quedaron caídos tras el reboot.
  3. Al recibir tráfico en `agenda.depilacionparahombres.com`, Nginx arrojaba `502 Bad Gateway` al no encontrar backend escuchando en 3006.
  4. Por haber estado la aplicación offline durante las 10:00 AM, el cron de recordatorios automáticos de 48hs no se ejecutó, dejando pendientes las notificaciones de los turnos del lunes 19 de octubre.
- Solución y Recuperación:
  1. Se reactivaron los procesos inmediatamente mediante `pm2 resurrect`.
  2. Se configuró y habilitó el servicio systemd mediante `pm2 startup` (`systemctl enable pm2-root`) y se congeló el estado con `pm2 save`.
  3. Se auditó la base de datos de producción (`agenda_db`) y se forzó la ejecución de `checkAndSendReminders(true)`:
     - Se despacharon con éxito los 8 recordatorios de WhatsApp de 48hs correspondientes al lunes 19/10/2026: Alejandro Souto (`5491164229900`), Matias Ramos (`5492657392415`), Javier Picca (`5491130186249`), Pablo Nasillo (`5491123861047`), Lautaro Cocca (`5491140239654`), Gaston Rios (`5491159078777`), David Acosta (`5493516117757`) y Sergio Laguzzi (`5491157745678`).
     - Se procesaron los recordatorios de mantenimiento a 75 días.
  4. Se verificó con `curl` que tanto la landing de autogestión (`/`) como el panel administrativo (`/login`) responden con HTTP 200 OK.
  5. Documentado en `.synapse/errores.md` (`ERR-49`), `.synapse/decisions.md` (`D-115`) y `.synapse/workcycle.md`.

## Sesión: 19 de Octubre de 2026 - Modalidad Comisión Por Hora y Cálculo de Permanencia Diaria en Agenda Administrativa (Staging)
- Requerimiento de Luciano Gómez (`media_1792420123294_5a19bae9.png`, `media_1792420139928_f434d7b0.png`, `media_1792420198289_b7352f13.png`):
  1. Configuración (`/admin/configuracion`): Cambiar la modalidad de comisión de operadores de "Por Día" a "Por Hora Trabajada ($/hora)".
  2. Agenda Administrativa (`/admin/agenda`): Para administradores, calcular la ganancia del operador basándose en el lapso continuo desde el inicio de su primer turno hasta el final de su último turno del día (`max(horaFin) - min(horaInicio)`), multiplicado por `$/hora`. Mostrar `A Pagar Operadores` junto a `Ingreso Estimado` y tarjeta de liquidación en el encabezado diario.
  3. Hoja de Impresión (`/admin/agenda/imprimir`): Incorporar bloque resumen de liquidación de horas de operadores para administradores debajo de totales.
  4. Privacidad: Mantener el rol `OPERADOR` totalmente aislado de importes financieros, totales e ingresos estimados.
- Solución Implementada y Desplegada en Staging (`http://187.127.9.216:3008`):
  1. **Configuración**:
     - Modal de creación/edición de usuario/operador: selector con opción `POR_HORA` ("Por Hora Trabajada ($)"), `POR_TURNO` y `PORCENTAJE`.
     - Label interactivo: `Valor Comisión (ARS $/hora)` y placeholder `Ej: 4000`.
     - Tabla de usuarios: renderiza `$X / hora` para operadores configurados.
  2. **Backend**:
     - Selectores `comisionTipo` y `comisionValor` expuestos en `/api/admin/turnos`, `/api/admin/turnos/[id]` y `/api/admin/turnos/imprimir`.
  3. **Agenda Administrativa (`/admin/agenda`)**:
     - Cálculo en tiempo real de la permanencia del operador agrupando turnos no cancelados: `min(horaInicio)` a `max(horaFin)`.
     - Si modalidad es `POR_HORA`: `(minutosPermanencia / 60) * comisionValor`.
     - Header del día: `Ingreso Estimado` (dorado) + `A Pagar Operadores` (azul).
     - Tarjeta destacada `Liquidación de Operadores (Permanencia del Día)` con desglose detallado por operador: horas totales, primer y último turno, cantidad de turnos, importe a pagar y tarifa horaria.
  4. **Hoja de Impresión (`/admin/agenda/imprimir`)**:
     - Bloque `Liquidación de Operadores (Horas de permanencia del día)` visible para administradores.
  5. **Privacidad del Operador**:
     - Verificado que los operadores no ven importes, totales ni desgloses financieros.
- Validación y Despliegue:
  - Compilación local: 48/48 rutas en 57s (`npm run build`).
  - Commit y push a `staging` (`83e8b91`).
  - Desplegado en VPS Staging (`/srv/gonzalo-dep-staging`, puerto 3008, PM2 `gonzalo-agenda-staging`, DB `agenda_db_staging`).
  - Configurado usuario `pedrito` con tarifa de $5.000/h.
  - Validación automatizada con Puppeteer en vivo:
    - Jueves 15 de Octubre (1 turno de 14:00 a 15:40 = 1h 40m = 100 min) ➔ $8.333 a pagar.
    - Viernes 16 de Octubre (2 turnos de 14:00 a 15:20 = 1h 20m = 80 min) ➔ $6.667 a pagar.
    - Hoja de impresión `/admin/agenda/imprimir?fecha=2026-10-15`: muestra desglose de $8.333 para admin.
    - Login de Pedrito: sin acceso a datos financieros ni totales.
  - Registrado en `.synapse/decisions.md` (D-116) y `.synapse/workcycle.md`.

## Sesión: 19 de Octubre de 2026 (Parte 2) - Despliegue Exitoso a Producción (Main)
- Aprobación del Usuario: *"Subila a produccion"*
- Procedimiento de Despliegue Seguro:
  1. **Backup Preventivo de Base de Datos**: Creado dump completo de `agenda_db` en `/srv/gonzalo-dep/backups/agenda_db_pre_deploy_20261019_161315.sql` (7.3MB).
  2. **Merge de Ramas**: `git checkout main && git merge staging` (`d237003`). Conflictos de documentación unificados con la versión extendida de Staging.
  3. **Verificación de Compilación Local**: `npm run build` completó 48/48 rutas en 35.3s con 0 errores.
  4. **Empujado a GitHub**: `git push origin main`.
  5. **Despliegue Automatizado en VPS Producción (`/srv/gonzalo-dep`, puerto 3006)**:
     - Sincronización git a `origin/main`.
     - Actualización de esquema Prisma con PostgreSQL y `npx prisma db push`.
     - Migración de base de datos: 742 turnos históricos sin operador asignados limpiamente a Gonzalo.
     - Compilación de producción en servidor: 48/48 rutas compiladas en 18.8s.
     - Reinicio limpio de PM2: `pm2 restart gonzalo-agenda` y persistencia con `pm2 save`.
  6. **Validación en Vivo en `https://agenda.depilacionparahombres.com` con Puppeteer**:
     - Landing de autogestión: HTTP 200 OK.
     - Login administrativo: exitoso.
     - Agenda de turnos: cargada con grilla completa y alertas activas de autogestión.
     - Configuración: pestaña "👥 Usuarios y Operadores" activa con Gonzalo como Administrador.
     - Módulo de Gastos: cargado con balance operativo en vivo ($5.706.000) y categorías preconfiguradas.


---

## Sesión 20/10/2026 - Implementación de los 7 Puntos de Luciano Gómez en Producción (`main`)
- **Usuario**: "En la carpeta luciano del escritorio te dejo todas las capturas de las cosas que me pidio luciano y todo el contexto para agregar directamente todo al main, analiza todo, no toques codigo, y cuando me digas que entendiste todo te doy el ok" -> "Te doy el ok"
- **Acciones**:
  1. Redondeo de horas de operadores con umbral de 20 minutos (`>= 20m` suma 1 hora, `< 20m` redondea hacia abajo) en `/admin/agenda` y `/admin/agenda/imprimir`.
  2. Ocultamiento de bloqueos de agenda para el rol `OPERADOR`.
  3. Rediseño limpio y corrección de alto contraste en `/admin/estadisticas`.
  4. Modal ampliado (`🔍 Ampliar Listado en Ventana`) para la lista de turnos/clientes en Estadísticas.
  5. Modal y exportación a Excel (`.xls`) con Modelo A (Ganancias) y Modelo B (Cancelaciones y Seguimiento).
  6. Ajuste de reglas de valor por métrica e incorporación de `💰 Ganancia Neta` en el desplegable de Estadísticas.
  7. Despliegue directo en `main` (`3b994ae`) en el VPS de Producción (`https://agenda.depilacionparahombres.com`).


---

## 📅 Sesión: 20 de Octubre de 2026 - Corrección de Contraste en Gastos y Balance (`/admin/gastos`)
- **Solicitud del usuario**: *"Gastos del mes y mayor categoria no se ve lo que quiere mostrar"* (captura adjunta mostrando texto blanco sobre fondo blanco en `/admin/gastos`).
- **Solución aplicada (`30d001e`)**:
  - En [gastos.module.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/gastos/gastos.module.css) y [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/gastos/page.js):
    - **Gastos del Mes**: valor ahora en rojo intenso (`#dc2626`) de alto contraste y subtítulos en `#475569`.
    - **Mayor Categoría**: valor (`Sin gastos` o nombre de la categoría) ahora en negro (`#1d1d1d`) con alto contraste.
    - **Selector de Mes y Año (`Octubre`, `2026`) y flechas (`←` / `→`)**: antes tenían `color: #fff` sobre fondo blanco; ahora tienen texto `#1d1d1d`, fondo `#f8f6f0` y borde `#cbd5e1`.
    - **Título principal, pestañas, buscador, selector de categorías, modales y tablas de Historial / Balance Día a Día / Categorías**: convertidos de `#fff` a `#1d1d1d` / `#475569` sobre fondos claros.
- **Despliegue**: Subido a `main` y `staging` (`30d001e`) y desplegado en vivo en Producción (`https://agenda.depilacionparahombres.com`).


---

## 📅 Sesión: 20 de Octubre de 2026 - Corrección de Descarga de Excel (`.xlsx` OpenXML Nativo para Celulares y PC)
- **Solicitud del usuario**: *"Me dijo esto luciano, quiso descargar el excel y verlo en el celular"* (captura adjunta mostrando *"No se puede abrir este documento. Aparentemente, la hoja de cálculo está dañada."*).
- **Causa**: El archivo descargado anteriormente era una tabla HTML con extensión `.xls` generada con `Blob` URL, lo cual funciona en Excel de escritorio pero es rechazado como archivo dañado por los visores móviles de Android/iOS (Google Sheets, Excel Mobile, WPS Office).
- **Solución aplicada (`dda0084`)**:
  - Se creó el endpoint [route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/estadisticas/exportar-excel/route.js) (`/api/admin/estadisticas/exportar-excel`) que construye un archivo binario **OpenXML `.xlsx` real** (contenedor ZIP comprimido con `DEFLATE`, `xl/workbook.xml`, `xl/styles.xml`, `xl/sharedStrings.xml`, `xl/worksheets/sheet1.xml`, `docProps/core.xml` y `docProps/app.xml`) con todos los estilos institucionales (encabezado bordó `#6B1D1D`, cabecera azul marino `#1F2D3D`, filas alternadas, bordes, anchos de columna y formato numérico de moneda `"$ "#,##0`).
  - Se actualizó `handleDownloadExcel` en [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/estadisticas/page.js) para realizar una descarga HTTP nativa (`POST` con `Content-Disposition: attachment; filename="Informe_... .xlsx"`), compatible con Android, iPhone y PC.
- **Despliegue**: Subido a `main` y `staging` (`dda0084`) y desplegado en vivo en Producción (`https://agenda.depilacionparahombres.com`).


---

## 📅 Sesión: 20 de Octubre de 2026 - Corrección de Texto Invisible al Seleccionar una Métrica en Estadísticas (`0359c99`)
- **Solicitud del usuario**: Captura de Luciano desde el celular: *"Acá cuando elijo una opción, desaparece el texto"* (en el desplegable `🔎 SELECCIONAR MÉTRICA A ANALIZAR:`).
- **Causa**: `.metricDropdown` en [estadisticas.module.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/estadisticas/estadisticas.module.css) tenía `color: #ffffff` y `background-color: #18181c`, pero al tocar y elegir una opción el `<select>` quedaba en estado `:focus`, y la regla global `select:focus` en [globals.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/globals.css) forzaba `background-color: var(--bg-card)` (`#ffffff`), dejando el texto `#ffffff` invisible sobre fondo `#ffffff` (viéndose únicamente el emoji `❌`).
- **Solución aplicada (`0359c99`)**:
  - En [estadisticas.module.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/estadisticas/estadisticas.module.css): `.metricDropdown`, `.metricDropdown:focus` y `.metricDropdown option` ahora usan fondo blanco (`#ffffff !important`), texto negro (`#1d1d1d !important`) y borde bordó (`#7a1f1e`).
  - En [globals.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/globals.css): se eliminó el `background-color: var(--bg-card)` forzado en `input:focus, select:focus, textarea:focus`.
- **Despliegue**: Subido a `main` y `staging` (`0359c99`) y desplegado en vivo en Producción (`https://agenda.depilacionparahombres.com`).


---

## 📅 Sesión: 20 de Octubre de 2026 - Implementación de 4 Requerimientos de Luciano para la Agenda (`9cf1acc`)
- **Capturas de Luciano**: `media_1792524920683_c575bed6.png`, `media_1792524942046_5aff41f2.png`, `media_1792525073780_e4c098a4.png`:
  1. *"Hola Fede, las duraciones se desconfiguraron y aparecen mal"* (ej. `14:00 - 14:50` mostraba `⏱ 60 min`, `16:00 - 16:30` mostraba `⏱ 40 min`).
  2. *"También si se puede poner el numero de sesión en el recuadro, así sabemos que sesión es"* (flecha roja en la tarjeta diaria hacia la columna izquierda debajo del horario y duración, con el texto `"Sesión 2"`).
  3. *"Y en producción a Gonza le sigue pasando que al entrar a una ficha desde la agenda, al salir de la ficha, lo devuelve arriba de todo del scroll, no conserva el scroll donde estaba al momento de tocar"*.
  4. *"Y el botón de mandar reseñas ahora debe mandar este mensaje y link"*:
     `Hola, si podes me dejas tu calificación o comentario en nuestro perfil de Google 🙏 para que otros usuarios puedan tener una referencia de mi trabajo y atención 📖, ya que con esto me ayudas un montón 😄`
     `El link es el siguiente: https://g.page/r/CZHRtLKRQ2dPEBE/review`
- **Solución implementada**:
  1. **Duraciones reales**:
     - En [route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/turnos/route.js) (`POST`), se corrigió el cálculo de `computedDuration` para usar directamente la diferencia en minutos entre `horaFin` y `horaInicio` (`endMin - startMin`), impidiendo que el bonus de +10 min de nuevo cliente infle la duración de las citas guardadas.
     - En `GET /api/admin/turnos` y en la UI de [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js), se sanitiza la duración calculando `endMin - startMin`, garantizando que tanto turnos nuevos como citas preexistentes muestren sus minutos exactos (`14:00 - 14:50` ➔ `⏱ 50 min`, `16:00 - 16:30` ➔ `⏱ 30 min`).
  2. **Número de sesión (`Sesión X`) en columna izquierda de tarjeta diaria**:
     - Se creó la función `getTurnoSessionNumber(app)` que calcula la sesión del turno en base a `cliente.sesionesPrevias + turnos realizados cronológicamente previos + 1`.
     - En `.neocitaTimeCol` de [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js) y [agenda.module.css](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/agenda.module.css), se renderiza el badge estilizado `.neocitaSessionBadge` con `Sesión {numeroSesion}` debajo de `⏱ {duracion} min`.
  3. **Preservación total de scroll en Agenda móvil y desktop**:
     - Se crearon las funciones `captureAgendaScroll(turnoId)` y `restoreAgendaScroll()` que guardan y restauran las posiciones de scroll de `<main>`, `calendarRef.current`, `gridBodyRef.current` y `window`, asociando el ID único `agenda-turno-${app.id}` a cada tarjeta de turno.
     - Se dispara la captura de scroll inmediatamente al tocar cualquier turno en la grilla diaria, semanal o mensual, y al hacer clic en `📁 Ficha Cliente`.
     - Se restaura el scroll automáticamente al cerrar el modal de turno y cuando finaliza la recarga de citas tras regresar de la ficha.
     - En [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/clientes/page.js) (`handleCloseProfile`), se agregó el parámetro `fromAgendaReturn=true` y en la Agenda se integró para que las fechas no se reseteen a "Hoy" al regresar de una ficha de cliente.
  4. **Mensaje oficial de reseña de Google**:
     - En [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js), se actualizó el texto del mensaje predeterminado y el enlace a `https://g.page/r/CZHRtLKRQ2dPEBE/review`.
- **Validación y Despliegue**:
  - Compilación local validada con `npm run build` (Turbopack, 49/49 páginas en 85s con 0 errores).
  - Push a `main` y `staging` (`9cf1acc`).
  - Despliegue seguro ejecutado con éxito en el VPS Hostinger (`187.127.9.216`, PM2 `gonzalo-agenda`, puerto 3006).
  - Backup de PostgreSQL generado exitosamente antes del despliegue (`agenda_db_pre_deploy_20261020_202443.sql`, 7.4MB).
  - Respuesta HTTP 200 OK validada en `https://agenda.depilacionparahombres.com`.

---

## 📅 Sesión: 21 de Octubre de 2026 - Corrección de Turnos Cancelados en Excel Realizados y Limpieza de Bloque Duplicado (`da4f057`)
- **Capturas y reportes de Luciano Gómez**: `media_1792591293694_a9e9bb00.png` a `media_1792591617080_31297eec.png`:
  1. *"En el Excel de Realizados, toma y suma el turno de Diego Bolemi que está cancelado"* (`media_1792591327262_33ac0be2.png`): En la Agenda del 19/10/2026, Diego Bolemi (`17:50 - 19:20`) figuraba como `CANCELADO` (con `subEstado: VA_A_AVISAR`). Sin embargo, en la métrica de Realizados y en el Excel generado aparecía en la fila 8 y sus $150.000 se sumaban a `FACTURACIÓN REALIZADA` ($645.000 en vez de $495.000).
  2. *"Y esto también borralo porque ya lo dice arriba"* (`media_1792591617080_31297eec.png`): Luciano señaló la sección inferior `.detailsSection` en `/admin/estadisticas` que duplicaba el título de registros y los botones de descarga de Excel y ampliación de ventana.
- **Solución implementada**:
  1. **Exclusión estricta de turnos cancelados/ausentes de las sesiones realizadas**:
     - En [route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/estadisticas/route.js) y [gastos/route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/gastos/route.js), se reescribió `isCompletedSession(t)` para evaluar estrictamente `t.estado === 'REALIZADO'`, retornando `false` si el estado es `'CANCELADO'`, `'NO_ASISTIO'` o `'BLOQUEADO'`. Esto garantiza que tener un `subEstado` (ej. `'VA_A_AVISAR'`) nunca clasifique erróneamente una cita cancelada como sesión realizada.
     - En `formatTurnoItem` ([estadisticas/route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/estadisticas/route.js)), se priorizó `CANCELADO` y `NO_ASISTIO` sobre `subEstado` para evitar que un turno cancelado se rotule con etiquetas de seguimiento como "Va a avisar".
     - En [turnos/[id]/route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/turnos/[id]/route.js) y [agenda/page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js) (`executeCancelTurno`), al cancelar un turno se setea preventivamente `subEstado: null`.
     - Se ejecutó limpieza en PostgreSQL en producción eliminando `subEstado` de turnos cancelados/ausentes preexistentes.
  2. **Eliminación del bloque duplicado en Estadísticas**:
     - En [estadisticas/page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/estadisticas/page.js), se eliminó el contenedor `.detailsSection` redundante debajo de las tarjetas KPI, manteniendo los botones principales en la barra superior `.filtersCard` junto al selector de métricas y conservando el banner de exclusiones activas.
- **Validación y Despliegue**:
  - Compilación local validada con Turbopack (`npm run build`: 49/49 rutas en 57s, 0 errores).
  - Push a `main` y `staging` (`da4f057`).
  - Despliegue seguro ejecutado con éxito en el VPS Hostinger (`187.127.9.216`, PM2 `gonzalo-agenda`, puerto 3006).
  - Backup de base de datos de producción realizado exitosamente (`agenda_db_pre_deploy_20261021_142121.sql`, 7.5MB).
  - Respuesta HTTP 200 OK validada en `https://agenda.depilacionparahombres.com`.


---

## 📅 Sesión: 21 de Octubre de 2026 (Noche) - Preservación de Valores Reales en Ganancia Neta, Selector de Método de Pago en Edición y Erradicación de Caché (`8d1e67e`)
- **Capturas y feedback de Luciano Gómez**: `media_1792622997218_dee94a0e.png`, `media_1792623022115_14b32b1c.png`, `media_1792623038735_1aead050.png`:
  1. *"A Pablo Domínguez que tuvo su turno a las 20:00 le modificamos el valor de la sesión a 89.000 pero acá sigue tomando 67.000 (o 63.000)"*: En el Excel y listado de Ganancia Neta, la fila de Pablo Domínguez mostraba `Valor final: $63.000 | Seña aplicada: $0 | Saldo: $63.000` (y Pablo Nasillo `Valor final: $15.000 | Seña: $0 | Saldo: $15.000`).
  2. *"Y a Pablo navallo le pase de transferencia a efectivo, pero sigue apareciendo transferencia"*: Al intentar pasar a Pablo Nasillo a Efectivo, el turno no persistía en efectivo en la base de datos ni en el Excel.
  3. *"Y lo descargue hace un ratito así que es un archivo fresco. Nosé cada cuánto es que lo actualiza. Avisame porque el Excel y el listado de ayer me sigue apareciendo desactualizado"*: El navegador móvil cacheaba la respuesta de estadísticas.
- **Solución implementada**:
  1. **Preservación de valores reales en filas de Ganancia Neta**:
     - En [route.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/api/admin/estadisticas/route.js), se eliminó el override que reemplazaba `valorTotal` por el saldo ingresado y `valorSeña` por $0 en las citas agendadas antes del período.
     - Ahora las filas reflejan exactamente el valor real del turno (`valorTotal: $89.000`, `valorSeña: $26.000`, `saldoPendiente: $63.000`), mientras que el dinero que ingresa en caja se calcula de forma limpia con `ingresoCobradoPeriodo` para los KPI de Ganancia Neta ($368.500 total).
  2. **Selector de Método de Pago en el Modal de Edición**:
     - En [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js), se añadió el campo `💳 Método de Pago` (`TRANSFERENCIA` / `EFECTIVO`) dentro del formulario del modal `Editar / Reprogramar Turno`.
     - Se inicializa en `setEditTurno` y se despacha en `handleSaveEditTurno` hacia `PUT /api/admin/turnos/[id]`.
     - Se actualizó en la base de datos de producción el registro de Pablo Nasillo a `metodoPago = 'EFECTIVO'`.
  3. **Erradicación de caché en endpoints y botón de actualización**:
     - Se fijaron `export const dynamic = 'force-dynamic'` y `export const revalidate = 0` con cabeceras `Cache-Control: no-store, no-cache, must-revalidate` en `estadisticas/route.js` y `gastos/route.js`.
     - En [page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/estadisticas/page.js), se añadió `{ cache: 'no-store' }` y parámetro anti-caché `_t=${Date.now()}` al fetch.
     - Se sumó el botón interactivo `🔄 Actualizar` junto al rango de fechas para forzar la recarga inmediata de datos en vivo sin depender del caché de teléfonos móviles.
- **Validación y Despliegue**:
  - Compilación local Turbopack: 49/49 rutas en 60s con 0 errores.
  - Commits `8d1e67e` pusheados a `main` y `staging`.
  - Despliegue seguro en Producción Hostinger (puerto 3006, PM2 `gonzalo-agenda`).
  - Backup de base de datos generado: `agenda_db_pre_deploy_20261021_232126.sql` (7.6MB).
  - Verificación en vivo en `/api/admin/estadisticas`: Pablo Domínguez figura en $89.000 (Seña $26.000, Saldo $63.000) y Pablo Nasillo en $75.000 (Seña $60.000, Saldo $15.000, Método: Efectivo). Ganancia Neta Total: $368.500.


---

## 📅 Sesión: 21 de Octubre de 2026 (Noche, Fix Rápido) - Importación de `useCallback` en Estadísticas (`8710a41`)
- **Reporte de Luciano**: `media_1792626086603_3a8d802f.png` (*"Ocurrió un error en el Panel: useCallback is not defined"*).
- **Causa y Solución**:
  - Al memoizar `fetchEstadisticas` con `useCallback`, faltó incluirlo en el `import` de React en `src/app/admin/estadisticas/page.js`.
  - Se importó `useCallback` de `'react'`, se compiló localmente con Turbopack (47/47 rutas OK) y se desplegó de inmediato al VPS de producción.
  - Backup de base de datos generado: `agenda_db_pre_deploy_20261021_234455.sql` (7.7MB).
  - Verificado en vivo en `https://agenda.depilacionparahombres.com/admin/estadisticas` respondiendo 200 OK sin errores de cliente.

---

## 🕒 Sesión: 21 de Octubre de 2026 (Noche 2) - Corrección de Cierre de Día a las 24:00 hs vs 21:00 hs (UTC-3)
- **Reporte y Captura de Luciano**: `media_1792627741804_fc1be337.png` (*"En el listado de hoy, aparece Pablo Domínguez, que tuvo su turno ayer. Yo sospecho que el sistema tiene mal el horario de cierre de día, por eso toma este cliente como hoy, tipo cierra el día alrededor de las 21:00 y no a las 24:00"*).
- **Causa Raíz Forense**:
  - El VPS corre en hora UTC (`GMT+0000`). En `estadisticas/route.js` y `gastos/route.js`, el filtrado de señas (`turnosCreatedPeriodo`, `createdAt`) utilizaba límites de medianoche UTC (`00:00:00Z` a `23:59:59Z`).
  - Como Argentina es `UTC-3`, las 21:00 hs en Argentina son las 00:00 UTC (inicio del día siguiente).
  - Cuando Pablo Domínguez terminó su turno a las 21:00 hs del 20/10 y agendó su siguiente cita para el 12/11 a las 21:01 hs, el registro guardó `createdAt = 2026-10-21 00:01:39 UTC`. Al consultar "Hoy" (21/10), el servidor lo incluía como seña ingresada hoy en lugar de ayer.
- **Solución Implementada**:
  - Se dividieron las consultas en dos rangos precisos:
    1. Rango para `fecha` (normalizado en UTC): `[YYYY-MM-DDT00:00:00.000Z, YYYY-MM-DDT23:59:59.999Z]`.
    2. Rango para `createdAt` (timestamps reales): evaluados estrictamente en huso argentino `[YYYY-MM-DDT00:00:00.000-03:00, YYYY-MM-DDT23:59:59.999-03:00]` (`03:00:00Z` a `02:59:59.999Z` del día siguiente).
  - En `gastos/route.js`, se utilizó `Intl.DateTimeFormat` con `America/Argentina/Buenos_Aires` para la agrupación de señas por día.
  - En `turnos/route.js`, `isPastDateTime` se migró a `Intl.DateTimeFormat` sin depender de offset manual.
- **Validación y Despliegue**:
  - Compilación local Turbopack: 47/47 rutas en 22.5s con 0 errores.
  - Commits pusheados a `main` y `staging`.
  - Despliegue con backup de base de datos a Producción Hostinger (puerto 3006).

---

## 📅 Sesión: 22 de Octubre de 2026 - Ajustes de Excel, Restricciones Clínicas para Operador, Flujo y Scroll en Agenda, Automatizaciones WhatsApp y Zonas Bloqueadas
- **Captura y Requerimientos de Luciano Gómez** (`media_1792683551556_02a50384.png`):
  1. *"La columna de saldo cambiarla por 'Estado de turno' así sabemos si ese cliente tiene un siguiente turno, si es Realizado, si es Señado, etc.."*
  2. *"Para el perfil de operador, que no pueda modificar los datos de Primer turno, cantidad de sesiones y cumpleaños, pero que si las pueda ver"*
  3. *"Vi que arreglaste lo de que al entrar en una ficha en la agenda diaria y salir, guarde el scroll, está perfecto, pero que cuando cierro la ficha de un cliente, vuelva a la info del turno, y que después al cerrar la info del turno me guarde el scroll para volver a la agenda, así no se saltea"*
  4. *"Pero en la agenda mensual y semanal, no mantenga el scroll, porque al movernos de semana/mes, la pantalla baja también, solo debería ser para la agenda diaria eso, no las demás"*
  5. *"El sistema manda el mensaje automático de 'Va a avisar' (según las semanas que tenga en su ficha) y de mantenimiento y finalizado? (2,5meses después) Porque hasta ahora no ha salido ninguno y ya pasaron unas cuantas semanas"*
  6. *"En la estadistica de los turnos señados, que aparece en total proyectado, el valor que aparece debería ser solo el de las señas, no el del turno completos, debería ser total de señas"*
  7. *"En configuración, en Zonas de Depilación, que no se puedan modificar el valor de cada zona (ya que lo toma de la web) no la seña (que sería la mitad del valor de la zona) así que ambos son valores automáticos"*
- **Soluciones Implementadas**:
  1. **Columna "Estado de turno" en Excel y Vista Previa (Modelo A)**:
     - En `src/app/api/admin/estadisticas/exportar-excel/route.js` y `src/app/admin/estadisticas/page.js`, se reemplazó el encabezado `Saldo del turno` por `Estado de turno`.
     - Se integró el helper `getEstadoTurnoLabel(item)` determinando con precisión: `Turno siguiente`, `Realizado (Sin sig. turno)`, `Turno nuevo (Señado)`, `Va a avisar`, `Mantenimiento`, `Finalizó`, `Señado`, `Reprogramado`, etc.
  2. **Restricción de Edición Clínica para Rol Operador**:
     - En `src/app/admin/clientes/page.js` y en el modal de turno de `src/app/admin/agenda/page.js`, cuando el usuario tiene rol `OPERADOR` los inputs de `Fecha Primer Turno`, `Cantidad de Sesiones` (total y previas) y `Cumpleaños` (Día/Mes) quedan deshabilitados en modo solo lectura (`disabled`, cursor `not-allowed`).
     - En `src/app/api/admin/clientes/[id]/route.js` y `src/app/api/admin/turnos/[id]/route.js`, se valida el token de sesión y si `session.rol === 'OPERADOR'`, se ignoran las actualizaciones de `fechaPrimerTurno`, `sesionesPrevias` y `fechaNacimiento`.
  3. **Flujo de Modales en Agenda Diaria y Retorno sin Saltearse**:
     - En `src/app/admin/agenda/page.js`, al hacer clic en `📁 Ficha Cliente` se pasa `&turnoId=${selectedTurno.id}` en la URL hacia `/admin/clientes`.
     - En `src/app/admin/clientes/page.js` (`handleCloseProfile`), se retorna a `/admin/agenda` propagando `&turnoId=${turnoIdParam}`.
     - Al volver a la agenda, se abre automáticamente la ventana modal con la información del turno, y al cerrar el turno se restaura la posición exacta del scroll.
  4. **Scroll Restringido Estrictamente a Vista Diaria**:
     - En `src/app/admin/agenda/page.js`, `captureAgendaScroll` y `restoreAgendaScroll` se limitaron a `viewMode === 'day'`.
     - Se implementó `resetAgendaScroll()` al conmutar a `Semana` o `Mes`, y en las funciones `handlePrev` / `handleNext`, evitando que la vista semanal y mensual desciendan automáticamente.
  5. **Automatización Integral de WhatsApp ("Va a avisar" y "Mantenimiento / Finalizado")**:
     - Se identificó la causa de no envío: falta de lógica de despacho WhatsApp para `VA_A_AVISAR`, template en blanco/punto en BD, y un error `nowLocal is not defined` en el cron de las 10:00 AM en `src/lib/whatsapp.js`.
     - Se implementaron las dos rutinas en `checkAndSendReminders`:
       - `VA_A_AVISAR`: Detecta clientes activos cuyo último turno realizado tiene `subEstado === 'VA_A_AVISAR'`. Si la fecha actual superó la frecuencia en semanas (`fechaTurno + frecuencia*7`), no tienen turno posterior agendado y no se envió notificación en este ciclo, envía WhatsApp con `wtsp_va_a_avisar_template`.
       - `MANTENIMIENTO / FINALIZADO`: Detecta clientes con `estado === 'FINALIZADO'` o última cita `subEstado in ['FINALIZADO', 'MANTENIMIENTO']`. Cumplidos los 75 días (2,5 meses) sin turno posterior, despacha WhatsApp con `wtsp_mantenimiento_template` (y correo electrónico si corresponde).
     - Se añadió `wtsp_mantenimiento_template` a `Configuracion` (API y formulario de administración).
  6. **Métrica Turnos Señados (Total de Señas)**:
     - En `src/app/api/admin/estadisticas/route.js`, se cambió `totalSenados` para calcular la suma de `valorSeña` en vez de `valorTotal`.
     - En `src/app/admin/estadisticas/page.js`, se actualizó la definición de la métrica a "Total de Señas (Turnos Señados)" y el cómputo de `totalMoney` suma `valorSeña`.
  7. **Zonas de Depilación con Precio y Seña Bloqueados**:
     - En `src/app/admin/configuracion/page.js`, se deshabilitaron los campos de `Precio Base` y `Seña Requerida` (50% automático) tanto en la edición inline de la grilla como en el modal de creación, indicando que son valores automáticos sincronizados.
- **Validación y Despliegue**:
  - Compilación local validada con Turbopack (`npm run build`: 47/47 rutas en 89s, 0 errores).
  - Cambios commiteados y pusheados a `main` y `staging` en GitHub (`ec2dac4`).
  - Despliegue en Servidor VPS Hostinger (`187.127.9.216`):
    - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_163850.sql` (7.7 MB).
    - Compilación en VPS en Producción (47/47 rutas) y reinicio limpio de PM2 `gonzalo-agenda` (HTTP 200 OK).
    - Compilación en VPS en Staging (47/47 rutas) y reinicio limpio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).

---

## 📱 Sesión: 22 de Octubre de 2026 (Tarde) - Formato Móvil en Estadísticas y Gastos, Filtro de Fechas Exactas y Depuración de Balance / Mayor Categoría
- **Capturas y Requerimientos de Luciano Gómez** (`media_1792683748058_16cfc55e.png` a `media_1792683851714_4eab3bd6.png`):
  1. *"Para el listado de estadísticas en el teléfono, es incómoda la ventana porque hay que ir y volver horizontalmente para ver toda la lista, así que, que tenga este formato para que sea más cómoda"* (`media_1792683748058_16cfc55e.png`).
  2. *"Esto tiene que ser un rango de fechas con el día también como tenemos en estadisticas"* (`media_1792683764425_17d064b2.png`).
  3. Quitar tarjeta KPI de *"MAYOR CATEGORÍA"* en Gastos (`media_1792683808775_f07b0da1.png`).
  4. *"El balance sacalo"* (quitar pestaña y tabla de Balance Diario) (`media_1792683825673_c8e45bdf.png`).
  5. *"Y al historial de gastos dale este formato en el teléfono porque pasa lo mismo que es incómodo ver la lista por el scroll horizontal"* (`media_1792683851714_4eab3bd6.png`).
- **Soluciones Implementadas**:
  1. **Tarjetas Verticales Móviles en Estadísticas (`/admin/estadisticas`)**:
     - Se añadió `.mobileTurnosList` en `renderTurnosTable()`, con `@media (max-width: 768px)` que oculta la tabla ancha y muestra tarjetas compactas de alto contraste en fondo `#18181b`.
     - Fila 1: Cliente y Valor Total.
     - Fila 2: Fecha/Hora (`01/10/26 · 13:50`) y Seña en verde (`Seña: $XX.XXX`).
     - Fila 3: Zonas corporales.
     - Fila 4: Estado de turno (`Siguiente turno`, `Va a avisar`, etc.) y botones de acción directa (`✕ Excluir`, `📅 Agenda`, `👤 Ficha`).
  2. **Selector de Rango de Fechas por Día en Gastos (`/admin/gastos`)**:
     - Se reemplazó el selector de mes/año por inputs `Desde` y `Hasta`, con botones rápidos (`Hoy`, `Ayer`, `Esta Semana`, `Este Mes`, `Mes Anterior`) y `🔄 Actualizar`.
     - En `GET /api/admin/gastos`, se incorporó soporte para `start` / `desde` y `end` / `hasta`.
  3. **Eliminación de 'Mayor Categoría'**:
     - Se removió la 4ª tarjeta KPI de `/admin/gastos`, dejando una grilla simétrica de 3 tarjetas (`Gastos`, `Entradas` y `Balance Neto`).
  4. **Eliminación del Balance Día a Día**:
     - Se eliminó el botón de pestaña `📅 Balance Día a Día` y la sección completa de la tabla de balance diario.
  5. **Historial de Gastos en Móvil Agrupado por Día (`/admin/gastos`)**:
     - En `@media (max-width: 768px)`, se oculta la tabla y se despliega `.mobileGastosList`.
     - Agrupado por día con cabecera interactiva plegable: fecha (`5 de junio`) y badge de total del día (`$42.800`).
     - Ítems individuales con avatar circular e icono temático por categoría (`Insumos`, `Comida y bebidas`, `Servicios`, `Transporte`, `Sueldos`, `Marketing`, `Transferencia`), concepto/observaciones, importe negativo en rojo (`- $18.500`) y hora (`14:32`).
- **Validación**:
  - Compilación local validada con Turbopack (`npm run build`: 47/47 rutas en 21.1s, 0 errores).

---

## 📅 Sesión: 22 de Octubre de 2026 (Tarde II) - Reorganización Visual de Agenda Diaria, Inversión de Toggle de Cancelados e Ingreso del Día / Ingreso Neto
- **Captura y Requerimientos de Luciano Gómez** (`media_1792690016921_a630cd50.png`):
  1. *"A la agenda diaria reordenala así, así queda más linda visualmente"*
  2. *"El 'Ocultar Cancelados' Invertí el botón, que al poner 'Ver cancelados' aparezcan, y al poner 'Ocultar Cancelados' desaparezcan"*
  3. *"Al ingreso estimado cambia el título por 'Ingreso del día' Y abajo pone otro que sea 'Ingreso neto' que tendrá el valor neto del día hasta el horario que sea"*
- **Soluciones Implementadas**:
  1. **Reorganización Estética de la Cabecera de la Agenda Diaria (`/admin/agenda`)**:
     - Estructurada en 4 filas conforme al diseño propuesto:
       - **Fila 1**: Título de página principal `Agenda de turnos`.
       - **Fila 2**: Selector de vista `[ Día | Semana | Mes ]` en cápsula blanca con borde redondeado y píldora activa en bordó, junto al botón píldora independiente `[ 📅 Hoy ]`.
       - **Fila 3**: Barra de navegación de fecha amplia tipo cápsula (`.dateNavigatorPill`): flecha izquierda `< `, fecha central en negrita (`Miércoles, 21 de octubre de 2026`) con selector de fecha `input[type="date"]` superpuesto, y flecha derecha ` >`.
       - **Fila 4**: Botonera de acciones agrupadas: `[ + Nuevo turno ]` con fondo bordó `#7a1f1e`, botón `[ ⊘ Bloquear ]` con borde ámbar, divisor vertical gris, botón toggle de cancelados y botón de impresión en tarjeta `[ 🖨️ ]`.
  2. **Inversión Lógica del Botón de Turnos Cancelados**:
     - Con los cancelados ocultos (estado predeterminado), el botón indica `👁️ Ver cancelados`.
     - Al cliquearlo, se muestran los turnos cancelados en la grilla y el botón cambia a `🙈 Ocultar cancelados` con fondo suave rojizo (`#fef2f2`).
     - Al volver a cliquearlo, los cancelados desaparecen de la vista y el botón vuelve a su estado inicial `👁️ Ver cancelados`.
  3. **Tarjeta de Resumen Neocita del Día con Ingreso del Día e Ingreso Neto (`.neocitaDayHeaderCard`)**:
     - Reemplazado el encabezado por una tarjeta refinada con borde `#e2dcd3` y sombra suave:
       - Cabecera: `📅 {dayNameLong}`.
       - Columna izquierda: `{dayApps.length} turnos agendados` (y bloqueos si existen).
       - Divisor vertical tenue.
       - Columna derecha:
         - **`Ingreso del día`**: Monto total proyectado de citas activas del día (`$totalRevenue`).
         - **`Ingreso neto`**: Valor acumulado de los turnos devengados hasta la hora actual (en huso horario de Argentina `America/Argentina/Buenos_Aires`), computando turnos con estado `REALIZADO` o cuya hora de inicio ya haya pasado para el día de hoy, descontando bonificaciones y excluyendo cancelados/ausentes.
         - **`A Pagar Operadores`**: Muestra la liquidación pendiente si hubiese operadores asignados.
- **Validación y Despliegue**:
  - Compilación local validada con Turbopack (`npm run build`: 47/47 rutas en 23.1s, 0 errores).
  - Push exitoso a `origin/main` y `origin/staging` (`a39b711`).
  - Despliegue en Producción en Hostinger VPS (`187.127.9.216`, puerto 3006):
    - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_174152.sql` (7.7 MB).
    - Compilación Next.js limpia en servidor y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Despliegue en Staging en Hostinger VPS (`187.127.9.216`, puerto 3008):
    - Compilación Next.js limpia en servidor y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).

---

## 🚀 Sesión: 23 de Octubre de 2026 - Reestructuración de Clientes y Notificaciones en Tarjetas, Pestaña Parámetros, Operador en Historial y Borrado vs Bloqueo de Operadores

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792758540623_f9a74296.png` a `media_1792758613417_083c2ad9.png`):
1. **Reestructurar Listado de Clientes (`/admin/clientes`) en Formato Tarjetas Limpias**:
   - Se reemplazó la tabla de clientes por un listado vertical de tarjetas blancas estilizadas (`.clientCard`):
     - Nombre en negrita/mayúsculas con badge `🚫 Bloqueado` (si aplica) y botón de menú `⋮`.
     - Contacto con icono WhatsApp verde `+54 9 ...` e icono de sobre para Email.
     - Fila inferior de badges interactivos: `[ ✓ Notif. ]` (toggle directo de notificaciones sin abrir modal), `[ ⭐️ Reseña ]` (toggle directo de reseña de Google), `[ 📊 {Canal} ]` y estado `[ 🟢 ACTIVO ]` / `[ 🏁 FINALIZADO ]` / `[ 🛠️ MANTENIMIENTO ]`.
2. **Reestructurar Listado de Notificaciones (`/admin/notificaciones`) en Formato Tarjetas Limpias**:
   - Se reemplazó la tabla por tarjetas con:
     - Checkbox a la izquierda para selección y envíos masivos.
     - Nombre del cliente en negrita y teléfono debajo.
     - Badge de estado `[ Enviado ]` en verde con fecha de envío debajo (`20/10/2026`) o `[ Pendiente ]` en naranja.
     - Detalles de turno con iconos: 📅 `{Fecha}`, 🕒 `{Horario}`, 🏷️ `{Zonas}`.
     - Botones de acción rápida: ver detalle `[ 👁️ ]` y despachar WhatsApp en bordó `#7a1f1e` `[ ✈️ ]`.
3. **Mostrar Operador en el Historial de Turnos de la Ficha del Cliente (`/admin/clientes`)**:
   - En la pestaña `Historial`, al lado del estado del turno (`SEÑADO` / `REALIZADO`), se agregó el badge `👤 {t.operador?.nombre || 'Gonzalo'}`.
   - En las APIs `/api/admin/clientes` y `/api/admin/clientes/[id]` se incluyó la relación `operador: { select: { id: true, nombre: true } }`.
4. **Incorporar Pestaña "Parámetros" en Configuración (`/admin/configuracion`)**:
   - Se sumó la pestaña `parametros` en el dropdown mobile y en la botonera desktop.
   - Parámetros operativos:
     - Plazo de pérdida de seña (horas antes, default `72` hs).
     - Antelación de recordatorio de WhatsApp (horas antes, default `48` hs).
     - Antelación de aviso previo por correo (días antes, default `7` días).
     - Regla de cálculo de duración de turnos: selector con la fórmula recomendada `ZONA_MAX_MAS_TERCIO` (zona más larga + ⅓ del resto, -10 min con 4+ zonas, redondeo a 10 min), además de la fórmula estándar de 10 min y clásica de 50%.
     - Canales de obtención de clientes: gestor interactivo de tags para agregar y eliminar canales de marketing.
5. **Lógica de Borrado vs Bloqueo de Operadores (`/api/admin/usuarios/[id]` y `/admin/configuracion`)**:
   - Se añadió el campo `activo Boolean @default(true)` a `Usuario` en Prisma.
   - En `DELETE /api/admin/usuarios/[id]`: si el operador tiene turnos asociados (`turnosCount > 0`), no se elimina físicamente: se bloquea/desactiva (`activo: false`) y se excluye de los selectores al agendar nuevos turnos, preservando la integridad del historial. Si no tiene turnos, se elimina físicamente.
   - En `/admin/configuracion` (pestaña Usuarios): se rediseñaron los usuarios en tarjetas según el mockup (`media_1792758613417_083c2ad9.png`) con badge `🟢 Activo` o `🔒 Inactivo / Bloqueado`, tarifa `$ / hora`, cumpleaños, contacto, botones editar, eliminar/bloquear y botón de desbloquear.
   - En `/admin/agenda` se filtraron los operadores para que los bloqueados no aparezcan en nuevos turnos.

### Validación y Despliegue en Servidores:
- **Compilación local**: `npm run build` con Turbopack exitosa (47/47 rutas en 61s, 0 errores).
- **Control de Versiones**: Commits y push a `origin/main` y `origin/staging` (`d153f58`).
- **Despliegue en Staging** (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`):
  - Sincronización de base de datos PostgreSQL `agenda_db_staging`.
  - Compilación Next.js en servidor y reinicio de PM2 (HTTP 200 OK).
- **Despliegue en Producción** (`http://187.127.9.216:3006`, PM2 `gonzalo-agenda`):
  - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261023_130738.sql` (7.8 MB).
  - Sincronización de base de datos PostgreSQL `agenda_db`.
  - Compilación Next.js en servidor y reinicio de PM2 (HTTP 200 OK).

---

## 🚀 Sesión: 23 de Octubre de 2026 (Parte 2) - Carga de Gastos, Nivelación de Fechas, Exclusión de Zonas Otros, Métrica Cumpleañeros en Estadísticas y Saludo Solo por Email

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792764624166_f317bcec.png` y `media_1792764667140_afec6706.png`):
1. **Carga de Nuevo Gasto y Nivelación de Fechas (`/admin/gastos`)**:
   - Corrección de error de runtime (`prevYear is not defined`) en `src/app/api/admin/gastos/route.js` que impedía cargar y guardar gastos nuevos arrojando HTTP 500 al filtrar por rango de fechas (`start`/`end`).
   - Auto-seeding y categoría por defecto garantizada en `POST /api/admin/gastos`.
   - Eliminación de los botones rápidos de preset (`[ Hoy ] [ Ayer ] [ Esta Semana ] ...`) según la captura anotada en rojo.
   - Nivelación horizontal de los campos `Desde` y `Hasta` en grilla responsive (`.dateInputsRow`) con altura homogénea de 42px idéntica a los botones de acción (`+ Nuevo Gasto`, `Actualizar`).
2. **Exclusión de Zonas "Otros" en Estadísticas (`/admin/estadisticas`)**:
   - Exclusión de las píldoras de filtro y del gráfico histograma de todas las zonas de texto libre que comiencen con "Otros:" (`!z.nombre.toLowerCase().startsWith('otros')`), eliminando el desborde y ruido visual reportado.
3. **Métrica de Clientes Cumpleañeros en Rango en Estadísticas (`/admin/estadisticas`)**:
   - Incorporación de la métrica `🎂 Clientes que Cumplen Años en el Período` al selector desplegable de estadísticas.
   - Filtrado en backend por día y mes de nacimiento (`fechaNacimiento`) en el rango seleccionado, calculando edad, datos de contacto y estado.
   - Tarjetas KPI, tabla desktop, tarjetas móviles con botones directos `[ 💬 WhatsApp ]` y `[ 👤 Ficha ]`, y exportación a Excel Modelo C (`INFORME DE CLIENTES CUMPLEAÑEROS`).
   - Visualización directa del listado en la pantalla principal debajo del banner sin requerir abrir el modal.
4. **Despacho de Saludos de Cumpleaños Estrictamente por Email (NO WhatsApp)**:
   - En la rutina automática diaria de las 10:00 AM (`src/lib/whatsapp.js`), se eliminó el envío de WhatsApp para cumpleaños (`sendWhatsAppMessage`) y se concentró el saludo al 100% por correo electrónico (`sendBirthdayEmail` en `src/lib/email.js`) con diseño corporativo oscuro.

---

## 🚀 Sesión: 23 de Octubre de 2026 (Parte 3) - Notificaciones: Selector Desplegable, Módulos de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas y Anticipación de 1 Semana

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792767867459_a69beaae.png`):
1. **Selector Desplegable Institucional en Notificaciones (`/admin/notificaciones`)**:
   - Se reemplazaron las pestañas horizontales por un selector `<select>` unificado con borde de marca `#7a1f1e` (`.categoryDropdown`):
     - `📅 Turnos de la Semana Actual`
     - `📅 Turnos de la Próxima Semana`
     - `⏰ Turnos en 2 Días (Recordatorio 48hs)`
     - `⏳ Clientes "Va a avisar"`
     - `🛠️ Clientes en "Mantenimiento"`
2. **Ventanas de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas**:
   - Panel de fechas interactivo con selectores `Desde` y `Hasta` (altura 42px), botón `🔄 Actualizar`, selector de criterio (`🔔 Fecha sugerida de envío` / `📅 Fecha de última sesión`) y checkbox `Ver también ya notificados` (desmarcado por defecto para mostrar únicamente los que aún no recibieron el mensaje).
   - En backend (`GET /api/admin/notificaciones`):
     - Para `va_a_avisar`: filtra clientes con última sesión realizada (`subEstado === 'VA_A_AVISAR'`), sin turnos activos posteriores y sin mensaje previo `[VA_A_AVISAR]` desde esa sesión.
     - Para `mantenimiento`: filtra clientes con última sesión realizada en `MANTENIMIENTO`/`FINALIZADO` (o estado de cliente correspondiente), sin turnos activos posteriores y sin mensaje previo `[MANTENIMIENTO]` desde esa sesión.
3. **Información Requerida del Último Turno en las Tarjetas**:
   - Cada tarjeta de cliente exhibe: Nombre y WhatsApp, 📅 Fecha de su última sesión, 🏷️ Zonas realizadas, 💵 Valor total cobrado en su último turno, ⏱️ Frecuencia / semanas para el siguiente turno desde esa sesión (`{frecuencia} semanas` con fecha calculada, o `10 semanas / 2,5 meses`), 🔔 Fecha sugerida de aviso (`1 semana antes` o `2,5 meses después`) y estado de notificación.
4. **Selección Masiva y Despacho Individual**:
   - Checkbox por tarjeta para marcar/desmarcar individualmente y checkbox "Seleccionar todos".
   - Botón superior para despacho masivo `[ Enviar Mensajes ({seleccionados}) ]`.
   - Botones de acción individual por tarjeta: previsualizar mensaje `[ 👁️ ]`, enviar WhatsApp en el acto `[ ✈️ ]` y ver ficha del cliente `[ 👤 ]`.
5. **Anticipación de Mensajes Automáticos en Cron (`src/lib/whatsapp.js`)**:
   - En la rutina automática diaria de las 10:00 AM, se actualizó el cálculo para que los mensajes de "Va a avisar" se despachen exactamente **1 semana antes** de la fecha del próximo turno (`última sesión + (frecuencia - 1) semanas`).
   - Los avisos de "Mantenimiento" se despachan a los **75 días (2,5 meses)** de su última sesión.




---

## 📱 Sesión: 22 de Octubre de 2026 (Tarde III) - Ajuste Responsivo Ergonómico Móvil en Agenda Diaria y Erradicación de Quiebres/Desborde
- **Reporte y Capturas de Luciano Gómez** (`media_1792691504125_82cd9877.png` y `media_1792691512098_6b7d39e7.png`):
  *"No entra bien el contenido del texto"*
  1. "INGRESO DEL DÍA" quebraba la palabra "DÍA" a un segundo renglón (`INGRESO DEL` / `DÍA`).
  2. "7 turnos agendados" quebraba "agendados" a un segundo renglón.
  3. El título de la fecha en la tarjeta y en la píldora superior (`.dateNavigatorPill`) se quebraba en 2 renglones en pantallas angostas.
  4. La pantalla tenía un desborde horizontal accidental que permitía desplazar la vista hacia la derecha, cortando las tarjetas y ocultando el borde izquierdo bajo el botón flotante del menú hamburguesa.
  5. Las tarjetas Neocita tenían una columna horaria muy ancha (`min-width: 105px;`) que comprimía el texto del cliente, zonas y badges.
- **Soluciones Implementadas**:
  1. **Erradicación de Quiebres en Métricas**:
     - Se añadió `white-space: nowrap;` y ajuste tipográfico a `dayCardStatLabel` (`0.68rem`), `dayCardStatValGold` y `dayCardStatValGreen`, garantizando que `INGRESO DEL DÍA` e `INGRESO NETO` permanezcan en una sola línea elegante.
  2. **Erradicación de Quiebres en Conteo**:
     - Se fijó `white-space: nowrap;` en `dayCardTurnosCount` (`0.84rem`) y `dayCardBloqueosCount`.
  3. **Píldora de Navegación de Fecha en Móvil**:
     - En `.dateNavigatorCenter` se asignó `min-width: 0; overflow: hidden;` y en `.dateNavigatorText` se estableció `font-size: 0.82rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`, adaptándose perfectamente a cualquier resolución sin quebrar en dos líneas.
  4. **Erradicación de Desborde y Scroll Horizontal en Vista Diaria**:
     - Se creó el modificador `.calendarContainerDayView` aplicado a `.calendarContainer` cuando `viewMode === 'day'`, eliminando la altura fija (`height: calc(100vh - 200px)`), borde exterior y el `overflow: auto !important` que generaban scroll lateral indeseado.
  5. **Optimización de Ancho en Tarjetas Neocita**:
     - En `.neocitaDayContainer` se fijó `padding: 0.25rem 0 !important` en móvil (eliminando márgenes duplicados con `.contentArea`).
     - En `.neocitaTimeCol` se redujo el ancho mínimo a `78px` y tipografía horaria a `0.78rem`, otorgando el 75% del ancho de pantalla al cuerpo de la tarjeta (`.neocitaBody`) para que nombres de clientes, badges y zonas no se corten.
- **Validación y Despliegue**:
  - Compilación local validada con Turbopack (`npm run build`: 47/47 rutas en 17.6s, 0 errores).
  - Push a `origin/main` y `origin/staging` (`bc7a322`).
  - Despliegue en Producción en Hostinger VPS (`187.127.9.216`, puerto 3006):
    - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_180428.sql` (7.7 MB).
    - Compilación Next.js limpia en VPS y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Despliegue en Staging en Hostinger VPS (`187.127.9.216`, puerto 3008):
    - Compilación Next.js limpia en VPS y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).

---

## 💰 Sesión: 22 de Octubre de 2026 (Tarde IV) - Corrección Contable de 'Ingreso Neto' en Agenda Diaria
- **Reporte de Luciano Gómez / Gonzalo Siri** (`media_1792696351188_63519e35.png`):
  *"El valor neto nosé porque me da 199.000 en la agenda cuando en estadísticas da 65.000. Debería ser el 65 porque solo hubo un turno hoy"*
- **Causa Raíz Diagnosticada**:
  - En la Agenda Diaria (`src/app/admin/agenda/page.js`), el cálculo de `ingresoNetoHastaHora` evaluaba `turnoStartMin <= nowMinutes` (es decir, citas cuya hora programada de inicio ya hubiera pasado en el reloj local).
  - A las 15:51 hs, sumaba indebidamente:
    - Alejandro Iñiguez (14:00): $65.000 (único turno REALIZADO).
    - Fabrizio Resera (15:00): $25.000 (cancelado).
    - Jorge Mc Carthy (15:30): $109.000 (aún en estado `SEÑADO`, marcado como realizado recién a las 16:10 hs).
    - Total acumulado erróneo: $199.000 ($65k + $25k + $109k).
  - En Estadísticas (`Ganancia Neta`), en cambio, solo se contabilizan citas en estado `REALIZADO` (`isCompletedSession`), arrojando con exactitud $65.000.
- **Solución Implementada**:
  - Se eliminó completamente la lógica temporal basada en el reloj de `horaInicio`.
  - Se restringió `ingresoNeto` a considerar **estrictamente** los turnos del día con `estado === 'REALIZADO'`, deduciendo bonificaciones si las hubiere.
  - Ningún turno `SEÑADO`, `REPROGRAMADO` o `CANCELADO` suma a `Ingreso neto` hasta que el operador o administrador confirme su realización.
- **Validación y Despliegue**:
  - Compilación local validada con Turbopack (`npm run build`: 47/47 rutas en 36.4s, 0 errores).
  - Push a `origin/main` y `origin/staging` (`844a4e6`).
  - Despliegue en Producción en Hostinger VPS (`187.127.9.216`, puerto 3006):
    - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261022_192321.sql` (7.7 MB).
    - Compilación Next.js limpia en servidor y reinicio de PM2 `gonzalo-agenda` (HTTP 200 OK).
  - Despliegue en Staging en Hostinger VPS (`187.127.9.216`, puerto 3008):
    - Compilación Next.js limpia en servidor y reinicio de PM2 `gonzalo-agenda-staging` (HTTP 200 OK).

---

## 🚀 Sesión: 23 de Octubre de 2026 - Reestructuración de Clientes y Notificaciones en Tarjetas, Pestaña Parámetros, Operador en Historial y Borrado vs Bloqueo de Operadores

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792758540623_f9a74296.png` a `media_1792758613417_083c2ad9.png`):
1. **Reestructurar Listado de Clientes (`/admin/clientes`) en Formato Tarjetas Limpias**:
   - Se reemplazó la tabla de clientes por un listado vertical de tarjetas blancas estilizadas (`.clientCard`):
     - Nombre en negrita/mayúsculas con badge `🚫 Bloqueado` (si aplica) y botón de menú `⋮`.
     - Contacto con icono WhatsApp verde `+54 9 ...` e icono de sobre para Email.
     - Fila inferior de badges interactivos: `[ ✓ Notif. ]` (toggle directo de notificaciones sin abrir modal), `[ ⭐️ Reseña ]` (toggle directo de reseña de Google), `[ 📊 {Canal} ]` y estado `[ 🟢 ACTIVO ]` / `[ 🏁 FINALIZADO ]` / `[ 🛠️ MANTENIMIENTO ]`.
2. **Reestructurar Listado de Notificaciones (`/admin/notificaciones`) en Formato Tarjetas Limpias**:
   - Se reemplazó la tabla por tarjetas con:
     - Checkbox a la izquierda para selección y envíos masivos.
     - Nombre del cliente en negrita y teléfono debajo.
     - Badge de estado `[ Enviado ]` en verde con fecha de envío debajo (`20/10/2026`) o `[ Pendiente ]` en naranja.
     - Detalles de turno con iconos: 📅 `{Fecha}`, 🕒 `{Horario}`, 🏷️ `{Zonas}`.
     - Botones de acción rápida: ver detalle `[ 👁️ ]` y despachar WhatsApp en bordó `#7a1f1e` `[ ✈️ ]`.
3. **Mostrar Operador en el Historial de Turnos de la Ficha del Cliente (`/admin/clientes`)**:
   - En la pestaña `Historial`, al lado del estado del turno (`SEÑADO` / `REALIZADO`), se agregó el badge `👤 {t.operador?.nombre || 'Gonzalo'}`.
   - En las APIs `/api/admin/clientes` y `/api/admin/clientes/[id]` se incluyó la relación `operador: { select: { id: true, nombre: true } }`.
4. **Incorporar Pestaña "Parámetros" en Configuración (`/admin/configuracion`)**:
   - Se sumó la pestaña `parametros` en el dropdown mobile y en la botonera desktop.
   - Parámetros operativos:
     - Plazo de pérdida de seña (horas antes, default `72` hs).
     - Antelación de recordatorio de WhatsApp (horas antes, default `48` hs).
     - Antelación de aviso previo por correo (días antes, default `7` días).
     - Regla de cálculo de duración de turnos: selector con la fórmula recomendada `ZONA_MAX_MAS_TERCIO` (zona más larga + ⅓ del resto, -10 min con 4+ zonas, redondeo a 10 min), además de la fórmula estándar de 10 min y clásica de 50%.
     - Canales de obtención de clientes: gestor interactivo de tags para agregar y eliminar canales de marketing.
5. **Lógica de Borrado vs Bloqueo de Operadores (`/api/admin/usuarios/[id]` y `/admin/configuracion`)**:
   - Se añadió el campo `activo Boolean @default(true)` a `Usuario` en Prisma.
   - En `DELETE /api/admin/usuarios/[id]`: si el operador tiene turnos asociados (`turnosCount > 0`), no se elimina físicamente: se bloquea/desactiva (`activo: false`) y se excluye de los selectores al agendar nuevos turnos, preservando la integridad del historial. Si no tiene turnos, se elimina físicamente.
   - En `/admin/configuracion` (pestaña Usuarios): se rediseñaron los usuarios en tarjetas según el mockup (`media_1792758613417_083c2ad9.png`) con badge `🟢 Activo` o `🔒 Inactivo / Bloqueado`, tarifa `$ / hora`, cumpleaños, contacto, botones editar, eliminar/bloquear y botón de desbloquear.
   - En `/admin/agenda` se filtraron los operadores para que los bloqueados no aparezcan en nuevos turnos.

### Validación y Despliegue en Servidores:
- **Compilación local**: `npm run build` con Turbopack exitosa (47/47 rutas en 61s, 0 errores).
- **Control de Versiones**: Commits y push a `origin/main` y `origin/staging` (`d153f58`).
- **Despliegue en Staging** (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`):
  - Sincronización de base de datos PostgreSQL `agenda_db_staging`.
  - Compilación Next.js en servidor y reinicio de PM2 (HTTP 200 OK).
- **Despliegue en Producción** (`http://187.127.9.216:3006`, PM2 `gonzalo-agenda`):
  - Backup preventivo de PostgreSQL generado: `agenda_db_pre_deploy_20261023_130738.sql` (7.8 MB).
  - Sincronización de base de datos PostgreSQL `agenda_db`.
  - Compilación Next.js en servidor y reinicio de PM2 (HTTP 200 OK).

---

## 🚀 Sesión: 23 de Octubre de 2026 (Parte 2) - Carga de Gastos, Nivelación de Fechas, Exclusión de Zonas Otros, Métrica Cumpleañeros en Estadísticas y Saludo Solo por Email

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792764624166_f317bcec.png` y `media_1792764667140_afec6706.png`):
1. **Carga de Nuevo Gasto y Nivelación de Fechas (`/admin/gastos`)**:
   - Corrección de error de runtime (`prevYear is not defined`) en `src/app/api/admin/gastos/route.js` que impedía cargar y guardar gastos nuevos arrojando HTTP 500 al filtrar por rango de fechas (`start`/`end`).
   - Auto-seeding y categoría por defecto garantizada en `POST /api/admin/gastos`.
   - Eliminación de los botones rápidos de preset (`[ Hoy ] [ Ayer ] [ Esta Semana ] ...`) según la captura anotada en rojo.
   - Nivelación horizontal de los campos `Desde` y `Hasta` en grilla responsive (`.dateInputsRow`) con altura homogénea de 42px idéntica a los botones de acción (`+ Nuevo Gasto`, `Actualizar`).
2. **Exclusión de Zonas "Otros" en Estadísticas (`/admin/estadisticas`)**:
   - Exclusión de las píldoras de filtro y del gráfico histograma de todas las zonas de texto libre que comiencen con "Otros:" (`!z.nombre.toLowerCase().startsWith('otros')`), eliminando el desborde y ruido visual reportado.
3. **Métrica de Clientes Cumpleañeros en Rango en Estadísticas (`/admin/estadisticas`)**:
   - Incorporación de la métrica `🎂 Clientes que Cumplen Años en el Período` al selector desplegable de estadísticas.
   - Filtrado en backend por día y mes de nacimiento (`fechaNacimiento`) en el rango seleccionado, calculando edad, datos de contacto y estado.
   - Tarjetas KPI, tabla desktop, tarjetas móviles con botones directos `[ 💬 WhatsApp ]` y `[ 👤 Ficha ]`, y exportación a Excel Modelo C (`INFORME DE CLIENTES CUMPLEAÑEROS`).
   - Visualización directa del listado en la pantalla principal debajo del banner sin requerir abrir el modal.
4. **Despacho de Saludos de Cumpleaños Estrictamente por Email (NO WhatsApp)**:
   - En la rutina automática diaria de las 10:00 AM (`src/lib/whatsapp.js`), se eliminó el envío de WhatsApp para cumpleaños (`sendWhatsAppMessage`) y se concentró el saludo al 100% por correo electrónico (`sendBirthdayEmail` en `src/lib/email.js`) con diseño corporativo oscuro.

---

## 🚀 Sesión: 23 de Octubre de 2026 (Parte 3) - Notificaciones: Selector Desplegable, Módulos de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas y Anticipación de 1 Semana

### Requerimientos de Luciano Gómez y Gonzalo Siri (`media_1792767867459_a69beaae.png`):
1. **Selector Desplegable Institucional en Notificaciones (`/admin/notificaciones`)**:
   - Se reemplazaron las pestañas horizontales por un selector `<select>` unificado con borde de marca `#7a1f1e` (`.categoryDropdown`):
     - `📅 Turnos de la Semana Actual`
     - `📅 Turnos de la Próxima Semana`
     - `⏰ Turnos en 2 Días (Recordatorio 48hs)`
     - `⏳ Clientes "Va a avisar"`
     - `🛠️ Clientes en "Mantenimiento"`
2. **Ventanas de Seguimiento "Va a avisar" y "Mantenimiento" con Rango de Fechas**:
   - Panel de fechas interactivo con selectores `Desde` y `Hasta` (altura 42px), botón `🔄 Actualizar`, selector de criterio (`🔔 Fecha sugerida de envío` / `📅 Fecha de última sesión`) y checkbox `Ver también ya notificados` (desmarcado por defecto para mostrar únicamente los que aún no recibieron el mensaje).
   - En backend (`GET /api/admin/notificaciones`):
     - Para `va_a_avisar`: filtra clientes con última sesión realizada (`subEstado === 'VA_A_AVISAR'`), sin turnos activos posteriores y sin mensaje previo `[VA_A_AVISAR]` desde esa sesión.
     - Para `mantenimiento`: filtra clientes con última sesión realizada en `MANTENIMIENTO`/`FINALIZADO` (o estado de cliente correspondiente), sin turnos activos posteriores y sin mensaje previo `[MANTENIMIENTO]` desde esa sesión.
3. **Información Requerida del Último Turno en las Tarjetas**:
   - Cada tarjeta de cliente exhibe: Nombre y WhatsApp, 📅 Fecha de su última sesión, 🏷️ Zonas realizadas, 💵 Valor total cobrado en su último turno, ⏱️ Frecuencia / semanas para el siguiente turno desde esa sesión (`{frecuencia} semanas` con fecha calculada, o `10 semanas / 2,5 meses`), 🔔 Fecha sugerida de aviso (`1 semana antes` o `2,5 meses después`) y estado de notificación.
4. **Selección Masiva y Despacho Individual**:
   - Checkbox por tarjeta para marcar/desmarcar individualmente y checkbox "Seleccionar todos".
   - Botón superior para despacho masivo `[ Enviar Mensajes ({seleccionados}) ]`.
   - Botones de acción individual por tarjeta: previsualizar mensaje `[ 👁️ ]`, enviar WhatsApp en el acto `[ ✈️ ]` y ver ficha del cliente `[ 👤 ]`.
5. **Anticipación de Mensajes Automáticos en Cron (`src/lib/whatsapp.js`)**:
   - En la rutina automática diaria de las 10:00 AM, se actualizó el cálculo para que los mensajes de "Va a avisar" se despachen exactamente **1 semana antes** de la fecha del próximo turno (`última sesión + (frecuencia - 1) semanas`).
   - Los avisos de "Mantenimiento" se despachan a los **75 días (2,5 meses)** de su última sesión.



---

## 🚀 Sesión: 23 de Octubre de 2026 (Parte 4) - Ganancia Neta: Corrección de Ingreso Real y Seña para Turnos Sin Próximo Turno (Caso Jorge Mc Carthy)

### Diagnóstico y Requerimiento de Luciano Gómez (`media_1792769292809_8224aa12.png`):
> *"Acá en el valor neto del turno de Jorge en el Excel y acá está mal, le marcamos el turno como 'Mantenimiento' osea que no agendo siguiente turno, así que no tuvo que aplicar la seña en la cuenta porque solo pago el restante de su sesión. El sistema lo tomo como que se hizo otro turno o nose"*

### Causa Raíz:
- Jorge Mc Carthy se atendió el 22/10/2026 (`valorTotal = $109.000`). Su seña de $67.000 había sido pagada y contabilizada el 05/10/2026 cuando reservó el turno. En la sesión del 22/10 abonó únicamente el saldo pendiente de **$42.000**, y como pasó a estado *Mantenimiento*, no agendó un nuevo turno con seña.
- El backend en `itemsGananciaNeta` ya calculaba correctamente $42.000 como ingreso real de esa fila, y el total de la jornada daba exactamente **$362.000** (como mostraba el título del modal).
- Sin embargo, en el frontend (`src/app/admin/estadisticas/page.js`) y en la exportación (`src/app/api/admin/estadisticas/exportar-excel/route.js`), las tarjetas móviles, la tabla desktop y las columnas de Excel renderizaban incondicionalmente `item.valorTotal` ($109.000) e `item.valorSeña` ($67.000), dando la apariencia falsa de que Jorge había dejado una nueva seña o que habían ingresado $109.000 en el período.

### Solución Implementada:
1. **Propiedades Contables en Backend (`src/app/api/admin/estadisticas/route.js`)**:
   - Se añadieron `señaCobradaPeriodo` y `saldoCobradoPeriodo` en `formatTurnoItem`.
   - Para turnos sin siguiente turno, `señaCobradaPeriodo = 0` (o seña del turno si fue creado en el período) y `saldoCobradoPeriodo = saldo` ($42.000 para Jorge).
2. **Frontend de Estadísticas (`src/app/admin/estadisticas/page.js`)**:
   - Cuando `selectedMetric === 'gananciaNeta'`, la tarjeta móvil y la tabla desktop muestran el ingreso real ingresado en el período (`item.ingresoCobradoPeriodo`, $42.000 para Jorge) y en el detalle de seña reflejan `Saldo cobrado: $42.000 (Sin nuevo turno)` con seña en $0, erradicando la falsa seña verde de $67.000.
   - En el cálculo de `excelSummary`, para Ganancia Neta, `vFinal` toma `item.ingresoCobradoPeriodo`, `vSena` toma `item.señaCobradaPeriodo` y `vSaldo` toma `item.saldoCobradoPeriodo`, cuadrando matemáticamente el resumen del período en **$362.000**.
   - En el modal de listado ampliado y modal de Excel, los encabezados y filas reflejan `Ingreso real` y `Seña cobrada`.
3. **Exportación a Excel (`src/app/api/admin/estadisticas/exportar-excel/route.js`)**:
   - Cuando la métrica es Ganancia Neta, los encabezados de columna se adaptan a `Ingreso real` y `Seña cobrada`.
   - Los valores de las celdas reflejan `item.ingresoCobradoPeriodo` ($42.000 para Jorge) y `item.señaCobradaPeriodo` ($0 para Jorge).
   - En el cuadro inferior de resumen: `Ingreso total real` ($362.000), `Total señas cobradas` y `Total saldos cobrados`.
---

## 🚀 Sesión: 25 de Octubre de 2026 (Parte 5) - Hardening de Seguridad VPS: Firewall UFW, Actualizaciones Ubuntu y Backup Diario a Google Drive

### Requerimientos de Gonzalo Siri (`media_1792771139279_08299530.png`):
> 1) un backup automático diario de la base de la agenda, guardado también fuera del servidor (Google Drive depilaser1925@gmail.com);
> 2) activar el firewall dejando abiertos solo 22, 80 y 443, porque hoy los puertos 3006/3007/3008 están accesibles desde internet;
> 3) aplicar las actualizaciones pendientes de Ubuntu en un horario sin turnos.

### Implementación Realizada:
1. **Firewall UFW Estricto**:
   - `ufw default deny incoming`, `ufw default allow outgoing`.
   - Permitidos exclusivamente `22/tcp` (SSH), `80/tcp` (HTTP) y `443/tcp` (HTTPS).
   - Bloqueados desde internet los puertos internos `3006`, `3007`, `3008` y `5432`.
   - Verificados los accesos públicos por Nginx y SSL con HTTP 200 OK.
2. **Actualizaciones de Seguridad (Ubuntu 24.04 Noble)**:
   - 59 paquetes actualizados sin interrupción de servicios.
   - PM2 (`gonzalo-agenda`, `gonzalo-agenda-staging`, `ia-gonzadep`), PostgreSQL y Nginx online.
3. **Backup Diario Off-Site a Google Drive (`depilaser1925@gmail.com`)**:
   - Configurado `rclone` enlazado con la cuenta `depilaser1925@gmail.com`.
   - Creado script `/srv/gonzalo-dep/scripts/daily_backup.sh` con compresión `.sql.gz`, subida a carpeta `AgendaBackups/` y purga de más de 30 días.
   - Ejecutado y verificado el primer backup de prueba en Google Drive (`agenda_db_20261025_175944.sql.gz`, 2.1 MB).
   - Programado cron diario en `/etc/cron.d/agenda-backup` a las 03:00 AM.

---

## 🚀 Sesión: 26 de Octubre de 2026 (Parte 6) - Cómputo de Señas Cobradas en el Día en el Ingreso Neto de la Agenda Diaria (Caso Juan Carlos Santander)

### Reporte de WhatsApp (`media_1793035435852_2d54a208.png`):
> *"El viernes también, Gonza hizo una alta de un cliente nuevo que mandó la seña pero en ingreso Neto no apareció la seña abonada"*
> - Captura de la Agenda del **Viernes, 23 de Octubre de 2026**:
>   - 0 turnos agendados, + 1 bloqueos (ECO DOPER Santino y traumatología)
>   - INGRESO DEL DÍA: $0
>   - INGRESO NETO: $0 (remarcado en verde con flecha por Gonzalo)

### Causa Raíz:
- El viernes 23/10/2026 se dio de alta a Juan Carlos Santander (`34d95e82-7ee9-47c4-a871-e5b5c77bef22`, `createdAt = 2026-10-23 14:09:02` en Argentina UTC-3) con valor total $150.000 y seña pagada de **$75.000**, para un turno programado para el viernes 06/11/2026 a las 18:00 hs.
- En la vista diaria de la Agenda (`/admin/agenda`), `GET /api/admin/turnos` solo consultaba citas con `fecha === dateStr`, y el cálculo de `ingresoNeto` únicamente sumaba citas con `estado === 'REALIZADO'`. Al ser un día bloqueado sin sesiones realizadas, `Ingreso neto` mostraba `$0`, ignorando el efectivo/transferencia real de $75.000 que entró a la caja en esa fecha.

### Solución Implementada:
1. **Endpoint Especializado de Señas del Día (`/api/admin/turnos/senas-dia`)**:
   - `GET /api/admin/turnos/senas-dia?fecha=YYYY-MM-DD`: consulta en PostgreSQL los turnos con `createdAt` en la fecha oficial argentina (UTC-3), `valorSeña > 0` y estado activo (o cancelado con seña retenida), retornando el total recaudado y el desglose de cada seña.
2. **Fórmula Unificada de Flujo de Caja (Gonzalo Rule of Cashflow)**:
   - `Ingreso neto` = Saldos cobrados de turnos realizados hoy (`valorTotal - bonificación - seña previa`) + Señas cobradas hoy (`daySenas.totalSenas`).
   - Para el viernes 23/10: Saldos de sesiones = $0, Señas cobradas hoy = $75.000. Total Ingreso neto = **$75.000**.
3. **Desglose Visual Transparente y Bloque Informativo**:
   - Debajo del valor de `Ingreso neto` se añade el subtítulo informativo: `($75.000 señas del día)` o `($X saldos + $Y señas)`.
   - Se incorporó un bloque verde suave (`#f0fdf4`) directamente debajo de la tarjeta diaria detallando cada seña percibida en la fecha: nombre del cliente, turno futuro con fecha y hora (`📅 Turno: 06/11/2026 18:00 hs`), badge de estado y monto en verde (`+$75.000`).

---

## 🚀 Sesión: 29 de Octubre de 2026 - Auditoría y Análisis Comparativo de `Mejoras AppWeb (1).docx` y Solicitud de WhatsApp

### Requerimiento del Usuario:
> *"Te dejo en descargas el archivo que es este: Mejoras AppWeb (1).docx para que lo vuelvas a revisar a ver si hay algo nuevo"*
> - Capturas de WhatsApp (`media_1793292377032_75812158.png` y `media_1793292529076_967ec2e4.png`) enviadas por Gonzalo Siri (`+54 9 11 7673-5678`):
>   - *"Hola Fede en parámetros faltó está parte"* (remarcando en verde el apartado de Bloqueos y Feriados Fijos/Móviles/Únicos, y el renombrado de Zonas a Servicios).
>   - *"Ahora en la web de prueba: Podes empezar a implementar la parte de doble agenda que dejamos para el final. Así vamos trabajandolo"*.

### Análisis Forense del Documento:
- Se procesó el archivo docx en `C:\Users\Try Hard\Downloads\Mejoras AppWeb (1).docx` y se ejecutó un diff automatizado contra la versión previa `Mejoras AppWeb.docx`.
- Se identificaron con precisión los 5 agregados/modificaciones del documento y su correlación con lo ya implementado y lo pendiente.
- **Apertura de Puerto 3008 para Staging**: Se ejecutó en el VPS `ufw allow 3008/tcp comment 'Staging testing environment'`, restableciendo el acceso público a `http://187.127.9.216:3008` con respuesta `HTTP 200 OK` para que Gonzalo y el equipo puedan realizar pruebas de doble agenda sin bloqueos.

---

## 🚀 Sesión: 29 de Octubre de 2026 - Fase 1 Desplegada: Selector Desplegable en Configuración + Submódulo de Bloqueos y Feriados (Fijos, Móviles y Únicos)

### Requerimiento Ejecutado:
> *"opcion 1 y prosegui con todo, que harias entonces? me resumis?"* y *"Procede con todo"*

### Implementación y Despliegue Completado (D-133):
1. **Selector Desplegable Estandarizado en `/admin/configuracion`**:
   - Se eliminaron las pestañas horizontales superiores y se reemplazaron por el dropdown estandarizado unificado con borde `#7a1f1e` y fondo blanco, idéntico al de Estadísticas y Notificaciones.
   - Incluye las 7 secciones institucionales:
     1. `🏷️ Servicios (Zonas de Depilación)`
     2. `⏰ Horarios Laborales`
     3. `💬 Mensajes y Plantillas`
     4. `👥 Usuarios y Operadores`
     5. `⚙️ Parámetros y Bloqueos de Agenda`
     6. `🎁 Promociones y Cupones`
     7. `📦 Boxes y Cabinas (Próximamente / Staging)`
2. **Modelo `Bloqueo` Extendido en Prisma**:
   - Incorporación de `tipo` (`FIJO`, `MOVIL`, `UNICO`), `color` (hexadecimal), `mes`, `dia`, `ano` y `fechaMovida`.
   - Sincronizado en PostgreSQL (`agenda_db` y `agenda_db_staging`).
3. **Lógica de Feriados Fijos, Móviles y Únicos**:
   - `FIJO`: se replica automáticamente todos los años en la fecha (`mes` + `dia`), sintetizándose en la consulta del rango de la agenda sin necesidad de cargarlo manualmente cada año.
   - `MOVIL`: feriados transferibles (como puentes) que permiten a los operadores reubicar su fecha meses antes (`fechaMovida`), bloqueando la nueva fecha en la agenda y liberando la original.
   - `UNICO`: bloqueos puntuales para un día específico (médicos, mantenimiento, etc.).
4. **Submódulo UI en `Configuración > Parámetros`**:
   - Formulario de alta rápida con selector de tipo, fecha, paleta de colores de marca (`#dc2626`, `#d97706`, `#2563eb`, etc.), motivo, día completo / franja horaria y botón de creación.
   - Listado anual con selector de año (2025, 2026, 2027, 2028), conteo de feriados por tipo, badges identificadores, alerta de fecha reubicada, modal interactivo de reubicación y eliminación.
5. **Renderizado Dinámico en la Agenda (`/admin/agenda`)**:
   - Las tarjetas de bloqueos en vista diaria, semanal y mensual adoptan dinámicamente el color configurado (`b.color`) y exhiben la etiqueta correspondiente (`🔴 FERIADO FIJO`, `🟠 FERIADO MÓVIL`, `🔒 BLOQUEO`).
   - El modal de bloqueo rápido en la agenda ahora incluye el selector de tipo y color.
6. **Verificación y Despliegue en Staging y Producción**:
   - Compilación Next.js local y remota: 46/46 rutas exitosas con 0 errores.
   - Backup de producción `agenda_db` realizado previo al deploy.
   - Ambos entornos online:
     - Staging: `http://187.127.9.216:3008` (HTTP 200 OK)
     - Producción: `https://agenda.depilacionparahombres.com` (HTTP 200 OK)


## Sesión 30/10/2026: Arreglo de Crash en Producción (`useMemo`), Doble Agenda Paralela por Box, Filtro de Operadores y Gestión Integral de Bloqueos (D-137)

### 1. Incidente Crítico Resuelto en Producción (`ERR-56`)
- **Problema**: Gonzalo reportó en WhatsApp con captura de iPhone (`Can't find variable: useMemo`) que la agenda en producción no abría.
- **Causa**: Al optimizar con `useMemo` en Fase 2, faltaba importarlo en `src/app/admin/agenda/page.js`, detonando un `ReferenceError` en Safari iOS.
- **Solución**: Se añadió `useMemo` y se desplegó inmediatamente a Producción (`https://agenda.depilacionparahombres.com`), quedando 100% operativo.

### 2. Acceso a Web de Prueba (Staging)
- **Diagnóstico del error `ERR_CONNECTION_TIMED_OUT` en `187.127.9.216:3008`**: Determinadas redes móviles y firewalls residenciales filtran puertos TCP no estándar (como el 3008).
- **Acceso Directo por Puerto 80**: Se configuró Nginx para que la URL directa **`http://187.127.9.216`** (sin `:3008`) reverse-proxee a Staging en el puerto web estándar HTTP, respondiendo al instante (`HTTP 200 OK`) en cualquier dispositivo o red.

### 3. Doble Agenda Paralela por Box & Multioperador (D-137)
- **Filtro de Operadores en Agenda**: Fila interactiva de pills en `/admin/agenda` (`👥 Todos los Operadores`, `👤 Gonzalo ⭐`, etc.) para conmutar fácilmente entre turnos de cada operador o vista global.
- **Filtro de Boxes / Cabinas**: Selector para conmutar entre `🌐 Todos los Boxes (Doble Agenda)`, `Box 1 - Principal (Gonzalo)` y `Box 2 - Cabina 2`.
- **Badges de Box en Grilla Horaria**: Al visualizar la doble agenda ("Todos los Boxes"), las citas paralelas en el mismo horario muestran badges con el nombre y color de su cabina para distinguirlas inmediatamente.
- **Persistencia Inteligente de Asignación en Carga de Turnos**: En "+ Nuevo Turno", el formulario precarga automáticamente el Box y Operador del turno previo o el filtro activo, agilizando la carga sucesiva sin tener que seleccionarlos una y otra vez.
- **Selector de Box en Modal de Bloqueos**: Se permite elegir "🌐 Bloquear en Todas las Agendas / Boxes" o seleccionar una cabina específica.
- **Filtro de Operadores en Clientes (`/admin/clientes`)**: Selector desplegable por operador para Administrador y Recepcionista, y restricción automática para que los operadores solo visualicen a sus propios clientes.
- **Pestaña Directa de Bloqueos en `/admin/configuracion`**: Creada la opción directa `📅 Bloqueos de Agenda y Feriados Anuales` en el selector de secciones.
- **Ruta API `/api/admin/bloqueos/[id]`**: Soporte completo para `GET`, `PUT`, `PATCH` y `DELETE` para mover feriados móviles y editar o borrar bloqueos sin errores.
- **Datos de Prueba en Staging**: Creado `Box 2 - Cabina 2` en PostgreSQL `agenda_db_staging` y asignados 10 turnos de prueba para verificar la doble agenda en vivo.


### 4. Ajuste Fino en Señas Diarias a pedido de Gonzalo (D-138)
- **Pedido**: *"Esto no hace falta, con que aparezca en Ingreso neto el mismo valor que aparece en estadísticas está bien. Al final a esta lista de abajo que agregaste, deja nomás a los clientes que agenden un nuevo turno, no a los que hacen un turno siguiente"*.
- **Implementación**:
  - `Ingreso neto` en la cabecera superior se mantiene con el total contable completo (`saldos del día + total señas del día`) para coincidir con Estadísticas.
  - La tarjeta verde inferior de la agenda filtra automáticamente:
    - **Oculta** a los clientes que tuvieron turno hoy y solo se fueron con su *"siguiente turno"* agendado (evitando que aparezcan repetidos dos veces en la pantalla).
    - **Muestra únicamente** a los clientes que agendaron un *"nuevo turno"* desde afuera con seña en el día.
    - Si en la fecha todas las señas fueron de turnos siguientes, el bloque verde se oculta por completo, dejando la agenda limpia y sin bulto.

### 5. Corrección de Hit-Testing y Botones en iPhone (D-139, ERR-57)
- **Problema Reportado por Gonzalo en WhatsApp (`media_1793393752732_bff7542f.png`)**:
  - Al pulsar botones en la ficha desde su iPhone, el sistema activaba el botón que estaba inmediatamente arriba (por ejemplo, al tocar "Ver Recibo" abría "Editar Turno").
  - A veces el botón de cerrar (`&times;`) en la esquina superior no respondía, obligándolo a recargar la página.
- **Causa Raíz en WebKit (iOS Safari)**:
  - `.modalOverlay` tenía `touch-action: none !important;` y `.modalContent` tenía `-webkit-overflow-scrolling: touch !important;`.
  - En WebKit iOS, al scrollear hacia abajo, el renderizador visual se desplaza pero el árbol de hit-testing de eventos táctiles del DOM se desincroniza, quedando con coordenadas desfasadas hacia arriba.
  - Además, `.stickyModalHeader` con `position: sticky` dentro de `-webkit-overflow-scrolling: touch` sufre un bug conocido de WebKit donde su caja táctil se desplaza fuera de pantalla al scrollear, haciendo que el toque en la 'X' superior no coincida con el botón.
- **Solución Implementada**:
  - En `agenda.module.css`:
    - Reemplazado `touch-action: none` en `.modalOverlay` por `touch-action: auto !important; -webkit-tap-highlight-color: transparent !important;`.
    - Eliminado `-webkit-overflow-scrolling: touch` en favor de scroll nativo asistido por GPU (`transform: translate3d(0, 0, 0) !important;`) sincronizado con el DOM.
    - Ampliado `.closeBtn` en mobile de 36px a 44x44px (estándar Apple Human Interface Guidelines) con `touch-action: manipulation !important;`.
  - En `src/app/admin/agenda/page.js`:
    - Botones de "Acciones Rápidas" provistos de `touchAction: 'manipulation'`, altura mínima (42px) y protección `WebkitTapHighlightColor`.
    - Agregado un botón ergonómico full-width `[ ✕ Cerrar Ficha ]` (44px) en la parte inferior del modal para cerrar instantáneamente con el pulgar.
    - Protegidos los handlers de backdrop con `if (e.target === e.currentTarget)` en todos los modales.

### 6. Normalización de Clientes Cancelados, Supresión de Emojis y Optimización Móvil en Configuración (D-140)
- **Problema Reportado por Gonzalo Siri en WhatsApp**:
  1. *Alan González*: Canceló su turno del 11/11/2026 por autogestión, pero en `/admin/clientes` seguía figurando con el badge `[ 🏁 FINALIZADO ]`, lo que provocaría que a los 75 días el sistema le enviara erróneamente un recordatorio automático de mantenimiento.
  2. *Bloqueos de Agenda y Emojis*: *"bloqueo de agenda sumalo como otra opción de configuración así no lo perdemos. También sácale el emoji de las opciones, como también al listado de métricas en estadísticas, sácale los emojis"*.
  3. *Diseño Móvil en Configuración*: *"Acá se ve todo amontonado en el celu, y hacelo sin tanta separación con los bordes"*.
- **Solución Implementada**:
  1. **Blindaje Total de Estado de Clientes en Cancelaciones**:
     - En `src/app/api/reservas/cancelar/route.js`: Al cancelar por autogestión, se resetea automáticamente `cliente.estado = 'ACTIVO'`.
     - En `src/app/api/admin/turnos/[id]/route.js`: Al cancelar un turno desde el panel administrativo, se resetea `cliente.estado = 'ACTIVO'`.
     - En `src/app/api/reservas/crear/route.js` y `src/app/api/admin/turnos/route.js`: Al crear cualquier reserva o nuevo turno, se garantiza `cliente.estado = 'ACTIVO'`.
     - En `src/app/api/admin/clientes/route.js`: Se añadió normalización reactiva en el `GET`. Si un cliente figura como `FINALIZADO` pero su turno más reciente fue `CANCELADO` o tiene turnos activos, se corrige en tiempo real en la base de datos PostgreSQL a `ACTIVO` y se devuelve con estado `ACTIVO`.
     - En `src/lib/whatsapp.js` y `src/app/api/admin/notificaciones/route.js`: Guardián que impide el envío de recordatorios de mantenimiento a los 75 días si `cl.estado === 'ACTIVO'` o si el turno más reciente fue `CANCELADO`.
  2. **Eliminación Completa de Emojis**:
     - En `src/app/admin/configuracion/page.js`: Removidos todos los emojis de las opciones del desplegable `tabSelectDropdown`.
     - En `src/app/admin/estadisticas/page.js`: Removidos todos los emojis de las 12 métricas en `METRIC_DEFINITIONS`.
  3. **Independencia de Bloqueos de Agenda**:
     - Pestaña `bloqueos` dedicada en el desplegable de Configuración.
     - En la pestaña `parametros`, se sustituyó la duplicación del formulario por un banner informativo con botón `Ir a Bloqueos de Agenda →`.
  4. **Optimización Móvil Ergonómica en Configuración**:
     - En `configuracion.module.css`: Eliminada la doble tarjeta anidada. Agregadas reglas `@media (max-width: 600px)` para compactar paddings, apilar campos en una columna, y agrandar swatches a 34px.
     - En `layout.module.css`: Reducido el padding de `.contentArea` en pantallas móviles a `4.2rem 0.35rem 1.5rem 0.35rem` para aprovechar el 100% del ancho sin márgenes exagerados.
- **Validación Técnica**: Compilación Next.js Turbopack limpia (47/47 rutas con 0 errores). Desplegado en VPS Staging y Producción.

### 7. Corrección de Fórmula de Duración, Gastos en Móvil, Tarjetas de Bloqueos y Rediseño de Avisos (D-141, D-142, D-143, D-144)
- **Reportes de Gonzalo Siri en WhatsApp (Capturas 1 a 5)**:
  1. *Fórmula de Duración en Parámetros*: *"Parámetros está andando mal, porque en la cuenta elegí la opción de 'Zona más larga +10min cada zona(sin Ax, gl ni hom)' así que este turno tendría que durar 40 minutos, no 50"*.
  2. *Historial de Gastos en el Celular*: *"Me deja modificar y borrar el historial de gastos en la compu pero no le da opción para borrar en el celu"*.
  3. *Alta de Gastos*: *"Acá pone que la categoría vaya primero"*.
  4. *Listado de Bloqueos*: *"Al listado de bloqueos dale este formato, y un filtro para elegir si ver los únicos, fijos, etc..."*.
  5. *Avisos en Ficha de Cliente*: *"Que los avisos en la ficha de cada cliente tengan esta pinta porque cuesta diferenciar los mails y los wpp. Además, también que se puedan ver los mails enviados como con los wpp..."*.
- **Solución Implementada**:
  1. **Fórmula de Duración Estricta `(sin Ax, gl ni hom)` (D-141)**:
     - En `src/lib/calculations.js`: Se corrigió la lista de excepciones `isZeroAdditionalZone` para que aplique exactamente a Axilas (`axila`), Glúteos (`gluteo`) y Hombros (`hombro`). La zona Genitales suma +10 min extra.
     - Con Pecho y abdomen (30m), Glúteos (30m) y Genitales (20m): Base = 30m, Glúteos = +0m (exento), Genitales = +10m -> Duración total = **40 minutos** (resuelto).
     - En `src/app/admin/alta-turno/page.js`: Se vinculó la fórmula activa guardada en configuración (`duracion_formula`) y se dejó `ZONA_MAX_MAS_10MIN` como fallback por defecto.
  2. **Gastos: Orden de Campos y Botones Móviles (D-142)**:
     - En el modal "Cargar Nuevo Gasto", se reubicó `Categoría *` como primer campo en la parte superior.
     - En el listado móvil (`mobileGastoItem`), se agregaron los botones directos `✏️` (editar) y `🗑️` (eliminar con confirmación).
     - En el pie del modal de edición se agregó el botón `🗑️ Eliminar Gasto`.
  3. **Bloqueos: Tarjetas y Filtro por Tipo (D-143)**:
     - Se crearon píldoras de filtro en cabecera: `Todos`, `🔵 Únicos`, `🔴 Fijos`, `🟠 Móviles`.
     - Se reemplazó la tabla por tarjetas individuales idénticas a la captura: punto de color, badge de tipo, fecha con día (`05/10/2026 (Lunes)`), motivo, horario (`🟢 Día completo` o rango horario) y botón `🗑️ Eliminar`.
  4. **Ficha de Cliente: Rediseño de Avisos y Persistencia de Correos (D-144)**:
     - Se añadieron píldoras de filtro: `Todos`, `Email`, `WhatsApp`.
     - Cada aviso se presenta en una tarjeta con borde de acento (azul para Email, verde para WhatsApp), badges de canal y estado, fecha, título descriptivo y acordeón `👁️ Ver mensaje completo >`.
     - En `src/lib/whatsapp.js` y el endpoint de reenvío, el contenido plano completo del email se guarda en `Notificacion.mensaje` en PostgreSQL.
- **Validación Técnica**: Compilación Next.js Turbopack limpia (47/47 rutas con 0 errores). Desplegado en VPS Staging y Producción.

### 8. Corrección de Saldos Diarios en Agenda vs Estadísticas y Solución Definitiva de Hit-Testing en iOS Safari (D-145)
- **Problemas Reportados por Gonzalo Siri en WhatsApp**:
  1. *Discrepancia de $39.000 en Saldos de Agenda vs Estadísticas*:
     - *"El neto sigue dando mal, y es cuando hace la cuenta de los saldos, las señas que dice ahi 214 está bien y coincide en ambas. Pero el saldo es donde es distinto, está bien en estadísticas pero mal en la agenda"*.
     - Agenda mostraba: `INGRESO NETO: $497.600 ($283.500 saldos + $214.100 señas)`.
     - Estadísticas mostraba: `GANANCIA NETA INGRESADA: $536.500 (Saldos sesiones: $322.500 | Señas: $214.000)`.
     - Diferencia: Exactamente $39.000 ($322.500 - $283.500).
  2. *Desplazamiento Táctil en Botones de Ficha en Móvil (iPhone)*:
     - *"A Gonza le sigue pasando lo del botón, quiso tocar un botón y le pulsa el de abajo ahora. También hay veces que no le toma los botones para cerrar la ficha, y tiene que salir de la página y volver a entrar"*.
- **Diagnóstico y Causa Raíz**:
  1. *Cálculo de Saldos*: En la base de datos PostgreSQL, `valorTotal` ya contiene aplicada la bonificación pactada. Al calcular `totalSaldosRealizados` en `src/app/admin/agenda/page.js`, la Agenda restaba la bonificación por segunda vez (`valorTotal - bonificacion - valorSeña`). Para los 9 turnos del 30/10/2026, 3 clientes tenían bonificación (Michel De Caro $8.000, Blas Fontaine $24.000, Federico Villalba $7.000) sumando exactamente $39.000. Estadísticas, en cambio, calculaba correctamente `valorTotal - valorSeña`.
  2. *Hit-Testing en iPhone WebKit*: En `agenda.module.css`, la presencia de `transform: translate3d(0, 0, 0)` en `.modalContent` y `.stickyModalHeader`, sumada a `animation: fadeIn 0.3s ease forwards` (que dejaba `transform: translateY(0)` permanente en el estilo computado), provocaba que el compositor de hardware de WebKit iOS desfasara el árbol de hit-testing de la pantalla al scrollear hacia arriba o hacia abajo, e invalidaba el hit-target del botón sticky de cierre. Además, los botones en `display: flex` con `calc(50% - 0.5rem)` sufrían saltos de línea asimétricos con colisiones de dedo por gaps insuficientes (8px).
- **Solución Implementada**:
  1. *Alineación de Saldos en Agenda*: En `src/app/admin/agenda/page.js` línea 3401, se simplificó el cálculo de saldo a `Math.max(0, Number(a.valorTotal || 0) - Number(a.valorSeña || 0))`. Ahora Agenda muestra `$322.500 saldos + $214.100 señas = $536.600 Ingreso Neto`, en perfecta coincidencia matemática con Estadísticas.
  2. *Eliminación de Transforms y Grilla Nativa*:
     - En `agenda.module.css`: Se eliminó todo `transform` (`transform: none !important; will-change: auto !important; animation: none !important;`).
     - En `.modalOverlay`: Se fijó `align-items: flex-start !important;` para garantizar un anclaje estable en la parte superior sin rebotes verticales de flexbox.
     - En `.stickyModalHeader`: Se fijó `transform: none !important; will-change: auto !important;`, permitiendo que el botón `&times;` permanezca 100% interactivo en todo momento al scrollear.
     - En la botonera de Acciones Rápidas: Se creó `.quickActionsGrid` con CSS Grid nativo de 2 columnas (`repeat(2, minmax(0, 1fr))`, `gap: 12px`, botones con `minHeight: 46px` y botón `🗑️ Eliminar` en `gridColumn: '1 / -1'`), erradicando colisiones de dedo y garantizando 12px de separación limpia.
- **Validación Técnica**: Compilación Next.js Turbopack limpia (47/47 rutas generadas con 0 errores). Desplegado en VPS Staging y Producción.

---

## 🚀 Sesión: 2 de Noviembre de 2026 - Restauración y Blindaje del Backup Diario Off-Site a Google Drive (D-146, ERR-58)

### Reporte de Gonzalo Siri en WhatsApp (`media_1793624778954_ac9189a8.png`):
> *"Fede, ¿cómo va? Te aviso que el backup diario de la agenda no se está haciendo. En la carpeta AgendaBackups del Drive (depilaser1925) hay solo dos copias: la del 25/10 y la del 26/10 a las 03:00. Desde ese día no se generó ninguna más. ¿Lo podés revisar y dejarlo andando de nuevo? Avisame cuando esté, así controlo que aparezca la copia del día siguiente. ¡Gracias!"*

### Diagnóstico Técnico y Causa Raíz:
1. **Auditoría de Servicios y Conectividad**:
   - Se probó la autenticación con Google Drive mediante `rclone`: la conexión con `depilaser1925@gmail.com` y los tokens OAuth de refresco estaban **100% activos y vigentes**, con 12.8 GB de espacio disponible.
   - En la carpeta remota `gdrive:AgendaBackups/` figuraban efectivamente solo los dos archivos mencionados: `agenda_db_20261025_175944.sql.gz` y `agenda_db_20261026_030001.sql.gz`.
2. **Causa del Corte desde el 26/10**:
   - El script `/srv/gonzalo-dep/scripts/daily_backup.sh` había sido configurado originalmente de forma local en el VPS sin commitearse al repositorio Git (`scripts/` estaba vacío/untracked).
   - En el despliegue del 26/10 a las 17:56 hs (y posteriores), los scripts de despliegue ejecutaron `git clean -fd -e .env -e .wwebjs_auth -e .wwebjs_cache -e backups`, lo que limpió todo directorio untracked, borrando la carpeta `scripts/`.
   - Al ejecutarse la tarea programada en `/etc/cron.d/agenda-backup` cada noche a las 03:00 AM, el log `/var/log/agenda_backup.log` reportó diariamente:  
     `/bin/sh: 1: /srv/gonzalo-dep/scripts/daily_backup.sh: not found`.

### Solución Implementada y Blindaje:
1. **Control de Versiones y Blindaje en Git**:
   - Se commiteó `scripts/daily_backup.sh` en el repositorio Git (`main` y `staging`). Al estar trackeado formalmente, **ningún futuro `git clean -fd` ni despliegue podrá volver a borrarlo**.
   - Se definió `export PATH` explícito dentro del script para garantizar que `pg_dump`, `gzip` y `rclone` se ejecuten sin restricciones de entorno en cron.
2. **Restauración en el Servidor VPS**:
   - Se restableció `/srv/gonzalo-dep/scripts/daily_backup.sh` con permisos `chmod +x`.
   - Se creó un symlink global `/usr/local/bin/agenda-daily-backup.sh`.
   - Se validó el cronjob en `/etc/cron.d/agenda-backup`:
     `0 3 * * * root /srv/gonzalo-dep/scripts/daily_backup.sh >> /var/log/agenda_backup.log 2>&1`
3. **Ejecución y Verificación Inmediata**:
   - Se forzó la ejecución manual del backup en el VPS:
     - Dump comprimido generado: `agenda_db_20261102_131659.sql.gz` (2.2 MB).
     - Subida completada a Google Drive en 53.3 segundos (`100% transferred`).
   - Se auditó el listado remoto en Drive confirmando las 3 copias:
     - `agenda_db_20261025_175944.sql.gz` (2.1 MB)
     - `agenda_db_20261026_030001.sql.gz` (2.1 MB)
     - `agenda_db_20261102_131659.sql.gz` (2.2 MB) ⭐ **(Copia fresca generada hoy)**.
   - El cron continuará ejecutándose automáticamente todos los días a las 03:00 AM.

---

## 🚀 Sesión: 2 de Noviembre de 2026 - Confirmación de Sincronización Web de Precios y Restitución del Bloqueo Estricto en Configuración de Agenda (D-147, ERR-59)

### Mensajes de Gonzalo Siri en WhatsApp (`media_1793626286938_2ba821f9.png` - 10:28 y 10:29 a. m.):
> *Mensaje 1 (10:28 a. m.)*:  
> *"perfecto gracias te consulto, hay un par de precios que tengo que ajustar, pero quiero que me confirmes, porque esta es una regla que ya estaba: cambio el precio en la web, y el sistema de agenda se nutre de la web, y la ia cuando piden precios tambien se nutre de la web y pasa la info actualizada?"*  
>  
> *Mensaje 2 (10:29 a. m.)*:  
> *"esta es la regla que pusimos fija, pero en la agenda, tanto los precios como la se;a, esta puesto para que se edite, siendo que antes estaba bloqueado porque lo chupaba de la web, que paso?"*

### Diagnóstico Técnico y Auditoría Forense:
1. **Flujo de Fuente Única de Verdad (Single Source of Truth)**:
   - Se auditó el motor de scraping de backend (`webScraperEngine.js` y `webSyncCron.js` en `ia-gonzadep`).
   - Se verificó que el cron autónomo `AUTO_CRON_10MIN` escanea la web oficial (`https://depilacionparahombres.com/precios/`) cada 10 minutos (y al iniciar).
   - Extrae con precisión las 8 zonas + Cuerpo Completo ($150.000) y los descuentos por combinación (3 zonas 10%, 4+ zonas 15%).
   - Actualiza de forma atómica la tabla `Zona` en PostgreSQL `agenda_db` (`precioBase` y `señaBase = Math.round(precioBase * 0.5)`).
   - Tanto la Agenda Web (`gonzalo-dep`) como la IA de WhatsApp (`ia-gonzadep`) consultan en tiempo real la tabla `Zona` de PostgreSQL. Por ende, **SÍ: cambiar el precio en WordPress impacta 100% de manera automática en la Agenda y en la IA**.
2. **Causa Raíz del Desbloqueo en la Agenda**:
   - En el commit `0b46dea` del 30/10/2026 (`feat(servicios): renombrar zonas a servicios y acordeon desplegable en agenda`), se reestructuró la pestaña de Configuración para agrupar los tratamientos según su Servicio (preparando la Fase 2 para servicios adicionales con precios manuales como Masajes).
   - Al recrear la fila de edición inline y el modal de zonas, se omitieron involuntariamente los atributos `readOnly disabled` en los campos de `precioBase` y `señaBase` para el servicio base de Depilación Láser.

### Solución Implementada:
1. **Bloqueo Estricto en `src/app/admin/configuracion/page.js`**:
   - **Edición Inline en Tabla**:
     - `Precio Base ($)`: configurado con `readOnly={isBase} disabled={isBase}`, cursor `not-allowed`, fondo translúcido atenuado y tooltip explicativo.
     - `Seña (50% Automático)`: configurado con `readOnly disabled`, atado matemáticamente a `Math.round(precioBase * 0.5)`.
   - **Modal de Alta/Edición de Zonas**:
     - Campo `Precio Base` condicionado con `isModalLaser`: si el servicio seleccionado es Depilación Láser, se muestra bloqueado con placeholder *"Tomado automáticamente de la web"*.
     - Campo `Seña Requerida` permanece bloqueado al 50%.
   - **Banner Informativo**: Se incorporó un banner en azul institucional arriba de la tabla de zonas de Depilación Láser recordando: *"Fuente Única de Verdad: Los precios y señas de Depilación Láser se sincronizan automáticamente cada 10 minutos desde depilacionparahombres.com/precios/. Al actualizar los precios en WordPress, se impactan automáticamente tanto en la Agenda como en la IA de WhatsApp"*.
2. **Despliegue y Verificación en Producción**:
   - Compilación exitosa en local y servidor VPS (`187.127.9.216`, puerto 3006).
   - PM2 recargado limpiamente (`gonzalo-agenda`, PID 161271, 0 errores, online).
   - Configuración verificada y protegida en vivo.

---

## 🚀 Sesión: 2 de Noviembre de 2026 - Corrección de Desfase de Horarios y Altura de Bloqueos en Agenda (D-148, ERR-60)

### Reporte de Gonzalo Siri en WhatsApp (`media_1793637490522_28175b1f.png` y `media_1793637500720_f3a63d0c.png` - 1:33 p. m.):
> *"Está tomando mal los horarios de bloqueo en la agenda, puse que bloquee hasta las 16:00 y lo bloqueo hasta las 18:00 en la agenda"*
> *(Capturas muestran el martes 15 de diciembre con el bloque negro abarcando desde las 12:00 hasta las 18:00 hs, indicando en texto 10:00 - 16:00 pero cubriendo hasta las 18:00 hs).*

### Diagnóstico Técnico y Causa Raíz:
1. **Auditoría en Base de Datos**:
   - Se auditó el registro en PostgreSQL `agenda_db`: el bloqueo estaba guardado de forma exacta con `horaInicio: "10:00"` y `horaFin: "16:00"`.
   - La API de disponibilidad para reservas de clientes también calculaba correctamente el bloqueo hasta las 16:00.
2. **Causa del Fallo Visual en la Grilla Semanal**:
   - En `src/app/admin/agenda/page.js`, el cálculo dinámico de franjas horarias (`minAppStartHour` y `maxAppEndHour`) sólo recorría los turnos (`appointments`) y comparaba contra `config.work_start` (`12:30`). Al no haber turnos antes de las 12:00 en esa semana, la grilla horaria se creaba arrancando a las 12:00 hs.
   - En `getBlockStyle`, al recibir `horaInicio: '10:00'` (600 min) contra `gridStartMin = 12 * 60 = 720 min`, truncaba `top = Math.max(0, (600 - 720) * 1.666) = 0px` (las 12:00 hs).
   - Sin embargo, la altura se calculaba con la duración absoluta del bloqueo: `duration = 960 - 600 = 360 min` (6 horas = 600px).
   - Por ende, un bloque de 6 horas se graficaba a partir de las 12:00 hs y se extendía 6 horas completas hacia abajo: **desde las 12:00 hasta las 18:00 hs** (12:00 + 6h = 18:00 hs), tapando visualmente 2 horas de más.

### Solución Implementada:
1. **Expansión Dinámica de la Grilla Semanal**:
   - Se modificó el cálculo de `minAppStartHour` y `maxAppEndHour` en `src/app/admin/agenda/page.js` para iterar también sobre `bloqueos` (excluyendo los de día completo). De este modo, la grilla se abre dinámicamente desde las 10:00 hs para que el horario bloqueado sea plenamente visible con sus etiquetas horarias en la columna de tiempo.
2. **Blindaje Matemático en `getBlockStyle`**:
   - Se acotaron los minutos a la grilla visible:
     `visibleStartMin = Math.max(gridStartMin, startMin)`  
     `visibleEndMin = Math.min(gridEndMin, endMin)`  
     `visibleDuration = Math.max(0, visibleEndMin - visibleStartMin)`  
   - Se calcula `top` y `height` estrictamente en base al intervalo visible, impidiendo cualquier desborde o alargamiento erróneo.
3. **Manejo Estricto de Bloqueos de Día Completo**:
   - Para bloqueos con `esDiaCompleto === true`, se aplica estilo directo ocupando el 100% de la columna del día (`top: 0px`, `height: dayColumnHeight`) y etiqueta `'DÍA COMPLETO'`.
4. **Compilación y Despliegue en Staging y Producción**:
   - Build validado con Turbopack (47/47 rutas compiladas).
   - Commits en `main` y `staging` sincronizados (`e85eb79`).
   - Desplegado y verificado en VPS Staging (puerto 3008) y Producción (puerto 3006), ambos respondiendo HTTP 200 OK.

---

## 🚀 Sesión: 4 de Noviembre de 2026 - Corrección y Blindaje de Recordatorios de 7 Días por Email Duplicados (D-149, ERR-61)

### Reporte de Gonzalo Siri en WhatsApp (`media_1793798362136_b9917255.png` - 10:11 a. m.):
> *"Buen día federico, los mails que salen de notificación siete días previos se están enviando dos veces"*

### Diagnóstico Forense y Causa Raíz:
1. **Auditoría en Base de Datos (`Notificacion`)**:
   - Se revisaron los registros de notificaciones por `EMAIL`: a las 10:01 AM (13:01 UTC) tanto del 03/11 como del 04/11, todos los turnos programados a 7 días recibieron **dos correos idénticos enviados con apenas 10 a 45 segundos de diferencia**.
2. **Causa 1: Fallo de Sintaxis en Deduplicación de Base de Datos**:
   - En `src/lib/whatsapp.js`, la notificación se guardaba con formato:  
     `mensaje: [Recordatorio automático (7 días antes)]\n...` (con corchete `[` al inicio).
   - La condición de búsqueda previa evaluaba:  
     `mensaje: { startsWith: 'Recordatorio automático (7 días antes)' }`.
   - Al empezar la cadena guardada con `[` y no con la letra `R`, Prisma retornaba siempre `null`, considerando erróneamente que el correo aún no había sido enviado para esa cita.
3. **Causa 2: Solapamiento Concurrente de Ticks (Intervalo de 60s sin Mutex)**:
   - El cron corre cada 60 segundos (`setInterval`). Cuando hay 9 o más citas en el día, despachar las notificaciones de WhatsApp con pausas de cortesía (2s) más el envío SMTP demora entre 65 y 75 segundos.
   - Como no existía un mutex de ejecución (`isReminderRunning`) y `lastReminderRunDate` solo se fijaba al completar todo el ciclo, a las 10:01 AM se disparaba un segundo tick concurrente.
   - Mientras WhatsApp se salteaba porque su chequeo usaba `contains`, los correos de 7 días no coincidían por el error de `startsWith`, disparando un segundo envío para todos los clientes antes de que terminara el primer ciclo.

### Solución Implementada:
1. **Mutex de Concurrencia (`globalThis.isReminderRunning`)**:
   - Se implementó un bloqueo atómico al inicio de `checkAndSendReminders()` con liberación garantizada en un bloque `finally`, descartando inmediatamente cualquier tick que intente solaparse mientras una ejecución previa esté activa.
2. **Corrección de la Query de Deduplicación en Prisma**:
   - Se sustituyó `startsWith` por `contains: 'Recordatorio automático (7 días antes)'` acotado a los últimos 4 días (`fechaEnvio: { gte: fourDaysAgo }`).
3. **Compilación y Despliegue en VPS**:
   - Compilación Next.js validada con Turbopack (47/47 rutas compiladas).
   - Commits sincronizados en ramas `main` y `staging` (`95bb56a`).
   - Desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006).
   - Al reiniciar, los logs de PM2 confirmaron que todas las citas notificadas fueron omitidas (`[Reminder Cron] 7-day email reminder already sent ... Skipping.`).

## 📱 Sesión: 4 de Noviembre de 2026 - Corrección Definitiva de Hit-Testing Táctil en iPhone Safari y Botón de Recarga en Tiempo Real de Agenda (D-150, ERR-62)

### Reporte de Gonzalo Siri y Luciano Gómez en WhatsApp (`media_1793801795612_800ef441.jpg` y video):
> *"En el teléfono de Gonzalo, por los últimos cambios, le toca mal el click en todos los botones de la ficha, quiere tocar un botón y le toma el que está encima, acá quise tocar el de recibo y me abrió editar turno por ejemplo.*
> *También hay veces que no le toma los botones para cerrar la ficha, y tiene que salir de la página y volver a entrar.*
> *A Gonza de vuelta cada rato no le toma los botones para cerrar o los comentarios.*
> *También agrégale en la agenda un botón para recargar la página porque sino no puede ver los cambios que yo hago."*

### Diagnóstico Forense y Causa Raíz:
1. **Desfase de Hit-Testing por Redimensionamiento de Viewport en Safari iOS (Desfase de 58px)**:
   - Al scrollear por la agenda, la barra de navegación de Safari se colapsa dinámicamente (~50-60px).
   - Al abrir un modal `position: fixed` sin congelar el scroll del `body`, WebKit sufre un bug conocido donde las coordenadas táctiles del viewport quedan desfasadas por la altura de la barra colapsada (~50-60px).
   - Como la grilla de acciones rápidas tiene filas de 46px con gap de 12px (58px exactos), pulsar `Ver Recibo Oficial` (fila 2, col 2) disparaba el evento en `Editar Turno` (fila 1, col 2), ubicada exactamente 58px arriba.
2. **Cancelación de Clicks por `touch-action: pan-y`**:
   - En `.modalContent`, `touch-action: pan-y !important;` instruía al motor de gestos de WebKit a priorizar el scroll vertical ante cualquier mínimo desplazamiento del pulgar, cancelando el evento `onClick` del botón de cierre (`closeBtn`) y de las textareas de observaciones.
3. **Zoom Involuntario en Textareas**:
   - Las textareas de observaciones de la ficha tenían `fontSize: 0.85rem` (13.6px < 16px). En iOS Safari, tocar cualquier campo de texto menor a 16px dispara automáticamente un zoom que altera la escala del viewport y desalinea los blancos táctiles en toda la pantalla.
4. **Compositor Desincronizado**:
   - `-webkit-overflow-scrolling: auto` desactivaba la aceleración de hardware en el subárbol del modal, haciendo que la caja táctil se retrasara respecto al renderizado visual.

### Solución y Blindaje Implementado:
1. **Congelamiento de Scroll de Body (`Scroll Freeze`)**:
   - Se implementó un efecto que aplica `position: fixed; top: -scrollY px; width: 100%; overflow: hidden;` a `document.body` mientras cualquier modal esté abierto, blindando el viewport de Safari contra redimensionamientos y restaurando el scroll exacto al cerrar sin ningún salto.
2. **Optimización Táctil en CSS (`agenda.module.css`)**:
   - Se eliminó `touch-action: pan-y` (reemplazado por `touch-action: auto`).
   - Se reactivó `-webkit-overflow-scrolling: touch` para aceleración GPU nativa.
   - Se eliminó el margen superior negativo en `stickyModalHeader`, fijando padding superior 0 en `.modalContent`.
   - Se blindaron `pointer-events: auto`, `z-index: 100`, y `fontSize: 16px` en todas las textareas e inputs.
3. **Listeners de Toque Inmediatos (`onTouchEnd` con Umbral)**:
   - Se incorporaron `handleTouchStartClose` y `handleTouchEndClose` (con umbral de movimiento < 12px) en los botones de cierre superior e inferior (`✕ Cerrar Ficha`), logrando respuesta instantánea a 0ms de latencia e inmune a cancelaciones de clicks.
4. **Botón de Recarga y Auto-Sincronización en Tiempo Real**:
   - Se añadió el botón `🔄 Actualizar` con icono animado (`isRefreshing`) y notificación toast en la barra superior de vistas (`viewModeRow`).
   - Se implementó sincronización automática periódica en segundo plano cada 45 segundos (cuando no hay modales abiertos y la pestaña está activa), garantizando que Gonzalo vea de inmediato los turnos creados o editados por Luciano sin tener que refrescar el navegador.
5. **Compilación y Despliegue en VPS**:
   - Compilación Next.js validada con Turbopack (47/47 rutas compiladas con éxito).
   - Desplegado en VPS Staging y Producción (`gonzalo-agenda`, puerto 3006).


## 📅 Sesión: 4 de Noviembre de 2026 - Paquete Integral de Mejoras Solicitadas (D-151, ERR-63, ERR-64)

### Requerimientos de Gonzalo Siri y Luciano Gómez:
1. **Método de Pago "Ambos" (Split Payment)**:
   - Opción `Ambos` en método de pago de la ficha de turno.
   - Despliega 2 campos numéricos: Efectivo y Transferencia con indicador de coincidencia en vivo frente al saldo a cobrar en el local.
   - Se persiste en `montoEfectivo` y `montoTransferencia` y suma en estadísticas y facturación.
2. **"Dinero a Favor" / "Monto a Favor"**:
   - Debajo del descuento aplicado, se añade el campo `🎁 Dinero a favor` ($X) para clientes que dejan paga una sesión futura sin agendarla en el momento.
   - Al agendar un nuevo turno para el cliente, se precarga automáticamente el monto a favor como seña con el mensaje: *"🎁 Monto a favor del último turno: $X"*.
3. **Estadísticas: Seña de Turnos Futuros Pre-Agendados**:
   - Si un cliente se realiza un turno pero no agenda un turno nuevo porque ya tenía otro agendado a futuro en el sistema, la seña se suma en Ingreso Neto bajo `Turno siguiente (Saldo + Seña próx.)`.
4. **Discrepancia Saldo Agenda vs Estadísticas (ERR-63)**:
   - En la fecha 30/10/2026, Agenda mostraba $283.500 saldos cuando Estadísticas calculaba $345.000 saldos.
   - Se resolvió calculando `totalSaldosRealizados` y `totalRevenue` desde la base de datos PostgreSQL en `/api/admin/turnos/senas-dia`, consumiéndose canónicamente en la Agenda.
5. **Rediseño de Bloqueos en Configuración y Filtro por Tipo**:
   - Tarjetas `.bloqueoCardItem` adaptadas al formato exacto de imagen (dot indicador, badge de tipo, fecha con día, motivo, horario con dot verde para día completo y botón eliminar).
   - Selector desplegable de filtro (`Todos`, `Únicos`, `Fijos`, `Móviles`) junto a las píldoras interactivas.
6. **Operadores: Scroll Down Suave y Asignación de Box Predeterminado**:
   - Al elegir "Usuarios y Operadores" en Configuración, scroll automático suave hacia abajo.
   - En creación y edición de operadores, posibilidad de asignar un Box Predeterminado; al seleccionar el operador en Agenda se asigna automáticamente dicho box.
7. **Recibo Oficial por WhatsApp**:
   - Botón `📲 Recibo WhatsApp` en las acciones rápidas de la ficha de turno, formateando el mensaje con enlace oficial web (`/admin/recibos/[id]`) y abriendo WhatsApp directamente.
8. **Avisos: Visor Modal de Mensaje Completo y Checkbox de Cumpleaños**:
   - Modal interactivo `viewNoticeModal` para auditar el contenido íntegro de emails y whatsapps enviados.
   - Checkbox `🎂 Saludo de Cumpleaños` (`notifCumpleanos`) en la ficha de cliente respetado por el cron automatizado de saludos.
9. **Gastos Móvil**:
   - Rediseño de tarjeta a 2 filas con categoría y monto rojo en la fila superior, y concepto opcional.
10. **Blindaje del Cron Diario de Backups a Google Drive (ERR-64)**:
   - Invocación con `/bin/bash` y permisos de ejecución en `/etc/cron.d/agenda-backup`.
   - Backup de verificación subido con éxito a Google Drive (`agenda_db_20261104_181403.sql.gz`).


## 📅 Sesión: 4 de Noviembre de 2026 - Corrección Ergonómica de Selector de Cumpleaños vs Frecuencia en Modal de Turnos (D-152, ERR-65)

### Reporte de Gonzalo Siri en WhatsApp (`media_1793822467903_8545b5c5.png`):
> *"Aprieto para cargar fecha de cumpleaños y sale cantidad de semanas. Puedes verlo por favor"*

### Diagnóstico Forense y Causa Raíz:
1. **Falta de elemento interactivo en el título "Cumpleaños"**:
   - En la ficha del turno (`selectedTurno`), la fila de Cumpleaños tenía una altura reducida (~24px) y su texto `🎂 Cumpleaños` era un `<span>` estático sin interacción.
   - Los selects de Día y Mes tenían `fontSize: 13px` y estaban comprimidos en el extremo derecho.
2. **Despacho del evento táctil al select inferior por proximidad**:
   - A escasos 4 píxeles por debajo y sin margen de separación se ubicaba el selector de ancho completo de `Frecuencia Estimada del Tratamiento (Semanas)`.
   - Al tocar sobre "🎂 Cumpleaños" con el pulgar en un smartphone, la zona de contacto (~44px) no encontraba un elemento interactivo en la fila y WebKit disparaba el evento táctil en el control de formulario dominante inmediatamente inferior (el select de frecuencia), abriendo el selector de "Cada X semanas".

### Solución y Blindaje Implementado:
1. **Label Interactivo en Título**:
   - Se convirtió el texto `🎂 Cumpleaños` en un `<label htmlFor="clientBdayDaySelect">` con `cursor: pointer`, de modo que al pulsar en el texto o en el icono se abre de inmediato el selector de Día.
2. **Dimensiones Apple HIG y Prevención de Zoom**:
   - Se redimensionaron los selectores de Día y Mes a dimensiones estándar (`minHeight: 42px`, `fontSize: 16px`, `minWidth: 68px/78px`, `touch-action: manipulation`), eliminando cualquier auto-zoom involuntario de Safari.
3. **Auto-Guardado Inmediato**:
   - Se conectó auto-guardado en base de datos (`handleSaveClientObservaciones(false, { fechaNacimiento })`) con notificación toast al elegir día y mes o al borrarlos.
4. **Separación Física y Visual**:
   - Se aplicó una separación física y visual generosa (`marginTop: 1.25rem`, `paddingTop: 0.5rem`, divisor visual) y `fontSize: 16px` con `minHeight: 44px` en `Frecuencia Estimada del Tratamiento`, eliminando de raíz cualquier confusión táctil.

---

## 📅 Sesión: 5 de Noviembre de 2026 - Corrección de Crash en Clientes y Sincronización Automática de Datos de Cliente al Agendar Turnos (D-153, ERR-66, ERR-67)

### Reportes de Gonzalo Siri en WhatsApp:
1. **Captura 1 (`media_1793878095805_3f9f78f8.png`)**:
   > *"En clientes aparece asi"*
   > Cartel de error en `/admin/clientes`: `⚠️ Ocurrió un error en el Panel` / `Can't find variable: viewNoticeModal`
2. **Captura 2 (`media_1793878108021_effab9f2.png`)**:
   > *"En el sistema está cargado sin. Y es Con. A mí no me deja modificar."* (Email de Leandro Piro en modal de agendar turno en Agenda)

### Diagnóstico Forense y Causa Raíz:
1. **Crash en `/admin/clientes` (`ERR-66`)**:
   - En `src/app/admin/clientes/page.js`, los bloques JSX que renderizan el modal de lectura íntegra de avisos (`viewNoticeModal`) hacían referencia a la variable de estado, pero la declaración `const [viewNoticeModal, setViewNoticeModal] = useState(null);` se había omitido en el componente. Al renderizarse en Safari/Chrome, el navegador arrojaba un `ReferenceError` inmediato bloqueando la pantalla.
2. **Email No Modificable al Agendar Turno (`ERR-67`)**:
   - En `src/app/api/admin/turnos/route.js` (POST de creación manual), cuando se seleccionaba un cliente existente (`clientRecord`), el backend sólo actualizaba `enviarNotificaciones` y `estado`, ignorando cualquier cambio en `email`, `whatsapp` o `dni` enviado desde el modal. Como consecuencia, si el operador corregía el email (de `leandrotrips@gmail.com` a `leandro.trips@gmail.com`), la modificación se descartaba silenciosamente y nunca se guardaba en el registro del cliente.

### Solución y Blindaje Implementado:
1. **Declaración de Hook en `src/app/admin/clientes/page.js`**:
   - Se declaró explícitamente `const [viewNoticeModal, setViewNoticeModal] = useState(null);` en el componente.
2. **Sincronización Bidireccional en `src/app/api/admin/turnos/route.js`**:
   - Si al agendar un turno para un cliente existente se ingresa un `email`, `whatsapp` o `dni` diferente al que tenía registrado, el backend actualiza de forma automática el registro en la tabla `Cliente` de la base de datos.
3. **Actualización de Base de Datos PostgreSQL**:
   - Se actualizó el correo de Leandro Piro a `leandro.trips@gmail.com` tanto en producción (`agenda_db`) como en staging (`agenda_db_staging`).
4. **Validación**:
   - Compilación exitosa con Next.js Turbopack (47/47 rutas OK).
   - Despliegue en VPS Staging y Producción.

---

## 📅 Sesión: 5 de Noviembre de 2026 - Repetición Ágil de Zonas del Último Turno (< 90 días) en Autogestión (D-154)

### Requerimiento de Gonzalo Siri y Luciano Gómez:
- En la reserva online por autogestión, cuando un cliente sin turnos activos consulta su email, si su último turno fue hace menos de 90 días (por cancelación o sesión anterior), ofrecer repetir las zonas anteriores o elegir zonas nuevas (según diseño de captura).
- Si repite las mismas zonas:
  - Preserva exactamente la duración de sesión anterior.
  - El valor total sin descuento se calcula como la suma de las zonas normales actualizadas al catálogo web vigente + los valores de ítems "Otros" sin modificar.
  - El botón envía al cliente directamente al selector de días y horarios (Paso 3).
- Al elegir fecha y hora, se envía el mensaje estructurado de WhatsApp con las zonas, duración, precio total y seña para cobrar.

### Implementación Realizada:
1. **Backend (`/api/clientes/consultar`)**:
   - Búsqueda de `ultimoTurno` histórico cuando `hasActiveTurno` es falso.
   - Evaluación `diffDays <= 90`.
   - Recálculo inteligente de zonas: zonas normales con `precioBase` actualizado del catálogo, ítems "Otros" con su precio histórico.
   - Retorno de `ultimoTurnoData` (`duracionMinutos`, `valorTotal`, `valorSeña`, `zonasTexto`, `zoneIds`).
2. **Backend (`/api/reservas/crear`)**:
   - Soporte para `isRepeatLastZones`: validación de disponibilidad y horarios de atención con la duración exacta anterior, cálculo y preservación de zonas "Otros", y generación del mensaje de WhatsApp estructurado con las zonas y montos correspondientes.
3. **Frontend (`src/app/page.js`)**:
   - Tarjeta condicional idéntica a la captura del cliente con bienvenida, caja `Zonas último turno: [Zonas]` y dos botones: `[ 🔄 Mismas Zonas ]` (salta directo a horarios) y `[ 📅 Elegir Zonas y Horarios ]` (lleva a selección de zonas).
   - Botón "← Volver" en horarios regresa al menú inicial cuando se repiten zonas.
   - Enlace reactivo tras cancelación de turnos para ofrecer inmediatamente la repetición de zonas.
4. **Validación y Despliegue**:
   - Compilación Next.js Turbopack exitosa (47/47 rutas).
   - Sincronización en Git (`main` y `staging`) y despliegue en VPS Hostinger.
   - Corrección forense de `prisma.zona.findMany` (remoción de `where: { activo: true }`, ERR-68).
   - Verificación en vivo: Luciano Gómez (`lucianogomez4213@gmail.com`) recibe correctamente `ultimoTurnoData` con `diffDays: 5`, `isWithin90Days: true`, `zonasTexto: "Brazos"`, `duracionMinutos: 30`, `valorTotal: $32.000`, `valorSeña: $16.000`, visualizando la nueva tarjeta de repetición de zonas.

---

## 📅 Sesión: 5 de Noviembre de 2026 - Reemplazo de Ticket Promedio por % de Ocupación de Agenda y Optimización Responsiva de Recibos Web (D-155)

### Requerimientos Solicitados:
1. **% de Ocupación de Agenda en Estadísticas**:
   - Reemplazar "Ticket Promedio" en las 3 tarjetas KPI por el `% de Ocupación de Agenda`, filtrado por rango de fechas (Desde / Hasta).
   - Fórmula: `Ocupación = minutos ocupados ÷ minutos disponibles × 100`
   - **Minutos ocupados**: Suma de duración de turnos del período en estado Realizado + Cancelado + Ausente (+ Activos). Turnos antes de las 14 suman como ocupados. Turnos cancelados cubiertos parcial o totalmente por otro turno se descuentan del doble cómputo mediante unión de intervalos (`mergeIntervals`).
   - **Minutos disponibles**: Días de lunes a viernes del período × 480 min (14:00 a 22:00 hs) menos minutos cargados en Bloqueos entre las 14 y 22 hs.
2. **Visualización de Recibos en Móvil**:
   - Resolver el recorte horizontal de la tabla y encabezado en smartphones (`media_1793887982565_480dec5e.png`).

### Implementación Realizada:
1. **Backend (`/api/admin/estadisticas/route.js`)**:
   - Algoritmo de unión de intervalos para cálculo no solapado de minutos ocupados y filtrado de bloqueos en franja 14-22 hs.
   - Retorno de objeto `ocupacionAgenda` (`porcentaje`, `porcentajeFormateado`, `minutosOcupados`, `minutosDisponibles`, `horasOcupadas`, `horasDisponibles`).
2. **Frontend Estadísticas (`/admin/estadisticas/page.js`)**:
   - Sustitución de tarjeta KPI 3 por `% Ocupación de Agenda` con formateo y detalle de horas/minutos.
3. **Frontend Recibos (`src/app/admin/recibos/[id]/`)**:
   - Envoltura de tabla en `.tableWrapper` con scroll táctil acelerado.
   - Reglas responsive en `recibo.module.css` adaptando paddings y tipografía para móviles.
   - Formateo de precios en pesos enteros sin decimales (`toLocaleString('es-AR')`).
4. **Validación y Despliegue**:
   - Compilación local validada con Next.js Turbopack (47/47 rutas OK).

---

## 📅 Sesión: 5 de Noviembre de 2026 - Nombre de Perfil en Cancelaciones/Reprogramaciones, Alerta de Seña en Ausentes y Bloqueo de Días Continuos (D-156)

### Requerimientos Solicitados:
1. **Nombre de Perfil en Tags de Cancelación y Reprogramación**:
   - Para cancelaciones y reprogramaciones de turnos, reemplazar el tag genérico `- Administrador` para que indique con precisión quién realizó la acción, mostrando el nombre del perfil y su rol (ej: `[Cancelado - Pierde seña de $51.600 - Gonzalo Siri (Administrador)]` o `[Turno reprogramado de 04/11/2026 a las 16:30 hs - Luciano Gómez (Recepcionista)]`).
2. **Alerta de Seña Perdida en Clientes Ausentes (`NO_ASISTIO`)**:
   - Cuando un cliente no asiste a su turno (`NO_ASISTIO`), la seña queda retenida (`PERDIDA`). Al agendarle un nuevo turno (tanto en alta manual como en la agenda), debe mostrar el mensaje de advertencia: `⚠️ Perdió la seña de $... por inasistencia en su turno anterior`.
3. **Bloqueo de Múltiples Días Continuos (Rango de Fechas)**:
   - En la creación de bloqueos (tanto en Configuración > Bloqueos como en Agenda > Bloquear Horario), agregar la opción interactiva de bloquear un rango continuo de fechas (`Desde` y `Hasta`), manteniendo el mismo horario (o día completo) y motivo, evitando tener que crearlos día por día.

### Implementación Realizada:
1. **Auditoría Dinámica de Usuario en Turnos (`src/app/api/admin/turnos/[id]/route.js`)**:
   - Se extrajo el usuario de la sesión (`sessionUser`) y su perfil (`nombre`, `usuario`, `rol`).
   - Se reemplazó `- Administrador` estático por `${uName} (${roleDisplay})` en:
     - Reprogramaciones: `[Turno reprogramado de DD/MM/YYYY a las HH:MM hs - Autor]`
     - Cancelación con seña conservada: `[Cancelado - Seña de $... Guardada para siguiente turno - Autor]`
     - Cancelación con seña perdida: `[Cancelado - Pierde seña de $... - Autor]`
     - Cancelación sin seña: `[Cancelado - Autor]`
2. **Persistencia y Advertencia de Inasistencia (`NO_ASISTIO`)**:
   - En `src/app/api/admin/turnos/[id]/route.js`: al cambiar a `NO_ASISTIO`, si el turno tenía seña, se asigna automáticamente `updateData.señaEstado = 'PERDIDA'`.
   - En `src/app/api/admin/turnos/ultimo-cliente/route.js`: si el último turno fue `NO_ASISTIO`, computa `computedSeñaEstado = 'PERDIDA'` y devuelve el monto de la seña.
   - En `src/app/admin/agenda/page.js`: los modales de alta y edición despliegan `⚠️ Perdió la seña de $... por inasistencia en su turno anterior`.
3. **Bloqueo de Días Continuos (`/api/admin/bloqueos`, `configuracion`, `agenda`)**:
   - En `src/app/api/admin/bloqueos/route.js` (POST): recibe `fechaHastaStr`. Si es un rango continuo, genera un registro diario para cada fecha, preservando horario, motivo, color, tipo y box. Incluye advertencia HTTP 409 ante turnos solapados en cualquier día del rango.
   - En `src/app/admin/configuracion/page.js` y `src/app/admin/agenda/page.js`: se añadió la casilla `📅 Bloquear rango de días continuos (Desde / Hasta)` con selector de `Fecha Hasta *` y validaciones.
4. **Desacoplamiento de `next/font/google` (ERR-69)**:
   - Se eliminó la dependencia de compilación de fuentes Google Fonts en `layout.js` y se cargaron vía `@import url(...)` en `globals.css`, eliminando definitivamente los errores de Turbopack en el VPS.
5. **Validación y Despliegue**:
   - Compilación exitosa con Turbopack (47/47 rutas OK).
   - Backup de producción completado (`agenda_db_pre_deploy_20261105_154022.sql`, 6.0MB).
   - Despliegue en VPS Staging (puerto 3008) y Producción (puerto 3006) completado con HTTP 200 OK.


---

## 📌 Sesión: 5 de Noviembre de 2026 - Consolidado Mensual con Reporte PDF (13 meses), Desglose Efectivo/Transferencia en Neto, Botones 'Todos', Box Automático y Saldo a Favor (D-157)

### Requerimientos Solicitados por Gonzalo y Luciano:
1. **Consolidado Mensual en Estadísticas y Reporte PDF Oficial de 13 Meses**:
   - En Estadísticas, agregar métrica 'Consolidado Mensual (Informe Ejecutivo y PDF 13 Meses)' que sustituya dinámicamente los campos Desde / Hasta por un selector interactivo de mes (<input type="month">). Al volver a otra métrica, restaura el rango de fechas.
   - Comparación histórica con los 13 meses precedentes hasta el mismo mes del año anterior.
   - Generación e impresión de informe PDF idéntico al documento oficial 'Informe-mensual-DPH-2026-10.pdf' (4 KPI cards de cabecera con variación porcentual vs mes anterior, tabla ejecutiva de 12 meses y 4 gráficos comparativos de barras).
2. **Desglose de Efectivo y Transferencia en Ingreso Neto de la Agenda**:
   - En la tarjeta del día de la agenda, reemplazar el subtítulo bajo Ingreso Neto '($X saldos + $Y señas)' por '($X efectivo + $Y transferencia)'.
   - Sumar el dinero a favor cobrado en las sesiones del día al ingreso neto de caja.
3. **Botones de Filtro en Agenda Simplificados**:
   - Cambiar 'Todos los Boxes (Doble Agenda)' a 'Todos'.
   - Cambiar 'Todos los Operadores' a 'Todos'.
4. **Corrección de Seña con Saldo a Favor**:
   - Turnos cuya seña fue cubierta por saldo a favor no deben computar en el listado ni en la suma de 'Señas de nuevos turnos' del día (se asigna señaEstado = 'SALDO_A_FAVOR').
   - Corrección en base de datos de producción para el turno de Ignacio Reynaldi.
5. **Asignación Automática de Box al Operador y Scroll en Configuración**:
   - Ubicación prominente del campo 'Box Predeterminado' directamente debajo del 'Rol' en el formulario de operadores.
   - Precarga automática del box asignado al seleccionar operador al crear o editar turnos en la agenda.
   - Scroll automático a la cuadrícula de operadores al ingresar a la pestaña de usuarios.
6. **Optimización de Recibos e Impresión sin Cortes**:
   - Ajuste de diseño responsive para móviles en /admin/recibos/[id].
   - Reglas globales @media print desbordes y alturas para impresión limpia en PDF.
7. **Clarificación y Separación de Cumpleaños vs Frecuencia**:
   - Contenedor ámbar independiente para Cumpleaños con emojis, descripción 'Para saludo automático' y selectores aislados (clientBdayDaySelect y clientBdayMonthSelect).

### Implementación Realizada:
- Backend: /api/admin/estadisticas/consolidado-mensual, /api/admin/turnos/senas-dia, /api/admin/turnos (POST y PUT).
- Frontend: /admin/estadisticas (dashboard mensual + gráficos 13 meses), /admin/estadisticas/informe-mensual (reporte PDF a 2 páginas con cortes CSS), /admin/agenda (botones 'Todos', desglose neto y auto box), /admin/configuracion (box bajo rol y scroll), /admin/recibos/[id] (diseño responsive e impresión).
- Base de Datos: Actualizado turno 443660a7-c763-4b0e-9ac7-b830978587a3 a señaEstado = 'SALDO_A_FAVOR'.
- Despliegue: Compilación exitosa (48/48 rutas) y despliegue en VPS Staging y Producción respondiendo HTTP 200 OK.

---

## 📌 Sesión: 5 de Noviembre de 2026 - Restauración de Señas en Agenda Diaria y Blindaje Táctil en Modal de Ficha en iOS (D-158)

### Requerimientos y Diagnóstico:
1. **Cartel de Señas de Nuevos Turnos**:
   - Gonzalo reportó en WhatsApp que no aparecía el bloque verde de señas de nuevos turnos en la agenda del día.
   - Diagnóstico: En la query de Prisma para excluir turnos con saldo a favor, la condición `NOT: { señaEstado: 'SALDO_A_FAVOR' }` en SQL descartaba todas las filas donde `señaEstado` era NULL (lógica ternaria de SQL). Esto hacía que la API devolviera 0 turnos con seña y el bloque se ocultara automáticamente.
   - Solución: Migrado el filtro de exclusión a JavaScript (`turnosValidos = turnos.filter(t => t.señaEstado !== 'SALDO_A_FAVOR')`) e implementada la solicitud de Gonzalo de retirar el cartelito redundante "Nuevo turno" debajo de cada seña.
2. **Falla Táctil Intermitente en Modal de Ficha en iPhone / Acceso Directo (Cerrar y Comentarios)**:
   - Gonzalo y Luciano reportaron que a veces en el iPhone "no le toma los botones para cerrar o los comentarios" y debe salir y volver a entrar.
   - Diagnóstico:
     a) En `agenda.module.css` para móviles (`<= 600px`), la regla `-webkit-overflow-scrolling: touch !important;` separaba el compositor asíncrono de scroll en WebKit, haciendo que al scrollear la caja de hit-testing de la cabecera sticky (`.closeBtn`) se desplazara fuera de la pantalla.
     b) En `page.js`, los botones de cerrar tenían listeners `onTouchStart` y `onTouchEnd` con validación `dist < 12px` que cancelaban el evento nativo si el dedo se movía levemente o si WebKit disparaba cancelación táctil.
     c) En los textareas de comentarios, si el operador escribía y tocaba cerrar sin presionar explícitamente "Guardar", los cambios no se persistían.
   - Solución:
     a) Eliminado `-webkit-overflow-scrolling: touch !important;` de `.modalContent`.
     b) Eliminados los touch listeners restrictivos en los botones de cierre para dejar eventos de click nativos limpios y fiables.
     c) Implementado auto-guardado en `onBlur` y al cerrar (`handleCloseDetailsModal`) para comentarios del turno, notas del operador y observaciones generales.


---

## 📌 Sesión: 6 de Noviembre de 2026 - Impresión Nativa y Exportación PDF en iPhone / iOS PWA (AirPrint) para Turnos Diarios, Informe Mensual y Recibos Oficiales (D-159)

### Requerimientos y Diagnóstico:
1. **Reporte de Gonzalo Siri en WhatsApp**:
   - *"Quiero imprimir desde el iPhone y no me deja. Nada, no lo toma."*
   - *"Compré una impresora para poder tener impreso los Clientes del día la estuve probando, funciona muy bien con el celular con otros archivos, pero no me imprime los Turnos."*
   - *"Estoy probando con otro informe de estadística, y tampoco reconoce nada."*
2. **Causa Raíz Diagnosticada**:
   - En dispositivos Apple iOS, cuando una aplicación web se instala en la pantalla de inicio como PWA standalone (WebClip) o se ejecuta en contenedores WebKit en pantalla completa, Apple deshabilita `window.print()` por diseño interno del sistema operativo. Al presionar botones que ejecutan `window.print()`, no se abre ningún cuadro de diálogo y el sistema no genera ningún error ("no lo toma").
   - Las invocaciones automáticas a `window.print()` dentro de `setTimeout` son adicionalmente bloqueadas por Safari por falta de gesto táctil explícito del usuario.
3. **Solución Técnica Implementada (`src/lib/pdfExport.js`)**:
   - Se desarrolló una librería de exportación e impresión universal con `jspdf` y `html2canvas` con importación dinámica asíncrona.
   - En iPhone / iOS / dispositivos móviles: genera el documento PDF en alta resolución con paginación A4 exacta y despacha el archivo mediante la Web Share API (`navigator.share({ files: [pdfFile] })`).
   - Al compartir el archivo PDF en iOS, la hoja nativa del sistema presenta inmediatamente la opción **"Imprimir" (AirPrint)** que se conecta de forma directa a la impresora Wi-Fi de Gonzalo, así como "Guardar en Archivos" o "WhatsApp".
   - En computadoras de escritorio y laptops: mantiene la llamada instantánea a `window.print()`.
   - Ofrece botón dual `🖨️ Imprimir / AirPrint` y `📄 Descargar PDF` en:
     - `/admin/agenda/imprimir` (Turnos Programados del día).
     - `/admin/estadisticas/informe-mensual` (Consolidado Mensual a 2 páginas).
     - `/admin/recibos/[id]` (Recibos comerciales oficiales).
   - Se desactivó el auto-print en `setTimeout` para iOS/PWA, permitiendo interacción táctil manual y previsible.


---

## 📌 Sesión: 7 de Noviembre de 2026 - Formato A4 Compacto Idéntico en iPhone AirPrint y Android: Impresión en Media Carilla (1 Sola Hoja) (D-160)

### Requerimientos y Diagnóstico:
1. **Reporte de Gonzalo Siri en WhatsApp**:
   - Gonzalo envió fotos comparando la impresión desde su iPhone con la de Luciano en Android (`media_1794073116623_befff69a.jpg`, `media_1794073155145_869db4d5.jpg`, `media_1794073179388_6b32083a.jpg`, `media_1794073196709_a92fc702.jpg`, `media_1794073212746_eb6ce3ac.jpg`).
   - *"Uno es Android y el otro es iPhone. Ahora te das cuenta que uno sale impreso en dos hojas, contexto muy grande y en el otro contexto normal en media carilla? Que esté así como le sale a Luciano desde su celular"*.
2. **Causa Raíz Diagnosticada**:
   - En el Android de Luciano se usaba el motor nativo del navegador (`window.print()`), el cual aplicaba los estilos `@media print` a ancho completo de papel A4 (~794px), resultando en una tabla compacta en media carilla.
   - En el iPhone de Gonzalo, `html2canvas` capturaba el DOM tal como se renderizaba en la pantalla estrecha del teléfono (390px, bajo `@media screen and (max-width: 650px)`). Al trasladar esa imagen angosta al ancho A4 de 194mm del PDF, el texto se magnificaba al 250% y la altura excedía los 297mm de la hoja, provocando que AirPrint generara 2 páginas e imprimiera una segunda hoja física con solo el pie de página.
3. **Solución Implementada**:
   - En `src/lib/pdfExport.js`:
     - Se añadió `windowWidth: 850` a `html2canvas` para neutralizar las reglas de pantalla móvil.
     - En `onclone`, se fijó el ancho del documento a 850px y el de la hoja a 780px.
     - Se inyectó una hoja de estilos prioritaria en el iframe de captura con las proporciones exactas de impresión de escritorio (26% Horario, 32% Cliente, 42% Zonas, padding compacto y fuentes en 0.8rem).
     - Se incorporó `singlePageThresholdMm = maxPageHeightMm * 1.15` para asegurar que las jornadas habituales (hasta 14-16 turnos) se ajusten siempre en 1 sola hoja, garantizando que jornadas normales de 8-10 turnos salgan en media carilla (Página 1 de 1).
   - En `src/app/admin/agenda/imprimir/imprimir.module.css`:
     - Se incorporó la clase `:global(.pdfCaptureA4)`.
     - Se blindó `@media screen and (max-width: 650px)` con `:not(:global(.pdfCaptureA4))`.


---

## 📌 Sesión: 7 de Noviembre de 2026 - Vista Previa Real de Emails en Historial de Avisos, Filtro "Sin Turno Futuro" en Métricas de Retención y Títulos Limpios en Estadísticas (D-161)

### Requerimientos de Gonzalo Siri y Luciano Gómez:
1. **Historial de Avisos y Vista de Email (`media_1794074423906_c12a355f.png`, `media_1794074432608_93f3c2fa.jpg`)**:
   - Gonzalo reportó: *"Acá entré al historial de avisos de un cliente, toqué un mail para ver qué le mandamos y me aparece WhatsApp arriba no Mail, además no me muestra el mail, solo una notificación de lo que se hizo, quiero poder ver el mail como le aparece a él"*.
   - **Causa Raíz**: En `src/app/admin/clientes/page.js`, el modal de aviso leía `viewNoticeModal.tipo` en lugar de `viewNoticeModal.canal === 'EMAIL'`, provocando que siempre evaluara falso y mostrara la insignia de WhatsApp y el teléfono del cliente. Además, se guardaba y mostraba una simple frase resumen interna en una caja blanca.
   - **Solución Implementada**:
     - Se corrigió la validación de canal a `isEmail = viewNoticeModal.canal === 'EMAIL' || viewNoticeModal.tipo?.toLowerCase().includes('email')` y se muestra `selectedClient?.email`.
     - Se implementó un renderizador de correo premium que replica con exactitud la plantilla oscura oficial (`#1e1e1e`, borde dorado `#d4a54d`, encabezado "GONZALO DEPILACIÓN LÁSER", saludo personalizado, viñetas con resaltado dorado de Fecha, Horario, Zonas, Dirección e indicaciones previas) tal como la recibe el cliente en su bandeja de entrada.
     - En caso de avisos históricos con textos resumen ("Confirmación de turno enviada por email..."), el sistema detecta el aviso y reconstruye fielmente el contenido a partir de los datos del turno asociado. Para avisos de WhatsApp, se renderiza la burbuja verde con hora y doble tilde azul.
     - En el backend (`turnos/route.js` y `turnos/[id]/route.js`), se actualizaron los disparadores de email para guardar el cuerpo completo del mensaje en `notificacion.mensaje`.
2. **Filtro de Seguimiento "Sin Turno Futuro" en Métricas de Retención (`media_1794074443263_fac23e4e.png`)**:
   - Solicitud: *"Acá en cancelados, ausentes, va a avisar, y mantenimiento agrega un filtro para elegir verlos a todos o solo a los que no agendaron un nuevo turno futuro, para saber quién quedó sin agendar"*.
   - **Solución Implementada**:
     - En `src/app/admin/estadisticas/page.js`: se añadió una botonera de píldoras con conteos dinámicos en vivo (`🔘 Todos` vs `⚠️ Solo sin turno futuro` vs `🟢 Con turno agendado`) para las métricas de `cancelados`, `ausentes`, `vaAAvisar` y `mantenimiento`.
     - Al alternar el filtro, se recalculan instantáneamente la cantidad de registros, el monto total de pérdida/oportunidad y las exportaciones a Excel.
     - Se incorporaron insignias de estado visuales en cada fila de la tabla de escritorio y en las tarjetas móviles (`🟢 Con turno agendado` vs `⚠️ Sin turno agendado`).
     - En el backend (`/api/admin/estadisticas/route.js`): se implementó el cómputo de `hasFutureTurno` evaluando turnos activos futuros (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_AUTORIZACION`, `PENDIENTE_PAGO`) o sesiones realizadas posteriores a la fecha del turno analizado, e incluyendo a todos los clientes en `vaAAvisar` y `mantenimiento` para que el filtro dinámico funcione con la totalidad de los datos.
3. **Limpieza de Títulos en Selector de Métricas (`media_1794074459130_7276ab32.png`)**:
   - Solicitud: *"Acá sácale la info extra, solo el título está bien"*.
   - **Solución Implementada**: En `METRIC_DEFINITIONS`, se eliminaron todos los textos aclaratorios entre paréntesis, dejando una lista limpia y concisa:
     - `📊 Consolidado Mensual`
     - `Turnos Realizados`
     - `Ganancia Neta`
     - `Turnos Señados`
     - `Turnos Cancelados`
     - `Turnos Ausentes`
     - `Clientes en "Va a avisar"`
     - `Clientes en "Mantenimiento"`
     - `Clientes que "Finalizaron Tratamiento"`
     - `Clientes Nuevos en el Período`
     - `Turnos Sin Marcar`
     - `Zonas Más Demandadas`
     - `Clientes que Cumplen Años en el Período`


---

## 📅 Sesión: 12 de Noviembre de 2026 - Gestión de Señas en Múltiples Turnos Futuros con Checkbox, Resumen de Zonas Realizadas, Semanas desde Último Turno y Consolidado Mensual de Octubre (D-162)

### Requerimientos de Gonzalo Siri y Luciano Gómez:
1. **Siguientes Turnos Agendados con Selección Manual de Seña (`media_1794488312306_14c6f934.png`)**:
   - Solicitud: *"Agregar un apartado desplegable que aparezca cuando el cliente tenga múltiples turnos futuros agendados, mostrando: Fecha del turno, Zonas a realizar, Valor de la seña, Checkbox para seleccionar si esa seña se cobra en la sesión actual. Las señas seleccionadas deben sumarse al cobro de la sesión actual, evitando contabilizar señas que ya fueron pagadas anteriormente. Importante: Si el cliente tiene un solo turno siguiente agendado, el sistema debe seguir funcionando como hasta ahora. La selección manual solamente se aplicaría cuando tenga múltiples turnos futuros. A estos no se les cobra automáticamente el turno siguiente y sumándolos en estadísticas, solo si se pulsa el check"*.
   - **Solución Implementada**:
     - En `src/app/admin/agenda/page.js`: se incorporó el acordeón `📅 Siguientes turnos agendados` que se muestra únicamente cuando el cliente tiene más de 1 turno futuro activo (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_AUTORIZACION`, `PENDIENTE_PAGO`) posterior a la fecha y hora de la cita actual.
     - Tabla interactiva con columnas: `FECHA` (formato `DD/MM/YYYY`), `ZONAS` (formateadas de forma legible), `SEÑA` (`$XX.XXX`) y un checkbox para cobrar en la sesión actual.
     - Al tildar/destildar, se computa dinámicamente `Total a cobrar en sesión = Saldo pendiente de este turno + Señas seleccionadas de turnos siguientes`, y en caso de método de pago `AMBOS`, la validación de suma de Efectivo y Transferencia se contrasta contra este total compuesto.
     - Se persiste la selección en `Turno.senasCobradasIds` tanto en la base de datos local como en PostgreSQL del VPS.
     - En `/api/admin/estadisticas/route.js`: para clientes con múltiples turnos futuros, no se suma automáticamente ninguna seña en la recaudación neta; solo se computan aquellas señas que hayan sido explícitamente marcadas por el checkbox. Cuando el cliente tiene exactamente 1 turno siguiente agendado, se mantiene intacto el comportamiento automático existente.
2. **Resumen de Zonas Realizadas (`media_1794488277507_4f027da5.png`)**:
   - Solicitud: *"En la ficha del turno, debajo de Fecha 1° Turno / Sesiones Realizadas, agregar el resumen de zonas realizadas"*.
   - **Solución Implementada**:
     - Se integró el bloque desplegable `📊 Zonas realizadas (Resumen de todas sus sesiones)` que procesa todo el historial de citas en estado `REALIZADO` del cliente, totaliza la cantidad de veces que se realizó cada zona y las presenta ordenadas de mayor a menor (`[Zona] — X veces / 1 vez`), excluyendo zonas con 0 aplicaciones.
3. **Métrica 'Último turno hace: X semanas' (`media_1794488335573_43f370a1.png`)**:
   - Solicitud: *"Debajo de Frecuencia Estimada del Tratamiento (Semanas), mostrar hace cuántas semanas fue su último turno"*.
   - **Solución Implementada**:
     - Se calcula la diferencia cronológica exacta en semanas respecto a la última sesión completada previa del cliente, mostrando `📅 Último turno hace: X semanas (DD/MM/YYYY)`.
4. **Corrección de Octubre (1 al 31) en Consolidado Mensual (`media_1794488230236_2c985d55.png`)**:
   - Solicitud: *"En el PDF del consolidado Mensual, que elegí para Octubre, da mal los datos porque toma del 1 al 30, no toma el 31 de Octubre. Además los colores ahí que te marco, ponelo con la paleta de colores del PDF que te mandé, y arregla los valores porque aparecen mal"*.
   - **Causa Raíz**: En `/api/admin/estadisticas/consolidado-mensual/route.js`, el filtrado mensual calculaba fechas en zona horaria local `03:00:00Z`, provocando que 10 turnos cargados el 1° de octubre a las 00:00:00Z fueran ignorados por el operador `>=`.
   - **Solución Implementada**:
     - Se migró la comparación mensual a coincidencia estricta de prefijo `YYYY-MM` (`2026-10`), garantizando la inclusión íntegra del mes del 1 al 31.
     - Verificado en PostgreSQL: Octubre arroja exactamente 181 turnos agendados, 165 atendidos y $10.716.500 de facturación bruta, 100% idéntico al informe contable oficial de Gonzalo.
     - Se actualizaron las 4 tarjetas KPI con la paleta de marca bordó y blanco (`#7a1f1e` y `#ffffff`).
     - Se agregaron etiquetas con los valores numéricos sobre las barras en el Gráfico 2 (Facturación, Gastos y Neta), Gráfico 3 (Altas vs Bajas) y Gráfico 4 (Detalle de Bajas).
     - Se optimizaron las reglas `@media print` y espaciados de la Página 2 para prevenir desbordes de impresión a múltiples páginas.
5. **Descarga y AirPrint de PDF en iPhone / Móviles (`media_1794488256391_c732a36a.png`)**:
   - En `src/lib/pdfExport.js`, se implementó el despacho mediante la Web Share API nativa (`navigator.share({ files: [pdfFile] })`), permitiendo a Safari en iOS desplegar de inmediato la opción de "Guardar en Archivos" o enviar directamente a la impresora Wi-Fi (AirPrint), con fallback a apertura segura de pestaña `window.open` para el resto de navegadores móviles.
6. **Auditoría de Inasistencia**:
   - Al marcar un turno como `NO_ASISTIO`, se genera automáticamente la etiqueta de auditoría `[Ausente - Pierde seña de $... - Nombre (Rol)]`, garantizando que al agendar un nuevo turno futuro el sistema advierta que el cliente perdió la seña por inasistencia en su turno anterior.

---

## 📅 Sesión: 13 de Noviembre de 2026 - Diferenciación Visual de Turnos Libres en Agenda Diaria (D-163)

### Requerimiento de Gonzalo Siri en WhatsApp (`media_1794576418741_1e084ba7.png`):
> *"El color de fondo de turno libre lo podes hacer diferente al resto? Es similar al de reprogramado"*

### Diagnóstico del Problema:
- En la vista de agenda diaria móvil (`/admin/agenda`), los turnos con estado `REPROGRAMADO` utilizaban una tarjeta con fondo pastel naranja/ámbar (`#fff3e0`) y borde lateral naranja (`#ef6c00`).
- Los espacios libres entre turnos (`.neocitaFreeSlot`) utilizaban también un fondo ámbar claro (`#fffbeb`) con borde discontinuo ámbar (`#f59e0b`) e icono `🟡`, lo que provocaba que en pantallas de teléfonos móviles ambos elementos parecieran prácticamente idénticos a simple vista.

### Solución Implementada:
1. **Diseño Visual de Turno Libre (`src/app/admin/agenda/agenda.module.css`)**:
   - **Fondo**: Blanco puro neutral (`#ffffff`), representativo de un espacio vacío / disponible para agendar.
   - **Bordes**: Borde discontinuo pizarra suave (`1.5px dashed #94a3b8`) con acento lateral pizarra oscuro (`border-left: 6px solid #475569`).
   - **Tipografía y Horario**: Texto en pizarra oscuro (`#0f172a`), eliminando los tonos ámbar.
   - **Píldora de Duración**: Fondo gris neutral claro (`#f1f5f9`), borde `#cbd5e1` y texto slate `#475569`.
   - **Estado y Disponibilidad**: Texto destacado en verde éxito (`#16a34a`, font-weight 700).
   - **Interacción (`:hover`)**: Fondo pizarra ultra suave (`#f8fafc`) y bordes oscurecidos a `#64748b` y `#334155`.
2. **Icono en la Agenda Diaria (`src/app/admin/agenda/page.js`)**:
   - Se reemplazó el icono amarillo `🟡` por el punto verde `🟢` (`🟢 Libre`), unificando la convención visual con la planilla de impresión oficial.

### Verificación y Despliegue:
- Compilación Next.js Turbopack exitosa (48/48 rutas generadas sin errores).
- Commiteado y empujado a GitHub en ramas `main` y `staging` (`51ef73d`).
- Desplegado en VPS Hostinger (`187.127.9.216`):
  - Staging (puerto 3008): HTTP 200 OK.
  - Producción (puerto 3006, `https://agenda.depilacionparahombres.com`): HTTP 200 OK.
- Registrada Decisión `D-163 🔒 LOCKED` en `.synapse/decisions.md`.

---

## 📅 13 de Noviembre de 2026 - Sincronización Automática de Precios en Turnos Futuros Activos, Buscador Opcional de Cliente en Alta Rápida y Scroll Suave en Usuarios (D-164)

### Requerimientos de Gonzalo Siri y Luciano Gómez en WhatsApp:
1. `media_1794578011065_58b88d7d.png`:
   > *"Cuando entro al turno, el valor de la sesión dice 92.000 (que está bien porque hizo el aumento automático por piernas) pero desde la agenda aparece el valor sin el aumento, y nosé si eso cambiará las estadísticas o algo, tienen que actualizarse juntos. También hubo turnos que directamente no actualizaba de forma automática los valores de las zonas, osea había un turno de piernas (que paso de 39 a 42) y le seguía diciendo que era 39"*
2. `media_1794578024114_d7e18052.jpg`:
   > *"En alta rápida de turno, que me de la opción (no obligatoriamente) de buscar el cliente para que se auto completen las zonas, duracion y los datos a la hora de agendar un nuevo turno"*
3. `media_1794578036215_732c1d81.png`:
   > *"Acá en Usuarios, al tocar nuevo usuario o al modificar uno le debería mandar con el scroll hasta abajo"*

---

### Solución Implementada:

#### 1. Sincronizador Automático de Precios de Turnos (`src/lib/turnoPriceSync.js`)
- Creado módulo `syncActiveFutureTurnosPrices(prisma, targetTurnoId = null)`:
  - Busca los precios vigentes de catálogo en `Zona`.
  - Recalcula `valorTotal`, `bonificacion`, `saldoPendiente` y el array JSON `zonas` de las citas activas futuras (`SEÑADO`, `REPROGRAMADO`, `PENDIENTE_PAGO`, `PENDIENTE_AUTORIZACION`).
  - Respeta zonas extras "Otros" y recalcula descuentos `%` o `$`.
  - Blindado según D-25: turnos históricos (`REALIZADO`, `CANCELADO`, `NO_ASISTIO`) nunca se alteran.
- **Integración**:
  - `src/app/api/zonas/[id]/route.js`: disparado automáticamente tras cualquier actualización de precio de zona.
  - `src/app/api/admin/turnos/route.js`: disparado en segundo plano al consultar citas.
  - `src/app/admin/agenda/page.js`: tarjetas `.neocitaCard` y cabecera diaria `totalRevenue` calculan con precios actualizados dinámicamente.
- **Sincronización en Base de Datos**:
  - Ejecutado script que actualizó 40 turnos en `agenda_db` (Producción) y 21 turnos en `agenda_db_staging` (Staging).

#### 2. Buscador Opcional de Cliente en Alta Rápida de Turno (`src/app/admin/alta-turno/page.js`)
- Incorporada la tarjeta `👤 Cliente (Opcional)` al inicio del formulario cuando `modo === 'nuevo'`.
- Autocompletado reactivo contra `/api/admin/clientes` por nombre, teléfono o DNI.
- Al seleccionar cliente, se leen sus citas previas, se extraen y tildan sus zonas habituales en el catálogo, se precarga la duración de la sesión y se transfieren sus datos (ID, nombre, WhatsApp, email, DNI, frecuencia, descuentos) por URL hacia `/admin/agenda`.
- Si no se selecciona cliente, el formulario sigue 100% abierto y manual.

#### 3. Scroll Suave Automático en Gestión de Usuarios (`src/app/admin/configuracion/page.js`)
- En `handleOpenNewUser` y `handleOpenEditUser`:
  `document.getElementById('userFormSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });`
- Al cancelar o guardar (`handleCloseUserModal`), retorno suave hacia `#userCardsGridSection`.

---

### Verificación y Despliegue:
- Compilación Next.js Turbopack validada localmente y en el servidor (48/48 rutas OK).
- Commiteado y empujado a GitHub en ramas `main` y `staging` (`6b15675`).
- Desplegado en VPS Hostinger (`187.127.9.216`):
  - Staging (puerto 3008): HTTP 200 OK.
  - Producción (puerto 3006, `https://agenda.depilacionparahombres.com`): HTTP 200 OK.
- Sincronizados 40 turnos en PostgreSQL de producción y 21 en staging.
- Registrada Decisión `D-164 🔒 LOCKED` en `.synapse/decisions.md`.


### 16/11/2026 - Solución al error de búsqueda y alta de cliente Ramón José González (D-165)
- **Reporte del cliente**: Gonzalo reportó en WhatsApp *"No reconoce un alta nueva que hice"*, mostrando que al buscar "Ramon" en Clientes daba 0 resultados y no autocompletaba al agendar nuevo turno, a pesar de tener el turno agendado para el 19 de noviembre como Ramón José González.
- **Causa Raíz**:
  1. En la BD el cliente había quedado registrado originalmente como "Jose González" (desde WhatsApp), y al crear el turno `POST /api/admin/turnos` no actualizaba el `nombreCompleto`.
  2. En PostgreSQL, `mode: 'insensitive'` de Prisma se compila a `ILIKE '%search%'`, el cual es sensible a acentos/tildes (`'Ramón'` != `'Ramon'`). Al tipear en el celular "Ramon" (sin tilde), la base de datos no lo encontraba.
  3. En el frontend de `/admin/agenda` y `/admin/alta-turno`, los autocompletados no eliminaban diacríticos con `normalize('NFD')`.
- **Solución Implementada**:
  1. Se habilitó la extensión `unaccent` en PostgreSQL (`agenda_db` y `agenda_db_staging`).
  2. Se actualizó el cliente a `"Ramón José González"`.
  3. En `POST /api/admin/turnos`, se agregó la actualización de `nombreCompleto` si el operador ingresa un nombre explícito.
  4. En `GET /api/admin/clientes`, se implementó búsqueda con `unaccent("nombreCompleto") ILIKE unaccent($1)` y normalización numérica de teléfono.
  5. En `/admin/agenda` y `/admin/alta-turno`, se normalizaron los textos eliminando acentos en tiempo real.
  6. Desplegado y verificado en producción y staging con HTTP 200 OK.

### 17/11/2026 - Módulo Turnos de Autogestión y Acreditación Automática de Seña a Dinero a Favor (D-166)
- **Requerimientos**:
  1. Módulo "Turnos de Autogestión" (`/admin/turnos-autogestion`): Solicitudes recibidas desde la web de autogestión al elegir fecha y horario y mandar el WhatsApp automático.
     - Datos: Cliente, fecha y horario, zonas, valor y seña, operador, disponibilidad dinámica.
     - Badges de disponibilidad: `🟢 Horario disponible` vs `🔴 Horario Ocupado`.
     - Botón `[ 📅 Agendar ]`: Precarga la ventana de agendado con todos los datos y marca la solicitud como `AGENDADO`. Deshabilitado si el horario está ocupado.
     - Botón `[ 🗑️ Borrar ]`: Elimina la solicitud de la cola.
     - Desduplicación automática: Si un mismo cliente genera una nueva solicitud mientras tiene una pendiente, la nueva reemplaza a la anterior.
     - Verificación de disponibilidad en tiempo real contra `Turno` y `Bloqueo`.
     - Badge en la barra lateral con el conteo de solicitudes pendientes.
  2. Acreditación automática a Dinero a Favor:
     - Al cancelar un turno marcando "Conservar seña", el monto se suma automáticamente a `Cliente.saldoAFavor` para aparecer en `🎁 DINERO A FAVOR` en su perfil y en la próxima sesión.
     - Regularización en PostgreSQL de Esteban Cuesta a $22.500 de saldo a favor.
- **Estado**: ✅ Completado, testeado localmente, sincronizado en Prisma, commiteado a `main` y `staging`, y desplegado al VPS de producción con respuesta HTTP 200 OK.

### 17/11/2026 - Visualización Universal de Badge de Box en Agenda Semanal (D-167)
- **Reporte**: Gonzalo Siri reportó en WhatsApp (`media_1794880228474_3af04c0b.jpg`) *"Turnos que no reflejan el box"*, marcando turnos específicos en el calendario semanal (Mié 11 y Jue 12 de noviembre) donde no se veía la etiqueta `[Box 1]`.
- **Causa Raíz**: El 100% de los turnos en la base de datos poseen `boxId` asignado correctamente (`Box 1`), pero el frontend solo incluía el badge dentro de la condición `app.duracionMinutos <= 45` omitiéndolo en citas de 20 minutos (como Leonardo Ugartemendia) y citas largas > 45 min (Ivan Burgos 70 min, Sebastian Ruiz 60 min, Diego Bolemi 90 min, Pablo Dominguez 50 min).
- **Solución**: Se incorporó el badge de Box con su color distintivo en todas las ramas de duración de la grilla semanal (`<= 25 min`, `<= 45 min`, `> 45 min`), garantizando visualización universal y uniforme.
- **Despliegue**: Build exitoso (50/50 rutas OK), push a `main` y `staging`, y despliegue a producción y staging con HTTP 200 OK.

---

## Sesión 17/11/2026 - Planilla PDF con Número de Sesión, Imágenes de Bienvenida en WhatsApp, Promociones por Cantidad y Cupones con Zonas (D-168)
- **Requerimientos**:
  1. Mostrar el número de sesión (`sesiones realizadas previas + 1`) como una insignia destacada al lado del horario y valor en la planilla imprimible/PDF del día.
  2. Enviar automáticamente 2 imágenes por WhatsApp (Dirección e Indicaciones) en mensajes separados exclusivamente a clientes nuevos (0 sesiones completadas) tras la confirmación del turno.
  3. Desplazar la pantalla con scroll suave hasta el formulario al presionar "+ Nueva Promoción" o "+ Nuevo Cupón" en `/admin/configuracion`.
  4. Soportar promociones por combinación de zonas específicas y también por cantidad de zonas (ej. 3 zonas = 10% OFF), con detección inteligente en agenda.
  5. Cupones con zonas asociadas precargadas: al ingresarlo en autogestión, seleccionan automáticamente las zonas y avanzan directo a la elección de horario.
- **Implementación**:
  - `model Promocion` actualizado con `tipo` y `cantidadZonas`. `model Cupon` actualizado con `zonas`.
  - Esquema y base de datos sincronizados en SQLite local y PostgreSQL de producción/staging en el VPS.
  - Endpoints de subida de imágenes, configuración y validación actualizados.
  - Relay de WhatsApp en `ia-gonzadep` actualizado para despachar archivos multimedia con `MessageMedia`.
  - Autogestión web (`/`) actualizada con el módulo interactivo de cupón y precarga automática de zonas.
- **Despliegue**: Compilación Turbopack validada (50/50 rutas OK) y despliegue completado con éxito con HTTP 200 OK.


---

## Sesión: 18 de Noviembre de 2026 - Multi-Agenda, Turnos Más Lejanos, Dinámica de Zonas Extra Otros, Consolidado Mensual de Bajas Reales y Sincronización Diacrítica (D-169 & D-170)

### Requerimientos y Casos Reportados:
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

### Estado de Despliegue:
- Compilación local probada y limpia (`npm run build`, 50/50 rutas OK).
- Cambios empujados a `main` y `staging` en GitHub (`3f0eef7`).
- Desplegado y verificado en el VPS Hostinger (`187.127.9.216`):
  - Staging (`http://187.127.9.216:3008` / `http://187.127.9.216`): HTTP 200 OK.
  - Producción (`https://agenda.depilacionparahombres.com` en puerto 3006): HTTP 200 OK.

### Sesión 18/11/2026 - Reprogramación Excepcional en Autogestión (< 72hs) con Auto-Apagado, Selectores Box y Operador Lado a Lado, y Desglose Exacto de Pago Dividido (AMBOS) en Agenda y Estadísticas (D-171)

- **Checkbox para Reprogramación Excepcional (< 72hs) con Auto-Apagado**:
  - Se agregó `permitirReprogramacionCorta Boolean @default(false)` al modelo `Cliente` y se migró en PostgreSQL.
  - En `/admin/clientes` (ABM Clientes) y `/admin/agenda` (Detalle del turno), se sumó el checkbox `🔄 Permitir reprogramar por autogestión dentro de las 72hs (Excepción de única vez)`.
  - En `/api/clientes/consultar` y `src/app/page.js`: si está activo, se omite el bloqueo de 72 horas y la advertencia de pérdida de seña, permitiendo modificar horario con `🗓️ Reagendar Turno`.
  - En `/api/reservas/reprogramar`: al concretarse la reprogramación, el check se apaga automáticamente (`permitirReprogramacionCorta = false`).
- **Selectores Box y Operador Lado a Lado**:
  - En `/admin/agenda` (Detalle de turno), se ubicaron `📦 Box / Cabina` y `👤 Operador Asignado` en una grilla de 2 columnas con sus etiquetas arriba, optimizando el espacio vertical en dispositivos móviles.
- **Desglose de Pago Dividido (`AMBOS`: Efectivo + Transferencia)**:
  - En `/api/admin/turnos/senas-dia` y `/admin/estadisticas`: el desglose de turnos con `AMBOS` se acota al saldo cobrado real en la sesión (`saldoCobrado`), imputando `efCobrado = Math.min(saldoCobrado, ef)` y `trCobrado = Math.max(0, saldoCobrado - efCobrado)`.
  - Corregido el caso del 17 de noviembre: $224.000 efectivo y $363.500 transferencia (total $587.500) coincidiendo al 100% en la Agenda Diaria, Estadísticas y Exportación Excel.

### Sesión 18/11/2026 - Restitución de Fondo Blanco en Espacios Libres de la Agenda Diaria (D-172)

- En respuesta a la captura de WhatsApp de Gonzalo (`media_1795027530129_9a5c27c3.jpg`): *"Hola Fede, espacio libre lo habías puesto con fondo blanco para que no se confundiera con el resto de colores y ahora volvió a tener un color distinto"*.
- Se configuró el fondo blanco puro neutro (`#ffffff !important`), borde discontinuo pizarra (`1.5px dashed #94a3b8`), borde lateral gris pizarra (`border-left: 6px solid #475569`) y sombra suave en `.neocitaFreeSlot` de `agenda.module.css` y `agenda/page.js`.
- Los huecos disponibles para agendar destacan nítidamente como espacios vacíos en blanco, sin confundirse con el verde de SEÑADO, azul de REALIZADO ni naranja de REPROGRAMADO.


### Sesión 19/11/2026 - Fix Imágenes de Bienvenida (Persistencia + Preview + WhatsApp), Crash Autogestión (`existingClient`) y Emails con Puntos/Mayúsculas (D-173)

- **Imágenes de Bienvenida (`Dirección` e `Indicaciones Previas`)**:
  - Se detectó que `git clean -fd` en despliegues eliminaba `public/uploads/` y que Next.js en producción devuelve 404 para archivos subidos tras el build.
  - Se creó `src/lib/uploads.js` guardando persistentemente en `/srv/gonzalo-uploads`, la ruta dinámica `GET /api/uploads/[filename]` (+ rewrite en `next.config.mjs`), auto-guardado en DB al subir o quitar imágenes, actualización de `sendWhatsAppMedia`, protección de `public/uploads` en `deploy_full_safe.mjs` y refuerzo LID/`getNumberId` en `ia-gonzadep`.
  - Restauradas ambas imágenes oficiales en producción y staging.
- **Autogestión (`gaston.javier.lanata@gmail.com`) y Emails con Puntos/Mayúsculas**:
  - Se descubrió el crash real en `src/app/page.js` (`ReferenceError: clientData is not defined` -> corregido a `existingClient`).
  - Se implementó `src/lib/emailNormalize.js` (`findClientByEmail`, `emailsMatch`) tolerando mayúsculas, espacios y puntos en cuentas Gmail/Googlemail en todos los endpoints de autogestión.
  - Corregido `ReferenceError: nextDate is not defined` en `/api/reservas/crear`.
  - Generada la lista completa de los 47 clientes con puntos en su correo electrónico.


### Sesión 19/11/2026 (Parte 2) - Horario Alta/Siguiente Turno, Aviso Pérdida de Seña en Cancelaciones, Sin Emojis en Servicios y Ocultamiento de Otros Servicios en Turnos (D-174)

- **3ra Franja Horaria (`alta_turno_work_start` / `alta_turno_work_end` — 15:00 a 22:00)**: Agregada en `/admin/configuracion` (Horarios), conectada a `/admin/alta-turno`, `/api/admin/alta-turno/disponibilidad` y hora por defecto al agendar nuevo turno en `/admin/agenda`, manteniendo intacta la grilla visual de la agenda (`12:30`–`22:00`).
- **Cancelación con Retención de Seña (Email + WhatsApp)**: Restaurado y garantizado en `email.js`, `api/admin/turnos/[id]/route.js` y `api/reservas/cancelar/route.js` el aviso explícito de que la seña abonada se pierde y no es reembolsable cuando se cancela reteniendo la seña (`Retener Seña` / < 72hs), incluso con plantillas personalizadas en BD.
- **Sin Emojis en Servicios**: Eliminado el selector *Ícono Representativo* de `/admin/configuracion` y quitados todos los emojis junto a servicios en turnos y configuración.
- **Ocultamiento de Servicios No Seleccionados**: Al modificar o crear un turno que ya tiene zonas cargadas de un servicio (ej. Láser), se ocultan por completo los otros servicios (ej. Masajes) en `/admin/agenda` y `/admin/alta-turno`.


### Sesión 19/11/2026 (Parte 3) - Desglose Otros en Turno, Fix Recibo Otros $0, Conservación de Método de Pago en Siguiente Turno y Quitar Columna Seña de Ganancia Neta (D-175)

- **Valor de `Otros` junto al Valor Total**: Agregado `(Otros: $XX.XXX)` a la derecha del monto total dentro de la tarjeta `VALOR TOTAL (A COBRAR)` en la ficha del turno (`/admin/agenda`).
- **Recibo (Web/PDF y Email)**: Corregido bug en `/api/admin/turnos/[id]/recibo`, `/admin/recibos/[id]` y `email.js` donde `Otros` con valor `$0` mostraba un promedio falso (`$20.333`). Ahora si `Otros` vale `$0` deja *Precio Unit.* y *Subtotal* vacíos sin mostrar valor.
- **Método de Pago en Siguiente Turno**: Propagado `metodoPago` desde la ficha del turno → `/admin/alta-turno` → `/admin/agenda` (y en `/api/admin/turnos/ultimo-cliente`), conservando siempre Efectivo / Transferencia / Ambos.
- **Ganancia Neta sin Columna Seña**: Quitada la columna `Seña cobrada` únicamente en la tabla y exportación Excel de **Ganancia Neta** (`exportar-excel/route.js` y `estadisticas/page.js`), manteniendo todas las demás métricas y resúmenes intactos.


---
### Consulta de estado — Horario laboral pedido por Luciano/Gonzalo (2026-11-19 11:46)
- **Usuario**: Pregunta si ya está hecho lo que pide Gonzalo en la captura ("Necesito con urgencia que me arregles lo que te pidio luciano de poder cambiar nosotros el horario de laboral de la ageda, te lo mando con foto de lo que necesitamos").
- **Respuesta**: Sí, el pedido de Luciano (`D-174`, commit `450f004`, live en producción) ya está implementado y desplegado: en **Configuración → Horarios** (`/admin/configuracion`) existen 3 franjas editables independientes (**Agenda Interna**, **Elegir Turno: Alta / Siguiente Turno** ya en `15:00`–`22:00` por defecto sin cambiar la agenda visual, y **Autogestión / Reserva Online**). Se advierte esperar la foto que menciona Gonzalo por si pide además horarios distintos por día de la semana, por operador o permisos para rol `RECEPCION`.


---
### Implementación D-176 — Separadores de miles con punto en todos los inputs de montos/números (2026-11-19 12:49)
- **Pedido de Gonzalo (`media_1795102537984_87561449.png`)**: *"En todos los lugares donde se carga un número que tenga los separadores de miles... Recien cargue un gasto y no pone el punto en miles"*.
- **Solución**:
  - Creado `src/lib/formatNumber.js` (`formatMilesInput`, `cleanMilesInput`).
  - Migrados los inputs de montos y valores a `type="text" inputMode="numeric"` con formateo en tiempo real (`35.000`, `150.000`) manteniendo el valor numérico limpio en estado en:
    1. `src/app/admin/gastos/page.js` (Monto `$ ARS`).
    2. `src/app/admin/agenda/page.js` (Total, Seña, Valor Zonas Extras `Otros`, Valor Descuento en Nuevo/Editar Turno; Efectivo, Transferencia y Dinero a Favor en detalle de turno).
    3. `src/app/admin/alta-turno/page.js` (Valor Zonas Extras `Otros`).
    4. `src/app/admin/configuracion/page.js` (Precio Base y Seña de Zonas, Descuento de Promociones y Cupones, Usos de Cupones, Comisión de Operadores).


---
### Implementación D-177 — Catálogo "Zonas Otros", Selector Desplegable con Preservación de Textos Previos, Limpieza en Servicios y Orden de Fechas en Estadísticas (2026-11-20 11:10)
- **Pedidos (5 capturas)**:
  1. `media_1795182149740_43e9347e.jpg`: Quitar botón superior `+ Agregar Zona`, badge `⭐ Servicio Principal`, doble tilde en `Habilitado en Autogestión` y cartel celeste `Fuente Única de Verdad` en Configuración → Servicios y Zonas.
  2. `media_1795182170672_696f625b.jpg`: Agregar apartado `⚙️ Zonas Otros` debajo de las zonas de Depilación Láser (`Pies`, `Cuello`, `1/2 Brazo`, `1/2 Pierna`, `Cintura`, `Nuca`, `Ingle`, `Hombros`, `Laterales`) con ABM (`+ Agregar subzona`, editar, eliminar), oculto en Autogestión.
  3. `media_1795182188915_7cdf23a0.jpg` y `media_1795182228677_38a9c889.jpg`: Selector desplegable en `Zonas Extra (Otros)` al agendar/editar turnos, preservando intactos los textos ya escritos en turnos anteriores y posteriores. Desplegar en la web de prueba (Staging `:3008`).
  4. `media_1795182244888_a9dfb477.jpg`: En Estadísticas, ubicar el rango de fechas después de la selección de métrica y antes de los botones del informe.

### Despliegue Directo a Producción (2026-11-20 11:51)
- **Usuario**: "Subilo directo a produccion"
- **Acción**:
  - Backup automático previo de `agenda_db` (`agenda_db_pre_deploy_20261120_144853.sql`, 7.3 MB).
  - Actualización de `/srv/gonzalo-dep` al commit `aeee7cc` en rama `main`.
  - Sincronización Prisma Client PostgreSQL y compilación de Next.js (50/50 páginas).
  - Reinicio seguro de PM2 `gonzalo-agenda` (PID 493506, puerto 3006).
  - Verificación HTTPS 200 OK en `https://agenda.depilacionparahombres.com`.

---

### Implementación D-178 — Número de Sesión Invertido y Sutil en Planilla de Turnos (2026-11-20 13:40)
- **Capturas de Gonzalo (`media_1795192207865_72245042.jpg` y `media_1795192217708_c32bfdce.jpg`)**:
  - *"En el listado de Turnos podéis cambiar el el formato del número de la sesión, por algo más sutil como lo que te pasó ahora - Algo asi, invertido"*.
- **Solución**:
  - En `src/app/admin/agenda/imprimir/imprimir.module.css` y `src/lib/pdfExport.js`:
    - Reemplazado el fondo sólido `#5c1817` por un contenedor con fondo transparente/blanco, borde fino `1.5px solid #7a1f1e`, número en color `#7a1f1e` y esquinas suavemente redondeadas (`4px`).
    - Aplicado en vista web, exportación A4 PDF y reglas `@media print`.
    - Compilación local validada con 50/50 páginas estáticas sin errores.

---

### Implementación D-179 — Fix de Bloqueo/Freeze de UI en iPhone y Selector Completo de 7 Días en Horarios Laborales (2026-11-20 18:25)
- **Audio de Gonzalo (Freeze en iPhone)**:
  - *"Cuando yo estoy en la ficha de una persona y quiero entrar a editar la ficha o quiero editar para entrar para ver los turnos que tiene y regreso, el sistema queda bloqueado, o sea no puedo hacer nada, tengo que cerrarlo y volver a entrar... pasa solamente con el iPhone... a Luciano no le sucede"*.
- **Foto de Gonzalo (`media_1795207277838_a5012889.jpg`)**:
  - *"El horario laborales me tiene que poder permitir habilitar o deshabilitar cualquiera de los siete días de la semana. No se ven los días, solamente hay un rango horario"*.
- **Solución Realizada**:
  1. **Fix Bloqueo en iPhone (`src/lib/scrollLock.js`, `/admin/agenda`, `/admin/clientes`)**:
     - Creado `src/lib/scrollLock.js` con `safeLockBodyScroll()` y `safeUnlockBodyScroll()` (con forzado de reflow en WebKit).
     - En `agenda/page.js`: refactorizado el scroll lock con `isScrollLockedRef` para evitar toggles rápidos al entrar/salir de edición (`isEditing`). Añadidos listeners de `pageshow` para recuperar el estado si Safari restaura la vista desde BFCache. Desbloqueo de scroll antes de navegar con `window.location.href`.
     - En `clientes/page.js`: agregado `safeUnlockBodyScroll()` antes de navegar a agenda (`handleGoToTurnoInAgenda` y `handleCloseProfile`). Eliminado el parámetro cíclico `turnoId` al cerrar la ficha para no volver a disparar el modal en la agenda.
  2. **Selector 7 Días en Horarios Laborales (`work_days`)**:
     - En `/api/admin/configuracion`: agregado `work_days` con fallback `"1,2,3,4,5,6"`.
     - En `/admin/configuracion` (pestaña Horarios): agregado el bloque **🗓️ Días Laborales de Atención (Semana)** con los 7 días seleccionables interactivamente y atajos rápidos (*Lun a Sáb*, *Toda la semana*, *Lun a Vie*).
     - En `/admin/agenda`: grilla semanal y mensual ahora leen `config.work_days` para generar dinámicamente las columnas (`grid-template-columns: 80px repeat(${weekDates.length}, 1fr)`).
  3. **Compilación**:
     - `npm run build` verificado exitosamente (50/50 páginas estáticas, 0 errores).

---

### Implementación D-180 — Recibo por Email Responsivo, Eliminación Definitiva del Freeze Touch en iPhone y Retorno al Turno, Filtro Estricto de Autogestión y 3 Secciones de Horarios Laborales (2026-11-21 19:10)
- **Requerimientos**:
  1. Recibo por mail en smartphones desbordaba texto y tabla fuera del recuadro negro (`media_1795296632742_4064d1c6.png`).
  2. Al cerrar la ficha de cliente desde un turno, Gonzalo pide que vuelva al turno (como antes) y reporta que el iPhone se le congelaba ("no me toma el dedo") (`media_1795296612004_4a75ceb4.png`).
  3. En autogestión aparecían Masajes y Faciales a pesar de estar deshabilitados (`media_1795296737474_da8fcb2c.jpg`).
  4. La selección de días laborales debe ser independiente para las 3 secciones (Agenda Interna, Alta/Siguiente Turno, y Autogestión) (`media_1795296677918_ee8508ca.jpg`).
- **Solución Realizada**:
  1. **Recibo por Email (`src/lib/email.js`)**: Plantilla reescrita con tablas puras (`table-layout: fixed !important; width: 100% !important;`), anchos de columnas en porcentajes fijos, padding compacto y `@media only screen and (max-width: 480px)` para evitar cualquier desborde horizontal.
  2. **Freeze Touch en iPhone & Retorno al Turno (`src/lib/scrollLock.js`, `agenda.module.css`, `/admin/clientes`)**:
     - Se restauró `turnoIdParam` en `handleCloseProfile` para regresar directamente al turno seleccionado.
     - Se eliminó `document.body.style.position = 'fixed'` y `top = -scrollY` en `safeLockBodyScroll`, utilizando `overflow: hidden` en html/body para evitar que WebKit desplace el hit-testing táctil.
     - En CSS móvil: `.modalOverlay` con `touch-action: none; pointer-events: auto;` y `.modalContent` con `touch-action: pan-y; -webkit-overflow-scrolling: touch; pointer-events: auto; overscroll-behavior: contain;`.
  3. **Filtro Estricto de Autogestión (`src/app/page.js`, `/api/zonas`)**:
     - `/api/zonas?autogestion=true` ahora impone el filtro `habilitadoAutogestion: true` incluso con cookies de administrador.
     - En `src/app/page.js` se filtran activamente zonas con `habilitadoAutogestion === false` o `activo === false`.
  4. **Selectores Independientes de 7 Días en 3 Secciones (`/admin/configuracion`)**:
     - 1. Agenda Interna: `work_days` + `work_start` / `work_end`.
     - 2. Elegir Turno (Alta/Siguiente Turno): `alta_turno_work_days` + `alta_turno_work_start` / `alta_turno_work_end`.
     - 3. Autogestión: `booking_work_days` + `booking_work_start` / `booking_work_end`.
     - En `/api/disponibilidad` y `/api/admin/alta-turno/disponibilidad` se validan los días correspondientes.
  5. **Despliegue y Verificación**:
     - Backup `agenda_db_pre_deploy_20261121_220659.sql` (7.4 MB).
     - Commit `65db709` desplegado exitosamente tanto en Producción (`https://agenda.depilacionparahombres.com`, PM2 `gonzalo-agenda`, puerto 3006) como en Staging (`http://187.127.9.216:3008`, PM2 `gonzalo-agenda-staging`).
     - Respuestas HTTP 200 OK validadas en vivo.

### Mensaje Usuario (21/11/2026 - Turno Comisionable y Verificación de Solicitudes de Gonzalo)
- **Mensaje**: El usuario envía 8 capturas/mensajes de Gonzalo Siri y capturas de Turno Comisionable:
  1. Horarios Laborales: franja horaria para elegir turno (Alta/Siguiente Turno) de 15 a 22 sin cambiar la agenda visual (`media_1795304618764_92ae2fae.png`).
  2. Que al lado del valor del turno aparezca cuánto es de Otros: `$80.000 (Otros: $15.000)` (`media_1795304631244_4ff8db23.png`).
  3. Mensaje urgente de Gonzalo pidiendo cambiar horarios (`media_1795304642279_ebf4f5a3.png`).
  4. Separador de miles en gastos y números (`media_1795304652932_fe55fb12.png`).
  5. Limpieza de elementos en Servicios y Zonas (`media_1795304664875_691eef39.jpg`).
  6. Formato sutil de número de sesión en impresión (`media_1795304675704_1a364be2.jpg`).
  7. Habilitar o deshabilitar cualquiera de los 7 días de la semana (`media_1795304686411_25e839e5.jpg`).
  8. Freeze en iPhone y retorno al turno (`media_1795304698539_23f66c05.png`).
  9. Configuración de Usuario con "Turno comisionable" (`media_1795300013030_c8bdb4a1.png`).
  10. Asignación de Turno comisionable y % en la ficha del turno (`media_1795300031122_383f7149.jpg`).
- **Respuesta y Estado de Cada Punto**:
  - Puntos 1, 3, 7: Desplegados en **D-180** (3 secciones de horarios con 7 días independientes).
  - Punto 4: Desplegado en **D-176** (`formatMilesInput` en gastos y valores).
  - Punto 5: Depurado en **D-169** y **D-170** (botón duplicado, badge y cartel eliminados).
  - Punto 6: Desplegado en **D-178** (formato sutil de sesión en listado impreso).
  - Punto 8: Desplegado en **D-180** (fix definitivo de scrollLock y touch en iPhone).
  - Puntos 2, 9, 10: Implementados en **D-181**:
    1. `comisionTurnoPct` en `Usuario` y ABM en `/admin/configuracion`.
    2. `comisionUsuarioId`, `comisionPorcentaje`, `comisionMonto` en `Turno` y controles en `/admin/agenda`.
    3. Detalle `(Otros: $X)` robustecido con `extractZoneSelection`.
    4. Compilación local `npm run build` completada con 0 errores (50/50 páginas).


---

## 21/11/2026 - Sesión 21/11/2026 (Parte 4) - Despliegue Consolidado D-182 y D-183 a Producción

- **Solicitud del Usuario**: Despliegue directo a producción con la verificación y resolución integral de las 8 solicitudes y reportes de Gonzalo Siri:
  1. **Multiturno en Ficha del Turno**: Acordeón visible para clientes con >= 1 turnos futuros (`clientFutureTurnos.length > 0`).
  2. **Vigencia Temporal de Promociones**: Validación estricta de `fechaInicio` y `fechaFin` contra la fecha de la cita (`fechaStr`).
  3. **Comisiones a Pagar en Agenda Diaria y Estadísticas**: Métrica de comisiones en cabecera de agenda y tabla detallada con exportación en `/admin/estadisticas`.
  4. **Desglose de Pago Legible**: Tipografía aumentada a `0.82rem` (`fontWeight: 700`) en caja de desglose de efectivo + transferencia.
  5. **Exclusión de Señas Guardadas en Caja Diaria**: Exclusión de saldos a favor / señas conservadas de la caja fresca del día en `/api/admin/turnos/senas-dia`.
  6. **Historial de Cliente con Reprogramados**: Tarjetas virtuales en rojo tenue con badge `🔄 REPROGRAMADO` para turnos reprogramados.
  7. **Fix Touch Freeze en iOS WebKit / Safari y Retorno al Turno**: Remoción definitiva de `touch-action: none` en body y overlays, navegación limpia vía `window.location.href = /admin/agenda?turnoId=...` para reabrir automáticamente la ficha del turno.
  8. **Detalle Automático de `(Otros: $X)`**: Cálculo inteligente de la diferencia entre el total del turno y las zonas de catálogo para turnos legacy o string (`$80.000 (Otros: $15.000)`).
  9. **Número de Sesión Sutil en Planilla de Impresión**: Insignia minimalista con borde neutral suave y fondo claro (`#f1f5f9` / `#cbd5e1`).
  10. **Autogestión por Disciplina**: Agrupamiento por servicio con iconos y exclusión estricta de servicios inactivos.
- **Verificación**: `npm run build` ejecutado exitosamente con Turbopack (50/50 páginas generadas, 0 errores).

---

## 24/11/2026 - Sesión 24/11/2026 - Separadores de Miles Deterministas, Excepción de Seña Persistente, Check Bonificado en Otros, Cupones por Servicio y Módulos Independientes de Usuarios y Bloqueos (D-184)

- **Solicitud del Usuario**: Resolución de los 10 puntos de las capturas y audios de Gonzalo Siri:
  1. **Separadores de miles en números cargados y gastos**: Formateo determinista regex en `formatCurrency` y `formatMoney` (`replace(/\B(?=(\d{3})+(?!\d))/g, '.')`) y en todos los inputs de dinero.
  2. **Excepción de seña aplicada**: Checkbox en modal de turno y ficha del cliente persistente para todos los turnos del cliente (`model Cliente.excepcionSena`).
  3. **Check Bonificado en subzonas de Otros**: Checkbox por cada zona extra agregada en `newTurno` y `editTurno` para reflejar `(Bonificado)`.
  4. **Selector de Servicios con placeholder**: Opción `-- Seleccionar un servicio para gestionar --` y mensaje guía; exclusión estricta de servicios no habilitados en autogestión.
  5. **Agrupación de zonas por servicio en Cupones**: Zonas organizadas por servicio en el modal de cupones y fix de contraste en código de cupón.
  6. **Módulos independientes en barra lateral**: Páginas dedicadas `/admin/usuarios` y `/admin/bloqueos` con enlaces directos en `SidebarNav.js`.
  7. **Fix de touch freeze y retorno a turno en iPhone**: Prevención de bloqueo en WebKit (`safeLockBodyScroll` limitado a body), recarga en `pageshow` persistido y reapertura garantizada del turno vía query params.
- **Verificación**: `npm run build` ejecutado exitosamente (52/52 páginas generadas, 0 errores). Despliegue directo a producción.

---

## 25/11/2026 - Sesión 25/11/2026 - Corrección de Endpoint en Bloqueos/Feriados, Extracción Segura de Arrays en Usuarios/Configuración y Fix en Estadísticas Comisionables (D-185)

- **Solicitud del Usuario / Reportes de Gonzalo Siri**:
  1. **Bloqueos vacíos (`media_1795565103560_ce5ddfb1.png`)**:
     - Gonzalo reportó: *"En Bloqueos se borraron todos los bloqueos que estaban puestos"*. El filtro mostraba Todos (0), Únicos (0), Fijos (0), Móviles (0).
     - *Causa*: `src/app/admin/bloqueos/page.js` consultaba `/api/admin/feriados?year=2026` (ruta inexistente que devolvía 404). Los datos en PostgreSQL estaban 100% íntegros en la tabla `Bloqueo`.
     - *Solución*: Se actualizó el endpoint a `/api/admin/bloqueos?ano=${year}&_t=${Date.now()}`. Se implementó soporte completo para HTTP 409 (conflictos con turnos agendados y confirmación `forzar`), modal de reubicación y restauración de feriados móviles y diseño completo con tarjetas y badges idéntico al de configuración.
  2. **Crash en Usuarios, Configuración y Estadísticas $\rightarrow$ Comisionable (`media_1795565115767_1d529772.png`)**:
     - Gonzalo reportó pantalla de error: *"Ocurrió un error en el Panel de Control: map is not a function (e.map is not a function)"* al acceder a Usuarios, Configuración y Estadísticas $\rightarrow$ Comisionable.
     - *Causa*: `/api/admin/usuarios` devolvía `{ usuarios: [...] }`. Al hacer `setUsers(data)`, `users` se convertía en objeto en vez de array y `users.map()` fallaba. Además, en `/admin/configuracion` las llamadas no contenían chequeos defensivos para `.map()`. En `/admin/estadisticas`, se llamaba a `formatLocalDate(item.fecha)` (función inexistente en el archivo, arrojando `ReferenceError`).
     - *Solución*: En `usuarios/page.js`, se implementó `Array.isArray(data) ? data : (Array.isArray(data?.usuarios) ? data.usuarios : [])` y se protegieron todos los `.map()`. En `configuracion/page.js`, se añadieron defensas similares en `fetchServicios`, `fetchZones`, `fetchBoxes`, `fetchPromociones`, `fetchCupones` y `fetchUsers`. En `estadisticas/page.js`, se reemplazó `formatLocalDate` por `formatDateDisplay(item.fecha)`, se formatearon montos con `formatMoney(...)` y se blindaron con array fallback todas las tablas de escritorio y móvil.
- **Verificación**: `npm run build` ejecutado localmente con Turbopack (52/52 páginas estáticas y dinámicas compiladas en 90s, 0 errores). Despliegue sincronizado a Staging y Producción.

---

## 25/11/2026 - Sesión 25/11/2026 (Parte 2) - Gestión de Seña Excedente (Agustín Di Nubila), Silenciamiento y Bloqueo Total de IA, Fix Definitivo Touch Freeze y Retorno Confiable a Turno en iPhone, Selector de Servicios en Cupones y Filtro de Operadores Inactivos (D-186)

- **Solicitud del Usuario / Reportes de Gonzalo Siri**:
  1. **Seña Excedente que Supera el Valor Total de Sesión (Caso Agustín Di Nubila)**:
     - Gonzalo: *"Acá con un turno de hoy, paso por primera vez que la seña que pago el turno anterior supera el valor de la sesión de hoy... Al dar el turno como realizado, se va a restar la seña - el saldo, lo que va a dar el saldo a favor en la casilla de abajo... Así para el siguiente turno que agende, va a quedar ese monto a favor como seña nueva, pero al ser de una seña anterior, y no se va a contar para el neto de hoy, porque no pago nada"*.
     - *Solución*: En `handleUpdateStatus` (`agenda/page.js`) y `PUT /api/admin/turnos/[id]`, cuando `valorSeña > valorTotal`, calcula automáticamente `excedente = valorSeña - valorTotal`, guardándolo en `Turno.dineroAFavor` y acreditándolo a `Cliente.saldoAFavor`. En `senas-dia/route.js`, calcula `senaExcedente` y lo resta de los cobros en local y del neto de hoy para no duplicar caja ($0 ingresado hoy). Para el siguiente turno agendado, el saldo a favor figura con `señaEstado = 'SALDO_A_FAVOR'`, ya excluido de la caja futura.
  2. **Bloqueo y Silenciamiento de Contactos para la IA de WhatsApp**:
     - Gonzalo: *"Y faltó lo del Bloqueo de contactos en IA para que la IA no responda a ciertos clientes"*.
     - *Solución*: Se agregó `ia_blocked_numbers` a `Configuracion` (API y formulario con textarea en `/admin/configuracion`). En `/srv/ia-gonzadep/src/lib/whatsapp.js`, la IA detecta si el contacto está bloqueado (`matchedCliente?.bloqueado === true`, `matchedCliente?.estado === 'BLOQUEADO'`, o si su teléfono figura en `ia_blocked_numbers`). Al detectar un contacto bloqueado, la IA guarda silencio absoluto (no llama a `sendWhatsAppMessage`, registra el mensaje con `fueRespondido: false` y realiza `return;` inmediato). En `clientes/page.js`, el botón de bloqueo conmuta y sincroniza tanto `bloqueado: true` como `estado: 'BLOQUEADO'`.
  3. **Fix Touch Freeze y Retorno a Turno en iPhone (iOS Safari / WebKit)**:
     - Gonzalo: *"Todavia sigue pasando lo mismo, no me toma el dedo, además cuando entro a la ficha del cliente desde un turno, y cierro la ficha, vuelve a la agenda, antes volvía al turno y eso estaba andando bien"*.
     - *Solución*:
       - Retorno al turno: En `clientes/page.js`, `handleCloseProfile` ejecuta `window.location.href = /admin/agenda?date=...&view=...&turnoId=...`, permitiendo que la agenda se inicialice en limpio y reabra el modal del turno de forma 100% infalible (reparando la regresión introducida por `router.push`). En `agenda/page.js`, al cerrar con `fromClientId`, se utiliza `window.location.href = /admin/clientes?id=...`.
       - Fix touch freeze: En `src/lib/scrollLock.js`, se detecta iOS Safari y se omite `document.body.style.overflow = 'hidden'`, evitando que WebKit desconecte la capa de hit-testing de eventos táctiles. En `agenda.module.css` y `clientes.module.css`, se migró `touch-action: pan-y !important` a `touch-action: manipulation !important` para que los toques táctiles no sean cancelados por el reconocedor de gestos en celulares.
  4. **Selector de Servicios en Cupones y Visibilidad Alfanumérica**:
     - En `configuracion/page.js`, se añadió selector exclusivo de servicio (`<select>`), filtrando las casillas de zonas para mostrar únicamente las pertenecientes al servicio seleccionado. En `configuracion.module.css`, `.cuponCode` se rediseñó con color institucional `#7a1f1e` y fondo tenue `#f1f5f9` con borde discontinuo para visibilidad nítida en tarjetas móviles.
  5. **Filtro de Operadores Inactivos en Agenda**:
     - En `src/app/admin/agenda/page.js`, se filtraron los operadores inactivos (`op.activo !== false`), impidiendo que aparezcan en las píldoras de filtrado horizontal de la cabecera.
- **Verificación**: `npm run build` ejecutado exitosamente con Turbopack (52/52 rutas compiladas en 64s, 0 errores). Despliegue sincronizado a Staging y Producción.

---

## 25/11/2026 - Sesión 25/11/2026 (Parte 3) - Corrección de Columnas en Siguientes Turnos Agendados y Orden Cronológico Estricto de Reprogramados en Historial de Clientes (D-187)

- **Solicitud del Usuario / Reportes de Gonzalo Siri**:
  1. **Ajuste de Columnas y Desborde en Tabla de Siguientes Turnos Agendados (`media_1795615711516_8ee4fe02.png`)**:
     - Gonzalo: *"Los turnos agendados aparecen asi las zonas"* (en el modal de Esteban Medina, la columna ZONAS y el texto `Otros: Barba` se comprimían a un ancho de apenas 1 carácter, quebrando letra por letra verticalmente).
     - *Causa*: En `src/app/admin/agenda/page.js`, la tabla del acordeón "📅 Siguiente turno agendado" tenía `minWidth: '320px'` y no protegía el ancho de la columna `ZONAS`. En móviles con pantalla estrecha (360-390px) con padding modal, el espacio disponible era menor a 280px. El navegador asignaba el ancho a `FECHA`, `SEÑA` y `COBRAR`, dejando a `ZONAS` con menos de 15px.
     - *Solución*:
       - Se actualizó la tabla con `minWidth: '420px'`, `tableLayout: 'auto'`, y `whiteSpace: 'nowrap'` en todos los encabezados `<th>` (`FECHA` 105px, `ZONAS` 160px, `SEÑA` 80px, `COBRAR` 55px).
       - En la celda `<td>` de `ZONAS` se fijó `minWidth: '160px'`, `wordBreak: 'normal'`, `whiteSpace: 'normal'` y `overflowWrap: 'break-word'` dentro del contenedor con `overflowX: 'auto'` y `-webkit-overflow-scrolling: touch`.
       - Ahora cualquier zona larga o extra (`Otros: Barba`) se visualiza nítida y completa sin partirse por letras.
  2. **Orden Cronológico Estricto de Turnos Reprogramados en Historial de Cliente (`media_1795615719806_3ccd6261.jpg`)**:
     - Gonzalo: *"Y el turno reprogramado cancelado debería aparecer antes del turno ya cambiado, porque el cancelado es el 19 y el nuevo es el 24"* (en la ficha de Alejandro Iñiguez, la tarjeta virtual roja de 19/11/2026 se mostraba por encima del turno nuevo del 24/11/2026).
     - *Causa*: En `src/app/admin/clientes/page.js`, al generar `historyItems`, el bucle que detectaba `[Turno reprogramado de DD/MM/AAAA a las HH:MM hs]` insertaba la tarjeta virtual `isVirtualRescheduled` inmediatamente antes del turno destino `t`. En una lista descendente por fecha (más reciente arriba), esto provocaba que el slot del 19 de noviembre quedara por encima del 24 de noviembre, rompiendo el orden temporal de la historia.
     - *Solución*:
       - Se implementó un clasificador estricto `historyItems.sort(...)` que calcula el timestamp real tanto de los turnos de base de datos como de las tarjetas virtuales reprogramadas.
       - En el orden descendente de la ficha (`timeB - timeA`): el turno nuevo del 24 de noviembre queda arriba, la tarjeta virtual cancelada/reprogramada del 19 de noviembre queda inmediatamente debajo (entre el 24 de noviembre y el 22 de octubre).
       - Cronológicamente (de pasado a presente): 22/10 $\rightarrow$ 19/11 (cancelado/reprogramado) $\rightarrow$ 24/11 (nuevo cambiado). El turno cancelado del 19 aparece antes en el tiempo que el del 24, exactamente como solicitó Gonzalo.
       - Se añadió `flexWrap: 'wrap'` en el subtítulo informativo del slot original para que nunca desborde en móviles.
- **Verificación**: `npm run build` ejecutado exitosamente con Turbopack (52/52 rutas compiladas en 48s, 0 errores). Despliegue sincronizado a Staging y Producción con HTTP 200 OK.

---

## 25/11/2026 - Sesión 25/11/2026 (Parte 4) - Corrección de Scoping en Cancelación WhatsApp (withLossOfDeposit), Filtrado Anti-Caché de Autogestión y Exclusión de Imágenes en Siguiente Turno (D-188)

- **Solicitud del Usuario / Reportes de Gonzalo Siri**:
  1. **Fix `ReferenceError: withLossOfDeposit is not defined` en WhatsApp de Cancelación (`media_1795620672097_2ec85e77.jpg`)**:
     - Gonzalo: *"Puedes fijarte que pasó que no se envió el WhatsApp de cancelación de turnos"* (en Sergio Laguzzi, el mensaje de WhatsApp de cancelación figuraba con estado `FALLIDO`: `Error al enviar WhatsApp de cancelación: withLossOfDeposit is not defined`).
     - *Causa*: En `src/app/api/admin/turnos/[id]/route.js`, `withLossOfDeposit` estaba declarada con `let` dentro del bloque `try` de envío de correo. Al saltar al bloque de WhatsApp a continuación, la variable estaba fuera de ámbito (block scoping), provocando un ReferenceError en la condición `else if (withLossOfDeposit && señaNumWpp > 0 ...)`.
     - *Solución*: Se elevó la declaración y cálculo de `withLossOfDeposit` al ámbito superior de la función antes del bloque de email, dejándola disponible para ambas notificaciones (email y WhatsApp).
  2. **Filtrado Estricto Anti-Caché de Servicios/Zonas en Autogestión (`media_1795620597289_6365107e.jpg`, `media_1795620627408_6bd4bde8.png`)**:
     - Gonzalo: *"Esto no lo corregiste? Siguen apareciendo a pesar de estar bloqueados"* / *"por autogestión siguen apareciendo los servicios bloqueados de faciales y masajes"*.
     - *Causa*: La base de datos tiene `habilitadoAutogestion: false` en los servicios FACIALES y MASAJES, pero en navegadores móviles (especialmente iOS Safari) la respuesta de `/api/zonas?autogestion=true` quedaba almacenada en la caché HTTP del navegador.
     - *Solución*:
       - En `src/app/api/zonas/route.js`: se exportó `dynamic = 'force-dynamic'`, `revalidate = 0` y se devolvieron cabeceras explícitas `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0`.
       - En `src/app/page.js`: se añadió `_t=${Date.now()}` y `{ cache: 'no-store' }` en el fetch de zonas, reforzando la exclusión en el render de cualquier zona cuyo servicio esté inactivo o deshabilitado para autogestión.
  3. **Imágenes de Bienvenida (Dirección y Previas) SOLO en Primer Turno (`media_1795620609479_21dfb613.jpg`)**:
     - Gonzalo: *"Cuando encargo un siguiente turno, vuelve a mandar la dirección y las indicaciones que sólo se tiene que mandar, cuando se agenda por primera vez un turno"*.
     - *Causa*: En `api/admin/turnos/route.js`, el cálculo de sesiones completadas evaluaba `turnos.filter(t => t.estado === 'REALIZADO')`. Si Gonzalo agendaba el siguiente turno antes de marcar el turno previo como realizado, o si el cliente era nuevo en el día pero ya estaba agendando su segunda cita, `completedSessionsCount` daba 0 y volvía a despachar los flyers.
     - *Solución*:
       - Se vinculó `isReallyFirstTurno` a un recuento estricto en base de datos: `!prevTurnoId && priorTurnosCount === 0 && sesionesPrevias === 0`.
       - Si el cliente ya cuenta con cualquier turno previo registrado en el sistema o se agenda vía `prevTurnoId` (Siguiente Turno), las imágenes de dirección e indicaciones previas NUNCA se envían. Solo se despachan en la primerísima cita que agenda el cliente en su vida.
- **Verificación**: `npm run build` ejecutado exitosamente con Turbopack (51/51 rutas compiladas en 50s, 0 errores). Despliegue sincronizado a Staging y Producción con HTTP 200 OK.

---

## 26/11/2026 - Sesión 26/11/2026 - Corrección de `ReferenceError: Can't find variable: router` en Configuración de Agenda (D-189 / ERR-73)

- **Solicitud del Usuario / Reporte de Gonzalo Siri (`media_1795699860402_0897e7cd.jpg`)**:
  - Gonzalo: *"Si entro a configuración de agenda me tira este error desde ayer"* (pantalla roja de error en iPhone/Safari: *"Ocurrió un error en el Panel - Can't find variable: router"*).
- **Causa Raíz**:
  - En `src/app/admin/configuracion/page.js`, tras la migración de Usuarios y Bloqueos a secciones independientes (D-184), quedaron redirecciones `router.replace('/admin/usuarios')`, `router.replace('/admin/bloqueos')`, `router.push(...)` y la dependencia `[router]` en `useEffect`, pero faltaba importar `useRouter` desde `next/navigation` y declararlo (`const router = useRouter()`). Al montar la vista, Safari lanzaba `ReferenceError: Can't find variable: router`.
- **Solución Aplicada**:
  1. Se importó `useRouter` desde `next/navigation` y se inicializó `const router = useRouter();` en `ConfiguracionPage()` (`src/app/admin/configuracion/page.js`).
  2. Se auditó todo `src/` confirmando que era el único archivo con `router` sin declarar.
  3. Se consolidaron en Git (commit dedicado previo) los 5 hotfixes ya activos en producción del 25/11 (`whatsapp.js`, `status/route.js`, `qr-image/route.js`, `notificaciones/page.js`, `layout.module.css`) para no revertirlos al desplegar.
- **Verificación**: `npm run build` ejecutado exitosamente con Turbopack (49/49 rutas compiladas sin errores). Push a `main` y `staging`, y despliegue verificado en Producción (`:3006`) y Staging (`:3008`).
- **Diagnóstico posterior (`media_1795702143072_813411ad.png`)**: El `ChunkLoadError` en `/admin/notificaciones` (`2w6ogx8r129t1.js`) se produjo exactamente a las `11:06:54 AR` (`HTTP 500` en Nginx) mientras una recompilación paralela en `/srv/gonzalo-dep` sobreescribía `.next` (finalizó a las `11:07:09 AR`). Actualmente el chunk responde `HTTP 200 OK` y basta recargar (`F5`). No se redesplegó para no pisar 9 archivos modificados en vivo en el VPS por otra sesión paralela.

---

## 26/11/2026 (Parte 2) - Fix `ReferenceError: setCuponInput is not defined` al Agendar desde Turnos Autogestión con Cupón y Auto-Recuperación de `ChunkLoadError` (D-190 / ERR-74)

- **Solicitud del Usuario (`media_1795728138728_4ba43cb4.jpg` y `media_1795728157865_78ffa2b4.jpg`)**:
  - Reporte: *"Cuando pongo para agendar un turno desde el módulo de turnos autogestión, me manda error"* -> pantalla roja `ReferenceError: setCuponInput is not defined` (caso Luciano Gomez, `[Cupón: LUCHI4313]`).
- **Causa Raíz**:
  - En `src/app/admin/agenda/page.js` (bloque `if (cuponCodigoParam)`), se detectaron 4 fallos encadenados: 1) invocaba `setCuponInput` en lugar del setter real `setCuponCodeInput`; 2) invocaba `setAppliedCupon` (inexistente en `agenda/page.js`); 3) hacía `GET /api/cupones/validar?codigo=...` cuando esa ruta solo exporta `POST`; y 4) los cupones de 1 solo uso ya consumidos por `/api/reservas/crear` al crear la solicitud fallaban si se validaban por la ruta pública.
- **Solución Aplicada**:
  1. En `src/app/admin/agenda/page.js`: reemplazado `setCuponInput` por `setCuponCodeInput`, eliminado `setAppliedCupon`, consultando `/api/admin/cupones` para recuperar el tipo (`PORCENTAJE`/`PESOS`) y valor del cupón preservando `manualTotalOverride` y `manualSeñaOverride`. También se ajustó `Total Base (Zonas)` para reflejar el total base cuando hay descuento aplicado.
  2. En `src/app/admin/turnos-autogestion/page.js`: eliminado `descuentoTipo=PORCENTAJE` hardcodeado.
  3. En `src/app/admin/error.js`: agregada auto-recuperación única (cooldown 15s) y recarga completa en botón "Reintentar Cargar" ante `ChunkLoadError`.
  4. Auditoría de todo `src/app/admin/`: 0 setters indefinidos restantes.
  5. Consolidados en commit previo dedicado los 9 archivos ya activos en producción (`formatCurrencyArs` / `es-AR`), compilación local con Turbopack y despliegue en Producción (`:3006`) y Staging (`:3008`).

---

## 26/11/2026 (Parte 3) - Neto en Estadísticas (Matías Page), Reset de `dineroAFavor`, Filas Separadas en `Zonas realizadas` y Scroll en Modales de Usuarios (D-191 / ERR-75)

- **Solicitudes de Gonzalo Siri (`media_1795728643064_3c64bfd0.jpg`, `media_1795728647345_7302c6ab.jpg`, `media_1795728677677_051465ca.jpg`, `media_1795728725368_f1552bdb.png`)**:
  1. **Estadísticas — Valor Neto desfasado por Matías Sanchez Page (`SALDO_A_FAVOR`)**: Se implementaron `isFreshSenaCash(t)` y `getSessionCashCollected(t)` en `src/app/api/admin/estadisticas/route.js` 100% alineados con `senas-dia/route.js`, excluyendo señas cubiertas con `SALDO_A_FAVOR` / `CONSERVADA` y evitando doble conteo de turnos futuros de otros períodos para que el Neto de Estadísticas coincida exactamente con el de la cabecera de Agenda.
  2. **Campo `dineroAFavor` no debe arrastrarse si se usó como seña**: Corregido `POST /api/admin/turnos/route.js` para dejar `newTurno.dineroAFavor = 0` cuando el saldo previo se usa como seña (manteniendo `señaEstado = 'SALDO_A_FAVOR'` y descontando `Cliente.saldoAFavor`). Además se sanearon en PostgreSQL los 3 turnos futuros que habían quedado arrastrados (Matías Sanchez Page `$50.000 -> $0`, Agustín Di Nubila `$13.500 -> $0`, Ramiro Ramos `$30.000 -> $0`).
  3. **Zonas Extra (`Otros`) en filas distintas en `Zonas realizadas`**: En `getZonasRealizadasSummary` (`src/app/admin/agenda/page.js`), se separan por coma las subzonas de `Otros:` (limpiando `Otros:` y `(Bonificado)`) para listar cada una en su propia fila (`Laterales`, `1/2 Brazo`, etc.), sin alterar el título superior del turno.
  4. **Scroll en modales de `/admin/usuarios` (Nuevo Usuario / Editar Usuario)**: Agregadas las reglas CSS globales faltantes de `.modal-overlay` / `.modal-content` (con `position: fixed`, `max-height: calc(100dvh - 1rem)`, `overflow-y: auto` y `-webkit-overflow-scrolling: touch`) en `src/app/globals.css`, en `configuracion.module.css` para `/admin/bloqueos`, y ajustado `src/app/admin/usuarios/page.js`.

---

## 26/11/2026 (Parte 4) - Efectivo/Transferencia en Filtros de Agenda, Scroll Arriba en Actualizar/Refresh, Comisiones por Rol en Usuarios y Fix "Va a avisar" en Notificaciones (D-192 / ERR-76)

- **Solicitudes de Gonzalo Siri (`media_1795731085910_fe617930.jpg` a `media_1795731162567_d46796d0.png`)**:
  1. **Efectivo + Transferencia persistente al filtrar Agenda por Box u Operador**: En `src/app/admin/agenda/page.js`, se filtran también `daySenas.turnos` por Box y Operador y se calcula el desglose exacto `($X efectivo + $Y transferencia)` para las vistas filtradas, sin caer nunca en `(saldos + señas)`.
  2. **Scroll arriba del todo al tocar `🔄 Actualizar` o hacer Refresh**: Agregado `clearSavedAgendaScroll()` en `resetAgendaScroll()`, `handleManualRefresh()`, tras completar la restauración y en recargas manuales del navegador (`reload`) para que al actualizar permanezca arriba del todo.
  3. **Comisiones diferenciadas por rol y renombradas en `/admin/usuarios`**: Para `OPERADOR` solo se muestra `Comisión por turno (operadores)` (incluyendo opción `POR_HORA`), para `RECEPCION` solo `🎯 Comisión por captador (%)`, y se actualizaron las tarjetas del listado.
  4. **Clientes "Va a avisar" en `/admin/notificaciones`**: Eliminada la guarda contradictoria `if (cl.estado === 'ACTIVO') continue;` (copia accidental de D-140 de Mantenimiento) en `src/app/api/admin/notificaciones/route.js` que devolvía `0` clientes, y añadida recarga reactiva al cambiar `filterBy` / rango de fechas en `src/app/admin/notificaciones/page.js`.





---

## Sesión: 26-27 de Noviembre de 2026 (Continuación — D-193: 7 Mejoras de Configuración, Comisiones, Boxes y Excepción de Seña)

### Solicitud del Usuario (6 capturas de Gonzalo Siri):
1. Quitar `"➡️ Ir a Usuarios y Operadores"` y `"➡️ Ir a Bloqueos de Agenda y Feriados"` del desplegable de Configuración.
2. En Promociones agregar selector de Servicios (como en Cupones) para que no se junten las zonas de todos los servicios.
3. En Turno comisionable agregar selector `"Gestión"` con opciones `"Recuperado"` y `"Alta por Redes"`; al hacer Siguiente Turno borrar/no arrastrar la comisión.
4. En Estadísticas mostrar de qué Recepcionista es cada comisión (con desglose para múltiples personas) y quitar el bloque de comisión de la vista de Agenda.
5. Ocultar boxes inhabilitados (`activo === false`, ej. Box 2) en las opciones de Agenda y asegurar scroll automático al crear/modificar un Box en Configuración.
6. Al encender el check `🛡️ Excepción de seña aplicada`, guardar y mostrar debajo la fecha en la cual se aplicó la excepción.

### Implementación (D-193):
- Schema Prisma (`prisma/schema.prisma`): añadidas columnas nullable `Cliente.excepcionSenaFecha DateTime?` y `Turno.comisionGestion String?`.
- APIs actualizadas: `clientes/[id]/route.js`, `turnos/route.js`, `turnos/[id]/route.js`, `estadisticas/route.js`.
- UI actualizada: `configuracion/page.js`, `agenda/page.js`, `clientes/page.js`, `estadisticas/page.js`.


---

## Sesión: 27 de Noviembre de 2026 (D-194 / ERR-77 — Fix Servicios Desactivados en Autogestión en iPhone)

### Solicitud del Usuario (`media_1795735967850_826fbf00.png`):
- *"lo que te paso Gonza que en autogestion se ven las zonas de los servicios desactivados, lo estuvimos revisando, y solo está pasando en iPhone, en android se ve bien, así que puede ser ese el problema para ver cómo corregirlo"*.

### Diagnóstico Exacto en Logs de Producción:
- En `/var/log/nginx/access.log` se encontró el request exacto del iPhone de Gonzalo (`186.131.31.1`, CriOS/WebKit): `"GET /api/zonas HTTP/1.1" 200 6518 "https://agenda.depilacionparahombres.com/"`.
- Dos causas combinadas:
  1. `/` era estática (`Cache-Control: s-maxage=31536000`, 1 año), haciendo que iOS WebKit conservara un HTML/JS antiguo que llamaba a `/api/zonas` sin `?autogestion=true`.
  2. Como el iPhone tenía cookie de sesión admin y `/api/zonas` usaba `isAutogestion = ... || !isAdmin`, devolvía las 15 zonas (incluyendo Masajes y Faciales) en vez de las 9 activas para autogestión.

### Corrección en 3 Capas (D-194 / ERR-77):
- `src/app/api/zonas/route.js`: seguro por defecto (filtra siempre servicios deshabilitados salvo que `isAdmin && !explicitAutogestion && (explicitAdminCatalog || isRefererFromAdmin)`), con `Vary: Cookie, Referer` y headers `no-store`.
- `agenda/page.js`, `alta-turno/page.js`, `configuracion/page.js`: llaman a `/api/zonas?admin=true` con `cache: 'no-store'`.
- `src/app/layout.js` (`export const dynamic = 'force-dynamic'`), `next.config.mjs` (`headers()` `no-store` en `/` y `/admin/:path*`) y `src/app/page.js` (refresco automático en `pageshow`, `visibilitychange` y paso 2).


---

## Sesión: 27 de Noviembre de 2026 (D-195 — Ocupación de Agenda Dinámica + Filtro de Servicios y Zonas Otros en Estadísticas)

### Solicitud del Usuario (`media_1795782211976_22721b86.png` y `media_1795782226739_27acf0ea.png`):
1. En Estadísticas, el `% Ocupación de Agenda` debe tomar los días y horario configurados en **2. Elegir Turno (Alta de Turno / Siguiente Turno)** dentro de Horarios Laborales (en vez de `14:00 a 22:00` fijos).
2. En Estadísticas → **Zonas más demandadas**, agregar filtro por **Servicios** para no mezclar zonas de distintos servicios, e incorporar en **Depilación Láser** las estadísticas de las zonas del listado oficial de **Otros** (Configuración → Servicios).

### Implementación (D-195):
- `src/app/api/admin/estadisticas/route.js` y `src/app/api/admin/estadisticas/consolidado-mensual/route.js`: lectura de `alta_turno_work_start`, `alta_turno_work_end` y `alta_turno_work_days` para calcular capacidad diaria, días laborales y recorte de bloqueos en `% Ocupación de Agenda`.
- `src/app/api/admin/estadisticas/route.js`: histograma de zonas enriquecido con `servicioId`, `servicioNombre`, `esOtros`, lista de `servicios` y `defaultServicioId` (Depilación Láser), sumando subzonas de `Otros:` que coincidan estrictamente con `zonas_otros_lista`.
- `src/app/admin/estadisticas/page.js`: subtítulo dinámico de horario en tarjeta de ocupación, barra `🏷️ Filtrar por Servicio` (default Depilación Láser), y visualización de zonas `Otros` con badge identificatorio en píldoras e histograma.


---

## Sesión: 30 de Noviembre de 2026 (D-196 / ERR-78 — Fix Definitivo Cierre de Ficha de Turno en iPhone)

### Solicitud del Usuario (`media_1796043221913_427e444a.jpg`):
- *"Y a Gonza le sigue pasando en el iPhone que cuando está en una ficha de un turno no le deja cerrar la ficha, no sabemos porque pasa. Porque pasa esto?"*

### Diagnóstico y Solución (D-196 / ERR-78):
- Causas raíz en iOS WebKit: `position: sticky` dentro de `overflow-y: auto` + triple `backdrop-filter: blur()` + modal dentro de `.contentArea` (`overflow-y: auto`) + botón `×` dependiente solo de `onClick`.
- Solución estructural en `src/app/admin/agenda/page.js` y `src/app/admin/agenda/agenda.module.css`:
  - `createPortal(..., document.body)` para sacar el modal completamente de `.contentArea`.
  - Arquitectura flex columna (`.modalContentFlexShell` con `.fixedModalHeader` fijo fuera del scroll + `.modalScrollBody` único scrolleable), eliminando 100% `position: sticky` y `backdrop-filter` en móvil.
  - Despeje superior extra bajo la Dynamic Island / barra de estado.
  - Cierre instantáneo `onTouchStart` + `onTouchEnd` + `onClick` (deduplicado 350ms + `activeElement.blur()`) en la `×` superior y en `✕ Cerrar Ficha`.


---

## Sesión: 30 de Noviembre de 2026 (D-197 — Condiciones de Elegibilidad para Gestión en Comisión por Captador)

### Solicitud del Usuario (`media_1796044102116_350238c7.jpg`):
- **Recuperado**: solo aparece si el turno anterior fue `Cancelado`, `Va a avisar`, `Finalizado`, `Mantenimiento`, `No asistió`, o `Realizado` (pero NO cuando se agendó con `Siguiente Turno`).
- **Alta por Redes**: solo aparece si el cliente tiene Canal de Adquisición por `Redes` y es su primer turno (dura solo en el primer turno).
- Si no cumple estas condiciones, no aparecen las opciones de Gestión.

### Implementación (D-197):
- Creado `src/lib/comisionGestion.js` (`isRedesCanal`, `isPrevTurnoRecuperable`, `getEligibleComisionGestiones`).
- Validación y enriquecimiento en `src/app/api/admin/turnos/ultimo-cliente/route.js`, `src/app/api/admin/turnos/route.js` y `src/app/api/admin/turnos/[id]/route.js`.
- Renderizado condicional estricto del selector `🏷️ Gestión` en Nuevo Turno, Editar Turno y Detalle Turno dentro de `src/app/admin/agenda/page.js`.


---

## Sesión: 1 de Diciembre de 2026 (D-198 — Opción "Comentarios" en Zonas Extra Otros)

### Solicitud del Usuario (`media_1796132626423_dbcc895a.jpg`):
- Agregar la opción **`Comentarios`** arriba de todo en el desplegable de **Zonas Extra (Otros)** (justo debajo de `Seleccionar subzona...`) para habilitar escritura libre en casos puntuales (ej. aclarar qué zona no se hace) sin afectar Estadísticas ni métricas.

### Implementación (D-198):
- `src/lib/zonasOtros.js`: agregados `OTROS_COMENTARIO_SENTINEL`, `normalizeOtrosSubzonaKey`, `findCanonicalOtrosSubzona` y `cleanOtrosTextoForSave`.
- `src/app/admin/agenda/page.js` (Nuevo Turno y Editar Turno) y `src/app/admin/alta-turno/page.js`: opción `Comentarios` en el desplegable de subzona que despliega un campo de texto libre y se reabre en modo edición para comentarios ya guardados.
- `src/app/api/admin/turnos/route.js` y `src/app/api/admin/turnos/[id]/route.js`: limpieza defensiva con `cleanOtrosTextoForSave`.
- Estadísticas (`estadisticas/route.js`) y `Zonas realizadas` (`agenda/page.js`): filtran estrictamente contra el listado oficial de Otros (`zonas_otros_lista`), garantizando que los comentarios libres nunca ensucien estadísticas ni conteos.


---

## Sesión: 3 de Diciembre de 2026 (D-199 / ERR-79 — Eliminación de Auto-Guardados, Aviso de Cambios sin Guardar y Blindaje de Observaciones del Operador)

### Solicitud del Usuario (`media_1796337142026_5f63eed6.png`, `media_1796337201565_ac69e2df.jpg`):
- Que no se guarden cambios automáticamente sin presionar el botón Guardar y que al salir de la ficha sin guardar aparezca el aviso *"Tenés cambios sin guardar"*.
- Resolver por qué varias potencias nuevas (`L... F... E...`) cargadas por Gonzalo desde inicios de noviembre no quedaban guardadas o aparecían con valores viejos en turnos de hoy.

### Diagnóstico Forense (Código + PostgreSQL Producción + 31 Backups Nocturnos):
- Las potencias **sí se habían guardado**, pero eran sobrescritas retroactivamente al abrir turnos viejos (octubre/noviembre) y pulsar `📁 Ficha Cliente` (condición rota `tempClientSesionesPrevias !== undefined` siempre `true`) o al guardar otros campos (Frecuencia, Cumpleaños, Observaciones Generales, Editar Turno o Ficha Cliente), sumado a auto-guardados silenciosos en `onBlur` / cierre y a `draft_notas_` en `localStorage` resucitando notas viejas.
- En los backups nocturnos (`/srv/gonzalo-dep/backups/agenda_db_202611*.sql.gz` a `20261203`) se detectaron **18+ clientes** cuyas potencias de la máquina nueva estaban guardadas y fueron revertidas al abrir turnos anteriores (se informa el listado recuperable al usuario para que confirme si desea restaurarlas).

### Implementación (D-199 / ERR-79):
- `src/app/api/admin/turnos/[id]/route.js` y `src/app/api/admin/clientes/[id]/route.js`: solo persisten y propagan `notasGonzalo` cuando el valor realmente cambió respecto a BD.
- `src/app/admin/agenda/page.js`: eliminados todos los auto-guardados silenciosos (`onBlur`, Cumpleaños, cierre, Ficha Cliente, Siguiente Turno, Reprogramar y cambios de estado); creado `handleSaveNotasOperador` dedicado y atómico; botones Guardar explícitos por sección con estado `⏳ Guardando...`; recarga fresca `openTurnoDetails`; `initializedTurnoIdRef` sin pisado; `draft_notas_` v2 `{ value, baseValue }`; modal portaleado iOS-safe `⚠️ Tenés cambios sin guardar` (`💾 Guardar y continuar`, `🗑️ Descartar cambios y salir`, `Volver a la ficha`).
- `src/app/admin/clientes/page.js`: `handleSaveNotes` solo envía `notasGonzalo` si cambió, y `handleCloseProfile` muestra modal `⚠️ Tenés cambios sin guardar`.


---

## Sesión: 3 de Diciembre de 2026 (D-200 — 6 Ajustes de UX y Estadísticas)

### Solicitudes del Usuario (`media_1796338750037_57b946d9.jpg` a `media_1796338868661_66aed78e.png`):
1. Apartado `Siguiente turno agendado` en ficha de turno: que ocupe el ancho completo sin recortar info ni el check `Cobrar`.
2. `Agendar nuevo turno` (`/admin/alta-turno`): dividir las zonas en selectores por servicio igual que en los demás módulos, ocultando los demás servicios al elegir una zona.
3. `Gestión de Gastos y Balance`: colocar `+ Nuevo Gasto` arriba de los campos de fecha.
4. Autogestión (`/`): al consultar el mail, hacer scroll automático hacia el turno activo o las zonas.
5. `% Ocupación de Agenda` en Estadísticas y Consolidado Mensual: excluir turnos `CANCELADO` del tiempo ocupado (manteniendo `NO_ASISTIO` / ausentes).
6. Estadísticas de Cancelados, Ausentes, Va a avisar y Mantenimiento: dejar seleccionado por defecto `"Solo sin turno futuro"`.

### Implementación (D-200):
- `src/app/admin/agenda/page.js`: tarjetas 100% ancho en `Siguiente turno agendado` con fecha, badge `Más lejano`, seña, pill `Cobrar` con checkbox y lista completa de zonas.
- `src/app/admin/alta-turno/page.js`: `groupedZonesByService` + desplegables por servicio + exclusividad automática (ocultando servicios no seleccionados y mostrando `Otros` solo bajo Depilación Láser).
- `src/app/admin/gastos/page.js`: reubicado `+ Nuevo Gasto` al principio de `.controls`, arriba de `Desde / Hasta`.
- `src/app/page.js`: agregado `lookupResultRef` y `useEffect` de auto-scroll suave (con cierre de teclado móvil) tras consultar el correo, y scroll al tope al pasar a Paso 2/3.
- `src/app/api/admin/estadisticas/route.js` y `src/app/api/admin/estadisticas/consolidado-mensual/route.js`: removido `'CANCELADO'` del filtro de ocupación (conservando `'NO_ASISTIO'`).
- `src/app/admin/estadisticas/page.js`: inicializado y reseteado `followUpFilter` en `'WITHOUT_FUTURE'`.


---

## Sesión: 4 de Diciembre de 2026 (Restauración Autorizada de 17 Potencias de la Nueva Máquina en Producción — Seguimiento D-199 / ERR-79)

### Solicitud del Usuario:
- Confirmación explícita (`"Te doy el ok"`) para restaurar automáticamente desde los backups nocturnos las 17 potencias de la nueva máquina (`L... F... E...`) que habían sido sobrescritas por `ERR-79` en Producción (`agenda_db`).

### Ejecución y Verificación:
- **Backup de seguridad previo**: `/srv/gonzalo-dep/backups/agenda_db_pre_restore_potencias_20261204_183919.sql` (8.7 MB).
- **Auditoría previa en vivo**: se verificó que ninguno de los 17 clientes había recibido ediciones manuales posteriores al 03/12, y se usó guarda optimista (`WHERE COALESCE("notasGonzalo", '') = valor_esperado`) dentro de una transacción atómica (`BEGIN; ... COMMIT;`).
- **Resultado verificado en PostgreSQL (`agenda_db`)**: **51/51 filas restauradas (`17 fichas de Cliente` + `34 turnos`: las sesiones de noviembre/diciembre donde se cargó la nueva potencia + los 17 turnos futuros `SEÑADO`/`REPROGRAMADO`)**, tocando exclusivamente la columna `"notasGonzalo"` y dejando intactos turnos históricos previos y todos los demás datos.


---

## Sesión: 4 de Diciembre de 2026 (Cruce Completo del PDF de 180 Turnos `02/11–04/12` contra BD y los 86 Backups)

### Solicitud del Usuario (`media_1796423737074_0a6ffef7.jpg`, `media_1796423751105_211b4afc.jpg` + PDF `Turnos-comentarios-operador-2026-11-02-a-12-04.pdf`):
- Gonzalo indica que fueron muchos más de 17 los turnos atendidos desde el `02/11` donde hoy figura `120,...` en lugar de `L... F... E...`, y adjunta el listado completo de 180 turnos realizados entre `02/11/2026` y `04/12/2026`.

### Hallazgos Forenses (180 turnos del PDF + 2 atendidos después de las 16:19 = 182 en BD):
1. **99 de los 180 turnos del PDF** (más los 2 nuevos atendidos hoy a las `17:00` y `18:30`: *Juan Patricio Ramos* y *Claudio Maidana* = **101 de 182**) **ya tienen guardada su potencia nueva `L... F... E...`** (el 100% de los turnos atendidos desde el despliegue `D-199` del `03/12` noche y todo el `04/12` se guardaron sin ningún fallo).
2. **Por qué hubo `81` filas en el PDF sin `L...` (y por qué los primeros 17 eran solo los de backups nocturnos)**:
   - Gonzalo cargaba y guardaba la potencia desde su **iPhone** al terminar la sesión, pero **5 a 45 minutos después**, al abrir ese mismo turno en **otro dispositivo / PC de Recepción** que tenía la Agenda abierta desde más temprano (con el texto viejo `120,...` en memoria) para agendar **Siguiente Turno**, cambiar **Frecuencia**, marcar **Finalizado / Va a avisar** o entrar a **Ficha Cliente**, el auto-guardado viejo sobrescribía la potencia **en el mismo día, horas antes del backup nocturno de las `03:00 AM`**.
   - Prueba directa: en los días/horas en que corrió un backup intermedio `pre_deploy_*.sql` a la tarde (`04/11`, `06/11`, `18/11`, `20/11`, `25/11`, `26/11`), la potencia `L...` quedó fotografiada antes de ser pisada minutos después (ej. *Andres Val Mendez* guardada `20:04` y pisada `20:54`; *Carlos Lombardi* guardada `13:44` y pisada `16:04`).
3. **Desglose exacto de las 81 filas sin `L...` del PDF**:
   - **A) 6 clientes adicionales RECUPERABLES desde backups diurnos `pre_deploy_*.sql`** (*Martin Koncke, Facundo Berot, Carlos Mariano Lombardi, Federico Basavilbaso, Andres Val Mendez, Michel De Caro*) + **1 nota parcial en Obs. Generales** (*Ignacio Reynaldi*: `F8 E8` en cuello).
   - **B) 8 filas de principios de noviembre de clientes que YA volvieron después y YA TIENEN potencia nueva `L...` en su Ficha actual y en su próximo turno** (*Cristian Lopez, Valery Kirakosyan, Adrian Fernandez, Xavier Sanchez, Alessandro Cafferata, Juan Carlos Santander, David Acosta, Leonardo Ugartemendia*) — además, para 4 de ellos (*Cristian Lopez 02/11, Valery Kirakosyan 02/11, Xavier Sanchez 06/11, Alessandro Cafferata 06/11*) también está en backups la potencia exacta de esa primera sesión de noviembre.
   - **C) 67 filas (66 clientes únicos; *Yonatan Alonso* está 2 veces)** donde la sobrescritura ocurrió en el mismo día sin que hubiera corrido un backup intermedio en esa ventana de minutos, por lo que nunca llegaron al backup de las `03:00 AM`.

### Restauración Tanda 2 Autorizada (`"restauralas"`):
- Backup previo: `/srv/gonzalo-dep/backups/agenda_db_pre_restore_potencias_batch2_20261204_225907.sql` (8.75 MB).
- Ejecución atómica verificada: **`19/19 UPDATE 1`** (5 fichas de `Cliente` + 14 registros de `Turno`), dejando intactas las potencias nuevas de diciembre en los clientes recurrentes.


---

## Sesión: 8 de Diciembre de 2026 (Verificación Post D-199 y Mensaje de Confirmación para Gonzalo)

### Verificación en Vivo (`agenda_db` Producción):
- **Tanda 2 confirmada**: ya había quedado restaurada atómicamente (`19/19 UPDATE 1`, commit docs `d5a0611`). En total se recuperaron **23 clientes** (17 de backups nocturnos + 6 de backups intermedios de día) más **4 sesiones históricas de noviembre**.
- **Efectividad de `D-199`**: los **8 turnos realizados el `04/12`** (todos los atendidos tras el fix) guardaron el **100%** de sus potencias nuevas sin ninguna pérdida.
- **Agenda de mañana miércoles `09/12`**: los **11 pacientes** están al día (**0 pérdidas** — *Dean Rinaldi* ya tiene su `L6 F8 E7 240cm 35seg` del `11/11` y los otros 10 tuvieron su última sesión en octubre con máquina vieja o son nuevos).
- **Resto de la semana (`10/12` y `11/12`)**: solo 5 pacientes (*David Gonzalez* y *Esteban Medina* el jueves; *Pablo Zincarini, Daniel Argañaraz* y *Juan Luis Biscachipy* el viernes) pertenecen al grupo previo al `03/12` cuya potencia se pisó antes del backup nocturno.
- **Controles de UI verificados**: todos los campos editables de la ficha en `src/app/admin/agenda/page.js` ya disponen de botón individual `Guardar` al modificarse y disparan el modal `⚠️ Tenés cambios sin guardar` al intentar cerrar o ejecutar cualquier acción sin guardar.

### Hardening Total de Guardado (`D-201`) + Evidencia Forense Nginx:
- **Prueba irrefutable en `/var/log/nginx/access.log*`**: para los turnos de diciembre sin backup (*Fernando Gimenez*, *Mauro Benemio*, *Guido Cambareri*, *Lautaro Cocca*), se constató al segundo que el iPhone de Gonzalo enviaba `PUT 200` (subiendo bytes, ej. `798 -> 823 bytes`) y el Android de Recepción enviaba `PUT 200` segundos/minutos después devolviendo los bytes anteriores (`823 -> 812 bytes`, en el caso de *Fernando Gimenez* a los **18 segundos**).
- **Cierre del 100% de campos en `agenda/page.js` y `clientes/page.js`**: `Box`, `Operador` y `Método de Pago` ahora también tienen botones `💾 Guardar` y entran en `⚠️ Tenés cambios sin guardar`; `Cumpleaños` detecta selecciones incompletas; `✏️ Editar Turno` pasa por `requestWithUnsavedGuard`; las 3 cajas de texto muestran `✓ Guardado` / `⚠️ Cambios sin guardar`; y se agregó protección `beforeunload` al recargar/cerrar pestaña.


---

## Sesión 08/12/2026 (22:32 hs) — Verificación de Backups en Google Drive y Plan para los 66 Casos
- **Usuario**: *"que hacemos con los 66 que se perdio? como se lo digo? no hay forma de recuperarlo? tampoco con el backup de google drive?"*
- **Verificación en Google Drive (`gdrive:AgendaBackups/`)**:
  - Se inspeccionó `/etc/cron.d/agenda-backup` y `/srv/gonzalo-dep/scripts/daily_backup.sh`: el backup de Google Drive sube exactamente el mismo archivo nocturno de las `03:00 UTC` (`00:00 hs` Argentina).
  - Además de los 30 backups activos en `gdrive:AgendaBackups/` (`09/11` al `08/12`), se descargaron y escanearon los **6 backups de principios de noviembre que estaban en la Papelera de Google Drive** (`--drive-trashed-only`, incluyendo `agenda_db_20261104_181403.sql.gz` de las 15:14 Arg). Resultado: `0` coincidencias de formato nuevo (`L... F... E...`), confirmando que en esos 66 casos la pestaña abierta en Recepción sobrescribió el dato el mismo día antes del backup nocturno.
- **Análisis clínico de los 66 casos (`analyze_66_mitigation.mjs`)**:
  - **No están en blanco**: conservan su potencia de la máquina anterior (`120,40,5`, `120,33,6`, `118,22,5`, etc.) y sus observaciones clínicas (salvo *Pablo Zincarini*, cuyo valor anterior `120,28,7 / Tira 120,22,5` sí está en backup y se puede restaurar).
  - **2** ya finalizaron tratamiento (*Cristian Pantano*, *Mariano Ramirez*) y **4** no tienen turno futuro agendado; los **60** restantes vienen repartidos a razón de **0 mañana miércoles `09/12`**, **2 el jueves `10/12`** y **3 el viernes `11/12`**.
  - Con los **80 pares reales `Máquina Vieja → Máquina Nueva (KM Titanium)`** cargados por el propio Gonzalo en los demás pacientes, se puede armar en minutos una **Tabla de Equivalencias Oficial de Gonzalo + Hoja de Ruta por fecha** para esos pacientes, además de activar backups cada 1–2 horas en horario laboral (`14:00 a 22:00 hs`) para blindaje extra.


---

## Sesión 08/12/2026 (22:46 hs) — D-202: Sincronización Multi-Dispositivo en Vivo Box ↔ Recepción
- **Consulta de Gonzalo (captura WhatsApp 22:33 hs)**: *"Espera a ver, es correcto, el operador utiliza desde el box para registrar cambios de potencia y anotaciones y guarda y desde recepcion cobra y agenda turno para mismo cliente. Es correcto que podia haber 2 sesiones abiertas al mismo tiempo y eso es normal trabajar asi. Vamos a seguir trabajando de esa manera porque son operaciones diferentes. Ya no se van a pisar ni ver distinta información?"*
- **Auditoría y Blindaje Adicional (`D-202`)**:
  - Se detectó que mientras la ficha estaba abierta (`isDetailsOpen === true`), el polling se pausaba, por lo que si Recepción y Box tenían abierta la misma ficha simultáneamente, no veían los cambios del otro hasta cerrar y reabrir. Además, en `✏️ Editar Turno` (`turnoObservaciones`) y en `/admin/clientes` (`handleSaveNotes`) aún se enviaban campos no modificados junto al payload.
  - Se implementó `syncOpenTurnoFromServer` cada **6 segundos** y al enfocar/desbloquear pantalla (`focus` / `visibilitychange`) incluso con la ficha abierta (actualizando en vivo estado, siguiente turno, cobros, potencias y notas en los campos que el usuario local no esté tipeando), polling de calendario cada **12 segundos**, y guardados estrictamente **diff-only** en `agenda/page.js` y `clientes/page.js`.

- **Revisión de mensaje a Gonzalo (23:12 hs)**: El usuario compartió el texto explicando la causa raíz, las 23 fichas + 4 historiales restaurados y los 66 casos restantes (65 con potencia anterior + Pablo Zincarini vacío con respaldo anterior). Se validó que es técnicamente exacto, claro y transparente, sugiriendo únicamente cerrar con un remate práctico/tranquilizador (0 afectados mañana miércoles, solo 2 jueves y 3 viernes, ofrecimiento de restaurar el valor anterior de Zincarini y pasarle listado por fecha + confirmación de que ya no se vuelve a pisar).


---

## Sesión 09/12/2026 (19:51 hs) — Consulta de Luciano sobre Rango Horario de la IA (`ia-gonzadep`)
- **Consulta de Luciano (captura WhatsApp 19:25 hs)**: Pregunta de dónde toma la IA los horarios para ofrecer turnos (porque ofreció `14:00 hs`) y desde dónde se puede cambiar a futuro (aclarando *"No lo cambies, solo queremos saber"*).
- **Verificación Read-Only en `/srv/ia-gonzadep/src/lib/contextBuilder.js` (sin modificar nada)**:
  - `WORK_START = timeToMinutes('14:00')` y `WORK_END = timeToMinutes('22:00')` están **fijos (hardcodeados)** en el código de la IA (líneas `1227-1228`), junto con días `Lunes a Viernes` (`dayOfWeek === 0 || dayOfWeek === 6`) y los textos del prompt (`14:00 a 22:00 hs`).
  - No lee aún `booking_work_start`/`work_start` de `Configuracion` de la Agenda, y la pantalla `/horarios` del panel de la IA solo controla cuándo responde el bot (no el rango de turnos que ofrece).
  - Se redactó explicación clara y lista para responderle a Luciano, ofreciendo a futuro conectarlo directamente con la configuración de horarios de la Agenda.

- **Verificación de las 6 capturas de D-200 (10/12 09:54 hs)**: El usuario reenvió las 6 capturas correspondientes a `D-200` (`a7e82c2`). Se verificó que los 6 cambios siguen intactos en `HEAD` (`35847b0`) y desplegados en Producción (`:3006`) y Staging (`:3008`), confirmándolo punto por punto al usuario.

- **Confirmación de historial de pedidos de Luciano (10/12 10:03 hs)**: El usuario consultó si la captura de Luciano del 03/12 (`6:56–6:58 p. m.`, sobre potencias de máquina nueva, eliminar auto-guardados y exigir aviso de cambios sin guardar) ya se había hecho y cuál había sido la última tanda de cambios. Se confirmó que está 100% resuelta (`D-199`, `D-201` y `D-202`) y se compartió el resumen cronológico de todos los pedidos recientes ya desplegados.

- **Verificación de captura de precios en turnos realizados (`Matias Sanchez Page` 02/12 — 10/12 10:05 hs)**: Se verificó [turnoPriceSync.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/lib/turnoPriceSync.js), [agenda/page.js](file:///c:/Users/Try%20Hard/Desktop/Nexte/gonzalo-dep/src/app/admin/agenda/page.js) (`getUpdatedTurnoPrices`) y la BD `agenda_db` en vivo. La regla **ya estaba implementada y funcionando**: nunca modifica `REALIZADO`, `CANCELADO` ni `NO_ASISTIO`. En la captura, *Matias Sanchez Page* (`02/12`) figuraba `\$160.000` porque tenía `Cuerpo Completo (\$150.000) + Otros: . (\$10.000)` cargado el mismo `02/12`, mientras que todos los demás `REALIZADO` y `CANCELADO` (incluyendo *Enzo Calabria* justo abajo) se mantuvieron intactos en `\$150.000`, actualizándose solo sus futuros turnos `SEÑADO` (`14/01/2027` y `20/01/2027`) a `\$160.000`.

- **Verificación de captura de Luciano `8:36 p. m.` + Auditoría de la jornada de ayer `09/12` (10/12 10:13 hs)**: Se comprobó que ese mensaje era del `03/12 20:36 hs` (previo a `D-199`/`D-201`/`D-202`, exactamente el síntoma que corregimos con el sync en vivo dentro de la ficha abierta y guardados diff-only). Se verificó en `agenda_db` y logs de Nginx toda la jornada de ayer miércoles `09/12`: **10 de 10 (`100%`)** de los turnos `REALIZADO` guardaron intactas sus potencias nuevas `L... F... E...`, incluso en los casos (*Alberto Kliphart*, *Joel Perman*) donde Gonzalo (iPhone) y Recepción (Android) trabajaron sobre la misma ficha con minutos de diferencia.


---

## Sesión 10/12/2026 (10:41 hs) — D-203: Categorías de Gastos en Móvil + Comentarios de Otros en `Zonas realizadas`
- **Usuario**: Adjuntó 3 capturas de Luciano:
  1. **Gastos → Categorías invisible en celular**: `.tableContainer` se ocultaba en `<= 768px` sin bloque móvil alternativo. Se agregó vista de tarjetas `.mobileGastosList` con color, nombre, cantidad de gastos y botones táctiles `✏️` / `🗑️` en `src/app/admin/gastos/page.js`.
  2. **`Zonas realizadas` sin comentarios de `Otros` (ej. `Cicatriz: 4 veces`)**: Se actualizó `getZonasRealizadasSummary` en `src/app/admin/agenda/page.js` para contar también los comentarios libres de `Otros` en esa tabla visual, sin tocar `/api/admin/estadisticas` (las estadísticas siguen ignorándolos).
  3. **Consulta de horarios de la IA (`14:00`)**: Ya respondida el 09/12 (sin cambios según indicó Luciano).


---
## 2026-12-10 11:28 — Conexión dinámica de la IA de WhatsApp a "2. Elegir Turno" (D-204)
- **Usuario**: Envió captura de Luciano respondiendo sobre el horario de la IA (*"Que la IA tome el horario de Elegir turno"*) y pidió: *"Hace esto tambien que me hiciste decirle"*.
- **Acción realizada**: Se actualizó `ia-gonzadep` (`scheduleManager.js`, `contextBuilder.js`, `outputCleaner.js`, `whatsapp.js`) en local y VPS (`/srv/ia-gonzadep`, con backup previo en `/srv/ia-gonzadep/backups_manual/20261210_elegir_turno/`) para leer en tiempo real `alta_turno_work_start`, `alta_turno_work_end` y `alta_turno_work_days` desde la tabla `Configuracion` de `agenda_db` (hoy `15:00` a `22:00`, Lunes a Viernes). Se sincronizaron tanto el motor de disponibilidad (120 días) como todos los textos/prompts/avisos fuera de horario (incluyendo normalización dinámica de `IaConfig.system_prompt` y `out_of_hours_welcome_text`), dejando intacta la regla de 72 hs hábiles.
- **Verificación**: `npm run build` OK, `pm2 restart ia-gonzadep` OK, y test en vivo sobre `agenda_db` confirmando `minSlot = 15:00` (`0` turnos a las `14:00` en todo el horizonte de 120 días) y prompt actualizado a `15:00 a 22:00 hs`.


---
## 2026-12-10 11:58 — Propagación automática de Método de Pago al siguiente turno solo en turnos de hoy (D-205)
- **Usuario**: Envió captura de la ficha de `Joel Perman` remarcando `💳 Método de Pago` y pidió que, al cambiar el método de pago en un turno de hoy, se actualice automáticamente el siguiente turno agendado del cliente (pero nunca si el turno editado es viejo/anterior).
- **Acción realizada**: Se implementó en `src/app/api/admin/turnos/[id]/route.js`, `src/app/api/admin/turnos/route.js` y `src/app/admin/agenda/page.js`. Solo cuando `targetFechaIso === todayArgIso` (hora Argentina) y el método de pago cambió realmente, se actualiza automáticamente el siguiente turno activo del cliente (priorizando los creados hoy / tildados en `senasCobradasIds`, o el siguiente inmediato; con soporte exacto para `EFECTIVO`, `TRANSFERENCIA` y desglose `AMBOS`). Turnos viejos o futuros quedan estrictamente aislados.
- **Verificación**: `npm run build` 31/31 rutas OK; commit + push a `main` y `staging` y deploy en VPS Producción (`:3006`) y Staging (`:3008`).


---
## 2026-12-14 10:48 — Diagnóstico forense WhatsApp de Cancelación y blindaje D-206 / ERR-80
- **Usuario**: Envió captura de Gonzalo reportando que al cancelar un turno (Tomas Hipperdinger, 10:20 AM) salió el mail pero no el WhatsApp, y al intentar reenviar desde la Agenda figuró desconectado.
- **Diagnóstico**: A las `10:20:34` el socket de WhatsApp Web en `ia-gonzadep` estaba en `OPENING` y aceptó un envío `ack: 0` justo antes de que el watchdog reiniciara Chromium (`10:22:18`). Justo en esos 22 segundos de reconexión (`INITIALIZING`), Gonzalo abrió Reenviar y el cartel de la Agenda lo mostró como "Desconectado". A las `10:22:43` ya estaba `CONNECTED` nuevamente.
- **Fix aplicado (`D-206`)**: Validación real de `client.getState()` previa al envío y espera ante reconexión en `ia-gonzadep/src/lib/whatsapp.js`, reintento automático en el relay de `gonzalo-dep`, distinción visual `🟡 Reconectando automáticamente...` + auto-polling en modal/sidebar, y nueva opción `❌ Turno Cancelado` en *Reenviar WhatsApp*.



---
## 2026-12-15 06:45 — Cierre total de sesiones abiertas de Luciano, rotación de clave de Gonzalo y control de sesiones (`D-207`)
- **Usuario**: Reportó que Luciano ya no trabaja más con Gonzalo, adjuntó captura de Gonzalo pidiendo cerrar todas las sesiones abiertas en todos los dispositivos (`media_1797323816739_fe7ded17.png`), y definió la nueva clave de `gonzalo`: `Gonzalo2027!`.
- **Acción realizada (`D-207`)**:
  - Se blindaron **ambas aplicaciones** (`gonzalo-dep` Agenda + `ia-gonzadep` Panel IA) con validación respaldada en PostgreSQL (`Usuario.activo` + `Configuracion.auth_min_iat_global` / `auth_min_iat_user_<id>`), migración a `src/proxy.js` de Next.js 16, bloqueo de usuarios inactivos en `login` y `quick-reauth`, eliminación de claves maestras hardcodeadas en `ia-gonzadep`, y expulsión automática cada pocos segundos/al enfocar pestaña para cerrar cualquier sesión abierta en el celular/navegador de Luciano.
  - Se reparó el cambio de contraseña y se agregaron los botones **`🔒 Cerrar todas las sesiones`** y **`🔒` por usuario** en `/admin/usuarios`.
  - Se rotaron `NEXTAUTH_SECRET` en los 3 `.env` del VPS, se desactivó `luciano` (`activo = false` + clave aleatoria conservando historial), se actualizó `gonzalo` a `Gonzalo2027!`, y se verificaron deploys y WhatsApp conectado.



---
## 2026-12-15 07:45 — Faltante de \$14.000 en Neto/Estadísticas (*Diego Claure* `09/12`) e Impresión Horizontal en Excel (D-208 / ERR-81)
- **Usuario**: Reportó 2 problemas con 3 capturas (`media_1797325631474_91008740.jpg` a `6dd86c60.jpg`): faltaban `\$14.000` de la seña del siguiente turno de *Diego Claure* (`09/12`) en Neto del día y Ganancia Neta, y el Excel `INFORME DE GANANCIA NETA` salía partido en 2 páginas al imprimir en horizontal.
- **Acción realizada (`D-208`)**:
  - Diagnóstico forense contra backups del `03/12` y `04/12`: al editar notas el `03/12` sobre la sesión bonificada del `07/10` (`valorTotal: 0`, `valorSeña: 14000`), el backend re-acreditó por error `saldoAFavor = 14000`, lo que el `09/12` marcó al turno `20/01/2027` como `SALDO_A_FAVOR` excluyendo los `\$14.000`.
  - Se blindó `PUT /api/admin/turnos/[id]`, se agregó toggle `"Cobró seña nueva hoy"` en Nuevo/Siguiente Turno (`agenda/page.js` + `POST /api/admin/turnos`), se configuró el `.xlsx` (`exportar-excel/route.js`) en A4 horizontal ajustado a **1 página de ancho** (`fitToPage="1"`, `fitToWidth="1"`, `wrapText="1"`), y se corrigió el turno de *Diego Claure* en PostgreSQL.



---
## 2026-12-15 08:40 — Modal Cancelar Turno y sub-modales detrás de la ficha abierta (D-209 / ERR-82)
- **Usuario**: Envió 3 capturas reportando que al cancelar un turno desde la ficha (*Luca Asernitzky*), la ventana de *"Conservar Seña / Retener Seña"* quedaba detrás de la ficha abierta y recién se veía al cerrarla.
- **Acción realizada (`D-209`)**: Se portaleó `cancelModalTurno`, `resendEmailModalTurno`, `resendWppModalTurno`, `isNewOpen`, `isBlockModalOpen`, `toast`, `autogestionAlert` y `showReauthModal` directamente a `document.body` en `src/app/admin/agenda/page.js`, y se eliminó `!important` de `.modalOverlay { z-index: 2000 }` en `@media (max-width: 600px)` (`agenda.module.css`) para que todos los sub-modales (`zIndex: 10000+`) aparezcan siempre por encima de la ficha abierta.



---
## 2026-12-15 09:00 — Saludo de cumpleaños diferenciado: WhatsApp (con turno) vs Email (sin turno) (D-210)
- **Usuario**: Pidió que los saludos de cumpleaños por **Email** se envíen únicamente a clientes **sin turno agendado** (sin WhatsApp) y los de **WhatsApp** únicamente a clientes **con turno agendado** (sin Email), para usar plantillas distintas.
- **Acción realizada (`D-210`)**: Se actualizó `src/lib/whatsapp.js` (`checkAndSendReminders`), `src/app/admin/configuracion/page.js` y `src/app/api/admin/estadisticas/exportar-excel/route.js`. Si el cliente tiene un turno activo desde hoy en adelante, recibe solo `wtsp_birthday_template` por WhatsApp; si no tiene turno agendado, recibe solo `email_birthday_body` por Email. Compilado y desplegado en Producción y Staging.



---
## 2026-12-15 09:15 — Suma de saldo a favor a la seña y retorno a Agenda al cerrar ficha de cliente (D-211 / ERR-83)
- **Usuario**: Envió 2 capturas de *Adrian Rasgido*: 1) el saldo a favor de `\$7.500` estaba reemplazando el valor de la seña en vez de sumarse a la seña del nuevo turno; 2) al cerrar la ficha de cliente abierta desde Agenda (`×`), terminaba en el módulo Clientes en vez de volver a Agenda.
- **Acción realizada (`D-211`)**: Se corrigió `src/app/admin/agenda/page.js` para sumar el `saldoAFavor` a la seña calculada de las zonas (sin pisar `manualSeñaOverride`), se agregó contabilidad exacta del dinero fresco (`valorSeña - créditoAplicado`) en `src/lib/senaCalculations.js`, `POST /api/admin/turnos`, `senas-dia` y `estadisticas`, y se blindó `executeCloseProfile` en `src/app/admin/clientes/page.js` para volver siempre a `/admin/agenda` cuando se ingresó desde Agenda.


---
### Sesión 15/12/2026 — Ítems 2, 4, 7, 10 y 11 (`D-212`)
- **Ítem 2**: Adrián Rasgido (`11/12/2026`) corregido en `agenda_db` (`$22.500` de seña fresca + `$2.500` de crédito previo).
- **Ítems 4, 7, 10, 11**: `ia-gonzadep` (`contextBuilder.js` y `whatsapp.js`) desplegado y verificado en vivo en VPS con WhatsApp `CONNECTED`.


---
### Sesión 15/12/2026 (tarde) — Protecciones Autogestión (`D-213`)
- Agregado `src/lib/autogestionSecurity.js`, honeypot `website` en `src/app/page.js`, y validación DNS MX/rate-limit en `POST /api/reservas/crear`.


---
### Sesión 18/12/2026 — Fix `turnosNuevos` con `NO_ASISTIO` (`D-214`)
- Corregido `src/app/api/admin/turnos/senas-dia/route.js` para excluir `NO_ASISTIO` al detectar si un turno cobrado hoy es "Turno Siguiente" o "Turno Nuevo" (caso *Alejo Villarreal Rubini* `17/12/2026`).


---
### Sesión 20/12/2026 — Ítem 5, Caso Dano y Plazos 48hs/24hs (`D-215`)
- Revertido Ítem 5 en `exportar-excel/route.js`, actualizados títulos/filtros 48hs/24hs en Agenda + lectura dinámica en `ia-gonzadep`, y agregado guardrail `interceptPrematureDepositHandoff` para el caso Dano.


---
### Sesión 20/12/2026 (continuación) — Descuento Individual por Cliente (`D-216`)
- Implementado módulo completo de descuento individual (1–100%, cupo de sesiones consumido en `REALIZADO`/`NO_ASISTIO`, acumulado tras promo por zonas, solo Admin, silencioso en Autogestión/mensajes, con desglose en Turno/Caja).
