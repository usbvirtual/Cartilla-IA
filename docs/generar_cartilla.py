# Genera index.html con el CONTENIDO de la cartilla a partir de borrador/*.md.
# Uso (desde la carpeta del proyecto):  python docs/generar_cartilla.py index.html
# Reutiliza la plantilla del libro de docs/generar_index.py (tapa, barra, índice, contratapa).
# Cada apartado se escribe en UNA página fluida; js/paginador.js la reparte en hojas al cargar.
import sys, os, re, html, shutil, glob

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOR = os.path.join(RAIZ, 'borrador')
destino = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'index.html')
e = html.escape

# ---------- recursos: imágenes, video y actividad ----------
ACT = os.path.join(RAIZ, 'assets', 'cartilla')
os.makedirs(os.path.join(ACT, 'recursos'), exist_ok=True)
for f in glob.glob(os.path.join(BOR, 'img', '*.png')):
    shutil.copy2(f, ACT)
for f in ['ejemplo-2-actividad.html']:
    p = os.path.join(BOR, 'recursos', f)
    if os.path.exists(p):
        shutil.copy2(p, os.path.join(ACT, 'recursos'))

# ---------- markdown -> html ----------
def inline(t):
    t = e(t, quote=False)
    t = re.sub(r'\[([^\]]+)\]\(fichas/ficha-(\d+)\.md\)', lambda m: '<a href="#c%02d">%s</a>' % (int(m.group(2)), m.group(1)), t)
    t = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', r'\1', t)
    t = re.sub(r'(?<!href=")(?<!">)(https?://[^\s<)"]+[^\s<).,;"])', r'<a href="\1" target="_blank" rel="noopener">\1</a>', t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    return t

def celda(c, clave):
    c = c.strip()
    if c == '☐':
        return '<input type="checkbox" class="casilla" data-clave="%s" aria-label="Marcar">' % clave
    h = inline(c)
    # Evita cortes en palabras con guion (p. ej. Co-diseñar), números de paso huérfanos y rangos cortos
    partes = re.split(r'(<[^>]+>)', h)
    for k in range(0, len(partes), 2):
        if 'http' not in partes[k]:
            partes[k] = re.sub(r'(?<=[A-Za-zÁÉÍÓÚÜÑáéíóúüñ])-(?=[A-Za-zÁÉÍÓÚÜÑáéíóúüñ])', '&#8209;', partes[k])
    h = ''.join(partes)
    h = re.sub(r'^((?:<[^>]+>)*)(\d+\.)\s+', r'\1\2&nbsp;', h)
    h = re.sub(r'^(\d+)\s+a\s+(\d+)$', r'\1&nbsp;a&nbsp;\2', h)
    return h

contador_tabla = [0]
def tabla(filas, pid):
    contador_tabla[0] += 1
    t = contador_tabla[0]
    sp = lambda r: [c for c in r.strip().strip('|').split('|')]
    cab = sp(filas[0]); cuerpo = [sp(r) for r in filas[2:]]
    if len(cab) == 2 and cab[0].strip() == 'Paso':
        h = '<ol class="ciclo">'
        for r in cuerpo:
            m = re.match(r'^\**\s*(\d+)\.\s*(.+?)\**$', r[0].strip())
            num, tit = (m.group(1), m.group(2)) if m else ('', r[0].strip('* '))
            h += '<li class="ciclo__paso"><span class="ciclo__num">%s</span><p class="ciclo__titulo">%s</p><p class="ciclo__texto">%s</p></li>' % (num, inline(tit), inline(r[1].strip()))
        return h + '</ol>'
    nombres = [c.strip() for c in cab]
    if nombres[:3] == ['N.º', 'Pregunta', 'Puntos']:
        # Autodiagnóstico interactivo: 0 / 1 / 2 por pregunta, total y ruta (js/paginador.js)
        h = '<div class="tabla-contenedor bloque-tabla tabla--autodiagnostico" data-autodiagnostico><table class="tabla"><thead><tr><th scope="col">N.º</th><th scope="col">Pregunta</th><th scope="col">Puntos</th></tr></thead><tbody>'
        for r in cuerpo:
            n = r[0].strip()
            if n.isdigit():
                botones = ''.join('<button type="button" class="punto" data-pregunta="%s" data-valor="%d" aria-pressed="false" aria-label="Pregunta %s: %d %s">%d</button>' % (n, v, n, v, ('no', 'a veces', 'sí')[v], v) for v in range(3))
                h += '<tr><td>%s</td><td>%s</td><td><div class="puntos" role="group" aria-label="Puntos de la pregunta %s">%s</div></td></tr>' % (n, inline(r[1].strip()), n, botones)
            else:
                h += '<tr class="fila-total"><td></td><td><strong>Total</strong> <span class="autodiagnostico__estado" data-estado aria-live="polite">Responda las seis preguntas.</span></td><td><strong><output data-total>0</output> / 12</strong></td></tr>'
        rapida = ('<div class="ruta-rapida" data-ruta-rapida>'
                  '<p class="ruta-rapida__titulo">Su ruta sugerida</p>'
                  '<ol class="ruta-rapida__niveles">'
                  '<li data-min="0" data-max="4" data-inicio="s1"><span class="ruta-rapida__nombre">Inicial</span><span class="ruta-rapida__rango">0 a 4 · Apartados 1 y 2</span></li>'
                  '<li data-min="5" data-max="8" data-inicio="s3"><span class="ruta-rapida__nombre">Intermedia</span><span class="ruta-rapida__rango">5 a 8 · Apartados 3 y 4</span></li>'
                  '<li data-min="9" data-max="12" data-inicio="s6"><span class="ruta-rapida__nombre">Avanzada</span><span class="ruta-rapida__rango">9 a 12 · Apartados 6 y 7</span></li>'
                  '</ol>'
                  '<p class="ruta-rapida__acciones"><a class="rutas__ir" data-ir hidden href="#s1">Empezar aquí →</a>'
                  '<button type="button" class="boton-reiniciar" data-reiniciar>Borrar respuestas</button></p></div>')
        return h + '</tbody></table>' + rapida + '</div>'
    if nombres[:2] == ['Puntaje', 'Ruta (nivel UNESCO)']:
        h = '<div class="tabla-contenedor bloque-tabla tabla--rutas" data-rutas><table class="tabla"><thead><tr>' + ''.join('<th scope="col">%s</th>' % inline(c) for c in nombres) + '</tr></thead><tbody>'
        for r in cuerpo:
            m = re.match(r'(\d+)\s*a\s*(\d+)', r[0].strip())
            ini = re.findall(r'\d+', r[2])
            empiece = re.sub(r'\b(\d)\b', r'<a href="#s\1">\1</a>', inline(r[2].strip()))
            rango = re.sub(r'^(\d+)\s+a\s+(\d+)$', r'\1&nbsp;a&nbsp;\2', inline(r[0].strip()))
            h += '<tr data-min="%s" data-max="%s" data-inicio="s%s"><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (m.group(1), m.group(2), ini[0] if ini else '1', rango, inline(r[1].strip()), empiece, inline(r[3].strip()))
        return h + '</tbody></table><p class="rutas__resultado" data-resultado hidden></p></div>'
    verif = any('☐' in c for r in cuerpo for c in r)
    h = '<div class="tabla-contenedor bloque-tabla%s"><table class="tabla"><thead><tr>' + ''.join('<th scope="col">%s</th>' % inline(c.strip()) for c in cab) + '</tr></thead><tbody>'
    h = h % (' tabla--verificacion' if verif else '')
    for i, r in enumerate(cuerpo):
        h += '<tr>' + ''.join('<td>%s</td>' % celda(c, '%s-t%d-f%d-c%d' % (pid, t, i, j)) for j, c in enumerate(r)) + '</tr>'
    return h + '</tbody></table></div>'

TIPOS = [('Para su clase', 'recuadro--clase'), ('Recuadro ético', 'recuadro--etico'),
         ('Puede probarlo en', 'recuadro--probar'), ('Pendiente', 'recuadro--pendiente'),
         ('Declaración de uso de IA', 'recuadro--declaracion'), ('Los recuadros de la cartilla', 'recuadro--guia')]

def recuadro(lineas):
    texto = ' '.join(l.strip() for l in lineas if l.strip())
    m = re.match(r'\*\*(.+?)\*\*\s*(.*)', texto)
    if m:
        titulo, resto = m.group(1).rstrip('.:'), m.group(2)
        if titulo.startswith('Así quedaría'):
            return None
        if titulo.startswith('Así podría verse'):
            return '<p class="rotulo-resultado">%s</p>' % e(titulo + ':')
        if titulo.startswith('Pendiente'):
            return ''  # notas de trabajo: no se publican
        for clave, cls in TIPOS:
            if titulo.startswith(clave):
                return '<aside class="recuadro %s"><h3 class="recuadro__titulo">%s</h3><p>%s</p></aside>' % (cls, e(titulo), inline(resto))
    # bloque sin rótulo: instrucción para copiar
    return '<div class="bloque-prompt"><pre class="ficha__prompt">%s</pre></div>' % e(texto)

DATOS = {'Condiciones': 'condiciones', 'Tiempo': 'tiempo', 'Nivel de uso de IA': 'nivel'}
FRASES_CLAVE = ('La intención pedagógica decide el uso de la IA', 'Planear con IA no consiste',
                'La verificación es la parte del trabajo', 'La tabla es orientadora')

def mayuscula(s):
    # primera letra visible en mayúscula (sin tocar marcas de formato iniciales)
    m = re.match(r'^([*_«"(¿¡\s]*)([a-záéíóúñ])', s)
    return s if not m else s[:m.end(1)] + m.group(2).upper() + s[m.end(2):]

def lista(items):
    rot = [re.match(r'^\*\*(.+?)[.:]\*\*\s*(.*)$', x) or re.match(r'^\*\*(.+?)\*\*[.:]\s*(.*)$', x) for x in items]
    if all(rot) and len(items) >= 2:
        if all(m.group(1) in DATOS for m in rot):
            return '<ul class="datos-ficha">' + ''.join('<li class="dato" data-dato="%s"><span class="dato__rotulo">%s</span><span class="dato__valor">%s</span></li>' % (DATOS[m.group(1)], e(m.group(1)), inline(mayuscula(m.group(2)))) for m in rot) + '</ul>'
        largo = sum(len(m.group(2)) for m in rot) / len(rot) > 150
        cls = 'tarjetas tarjetas--lista' if largo else 'tarjetas'
        return '<div class="%s" data-n="%d">' % (cls, len(items)) + ''.join('<div class="tarjeta" data-i="%d"><p class="tarjeta__titulo">%s</p><p class="tarjeta__texto">%s</p></div>' % (k % 4 + 1, inline(m.group(1)), inline(mayuscula(m.group(2)))) for k, m in enumerate(rot)) + '</div>'
    return '<ul class="bloque-lista">' + ''.join('<li>%s</li>' % inline(x) for x in items) + '</ul>'

def convertir(md, pid):
    """Devuelve (cabecera, bloques html)."""
    lineas = md.replace('\r', '').split('\n')
    cab = {}
    bloques = []
    i = 0
    rotulo_prompt = False
    while i < len(lineas):
        l = lineas[i]
        if not l.strip():
            i += 1; continue
        if l.startswith('# ') and 'titulo' not in cab:
            cab['titulo'] = l[2:].strip(); i += 1; continue
        if re.match(r'^\*[^*].*\*$', l.strip()) and 'pregunta' not in cab and not bloques:
            cab['pregunta'] = l.strip()[1:-1]; i += 1; continue
        if l.startswith('|'):
            filas = []
            while i < len(lineas) and lineas[i].startswith('|'):
                filas.append(lineas[i]); i += 1
            bloques.append(tabla(filas, pid)); continue
        if l.startswith('>'):
            parte = []
            while i < len(lineas) and lineas[i].startswith('>'):
                parte.append(re.sub(r'^>\s?', '', lineas[i])); i += 1
            # «Así quedaría el prompt:» va en su propio bloque y el prompt en el siguiente
            primera = ' '.join(parte).strip()
            if primera.startswith('**Así quedaría'):
                bloques.append('<p class="rotulo-prompt">Así quedaría el prompt:</p>')
                resto = re.sub(r'^\*\*Así quedaría el prompt:\*\*\s*', '', primera)
                if resto:
                    bloques.append('<div class="bloque-prompt"><pre class="ficha__prompt">%s</pre></div>' % e(resto))
                continue
            r = recuadro(parte)
            if r: bloques.append(r)
            continue
        m = re.match(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)', l)
        if m:
            alt, ruta, pie = m.group(1), m.group(2), m.group(3) or m.group(1)
            nombre = os.path.basename(ruta)
            media = '<img src="assets/cartilla/%s" alt="%s" loading="lazy">' % (nombre, e(alt))
            extra = ''
            if nombre == 'ejemplo-2-actividad-html.png':
                extra = '<a class="boton boton--recurso" href="assets/cartilla/recursos/ejemplo-2-actividad.html" target="_blank" rel="noopener">Abrir la actividad interactiva</a>'
            ampliar = ('<button type="button" class="ampliar-figura" aria-label="Ampliar imagen: %s"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>Ampliar imagen</button>' % e(alt))
            bloques.append('<figure class="figura">%s%s<figcaption>%s</figcaption>%s</figure>' % (media, ampliar, inline(pie), extra))
            i += 1; continue
        m = re.match(r'^(#{2,3})\s+(.*)', l)
        if m:
            n = len(m.group(1))
            bloques.append('<h%d>%s</h%d>' % (n, inline(m.group(2)), n)); i += 1; continue
        if re.match(r'^\s*[-*]\s+', l):
            items = []
            while i < len(lineas) and re.match(r'^\s*[-*]\s+', lineas[i]):
                items.append(re.sub(r'^\s*[-*]\s+', '', lineas[i])); i += 1
            bloques.append(lista(items)); continue
        if re.match(r'^\s*\d+\.\s+', l):
            items = []
            while i < len(lineas) and re.match(r'^\s*\d+\.\s+', lineas[i]):
                items.append(re.sub(r'^\s*\d+\.\s+', '', lineas[i])); i += 1
            bloques.append('<ol class="pasos">' + ''.join('<li><span class="pasos__num">%d</span><span class="pasos__texto">%s</span></li>' % (k, inline(x)) for k, x in enumerate(items, 1)) + '</ol>'); continue
        if re.match(r'^\*[^*].*\*$', l.strip()):
            bloques.append('<p class="subtitulo-ficha">%s</p>' % inline(l.strip()[1:-1])); i += 1; continue
        par = [l]; i += 1
        while i < len(lineas) and lineas[i].strip() and not re.match(r'^(#|>|\||!\[|\s*[-*]\s|\s*\d+\.\s)', lineas[i]):
            par.append(lineas[i]); i += 1
        texto = ' '.join(x.strip() for x in par)
        cls = ''
        if texto.startswith('**Objetivo.**'):
            cls = ' class="objetivo"'
        elif texto.startswith('**En la práctica'):
            cls = ' class="en-practica"'
        elif texto.rstrip().endswith(':') and len(texto) < 260:
            cls = ' class="antesala"'
        elif any(texto.startswith(f) for f in FRASES_CLAVE):
            cls = ' class="frase-clave"'
        elif re.match(r'^[A-ZÁÉÍÓÚ][^()]{1,160}\((\d{4}|s\. f\.)[^)]{0,30}\)\.', texto) and pid == 'anexo-b':
            cls = ' class="referencia"'
        bloques.append('<p%s>%s</p>' % (cls, inline(texto)))
    return cab, bloques

def leer(nombre):
    p = os.path.join(BOR, nombre)
    return open(p, encoding='utf-8').read() if os.path.exists(p) else None

ESCENARIOS = {'estudiante': 'El estudiante aprende', 'aula': 'El aula colabora', 'docente': 'El docente diseña'}

def pagina(pid, tipo, rotulo, cab, bloques, extra_attr='', numero='', escenario=''):
    titulo = cab.get('titulo', '')
    titulo = re.sub(r'^\d+\.\s+', '', titulo)
    titulo = re.sub(r'^(Anexo [AB])\.\s+', '', titulo)
    preg = cab.get('pregunta', '')
    preg_html = '<p class="pagina__pregunta">%s</p>' % e(preg) if preg else ''
    rot = '<p class="pagina__rotulo">%s</p>' % e(rotulo) if rotulo else ''
    if numero:
        rot = '<span class="pagina__numero" aria-hidden="true">%s</span>' % e(numero) + rot
    if escenario:
        preg_html = '<span class="etiqueta-escenario" data-escenario="%s">%s</span>' % (escenario, ESCENARIOS[escenario]) + re.sub(r'Escenario:\s*El [^·]+·\s*', '', preg_html)
    return f'''
      <article class="pagina pagina--fluida" id="{pid}" data-tipo="{tipo}" data-titulo="{e(titulo)}" aria-labelledby="{pid}-t"{extra_attr}>
        <header class="pagina__cabecera">{rot}<h1 class="pagina__titulo" id="{pid}-t">{e(titulo)}</h1>{preg_html}</header>
        <div class="pagina__cuerpo contenido">{''.join(bloques)}</div>
      </article>'''

ESTRUCTURA = [(f's{n}', f'seccion-{n}.md', f'Apartado {n}') for n in range(9)]
ANEXOS = [('anexo-a', 'anexo-a.md', 'Anexo A'), ('anexo-b', 'anexo-b.md', 'Anexo B')]

paginas = []
toc = []
for sid, archivo, rotulo in ESTRUCTURA:
    cab, bl = convertir(leer(archivo), sid)
    paginas.append(pagina(sid, 'seccion', rotulo, cab, bl, f' data-seccion="{sid[1:]}"', numero=sid[1:]))
    toc.append((sid, sid[1:], re.sub(r'^\d+\.\s+', '', cab['titulo'])))

# Banco de fichas
cab, bl = convertir(leer('banco-fichas.md'), 'capsulas')
bl = [b for b in bl if 'recuadro--pendiente' not in b]
# la tabla del banco enlaza a cada ficha
bl = [re.sub(r'<tr><td>(\d+)</td><td>([^<]+)</td>', lambda m: '<tr><td>%s</td><td><a href="#c%02d">%s</a></td>' % (m.group(1), int(m.group(1)), m.group(2)), b) for b in bl]
paginas.append(pagina('capsulas', 'capsula', 'Banco de fichas', cab, bl))
toc.append(('capsulas', 'F', cab['titulo']))
for n in range(1, 13):
    md = leer(os.path.join('fichas', 'ficha-%02d.md' % n))
    if not md:
        continue
    md = re.sub(r'^##\s+Ficha\s+\d+\.\s+', '# ', md.lstrip(), count=1)
    cab, bl = convertir(md, 'c%02d' % n)
    # «Puede probarlo en…» y «Recuadro ético» van lado a lado al cierre de la ficha
    for k in range(len(bl) - 1):
        if 'recuadro--probar' in bl[k] and 'recuadro--etico' in bl[k + 1]:
            bl[k:k + 2] = ['<div class="recuadros-par">' + bl[k] + bl[k + 1] + '</div>']
            break
    esc = ''
    if True:
        mm = re.search(r'Escenario:\s*(El [^·<]+)', cab.get('pregunta', '') + (bl[0] if bl else ''))
        if mm:
            esc = {'El estudiante aprende': 'estudiante', 'El aula colabora': 'aula', 'El docente diseña': 'docente'}.get(mm.group(1).strip(), '')
    paginas.append(pagina('c%02d' % n, 'capsula', 'Ficha %02d' % n, cab, bl, f' data-escenario="{esc}"', numero='%02d' % n, escenario=esc))
for aid, archivo, rotulo in ANEXOS:
    cab, bl = convertir(leer(archivo), aid)
    paginas.append(pagina(aid, 'anexo', rotulo, cab, bl))
    toc.append((aid, rotulo[-1], re.sub(r'^Anexo [AB]\.\s+', '', cab['titulo'])))

filas = ''.join(f'<li><a href="#{i}"><span class="tdc__n">{n}</span><span class="tdc__t">{e(t)}</span><span class="tdc__p" data-pagina-de="{i}"></span></a></li>' for i, n, t in toc)
paginas.insert(0, f'''
      <article class="pagina pagina--indice" id="contenido-indice" data-tipo="indice" data-titulo="Contenido" aria-labelledby="contenido-indice-t">
        <header class="pagina__cabecera"><h1 class="pagina__titulo" id="contenido-indice-t">Contenido</h1></header>
        <div class="pagina__cuerpo"><ol class="tdc">{filas}</ol></div>
      </article>''')

# ---------- plantilla del libro (de generar_index.py) ----------
plantilla = open(os.path.join(RAIZ, 'docs', 'generar_index.py'), encoding='utf-8').read()
plantilla = plantilla[plantilla.index('TITULO = '):plantilla.index('open(destino')]
ambito = {'paginas': paginas, 'e': e}
exec(plantilla, ambito)
doc = ambito['doc']
doc = doc.replace('<link rel="stylesheet" href="css/zoom.css">',
                  '<link rel="stylesheet" href="css/zoom.css">\n  <link rel="stylesheet" href="css/contenido.css">\n  <link rel="stylesheet" href="css/contenido-visual.css">\n  <link rel="stylesheet" href="css/lectura.css">')
doc = doc.replace('<script src="js/libro.js" defer></script>',
                  '<script src="js/paginador.js" defer></script>\n  <script src="js/libro.js" defer></script>')
doc = doc.replace('<script src="js/zoom.js" defer></script>',
                  '<script src="js/zoom.js" defer></script>\n  <script src="js/lectura.js" defer></script>')
open(destino, 'w', encoding='utf-8').write(doc)
print('ok:', len(paginas), 'páginas fuente ->', destino)
