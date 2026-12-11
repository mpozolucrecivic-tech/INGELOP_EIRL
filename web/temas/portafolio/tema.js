/* Tema «Portafolio»: filtro de obras por tipo sin recargar y fichas de obra que se abren encima de la página.
   Sin JavaScript todo sigue funcionando: el filtro recarga con ?tipo= y la ficha se abre con #obra-N (:target). */
(function () {
  // Filtro por tipo de obra
  document.querySelectorAll('[data-filtro-obras]').forEach(function (barra) {
    var obras = barra.nextElementSibling;
    barra.addEventListener('click', function (e) {
      var a = e.target.closest('[data-filtro]');
      if (!a || !obras) return;
      e.preventDefault();
      var tipo = a.getAttribute('data-filtro');
      barra.querySelectorAll('[data-filtro]').forEach(function (x) { x.toggleAttribute('aria-current', x === a); if (x === a) x.setAttribute('aria-current', 'true'); });
      obras.querySelectorAll('[data-tipo]').forEach(function (o) { o.hidden = tipo !== '' && o.getAttribute('data-tipo') !== tipo; });
    });
  });

  // En el editor de la intranet las fichas se muestran todas, una debajo de otra, para elegir sus fotos
  if (document.querySelector('.pf-fichas--editor')) return;

  // Fichas: se abren sin saltar al principio de la página y se cierran con la X, con Esc o al pulsar fuera
  var abierta = null;
  function abrir(id) {
    var ficha = document.getElementById(id);
    if (!ficha || !ficha.classList.contains('pf-ficha')) return false;
    cerrar(true);
    abierta = ficha;
    ficha.classList.add('pf-ficha--abierta');
    document.documentElement.classList.add('pf-ficha-abierta');
    history.replaceState(null, '', '#' + id);
    var x = ficha.querySelector('[data-cerrar-ficha]'); if (x) x.focus({ preventScroll: true });
    return true;
  }
  function cerrar(sinHistoria) {
    if (!abierta) return;
    abierta.classList.remove('pf-ficha--abierta');
    document.documentElement.classList.remove('pf-ficha-abierta');
    abierta = null;
    if (!sinHistoria) history.replaceState(null, '', location.pathname + location.search);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-abrir-ficha]');
    if (a && a.getAttribute('data-abrir-ficha') && document.getElementById(a.getAttribute('data-abrir-ficha'))) {
      e.preventDefault(); abrir(a.getAttribute('data-abrir-ficha')); return;
    }
    if (e.target.closest('[data-cerrar-ficha]') || (abierta && e.target === abierta)) { e.preventDefault(); cerrar(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  if (/^#obra-\d+$/.test(location.hash)) abrir(location.hash.slice(1));
})();
