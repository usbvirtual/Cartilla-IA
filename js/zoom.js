/* =========================================================
   Cartilla IA — Zoom del libro
   Responsable: Claude. JS clásico, sin dependencias.
   - Botones de la barra: − / nivel (restablece) / +
   - Rueda del ratón (con o sin Ctrl) o pellizco en el trackpad, centrado en el puntero; Mayús + rueda desplaza
   - Pellizco con dos dedos en pantallas táctiles
   - Con zoom activo, arrastrar desplaza la vista (no pasa la hoja)
   - Teclas: + / − / 0 (sin modificadores)
   - Al cambiar de página o cerrar el libro, vuelve al 100 %
   Usa las propiedades CSS individuales `scale` y `translate` sobre #paginas,
   que se componen con las transformaciones del motor de volteo sin pisarlas.
   Emite en document: cartilla:zoom  detail { nivel }
   y pone body.zoom-activo mientras nivel > 1.
   ========================================================= */
(function () {
  "use strict";

  var MIN = 1, MAX = 3;
  var PASOS = [1, 1.25, 1.5, 2, 2.5, 3];

  var libro, escena, botonMas, botonMenos, botonNivel;
  var nivel = 1, tx = 0, ty = 0;
  var punteros = new Map();
  var pellizco = null, arrastre = null;

  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function centroBase() {
    // Centro del libro sin la traslación del zoom (el escalado es desde el centro)
    var r = libro.getBoundingClientRect();
    return { x: r.left + r.width / 2 - tx, y: r.top + r.height / 2 - ty };
  }

  function acotar() {
    var w = libro.offsetWidth * nivel, h = libro.offsetHeight * nivel;
    var re = escena.getBoundingClientRect();
    // Movimiento libre: cualquier borde del libro puede llegar al centro de la pantalla;
    // solo se exige que quede a la vista una franja del libro (VISIBLE px)
    var VISIBLE = 120;
    var mx = Math.max(0, w / 2 + re.width / 2 - VISIBLE);
    var my = Math.max(0, h / 2 + re.height / 2 - VISIBLE);
    if (nivel === 1) { mx = 0; my = 0; }
    tx = limitar(tx, -mx, mx);
    ty = limitar(ty, -my, my);
  }

  function pintar(animado) {
    acotar();
    libro.classList.toggle("zoom-animado", !!animado);
    libro.style.scale = nivel === 1 ? "" : String(nivel);
    libro.style.translate = nivel === 1 ? "" : tx + "px " + ty + "px";
    var activo = nivel > 1;
    if (document.body.classList.contains("zoom-activo") !== activo || botonNivel.dataset.nivel !== String(nivel)) {
      document.body.classList.toggle("zoom-activo", activo);
      document.dispatchEvent(new CustomEvent("cartilla:zoom", { detail: { nivel: nivel } }));
    }
    botonNivel.dataset.nivel = String(nivel);
    botonNivel.textContent = Math.round(nivel * 100) + " %";
    botonNivel.setAttribute("aria-label", "Zoom " + Math.round(nivel * 100) + " %. Restablecer al 100 %");
    botonMenos.disabled = nivel <= MIN;
    botonMas.disabled = nivel >= MAX;
  }

  /* Zoom a un nivel, manteniendo fijo el punto (x, y) de la pantalla */
  function zoomEn(nuevo, x, y, animado) {
    nuevo = limitar(Math.round(nuevo * 100) / 100, MIN, MAX);
    if (nuevo === nivel) return;
    var c = centroBase();
    var px = (x == null ? c.x : x) - c.x;
    var py = (y == null ? c.y : y) - c.y;
    var f = nuevo / nivel;
    tx = px - (px - tx) * f;
    ty = py - (py - ty) * f;
    nivel = nuevo;
    if (nivel === 1) { tx = 0; ty = 0; }
    pintar(animado);
  }

  function siguientePaso(dir) {
    if (dir > 0) { for (var i = 0; i < PASOS.length; i++) if (PASOS[i] > nivel + 0.001) return PASOS[i]; return MAX; }
    for (var j = PASOS.length - 1; j >= 0; j--) if (PASOS[j] < nivel - 0.001) return PASOS[j];
    return MIN;
  }

  // Capa temporal durante un gesto continuo; al terminar se quita para re-rasterizar nítido
  var finMovimiento = 0;
  function moviendo() {
    libro.classList.add("zoom-moviendo");
    clearTimeout(finMovimiento);
    finMovimiento = setTimeout(function () {
      if (!arrastre && !pellizco) libro.classList.remove("zoom-moviendo");
      else moviendo();
    }, 180);
  }

  // Inercia al soltar: el libro sigue deslizándose y frena suavemente
  var REDUCIDO = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cuadroInercia = 0;
  function inercia(vx, vy) {
    cancelAnimationFrame(cuadroInercia);
    var previo = performance.now();
    (function paso(ahora) {
      var dt = Math.min(40, ahora - previo); previo = ahora;
      if (nivel === 1 || arrastre || pellizco || Math.hypot(vx, vy) < 0.02) return;
      tx += vx * dt; ty += vy * dt;
      var f = Math.pow(0.94, dt / 16);
      vx *= f; vy *= f;
      pintar(false);
      moviendo();
      cuadroInercia = requestAnimationFrame(paso);
    })(previo);
  }

  function restablecer(animado) {
    cancelAnimationFrame(cuadroInercia);
    if (nivel === 1 && tx === 0 && ty === 0) return;
    nivel = 1; tx = 0; ty = 0;
    pintar(animado);
  }

  function libroAbierto() {
    var mesa = document.getElementById("mesa");
    return !mesa || !mesa.classList.contains("libro-cerrado");
  }

  /* ---------- Rueda / trackpad ---------- */
  function alRodar(e) {
    if (!libroAbierto()) return;
    if (e.target.closest && e.target.closest(".visor-imagen, textarea, select, .indice")) return;
    if (e.shiftKey && nivel > 1) {
      // Mayúsculas + rueda: desplaza la vista ampliada (también se puede arrastrar)
      e.preventDefault();
      moviendo();
      tx -= e.deltaX || e.deltaY; ty -= e.deltaX ? e.deltaY : 0;
      pintar(false);
      return;
    }
    // La rueda (con o sin Ctrl) acerca y aleja, centrada en el puntero
    e.preventDefault();
    moviendo();
    var delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomEn(nivel * Math.exp(-delta * 0.0022), e.clientX, e.clientY, false);
  }

  /* ---------- Punteros: pellizco, arrastre y doble toque ---------- */
  function distancia(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function medio(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

  function cancelarGestoDelMotor(e) {
    // Si el motor de volteo empezó a arrastrar la hoja con el primer dedo, se lo cancelamos
    var objetivo = e.target;
    try {
      objetivo.dispatchEvent(new PointerEvent("pointercancel", { pointerId: e.pointerId, bubbles: true, pointerType: e.pointerType }));
    } catch (err) { /* navegadores sin PointerEvent constructor */ }
  }

  function alBajar(e) {
    if (!libroAbierto()) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY, e: e });
    cancelAnimationFrame(cuadroInercia);

    if (punteros.size === 2) {
      var ps = Array.from(punteros.values());
      // El primer dedo pudo haber iniciado un volteo: cancelarlo
      cancelarGestoDelMotor(ps[0].e);
      pellizco = { d0: distancia(ps[0], ps[1]), n0: nivel, m: medio(ps[0], ps[1]) };
      moviendo();
      arrastre = null;
      e.stopPropagation(); e.preventDefault();
      return;
    }

    if (nivel > 1 && punteros.size === 1) {
      // Con zoom: arrastrar desplaza; no se pasa la hoja
      arrastre = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, movio: false };
      moviendo();
      try { escena.setPointerCapture(e.pointerId); } catch (err) {}
      e.stopPropagation(); e.preventDefault();
    }

  }

  function alMover(e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY, e: e });

    if (pellizco && punteros.size >= 2) {
      var ps = Array.from(punteros.values());
      var d = distancia(ps[0], ps[1]);
      var m = medio(ps[0], ps[1]);
      zoomEn(pellizco.n0 * (d / pellizco.d0), m.x, m.y, false);
      // desplazamiento simultáneo con los dos dedos
      tx += m.x - pellizco.m.x; ty += m.y - pellizco.m.y;
      pellizco.m = m;
      pintar(false);
      e.stopPropagation(); e.preventDefault();
      return;
    }
    if (arrastre) {
      var ahora = performance.now();
      var dt = Math.max(1, ahora - (arrastre.t || ahora - 16));
      arrastre.vx = 0.8 * (e.clientX - (arrastre.ux || e.clientX)) / dt + 0.2 * (arrastre.vx || 0);
      arrastre.vy = 0.8 * (e.clientY - (arrastre.uy || e.clientY)) / dt + 0.2 * (arrastre.vy || 0);
      arrastre.ux = e.clientX; arrastre.uy = e.clientY; arrastre.t = ahora;
      tx = arrastre.tx + (e.clientX - arrastre.x);
      ty = arrastre.ty + (e.clientY - arrastre.y);
      arrastre.movio = true;
      pintar(false);
      e.stopPropagation(); e.preventDefault();
    }
  }

  function alSoltar(e) {
    var habia = punteros.delete(e.pointerId);
    if (punteros.size < 2) pellizco = null;
    if (arrastre && punteros.size === 0) {
      if (arrastre.movio) { e.stopPropagation(); e.preventDefault(); }
      var reciente = arrastre.t && performance.now() - arrastre.t < 80;
      if (reciente && !REDUCIDO) inercia(arrastre.vx || 0, arrastre.vy || 0);
      arrastre = null;
    }
    if (habia && nivel < 1.03 && nivel !== 1) restablecer(true);
  }

  /* ---------- Inicio ---------- */
  function iniciar() {
    libro = document.getElementById("paginas");
    escena = document.getElementById("contenido");
    botonMas = document.getElementById("zoom-mas");
    botonMenos = document.getElementById("zoom-menos");
    botonNivel = document.getElementById("zoom-nivel");
    if (!libro || !escena || !botonMas) return;

    botonMas.addEventListener("click", function () { zoomEn(siguientePaso(1), null, null, true); });
    botonMenos.addEventListener("click", function () { zoomEn(siguientePaso(-1), null, null, true); });
    botonNivel.addEventListener("click", function () { restablecer(true); });

    escena.addEventListener("wheel", alRodar, { passive: false });
    // Fase de captura: el zoom decide antes que las zonas de volteo
    escena.addEventListener("pointerdown", alBajar, true);
    escena.addEventListener("pointermove", alMover, true);
    escena.addEventListener("pointerup", alSoltar, true);
    escena.addEventListener("pointercancel", alSoltar, true);
    // Evitar que un clic tras desplazar con zoom active enlaces o zonas de volteo
    escena.addEventListener("click", function (e) {
      if (nivel > 1 && e.target.closest(".volteo__control")) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    // Bloquear el zoom nativo del navegador sobre el libro (Ctrl + rueda ya se gestiona aquí)
    document.addEventListener("gesturestart", function (e) { e.preventDefault(); });

    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || !libroAbierto()) return;
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "+" || e.key === "=") { zoomEn(siguientePaso(1), null, null, true); e.preventDefault(); }
      else if (e.key === "-" || e.key === "_") { zoomEn(siguientePaso(-1), null, null, true); e.preventDefault(); }
      else if (e.key === "0") { restablecer(true); e.preventDefault(); }
    });

    // Con zoom activo, las flechas desplazan la vista (no pasan la hoja); Inicio recentra
    window.addEventListener("keydown", function (e) {
      if (nivel <= 1 || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable], .visor-imagen")) return;
      var paso = e.shiftKey ? 160 : 60, dx = 0, dy = 0;
      if (e.key === "ArrowLeft") dx = paso; else if (e.key === "ArrowRight") dx = -paso;
      else if (e.key === "ArrowUp") dy = paso; else if (e.key === "ArrowDown") dy = -paso;
      else if (e.key === "Home") { tx = 0; ty = 0; pintar(true); e.preventDefault(); e.stopImmediatePropagation(); return; }
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
      tx += dx; ty += dy;
      pintar(true);
    }, true);

    document.addEventListener("cartilla:pagina", function () { restablecer(true); });
    window.addEventListener("hashchange", function () { if (location.hash === "#portada" || !location.hash) restablecer(false); });
    window.addEventListener("resize", function () { pintar(false); });

    pintar(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
