(function () {
  'use strict';

  const PREFIJO = 'cartillaIAG:';
  const montados = new WeakSet();
  const estadoEnMemoria = new Map();
  let ultimoCampo = 0;

  // PENDIENTE: validar preguntas, umbrales y rutas de lectura en la fase 2.
  const PREGUNTAS_PENDIENTES = [
    '¿Puede explicar a sus estudiantes qué puede hacer la IA y dónde puede fallar?',
    '¿Puede verificar las afirmaciones y las fuentes de una respuesta generada?',
    '¿Puede decidir qué parte de una actividad conviene delegar a la IA?',
    '¿Puede adaptar un recurso generado a un resultado de aprendizaje?',
    '¿Puede definir y comunicar el uso permitido de IA en una evaluación?',
    '¿Puede identificar y mitigar riesgos de privacidad, sesgo o inequidad?'
  ];
  const RUTAS_PENDIENTES = [
    { tope: 4, nombre: 'Ruta inicial · Adquirir', descripcion: 'Revise las capacidades, la evidencia y los riesgos de la IA.', paginas: [['s1', 'Qué es la IA y qué no es'], ['s2', 'Qué dice la evidencia'], ['s7', 'Ética, datos y normativa']] },
    { tope: 8, nombre: 'Ruta intermedia · Profundizar', descripcion: 'Planee una actividad, elija una estrategia y prepare sus recursos.', paginas: [['s3', 'Planear con IA'], ['s4', 'Mapa de estrategias didácticas'], ['s5', 'Crear recursos educativos con IA']] },
    { tope: 12, nombre: 'Ruta avanzada · Crear', descripcion: 'Combine estrategias y revise la evaluación de su diseño.', paginas: [['s4', 'Mapa de estrategias didácticas'], ['s6', 'Evaluar cuando hay IA'], ['s8', 'Cierre: verificación y glosario']] }
  ];

  // PENDIENTE: validar las descripciones de la escala y los ejemplos de evaluación.
  const NIVELES_PENDIENTES = [
    ['Sin IA', 'Resolver individualmente un caso sin asistencia de IA.'],
    ['IA para planear', 'Generar ideas para un ensayo y redactar la entrega por cuenta propia.'],
    ['IA para colaborar', 'Solicitar retroalimentación sobre un borrador y explicar qué sugerencias se incorporaron.'],
    ['IA para realizar la tarea', 'Usar IA durante todo el desarrollo de un informe y verificar la evidencia que lo sustenta.'],
    ['IA para explorar', 'Probar distintos usos de la IA para abordar un problema abierto y documentar sus hallazgos.']
  ];

  // PENDIENTE: sustituir los textos de las tarjetas por los de la sección 1.
  const TARJETAS_PENDIENTES = [
    ['Ideas y borradores', 'Propone alternativas o un borrador que se puede revisar.', 'Puede inventar hechos, citas y referencias.'],
    ['Síntesis', 'Organiza en puntos clave un texto que se le proporciona.', 'Puede omitir matices o reproducir sesgos.'],
    ['Explicaciones', 'Reformula una idea y propone ejemplos para distintos públicos.', 'Puede basarse en información desactualizada o dar ejemplos incorrectos.']
  ];

  const ESCENARIOS = {
    estudiante: 'Estudiante aprende',
    aula: 'Aula colabora',
    docente: 'Docente diseña'
  };
  const CAPSULAS = [
    ['c01', 'Tutor socrático', 'estudiante', 'Practicar el razonamiento sin recibir la respuesta'],
    ['c02', 'Abogado del diablo', 'aula', 'Contraargumentar y fortalecer una tesis'],
    ['c03', 'Análisis crítico de una respuesta generada', 'aula', 'Detectar errores, sesgos y vacíos'],
    ['c04', 'Simulación de caso o de rol', 'estudiante', 'Practicar con un paciente, cliente o entrevistado simulado'],
    ['c05', 'Aprendizaje basado en problemas con IA', 'aula', 'Explorar alternativas y contrastar soluciones'],
    ['c06', 'Escritura con trazabilidad', 'estudiante', 'Documentar versiones y declarar el uso de IA'],
    ['c07', 'Investigación profunda guiada', 'docente', 'Documentar un tema y verificar cada fuente citada'],
    ['c08', 'Recursos a partir de fuentes propias', 'docente', 'Crear resúmenes en audio o video, mapas y guías de estudio'],
    ['c09', 'Diagramas y organizadores visuales', 'docente', 'Representar procesos, conceptos y relaciones'],
    ['c10', 'Adaptación accesible de materiales', 'docente', 'Ofrecer formatos alternativos según el DUA'],
    ['c11', 'Retroalimentación formativa asistida', 'docente', 'Preparar borradores de retroalimentación que el docente revisa'],
    ['c12', 'Diseño de rúbricas y criterios', 'docente', 'Construir criterios alineados con el resultado de aprendizaje']
  ];

  function leer(clave, respaldo) {
    if (estadoEnMemoria.has(clave)) return estadoEnMemoria.get(clave);
    try {
      return JSON.parse(localStorage.getItem(PREFIJO + clave)) ?? respaldo;
    } catch {
      return respaldo;
    }
  }

  function guardar(clave, valor) {
    estadoEnMemoria.set(clave, valor);
    try {
      localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
      return true;
    } catch {
      return false;
    }
  }

  function crear(etiqueta, texto, clase) {
    const nodo = document.createElement(etiqueta);
    if (texto) nodo.textContent = texto;
    if (clase) nodo.className = clase;
    return nodo;
  }

  function pendiente(nodo) {
    nodo.classList.add('pendiente');
    nodo.setAttribute('data-pendiente', '');
    return nodo;
  }

  function boton(texto, tipo = 'button') {
    const nodo = crear('button', texto, 'interactivo__boton');
    nodo.type = tipo;
    return nodo;
  }

  function estado(etiqueta = 'p') {
    const nodo = crear(etiqueta, '', 'interactivo__estado');
    nodo.setAttribute('role', 'status');
    nodo.setAttribute('aria-live', 'polite');
    nodo.setAttribute('aria-atomic', 'true');
    return nodo;
  }

  function campo(texto, control) {
    const bloque = crear('div', '', 'interactivo__campo');
    const etiqueta = crear('label', texto);
    control.id = 'cartilla-campo-' + (++ultimoCampo);
    etiqueta.htmlFor = control.id;
    bloque.append(etiqueta, control);
    return bloque;
  }

  function selector(opciones) {
    const control = crear('select');
    for (const [valor, texto] of opciones) control.add(new Option(texto, valor));
    return control;
  }

  function enlace(id, texto) {
    const nodo = crear('a', texto);
    nodo.href = '#' + id;
    return nodo;
  }

  function imprimir(componente) {
    document.body.classList.add('imprimiendo-componente');
    componente.classList.add('se-imprime');
    function limpiar() {
      window.removeEventListener('afterprint', limpiar);
      componente.classList.remove('se-imprime');
      document.body.classList.remove('imprimiendo-componente');
    }

    window.addEventListener('afterprint', limpiar, { once: true });
    try {
      window.print();
    } catch (error) {
      limpiar();
      throw error;
    }
  }

  function prepararCopia(botonCopia, mensaje, obtenerTexto) {
    const textoManual = crear('textarea', '', 'interactivo__copia-manual');
    textoManual.setAttribute('aria-label', 'Texto para copiar');
    textoManual.readOnly = true;
    textoManual.hidden = true;
    mensaje.after(textoManual);

    botonCopia.addEventListener('click', async () => {
      const texto = obtenerTexto();
      textoManual.hidden = true;
      mensaje.textContent = '';
      try {
        await navigator.clipboard.writeText(texto);
        mensaje.textContent = 'Texto copiado.';
        return;
      } catch {
        textoManual.value = texto;
        textoManual.hidden = false;
        textoManual.select();
      }

      let copiado = false;
      try {
        copiado = document.execCommand('copy');
      } catch {
        // La selección queda disponible para copiar manualmente.
      }

      if (copiado) {
        botonCopia.focus();
        textoManual.hidden = true;
        mensaje.textContent = 'Texto copiado.';
      } else {
        mensaje.textContent = 'El texto está seleccionado. Use la función de copiar de su dispositivo.';
        textoManual.focus();
        textoManual.select();
      }
    });
  }

  function autodiagnostico(contenedor) {
    const clave = 'autodiagnostico';
    const guardado = leer(clave, []);
    const respuestas = Array.isArray(guardado) ? guardado : [];
    const formulario = crear('form', '', 'interactivo__flujo');
    const preguntas = crear('ol', '', 'interactivo__preguntas');
    const opciones = [['', 'Seleccione una respuesta'], ['0', 'Aún no'], ['1', 'Con ayuda'], ['2', 'Por mi cuenta']];
    const controles = PREGUNTAS_PENDIENTES.map((pregunta, indice) => {
      const item = crear('li');
      const control = selector(opciones);
      control.required = true;
      if (['0', '1', '2'].includes(respuestas[indice])) control.value = respuestas[indice];
      const bloque = campo(pregunta, control);
      pendiente(bloque.firstElementChild);
      item.append(bloque);
      preguntas.append(item);
      return control;
    });
    const anuncio = estado();
    const resultado = pendiente(crear('section', '', 'interactivo__resultado'));
    resultado.hidden = true;
    const titulo = crear('p', '', 'interactivo__destacado');
    const paginas = crear('ul');
    resultado.append(titulo, paginas);
    const acciones = crear('div', '', 'interactivo__acciones');
    acciones.append(boton('Ver mi ruta', 'submit'));
    formulario.append(preguntas, acciones, anuncio, resultado);
    contenedor.replaceChildren(formulario);

    function mostrarRuta(anunciar) {
      const valores = controles.map((control) => control.value);
      if (valores.includes('')) {
        resultado.hidden = true;
        if (anunciar) anuncio.textContent = 'Complete las seis preguntas para ver su ruta.';
        // Una respuesta vacía invalida la ruta que el índice pudo haber guardado.
        document.dispatchEvent(new CustomEvent('cartilla:ruta', { detail: null }));
        return;
      }
      const total = valores.reduce((suma, valor) => suma + Number(valor), 0);
      const ruta = RUTAS_PENDIENTES.find(({ tope }) => total <= tope);
      titulo.textContent = ruta.nombre;
      paginas.replaceChildren();
      for (const [id, nombre] of ruta.paginas) {
        const item = crear('li');
        item.append(enlace(id, nombre));
        paginas.append(item);
      }
      resultado.hidden = false;
      if (anunciar) anuncio.textContent = ruta.nombre + '. Las secciones sugeridas están debajo.';
      document.dispatchEvent(new CustomEvent('cartilla:ruta', {
        detail: { nombre: ruta.nombre, descripcion: ruta.descripcion, paginas: ruta.paginas.map(([id]) => id) }
      }));
    }

    formulario.addEventListener('change', () => {
      guardar(clave, controles.map((control) => control.value));
      if (!resultado.hidden) mostrarRuta(true);
    });
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      mostrarRuta(true);
    });
    mostrarRuta(false);
  }

  function checklist(lista) {
    const items = Array.from(lista.children).filter((nodo) => nodo.tagName === 'LI');
    if (!items.length) return;

    const pagina = lista.closest('.pagina');
    const clave = 'checklist:' + (lista.dataset.clave || (pagina && pagina.id) || 'general');
    const guardado = leer(clave, []);
    const marcados = new Set(Array.isArray(guardado) ? guardado : []);
    const componente = crear('div', '', 'interactivo interactivo--checklist');
    lista.before(componente);
    const recurso = lista.closest('.recurso-practico[aria-labelledby]');
    const titulo = recurso && document.getElementById(recurso.getAttribute('aria-labelledby'));
    const rotulo = crear('h2', titulo ? titulo.textContent : 'Lista de verificación', 'interactivo__solo-impresion');
    componente.append(rotulo, lista);
    lista.classList.add('interactivo__checklist');
    lista.setAttribute('role', 'list');
    const repeticiones = new Map();
    const casillas = items.map((item) => {
      const texto = item.textContent.trim();
      const repeticion = repeticiones.get(texto) || 0;
      repeticiones.set(texto, repeticion + 1);
      const id = JSON.stringify([texto, repeticion]);
      const casilla = crear('input');
      casilla.type = 'checkbox';
      casilla.checked = marcados.has(id);
      const etiqueta = crear('label', '', 'interactivo__casilla');
      const contenido = crear('span');
      contenido.append(...item.childNodes);
      etiqueta.append(casilla, contenido);
      item.append(etiqueta);
      casilla.addEventListener('change', () => {
        if (casilla.checked) marcados.add(id);
        else marcados.delete(id);
        guardar(clave, Array.from(marcados));
        actualizar();
      });
      return casilla;
    });

    const contador = estado();
    const acciones = crear('div', '', 'interactivo__acciones');
    const imprimirLista = boton('Imprimir lista');
    const reiniciar = boton('Reiniciar');
    acciones.append(imprimirLista, reiniciar);
    componente.append(contador, acciones);

    function actualizar() {
      const total = casillas.filter((casilla) => casilla.checked).length;
      contador.textContent = total + ' de ' + casillas.length + ' elementos marcados.';
    }

    reiniciar.addEventListener('click', () => {
      for (const casilla of casillas) casilla.checked = false;
      marcados.clear();
      guardar(clave, []);
      actualizar();
    });
    imprimirLista.addEventListener('click', () => imprimir(componente));
    actualizar();
  }

  function plantilla(formulario) {
    const clave = 'plantilla-planeacion';
    const valores = leer(clave, {});
    const modos = selector([['', 'Seleccione un modo'], ['automatizacion', 'Automatización'], ['ampliacion', 'Ampliación'], ['agencia', 'Agencia']]);
    const niveles = selector([['', 'Seleccione un nivel'], ...NIVELES_PENDIENTES.map((_, indice) => {
      const numero = String(indice + 1);
      return [numero, 'Nivel ' + numero];
    })]);
    const campos = [
      ['resultado', 'Resultado de aprendizaje', crear('textarea')],
      ['actividad', 'Actividad', crear('textarea')],
      ['modo', 'Modo de uso', modos],
      ['nivel', 'Nivel de uso permitido', niveles],
      ['evidencia', 'Evidencia de aprendizaje', crear('textarea')]
    ];
    const editor = crear('div', '', 'interactivo__flujo interactivo__editor');
    for (const [nombre, titulo, control] of campos) {
      control.name = nombre;
      if (control.tagName === 'TEXTAREA') control.rows = 3;
      if (typeof valores[nombre] === 'string') control.value = valores[nombre];
      editor.append(campo(titulo, control));
    }

    const acciones = crear('div', '', 'interactivo__acciones');
    const imprimirPlantilla = boton('Imprimir plantilla');
    const copiarPlantilla = boton('Copiar como texto');
    acciones.append(boton('Guardar', 'submit'), imprimirPlantilla, copiarPlantilla);
    const mensaje = estado();
    editor.append(acciones, mensaje);
    const hoja = crear('section', '', 'interactivo__solo-impresion');
    formulario.replaceChildren(editor, hoja);

    function guardarCampos() {
      return guardar(clave, Object.fromEntries(campos.map(([nombre, , control]) => [nombre, control.value])));
    }

    function camposLegibles() {
      return campos.map(([, titulo, control]) => {
        const valor = control.value.trim();
        const contenido = valor && control.tagName === 'SELECT' ? control.selectedOptions[0].text : valor;
        return [titulo, contenido];
      });
    }

    formulario.addEventListener('input', () => {
      guardarCampos();
      mensaje.textContent = '';
    });
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      mensaje.textContent = guardarCampos() ? 'Planeación guardada en este dispositivo.' : 'La planeación se conservará mientras esta pestaña siga abierta.';
    });
    imprimirPlantilla.addEventListener('click', () => {
      const resumen = crear('dl', '', 'interactivo__resumen');
      for (const [titulo, valor] of camposLegibles()) {
        resumen.append(crear('dt', titulo), crear('dd', valor));
      }
      hoja.replaceChildren(crear('h2', 'Plantilla de planeación'), resumen);
      imprimir(formulario);
    });
    prepararCopia(copiarPlantilla, mensaje, () => camposLegibles().map(([titulo, valor]) => titulo + '\n' + valor).join('\n\n'));
  }

  function escala(contenedor) {
    const clave = 'escala-niveles';
    const guardado = leer(clave, 1);
    const grupo = crear('fieldset', '', 'interactivo__flujo');
    const opciones = crear('div', '', 'interactivo__opciones');
    grupo.append(crear('legend', 'Nivel de uso de IA en evaluación'), opciones);
    const ejemplo = estado();
    ejemplo.classList.add('interactivo__resultado');
    pendiente(ejemplo);
    const controles = NIVELES_PENDIENTES.map((_, indice) => {
      const numero = indice + 1;
      const radio = crear('input');
      radio.type = 'radio';
      radio.name = 'cartilla-escala-niveles';
      radio.value = String(numero);
      const etiqueta = crear('label', '', 'interactivo__nivel');
      etiqueta.append(radio, crear('span', 'Nivel ' + numero));
      opciones.append(etiqueta);
      radio.addEventListener('change', () => {
        guardar(clave, numero);
        mostrarEjemplo(numero);
      });
      return radio;
    });
    contenedor.replaceChildren(grupo, ejemplo);

    function mostrarEjemplo(numero) {
      const [nombre, texto] = NIVELES_PENDIENTES[numero - 1];
      ejemplo.replaceChildren(crear('strong', nombre), document.createTextNode(' · ' + texto));
    }

    const nivel = Number.isInteger(guardado) && guardado >= 1 && guardado <= controles.length ? guardado : 1;
    controles[nivel - 1].checked = true;
    mostrarEjemplo(nivel);
  }

  function estrategias(contenedor) {
    const clave = 'selector-estrategias';
    const guardado = leer(clave, {});
    const escenario = selector([['', 'Todos los escenarios'], ...Object.entries(ESCENARIOS)]);
    const proposito = selector([['', 'Todos los propósitos'], ...CAPSULAS.map(([id, , , texto]) => [id, texto])]);
    const filtros = crear('div', '', 'interactivo__filtros');
    filtros.append(campo('Escenario', escenario), campo('Propósito', proposito));
    const contador = estado();
    const lista = crear('ul', '', 'interactivo__estrategias');
    lista.setAttribute('role', 'list');
    if (Object.hasOwn(ESCENARIOS, guardado.escenario)) escenario.value = guardado.escenario;
    if (CAPSULAS.some(([id]) => id === guardado.proposito)) proposito.value = guardado.proposito;
    contenedor.replaceChildren(filtros, contador, lista);

    function mostrarCapsulas() {
      const coincidencias = CAPSULAS.filter(([id, , tipo]) => {
        return (!escenario.value || escenario.value === tipo) && (!proposito.value || proposito.value === id);
      });
      lista.replaceChildren();
      for (const [id, titulo, tipo, objetivo] of coincidencias) {
        const item = crear('li');
        item.append(crear('p', ESCENARIOS[tipo]), enlace(id, titulo), crear('p', objetivo));
        lista.append(item);
      }
      if (coincidencias.length === 0) contador.textContent = 'Ninguna cápsula coincide con los filtros.';
      else contador.textContent = coincidencias.length === 1 ? '1 cápsula disponible.' : coincidencias.length + ' cápsulas disponibles.';
    }

    filtros.addEventListener('change', () => {
      guardar(clave, { escenario: escenario.value, proposito: proposito.value });
      mostrarCapsulas();
    });
    mostrarCapsulas();
  }

  function tarjetas(contenedor) {
    const clave = 'tarjetas-volteo';
    const guardado = leer(clave, []);
    const volteadas = new Set(Array.isArray(guardado) ? guardado : []);
    const lista = crear('ul', '', 'interactivo__tarjetas');
    lista.setAttribute('role', 'list');
    for (const [tema, capacidad, limite] of TARJETAS_PENDIENTES) {
      const tarjeta = pendiente(crear('li', '', 'interactivo__tarjeta'));
      const frente = crear('div', '', 'interactivo__cara');
      frente.append(crear('strong', 'Lo que hace bien'), crear('p', capacidad));
      const reverso = crear('div', '', 'interactivo__cara');
      reverso.append(crear('strong', 'Dónde falla'), crear('p', limite));
      const control = boton('Mostrar dónde falla');
      const region = estado('div');
      region.classList.add('interactivo__caras');
      region.append(frente, reverso);
      tarjeta.append(crear('h3', tema), region, control);
      lista.append(tarjeta);

      function actualizar() {
        const volteada = volteadas.has(tema);
        frente.hidden = volteada;
        reverso.hidden = !volteada;
        control.textContent = volteada ? 'Mostrar lo que hace bien' : 'Mostrar dónde falla';
        control.setAttribute('aria-label', control.textContent + ' · ' + tema);
      }

      control.addEventListener('click', () => {
        if (volteadas.has(tema)) volteadas.delete(tema);
        else volteadas.add(tema);
        guardar(clave, Array.from(volteadas));
        tarjeta.classList.add('interactivo__tarjeta--animada');
        actualizar();
      });
      actualizar();
    }
    contenedor.replaceChildren(lista);
  }

  function prompt(bloque) {
    const acciones = crear('div', '', 'interactivo interactivo__acciones interactivo__copia-prompt');
    const copiar = boton('Copiar instrucción');
    const mensaje = estado();
    acciones.append(copiar, mensaje);
    bloque.after(acciones);
    prepararCopia(copiar, mensaje, () => bloque.textContent);
  }

  const componentes = {
    autodiagnostico,
    checklist,
    'plantilla-planeacion': plantilla,
    'escala-niveles': escala,
    'selector-estrategias': estrategias,
    'tarjetas-volteo': tarjetas
  };

  function montar(ambito) {
    for (const nodo of ambito.querySelectorAll('[data-componente], .ficha__prompt')) {
      if (montados.has(nodo)) continue;
      const nombre = nodo.dataset.componente;
      const iniciar = nodo.matches('.ficha__prompt') ? prompt : Object.hasOwn(componentes, nombre) && componentes[nombre];
      if (!iniciar) continue;
      iniciar(nodo);
      montados.add(nodo);
      if (iniciar !== prompt && iniciar !== checklist) nodo.classList.add('interactivo');
    }
  }

  document.addEventListener('DOMContentLoaded', () => montar(document), { once: true });
  document.addEventListener('cartilla:pagina', (evento) => {
    const pagina = evento.detail && document.getElementById(evento.detail.id);
    montar(pagina || document);
  });
}());
