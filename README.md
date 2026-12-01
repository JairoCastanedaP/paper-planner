# Paper Planner

Calendario mensual para llevar el control de actividades, inspirado en el calendario de papel:
vista de todo el mes, categorías por color y un **marcador** para resaltar actividades con el dedo,
el lápiz de la tablet o el mouse.

## Funcionalidades

- **Vista mensual** de domingo a sábado, con el día de hoy marcado.
  Al bajar, el encabezado (mes, búsqueda, vistas y filtro) y la fila de días quedan fijos arriba.
- **Vista semanal** (Día · **Semana** · Mes · Año): los 7 días en columnas con fila de "todo el día" y horario de
  6 am a 10 pm (se amplía si hay actividades fuera de ese rango), hoy resaltado, la hora actual marcada, festivos
  y la franja de color del sprint. En pantallas angostas la semana se desplaza de lado.
- **Vista del día**: agenda por horas, actividades de todo el día y el detalle completo; se navega día a día.
- **Imagen de fondo por día**: se reduce automáticamente (~50–150 KB) y se ve en el mes, el panel y la vista del día.
- **Días conmemorativos**: 🎃 Halloween, 🕯️ Día de las Velitas, 🎄 Nochebuena, 💐 Día de la Madre, entre otros,
  más **días especiales propios** con su emoji (una vez o cada año).
- **Filtro por categoría**: ver solo ciertas categorías en el mes, el año o el día, con el conteo de actividades
  y cuántas se resaltaron.
- **Guía de bienvenida**: un recorrido la primera vez que entra cada usuario (se puede omitir y repetir con ❔ Guía).
- **Festivos de Colombia** calculados para cualquier año (Ley Emiliani y fechas según la Pascua):
  el día se pinta como domingo y muestra el motivo (p. ej. "Independencia de Cartagena").
- **Categorías con color**: Académico (naranja), Inglés (verde), Económico (rosado),
  Cumpleaños (👑) y Proyecto (azul).
- **Marcador**: deslizar de lado a lado sobre una actividad la resalta; repetir el trazo la borra.
- **Panel del día**: notas completas sin límite de espacio, editar, eliminar y resaltar.
- **Actividades que se repiten**: cada semana (eligiendo los días), cada mes o cada año, con fecha de fin opcional.
  Se puede eliminar un solo día o toda la serie.
- **Notas del mes**: objetivos con casilla y **contadores automáticos**
  (p. ej. "Clases con IA 8/25" cuenta las actividades resaltadas que coinciden).
  Cada objetivo tiene su casilla: al marcarlo queda pintado con **resaltador verde**.
  Un clic en el nombre abre el **editor del objetivo** (nombre, meta, qué cuenta y detalle);
  el detalle aparece como nota al pasar el cursor.
- **Resumen del mes** (en "Notas del mes"): porcentaje del mes transcurrido (día X de N), avance de los objetivos
  (los que tienen meta cuentan su avance parcial), cumplimiento de hábitos y si vas adelantado, al ritmo o
  atrasado. En los meses pasados muestra cómo cerró.
- **Mover objetivos de mes**: al editar un objetivo, "Mover a: ← mes anterior · mes siguiente →" u otro mes;
  y en el mes actual o en meses pasados, "Pasar pendientes a <mes siguiente>" lleva de una vez los que no se
  cumplieron (los ya cumplidos se quedan). Se puede deshacer.
- **Copiar objetivos a otro mes** (p. ej. "Ir al gimnasio" cada mes): al editar un objetivo, "Copiar a: ⧉ <mes siguiente>"
  u otro mes. La copia llega sin cumplir y con su detalle y su meta; si ese mes ya lo tiene, no se duplica.
- **Categorías propias**: crear, renombrar, cambiar color o icono y eliminar (sus actividades pasan a otra
  categoría). Un color elegido a mano se mantiene aunque cambies de tema.
- **Deshacer**: al eliminar una actividad, un objetivo o una categoría aparece el aviso "Deshacer" durante 8 segundos.
- **Buscar** (botón 🔍, tecla `/` o `Ctrl+K`): actividades, notas, categorías y objetivos, un año hacia atrás y
  hacia adelante, con la última vez y la próxima vez de lo buscado.
- **Compromisos económicos**: total del mes por moneda (USD / COP).
- **PWA**: se instala en celular, tablet y computador, y funciona sin conexión.
- **Frase del día**: 103 frases (Séneca, Marco Aurelio, Cervantes, Thoreau…), una distinta cada día; un toque la muestra completa.
- **Exportar** (menú ☰ → Exportar): a **.ics** para Google Calendar, Outlook o el celular (con repeticiones,
  fecha de fin y recordatorios) o a **Excel (.csv)**; el mes, el año o todas, con el filtro de categorías.
