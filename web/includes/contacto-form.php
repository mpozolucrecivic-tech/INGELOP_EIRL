<section class="seccion"<?= seccion('formulario', 'Formulario de contacto') ?>>
    <div class="contenedor contacto">
        <div class="contacto__form">
            <?php if ($enviado): ?>
                <div class="alerta alerta--exito" role="status">
                    <?= icono('check') ?>
                    <div>
                        <strong>¡Mensaje enviado!</strong>
                        <p>Gracias por escribirnos. Te responderemos a la brevedad.</p>
                        <?php if ($adjuntoPerdido): ?><p>No pudimos recibir tu PDF con los términos de referencia: te lo pediremos al responderte.</p><?php endif; ?>
                    </div>
                </div>
            <?php elseif (isset($errores['general'])): ?>
                <div class="alerta alerta--error" role="alert"><?= e($errores['general']) ?></div>
            <?php endif; ?>

            <form method="post" action="contacto.php" enctype="multipart/form-data" novalidate data-contacto-api>
                <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
                <!-- Campo trampa: los usuarios no lo ven; los bots suelen llenarlo -->
                <div class="trampa" aria-hidden="true">
                    <label for="sitio_web">No llenar</label>
                    <input type="text" id="sitio_web" name="sitio_web" tabindex="-1" autocomplete="off">
                </div>

                <div class="form-grid">
                    <div class="campo">
                        <label for="nombre">Nombre y apellidos *</label>
                        <input id="nombre" name="nombre" required maxlength="120" value="<?= e($datos['nombre']) ?>" autocomplete="name"<?= isset($errores['nombre']) ? ' aria-invalid="true"' : '' ?>>
                        <?= $error('nombre') ?>
                    </div>
                    <div class="campo">
                        <label for="entidad">Entidad o empresa</label>
                        <input id="entidad" name="entidad" maxlength="150" value="<?= e($datos['entidad']) ?>" autocomplete="organization" placeholder="Opcional">
                        <?= $error('entidad') ?>
                    </div>
                    <div class="campo">
                        <label for="email">Correo electrónico *</label>
                        <input id="email" name="email" type="email" required maxlength="150" value="<?= e($datos['email']) ?>" autocomplete="email"<?= isset($errores['email']) ? ' aria-invalid="true"' : '' ?>>
                        <?= $error('email') ?>
                    </div>
                    <div class="campo">
                        <label for="telefono">Teléfono / celular</label>
                        <input id="telefono" name="telefono" type="tel" maxlength="20" value="<?= e($datos['telefono']) ?>" autocomplete="tel" placeholder="Opcional"<?= isset($errores['telefono']) ? ' aria-invalid="true"' : '' ?>>
                        <?= $error('telefono') ?>
                    </div>
                    <div class="campo">
                        <label for="tipo">Tipo de consulta</label>
                        <select id="tipo" name="tipo"<?= isset($errores['tipo']) ? ' aria-invalid="true"' : '' ?>>
                            <?php foreach ($tipos as $valorTipo => $nombreTipo): ?>
                                <option value="<?= e($valorTipo) ?>"<?= $datos['tipo'] === $valorTipo ? ' selected' : '' ?>><?= e($nombreTipo) ?></option>
                            <?php endforeach; ?>
                        </select>
                        <?= $error('tipo') ?>
                    </div>
                    <div class="campo">
                        <label for="tipoCliente">Tipo de cliente</label>
                        <select id="tipoCliente" name="tipoCliente"<?= isset($errores['tipoCliente']) ? ' aria-invalid="true"' : '' ?>>
                            <option value="">Selecciona…</option>
                            <?php foreach ($tiposCliente as $valorCliente => $nombreCliente): ?>
                                <option value="<?= e($valorCliente) ?>"<?= $datos['tipoCliente'] === $valorCliente ? ' selected' : '' ?>><?= e($nombreCliente) ?></option>
                            <?php endforeach; ?>
                        </select>
                        <?= $error('tipoCliente') ?>
                    </div>
                    <div class="campo campo--ancho">
                        <label for="servicio">Servicio de interés</label>
                        <select id="servicio" name="servicio" data-servicios="select">
                            <option value="">Selecciona…</option>
                            <?php foreach ($servicios as $slug => $nombre): ?>
                                <option value="<?= e($slug) ?>"<?= $datos['servicio'] === $slug ? ' selected' : '' ?>><?= e($nombre) ?></option>
                            <?php endforeach; ?>
                        </select>
                        <?= $error('servicio') ?>
                    </div>
                    <div class="campo">
                        <label for="ubicacion">Ubicación de la obra</label>
                        <input id="ubicacion" name="ubicacion" maxlength="200" value="<?= e($datos['ubicacion']) ?>" placeholder="Distrito y provincia"<?= isset($errores['ubicacion']) ? ' aria-invalid="true"' : '' ?>>
                        <?= $error('ubicacion') ?>
                    </div>
                    <div class="campo">
                        <label for="plazoDeseado">Plazo deseado</label>
                        <input id="plazoDeseado" name="plazoDeseado" maxlength="80" value="<?= e($datos['plazoDeseado']) ?>" placeholder="Ej. 60 días"<?= isset($errores['plazoDeseado']) ? ' aria-invalid="true"' : '' ?>>
                        <?= $error('plazoDeseado') ?>
                    </div>
                    <div class="campo campo--ancho">
                        <label for="mensaje">Cuéntanos sobre tu proyecto *</label>
                        <textarea id="mensaje" name="mensaje" rows="6" required maxlength="3000" placeholder="Tipo de obra, etapa en la que se encuentra y qué necesitas…"<?= isset($errores['mensaje']) ? ' aria-invalid="true"' : '' ?>><?= e($datos['mensaje']) ?></textarea>
                        <?= $error('mensaje') ?>
                    </div>
                    <div class="campo campo--ancho">
                        <label for="archivo">Términos de referencia (TDR)</label>
                        <!-- Sin JavaScript el archivo lo recibe PHP, con su propio límite; contacto.js lo cambia por el de la API -->
                        <input id="archivo" name="archivo" type="file" accept="application/pdf,.pdf" aria-describedby="archivo-ayuda" data-max-api="<?= adjunto_max_mb() ?>" data-max-php="<?= $maxPhpMb ?>"<?= isset($errores['archivo']) ? ' aria-invalid="true"' : '' ?>>
                        <p class="campo__ayuda" id="archivo-ayuda">Opcional. Un PDF de hasta <span data-max><?= $maxPhpMb ?></span> MB.</p>
                        <input type="hidden" name="adjunto_perdido" value="">
                        <?= $error('archivo') ?>
                    </div>
                </div>
                <button class="boton boton--primario" type="submit">Enviar solicitud <?= icono('flecha') ?></button>
                <p class="nota">Tus datos solo se usan para responder tu consulta. <a href="privacidad.php">Política de privacidad</a>.</p>
            </form>
        </div>

        <aside class="contacto__datos">
            <?php if (hay_whatsapp()): ?>
            <a class="dato" href="<?= e(whatsapp()) ?>" target="_blank" rel="noopener">
                <span class="dato__icono dato__icono--wsp"><?= icono('whatsapp') ?></span>
                <span><strong>WhatsApp</strong><?= e(EMPRESA['telefono'] !== '' ? EMPRESA['telefono'] : 'Escríbenos') ?></span>
            </a>
            <?php endif; ?>
            <?php if (EMPRESA['telefono'] !== ''): ?>
            <a class="dato" href="tel:<?= e(telefono_enlace()) ?>">
                <span class="dato__icono"><?= icono('telefono') ?></span>
                <span><strong>Llámanos</strong><?= e(EMPRESA['telefono']) ?></span>
            </a>
            <?php endif; ?>
            <?php if (EMPRESA['email'] !== ''): ?>
            <a class="dato" href="mailto:<?= e(EMPRESA['email']) ?>">
                <span class="dato__icono"><?= icono('correo') ?></span>
                <span><strong>Correo</strong><?= e(EMPRESA['email']) ?></span>
            </a>
            <?php endif; ?>
            <?php if (EMPRESA['direccion'] !== ''): ?>
            <a class="dato" href="https://www.google.com/maps/search/?api=1&amp;query=<?= $mapa ?>" target="_blank" rel="noopener">
                <span class="dato__icono"><?= icono('mapa') ?></span>
                <span><strong>Oficina</strong><?= e(direccion_completa()) ?></span>
            </a>
            <?php endif; ?>
            <?php if (EMPRESA['horario'] !== ''): ?>
            <div class="dato dato--estatico">
                <span class="dato__icono"><?= icono('reloj') ?></span>
                <span><strong>Horario de atención</strong><?= e(EMPRESA['horario']) ?></span>
            </div>
            <?php endif; ?>
            <div class="siguientes">
                <h2 class="siguientes__titulo">¿Qué pasa después de escribirnos?</h2>
                <ol>
                    <li><span>1</span><div><strong>Revisamos tu consulta</strong>El equipo técnico evalúa el alcance y los términos de referencia.</div></li>
                    <li><span>2</span><div><strong>Te contactamos</strong>Coordinamos los detalles y, si hace falta, una visita a campo.</div></li>
                    <li><span>3</span><div><strong>Recibes la propuesta</strong>Técnica y económica, con plazos y entregables.</div></li>
                </ol>
            </div>
        </aside>
    </div>
</section>

