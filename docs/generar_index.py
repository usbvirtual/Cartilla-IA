# index.html v2: solo estructura del libro (sin contenido). Páginas según la guía v2.
import sys, html
destino = sys.argv[1]
e = html.escape

# (id, rótulo, título, pregunta, número de páginas, tipo)
ESTRUCTURA = [
  ("s0", "Sección 0", "Cómo usar esta cartilla", "¿Por dónde empiezo según mi nivel?", 1),
  ("s1", "Sección 1", "Qué es la IA y qué no es", "¿Qué puede hacer y qué no?", 2),
  ("s2", "Sección 2", "Qué dice la evidencia", "¿Cuándo ayuda y cuándo perjudica el aprendizaje?", 1),
  ("s3", "Sección 3", "Planear con IA", "¿Debo usarla en esta actividad, y para qué?", 2),
  ("s4", "Sección 4", "Mapa de estrategias didácticas", "¿Qué estrategia elijo para mi propósito?", 1),
  ("s5", "Sección 5", "Crear recursos educativos con IA", "¿Cómo produzco materiales de calidad?", 2),
  ("s6", "Sección 6", "Evaluar cuando hay IA", "¿Cómo evalúo si mis estudiantes la usan?", 2),
  ("s7", "Sección 7", "Ética, datos y normativa", "¿Qué riesgos debo gestionar?", 2),
  ("s8", "Sección 8", "Cierre: verificación y glosario", "¿Mi diseño está listo?", 1),
]
CAPSULAS = [
  ("Tutor socrático", "estudiante"), ("Abogado del diablo", "aula"),
  ("Análisis crítico de una respuesta generada", "aula"), ("Simulación de caso o de rol", "estudiante"),
  ("Aprendizaje basado en problemas con IA", "aula"), ("Escritura con trazabilidad", "estudiante"),
  ("Investigación profunda guiada", "docente"), ("Recursos a partir de fuentes propias", "docente"),
  ("Diagramas y organizadores visuales", "docente"), ("Adaptación accesible de materiales", "docente"),
  ("Retroalimentación formativa asistida", "docente"), ("Diseño de rúbricas y criterios", "docente"),
]
ESC = {"estudiante": "Estudiante aprende", "aula": "Aula colabora", "docente": "Docente diseña"}
ANEXOS = [("anexo-a", "Anexo A", "Herramientas por función", "¿Dónde puedo probarlo?"),
          ("anexo-b", "Anexo B", "Referencias", "¿En qué se sustenta?")]

VACIO = '<div class="pagina__cuerpo"><p class="pagina__vacia">Contenido en elaboración</p></div>'

def cabecera(pid, rotulo, titulo, pregunta, extra=""):
    return f'''<header class="pagina__cabecera">
          <p class="pagina__rotulo">{e(rotulo)}{extra}</p>
          <h1 class="pagina__titulo" id="{pid}-t">{e(titulo)}</h1>
          <p class="pagina__pregunta">{e(pregunta)}</p>
        </header>'''

paginas = []

# Índice (página de navegación, sin contenido)
filas = ""
for sid, rot, tit, preg, n in ESTRUCTURA:
    filas += f'<li><a href="#{sid}"><span class="tdc__n">{sid[1:]}</span><span class="tdc__t">{e(tit)}</span><span class="tdc__p" data-pagina-de="{sid}"></span></a></li>'
filas += '<li><a href="#capsulas"><span class="tdc__n">C</span><span class="tdc__t">Banco de cápsulas</span><span class="tdc__p" data-pagina-de="capsulas"></span></a></li>'
for aid, rot, tit, preg in ANEXOS:
    filas += f'<li><a href="#{aid}"><span class="tdc__n">{rot[-1]}</span><span class="tdc__t">{e(tit)}</span><span class="tdc__p" data-pagina-de="{aid}"></span></a></li>'
paginas.append(f'''
      <article class="pagina pagina--indice" id="contenido-indice" data-tipo="indice" data-titulo="Contenido" aria-labelledby="contenido-indice-t">
        <header class="pagina__cabecera"><h1 class="pagina__titulo" id="contenido-indice-t">Contenido</h1></header>
        <div class="pagina__cuerpo"><ol class="tdc">{filas}</ol></div>
      </article>''')

for sid, rot, tit, preg, n in ESTRUCTURA:
    for k in range(1, n + 1):
        pid = sid if k == 1 else f"{sid}-{k}"
        if k == 1:
            paginas.append(f'''
      <article class="pagina" id="{pid}" data-tipo="seccion" data-seccion="{sid[1:]}" data-titulo="{e(tit)}" aria-labelledby="{pid}-t">
        {cabecera(pid, rot, tit, preg)}
        {VACIO}
      </article>''')
        else:
            paginas.append(f'''
      <article class="pagina pagina--continua" id="{pid}" data-tipo="seccion" data-seccion="{sid[1:]}" data-continua="{sid}" data-titulo="{e(tit)} ({k})" aria-label="{e(tit)}, página {k}">
        {VACIO}
      </article>''')

