# App 2 · Descubre el vendedor que llevas dentro (Klevam)

Basada en el libro «Todos los trabajos son de ventas» de Cindy McGovern.

Sitio estático: HTML5 + CSS3 + JavaScript puro. Sin compilación.

## Archivos
- `index.html` – estructura (encabezado, barra de progreso, 5 secciones vacías que rellena app.js).
- `styles.css` – identidad visual Klevam (paleta y tipografía en variables `:root`).
- `app.js` – dividido en bloques:
  1. CONFIGURACIÓN (`WEBHOOK_URL`, clave de LocalStorage)
  2. CONTENIDO DE LA GUÍA (lo único que cambia en cada app nueva)
  3–7. Estado, cálculos, render, eventos, leads y PDF (motor reutilizable)

## Google Analytics 4 (obligatorio en todos los HTML)
Va inmediatamente después de `<head>`, sin cambiar ningún carácter y una sola vez por archivo:

```html
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-H7DG1QETKC"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-H7DG1QETKC');
</script>
```

## Píxel de Meta (obligatorio en todos los HTML)
Código base del píxel `2655018014923735` dentro de `<head>`, debajo de Google Analytics y justo antes
de `</head>`. Se pega tal cual, una sola vez por archivo, y dispara `PageView` al cargar.

## Conversión Lead (descarga del PDF)
En app.js, `handleDownload()` llama a `trackLeadOnce()` justo después de validar el correo y la
casilla y de descargar el PDF (`doc.save`). Envía:

```js
if (typeof fbq === 'function') {
  fbq('track', 'Lead', { content_name: 'Diagnostico Vendedor Interno' });
}
if (typeof gtag === 'function') {
  gtag('event', 'generate_lead', { event_category: 'conversion', event_label: 'vendedor-interno_pdf' });
}
```

- Se dispara una sola vez por sesión del navegador (`sessionStorage`), aunque se descargue de nuevo.
- En cada app nueva solo cambian `content_name` y `event_label` (en esta app salen de `GUIDE.leadName` y `GUIDE.slug`).
- No modifica los scripts base de Analytics ni del píxel.

## Favicon (foco encendido)
Círculo amarillo con brillo y halo, en SVG incrustado como data URI en `<link rel="icon">` de index.html.
No usa archivos externos. Para otra app basta con copiar esa línea (o cambiar los colores del SVG).

## Botón "Borrar datos" (encabezado)
Está en el encabezado, junto al indicador de paso (`#resetBtn` en index.html). Pide confirmación,
borra lo guardado en LocalStorage y reinicia todas las secciones desde la etapa 1.
La lógica ya está en app.js, así que no hace falta tocar ese archivo.

## Publicar en GitHub Pages
1. Sube los 3 archivos (y este README) a la raíz de un repositorio, o a una carpeta como `/vendedor-interno/`.
2. Settings → Pages → Deploy from a branch → `main` / `root`.
3. Todas las rutas son relativas (`./`), así que funciona en cualquier subruta.

## Webhook (estándar de la plantilla maestra)
Pega la URL de Make / Zapier / Google Apps Script en `const WEBHOOK_URL = ""` (inicio de app.js).

- Método: `POST`, cuerpo JSON enviado como `text/plain;charset=utf-8` (`mode: 'no-cors'`) para evitar
  el bloqueo CORS de Google Apps Script. En Apps Script se lee con `JSON.parse(e.postData.contents)`.
- Payload: **solo estos 5 campos**, en todas las apps del proyecto:

```json
{
  "email": "persona@correo.com",
  "consentimiento": true,
  "fecha": "2026-11-27T13:05:00.000Z",
  "guia": "Descubre el vendedor que llevas dentro",
  "slug": "vendedor-interno"
}
```

- No se envían los resultados del Diagnóstico Inicial ni de la Reflexión de Cierre (solo van en el PDF).
- El envío no bloquea nada: si `WEBHOOK_URL` está vacío o el envío falla, el PDF se descarga igual.
- En apps nuevas solo cambian `guia` y `slug` (vienen de `GUIDE.title` y `GUIDE.slug`).

## Etapas (fijas en la plantilla maestra)
Las pestañas del encabezado se llaman siempre igual en todas las apps (`GUIDE.steps` en app.js):

1. Diagnóstico · 2. Concepto · 3. Análisis · 4. Plan · 5. Reflexión

En móvil caben las 5 sin cortarse (número arriba y nombre abajo). Desde 560 px se ven en una sola línea.

## Análisis y Plan (estándar de la plantilla maestra)
- **Análisis (paso 3): un solo ejercicio**, el Ejercicio D de la guía «De "yo no vendo" a "vendo ayudando"» (`GUIDE.workzone`):
  1. **Cambia tus creencias:** 5 mentalidades limitantes (Sí, lo pienso / No). Al marcar «Sí» aparece la mentalidad
     del libro y un campo para escribir «¿Qué haré distinto a partir de hoy?». Hay además una creencia propia opcional.
  2. **Test rápido: ¿Generas confianza?** 6 afirmaciones (Sí / Aún no). 5 o 6 «Sí» = «¡Vas muy bien!»; 4 o menos =
     la persona elige una afirmación pendiente como reto de la próxima semana.
- **Plan (paso 4):** se abre solo con el Análisis completo. «Recomendadas para ti» sale de las acciones ligadas a cada
  creencia marcada y a cada punto de confianza pendiente (`actions` en `GUIDE.workzone`); el resto de las 22 acciones
  queda en «Más acciones del libro». Incluye el ejemplo de 4 semanas y la opción de agregar acciones propias.
- **Reflexión (paso 5):** se habilita con al menos 1 acción marcada (`planReady()`).

## PDF (estándar de la plantilla maestra)
Se genera en el navegador con jsPDF 2.5.1 (cdnjs, con respaldo automático en jsDelivr).
Incluye solo estas tres secciones, además del encabezado Klevam con el título, la fecha y el correo:

1. **Diagnóstico:** resultado y respuestas Sí/No.
2. **Plan:** resumen del Análisis (creencias por transformar, confianza y reto de la semana) y las acciones elegidas en orden de prioridad.
3. **Reflexión:** puntaje, respuestas V/F, si cada una es correcta y la explicación.

No incluye el Concepto ni las respuestas escritas del Análisis.
