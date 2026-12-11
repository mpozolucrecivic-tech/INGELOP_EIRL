// Formulario de contacto -> API (POST /contacto).
// Respaldo: si la API no responde (sin conexión, demora o error 5xx), el formulario
// se envía por PHP como siempre (correo + storage/mensajes.csv). Sin JavaScript, funciona solo con PHP.
(function () {
  var API = document.body.getAttribute('data-api');
  // Web de «Mis webs» desde la que se envía (variable SITIO del PHP); sin ella, la principal
  var SITIO = document.body.getAttribute('data-sitio');
  var form = document.querySelector('form[data-contacto-api]');
  if (!API || !form || !window.fetch) return;

  var contenedor = form.parentNode;
  var boton = form.querySelector('button[type="submit"]');
  var enviando = false;

  // Nombre del campo en la API -> nombre del campo en el formulario
  var CAMPOS = { nombre: 'nombre', correo: 'email', telefono: 'telefono', entidad: 'entidad', servicio: 'servicio', tipo: 'tipo', tipoCliente: 'tipoCliente', ubicacion: 'ubicacion', plazoDeseado: 'plazoDeseado', mensaje: 'mensaje', archivo: 'archivo' };

  // Con JavaScript el PDF va a la API, que acepta archivos más grandes que PHP
  var MB = 1024 * 1024;
  var archivo = form.elements.archivo;
  var ayuda = form.querySelector('[data-max]');
  if (archivo && ayuda) ayuda.textContent = archivo.getAttribute('data-max-api');

  function valor(nombre) {
    var campo = form.elements[nombre];
    return campo ? campo.value.trim() : '';
  }

  function limpiarAvisos() {
    contenedor.querySelectorAll('.alerta').forEach(function (a) { a.remove(); });
    form.querySelectorAll('.campo__error').forEach(function (p) { p.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); });
  }

  // Mismo HTML que los avisos de contacto.php
  function aviso(tipo, titulo, texto) {
    var div = document.createElement('div');
    div.className = 'alerta alerta--' + tipo;
    div.setAttribute('role', tipo === 'exito' ? 'status' : 'alert');
    div.tabIndex = -1;
    if (tipo === 'exito') {
      var icono = document.getElementById('iconos-api');
      var check = icono && icono.content.querySelector('[data-icono="check"]');
      if (check) div.appendChild(check.firstElementChild.cloneNode(true));
      var cuerpo = document.createElement('div');
      var strong = document.createElement('strong');
      strong.textContent = titulo;
      var p = document.createElement('p');
      p.textContent = texto;
      cuerpo.append(strong, p);
      div.appendChild(cuerpo);
    } else {
      div.textContent = texto;
    }
    contenedor.insertBefore(div, form);
    div.focus();
  }

  function errorDeCampo(campoApi, mensaje) {
    var campo = form.elements[CAMPOS[campoApi] || campoApi];
    if (!campo) return false;
    campo.setAttribute('aria-invalid', 'true');
    var p = document.createElement('p');
    p.className = 'campo__error';
    p.textContent = mensaje;
    campo.parentNode.appendChild(p);
    return true;
  }

  // Respaldo: envío normal del formulario a contacto.php (form.submit() no vuelve a disparar este evento)
  function enviarPorPhp() {
    // Un PDF que PHP no puede recibir haría fallar todo el envío: se manda el mensaje sin él y se avisa al cliente
    if (archivo && archivo.files[0] && archivo.files[0].size > archivo.getAttribute('data-max-php') * MB) {
      archivo.value = '';
      form.elements.adjunto_perdido.value = '1';
    }
    form.submit();
  }

  form.addEventListener('submit', function (evento) {
    evento.preventDefault();
    if (enviando) return;
    limpiarAvisos();
    var pdf = archivo && archivo.files[0];
    var maximo = archivo && archivo.getAttribute('data-max-api');
    if (pdf && (pdf.size > maximo * MB || !/\.pdf$/i.test(pdf.name))) {
      errorDeCampo('archivo', pdf.size > maximo * MB ? 'El PDF debe pesar como máximo ' + maximo + ' MB.' : 'Adjunta los términos de referencia en PDF.');
      archivo.focus();
      return;
    }
    enviando = true;
    boton.disabled = true;

    var datos = {
      nombre: valor('nombre'),
      correo: valor('email'),
      telefono: valor('telefono'),
      entidad: valor('entidad'),
      servicio: valor('servicio'),
      tipo: valor('tipo') || 'CONTACTO',
      tipoCliente: valor('tipoCliente'),
      ubicacion: valor('ubicacion'),
      plazoDeseado: valor('plazoDeseado'),
      mensaje: valor('mensaje'),
      sitio_web: valor('sitio_web'), // campo trampa
    };

    // Con PDF se envía como formulario (el navegador pone la cabecera); sin él, como JSON
    var cuerpoEnvio = JSON.stringify(datos);
    var cabeceras = { Accept: 'application/json' };
    if (pdf) {
      cuerpoEnvio = new FormData();
      Object.keys(datos).forEach(function (k) { cuerpoEnvio.append(k, datos[k]); });
      cuerpoEnvio.append('archivo', pdf);
    } else {
      cabeceras['Content-Type'] = 'application/json';
    }

    var control = window.AbortController ? new AbortController() : null;
    var limite = setTimeout(function () { if (control) control.abort(); }, pdf ? 120000 : 8000);

    fetch(API + '/contacto' + (SITIO ? '?sitio=' + encodeURIComponent(SITIO) : ''), {
      method: 'POST',
      headers: cabeceras,
      body: cuerpoEnvio,
      signal: control ? control.signal : undefined,
    })
      // Segundo argumento de then(): solo fallas de red o tiempo agotado van al respaldo PHP.
      // Así un error al mostrar el resultado nunca reenvía (y duplica) un mensaje ya guardado.
      .then(function (res) {
        clearTimeout(limite);
        if (res.status >= 500) return enviarPorPhp(); // API con fallas: respaldo PHP
        return res.json().catch(function () { return {}; }).then(function (cuerpo) {
          if (res.status === 201) {
            form.reset();
            aviso('exito', '¡Mensaje enviado!', 'Gracias por escribirnos. Te responderemos a la brevedad.');
          } else if (res.status === 422 && cuerpo.errors) {
            var sinCampo = [];
            cuerpo.errors.forEach(function (e) {
              if (!errorDeCampo(String(e.campo).replace(/^body\./, ''), e.mensaje)) sinCampo.push(e.mensaje);
            });
            if (sinCampo.length) aviso('error', '', sinCampo.join(' '));
            var primero = form.querySelector('[aria-invalid="true"]');
            if (primero) primero.focus();
          } else {
            // 429 (demasiados envíos) u otro error con mensaje de la API
            aviso('error', '', cuerpo.message || 'No se pudo enviar el mensaje. Inténtalo de nuevo.');
          }
          enviando = false;
          boton.disabled = false;
        });
      }, function () {
        clearTimeout(limite);
        enviarPorPhp();
      });
  });
})();
