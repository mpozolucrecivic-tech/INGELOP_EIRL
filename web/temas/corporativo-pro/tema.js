/* Tema «Corporativo Pro»: el mapa del pie no pide nada a Google hasta que la persona pulsa «Ver mapa». */
(function () {
  document.addEventListener('click', function (e) {
    var boton = e.target.closest('[data-ver-mapa]');
    if (!boton) return;
    var caja = boton.closest('[data-mapa]');
    if (!caja) return;
    var mapa = document.createElement('iframe');
    mapa.src = caja.getAttribute('data-mapa');
    mapa.title = caja.getAttribute('data-mapa-titulo') || 'Mapa';
    mapa.referrerPolicy = 'no-referrer-when-downgrade';
    caja.replaceChildren(mapa);
    caja.classList.add('cp-pie__mapa-caja--cargado');
  });
})();
