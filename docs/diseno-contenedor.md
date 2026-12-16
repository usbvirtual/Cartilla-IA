# Cartilla IAG para docentes — Diseño del contenedor (libro interactivo)

Fecha: 2026-12-02 · Estado: fase 1, solo el contenedor (el contenido final llega después).
Fuente del contenido: `Cartilla IAG para docentes — Propuesta detallada v2.docx` (texto plano en `docs/guia-texto.txt`).
Marca: skill `cea-branding` → `C:\Users\profesional.cev\.claude\skills\cea-branding\MARCA.md`. Activos ya copiados en `assets/marca/`.

## Qué es
Un libro web interactivo que el docente lee **y usa** como cartilla. Se publicará en la página del CEA.
Opción elegida: **híbrido**. Tiene estética de libro (portada, lomo, número de página, paso de página) y cada sección es una página web adaptable que se lee bien en celular, se puede imprimir y conserva el progreso.

## Restricciones
- Sitio **estático**: HTML + CSS + JS sin dependencias ni compilación. Debe abrir con doble clic (`file://`) y desde cualquier servidor. Nada de `fetch` a archivos locales ni módulos ES (`type="module"` falla en file://): scripts clásicos.
- Español. Accesible (WCAG AA): contraste, foco visible, teclado, `prefers-reduced-motion`, etiquetas ARIA.
- Marca CEA. Color protagonista: violeta IA (`#8a5cf6` / día `#7444e6`). Neutros: tinta `#183a43`, papel `#fafbf7`, noche `#0d2227`. Tipos: Manrope 500/700 (titulares), Source Sans 3 400/600 (texto), monoespaciada del sistema para rótulos. Sin sombras; tarjetas con radio 14 px; botones en cápsula; curva `cubic-bezier(.16,1,.3,1)`. Debe quedar legible sin fuentes externas (fallback del sistema).
- No inventar datos: todo texto de relleno va marcado `data-pendiente` y con la clase `pendiente`.
- El estado del usuario (progreso, respuestas, listas marcadas) se guarda en `localStorage` con prefijo `cartillaIAG:`.

## Estructura del libro (de la guía)
Portada · 0 Cómo usar esta cartilla · 1 Qué es la IAG y qué no es · 2 Qué dice la evidencia · 3 Planear con IAG · 4 Mapa de estrategias didácticas · 5 Crear recursos educativos con IAG · 6 Evaluar cuando hay IAG · 7 Ética, datos y normativa · 8 Cierre: verificación y glosario · Banco de 12 cápsulas · Anexo A Herramientas por función · Anexo B Referencias.

## Archivos y responsables (no editar archivos de otro sin avisar)
| Archivo | Responsable | Qué contiene |
|---|---|---|
| `index.html` | Claude | Esqueleto, portada, todas las páginas (`<article class="pagina">`), placeholders de componentes |
| `css/libro.css` | Claude | Tokens, tipografía, chrome del libro (barra, índice, lomo, paginación, transición) |
| `js/libro.js` | Claude | Navegación por hash, índice, progreso de lectura, teclado/gestos, tema claro/oscuro |
| `css/interactivos.css`, `js/interactivos.js` | Codex (Optic) | Componentes interactivos (ver contrato) |
| `css/componentes.css`, `assets/iconos/*.svg` | Antigravity (Magneto) | Recuadros, fichas de cápsula, tablas, glosario, íconos |
| `css/impresion.css` | Antigravity (Magneto) | Hoja de impresión (libro completo, ficha suelta, lista imprimible) |

Orden de carga en `index.html`: `libro.css`, `componentes.css`, `interactivos.css`, `impresion.css` (media print); `libro.js`, `interactivos.js` (ambos `defer`).

## Contrato de marcado

### Página
```html
<article class="pagina" id="s3" data-seccion="3" data-titulo="Planear con IAG"
         data-pregunta="¿Debo usarla en esta actividad, y para qué?" data-tipo="seccion|capsula|anexo|portada">
  <header class="pagina__cabecera">
    <p class="pagina__rotulo">Sección 3</p>
    <h1 class="pagina__titulo">Planear con IAG</h1>
    <p class="pagina__pregunta">¿Debo usarla en esta actividad, y para qué?</p>
  </header>
  <div class="pagina__cuerpo"> … </div>
</article>
```
`libro.js` muestra una página a la vez (hash `#s3`, `#c07`, `#anexo-a`), emite en `document` el evento `cartilla:pagina` con `detail = { id, indice }` al cambiar de página, y añade la clase `es-activa` a la página visible.

### Recuadros transversales (Antigravity)
```html
<aside class="recuadro recuadro--clase">  <h3 class="recuadro__titulo">Para su clase</h3> … </aside>
<aside class="recuadro recuadro--etico">  <h3 class="recuadro__titulo">Recuadro ético</h3> … </aside>
<aside class="recuadro recuadro--probar"> <h3 class="recuadro__titulo">Puede probarlo en…</h3> … </aside>
<aside class="recuadro recuadro--conectividad"> <h3 class="recuadro__titulo">Si tiene baja conectividad</h3> … </aside>
```
Otros: `.tabla` (envolver en `.tabla-contenedor` con scroll horizontal), `.glosario` (`<dl>`), `.referencias` (`<ol>`), `.recurso-practico` (marco del recurso práctico de cada sección).

### Ficha de cápsula (Antigravity)
```html
<article class="pagina" id="c01" data-tipo="capsula" data-escenario="estudiante|aula|docente" …>
  <div class="ficha">
    <section class="ficha__bloque" data-bloque="para-que">Para qué sirve</section>
    <section class="ficha__bloque" data-bloque="antes">Antes de empezar</section>
    <section class="ficha__bloque" data-bloque="pasos"><ol class="ficha__pasos">…</ol></section>
    <section class="ficha__bloque" data-bloque="instruccion"><pre class="ficha__prompt">…</pre></section>
    <section class="ficha__bloque" data-bloque="variante">Variante por área disciplinar</section>
    <aside class="recuadro recuadro--etico">Riesgos y cómo mitigarlos</aside>
    <aside class="recuadro recuadro--probar">…</aside>
    <aside class="recuadro recuadro--conectividad">…</aside>
  </div>
</article>
```
Escenarios: `estudiante` = Estudiante aprende, `aula` = Aula colabora, `docente` = Docente diseña (cada uno con un tono distinguible además del color: ícono + rótulo).

### Componentes interactivos (Codex)
Se montan en contenedores vacíos o con contenido de respaldo (si JS falla, debe verse algo útil):
- `<div data-componente="autodiagnostico">`: 6 preguntas → ruta inicial / intermedia / avanzada (niveles UNESCO Adquirir / Profundizar / Crear) con enlaces a las páginas sugeridas. Preguntas como placeholder `pendiente`.
- `<ul data-componente="checklist" data-clave="s5-calidad">` con `<li>` de texto: casillas persistentes + contador + botón "Imprimir lista" + "Reiniciar".
- `<form data-componente="plantilla-planeacion">`: resultado, actividad, modo de uso, nivel de uso permitido (1–5), evidencia; guardar en local, imprimir en una hoja, copiar como texto.
- `<div data-componente="escala-niveles">`: los 5 niveles de uso de IA en evaluación, seleccionables, con ejemplo por nivel (placeholder).
- `<div data-componente="selector-estrategias">`: filtra las 12 cápsulas por escenario y por propósito, enlaza a `#c01`…`#c12`.
- `<div data-componente="tarjetas-volteo">`: "lo que hace bien / dónde falla" en tarjetas que se voltean (accesibles con teclado).
- `<pre class="ficha__prompt">`: botón "Copiar instrucción" añadido automáticamente.
- Cualquier interacción guarda en `localStorage` con prefijo `cartillaIAG:`.

## Qué queda por definir (fase 2)
Nombre definitivo de la cartilla; textos finales; validación institucional de tonos de día; exportación PDF con marcadores.

---

# Cambio de rumbo (2026-12-02): LIBRO con paso de hoja llamativo

Decisión del usuario: **la cartilla debe sentirse como un libro**, con una animación de paso de hoja vistosa. **No se desarrolla contenido**: el contenido lo hace otro equipo. `index.html` (generado con `docs/generar_index.py`) trae solo la estructura: tapa, página de Contenido, las páginas de cada sección según la guía (s1, s3, s5, s6 y s7 tienen 2 páginas: `s1` y `s1-2`), banco de cápsulas, c01–c12 y anexos. Son 30 páginas. Cada cuerpo vacío lleva `<p class="pagina__vacia">Contenido en elaboración</p>`. La versión anterior con borrador quedó en `docs/index-v1-con-borrador.html.bak` (no se usa).

Los componentes interactivos (`interactivos.*`) y los recuadros y fichas (`componentes.css`) se conservan como **librería** para el equipo de contenido, pero no se montan en las páginas.

## Decisiones de diseño del libro
- **Escritorio (≥ 1100 px)**: libro abierto a **doble página** (pliego). Izquierda = página par, derecha = impar, con lomo central y sombra de canal (gutter). **Móvil/tableta vertical**: una sola página; la hoja también se voltea desde el borde derecho.
- **Páginas de proporción fija** (tamaño carta, 8.5 × 11 ≈ 0.773). El libro escala al alto disponible. Si el contenido de una página no cabe, la página hace scroll interno: es un respaldo y el equipo de contenido debe diseñar para que quepa.
- **Paso de hoja**: hoja 3D que gira sobre el lomo, con cara y dorso reales (la página siguiente está impresa en el dorso), una curvatura simulada (gradientes de brillo y sombra que se mueven con el ángulo), una sombra proyectada sobre la página de abajo y la pila de cantos que crece o decrece. Duración de 0.9 a 1.1 s con curva suave. Debe ser **llamativo**: es la firma de la pieza.
- **Formas de pasar**: arrastrar la esquina con el ratón o el dedo (la hoja sigue al puntero y al soltar termina o regresa), clic en los márgenes o esquinas, flechas del teclado, botones anterior/siguiente e índice (al saltar varias páginas se hace un volteo rápido en abanico de 3 o 4 hojas, no 20).
- **Tapa dura**: la portada es la tapa del libro cerrado sobre la mesa. Al «Abrir la cartilla», la tapa gira sobre el lomo y aparece el primer pliego. Desde la barra («Cerrar el libro») se cierra con la animación inversa.
- `prefers-reduced-motion`: sin volteo 3D; transición de opacidad breve.
- Accesibilidad: las caras ocultas llevan `inert`/`aria-hidden`; el foco va al título de la página nueva; los anuncios por `aria-live` se mantienen.
- Marca: la regla «sin sombras» aplica a la interfaz. Las sombras y brillos **del volteo y del objeto libro** se permiten porque son parte de la ilusión física; se mantienen sutiles, en tinta/noche, sin colores ajenos.

## Responsables (nuevo reparto)
| Archivo | Responsable | Qué |
|---|---|---|
| `js/libro.js` | **Codex (Optic)**, toma el archivo | Motor del libro: arma hojas desde `#paginas > .pagina`, pliegos, volteo, arrastre, tapa que abre y cierra, hash, índice, progreso, tema, imprimir |
| `css/volteo.css` | Codex (Optic) | Geometría 3D, transformaciones, animaciones, sombras y brillos dinámicos del volteo |
| `css/libro-fisico.css` | **Antigravity (Magneto)** | Material: mesa (fondo), tapa dura (cara, grosor, lomo con las 4 piezas), papel, márgenes, cornisas, folios (número de página), canal del lomo, cantos de la pila, página de Contenido (`.tdc`), `.pagina__vacia`, banco de cápsulas, tema oscuro |
| `css/impresion.css`, `css/componentes.css` | Antigravity (Magneto) | Adaptar la impresión al nuevo DOM (una página por hoja carta) |
| `index.html`, `css/libro.css`, `docs/*` | Claude (Crank) | Estructura, tokens, barra, índice lateral, coordinación |

**Contrato que se conserva en `js/libro.js`**: ids y hash (`#portada`, `#contenido-indice`, `#s1`, `#s1-2`, `#c01`, …); eventos `cartilla:pagina` `{id, indice, total}` y `cartilla:ruta`; claves de `localStorage` (`cartillaIAG:vistos`, `ultima`, `tema`, `ruta`); clases `es-activa` en la página visible (y en las dos del pliego), `body.imprimiendo-pagina` + `.pagina.se-imprime`; rellenar `.tdc__p[data-pagina-de]` con el número de página. Las páginas se numeran desde la de Contenido (= 1).

**Coordinación Codex ↔ Antigravity**: Codex define primero las clases del DOM que genera el motor (hoja, cara, dorso, pliego, pila, tapa abierta o cerrada) y se las manda a Magneto con copia a Crank, **antes** de pulir la animación. Magneto no escribe transformaciones 3D y Codex no define colores ni texturas.

## Actualización (2026-12-02, tarde)
- Por decisión del usuario, **Claude (Crank) toma `js/libro.js` y `css/volteo.css`** (antes de Codex/Optic). Respaldo de la última versión de Optic en `docs/respaldo/`.
- Paso de hoja: se eliminó la lámina raster (no reproducía textura ni emblemas y producía un salto al cambiar a la página real); las tiras usan copias del DOM (22 en pliego doble, 14 en una página). Curva de tiempo monótona con velocidad final cero: el último cuadro animado queda registrado con la página real (medido: < 0,3 px).
- Zoom: `js/zoom.js` + `css/zoom.css` (Claude). Propiedades CSS `scale`/`translate` sobre `#paginas`; `body.zoom-activo`; evento `cartilla:zoom`.
- Sin scroll: documento y páginas con `overflow: hidden` (con JS).
- Banco de cápsulas vacío; c01–c12 solo «Cápsula NN».

### Rendimiento del volteo (2026-12-03)
- Esquinas: el pliegue gira de verdad (hasta 15°, limitado cerca del lomo y apagado al avanzar); cada copia de tira lleva el contra-giro escrito directamente (nunca una custom property heredada: costaba ~90 ms de recálculo por fotograma).
- Densidad: 32 tiras en escritorio / 20 en móvil. Opacidades de luz cuantizadas (solo se escriben si cambian).
- Medido (1440×765): ~4 ms de JS+estilo por fotograma, montaje del giro ~110–140 ms.
- Magneto: variante ligera de `.volteo__tira .pagina` (sin texturas/sombras), luz/sombra de tira en color plano, sin backdrop-filter en flechas; `contain` en el escritorio. Barra superior sin backdrop-filter.
- Pendiente opcional (propuesta de Optic): superficies completas para los tramos planos y tiras solo en el arco (~12 segmentos), para bajar el montaje.

### Contratapa, márgenes y fluidez (2026-12-07)
- Contratapa `#contratapa` (`.tapa--contratapa`): HTML en docs/generar_index.py (Claude), aspecto en libro-fisico.css (Magneto), estado y animación en libro.js/volteo.css (Optic). Estado `#mesa.libro-cerrado.libro-contratapa`, hash `#contratapa`, evento cartilla:pagina id «contratapa». En el PDF es la última hoja (pdf.css).
- Márgenes de página: `--u` = 1 % del ancho real de la hoja (`--hoja-u` lo publica el motor en #paginas). No usar cqw en el padding de `.pagina`.
- Zoom nítido: `#paginas` pierde `will-change` con `body.zoom-activo` (salvo `.zoom-moviendo` durante el gesto).
- Volteo: reloj virtual en animar() (máx. 25 ms por cuadro), hojas siguiente/anterior precalentadas en reposo, 24 tiras escritorio / 16 móvil.

### Contenido real (2026-12-14)
- `index.html` ya no se genera con `generar_index.py`, sino con `python docs/generar_cartilla.py index.html`, que lee `borrador/*.md` y `borrador/fichas/*.md` y reutiliza la plantilla del libro de `generar_index.py`. Las imágenes, el video y la actividad HTML se copian a `assets/cartilla/`.
- Cada apartado va en una sola página `.pagina--fluida`. `js/paginador.js` la reparte en hojas antes de que arranque `libro.js`, que ahora espera `window.cartillaPaginada`. La medición se hace en una hoja de referencia de 600 px, y la tipografía de `css/contenido.css` está en cqw para que la paginación valga en cualquier pantalla.
- `css/contenido.css` tiene el estilo del contenido y el ajuste de impresión. Después de cambiar el texto: generar el HTML y luego correr `docs/generar-pdf.ps1`.
- La versión anterior del índice está en `docs/respaldo/index.html.antes-contenido` y la de `libro.js` en `docs/respaldo/libro.js.antes-paginador`.