- **Hábitos con racha** (menú ☰ → 🔥 Hábitos): cada hábito con su emoji, los días de la semana en que toca (los
  demás no rompen la racha) y una hora de recordatorio opcional. Debajo del mes, una hoja de seguimiento con una
  casilla por día y la racha actual (🔥 en rojo si hoy toca y aún no se marca); también se marcan en el detalle
  del día. A la hora elegida, si no está marcado, avisa "No pierdas tu racha de N días" dentro de la app y con
  notificación del sistema (si se permite). Funciona con la app abierta o en segundo plano; con la app cerrada
  del todo haría falta un servidor de notificaciones push.
- **Sprints** (menú ☰ → 🏃 Sprints, se activan y desactivan con el interruptor): se configuran con la duración
  y un sprint conocido (número y día de inicio) y se calculan todos los demás. En el mes cada sprint queda
  **encerrado con un contorno de color** (los colores se turnan para que dos sprints seguidos no se confundan)
  y su etiqueta abre la ficha del sprint: notas, color propio e **hitos, vacaciones, cierres de Q y salidas a
  producción** (con fecha o rango), que también se ven en los días. La vista del día muestra "Sprint 65 · día 10/14".
  En la vista anual cada día lleva la franja del color de su sprint y los hitos aparecen en las notas del mes;
  al exportar se incluyen (en .ics como actividades de varios días; en Excel, una columna "Sprint").
- **Imprimir / guardar PDF** (menú ☰): el mes como hoja de papel en horizontal, sin botones ni menús, con la
  frase, las notas del mes, la cuadrícula con sus colores (marcador, festivos, sprints) y los hábitos, en una
  sola hoja carta o A4. Desde la ventana de impresión se elige la impresora o "Guardar como PDF".
- **Español e inglés** (menú ☰ → Idioma, o ES | EN en las páginas sin sesión): cambia al instante toda la
  interfaz, fechas, festivos, frases del día y correos de Firebase. Se guarda por dispositivo; por defecto
  español. Los documentos legales quedan en español (versión vinculante) con un aviso en inglés.
- **Vista anual**: los 12 meses con mini calendario (festivos, puntos por categoría, ⭐ importantes)
  y lo más relevante de cada mes: objetivos, actividades muy importantes, cumpleaños y total económico.
- **Actividades muy importantes** (⭐) con **recordatorio en ventana modal**: en el momento, 15 min, 1 h,
  3 h o 1 día antes. Se puede posponer 10 minutos o marcar como visto.
- **Temas** (menú ☰ → Temas): Estándar (los colores del calendario de papel), Pastel, Océano, Bosque,
  **Colombiano** y Nocturno. El tema Colombiano ambienta cada mes con una fiesta o tradición del país
  (color de acento, domingos y festivos, y una nota bajo la frase del mes); se define en
  [`src/app/core/colombia.ts`](src/app/core/colombia.ts).
  El tema se guarda en cada dispositivo.
- **Pantalla de bienvenida** (`/`): presenta la app y lleva a iniciar sesión o crear cuenta. Al cerrar sesión se vuelve a ella;
  con sesión iniciada, `/` lleva directo al calendario (`/calendario`).
- **Cuentas con Firebase Authentication**: registro, inicio y cierre de sesión con correo y contraseña,
  y recuperación de contraseña por correo. La sesión se mantiene al recargar.
- **Demo sin cuenta**: "Ver la demo sin cuenta" (en la bienvenida y en el login) entra como invitado con
  los datos de ejemplo.

**Datos de ejemplo:** el primer uso arranca con un calendario de demostración (rutina de gimnasio, clases,
pagos, cumpleaños y objetivos como "10 días de gimnasio: 4/10"), calculado a partir de la fecha actual.
Un aviso permite **conservarlos** o **empezar en blanco** (y deshacerlo).

**Dónde se guardan los datos:**

- **Con cuenta:** en Cloud Firestore, bajo `users/{uid}` (`planner/data` con todo el calendario y
  `dayImages/{fecha}` con cada imagen de fondo). Se sincroniza entre dispositivos y funciona sin internet:
  Firestore guarda una copia en el dispositivo y sube los cambios al volver la conexión.
- **Cuenta nueva:** arranca con los datos de ejemplo. Si en ese navegador había un calendario propio,
  ofrece **subirlo a la cuenta**.
- **Modo invitado:** en el navegador (`localStorage`).

## Seguridad

- **Reglas de Firestore** ([`firestore.rules`](firestore.rules)): cada cuenta solo lee y escribe bajo
  `users/{uid}`, solo con el correo verificado, solo en las rutas que usa la app y con tipos y tamaños
  máximos. Se publican en la consola de Firebase → Firestore Database → Reglas.
- **Recuperar contraseña** (`/recuperar`) y **página propia para los enlaces del correo** (`/accion`):
  contraseña nueva con sus requisitos a la vista, y verificación de correo que vuelve a la app. Para que
  los correos apunten ahí: Firebase → Authentication → Plantillas → editar plantilla → *Personalizar URL
  de acción* → `https://paper-planner-amm.pages.dev/accion`.
