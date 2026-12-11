// Tema «Obra»: flechas del carrusel de proyectos (sin JavaScript se desliza igual con el dedo o la rueda).
(function () {
  document.querySelectorAll('[data-carrusel]').forEach(function (c) {
    var pista = c.querySelector('.ob-carrusel__pista');
    var ant = c.querySelector('[data-carrusel-ant]');
    var sig = c.querySelector('[data-carrusel-sig]');
    if (!pista || !ant || !sig) return;
    function paso() {
      var item = pista.querySelector('.ob-carrusel__item');
      return item ? item.getBoundingClientRect().width + 20 : pista.clientWidth * 0.8;
    }
    function estado() {
      ant.disabled = pista.scrollLeft <= 4;
      sig.disabled = pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4;
    }
    ant.addEventListener('click', function () { pista.scrollBy({ left: -paso(), behavior: 'smooth' }); });
    sig.addEventListener('click', function () { pista.scrollBy({ left: paso(), behavior: 'smooth' }); });
    pista.addEventListener('scroll', estado, { passive: true });
    window.addEventListener('resize', estado);
    estado();
  });
})();