banco = "".join(f'<li><a href="#c{i:02d}" data-escenario="{c[1]}"><span class="n">{i:02d}</span><span class="nombre">{e(c[0])}</span><span class="escenario-etiqueta" data-escenario="{c[1]}">{ESC[c[1]]}</span></a></li>' for i, c in enumerate(CAPSULAS, 1))
paginas.append(f'''
      <article class="pagina" id="capsulas" data-tipo="capsula" data-titulo="Banco de cápsulas" aria-labelledby="capsulas-t">
        <header class="pagina__cabecera"><h1 class="pagina__titulo" id="capsulas-t">Banco de cápsulas</h1></header>
        {VACIO}
      </article>''')
for i, (nombre, esc) in enumerate(CAPSULAS, 1):
    cid = f"c{i:02d}"
    paginas.append(f'''
      <article class="pagina" id="{cid}" data-tipo="capsula" data-titulo="Cápsula {i:02d}" aria-labelledby="{cid}-t">
        <header class="pagina__cabecera"><p class="pagina__rotulo">Banco de cápsulas</p><h1 class="pagina__titulo" id="{cid}-t">Cápsula {i:02d}</h1></header>
        {VACIO}
      </article>''')
for aid, rot, tit, preg in ANEXOS:
    paginas.append(f'''
      <article class="pagina" id="{aid}" data-tipo="anexo" data-titulo="{e(tit)}" aria-labelledby="{aid}-t">
        {cabecera(aid, rot, tit, preg)}
        {VACIO}
      </article>''')

