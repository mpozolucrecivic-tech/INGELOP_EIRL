/* Tema «Una página»: barra de avance de lectura, menú que marca la sección que se está viendo
   y flechas del carrusel de proyectos. Sin JavaScript las anclas y el carrusel (deslizable) siguen funcionando. */
(function () {
  var raiz = document.documentElement;
  var avance = document.querySelector('.up-avance');
  function alDesplazar() {
    var max = raiz.scrollHeight - raiz.clientHeight;
    if (avance) avance.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, raiz.scrollTop / max) : 0) + ')';
  }
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  // Menú: marca la sección visible (solo los enlaces a #secciones de esta página)
  var enlaces = Array.prototype.filter.call(document.querySelectorAll('[data-menu-secciones] a'), function (a) {
    return a.getAttribute('href').charAt(0) === '#';
  });
  var secciones = enlaces.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  if (enlaces.length && 'IntersectionObserver' in window) {
    var visibles = new Map();
    var marcar = function () {
      var mejor = null, area = 0;
      visibles.forEach(function (v, s) { if (v > area) { area = v; mejor = s; } });
      enlaces.forEach(function (a, i) { if (secciones[i] === mejor) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { visibles.set(e.target, e.isIntersecting ? e.intersectionRect.height : 0); });
      marcar();
    }, { rootMargin: '-80px 0px -35% 0px', threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    secciones.forEach(function (s) { if (s) obs.observe(s); });
  }

  // El menú del celular se cierra al elegir una sección
  enlaces.forEach(function (a) {
    a.addEventListener('click', function () {
      var menu = document.getElementById('menu'), boton = document.getElementById('menu-boton');
      if (menu && menu.classList.contains('menu--abierto') && boton) boton.click();
    });
  });

  // Flechas del carrusel
  document.querySelectorAll('[data-deslizar]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = b.closest('section').querySelector('[data-carrusel]');
      if (c) c.scrollBy({ left: Number(b.getAttribute('data-deslizar')) * c.clientWidth * 0.8, behavior: 'smooth' });
    });
  });
})();
