/* Vista continua a partir de las hojas originales del libro. */
(() => {
  'use strict';

  const PREFERENCIA = 'cartillaIA:lectura';
  const INDICE = 'contenido-indice';
  const REFERENCIAS_ID = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'headers'];

  function leerPreferencia() {
    try { return localStorage.getItem(PREFERENCIA) === 'true'; }
    catch { return false; }
  }

  function guardarPreferencia(activa) {
    try { localStorage.setItem(PREFERENCIA, String(activa)); }
    catch { /* La vista sigue disponible si el navegador bloquea el almacenamiento. */ }
  }

  function unirBloque(anterior, siguiente) {
    if (!anterior) return false;
    if (siguiente.classList.contains('continua') && anterior.tagName === siguiente.tagName) {
      if (siguiente.matches('p')) anterior.append(' ', ...siguiente.childNodes);
      else anterior.append(...siguiente.children);
      return true;
    }
    if (!anterior.matches('.tabla-contenedor') || !siguiente.matches('.tabla-contenedor')) return false;
    const primera = anterior.querySelector('table');
    const resto = siguiente.querySelector('table');
    if (!primera?.tBodies[0] || !resto?.tBodies[0] || !primera.tHead ||
        primera.tHead.textContent !== resto.tHead?.textContent ||
        anterior.className !== siguiente.className) return false;
    primera.tBodies[0].append(...resto.tBodies[0].rows);
    return true;
  }

  function prepararTablas(vista) {
    for (const tabla of vista.querySelectorAll('table.tabla')) {
      const encabezados = Array.from(tabla.tHead?.rows[0]?.cells || []);
      if (encabezados.length < 3) continue;
      tabla.classList.add('lectura__tabla-adaptable');
      // Los roles preservan la estructura cuando la tabla cambia de presentación en pantallas estrechas.
      tabla.setAttribute('role', 'table');
      for (const grupo of tabla.querySelectorAll('thead, tbody, tfoot')) grupo.setAttribute('role', 'rowgroup');
      for (const fila of tabla.rows) {
        fila.setAttribute('role', 'row');
        for (const celda of fila.cells) {
          celda.setAttribute('role', celda.tagName === 'TH' ? 'columnheader' : 'cell');
          const encabezado = encabezados[celda.cellIndex];
          if (fila.parentElement.tagName !== 'TBODY' || !encabezado || celda.colSpan !== 1) continue;
          const rotulo = document.createElement('span');
          rotulo.className = 'lectura__rotulo-celda';
          rotulo.setAttribute('aria-hidden', 'true');
          rotulo.textContent = encabezado.textContent.trim();
          celda.prepend(rotulo);
        }
      }
    }
  }

  function prepararCopia(vista) {
    for (const acciones of vista.querySelectorAll('.interactivo__copia-prompt')) {
      const instruccion = acciones.previousElementSibling;
      const boton = acciones.querySelector('button');
      const mensaje = acciones.querySelector('[role="status"]');
      const campo = acciones.querySelector('textarea');
      if (!instruccion?.matches('.ficha__prompt') || !boton || !mensaje) continue;
      mensaje.textContent = '';
      if (campo) campo.hidden = true;
      boton.addEventListener('click', async () => {
        const texto = instruccion.textContent.trim();
        if (campo) campo.hidden = true;
        try {
          await navigator.clipboard.writeText(texto);
          mensaje.textContent = 'Instrucción copiada.';
        } catch {
          if (campo) {
            campo.value = texto;
            campo.hidden = false;
            campo.focus();
            campo.select();
            mensaje.textContent = 'Texto seleccionado para copiar.';
          } else {
            mensaje.textContent = 'Seleccione el texto de la instrucción para copiarlo.';
          }
        }
      });
    }
  }

  function construir(paginas, vista) {
    const anclas = new Map();
    const apartados = new Map();
    let consecutivo = 0;

    function renombrar(nodo) {
      for (const elemento of nodo.querySelectorAll('[id]')) {
        const original = elemento.id;
        elemento.id = 'lectura-nodo-' + (++consecutivo);
        if (!anclas.has(original)) anclas.set(original, elemento);
      }
    }

    for (const pagina of paginas.querySelectorAll(':scope > article.pagina[id]')) {
      const origen = pagina.dataset.continua || pagina.id;
      const cuerpoOriginal = pagina.querySelector('.pagina__cuerpo');
      if (!cuerpoOriginal) continue;

      let apartado = apartados.get(origen);
      if (!apartado) {
        apartado = document.createElement('article');
        apartado.id = 'lectura-' + origen;
        apartado.className = 'lectura__apartado';
        apartado.dataset.origen = origen;
        apartado.tabIndex = -1;
        anclas.set(origen, apartado);
        apartados.set(origen, apartado);
        const cabecera = pagina.querySelector('.pagina__cabecera')?.cloneNode(true);
        if (cabecera) {
          renombrar(cabecera);
          apartado.append(cabecera);
          const titulo = cabecera.querySelector('.pagina__titulo[id]');
          if (titulo) apartado.setAttribute('aria-labelledby', titulo.id);
        }
        const cuerpo = document.createElement('div');
        cuerpo.className = 'pagina__cuerpo contenido';
        apartado.append(cuerpo);
        vista.append(apartado);
      }

      const destino = apartado.lastElementChild;
      const copia = cuerpoOriginal.cloneNode(true);
      renombrar(copia);
      const primero = copia.firstElementChild;
      if (pagina.dataset.continua && primero) {
        const anterior = destino.lastElementChild;
        if (unirBloque(anterior, primero)) {
          anclas.set(pagina.id, anterior);
          primero.remove();
        } else {
          anclas.set(pagina.id, primero);
        }
      }
      destino.append(...copia.childNodes);
    }

    for (const atributo of REFERENCIAS_ID) {
      for (const nodo of vista.querySelectorAll('[' + atributo + ']')) {
        const ids = nodo.getAttribute(atributo).split(/\s+/).map(id => anclas.get(id)?.id || id);
        nodo.setAttribute(atributo, ids.join(' '));
      }
    }
    prepararTablas(vista);
    prepararCopia(vista);
    for (const imagen of vista.querySelectorAll('.contenido figure img')) {
      // El visor delegado devuelve el foco a la imagen, incluso al abrir desde su botón.
      if (imagen.closest('figure').querySelector('.ampliar-figura')) imagen.tabIndex = -1;
      else if (!imagen.hasAttribute('tabindex')) {
        imagen.tabIndex = 0;
        imagen.setAttribute('role', 'button');
        imagen.setAttribute('aria-label', imagen.alt ? imagen.alt + '. Ampliar imagen' : 'Ampliar imagen');
      }
    }
    return { anclas, apartados };
  }

  function iniciar() {
    const barra = document.querySelector('.barra');
    const mesa = document.querySelector('.mesa');
    const paginas = document.getElementById('paginas');
    const zoom = barra?.querySelector('.zoom');
    if (!barra || !mesa || !paginas || !zoom || document.getElementById('boton-lectura')) return;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.id = 'boton-lectura';
    boton.className = 'boton lectura__boton';
    boton.textContent = 'Lectura';
    boton.setAttribute('aria-pressed', 'false');
    boton.setAttribute('aria-controls', 'vista-lectura');
    zoom.after(boton);

    const vista = document.createElement('main');
    vista.id = 'vista-lectura';
    vista.className = 'lectura';
    vista.setAttribute('aria-label', 'Cartilla IA en modo lectura');
    vista.hidden = true;
    mesa.after(vista);
    const sitioBarra = document.createComment('ubicación de la barra del libro');
    barra.before(sitioBarra);
    const botonIndice = barra.querySelector('#boton-indice');
    const enlaceSaltar = document.querySelector('a.saltar');

    let activa = false;
    let contenido;

    function idDeHash(hash) {
      try { return decodeURIComponent(hash.slice(1)); }
      catch { return hash.slice(1); }
    }

    function ir(id, registrar = true, enfocar = true) {
      const destino = contenido.anclas.get(id);
      if (!destino) return false;
      const hash = '#' + encodeURIComponent(id);
      if (registrar && location.hash !== hash) history.pushState(null, '', hash);
      destino.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (enfocar) {
        const foco = destino.querySelector('.pagina__titulo') || destino;
        if (!foco.hasAttribute('tabindex')) foco.tabIndex = -1;
        foco.focus({ preventScroll: true });
      }
      return true;
    }

    function abrir(enfocar) {
      const id = idDeHash(location.hash) || paginas.querySelector('.es-activa[id]')?.id;
      if (!contenido) contenido = construir(paginas, vista);
      if (!contenido.apartados.size) return;
      if (botonIndice?.getAttribute('aria-expanded') === 'true') botonIndice.click();
      barra.querySelector('#zoom-nivel')?.click();
      activa = true;
      vista.before(barra);
      mesa.hidden = true;
      vista.hidden = false;
      document.body.classList.add('modo-lectura');
      boton.setAttribute('aria-pressed', 'true');
      boton.title = 'Volver al libro';
      botonIndice?.setAttribute('aria-controls', vista.id);
      botonIndice?.setAttribute('aria-label', 'Ir al índice de lectura');
      guardarPreferencia(true);
      if (!ir(id, false, enfocar)) ir(INDICE, false, enfocar);
    }

    function apartadoVisible() {
      let ultimo = INDICE;
      const limite = barra.getBoundingClientRect().bottom + 36;
      for (const [id, apartado] of contenido.apartados) {
        if (apartado.getBoundingClientRect().top > limite) break;
        ultimo = id;
      }
      return ultimo;
    }

    function cerrar(id = apartadoVisible()) {
      activa = false;
      vista.hidden = true;
      document.body.classList.remove('modo-lectura');
      sitioBarra.after(barra);
      mesa.hidden = false;
      boton.setAttribute('aria-pressed', 'false');
      boton.removeAttribute('title');
      botonIndice?.setAttribute('aria-controls', 'indice');
      botonIndice?.setAttribute('aria-label', 'Abrir índice');
      guardarPreferencia(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
      const anterior = location.href;
      history.replaceState(null, '', '#' + encodeURIComponent(id));
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: anterior, newURL: location.href }));
      boton.focus({ preventScroll: true });
    }

    boton.addEventListener('click', () => activa ? cerrar() : abrir(true));

    document.addEventListener('click', evento => {
      if (!activa || evento.defaultPrevented || evento.button !== 0 ||
          evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
      const control = evento.target.closest('a, button');
      if (!control) return;
      if (control === botonIndice || control === enlaceSaltar) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
        ir(INDICE);
        return;
      }
      if (!vista.contains(control) && !barra.contains(control)) return;
      const hash = control.getAttribute('href');
      if (!hash?.startsWith('#') || control.target || control.hasAttribute('download')) return;
      const id = idDeHash(hash);
      if (id === 'portada' || id === 'contratapa') cerrar(id);
      else if (!ir(id)) return;
      evento.preventDefault();
      evento.stopImmediatePropagation();
    }, true);

    window.addEventListener('hashchange', evento => {
      if (!activa) return;
      const id = idDeHash(location.hash);
      if (id === 'portada' || id === 'contratapa') {
        evento.stopImmediatePropagation();
        cerrar(id);
      } else if (ir(id || INDICE, false)) {
        evento.stopImmediatePropagation();
      }
    }, true);

    // Impide que los atajos del libro capturen flechas de lectura o teclas de zoom.
    document.addEventListener('keydown', evento => {
      if (activa && ['ArrowLeft', 'ArrowRight', '+', '=', '-', '_', '0'].includes(evento.key)) {
        evento.stopImmediatePropagation();
      }
    }, true);

    if (leerPreferencia()) abrir(false);
  }

  function preparar() {
    Promise.resolve(window.cartillaPaginada).then(iniciar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preparar, { once: true });
  else preparar();
})();