TITULO = "Cartilla IA para docentes"
doc = f'''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{TITULO} · CEA USB Cali</title>
  <meta name="description" content="Cartilla interactiva para docentes de educación superior sobre inteligencia artificial generativa. Centro de Innovación Pedagógica y Educación Digital (CEA), USB Cali.">
  <link rel="icon" href="assets/marca/cea-favicon-32.png">
  <script>document.documentElement.className = "js";</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700&family=Source+Sans+3:wght@400;600&display=swap">
  <link rel="stylesheet" href="css/libro.css">
  <link rel="stylesheet" href="css/libro-fisico.css">
  <link rel="stylesheet" href="css/escritorio.css">
  <link rel="stylesheet" href="css/volteo.css">
  <link rel="stylesheet" href="css/componentes.css">
  <link rel="stylesheet" href="css/interactivos.css">
  <link rel="stylesheet" href="css/zoom.css">
  <link rel="stylesheet" href="css/impresion.css" media="print">
  <link rel="stylesheet" href="css/pdf.css" media="print">
  <script src="js/libro.js" defer></script>
  <script src="js/interactivos.js" defer></script>
  <script src="js/zoom.js" defer></script>
</head>
<body data-tema="claro" data-titulo-corto="{TITULO}">
  <a class="saltar" href="#contenido-indice">Ir al contenido</a>

  <div class="mesa" id="mesa">
    <!-- Escritorio decorativo detrás del libro (css/escritorio.css + assets/escritorio/) -->
    <div class="escritorio" aria-hidden="true">
      <div class="escritorio__luz"></div>
      <div class="escritorio__objeto escritorio__objeto--taza"></div>
      <div class="escritorio__objeto escritorio__objeto--lapices"></div>
      <div class="escritorio__objeto escritorio__objeto--planta"></div>
      <div class="escritorio__objeto escritorio__objeto--libreta"></div>
      <div class="escritorio__objeto escritorio__objeto--gafas"></div>
      <div class="escritorio__objeto escritorio__objeto--notas"></div>
    </div>
    <!-- Tapa del libro: se abre como una tapa dura -->
    <section class="tapa" id="portada" aria-labelledby="portada-titulo">
      <div class="tapa__lomo" aria-hidden="true"></div>
      <div class="tapa__interior">
        <div class="tapa__logos">
          <img src="assets/marca/logo-usb-blanco.svg" alt="Universidad de San Buenaventura Cali">
          <span class="separador" aria-hidden="true"></span>
          <img src="assets/marca/cea-horizontal-color-noche.svg" alt="Centro de Innovación Pedagógica y Educación Digital (CEA)">
        </div>
        <div class="tapa__simbolo" aria-hidden="true"><img src="assets/marca/cea-symbol-particles.svg" alt=""></div>
        <div class="tapa__textos">
          <p class="tapa__rotulo">Cartilla para docentes de educación superior</p>
          <h1 class="tapa__titulo" id="portada-titulo">{TITULO}</h1>
        </div>
        <div class="tapa__acciones">
          <a class="boton boton--primario" href="#contenido-indice" id="abrir-libro">Abrir la cartilla</a>
        </div>
      </div>
    </section>

    <!-- Contratapa: la tapa dura trasera. Al pasar de la última página el libro se cierra
         por detrás (js/libro.js). Solo marca institucional: el contenido lo define otro equipo. -->
    <section class="tapa tapa--contratapa" id="contratapa" aria-labelledby="contratapa-titulo">
      <div class="tapa__lomo" aria-hidden="true"></div>
      <div class="tapa__interior">
        <div class="tapa__simbolo tapa__simbolo--contratapa" aria-hidden="true"><img src="assets/marca/cea-symbol-particles.svg" alt=""></div>
        <div class="tapa__textos">
          <p class="tapa__rotulo">Fin de la cartilla</p>
          <h2 class="tapa__titulo tapa__titulo--contratapa" id="contratapa-titulo">{TITULO}</h2>
          <p class="tapa__creditos">Centro de Innovación Pedagógica y Educación Digital (CEA)<br>Universidad de San Buenaventura Cali</p>
        </div>
        <div class="tapa__acciones">
          <a class="boton boton--primario" href="#contenido-indice" id="contratapa-abrir">Volver al índice</a>
          <a class="boton" href="#portada" id="contratapa-tapa">Ir a la tapa</a>
        </div>
        <div class="tapa__logos tapa__logos--contratapa">
          <img src="assets/marca/logo-usb-blanco.svg" alt="Universidad de San Buenaventura Cali">
          <span class="separador" aria-hidden="true"></span>
          <img src="assets/marca/cea-horizontal-color-noche.svg" alt="CEA">
        </div>
      </div>
    </section>

    <!-- Libro abierto -->
    <div class="libro" id="libro">
      <header class="barra">
        <button class="boton boton--icono boton-indice" id="boton-indice" type="button" aria-controls="indice" aria-expanded="false" aria-label="Abrir índice">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
        </button>
        <a class="barra__marca" href="#portada" title="Cerrar el libro y volver a la tapa" aria-label="{TITULO}, cerrar el libro y volver a la tapa">
          <img src="assets/marca/cea-symbol-color.svg" alt="">
          <span class="barra__titulo">{TITULO}</span>
        </a>
        <span class="barra__ubicacion" id="ubicacion"></span>
        <form class="ir-pagina" id="ir-pagina" aria-label="Ir a una página" novalidate>
          <label class="ir-pagina__rotulo" for="ir-pagina-numero">Ir a</label>
          <input class="ir-pagina__campo" id="ir-pagina-numero" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" title="Escriba el número de página y pulse Enter">
          <button class="ir-pagina__boton" type="submit" aria-label="Ir a la página escrita">Ir</button>
        </form>
        <div class="barra__acciones">
          <div class="zoom" role="group" aria-label="Zoom">
            <button class="boton boton--icono" id="zoom-menos" type="button" aria-label="Alejar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>
            </button>
            <button class="zoom__nivel" id="zoom-nivel" type="button">100 %</button>
            <button class="boton boton--icono" id="zoom-mas" type="button" aria-label="Acercar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
          <a class="boton boton--descarga" id="boton-pdf" href="descargas/cartilla-iag-docentes.pdf" download="Cartilla IA para docentes - CEA.pdf" aria-label="Descargar la cartilla en PDF">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>
            <span class="boton__texto">Descargar PDF</span>
          </a>
          <button class="boton boton--icono" id="boton-tema" type="button" aria-pressed="false" aria-label="Cambiar a tema oscuro">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          </button>
        </div>
        <div class="progreso" aria-hidden="true"><div class="progreso__barra" id="progreso-barra"></div></div>
      </header>

      <nav class="indice" id="indice" aria-label="Índice de la cartilla">
        <div class="indice__ruta" id="indice-ruta" hidden></div>
        <p class="solo-lectores" id="progreso-texto"></p>
        <div id="indice-listas"></div>
      </nav>
      <div class="velo" id="velo" aria-hidden="true"></div>

      <main class="escenario" id="contenido">
        <!-- El motor de volteo (js/libro.js) arma las hojas a partir de estas páginas, en orden -->
        <div class="hoja" id="paginas">
{"".join(paginas)}
        </div>
        <nav class="paso" aria-label="Paso de página">
          <a class="paso__enlace paso__enlace--ant" id="paso-ant" rel="prev"><span class="paso__dir">← Anterior</span><span class="paso__titulo"></span></a>
          <a class="paso__enlace paso__enlace--sig" id="paso-sig" rel="next"><span class="paso__dir">Siguiente →</span><span class="paso__titulo"></span></a>
        </nav>
      </main>
    </div>
  </div>

  <p class="solo-lectores" id="anuncio" aria-live="polite"></p>
</body>
</html>
'''
open(destino, "w", encoding="utf8").write(doc)
print("ok, paginas:", len(paginas))
