"""Captura el libro web en tamaño de escritorio y crea hojas de contacto PNG.

Ejecute: python docs/revisar_paginas.py
Dependencias: python -m pip install "Pillow>=10.1" playwright
Usa Chrome o Edge instalado y descarga las fuentes web del libro para la tanda.
"""

from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile
from urllib.parse import quote
from urllib.request import Request, urlopen

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright


RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "docs" / "revision-visual"
VENTANA = (1600, 1000)
COLUMNAS = 3
POR_HOJA = 12
MINIATURA = (480, 300)
MARGEN = 16
ROTULO = 30
OPCIONES_CHROME = [
    "--headless=new",
    "--disable-gpu",
    "--allow-file-access-from-files",
    "--window-size=1600,1000",
    "--force-device-scale-factor=1",
]
PATRON_CAPTURA = re.compile(r"pliego-\d+\.png")
PATRON_CONTACTO = re.compile(r"contacto-\d+\.png")


@dataclass(frozen=True)
class Pagina:
    folio: int
    id: str
    visible: bool


class PaginasDelLibro(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paginas = []

    def handle_starttag(self, tag, attrs):
        if tag != "article":
            return
        datos = dict(attrs)
        clases = (datos.get("class") or "").split()
        folio = datos.get("data-folio") or ""
        ident = datos.get("id")
        if "pagina" in clases and ident and folio.isdecimal():
            self.paginas.append(
                Pagina(int(folio), ident, "volteo__pagina--visible" in clases)
            )


def buscar_navegador():
    """Mantiene las mismas rutas y el mismo orden que generar-pdf.ps1."""
    rutas = (
        ("ProgramFiles", "Google/Chrome/Application/chrome.exe"),
        ("ProgramFiles(x86)", "Google/Chrome/Application/chrome.exe"),
        ("LOCALAPPDATA", "Google/Chrome/Application/chrome.exe"),
        ("ProgramFiles(x86)", "Microsoft/Edge/Application/msedge.exe"),
    )
    for variable, subruta in rutas:
        directorio = os.environ.get(variable)
        if directorio:
            ruta = Path(directorio) / subruta
            if ruta.is_file():
                return ruta
    raise RuntimeError("No se encontró Chrome ni Edge en las rutas de generar-pdf.ps1.")


def leer_paginas(html, url):
    parser = PaginasDelLibro()
    parser.feed(html)
    paginas = parser.paginas
    if [pagina.folio for pagina in paginas] != list(range(1, len(paginas) + 1)) or not paginas:
        raise RuntimeError(f"No se encontraron folios consecutivos tras paginar {url}.")
    if len({pagina.id for pagina in paginas}) != len(paginas):
        raise RuntimeError(f"Se encontraron identificadores de página repetidos en {url}.")
    return paginas


def volcar_dom(navegador, perfil, url):
    argumentos = [
        str(navegador),
        *OPCIONES_CHROME,
        "--virtual-time-budget=7000",
        "--no-first-run",
        "--no-default-browser-check",
        f"--user-data-dir={perfil}",
        "--dump-dom",
        url,
    ]
    proceso = subprocess.run(
        argumentos, capture_output=True, encoding="utf-8", errors="replace", timeout=90
    )
    if proceso.returncode:
        raise RuntimeError(f"Falló la captura de {url}:\n{proceso.stderr[-2000:]}")
    return leer_paginas(proceso.stdout, url)


def capturar_pliego(pestana, url, paginas, directorio, pliego):
    primero = pliego[0]
    ruta = directorio / f"pliego-{primero.folio:03}.png"
    destino = f"{url}#{quote(primero.id, safe='')}"
    esperados = [p.id for p in pliego]
    pestana.goto(destino)
    pestana.wait_for_function(
        """ids => !document.querySelector('.libro-volteando')
          && JSON.stringify(Array.from(document.querySelectorAll(
            '#paginas > .volteo__pagina--visible.es-activa'
          ), p => p.id)) === JSON.stringify(ids)""",
        arg=esperados,
        timeout=12000,
        polling=50,
    )
    pestana.evaluate("""async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll(
        '#paginas > .volteo__pagina--visible img'
      )].map(img => img.decode().catch(() => {})));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }""")
    resultado = leer_paginas(pestana.content(), destino)
    if [p.id for p in resultado] != [p.id for p in paginas]:
        raise RuntimeError(f"La paginación cambió en {destino} ({len(resultado)} frente a {len(paginas)} folios).")
    visibles = [p.id for p in resultado if p.visible]
    if visibles != esperados:
        raise RuntimeError(f"En {destino} se abrieron {visibles}; se esperaban {esperados}.")
    pestana.screenshot(path=ruta, animations="disabled")
    with Image.open(ruta) as imagen:
        if imagen.size != VENTANA:
            raise RuntimeError(f"{ruta.name} tiene {imagen.size}; se esperaba {VENTANA}.")
        imagen.verify()
    folios = str(primero.folio) if len(pliego) == 1 else f"{primero.folio}-{pliego[-1].folio}"
    rotulo = f"Folios {folios} · {' / '.join(esperados)}"
    print(rotulo, flush=True)
    return ruta, rotulo


def guardar_capturas(navegador, url, paginas, directorio):
    # El primer folio se abre solo a la derecha del libro.
    pliegos = [paginas[:1], *[paginas[i:i + 2] for i in range(1, len(paginas), 2)]]

    with sync_playwright() as playwright:
        contexto = playwright.chromium.launch_persistent_context(
            str(directorio / "perfil-capturas"),
            executable_path=str(navegador),
            headless=True,
            args=OPCIONES_CHROME,
            viewport={"width": VENTANA[0], "height": VENTANA[1]},
            reduced_motion="reduce",
        )
        try:
            pestana = contexto.pages[0]
            return [capturar_pliego(pestana, url, paginas, directorio, pliego) for pliego in pliegos]
        finally:
            contexto.close()


def estabilizar_recursos(copia):
    """Fija en la copia las tipografías y las proporciones de las figuras."""
    pagina = copia / "index.html"
    html = pagina.read_text(encoding="utf-8")
    carpeta_fuentes = copia / "fuentes-revision"
    carpeta_fuentes.mkdir()

    def descargar(url):
        solicitud = Request(url, headers={"User-Agent": "Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36"})
        with urlopen(solicitud, timeout=15) as respuesta:
            return respuesta.read()

    def fuentes(enlace):
        css = descargar(enlace[0].replace("&amp;", "&")).decode("utf-8")
        for indice, url in enumerate(dict.fromkeys(re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", css)), 1):
            nombre = f"fuente-{indice}{Path(url).suffix}"
            (carpeta_fuentes / nombre).write_bytes(descargar(url))
            css = css.replace(url, nombre)
        (carpeta_fuentes / "fuentes.css").write_text(css, encoding="utf-8")
        return "fuentes-revision/fuentes.css"

    def imagen(etiqueta):
        texto = etiqueta[0]
        ruta = copia / etiqueta[1]
        if not ruta.is_file():
            return texto
        with Image.open(ruta) as archivo:
            ancho, alto = archivo.size
        texto = texto.replace(' loading="lazy"', "")
        if not re.search(r"\s(?:width|height|style)=", texto):
            texto = texto[:-1] + f' width="{ancho}" height="{alto}">'
        return texto

    html = re.sub(r'https://fonts\.googleapis\.com/css2\?[^"]+', fuentes, html)
    html = re.sub(r'<img\b[^>]*\bsrc="(assets/cartilla/[^"]+\.(?:png|webp|jpe?g))"[^>]*>', imagen, html)
    pagina.write_text(html, encoding="utf-8")


def crear_contactos(capturas, directorio):
    ancho, alto = MINIATURA
    fuente = ImageFont.load_default(size=17)
    contactos = []
    for inicio in range(0, len(capturas), POR_HOJA):
        grupo = capturas[inicio:inicio + POR_HOJA]
        filas = (len(grupo) + COLUMNAS - 1) // COLUMNAS
        hoja = Image.new(
            "RGB",
            (MARGEN + COLUMNAS * (ancho + MARGEN), MARGEN + filas * (alto + ROTULO + MARGEN)),
            "#e8f2e9",
        )
        dibujo = ImageDraw.Draw(hoja)
        for indice, (ruta, rotulo) in enumerate(grupo):
            fila, columna = divmod(indice, COLUMNAS)
            x = MARGEN + columna * (ancho + MARGEN)
            y = MARGEN + fila * (alto + ROTULO + MARGEN)
            dibujo.text((x + 2, y + 4), rotulo, fill="#183a43", font=fuente)
            with Image.open(ruta) as captura:
                hoja.paste(captura.resize(MINIATURA, Image.Resampling.LANCZOS), (x, y + ROTULO))
        contacto = directorio / f"contacto-{inicio // POR_HOJA + 1:02}.png"
        hoja.save(contacto)
        contactos.append(contacto)
    return contactos


def publicar(archivos, destino, patron):
    destino.mkdir(parents=True, exist_ok=True)
    nombres = {archivo.name for archivo in archivos}
    for archivo in archivos:
        shutil.copyfile(archivo, destino / archivo.name)
    for archivo in destino.iterdir():
        if archivo.is_file() and patron.fullmatch(archivo.name) and archivo.name not in nombres:
            archivo.unlink()


def main():
    navegador = buscar_navegador()
    with tempfile.TemporaryDirectory(prefix="cartilla-revision-") as temporal:
        carpeta = Path(temporal)
        # Aísla una tanda de las ediciones en curso, conservando las rutas relativas.
        copia = carpeta / "libro"
        copia.mkdir()
        shutil.copy2(RAIZ / "index.html", copia)
        for nombre in ("css", "js", "assets"):
            shutil.copytree(RAIZ / nombre, copia / nombre)
        estabilizar_recursos(copia)
        url = (copia / "index.html").as_uri()
        paginas = volcar_dom(navegador, carpeta / "perfil-indice", url)
        capturas = guardar_capturas(navegador, url, paginas, carpeta)
        contactos = crear_contactos(capturas, carpeta)
        publicar([ruta for ruta, _ in capturas], SALIDA / "capturas", PATRON_CAPTURA)
        publicar(contactos, SALIDA, PATRON_CONTACTO)
    print(f"{len(paginas)} folios, {len(capturas)} capturas y {len(contactos)} hojas de contacto.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
        raise SystemExit(str(error)) from error
