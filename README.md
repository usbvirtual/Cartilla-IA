# Cartilla IA para docentes

**Centro de Innovación Pedagógica y Educación Digital (CEA)**  
Universidad de San Buenaventura Cali (USB Cali)

> **Estado:** borrador en revisión editorial.

## Qué es esta cartilla

**Cartilla IA para docentes** es una guía práctica e interactiva dirigida a docentes de educación superior para integrar la inteligencia artificial (IA) en la planeación, la creación de recursos educativos, la evaluación y la práctica pedagógica con criterio académico, sentido ético y transparencia.

Puede consultarla en línea como libro web o descargarla en formato PDF o Word para trabajar sin conexión.

## Acceso a la cartilla

- **Libro web (GitHub Pages):** [https://usbvirtual.github.io/Cartilla-IA/](https://usbvirtual.github.io/Cartilla-IA/)
- **PDF descargable:** [descargas/cartilla-iag-docentes.pdf](descargas/cartilla-iag-docentes.pdf)
- **Documento Word:** [Cartilla IA para docentes - Borrador integrado v3.docx](Cartilla%20IA%20para%20docentes%20-%20Borrador%20integrado%20v3.docx)

## Estructura del repositorio

- `index.html` — libro web interactivo listo para publicar.
- `css/` — hojas de estilo del contenedor de libro, diseño visual, impresión y PDF.
- `js/` — lógica de paginación, navegación, elementos interactivos y modo lectura.
- `assets/` — identidad visual del CEA y la USB Cali, ilustraciones y recursos gráficos.
- `descargas/` — versión en PDF lista para descargar (`cartilla-iag-docentes.pdf`).
- `borrador/` — fuentes en Markdown (`.md`) de cada apartado, banco de fichas (`borrador/fichas/`), anexos, imágenes de apoyo y script para generar el documento Word.
- `docs/` — scripts generadores del libro web y del PDF, además de documentación técnica del proyecto.

## Cómo regenerar los entregables

Si edita los contenidos en `borrador/` y necesita actualizar los archivos publicados, ejecute los siguientes comandos desde la raíz del repositorio:

**Libro web (`index.html`):**

```bash
python -I docs/generar_cartilla.py index.html
```

**PDF descargable (`descargas/cartilla-iag-docentes.pdf`):**

```powershell
powershell -ExecutionPolicy Bypass -File docs/generar-pdf.ps1
```

**Documento Word (`Cartilla IA para docentes - Borrador integrado v3.docx`):**

Requiere Node.js y el paquete `docx` (`npm install docx`).

```bash
cd borrador && node construir-docx.js "../Cartilla IA para docentes - Borrador integrado v3.docx"
```

## Cómo activar GitHub Pages

1. Abra el repositorio `usbvirtual/Cartilla-IA` en GitHub.
2. Ingrese a **Settings > Pages**.
3. En **Build and deployment**, elija **Deploy from a branch**.
4. Seleccione la rama **`main`** y la carpeta **`/ (root)`**, y haga clic en **Save**.

Una vez finalizado el despliegue, el libro web quedará disponible en [https://usbvirtual.github.io/Cartilla-IA/](https://usbvirtual.github.io/Cartilla-IA/).

## Derechos y licencia

Derechos reservados, USB Cali — pendiente de definir licencia.
