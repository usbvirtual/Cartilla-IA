(function () {
  'use strict';

  const PREFIJO = 'cartillaIAG:';
  const PAUSA_TAPA_MS = 300;
  const DURACION_TAPA_MS = 1500;
  const laminas = new WeakMap();
  const USAR_LAMINAS = false;
  const DIAGONAL_MAX = 15;
  const DOBLE = window.matchMedia('(min-width: 1100px)');
  const REDUCIDO = window.matchMedia('(prefers-reduced-motion: reduce)');
  const estadoTemporal = new Map();
  const GRUPOS = [
    ['indice', 'Contenido'], ['seccion', 'Secciones'],
    ['capsula', 'Banco de cápsulas'], ['anexo', 'Anexos']
  ];

  const el = {};
  let paginas, numeros, tituloOriginal;
  let actual = -1;
  let turno = null;
  let gesto = null;
  let pendiente = null;
  let solicitudActual = null;
  let tapaProtegidaHasta = 0;
  const punterosBloqueados = new Set();
  let ultimoSoltadoBloqueado = null;

  function leer(clave, respaldo) {
    if (estadoTemporal.has(clave)) return estadoTemporal.get(clave);
    try {
      return JSON.parse(localStorage.getItem(PREFIJO + clave)) ?? respaldo;
    } catch {
      return respaldo;
    }
  }

  function guardar(clave, valor) {
    estadoTemporal.set(clave, valor);
    try {
      localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    } catch {
      // El estado sigue disponible en la pestaña.
    }
  }

  function crear(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  }

  function decoracion(clase) {
    const nodo = crear('div', clase);
    nodo.setAttribute('aria-hidden', 'true');
    return nodo;
  }

  function aislar(nodo, oculto) {
    nodo.inert = oculto;
    if (oculto) nodo.setAttribute('aria-hidden', 'true');
    else nodo.removeAttribute('aria-hidden');
  }

  function enfocar(nodo) {
    if (!nodo.matches('a[href], button, input, select, textarea, [tabindex]')) nodo.tabIndex = -1;
    nodo.focus({ preventScroll: true });
  }

  function titulo(indice) {
    if (indice === -1) return 'Tapa';
    if (indice === paginas.length) return 'Contratapa';
    return paginas[indice].dataset.titulo;
  }

  function esTapa(indice) {
    return indice === -1 || indice === paginas.length;
  }

  function idDestino(indice) {
    if (indice === -1) return 'portada';
    if (indice === paginas.length) return 'contratapa';
    return paginas[indice].id;
  }

  function numeroCorto(pagina) {
    if (pagina.dataset.tipo === 'seccion') return pagina.dataset.seccion + (pagina.dataset.continua ? 'b' : '');
    if (/^c\d+$/.test(pagina.id)) return 'C' + Number(pagina.id.slice(1));
    if (pagina.dataset.tipo === 'anexo') return pagina.id.slice(-1).toUpperCase();
    return pagina.id === 'capsulas' ? '≡' : '1';
  }

  function prepararIndice() {
    el.enlaces = new Map();
    el.gruposIndice = [];
    const listaGrupos = document.createDocumentFragment();
    for (const [tipo, nombre] of GRUPOS) {
      const delGrupo = paginas.filter((pagina) => pagina.dataset.tipo === tipo);
      if (!delGrupo.length) continue;
      const grupo = crear('div', 'indice__grupo');
      const lista = crear('ol');
      const items = [];
      grupo.append(crear('p', 'indice__grupo-titulo', nombre), lista);
      for (const pagina of delGrupo) {
        const item = crear('li');
        const enlace = crear('a');
        enlace.href = '#' + pagina.id;
        enlace.dataset.destino = pagina.id;
        const visto = crear('span', 'indice__visto');
        visto.setAttribute('aria-hidden', 'true');
        enlace.append(crear('span', 'indice__num', numeroCorto(pagina)),
          crear('span', 'indice__texto', pagina.dataset.titulo), visto);
        item.append(enlace);
        lista.append(item);
        el.enlaces.set(pagina.id, enlace);
        items.push(item);
      }
      listaGrupos.append(grupo);
      el.gruposIndice.push({ grupo, items });
    }
    el.listas.replaceChildren(listaGrupos);
    const pasos = crear('div', 'volteo__indice-pasos');
    el.indiceEstado = crear('span');
    el.indiceEstado.setAttribute('aria-live', 'polite');
    el.indiceAnterior = crear('button', 'boton', '‹');
    el.indiceSiguiente = crear('button', 'boton', '›');
    for (const [boton, direccion, etiqueta] of [
      [el.indiceAnterior, -1, 'Grupo anterior del índice'],
      [el.indiceSiguiente, 1, 'Grupo siguiente del índice']
    ]) {
      boton.type = 'button';
      boton.setAttribute('aria-label', etiqueta);
      boton.addEventListener('click', () => mostrarHojaIndice(el.posicionIndice + direccion));
    }
    pasos.append(el.indiceAnterior, el.indiceEstado, el.indiceSiguiente);
    el.listas.after(pasos);
  }

  function paginarIndice() {
    const espacio = el.indice.clientHeight - el.ruta.offsetHeight - 98;
    const filas = Math.max(1, Math.floor(espacio / 38));
    el.hojasIndice = [];
    for (const { grupo, items } of el.gruposIndice) {
      for (let inicio = 0; inicio < items.length; inicio += filas) {
        el.hojasIndice.push({ grupo, items: items.slice(inicio, inicio + filas) });
      }
    }
    const seleccionado = el.enlaces.get(paginas[actual]?.id);
    const posicion = el.hojasIndice.findIndex(({ items }) => items.includes(seleccionado?.parentElement));
    mostrarHojaIndice(Math.max(0, posicion));
  }

  function mostrarHojaIndice(posicion) {
    const paginasIndice = el.hojasIndice.length;
    el.posicionIndice = Math.max(0, Math.min(paginasIndice - 1, posicion));
    const hojaActual = el.hojasIndice[el.posicionIndice];
    for (const { grupo, items } of el.gruposIndice) {
      grupo.hidden = hojaActual.grupo !== grupo;
      for (const item of items) item.hidden = !hojaActual.items.includes(item);
    }
    el.indiceAnterior.setAttribute('aria-disabled', String(el.posicionIndice === 0));
    el.indiceSiguiente.setAttribute('aria-disabled', String(el.posicionIndice === paginasIndice - 1));
    el.indiceEstado.textContent = 'Índice ' + (el.posicionIndice + 1) + ' de ' + paginasIndice;
  }

  function prepararPliego() {
    el.pliego.classList.add('volteo__pliego');
    el.cantos = [
      decoracion('volteo__canto volteo__canto--izquierdo'),
      decoracion('volteo__canto volteo__canto--derecho')
    ];
    el.sombra = decoracion('volteo__sombra');
    const marcoSombra = decoracion('volteo__marco-sombra');
    marcoSombra.append(el.sombra);
    el.animacion = decoracion('volteo__animacion');
    el.animacion.inert = true;
    el.pasos = el.anterior.closest('.paso');
    el.guardaIzquierda = decoracion('volteo__guarda volteo__guarda--izquierda');
    el.guardaDerecha = decoracion('volteo__guarda volteo__guarda--derecha');
    el.lomo = decoracion('volteo__lomo');

    el.ambienteTapa = decoracion('volteo__sombra-encuadernacion');
    el.tapaDelantera = montarTapa(el.portada, false);
    el.tapaTrasera = montarTapa(el.contratapa, true);

    el.pliego.prepend(
      el.pasos,
      ...el.cantos,
      el.guardaIzquierda, el.guardaDerecha, el.lomo, el.ambienteTapa, marcoSombra, el.animacion,
      el.tapaDelantera.sombra, el.tapaTrasera.sombra, el.tapaDelantera.camara, el.tapaTrasera.camara
    );
    el.zonas = [];
    for (const direccion of [-1, 1]) {
      const lado = direccion === 1 ? 'siguiente' : 'anterior';
      for (const posicion of ['', 'arriba', 'abajo']) {
        const esquina = posicion ? ' volteo__control--esquina volteo__control--' + posicion : '';
        const zona = decoracion('volteo__control volteo__control--' + lado + esquina);
        zona.dataset.direccion = direccion;
        zona.addEventListener('pointerdown', iniciarGesto);
        zona.addEventListener('pointermove', moverGesto);
        zona.addEventListener('pointerup', (evento) => soltarGesto(evento, false));
        zona.addEventListener('pointercancel', (evento) => soltarGesto(evento, true));
        zona.addEventListener('lostpointercapture', (evento) => soltarGesto(evento, true));
        if (posicion) {
          zona.addEventListener('pointerenter', mostrarPista);
          zona.addEventListener('pointerleave', guardarPista);
        }
        el.zonas.push(zona);
      }
    }
    el.pliego.prepend(...el.zonas);

    paginas.forEach((pagina, indice) => {
      const folio = indice + 1;
      pagina.dataset.folio = folio;
      pagina.classList.add(folio % 2 ? 'volteo__pagina--impar' : 'volteo__pagina--par');
      if (!pagina.querySelector('.pagina__pie')) {
        const pie = crear('footer', 'pagina__pie');
        pie.append(crear('span', 'pagina__folio', String(folio)));
        pagina.append(pie);
      }
      // Botón para volver al índice al final de cada hoja (salvo en la propia página de Contenido)
      const pie = pagina.querySelector('.pagina__pie');
      if (pagina.dataset.tipo !== 'indice' && !pie.querySelector('.pagina__volver')) {
        const volver = crear('a', 'pagina__volver');
        volver.href = '#contenido-indice';
        volver.setAttribute('aria-label', 'Volver a la página de Contenido');
        volver.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>' +
          '<span class="pagina__volver-texto">Contenido</span>';
        pie.prepend(volver);
      }
    });
    for (const celda of document.querySelectorAll('.tdc__p[data-pagina-de]')) {
      const indice = numeros.get(celda.dataset.paginaDe);
      if (indice !== undefined) celda.textContent = indice + 1;
    }
  }

  function montarTapa(cara, trasera) {
    const sufijo = trasera ? ' volteo__camara-tapa--trasera' : '';
    const camara = crear('div', 'volteo__camara-tapa' + sufijo);
    const cubierta = crear('div', 'volteo__cubierta');
    const dorso = decoracion('volteo__tapa-dorso');
    const canto = decoracion('volteo__tapa-canto');
    const sombra = decoracion('volteo__tapa-sombra' + (trasera ? ' volteo__tapa-sombra--trasera' : ''));
    const reflejo = decoracion('volteo__tapa-reflejo');
    const luz = crear('div', 'volteo__tapa-luz');
    reflejo.append(luz);
    cara.append(reflejo);
    cubierta.append(cara, dorso, canto);
    camara.append(cubierta);
    return { cara, camara, cubierta, dorso, canto, sombra, luz, trasera, texturas: [] };
  }

  function prepararTexturasDeTapa(tapa) {
    const archivos = {
      'cea-symbol-particles.svg': 'cea-symbol-particles-2x.webp',
      'logo-usb-blanco.svg': 'logo-usb-blanco-2x.webp'
    };
    for (const vector of tapa.cara.querySelectorAll('img')) {
      const archivo = archivos[vector.src.split('/').at(-1)];
      vector.decode?.().catch(() => {});
      if (!archivo) continue;
      const marco = crear('span', 'volteo__tapa-textura');
      const raster = crear('img', 'volteo__tapa-raster');
      raster.alt = '';
      raster.setAttribute('aria-hidden', 'true');
      raster.src = new URL(archivo, vector.src).href;
      vector.before(marco);
      marco.append(vector, raster);
      raster.decode().then(() => tapa.texturas.push({ vector, raster }), () => {});
    }
  }

  function grupo(indice) {
    return DOBLE.matches ? Math.floor((indice + 1) / 2) : indice;
  }

  function pareja(pliego) {
    return [2 * pliego - 1, 2 * pliego].map((indice) => indice >= 0 && indice < paginas.length ? indice : null);
  }

  function visibles(indice) {
    if (esTapa(indice)) return [];
    return DOBLE.matches ? pareja(grupo(indice)).filter((pagina) => pagina !== null) : [indice];
  }

  function adyacente(indice, direccion) {
    if (indice === -1) return direccion === 1 ? 0 : null;
    if (indice === paginas.length) return direccion === -1 ? paginas.length - 1 : null;
    if (indice === 0 && direccion === -1) return -1;
    if (!DOBLE.matches) return indice + direccion;
    const candidatos = pareja(grupo(indice) + direccion).filter((pagina) => pagina !== null);
    return direccion === 1 ? candidatos[0] ?? paginas.length : candidatos.at(-1) ?? null;
  }

  function pintarPaginas(pintadas, activas) {
    paginas.forEach((pagina, indice) => {
      const activa = activas.includes(indice);
      pagina.classList.toggle('volteo__pagina--visible', pintadas.includes(indice));
      pagina.classList.toggle('es-activa', activa);
      aislar(pagina, !activa || !pintadas.includes(indice));
    });
  }

  function grosorCantos(indice) {
    const ultimo = grupo(paginas.length - 1) || 1;
    const fraccion = indice === paginas.length ? 1 : Math.max(0, grupo(indice)) / ultimo;
    return [Math.round(fraccion * 13), Math.round((1 - fraccion) * 13)];
  }

  function actualizarCantos(indice) {
    grosorCantos(indice).forEach((grosor, lado) => {
      el.cantos[lado].style.setProperty('--volteo-grosor', grosor + 'px');
    });
  }

  function actualizarPasos() {
    const pasos = [[el.anterior, -1], [el.siguiente, 1]];
    for (const [enlace, direccion] of pasos) {
      const destino = adyacente(actual, direccion);
      const disponible = destino !== null;
      enlace.toggleAttribute('href', disponible);
      if (disponible) enlace.href = '#' + idDestino(destino);
      enlace.setAttribute('aria-disabled', String(!disponible));
      if (disponible) {
        const etiqueta = (direccion === -1 ? 'Anterior: ' : 'Siguiente: ') + titulo(destino);
        enlace.setAttribute('aria-label', etiqueta);
        enlace.title = etiqueta;
      }
      enlace.tabIndex = disponible ? 0 : -1;
      enlace.querySelector('.paso__titulo').textContent = disponible ? titulo(destino) : '';
      for (const zona of el.zonas) {
        if (Number(zona.dataset.direccion) === direccion) zona.hidden = !disponible;
      }
    }
  }

  function pintarProgreso() {
    const vistos = leer('vistos', []);
    const ids = new Set(Array.isArray(vistos) ? vistos : []);
    const total = paginas.filter((pagina) => ids.has(pagina.id)).length;
    const porcentaje = Math.round(100 * total / paginas.length);
    el.progreso.style.width = porcentaje + '%';
    el.progresoTexto.textContent = 'Ha recorrido ' + porcentaje + ' % de la cartilla';
    for (const [id, enlace] of el.enlaces) enlace.classList.toggle('visto', ids.has(id));
  }

  function registrarVistas(abiertas) {
    const vistos = leer('vistos', []);
    const ids = new Set(Array.isArray(vistos) ? vistos : []);
    const totalAnterior = ids.size;
    for (const indice of abiertas) ids.add(paginas[indice].id);
    if (ids.size !== totalAnterior) guardar('vistos', Array.from(ids));
    pintarProgreso();
  }

  function pintarRuta(ruta) {
    const recomendadas = new Set(Array.isArray(ruta?.paginas) ? ruta.paginas : []);
    for (const [id, enlace] of el.enlaces) enlace.classList.toggle('en-ruta', recomendadas.has(id));
    el.ruta.hidden = !ruta?.nombre;
    if (el.ruta.hidden) el.ruta.replaceChildren();
    else el.ruta.replaceChildren(crear('strong', '', 'Su ruta: ' + ruta.nombre), crear('span', '', ruta.descripcion));
    if (!el.indice.inert) paginarIndice();
  }

  function tema(nombre) {
    const oscuro = nombre === 'oscuro';
    document.body.dataset.tema = oscuro ? 'oscuro' : 'claro';
    el.tema.setAttribute('aria-pressed', String(oscuro));
    el.tema.setAttribute('aria-label', oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
  }

  function indiceAbierto(abierto, devolverFoco = false) {
    const antes = document.body.classList.contains('indice-abierto');
    if (!abierto && antes && devolverFoco) el.botonIndice.focus({ preventScroll: true });
    document.body.classList.toggle('indice-abierto', abierto);
    el.botonIndice.setAttribute('aria-expanded', String(abierto));
    el.botonIndice.setAttribute('aria-label', abierto ? 'Cerrar índice' : 'Abrir índice');
    el.indice.inert = !abierto;
    el.contenido.inert = abierto;
    if (abierto && !antes) {
      quitarPista();
      paginarIndice();
      const seleccionado = el.indice.querySelector('[aria-current="page"]') || el.indice.querySelector('a');
      seleccionado?.focus({ preventScroll: true });
    }
  }

  function estadoTapa(indice) {
    const cerrada = esTapa(indice);
    el.mesa.classList.toggle('libro-cerrado', cerrada);
    el.mesa.classList.toggle('libro-abierto', !cerrada);
    el.mesa.classList.toggle('libro-contratapa', indice === paginas.length);
    aislar(el.portada, indice !== -1);
    aislar(el.contratapa, indice !== paginas.length);
    aislar(el.barra, cerrada);
    aislar(el.pasos, cerrada);
  }

  function pintarReposo(indice) {
    const abiertas = visibles(indice);
    const pintadas = indice === -1 ? visibles(0) : indice === paginas.length ? visibles(indice - 1) : abiertas;
    pintarPaginas(pintadas, abiertas);
    return abiertas;
  }

  function confirmar(destino) {
    actual = destino.indice;
    estadoTapa(actual);
    const abiertas = pintarReposo(actual);
    actualizarCantos(actual);
    actualizarPasos();

    if (esTapa(actual)) {
      const cara = actual === -1 ? el.portada : el.contratapa;
      el.ubicacion.textContent = titulo(actual);
      document.title = actual === -1 ? tituloOriginal : titulo(actual) + ' · ' + tituloOriginal;
      pintarProgreso();
      if (destino.enfocar) enfocar(cara.querySelector('.tapa__titulo') || cara);
      el.anuncio.textContent = 'Libro cerrado. ' + titulo(actual) + ' de la cartilla.';
      document.dispatchEvent(new CustomEvent('cartilla:pagina', { detail: { id: idDestino(actual), indice: actual, total: paginas.length } }));
      return;
    }

    const pagina = paginas[actual];
    const id = pagina.id;
    for (const [clave, enlace] of el.enlaces) {
      if (clave === id) enlace.setAttribute('aria-current', 'page');
      else enlace.removeAttribute('aria-current');
    }
    guardar('ultima', id);
    registrarVistas(abiertas);
    el.ubicacion.textContent = abiertas.length === 2 ?
      'Págs. ' + (abiertas[0] + 1) + '–' + (abiertas[1] + 1) + ' / ' + paginas.length :
      'Pág. ' + (actual + 1) + ' / ' + paginas.length;
    if (el.irCampo) el.irCampo.placeholder = String(actual + 1);
    document.title = titulo(actual) + ' · ' + tituloOriginal;
    el.anuncio.textContent = 'Página ' + (actual + 1) + ' de ' + paginas.length + '. ' + titulo(actual);
    document.dispatchEvent(new CustomEvent('cartilla:pagina', { detail: { id, indice: actual, total: paginas.length } }));
    if (destino.enfocar) enfocar(destino.ancla || pagina.querySelector('.pagina__titulo') || pagina);
  }

  function copiaVisual(original) {
    const copia = original.cloneNode(true);
    copia.removeAttribute('id');
    for (const nodo of copia.querySelectorAll('[id], [name], [aria-live]')) {
      nodo.removeAttribute('id');
      nodo.removeAttribute('name');
      nodo.removeAttribute('aria-live');
    }
    const controles = original.querySelectorAll('input, select, textarea');
    Array.from(copia.querySelectorAll('input, select, textarea')).forEach((control, indice) => {
      const fuente = controles[indice];
      if (control.tagName === 'SELECT') {
        for (let opcion = 0; opcion < control.options.length; opcion++) {
          control.options[opcion].selected = fuente.options[opcion].selected;
        }
      } else if (control.type !== 'file') control.value = fuente.value;
      if (control.tagName === 'INPUT') control.checked = fuente.checked;
    });
    copia.hidden = false;
    copia.classList.remove('es-activa', 'volteo__pagina--visible', 'se-imprime');
    return copia;
  }

  function cara(lado, original, claseVacia) {
    const nodo = crear('div', 'volteo__cara volteo__cara--' + lado);
    const copia = original ? copiaVisual(original) : crear('div', claseVacia);
    const brillo = crear('div', 'volteo__brillo');
    nodo.append(copia, brillo);
    return { nodo, brillo };
  }

  function hoja(frente, dorso, clase, fondoDorso = 'volteo__guarda') {
    const nodo = crear('div', 'volteo__hoja' + (clase ? ' ' + clase : ''));
    const anverso = cara('frente', frente, 'volteo__guarda');
    const reverso = cara('dorso', dorso, fondoDorso);
    nodo.append(anverso.nodo, reverso.nodo);
    el.animacion.append(nodo);
    return { nodo, anverso, reverso };
  }

  function dibujarTextoDeLamina(ctx, estilo, texto, x, y, alto, ancho = Infinity) {
    if (estilo.textTransform === 'uppercase') texto = texto.toLocaleUpperCase('es');
    if (estilo.textTransform === 'lowercase') texto = texto.toLocaleLowerCase('es');
    ctx.font = estilo.fontStyle + ' ' + estilo.fontWeight + ' ' + estilo.fontSize + ' ' + estilo.fontFamily;
    ctx.letterSpacing = estilo.letterSpacing === 'normal' ? '0px' : estilo.letterSpacing;
    ctx.fillStyle = estilo.color;
    const medida = ctx.measureText(texto);
    const ascenso = medida.fontBoundingBoxAscent;
    const descenso = medida.fontBoundingBoxDescent;
    const base = y + (alto + ascenso - descenso) / 2;
    if (Number.isFinite(ancho)) ctx.fillText(texto, x, base, ancho);
    else ctx.fillText(texto, x, base);
  }

  function dibujarCajaDeLamina(ctx, estilo, x, y, ancho, alto) {
    const redondeo = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((lado) =>
      parseFloat(estilo['border' + lado + 'Radius']) || 0);
    if (estilo.backgroundColor !== 'rgba(0, 0, 0, 0)' && estilo.backgroundColor !== 'transparent') {
      ctx.beginPath();
      ctx.roundRect(x, y, ancho, alto, redondeo);
      ctx.fillStyle = estilo.backgroundColor;
      ctx.fill();
    }
    const borde = parseFloat(estilo.borderBottomWidth);
    if (borde > 0) {
      ctx.fillStyle = estilo.borderBottomColor;
      ctx.fillRect(x, y + alto - borde, ancho, borde);
    }
  }

  function dibujarRotuloDeLamina(ctx, nodo, estilo, caja, x, y) {
    const rotulo = getComputedStyle(nodo, '::before');
    if (rotulo.content === 'none' || rotulo.content === 'normal') return;
    const texto = rotulo.content.slice(1, -1);
    const ancho = parseFloat(rotulo.width) || 0;
    const alto = parseFloat(rotulo.height) || parseFloat(rotulo.lineHeight) || parseFloat(rotulo.fontSize);
    const origenX = x + parseFloat(estilo.paddingLeft);
    const origenY = y + parseFloat(estilo.paddingTop);
    if (texto) {
      ctx.textAlign = rotulo.textAlign === 'right' ? 'right' : 'left';
      const inicio = ctx.textAlign === 'right' ? x + caja.width - parseFloat(estilo.paddingRight) : origenX;
      dibujarTextoDeLamina(ctx, rotulo, texto, inicio, origenY, alto, ancho || caja.width);
      ctx.textAlign = 'left';
    } else if (ancho > 0 && alto > 0) {
      dibujarCajaDeLamina(ctx, rotulo, origenX, origenY + Math.max(0, (caja.height - alto) / 2), ancho, alto);
    }
  }

  function laminaDePagina(pagina, ancho, alto) {
    // Las hojas de la estructura son texto y formas. Controles, imágenes y contenido futuro conservan el DOM.
    if (!pagina?.matches('.pagina') || pagina.querySelector('img, svg, video, canvas, form, table, [data-componente], iframe') ||
        !pagina.querySelector('.tdc, .pagina__vacia')) return null;
    const clave = ancho + 'x' + alto + ':' + document.body.dataset.tema;
    const anterior = laminas.get(pagina);
    if (anterior?.clave === clave) return anterior.imagen;
    const plano = pagina.getBoundingClientRect();
    if (!plano.width || !plano.height) return null;
    const factor = plano.width / ancho;
    const lienzo = document.createElement('canvas');
    const escala = Math.min(1.5, window.devicePixelRatio || 1);
    lienzo.width = Math.ceil(ancho * escala);
    lienzo.height = Math.ceil(alto * escala);
    const ctx = lienzo.getContext('2d');
    if (!ctx) return null;
    ctx.scale(escala, escala);
    const rango = document.createRange();
    for (const nodo of [pagina, ...pagina.querySelectorAll('*')]) {
      const rectNodo = nodo.getBoundingClientRect();
      if (!rectNodo.width || !rectNodo.height) continue;
      const caja = { width: rectNodo.width / factor, height: rectNodo.height / factor };
      const estilo = getComputedStyle(nodo);
      const x = (rectNodo.x - plano.x) / factor;
      const y = (rectNodo.y - plano.y) / factor;
      dibujarCajaDeLamina(ctx, estilo, x, y, caja.width, caja.height);
      dibujarRotuloDeLamina(ctx, nodo, estilo, caja, x, y);
      for (const texto of nodo.childNodes) {
        if (texto.nodeType !== Node.TEXT_NODE) continue;
        for (const parte of texto.data.matchAll(/\S+(?:[^\S\r\n]+|$)?/gu)) {
          rango.setStart(texto, parte.index);
          rango.setEnd(texto, parte.index + parte[0].trimEnd().length);
          const rect = rango.getBoundingClientRect();
          if (rect.width) dibujarTextoDeLamina(ctx, estilo, parte[0].trimEnd(), (rect.x - plano.x) / factor,
            (rect.y - plano.y) / factor, rect.height / factor);
        }
      }
    }
    const imagen = 'url(' + lienzo.toDataURL() + ')';
    laminas.set(pagina, { clave, imagen });
    return imagen;
  }

  function papelCurvo(original, ancho, alto) {
    if (!original) return crear('div', 'volteo__guarda');
    // La lámina raster no reproduce la textura del papel ni los emblemas: al terminar el giro
    // el cambio a la página real se notaba como un salto. Se usa siempre la copia del DOM.
    const imagen = USAR_LAMINAS ? laminaDePagina(original, ancho, alto) : null;
    if (!imagen) return copiaVisual(original);
    const papel = crear('div', original.className + ' volteo__muestra-raster');
    papel.classList.remove('es-activa', 'volteo__pagina--visible');
    papel.style.backgroundImage = imagen;
    return papel;
  }

  function caraDeTira(lado, papel, ancho, alto, recorte, paso, matizarBordes, margenAlto = 0) {
    const nodo = crear('div', 'volteo__cara volteo__cara--' + lado + ' volteo__tira-' + lado);
    const muestra = papel.cloneNode(true);
    muestra.style.inlineSize = ancho + 'px';
    muestra.style.blockSize = alto + 'px';
    muestra.style.insetInlineStart = -recorte + 'px';
    // El cilindro gira con la diagonal (--volteo-phi); la copia gira al revés para que
    // la parte plana de la hoja quede registrada con la página real.
    muestra.style.insetBlockStart = margenAlto + 'px';
    muestra.style.transformOrigin = (ancho / 2) + 'px ' + (alto / 2) + 'px';
    // El giro contrario se escribe por fotograma en dibujarCurl (sin variables heredadas:
    // una custom property en la hoja obligaría a recalcular el estilo de todas las copias).
    // Luz y sombra cubren la página entera dentro de la copia: la tira las recorta a su
    // franja y nunca pintan fuera del papel. Con tiras finas basta un tono por tira.
    const tinta = null;
    const luz = crear('div', 'volteo__luz-tira');
    const sombra = crear('div', 'volteo__sombra-tira');
    muestra.append(sombra, luz);
    const bordes = [{ luz, sombra }];
    nodo.append(muestra);
    return { nodo, muestra, tinta, bordes };
  }

  function hojaCurva(frente, dorso, direccion, ancho, alto, matizarBordes) {
    const retroceso = direccion < 0 ? ' volteo__hoja--retroceso' : '';
    const nodo = crear('div', 'volteo__hoja volteo__hoja--curl' + retroceso);
    const cilindro = crear('div', 'volteo__cilindro');
    const anverso = papelCurvo(frente, ancho, alto);
    const reverso = papelCurvo(dorso, ancho, alto);
    const reposoFrente = crear('div', 'volteo__cara volteo__reposo');
    const reposoDorso = crear('div', 'volteo__cara volteo__reposo volteo__reposo--dorso volteo__tira-dorso');
    reposoFrente.append(anverso.cloneNode(true));
    reposoDorso.append(reverso.cloneNode(true));
    const paso = ancho / (DOBLE.matches ? 24 : 16);
    // Con la diagonal, el sistema de tiras gira hasta DIAGONAL_MAX: las tiras cubren el
    // rectángulo girado completo para que la esquina tomada sea lo primero que se levanta.
    const giro = DIAGONAL_MAX * Math.PI / 180;
    const anchoCubierto = ancho * Math.cos(giro) + alto * Math.sin(giro);
    const altoCubierto = alto * Math.cos(giro) + ancho * Math.sin(giro);
    const inicioCubierto = (ancho - anchoCubierto) / 2;
    const margenAlto = (altoCubierto - alto) / 2;
    const cantidad = Math.ceil(anchoCubierto / paso);
    const tiras = Array.from({ length: cantidad }, (_, indice) => {
      const tira = crear('div', 'volteo__tira');
      const principio = inicioCubierto + indice * paso - .45;
      const fin = inicioCubierto + (indice + 1) * paso + .45;
      const anchoTira = fin - principio;
      const corteFrente = direccion > 0 ? principio : ancho - fin;
      const frontal = caraDeTira('frente', anverso, ancho, alto, corteFrente, anchoTira, matizarBordes, margenAlto);
      const posterior = caraDeTira('dorso', reverso, ancho, alto, ancho - corteFrente - anchoTira, anchoTira, matizarBordes, margenAlto);
      tira.style.inlineSize = anchoTira + 'px';
      tira.style.blockSize = altoCubierto + 'px';
      tira.style.insetBlockStart = -margenAlto + 'px';
      tira.append(frontal.nodo, posterior.nodo);
      cilindro.append(tira);
      return { nodo: tira, centro: (principio + fin) / 2, medioAncho: anchoTira / 2, frente: frontal, dorso: posterior };
    });
    nodo.append(reposoFrente, reposoDorso, cilindro);
    el.animacion.append(nodo);
    return { nodo, cilindro, tiras, reposoFrente, reposoDorso, matizarBordes, radioDeTira: paso / 2, phi: 0 };
  }

  // ---- Hojas precalentadas ----
  // Copiar ~80 páginas y calcular su estilo tomaba ~110–150 ms justo al empezar el giro
  // (el primer cuadro se trababa). Con el libro quieto se arman ocultas la hoja siguiente
  // y la anterior; al girar solo se hacen visibles.
  let reservas = [];
  let precalentado = 0;

  function claveHoja(frente, dorso, direccion, ancho, alto) {
    return [frente, dorso, direccion, ancho.toFixed(1), alto.toFixed(1), DOBLE.matches].join('|');
  }

  function tomarReserva(clave) {
    const indice = reservas.findIndex((reserva) => reserva.clave === clave);
    if (indice < 0) return null;
    const [{ hoja: hallada }] = reservas.splice(indice, 1);
    hallada.nodo.style.removeProperty('visibility');
    return hallada;
  }

  function descartarReservas() {
    for (const { hoja: sobrante } of reservas) sobrante.nodo.remove();
    reservas = [];
  }

  function programarPrecalentado() {
    clearTimeout(precalentado);
    precalentado = setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(precalentar, { timeout: 600 });
      else precalentar();
    }, 120);
  }

  function precalentar() {
    if (turno || esTapa(actual) || REDUCIDO.matches || zoomActivo()) return;
    const pliego = getComputedStyle(el.pliego);
    const ancho = parseFloat(pliego.width) / (DOBLE.matches ? 2 : 1);
    const alto = parseFloat(pliego.height);
    if (!(ancho > 0 && alto > 0)) return;
    for (const direccion of [1, -1]) {
      const destino = adyacente(actual, direccion);
      if (destino === null || esTapa(destino)) continue;
      const desde = grupo(actual);
      const hasta = grupo(destino);
      const frente = DOBLE.matches ? pareja(desde)[direccion > 0 ? 1 : 0] : desde;
      const dorso = DOBLE.matches ? pareja(hasta)[direccion > 0 ? 0 : 1] : hasta;
      const clave = claveHoja(frente, dorso, direccion, ancho, alto);
      if (reservas.some((reserva) => reserva.clave === clave)) continue;
      const lista = hojaCurva(paginas[frente], paginas[dorso], direccion, ancho, alto, false);
      lista.nodo.style.visibility = 'hidden';
      reservas.push({ clave, hoja: lista });
    }
    // Estilo y maquetación ahora, con el libro quieto, y no en el primer cuadro del giro.
    void el.animacion.offsetHeight;
  }

  function prepararHojas(origen, destino, direccion, ancho, alto) {
    const desde = grupo(origen);
    const hasta = grupo(destino);
    const distancia = Math.abs(hasta - desde);
    const tramos = Math.min(distancia, 4);
    const hojas = [];
    for (let i = 0; i < tramos; i++) {
      const salida = desde + direccion * Math.floor(i * distancia / tramos);
      const llegada = desde + direccion * Math.floor((i + 1) * distancia / tramos);
      const frente = DOBLE.matches ? pareja(salida)[direccion > 0 ? 1 : 0] : salida;
      const dorso = DOBLE.matches ? pareja(llegada)[direccion > 0 ? 0 : 1] : llegada;
      hojas.push(tomarReserva(claveHoja(frente, dorso, direccion, ancho, alto)) ||
        hojaCurva(paginas[frente], paginas[dorso], direccion, ancho, alto, false));
    }
    descartarReservas();
    const ladoFijo = direccion > 0 ? 0 : 1;
    const base = DOBLE.matches ?
      [pareja(desde)[ladoFijo], pareja(hasta)[1 - ladoFijo]] : [destino];
    return { hojas, base: base.filter((pagina) => pagina !== null) };
  }

  function prepararTurno(destino, direccion, arriba = false) {
    const origen = actual;
    const abriendo = esTapa(origen);
    const tapa = abriendo || esTapa(destino);
    const entreTapas = abriendo && esTapa(destino);
    const fundido = entreTapas || REDUCIDO.matches;
    const pliego = getComputedStyle(el.pliego);
    const ancho = parseFloat(pliego.width) / (DOBLE.matches ? 2 : 1);
    const libre = tapa ? (abriendo ? destino : origen) : null;
    const alto = parseFloat(pliego.height);
    const perspectiva = parseFloat(pliego.perspective);
    const tarea = { origen, destino, direccion, tapa, fundido, abriendo, entreTapas, ancho, alto, perspectiva, arriba,
      progreso: 0, ajusteDiagonal: 0, cuadro: 0 };
    el.mesa.classList.add('libro-volteando');
    if (tapa) {
      const cubierta = (abriendo ? origen : destino) === paginas.length ? el.tapaTrasera : el.tapaDelantera;
      tarea.cubierta = cubierta;
      cubierta.camara.classList.add('volteo__camara-tapa--activa');
      aislar(el.portada, true);
      aislar(el.contratapa, true);
      if (entreTapas) {
        const otra = cubierta.trasera ? el.tapaDelantera : el.tapaTrasera;
        otra.camara.classList.add('volteo__camara-tapa--activa');
        el.mesa.classList.add('libro-entre-tapas');
        pintarPaginas([], []);
        tarea.canalesTapa = [
          [el.pliego, 'transform', 'pliego'],
          [cubierta.cubierta, 'transform', 'cubierta'], [cubierta.cara, 'opacity', 'portada'],
          [otra.cubierta, 'transform', 'otraCubierta'], [otra.cara, 'opacity', 'otraCara']
        ];
      } else {
        el.mesa.classList.add(abriendo ? 'libro-abriendo' : 'libro-cerrando');
        pintarPaginas(visibles(libre), visibles(origen));
        tarea.canalesTapa = canalesDeTapa(cubierta, libre);
        actualizarCantos(libre);
      }
    } else if (fundido) {
      pintarPaginas(visibles(destino), visibles(origen));
      tarea.hojas = visibles(origen).map((indice) => hoja(paginas[indice], null,
        'volteo__hoja--fundido' + (DOBLE.matches && indice % 2 ? ' volteo__hoja--retroceso' : '')));
    } else {
      Object.assign(tarea, prepararHojas(origen, destino, direccion, ancho, alto));
      el.sombra.classList.add('volteo__sombra--curl');
      const inicial = grosorCantos(origen);
      const final = grosorCantos(destino);
      tarea.cantos = el.cantos.map((nodo, lado) => {
        const anchoBase = Math.max(1, inicial[lado], final[lado]);
        nodo.style.setProperty('--volteo-grosor', anchoBase + 'px');
        return { nodo, inicio: inicial[lado] / anchoBase, cambio: (final[lado] - inicial[lado]) / anchoBase };
      });
    }
    if (fundido) el.animacion.classList.add('volteo__animacion--fundido');
    turno = tarea;
    dibujar(tarea, 0);
    return tarea;
  }

  function canalesDeTapa(cubierta, indice) {
    const [izquierda, derecha] = DOBLE.matches ? pareja(grupo(indice)) : [null, indice];
    const lados = [
      [el.guardaIzquierda, el.cantos[0], paginas[izquierda]],
      [el.guardaDerecha, el.cantos[1], paginas[derecha]]
    ];
    const ladoTapa = DOBLE.matches && cubierta.trasera ? 0 : 1;
    const canalOpacidad = (nodos, clave) => nodos.filter(Boolean).map((nodo) => [nodo, 'opacity', clave]);
    return [
      [el.pliego, 'transform', 'pliego'], [cubierta.cubierta, 'transform', 'cubierta'],
      [cubierta.cara, 'opacity', 'portada'], [cubierta.dorso, 'opacity', 'dorso'], [cubierta.canto, 'opacity', 'canto'],
      [cubierta.luz, 'transform', 'luz'], [cubierta.luz, 'opacity', 'brillo'],
      [cubierta.sombra, 'transform', 'sombra'], [cubierta.sombra, 'opacity', 'densidad'],
      [el.barra, 'opacity', 'barra'], [el.pasos, 'opacity', 'flechas'],
      ...canalOpacidad([el.ambienteTapa, el.lomo, ...lados[1 - ladoTapa]], 'izquierda'),
      ...canalOpacidad(lados[ladoTapa], 'derecha'),
      ...cubierta.texturas.flatMap(({ vector, raster }) => [[vector, 'opacity', 'vector'], [raster, 'opacity', 'textura']])
    ];
  }

  function entreCeroYUno(valor) {
    return Math.max(0, Math.min(1, valor));
  }

  function curvaTapa(x) {
    let inicio = 0;
    let fin = 1;
    for (let i = 0; i < 14; i++) {
      const t = (inicio + fin) / 2;
      const inverso = 1 - t;
      const tiempo = 3 * inverso * inverso * t * .16 + 3 * inverso * t * t * .30 + t ** 3;
      if (tiempo < x) inicio = t;
      else fin = t;
    }
    return 1 - (1 - (inicio + fin) / 2) ** 3;
  }

  function fotogramaTapa(tarea, progreso) {
    const tiempo = tarea.abriendo ? progreso : 1 - progreso;
    const sentido = tarea.cubierta.trasera ? -1 : 1;
    const desplazamiento = DOBLE.matches ? -sentido * tarea.ancho / 2 : 0;
    if (tarea.entreTapas) {
      const aparece = escalon(progreso);
      return {
        pliego: 'translateX(0px)', cubierta: 'translateX(' + desplazamiento + 'px)',
        otraCubierta: 'translateX(' + (-desplazamiento) + 'px)', portada: 1 - aparece, otraCara: aparece
      };
    }
    if (tarea.fundido) {
      const aparece = escalon(tiempo);
      return {
        pliego: 'translateX(0px)', cubierta: 'translate3d(' + desplazamiento + 'px,0,0) rotateY(0deg)',
        portada: 1 - aparece, dorso: 0, canto: 0, luz: 'translateX(-110%)', brillo: 0,
        sombra: 'scaleX(1)', densidad: 0, barra: aparece, flechas: aparece,
        izquierda: aparece, derecha: aparece, vector: 1, textura: 0
      };
    }

    const anticipacion = escalon(tiempo / .08);
    const giro = entreCeroYUno((tiempo - .08) / .82);
    const angulo = tiempo <= .08 ? .006 + 2.494 * anticipacion :
      tiempo < .9 ? 2.5 + 177.5 * curvaTapa(giro ** 1.55) :
        180 + 1.65 * Math.sin(Math.PI * entreCeroYUno((tiempo - .9) / .1));
    const fase = escalon((tiempo - .08) / .78);
    const seno = Math.max(0, Math.sin(angulo * Math.PI / 180));
    // El canto libre nunca se acerca más que la tapa en reposo: reutiliza la misma escala de raster.
    const profundidad = -tarea.ancho * seno;
    const alzada = -2.5 * anticipacion * (1 - escalon((tiempo - .08) / .11));
    return {
      pliego: 'translateX(' + (desplazamiento * (1 - fase)) + 'px)',
      cubierta: 'translate3d(0,' + alzada + 'px,' + profundidad + 'px) rotateY(' + (-sentido * angulo) + 'deg)',
      portada: .999,
      dorso: 1 - escalon((tiempo - .82) / .18),
      canto: seno ** .62,
      luz: 'translateX(' + (62.5 + sentido * (-167.5 + 335 * entreCeroYUno((tiempo - .07) / .40))) +
        '%) rotate(' + (-7 * sentido) + 'deg)',
      brillo: .67 * Math.sin(Math.PI * entreCeroYUno((tiempo - .08) / .42)),
      sombra: 'scaleX(' + (.07 + .93 * (1 - fase)) + ')',
      densidad: .62 * escalon((tiempo - .08) / .12) * (1 - fase),
      barra: escalon((tiempo - .72) / .22),
      flechas: escalon((tiempo - .79) / .21),
      izquierda: escalon((tiempo - .12) / .52),
      derecha: 1, vector: 0, textura: 1
    };
  }

  function dibujarTapa(tarea, progreso) {
    const foto = fotogramaTapa(tarea, progreso);
    for (const [nodo, propiedad, clave] of tarea.canalesTapa) nodo.style[propiedad] = foto[clave];
  }

  function animarTapa(tarea, final, duracion, aceptar) {
    const desde = tarea.progreso;
    const cuadros = Array.from({ length: 37 }, (_, i) => {
      const offset = i / 36;
      return { offset, foto: fotogramaTapa(tarea, desde + (final - desde) * offset) };
    });
    const canalesMoviles = tarea.canalesTapa.filter(([, , clave]) =>
      cuadros.some(({ foto }) => foto[clave] !== cuadros[0].foto[clave]));
    tarea.animacionesTapa = canalesMoviles.map(([nodo, propiedad, clave]) => {
      const animacion = nodo.animate(cuadros.map(({ offset, foto }) => ({ offset, [propiedad]: foto[clave] })),
        { duration: duracion, easing: 'linear', fill: 'both' });
      animacion.pause();
      animacion.currentTime = 0;
      return animacion;
    });
    // Compone la primera pose con la línea de tiempo detenida antes de arrancar todos los canales.
    tarea.cuadro = requestAnimationFrame(() => {
      tarea.cuadro = requestAnimationFrame(() => {
        for (const animacion of tarea.animacionesTapa) animacion.play();
      });
    });
    Promise.all(tarea.animacionesTapa.map((animacion) => animacion.finished)).then(() => {
      if (turno === tarea) terminar(tarea, aceptar);
    }, () => { /* Se canceló al cambiar el tamaño o la preferencia de movimiento. */ });
  }

  function escalon(valor) {
    const tramo = entreCeroYUno(valor);
    return tramo * tramo * (3 - 2 * tramo);
  }

  function perfilCilindrico(ancho, avance) {
    const radio = ancho * (.12 - .04 * avance);
    const vuelta = Math.PI * radio;
    const pliegue = ancho * (1 - avance) - vuelta * escalon((avance - .67) / .33);
    const asiento = escalon((avance - .84) / .16);
    // Al asentarse el dorso queda registrado con el lomo y pierde altura sobre la hoja inferior.
    return { radio, vuelta, pliegue, elevacion: 1 - asiento, registro: vuelta * asiento };
  }

  function posicionEnvuelta(perfil, distancia, seno) {
    return perfil.pliegue + perfil.radio * seno - Math.max(0, distancia - perfil.vuelta) + perfil.registro;
  }

  function distanciaBorde(ancho, avance) {
    const perfil = perfilCilindrico(ancho, avance);
    const distancia = ancho - perfil.pliegue;
    const angulo = Math.min(Math.PI, distancia / perfil.radio);
    return ancho - posicionEnvuelta(perfil, distancia, Math.sin(angulo));
  }

  function avanceDelPuntero(ancho, recorrido) {
    if (recorrido <= 0) return 0;
    let menor = 0;
    let mayor = .88;
    // Inversión del recorrido del borde libre. La hoja consume arco antes de avanzar en X.
    for (let i = 0; i < 12; i++) {
      const medio = (menor + mayor) / 2;
      if (distanciaBorde(ancho, medio) < recorrido) menor = medio;
      else mayor = medio;
    }
    return (menor + mayor) / 2;
  }

  function diagonalNatural(tarea, avance) {
    const abrir = 1 - (1 - entreCeroYUno(avance / .22)) ** 2;
    const asentar = escalon((avance - .48) / .44);
    return tarea.direccion * (tarea.arriba ? -1 : 1) * 13 * abrir * (1 - asentar);
  }

  function orientarBanda(nodo, ancho, alto, x, y, angulo, escala, opacidad) {
    nodo.style.transform = 'translate3d(' + (x - ancho / 2) + 'px,' + (y - alto * 1.225) +
      'px,0) rotate(' + angulo + 'rad) scaleX(' + escala + ')';
    nodo.style.opacity = opacidad;
  }

  function luzDelBorde(borde, angulo, dorso) {
    if (borde.angulo === angulo) return;
    borde.angulo = angulo;
    const seno = Math.sin(angulo);
    const cresta = Math.exp(-(((angulo - (dorso ? 1.72 : 1.31)) / .58) ** 2));
    const sombra = (1 - cresta) * seno * (dorso ? .34 : .26);
    // Opacidades redondeadas: solo se escribe el estilo cuando el cambio es visible.
    const luz = Math.round(cresta * seno * (dorso ? .29 : .24) * 200) / 200;
    const oscuro = Math.round(sombra * 200) / 200;
    if (borde.luzValor !== luz) { borde.luzValor = luz; borde.luz.style.opacity = luz; }
    if (borde.sombraValor !== oscuro) { borde.sombraValor = oscuro; borde.sombra.style.opacity = oscuro; }
  }

  function dibujarCurl(tarea, progreso) {
    const { ancho, alto, direccion, hojas } = tarea;
    if (progreso === 0 || progreso === 1) {
      // Los extremos los pinta la página canónica, con exactamente su tipografía y su material.
      const paginasActivas = visibles(tarea.origen);
      const paginasPintadas = progreso === 0 ? paginasActivas : visibles(tarea.destino);
      pintarPaginas(paginasPintadas, paginasActivas);
      tarea.basePintada = false;
      el.animacion.style.opacity = 0;
      el.sombra.style.opacity = 0;
      return;
    }
    const tramo = hojas.length > 1 ? .40 : 1;
    const espacio = hojas.length > 1 ? (1 - tramo) / (hojas.length - 1) : 0;
    const avances = hojas.map((_, indice) => entreCeroYUno((progreso - indice * espacio) / tramo));
    const primeraPendiente = avances.indexOf(0);
    const ultimaAsentada = avances.lastIndexOf(1);
    let sombraTrazada = false;
    hojas.forEach((hojaActual, indice) => {
      const avance = avances[indice];
      const diagonal = diagonalNatural(tarea, avance) + (indice === 0 ? tarea.ajusteDiagonal : 0);
      // Una hoja antes o después del arco es un solo plano. Así se solapan los pliegues del
      // abanico sin componer las tiras de hojas que todavía están inmóviles o ya se asentaron.
      const enCurva = avance < 1 && (avance > 0 || diagonal !== 0);
      const frentePlano = !enCurva && indice === primeraPendiente;
      const dorsoPlano = indice === ultimaAsentada;
      if (hojaActual.enCurva !== enCurva) hojaActual.cilindro.style.opacity = enCurva ? 1 : 0;
      if (hojaActual.frentePlano !== frentePlano) hojaActual.reposoFrente.style.opacity = frentePlano ? 1 : 0;
      if (hojaActual.dorsoPlano !== dorsoPlano) hojaActual.reposoDorso.style.opacity = dorsoPlano ? 1 : 0;
      Object.assign(hojaActual, { enCurva, frentePlano, dorsoPlano });
      if (!enCurva || (hojaActual.avance === avance && hojaActual.diagonal === diagonal)) return;
      hojaActual.avance = avance;
      hojaActual.diagonal = diagonal;
      const perfil = perfilCilindrico(ancho, avance);
      const orden = ((hojas.length - indice) * (1 - avance) + (indice + 1) * avance) * .65;
      // El eje del pliegue gira con la diagonal: la esquina tomada se levanta primero.
      // Las copias de cada tira giran al revés (--volteo-phi), así la parte plana no se mueve.
      // El pliegue no puede cruzar el lomo: cuanto más cerca está, más vertical debe quedar
      // (si no, la punta de la hoja se sale del libro). |tan φ| ≤ distancia al lomo / (alto/2).
      // Además la diagonal se apaga al avanzar: la parte ya volteada es ancha y, reflejada en un
      // pliegue inclinado, sobresaldría por arriba o por abajo del libro.
      const limite = Math.min(DIAGONAL_MAX, Math.atan(Math.max(0, perfil.pliegue) / (alto * .5)) * 180 / Math.PI) *
        (1 - escalon((avance - .12) / .38));
      const phi = Math.max(-limite, Math.min(limite, diagonal));
      const phiRedondo = Math.round(phi * 40) / 40;
      if (hojaActual.phi !== phiRedondo) {
        hojaActual.phi = phiRedondo;
        const giroFrente = 'rotate(' + (-phiRedondo) + 'deg)';
        const giroDorso = 'rotate(' + phiRedondo + 'deg)';
        for (const tira of hojaActual.tiras) {
          tira.frente.muestra.style.transform = giroFrente;
          tira.dorso.muestra.style.transform = giroDorso;
        }
      }
      hojaActual.cilindro.style.transform = 'translateZ(' + orden + 'px) rotate(' + phiRedondo + 'deg)';

      for (const tira of hojaActual.tiras) {
        const distancia = tira.centro - perfil.pliegue;
        const angulo = Math.min(Math.PI, Math.max(0, distancia / perfil.radio));
        const seno = Math.sin(angulo);
        const coseno = Math.cos(angulo);
        if (distancia >= 0 || tira.angulo !== 0) {
          const u = distancia < 0 ? tira.centro : posicionEnvuelta(perfil, distancia, seno);
          const x = direccion > 0 ? u : ancho - u;
          const z = perfil.radio * (1 - coseno) * perfil.elevacion;
          const tangente = Math.atan2(seno * perfil.elevacion, coseno);
          const cerca = orden + z + Math.abs(Math.sin(tangente)) * tira.medioAncho;
          // La proyección de la arista más próxima conserva la altura exacta de la página.
          const encuadre = 1 - cerca / tarea.perspectiva;
          tira.nodo.style.transform = 'translate3d(' + (x - tira.medioAncho) +
            'px,0,' + z + 'px) rotateY(' + (-direccion * tangente) + 'rad) scaleY(' + encuadre + ')';
        }

        const anchoAngular = hojaActual.radioDeTira * direccion;
        const inicio = hojaActual.matizarBordes ? Math.min(Math.PI, Math.max(0, (distancia - anchoAngular) / perfil.radio)) : angulo;
        const fin = hojaActual.matizarBordes ? Math.min(Math.PI, Math.max(0, (distancia + anchoAngular) / perfil.radio)) : angulo;
        if (angulo < 2.12) {
          luzDelBorde(tira.frente.bordes[0], inicio, false);
          if (hojaActual.matizarBordes) luzDelBorde(tira.frente.bordes[1], fin, false);
        }
        if (angulo > 1.05) {
          luzDelBorde(tira.dorso.bordes[0], fin, true);
          if (hojaActual.matizarBordes) luzDelBorde(tira.dorso.bordes[1], inicio, true);
        }
        tira.angulo = angulo;
      }

      if (!sombraTrazada) {
        sombraTrazada = true;
        const arco = Math.sin(Math.PI * avance) * perfil.elevacion;
        const lado = DOBLE.matches && direccion > 0 ? ancho : 0;
        const eje = direccion > 0 ? perfil.pliegue : ancho - perfil.pliegue;
        orientarBanda(el.sombra, ancho, alto, lado + eje + direccion * perfil.radio * .35, alto * .5,
          diagonal * Math.PI / 180, .13 + .40 * arco, .73 * arco);
      }
    });
    if (!sombraTrazada) el.sombra.style.opacity = 0;
    el.animacion.style.opacity = 1;
    if (!tarea.basePintada) {
      pintarPaginas(tarea.base, visibles(tarea.origen));
      tarea.basePintada = true;
    }
  }

  function dibujar(tarea, progreso) {
    tarea.progreso = progreso;
    if (tarea.tapa) {
      dibujarTapa(tarea, progreso);
      return;
    }
    if (tarea.fundido) {
      el.animacion.style.opacity = 1 - progreso;
      return;
    }

    for (const canto of tarea.cantos || []) {
      canto.nodo.style.transform = 'scaleX(' + (canto.inicio + canto.cambio * progreso) + ')';
    }
    dibujarCurl(tarea, progreso);
  }

  function retirarTurno(tarea) {
    cancelAnimationFrame(tarea.cuadro);
    el.animacion.replaceChildren();
    el.animacion.style.removeProperty('opacity');
    el.animacion.classList.remove('volteo__animacion--fundido');
    el.sombra.removeAttribute('style');
    el.sombra.classList.remove('volteo__sombra--curl');
    for (const animacion of tarea.animacionesTapa || []) animacion.cancel();
    for (const [nodo, propiedad] of tarea.canalesTapa || []) nodo.style.removeProperty(propiedad);
    for (const canto of el.cantos) canto.style.removeProperty('transform');
    if (tarea.tapa) {
      for (const cubierta of [el.tapaDelantera, el.tapaTrasera]) {
        cubierta.camara.classList.remove('volteo__camara-tapa--activa');
      }
    }
    el.mesa.classList.remove('libro-volteando', 'libro-abriendo', 'libro-cerrando', 'libro-entre-tapas');
    turno = null;
    reservas = [];
    programarPrecalentado();
  }

  function terminar(tarea, aceptar) {
    if (tarea.tapa) tapaProtegidaHasta = performance.now() + PAUSA_TAPA_MS;
    retirarTurno(tarea);
    const destino = solicitudActual;
    solicitudActual = null;
    if (aceptar) confirmar(destino);
    else {
      estadoTapa(actual);
      pintarReposo(actual);
      actualizarCantos(actual);
    }
    if (pendiente) {
      const siguiente = pendiente;
      pendiente = null;
      solicitar(siguiente);
    }
  }

  function animar(tarea, final, duracion, aceptar, completar = terminar) {
    cancelAnimationFrame(tarea.cuadro);
    if (tarea.tapa) {
      animarTapa(tarea, final, duracion, aceptar);
      return;
    }
    const desde = tarea.progreso;
    const ajusteDiagonal = tarea.ajusteDiagonal;
    // Reloj virtual: arranca en el primer cuadro pintado y avanza como mucho 1/40 s por
    // cuadro. Si el navegador tarda en preparar las tiras, la hoja se demora en lugar de
    // saltar a mitad del giro (eso era lo que se veía "trabado").
    let transcurrido = 0;
    let previo = null;
    function cuadro(tiempo) {
      if (previo !== null) transcurrido += Math.min(25, Math.max(0, tiempo - previo));
      previo = tiempo;
      const tramo = entreCeroYUno(transcurrido / duracion);
      let curva = tramo;
      if (!tarea.fundido) {
        // Monótona y con velocidad final cero: la hoja nunca retrocede y el último cuadro
        // animado queda registrado con la página real (sin salto al reemplazarla).
        const suave = tramo * tramo * tramo * (tramo * (6 * tramo - 15) + 10);
        const salida = 1 - (1 - tramo) ** 3;
        curva = tarea.pista ? escalon(tramo) : .6 * suave + .4 * salida;
      }
      tarea.ajusteDiagonal = ajusteDiagonal * (1 - curva);
      dibujar(tarea, desde + (final - desde) * curva);
      if (tramo === 1) completar?.(tarea, aceptar);
      else tarea.cuadro = requestAnimationFrame(cuadro);
    }
    tarea.cuadro = requestAnimationFrame(cuadro);
  }

  function solicitud(hash, recibirFoco) {
    let id;
    try {
      id = decodeURIComponent(hash.replace(/^#/, ''));
    } catch {
      id = '';
    }
    const nodo = document.getElementById(id);
    const pagina = nodo?.closest('.pagina');
    const indice = id === 'contratapa' ? paginas.length : numeros.get(pagina?.id) ?? -1;
    return { indice, ancla: !esTapa(indice) && nodo !== pagina ? nodo : null, enfocar: recibirFoco };
  }

  function escribirHash(hash) {
    if (location.hash === hash) return;
    try {
      history.pushState(null, '', hash);
    } catch {
      location.hash = hash;
    }
  }

  function solicitar(destino) {
    indiceAbierto(false, true);
    quitarPista();
    if (turno) {
      pendiente = destino;
      if (gesto) soltarGesto({ pointerId: gesto.id }, true);
      return;
    }
    if (actual === destino.indice || (!esTapa(actual) && !esTapa(destino.indice) && grupo(actual) === grupo(destino.indice))) {
      confirmar(destino);
      return;
    }
    solicitudActual = destino;
    const tarea = prepararTurno(destino.indice, Math.sign(destino.indice - actual));
    const duracion = tarea.fundido ? 210 : tarea.tapa ? DURACION_TAPA_MS : tarea.hojas.length > 1 ? 990 : 900;
    animar(tarea, 1, duracion, true);
  }

  function ir(indice) {
    if (indice === null) return;
    const hash = '#' + idDestino(indice);
    escribirHash(hash);
    solicitar(solicitud(hash, true));
  }

  function mostrarPista(evento) {
    if (evento.pointerType !== 'mouse' || turno || REDUCIDO.matches || tapaProtegida() || zoomActivo() ||
        document.body.classList.contains('indice-abierto')) return;
    const zona = evento.currentTarget;
    const direccion = Number(zona.dataset.direccion);
    const destino = adyacente(actual, direccion);
    if (destino === null || esTapa(destino) || esTapa(actual)) return;
    const tarea = prepararTurno(destino, direccion, zona.classList.contains('volteo__control--arriba'));
    tarea.pista = zona;
    animar(tarea, .145, 170, false, null);
  }

  function guardarPista(evento) {
    if (turno?.pista === evento.currentTarget) animar(turno, 0, 150, false);
  }

  function quitarPista() {
    if (turno?.pista) terminar(turno, false);
  }

  function iniciarGesto(evento) {
    if (actual < 0 || !evento.isPrimary || evento.button !== 0 || tapaProtegida() || zoomActivo()) return;
    const zona = evento.currentTarget;
    const pista = turno?.pista === zona ? turno : null;
    if (!pista) quitarPista();
    if (turno && !pista) return;
    const direccion = Number(zona.dataset.direccion);
    const destino = adyacente(actual, direccion);
    if (destino === null) return;
    zona.setPointerCapture(evento.pointerId);
    const tarea = pista || prepararTurno(destino, direccion, zona.classList.contains('volteo__control--arriba'));
    cancelAnimationFrame(tarea.cuadro);
    tarea.cuadro = 0;
    tarea.pista = null;
    gesto = {
      id: evento.pointerId, tarea, destino, x: evento.clientX, y: evento.clientY,
      ultimoX: evento.clientX, tiempo: evento.timeStamp, velocidad: 0,
      arrastro: false, avance: tarea.progreso, recorrido: 0,
      inicioX: distanciaBorde(tarea.ancho, tarea.progreso)
    };
  }

  function moverGesto(evento) {
    if (!gesto || gesto.id !== evento.pointerId) return;
    const arrastre = gesto;
    const tarea = arrastre.tarea;
    const distancia = (arrastre.x - evento.clientX) * tarea.direccion;
    const vertical = evento.clientY - arrastre.y;
    arrastre.arrastro ||= Math.hypot(distancia, vertical) > 8;
    const tiempo = evento.timeStamp - arrastre.tiempo;
    if (tiempo > 0) {
      const velocidad = (arrastre.ultimoX - evento.clientX) * tarea.direccion / tiempo;
      arrastre.velocidad = arrastre.velocidad * 0.4 + velocidad * 0.6;
    }
    arrastre.ultimoX = evento.clientX;
    arrastre.tiempo = evento.timeStamp;
    const recorrido = distancia + arrastre.inicioX;
    arrastre.recorrido = recorrido / tarea.ancho;
    if (tarea.tapa || tarea.fundido) arrastre.avance = entreCeroYUno(arrastre.recorrido / 2);
    else {
      arrastre.avance = avanceDelPuntero(tarea.ancho, recorrido);
      const grados = -tarea.direccion * Math.atan2(vertical, Math.max(tarea.ancho * .1, recorrido)) * 180 / Math.PI;
      const diagonal = Math.max(-14, Math.min(14, grados)) * Math.min(1, arrastre.avance * 7);
      tarea.ajusteDiagonal = diagonal - diagonalNatural(tarea, arrastre.avance);
    }
    if (!arrastre.arrastro || tarea.cuadro) return;
    tarea.cuadro = requestAnimationFrame(() => {
      tarea.cuadro = 0;
      dibujar(tarea, arrastre.avance);
    });
  }

  function soltarGesto(evento, cancelado) {
    if (!gesto || gesto.id !== evento.pointerId) return;
    const { tarea, destino, arrastro, recorrido, tiempo, velocidad } = gesto;
    gesto = null;
    const umbral = DOBLE.matches ? .80 : .46;
    const impulso = evento.timeStamp - tiempo < 120 && velocidad > .52 && recorrido > umbral * .43;
    const aceptado = !cancelado && (!arrastro || recorrido >= umbral || impulso);
    if (aceptado) {
      const hash = '#' + idDestino(destino);
      solicitudActual = solicitud(hash, true);
      escribirHash(hash);
    }
    const resto = aceptado ? 1 - tarea.progreso : tarea.progreso;
    const duracion = tarea.fundido ? 180 : Math.max(195, (tarea.tapa ? DURACION_TAPA_MS : 900) * resto);
    animar(tarea, aceptado ? 1 : 0, duracion, aceptado);
  }

  function reajustar() {
    quitarPista();
    if (gesto) {
      gesto = null;
      terminar(turno, false);
    } else if (turno) terminar(turno, Boolean(solicitudActual));
    else {
      const abiertas = pintarReposo(actual);
      actualizarCantos(actual);
      actualizarPasos();
      if (!esTapa(actual)) registrarVistas(abiertas);
    }
    if (!el.indice.inert) paginarIndice();
  }

  function imprimir() {
    quitarPista();
    if (esTapa(actual) || turno) return;
    indiceAbierto(false);
    const pagina = paginas[actual];
    document.body.classList.add('imprimiendo-pagina');
    pagina.classList.add('se-imprime');
    function limpiar() {
      document.body.classList.remove('imprimiendo-pagina');
      pagina.classList.remove('se-imprime');
    }
    window.addEventListener('afterprint', limpiar, { once: true });
    try {
      window.print();
    } catch {
      window.removeEventListener('afterprint', limpiar);
      limpiar();
    }
  }

  function tapaProtegida() {
    return turno?.tapa || performance.now() < tapaProtegidaHasta;
  }

  function zoomActivo() {
    return document.body.classList.contains('zoom-activo');
  }

  function bloquearEntrada(evento) {
    evento.preventDefault();
    evento.stopImmediatePropagation();
  }

  function filtrarPunteroDeTapa(evento) {
    const id = evento.pointerId;
    if (evento.type === 'pointerdown') {
      ultimoSoltadoBloqueado = null;
      punterosBloqueados.delete(id);
      if (!tapaProtegida()) return;
      punterosBloqueados.add(id);
    } else {
      const inicioBloqueado = punterosBloqueados.delete(id);
      if (evento.type === 'pointercancel' || gesto?.id === id) return;
      if (!inicioBloqueado && !tapaProtegida()) return;
      ultimoSoltadoBloqueado = id;
    }
    bloquearEntrada(evento);
  }

  function filtrarClicDeTapa(evento) {
    // Un puntero pulsado durante la pausa puede soltarse cuando el libro ya está habilitado.
    const liberacionBloqueada = ultimoSoltadoBloqueado !== null && evento.detail > 0 &&
      (!(evento.pointerId > 0) || evento.pointerId === ultimoSoltadoBloqueado);
    const zonaConZoom = zoomActivo() && evento.target instanceof Element && evento.target.closest('.volteo__control, .paso');
    if (tapaProtegida() || liberacionBloqueada || zonaConZoom) bloquearEntrada(evento);
  }

  function registrarEventos() {
    window.addEventListener('hashchange', () => solicitar(solicitud(location.hash, true)));
    for (const tipo of ['pointerdown', 'pointerup', 'pointercancel']) {
      document.addEventListener(tipo, filtrarPunteroDeTapa, true);
    }
    for (const tipo of ['click', 'dblclick', 'auxclick']) {
      document.addEventListener(tipo, filtrarClicDeTapa, true);
    }
    document.addEventListener('click', (evento) => {
      if (evento.defaultPrevented || evento.button !== 0 || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      const enlace = evento.target.closest('a[href^="#"]');
      if (!enlace || enlace.target || enlace.hasAttribute('download')) return;
      const hash = enlace.getAttribute('href');
      const destino = solicitud(hash, true);
      if (hash !== '#portada' && destino.indice < 0) return;
      evento.preventDefault();
      escribirHash(hash);
      solicitar(destino);
    });
    document.addEventListener('keydown', (evento) => {
      if (tapaProtegida() && ['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(evento.key)) {
        bloquearEntrada(evento);
        return;
      }
      if (evento.key === 'Escape') {
        indiceAbierto(false, true);
        if (gesto) soltarGesto({ pointerId: gesto.id }, true);
        return;
      }
      if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.defaultPrevented) return;
      if (evento.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      if (document.body.classList.contains('indice-abierto')) return;
      if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
      evento.preventDefault();
      if (!evento.repeat) ir(adyacente(pendiente?.indice ?? solicitudActual?.indice ?? actual, evento.key === 'ArrowRight' ? 1 : -1));
    });
    document.addEventListener('cartilla:ruta', (evento) => {
      guardar('ruta', evento.detail);
      pintarRuta(evento.detail);
    });
    document.addEventListener('cartilla:zoom', (evento) => {
      if (evento.detail?.nivel <= 1 || !zoomActivo()) return;
      quitarPista();
      if (gesto) soltarGesto({ pointerId: gesto.id }, true);
    });
    el.botonIndice.addEventListener('click', () => indiceAbierto(el.indice.inert, true));
    el.velo.addEventListener('click', () => indiceAbierto(false, true));
    el.tema.addEventListener('click', () => {
      const nuevo = document.body.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
      guardar('tema', nuevo);
      tema(nuevo);
    });
    el.imprimir?.addEventListener('click', imprimir);
    window.addEventListener('resize', reajustar);
    REDUCIDO.addEventListener('change', reajustar);
  }

  // Publica el 1 % del ancho real de una hoja: márgenes y escala del texto dependen de la
  // hoja, no de la pantalla. Las copias de las tiras lo heredan (viven dentro de #paginas).
  function medirHoja() {
    const ancho = el.pliego.clientWidth / (DOBLE.matches ? 2 : 1);
    if (ancho > 0) el.pliego.style.setProperty('--hoja-u', (ancho / 100).toFixed(3) + 'px');
  }

  // Ir a una página escribiendo su número (el folio impreso en la hoja)
  function prepararIrPagina() {
    if (!el.irForm || !el.irCampo) return;
    el.irCampo.setAttribute('aria-label', 'Número de página, de 1 a ' + paginas.length);
    el.irCampo.addEventListener('input', () => {
      el.irCampo.value = el.irCampo.value.replace(/\D/g, '');
      el.irCampo.removeAttribute('aria-invalid');
    });
    el.irForm.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const numero = parseInt(el.irCampo.value, 10);
      if (!Number.isInteger(numero) || numero < 1 || numero > paginas.length) {
        el.irCampo.setAttribute('aria-invalid', 'true');
        el.anuncio.textContent = 'Escriba un número de página entre 1 y ' + paginas.length + '.';
        el.irCampo.select();
        return;
      }
      el.irCampo.removeAttribute('aria-invalid');
      el.irCampo.value = '';
      el.irCampo.blur();
      ir(numero - 1);
    });
  }

  function iniciar() {
    const selectores = {
      mesa: '#mesa', pliego: '#paginas', portada: '#portada', contratapa: '#contratapa',
      libro: '#libro', barra: '.barra',
      contenido: '#contenido', indice: '#indice', listas: '#indice-listas', ruta: '#indice-ruta', botonIndice: '#boton-indice',
      velo: '#velo', tema: '#boton-tema', imprimir: '#boton-imprimir', ubicacion: '#ubicacion', irForm: '#ir-pagina', irCampo: '#ir-pagina-numero',
      progreso: '#progreso-barra', progresoTexto: '#progreso-texto', anuncio: '#anuncio',
      anterior: '#paso-ant', siguiente: '#paso-sig'
    };
    for (const [nombre, selector] of Object.entries(selectores)) el[nombre] = document.querySelector(selector);
    if (!el.pliego || !el.mesa) return;
    paginas = Array.from(el.pliego.querySelectorAll(':scope > .pagina'));
    if (!paginas.length) return;
    numeros = new Map(paginas.map((pagina, indice) => [pagina.id, indice]));
    tituloOriginal = document.title;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    prepararPliego();
    medirHoja();
    if ('ResizeObserver' in window) new ResizeObserver(medirHoja).observe(el.pliego);
    prepararTexturasDeTapa(el.tapaDelantera);
    prepararTexturasDeTapa(el.tapaTrasera);
    prepararIndice();
    indiceAbierto(false);
    pintarRuta(leer('ruta', null));
    tema(leer('tema', 'claro'));
    registrarEventos();
    prepararIrPagina();
    document.fonts?.addEventListener('loadingdone', () => paginas.forEach((pagina) => laminas.delete(pagina)));
    document.body.classList.add('iniciado');
    confirmar(solicitud(location.hash, false));
    programarPrecalentado();
  }

  // js/paginador.js reparte el contenido en hojas antes de armar el libro
  const arrancar = () => (window.cartillaPaginada ? window.cartillaPaginada.then(iniciar, iniciar) : iniciar());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar, { once: true });
  else arrancar();
}());