- **Verificación de correo**: al registrarse se envía un enlace; hasta abrirlo, la app muestra
  `/verificar` y no guarda datos.
- **Cabeceras de seguridad** ([`public/_headers`](public/_headers), las aplica Cloudflare Pages):
  Content-Security-Policy (sin scripts en línea), anti-clickjacking, HSTS, Referrer-Policy y
  Permissions-Policy. Por eso el build de producción no incrusta el CSS crítico (`inlineCritical: false`).
- **Al cerrar sesión** se borra la copia local de Firestore del navegador.
- **App Check con reCAPTCHA Enterprise**: cada petición a Auth y Firestore lleva un token que prueba
  que viene de esta app. En desarrollo (`ng serve`) se usa un token de depuración: la consola del
  navegador lo muestra y se registra en Firebase → App Check → Administrar tokens de depuración.
- **Aviso de versión nueva**: la app instalada revisa si hay una versión publicada y ofrece "Actualizar".

## Privacidad y datos personales (Ley 1581 de 2012)

- **Política de Tratamiento de Datos** (`/privacidad`) y **Términos y Condiciones** (`/terminos`). Los datos
  del responsable y las versiones vigentes están en [`src/app/core/legal.ts`](src/app/core/legal.ts).
- **Autorización** en el registro (casilla sin marcar). Se guarda la prueba en `users/{uid}`: versiones
  aceptadas y fecha del servidor. Si la política cambia (nueva versión en `legal.ts`), la app la vuelve a
  pedir al entrar.
- **Mi cuenta** (tocando el nombre): descargar todos los datos en `.json` y eliminar la cuenta con todo su
  contenido (pide la contraseña).

## Stack

- Angular 22 (componentes standalone, signals, sin zone.js)
- SCSS
- `@angular/service-worker` para la PWA

## Ejecutar en local

```bash
npm install
npm start            # http://localhost:4200
npm run start:lan    # también accesible desde el celular o la tablet en la misma red Wi-Fi
```

Con `start:lan`, la consola muestra una dirección `Network: http://192.168.x.x:4200/` para abrir desde otro dispositivo.

### Datos propios en local

El repositorio no incluye datos personales: el primer uso arranca con datos de ejemplo genéricos.
Para desarrollar con datos propios, crea `src/app/core/seed-data.local.ts` (ignorado por git)
exportando `createSeedData()` igual que [`seed-data.ts`](src/app/core/seed-data.ts), y levanta:

```bash
npm run start:local  # usa seed-data.local.ts y queda accesible en la red local
```

Los datos de ejemplo solo se cargan la primera vez; después la app usa lo guardado en el navegador.

Para probar la PWA instalable (el service worker solo funciona con el build de producción):

```bash
npm run preview:pwa  # http://localhost:8080
```

## Estructura

```
src/app/
├── core/                 # modelo, fechas, repeticiones, estado y almacenamiento
│   ├── firebase.ts       # configuración web del proyecto de Firebase
│   ├── firestore.ts      # Firestore con copia local (se carga con el calendario)
│   ├── auth.ts           # Firebase Auth, modo invitado y guards de rutas
│   ├── commemorations.ts # fechas conmemorativas
│   ├── demo-data.ts      # calendario de ejemplo del primer uso
│   ├── images.ts         # compresión de imágenes de fondo
│   ├── models.ts
│   ├── reminders.ts      # recordatorios de actividades muy importantes
│   ├── themes.ts         # temas de color
│   ├── tour.ts           # pasos de la guía
│   ├── planner-store.ts  # estado único con signals; se guarda solo
│   ├── planner-storage.ts# Firestore (con cuenta) y localStorage (invitado)
│   ├── recurrence.ts
│   └── seed-data.ts      # datos del primer uso (los de ejemplo)
└── features/
    ├── landing/          # pantalla de bienvenida
    ├── auth/             # login y registro
    ├── calendar-page/    # pantalla principal: vista mes / año
    ├── year-view/        # los 12 meses del año
    ├── day-view/         # agenda de un día
    ├── day-detail/       # actividades y personalización de un día
    ├── filter-bar/       # filtro por categoría
    ├── tour-overlay/     # guía de bienvenida
    ├── theme-picker/     # selector de colores
    ├── category-manager/ # crear y editar categorías
    ├── search-panel/     # buscador
    ├── undo-toast/       # aviso "Deshacer"
    ├── reminder-modal/   # ventana de recordatorio
    ├── month-grid/       # la cuadrícula del mes
    ├── event-chip/       # una actividad + gesto de marcador
    ├── month-goals/      # notas, objetivos y totales del mes
    ├── day-panel/        # detalle del día
    └── event-form/       # crear / editar actividad
```

## Flujo de ramas

- `main`: versión publicada.
- `develop`: versiones estables.
- `feature/<nombre>`: cada funcionalidad nueva; se une a `develop` cuando está probada.
