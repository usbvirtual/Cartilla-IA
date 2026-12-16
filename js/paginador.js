/* Paginador de la cartilla (Claude).
   docs/generar_cartilla.py escribe cada apartado en UNA página fluida (.pagina--fluida).
   Antes de que js/libro.js arme el libro, este script reparte su contenido en hojas de
   proporción carta: mide en una hoja de referencia y crea páginas de continuación
   (id «s3-2», «s3-3»…, data-continua="s3"). Toda la tipografía del contenido está en cqw
   (css/contenido.css), así que la paginación no depende del tamaño de la pantalla.
   libro.js espera la promesa window.cartillaPaginada antes de iniciar. */
(function () {
  'use strict';
  const ANCHO = 600;          // ancho de la hoja de referencia, en px
  const HOLGURA = 0.06;       // margen de seguridad (6 % del alto útil)
  const ENCABEZADOS = 'h2, h3, .rotulo-prompt, .rotulo-resultado, .subtitulo-ficha, .antesala';
  const ESCALAS = [0.96, 0.92, 0.88];  // si la última hoja queda casi vacía, se prueba letra algo menor
  const MINIMO_ULTIMA = 0.45;           // ocupación mínima deseable de la última hoja

  function desborda(cuerpo) {
    // El cuerpo es flexible (ocupa el alto útil): se mide hasta el borde inferior del último bloque
    const ultimo = cuerpo.lastElementChild;
    if (!ultimo) return false;
    const caja = cuerpo.getBoundingClientRect();
    return ultimo.getBoundingClientRect().bottom - caja.top > caja.height * (1 - HOLGURA);
  }

  // Intenta dejar en «cuerpo» la mayor parte posible del bloque (ya añadido al final).
  // Devuelve el resto (nodo nuevo) o null si no se pudo partir.
  function partir(bloque, cuerpo) {
    // Piezas que se leen de un vistazo: no se parten
    if (bloque.matches('.ciclo, .datos-ficha, .tabla--autodiagnostico, .tabla--rutas')) return null;
    // Tablas: por filas, repitiendo el encabezado
    const tabla = bloque.matches('.tabla-contenedor') ? bloque.querySelector('table') : null;
    if (tabla) {
      const filas = Array.from(tabla.tBodies[0].rows);
      if (filas.length < 2) return null;
      const resto = bloque.cloneNode(true);
      const cuerpoResto = resto.querySelector('tbody');
      cuerpoResto.replaceChildren();
      while (desborda(cuerpo) && tabla.tBodies[0].rows.length > 1) {
        cuerpoResto.prepend(tabla.tBodies[0].lastElementChild);
      }
      // sin filas sueltas: al menos dos filas a cada lado del corte
      if (cuerpoResto.rows.length === 1 && tabla.tBodies[0].rows.length > 2) cuerpoResto.prepend(tabla.tBodies[0].lastElementChild);
      if (desborda(cuerpo) || !cuerpoResto.rows.length || tabla.tBodies[0].rows.length < 2) {
        // no caben dos filas: devolverlas todas
        while (cuerpoResto.rows.length) tabla.tBodies[0].append(cuerpoResto.firstElementChild);
        return null;
      }
      return resto;
    }
    // Listas: por elementos
    if (bloque.matches('ul, ol, .tarjetas')) {
      const items = Array.from(bloque.children);
      if (items.length < 2) return null;
      const resto = bloque.cloneNode(false);
      while (desborda(cuerpo) && bloque.children.length > 1) resto.prepend(bloque.lastElementChild);
      if (!bloque.matches('.datos-ficha') && resto.children.length === 1 && bloque.children.length > 2) resto.prepend(bloque.lastElementChild);
      if (desborda(cuerpo) || !resto.children.length || (bloque.children.length < 2 && !bloque.matches('.datos-ficha'))) {
        while (resto.children.length) bloque.append(resto.firstElementChild);
        return null;
      }
      if (bloque.matches('ol')) resto.start = (bloque.start || 1) + bloque.children.length;
      resto.classList.add('continua');
      return resto;
    }
    // Párrafos e instrucciones: por palabras (búsqueda binaria)
    if (bloque.matches('p') && !bloque.matches('.frase-clave, .objetivo, .antesala, .en-practica') && !bloque.querySelector('a, input')) {
      const texto = bloque.textContent;
      const palabras = texto.split(/(\s+)/);
      const html = bloque.innerHTML;
      let lo = 0, hi = palabras.length, mejor = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        bloque.textContent = palabras.slice(0, mid).join('');
        if (desborda(cuerpo)) hi = mid - 1; else { mejor = mid; lo = mid + 1; }
      }
      if (mejor < 12) { bloque.innerHTML = html; return null; } // menos de ~2 líneas: no partir
      // si el párrafo tenía formato, se pierde solo en el corte; se conserva el texto
      bloque.textContent = palabras.slice(0, mejor).join('');
      const resto = bloque.cloneNode(false);
      resto.textContent = palabras.slice(mejor).join('').replace(/^\s+/, '');
      resto.classList.add('continua');
      return resto;
    }
    return null;
  }

  function continuacion(origen, n) {
    const p = document.createElement('article');
    p.className = 'pagina pagina--continua pagina--fluida';
    p.id = origen.id + '-' + n;
    p.dataset.tipo = origen.dataset.tipo;
    if (origen.dataset.seccion) p.dataset.seccion = origen.dataset.seccion;
    if (origen.dataset.escenario) p.dataset.escenario = origen.dataset.escenario;
    p.dataset.continua = origen.id;
    p.dataset.titulo = origen.dataset.titulo + ' (' + n + ')';
    p.setAttribute('aria-label', origen.dataset.titulo + ', página ' + n);
    const cuerpo = document.createElement('div');
    cuerpo.className = 'pagina__cuerpo contenido';
    p.append(cuerpo);
    return p;
  }

  function preparar(p, medidor) {
    medidor.append(p);
    p.classList.add('volteo__pagina--par', 'pagina--midiendo');
    const pie = document.createElement('footer');
    pie.className = 'pagina__pie pie-medida';
    // igual al pie que pone libro.js: botón «Índice» + folio
    pie.innerHTML = '<a class="pagina__volver"><svg viewBox="0 0 24 24" aria-hidden="true"></svg>' +
      '<span class="pagina__volver-texto">Contenido</span></a><span class="pagina__folio">00</span>';
    p.append(pie);
  }
  function soltar(p) {
    p.classList.remove('volteo__pagina--par', 'pagina--midiendo');
    p.querySelector('.pie-medida')?.remove();
  }

  // Ocupación del cuerpo de una hoja (0–1), medida dentro del medidor
  function ocupacion(p) {
    return p._ocupacion || 0;
  }

  // Reparte una copia de los bloques en hojas a una escala de letra dada
  function repartir(origen, fuente, escala, medidor) {
    const cola = fuente.map((n) => n.cloneNode(true));
    origen.querySelector('.pagina__cuerpo').replaceChildren();
    const salida = [origen];
    let actual = origen;
    const aplicar = (p) => { if (escala === 1) p.style.removeProperty('--escala'); else p.style.setProperty('--escala', escala); };
    aplicar(actual);
    let cuerpo = actual.querySelector('.pagina__cuerpo');
    preparar(actual, medidor);
    let n = 1;
    const medir = () => {
      const u = cuerpo.lastElementChild;
      const c = cuerpo.getBoundingClientRect();
      actual._ocupacion = u ? (u.getBoundingClientRect().bottom - c.top) / c.height : 0;
    };
    const nuevaHoja = () => {
      medir();
      soltar(actual);
      n += 1;
      actual = continuacion(origen, n);
      aplicar(actual);
      salida.push(actual);
      preparar(actual, medidor);
      cuerpo = actual.querySelector('.pagina__cuerpo');
    };
    while (cola.length) {
      const b = cola.shift();
      cuerpo.append(b);
      if (!desborda(cuerpo)) continue;
      const resto = partir(b, cuerpo);
      if (resto) { cola.unshift(resto); nuevaHoja(); continue; }
      if (cuerpo.children.length === 1) { nuevaHoja(); continue; } // no cabe ni sola: se queda
      b.remove();
      const mover = [b];
      // el título (y su frase de entrada) viajan con el bloque que presentan
      for (;;) {
        const u = cuerpo.lastElementChild;
        if (!u || cuerpo.children.length < 2) break;
        if (u.matches(ENCABEZADOS)) { mover.unshift(u); u.remove(); continue; }
        const prev = u.previousElementSibling;
        if (u.matches('p') && u.textContent.length < 320 && prev && prev.matches('h2, h3') && cuerpo.children.length > 2) {
          mover.unshift(prev, u); u.remove(); prev.remove(); break;
        }
        break;
      }
      cola.unshift(...mover);
      nuevaHoja();
    }
    medir();
    soltar(actual);
    salida.forEach((p) => medidor.append(p)); // se dejan en el medidor hasta decidir
    return salida;
  }

  function paginar() {
    const pliego = document.getElementById('paginas');
    if (!pliego) return;
    const fluidas = Array.from(pliego.querySelectorAll(':scope > .pagina--fluida'));
    if (!fluidas.length) return;
    const medidor = document.createElement('div');
    medidor.className = 'paginador-medidor';
    medidor.setAttribute('aria-hidden', 'true');
    medidor.style.cssText = 'position:absolute;left:-20000px;top:0;visibility:hidden;width:' + ANCHO + 'px;--hoja-u:' + (ANCHO / 100) + 'px';
    pliego.append(medidor);

    for (const origen of fluidas) {
      const marcador = document.createComment('pagina');
      origen.before(marcador);
      const fuente = Array.from(origen.querySelector('.pagina__cuerpo').children);
      origen.querySelector('.pagina__cuerpo').replaceChildren();
      let salida = repartir(origen, fuente, 1, medidor);
      // Fichas: se intenta que cada una quepa en un pliego (2 hojas)
      const esFicha = origen.dataset.tipo === 'capsula';
      if (esFicha && salida.length === 3) {
        for (const escala of [0.95, 0.9, 0.86, 0.82]) {
          const prueba = repartir(origen, fuente, escala, medidor);
          if (prueba.length <= 2) { salida = prueba; break; }
        }
      }
      if (salida.length > 1 && ocupacion(salida[salida.length - 1]) < MINIMO_ULTIMA && !(esFicha && salida.length === 2)) {
        for (const escala of ESCALAS) {
          const prueba = repartir(origen, fuente, escala, medidor);
          if (prueba.length < salida.length) { salida = prueba; break; }
        }
      }
      salida.forEach(soltar);
      marcador.after(...salida);
      marcador.remove();
    }
    medidor.remove();
  }

  // Casillas de las listas de verificación: se recuerdan en este navegador
  function casillas() {
    const CLAVE = 'cartillaIAG:casillas';
    let estado = {};
    try { estado = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (_) { /* sin almacenamiento */ }
    const sincronizar = (clave) => {
      // la hoja visible puede ser una copia del motor de volteo: se marcan todas las casillas con la misma clave
      for (const c of document.querySelectorAll('input.casilla[data-clave="' + clave + '"]')) c.checked = !!estado[clave];
    };
    // estados viejos con Sí y No a la vez: se conserva solo el primero
    const vistos = new Set();
    for (const k of Object.keys(estado).sort()) {
      if (!estado[k]) continue;
      const fila = k.replace(/-c\d+$/, '');
      if (vistos.has(fila)) estado[k] = false; else vistos.add(fila);
    }
    for (const c of document.querySelectorAll('input.casilla')) {
      c.checked = !!estado[c.dataset.clave];
      c.setAttribute('aria-label', (c.closest('tr')?.querySelector('td')?.textContent || 'Marcar') + ': ' +
        (c.closest('td')?.cellIndex === c.closest('tr')?.cells.length - 1 ? 'no' : 'sí'));
    }
    document.addEventListener('change', (e) => {
      const c = e.target;
      if (!c.matches || !c.matches('input.casilla')) return;
      estado[c.dataset.clave] = c.checked;
      // Sí y No son excluyentes en la misma fila: marcar uno desmarca el otro
      if (c.checked) {
        const fila = c.dataset.clave.replace(/-c\d+$/, '-c');
        for (const k of Object.keys(estado)) if (k !== c.dataset.clave && k.startsWith(fila) && estado[k]) { estado[k] = false; sincronizar(k); }
      }
      try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (_) { /* sin almacenamiento */ }
      sincronizar(c.dataset.clave);
    });
    // al voltear, las copias nuevas toman el estado guardado
    document.addEventListener('cartilla:pagina', () => {
      for (const c of document.querySelectorAll('input.casilla')) c.checked = !!estado[c.dataset.clave];
    });
  }

  // Autodiagnóstico del apartado 0: puntos por pregunta, total y ruta sugerida resaltada.
  // Botones (no radios) para que las copias del volteo no compartan grupo con el original.
  function autodiagnostico() {
    const CLAVE = 'cartillaIAG:autodiagnostico';
    const RUTAS = { s1: 'Apartado 1', s3: 'Apartado 3', s6: 'Apartado 6' };
    let resp = {};
    try { resp = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (_) { /* sin almacenamiento */ }
    const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(resp)); } catch (_) { /* sin almacenamiento */ } };
    const pintar = () => {
      const n = Object.keys(resp).length;
      const total = Object.values(resp).reduce((a, b) => a + b, 0);
      for (const b of document.querySelectorAll('button.punto')) {
        const marcado = resp[b.dataset.pregunta] === +b.dataset.valor;
        b.setAttribute('aria-pressed', String(marcado));
        const activo = resp[b.dataset.pregunta] === undefined ? b.dataset.valor === '0' : marcado;
        b.tabIndex = activo ? 0 : -1;
      }
      for (const o of document.querySelectorAll('[data-total]')) o.textContent = String(total);
      for (const s of document.querySelectorAll('[data-estado]')) {
        const nombre = document.querySelector('[data-ruta-rapida] li.es-sugerida .ruta-rapida__nombre');
        s.textContent = n === 6 ? 'Listo: su ruta sugerida es ' + (nombre ? nombre.textContent.replace('✓', '').trim() : '') + '.' : (n ? 'Faltan ' + (6 - n) + ' por responder.' : 'Responda las seis preguntas.');
      }
      for (const fila of document.querySelectorAll('[data-rutas] tbody tr')) {
        const toca = n === 6 && total >= +fila.dataset.min && total <= +fila.dataset.max;
        fila.classList.toggle('es-sugerida', toca);
        if (toca) fila.setAttribute('aria-current', 'true'); else fila.removeAttribute('aria-current');
      }
      for (const li of document.querySelectorAll('[data-ruta-rapida] li')) {
        const toca = n === 6 && total >= +li.dataset.min && total <= +li.dataset.max;
        li.classList.toggle('es-sugerida', toca);
        if (toca) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
      }
      const nivel = document.querySelector('[data-ruta-rapida] li.es-sugerida');
      for (const ir of document.querySelectorAll('[data-ir]')) {
        ir.hidden = !nivel;
        if (nivel) {
          ir.href = '#' + nivel.dataset.inicio;
          ir.textContent = 'Empezar en el ' + (RUTAS[nivel.dataset.inicio] || 'apartado sugerido') + ' →';
        }
      }
      const fila = document.querySelector('[data-rutas] tbody tr.es-sugerida');
      for (const r of document.querySelectorAll('[data-resultado]')) {
        r.hidden = !fila;
        if (fila) {
          const ruta = fila.cells[1].textContent.trim();
          r.innerHTML = '<span class="rutas__etiqueta">Su ruta: ' + ruta + ' (' + total + ' puntos)</span>' +
            '<a class="rutas__ir" href="#' + fila.dataset.inicio + '">Empezar en el ' + (RUTAS[fila.dataset.inicio] || 'apartado sugerido') + ' →</a>';
        }
      }
    };
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('button.punto, [data-reiniciar]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (b.matches('[data-reiniciar]')) resp = {};
      else {
        const q = b.dataset.pregunta, v = +b.dataset.valor;
        if (resp[q] === v) delete resp[q]; else resp[q] = v;
      }
      guardar(); pintar();
    }, true);
    document.addEventListener('keydown', (e) => {
      const b = e.target.closest && e.target.closest('button.punto');
      if (!b || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const grupo = Array.from(b.parentElement.querySelectorAll('button.punto'));
      const i = grupo.indexOf(b) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
      const destino = grupo[(i + grupo.length) % grupo.length];
      destino.click();
      destino.focus();
    }, true);
    document.addEventListener('cartilla:pagina', pintar);
    pintar();
  }

  // Las fuentes web se piden explícitamente: document.fonts.ready puede resolverse antes de que
  // el navegador las solicite, y medir con la letra de reserva hace que el texto desborde luego.
  const FUENTES = ['400 1em "Source Sans 3"', '600 1em "Source Sans 3"', 'italic 400 1em "Source Sans 3"',
    '500 1em Manrope', '700 1em Manrope'];
  const fuentes = document.fonts && document.fonts.load
    ? Promise.all(FUENTES.map((f) => document.fonts.load(f).catch(() => null))).then(() => document.fonts.ready)
    : Promise.resolve();
  const espera = new Promise((r) => setTimeout(r, 6000));
  // Guardia en vivo: si una hoja visible desborda en esta pantalla (redondeos, otra letra,
  // otro navegador), se reduce un poco la letra de esa hoja hasta que el contenido quepa.
  function desbordaReal(p) {
    const cuerpo = p.querySelector('.pagina__cuerpo');
    const ultimo = cuerpo && cuerpo.lastElementChild;
    if (!ultimo || !p.getClientRects().length) return false;
    const pie = p.querySelector('.pagina__pie');
    const caja = p.getBoundingClientRect();
    const estilo = getComputedStyle(p);
    const escalaVisual = p.offsetHeight ? caja.height / p.offsetHeight : 1;
    const fondo = caja.bottom - parseFloat(estilo.paddingBottom) * escalaVisual;
    const limite = pie ? pie.getBoundingClientRect().top - 2 : fondo;
    return ultimo.getBoundingClientRect().bottom > limite || (pie && pie.getBoundingClientRect().bottom > fondo + 1);
  }
  function ajustarVisibles() {
    let ajustadas = 0;
    for (const p of document.querySelectorAll('.pagina--fluida')) {
      if (!p.getClientRects().length || p.closest('.paginador-medidor')) continue;
      let escala = parseFloat(p.style.getPropertyValue('--escala')) || 1;
      let vueltas = 0;
      while (desbordaReal(p) && escala > 0.76 && vueltas < 15) {
        escala = Math.round((escala - 0.02) * 100) / 100;
        p.style.setProperty('--escala', escala);
        vueltas += 1;
      }
      if (vueltas) {
        ajustadas += 1;
        // la página original (las copias del volteo no llevan id) conserva el ajuste
        const id = p.id || p.dataset.origenId;
        if (id) document.getElementById(id)?.style.setProperty('--escala', escala);
      }
    }
    document.documentElement.dataset.hojasAjustadas = String((+document.documentElement.dataset.hojasAjustadas || 0) + ajustadas);
  }
  let pendiente = 0;
  const programar = () => { cancelAnimationFrame(pendiente); pendiente = requestAnimationFrame(() => requestAnimationFrame(ajustarVisibles)); };

  // Imágenes ampliables: clic (o Enter) sobre una figura la abre a pantalla completa
  function visor() {
    const capa = document.createElement('div');
    capa.className = 'visor-imagen';
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Imagen ampliada');
    capa.innerHTML = '<button type="button" class="visor-imagen__cerrar" aria-label="Cerrar imagen">×</button>' +
      '<figure class="visor-imagen__marco"><img alt=""><figcaption></figcaption></figure>';
    document.body.append(capa);
    const img = capa.querySelector('img');
    const pie = capa.querySelector('figcaption');
    let origen = null;
    const fondo = () => Array.from(document.body.children).filter((n) => n !== capa && n.tagName !== 'SCRIPT');
    const cerrar = () => {
      capa.classList.remove('abierto'); document.body.classList.remove('visor-abierto');
      fondo().forEach((n) => { n.inert = false; });
      origen?.focus?.();
    };
    const abrir = (imagen) => {
      origen = imagen;
      img.src = imagen.currentSrc || imagen.src;
      img.alt = imagen.alt || '';
      pie.textContent = imagen.closest('figure')?.querySelector('figcaption')?.textContent || '';
      capa.classList.add('abierto');
      document.body.classList.add('visor-abierto');
      fondo().forEach((n) => { n.inert = true; });
      capa.querySelector('.visor-imagen__cerrar').focus();
    };
    capa.addEventListener('click', (e) => { if (e.target !== img) cerrar(); });
    document.addEventListener('keydown', (e) => {
      if (capa.classList.contains('abierto')) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
        if (e.key === 'Tab') { e.preventDefault(); capa.querySelector('.visor-imagen__cerrar').focus(); return; }
      }
      const imagen = e.target.closest && e.target.closest('.contenido figure img');
      if (imagen && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(imagen); }
    }, true);
    document.addEventListener('click', (e) => {
      const boton = e.target.closest && e.target.closest('.ampliar-figura');
      if (boton) {
        const img = boton.closest('figure')?.querySelector('img');
        if (img) { e.preventDefault(); e.stopPropagation(); abrir(img); }
        return;
      }
      const imagen = e.target.closest && e.target.closest('.contenido figure img');
      if (!imagen || document.body.classList.contains('zoom-activo')) return;
      e.preventDefault(); e.stopPropagation();
      abrir(imagen);
    }, true);
    for (const imagen of document.querySelectorAll('.contenido figure img')) {
      imagen.title = 'Clic para ampliar';
    }
  }

  window.cartillaPaginada = Promise.race([fuentes, espera]).then(() => {
    try { paginar(); } catch (error) { console.error('Paginador:', error); }
    casillas();
    autodiagnostico();
    visor();
    // libro.js arranca después de esta promesa: la guardia se programa para cuando ya pintó
    setTimeout(programar, 50);
    setTimeout(programar, 900);
    document.addEventListener('cartilla:pagina', () => { programar(); setTimeout(programar, 1200); });
    window.addEventListener('resize', () => setTimeout(programar, 300));
    document.fonts?.addEventListener?.('loadingdone', programar);
  });
}());
