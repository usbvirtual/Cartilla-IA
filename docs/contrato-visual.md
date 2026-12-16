# Contrato visual del contenido (2026-12-15)

Objetivo del usuario: que la cartilla se vea **más visual, menos saturada de texto** y que **respete el tamaño de la hoja** (carta, 8,5 × 11). Nada puede salirse de la hoja ni quedar cortado.

## Regla de oro para el CSS
Todo tamaño dentro de `.pagina__cuerpo.contenido` va en **em** (relativo al cuerpo) o **cqw** (relativo a la hoja). **Nunca px fijos ni rem** para tamaños de letra, márgenes o rellenos (salvo bordes de 1–2 px). Así `js/paginador.js` puede repartir el texto en hojas de cualquier pantalla. Nada de `position: fixed`, ni alturas fijas, ni animaciones que cambien el tamaño. Marca CEA (skill cea-branding): tinta #183a43, papel #fafbf7, tonos de día naranja #d95f06, azul #06538c, turquesa #0b7d90, violeta #7444e6; lavanda #eeebf8, menta #e8f2e9; sin sombras; radio 14 px ≈ 0.9em; tema oscuro con `body[data-tema="oscuro"]`.

## Marcado que genera docs/generar_cartilla.py (Claude)
- Cabecera de apartado: `<header class="pagina__cabecera">` con `<span class="pagina__numero" aria-hidden="true">3</span>` antes del rótulo (solo en apartados 0–8 y fichas). Las fichas llevan además `<span class="etiqueta-escenario" data-escenario="docente|aula|estudiante">El docente diseña</span>`.
- Objetivo: `<p class="objetivo">` (ya existe).
- Tarjetas (listas cuyos elementos empiezan con **Rótulo.**): 
  `<div class="tarjetas" data-n="4"><div class="tarjeta"><p class="tarjeta__titulo">Describir</p><p class="tarjeta__texto">…</p></div>…</div>` (rejilla de 2 columnas; 3 columnas si data-n="3"; 1 columna si los textos son largos: clase `tarjetas--lista`).
- Ciclo (tabla de 2 columnas cuya primera cabecera es «Paso»): `<ol class="ciclo"><li class="ciclo__paso"><span class="ciclo__num">1</span><p class="ciclo__titulo">Describir</p><p class="ciclo__texto">…</p></li>…</ol>` (4 pasos en fila o 2×2).
- Pasos numerados (listas 1., 2., …): `<ol class="pasos"><li><span class="pasos__num">1</span><span class="pasos__texto">…</span></li>…</ol>` (línea de tiempo vertical con círculos numerados).
- Datos de ficha («Antes de empezar»): `<ul class="datos-ficha"><li class="dato" data-dato="condiciones|tiempo|nivel"><span class="dato__rotulo">Tiempo</span><span class="dato__valor">25 minutos.</span></li>…</ul>` (tres bloques con ícono SVG en línea vía CSS mask o ::before).
- Tablas de verificación (con casillas): `<div class="tabla-contenedor bloque-tabla tabla--verificacion">`.
- Frase clave: `<p class="frase-clave">` (oraciones que contienen «la intención pedagógica decide el uso de la IAG» o que cierran un apartado). Estilo de cita destacada, sin comillas tipográficas grandes que ocupen mucho alto.
- Ya existen: `.recuadro--clase|etico|probar|declaracion|pendiente`, `.bloque-prompt > pre.ficha__prompt`, `.rotulo-prompt`, `.rotulo-resultado`, `.figura`, `.tabla`, `.referencia`.

## Reparto
| Archivo | Quién |
|---|---|
| `docs/generar_cartilla.py`, `js/paginador.js`, `css/contenido.css` (tipografía base y aire) | Claude |
| `css/contenido-visual.css` (nuevo: todas las piezas de arriba) | Antigravity |
| `docs/revisar_paginas.py` y `docs/revision-visual/` (capturas de todos los pliegos y hojas de contacto) | Codex |
