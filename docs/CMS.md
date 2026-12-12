# CMS de INGELOP

La intranet incluye un editor de páginas conectado a la web PHP. Los módulos de proyectos, clientes, planos y presupuestos conservan su función de gestión interna.

## Activación

Con PostgreSQL disponible, desde la raíz:

```powershell
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:deploy
npm run build
```

Reinicia la API y la intranet. En `backend/.env`, configura `CMS_WEB_URL` con la dirección pública de la web PHP; en local es `http://localhost:8080` y **en producción es obligatorio** (por ejemplo `https://ingelop.wuaze.com`): si falta, la API no arranca en producción. Esta dirección se utiliza para las vistas previas, las URLs canónicas y `sitemap.php`. El despliegue Docker de producción toma el valor de `DOMINIO_WEB` automáticamente y aplica las migraciones al arrancar la API.

La migración agrega tres tablas y el permiso `Usuario.puedeEditarWeb`; no borra ni transforma los datos operativos existentes. Aplica primero la migración y arranca después la nueva API, porque la autenticación ahora consulta ese campo.

## Preparar y publicar contenido

La intranet presenta el CMS con lenguaje sencillo, pensado para personas sin conocimientos técnicos. Incluye una explicación «¿Cómo funciona?» en la propia pantalla.

1. Entra en **Página web → Mi página web**. Verás una tarjeta por página (Inicio, Nosotros, Servicios, Proyectos, Contacto y las que se creen), con su estado: *Publicada*, *Cambios sin publicar*, *Sin publicar* o *Sin cambios*. Debajo están los atajos a **Logo y menú**, **Fotos** y, para la jefatura, **Lista de servicios**, **Proyectos realizados** y **Teléfono, correo y redes**.
2. Al abrir una página, la izquierda muestra sus **bloques** (en la API: `bloques`) y la derecha una **vista en vivo** de la web PHP real (computadora o celular), que se actualiza mientras se edita, sin guardar. Cada bloque muestra solo los campos que usa: *Texto con foto* (título, texto, foto y botón opcional), *Lista de servicios*, *Proyectos realizados* y *Formulario de contacto* (solo en `contacto`, y no se puede borrar ni ocultar).
3. **Guardar cambios** guarda el borrador. La versión publicada sigue siendo la misma.
4. La jefatura pulsa **Publicar en la web**. Quien tiene el permiso «Puede preparar páginas…» ve «Guardado. La jefatura lo publicará».
5. **Versiones anteriores** lista el historial y permite recuperar cualquier versión como borrador. **Quitar de la web…** retira la publicación.

Las fotos se suben en **Fotos** (arrastrando o eligiendo archivos) y se eligen con miniatura desde cada bloque con **Poner una foto**; también se pueden subir desde ese mismo selector. El título, la descripción para Google y la imagen para redes están en el apartado opcional «Cómo aparece en Google y al compartir en redes».

**Páginas originales sobre su plantilla.** Inicio, Nosotros, Servicios, Proyectos y Contacto son documentos de tipo `plantilla`: la web PHP sigue usando `index.php`, `nosotros.php`… y solo cambia lo que se editó. Cada texto fijo de esas plantillas se escribe `txt('clave', 'texto original', 'Etiqueta', $largo)`, cada foto de fondo `foto_web('clave', 'ruta original')`, y cada parte se captura con `parte('id')` / `fin_parte()` e `imprimir_partes()` la imprime en el orden elegido. El documento guarda `campos` (textos cambiados), `fotos` (ids de la biblioteca), `orden` y `ocultas`. Lo que va *entre asteriscos* se pinta con el color de la marca. Sin cambios, la página es idéntica a la plantilla. La plantilla es la única fuente de los textos originales: en la vista previa, la página informa al editor sus partes y campos (`postMessage` `ingelop-inventario`), y los textos se pueden escribir en el panel o directamente sobre la página (`contenteditable`).

**Temas y colores.** En **Diseño, colores y menú** (documento `configuracion`) se elige una de 9 plantillas (`diseno`: `fotografico` = Constructora, `audaz`, `startup`, `dividido`, `calido`, `editorial`, `minimalista`, `oscuro`, `corporativo`), también desde la galería **Plantillas** (`/cms/plantillas`), que muestra cada una con la web real (`index.php?muestra_tema=…&muestra_paleta=…`, solo cambia el aspecto de esa vista y lleva `noindex`) y una de 6 paletas (`paleta`: `verde`, `azul`, `petroleo`, `terracota`, `grafito`, `vino`). `header.php` añade al `<body>` las clases `diseno-*` y `paleta-*` (solo valores de la lista) y `web/assets/css/temas.css` las define: las paletas redefinen las variables `--marca-*`; los temas cambian la estructura visual (portada dividida, sin fotos, todo oscuro, barra de contacto y menú sólido…) sin tocar el HTML. Sin documento publicado, la web usa Constructora y Verde INGELOP.

**Clic para editar.** En la vista previa (`vista_previa`), cada bloque sale con `data-bloque="<id>"` y un script que, solo si la página está dentro de la intranet, envía `postMessage({tipo: 'ingelop-editar-bloque', bloque})` al origen de `INTRANET_URL`. El editor comprueba que el mensaje venga del origen de la web y abre ese bloque. Las páginas públicas no llevan nada de esto.

**Vista en vivo.** Cada cambio en el editor (con medio segundo de espera) llama a `POST /cms/documentos/:clave/vista-en-vivo` con el contenido sin guardar. La API lo valida, lo guarda **solo en memoria** 10 minutos (no crea versiones ni historial ni registros de auditoría) y devuelve una URL de vista previa con un token de propósito `cms-preview-live`. La intranet carga esa URL en un segundo marco oculto y lo muestra cuando está listo, en el mismo punto de la página. El diseño y la paleta se aplican al instante por `postMessage`. Con varias instancias de la API haría falta un almacén compartido; el despliegue actual usa una sola.

**Vista previa incrustada.** La web PHP envía `Content-Security-Policy: frame-ancestors 'self' <INTRANET_URL>` en todas sus páginas, para que solo la intranet pueda mostrarlas al lado del editor (vista en vivo). Ningún otro sitio puede incrustarlas. `INTRANET_URL` admite varias direcciones separadas por comas: en desarrollo, `docker-compose.yml` permite la intranet en `:5173` y en `:5174`, porque Vite usa el 5174 cuando el 5173 está ocupado. Si la intranet corre en un puerto que no está en la lista, Chrome bloquea la vista previa y muestra un icono de error en su lugar. Configura `INTRANET_URL` en el servidor de la web (en Docker ya viene en `docker-compose.yml` y `deploy/docker-compose.prod.yml`; en un hosting compartido, edita el valor por defecto en `web/includes/api.php`).

Los documentos iniciales ofrecen textos de partida; no son una copia visual exacta de las plantillas PHP originales. Revisa las secciones en vista previa antes de su primera publicación. Hasta publicar, las páginas originales conservan su cuerpo anterior.

Para crear una página, escribe una URL como `equipo` o `preguntas-frecuentes`, pulsa **Crear página**, añade sus secciones y guarda. Su dirección será `pagina.php?slug=equipo`. Publica primero la página y después añádela al documento **Marca y menú**. Los enlaces a páginas nuevas sin publicar no se muestran en la navegación pública.

**Marca y menú** permite cambiar nombre, subtítulo, descripción, logo y etiquetas, orden y destinos del menú. La razón social, RUC y datos registrales de las plantillas originales siguen definidos en `web/includes/config.php`.

**Retirar publicación** conserva el borrador y el historial. Las páginas nuevas dejan de estar disponibles; las cinco páginas originales recuperan su plantilla anterior. No equivale a eliminar la ruta original del sitio.

## Historial y cambios simultáneos

Cada guardado, publicación, retirada y restauración conserva contenido, acción, fecha y autor. El editor muestra las últimas cien revisiones. **Restaurar como borrador** recupera una revisión sin reemplazar automáticamente lo publicado.

Las operaciones incluyen la versión que el editor abrió. Si otro usuario modificó el documento, la API responde `409` para impedir una sobrescritura silenciosa. Copia tus cambios pendientes, recarga y combínalos con la versión nueva.

## Biblioteca de imágenes

En **Biblioteca de imágenes**, sube JPG, PNG o WEBP y añade un texto alternativo. Puedes reutilizar cada imagen en varias secciones, como logo o como imagen social. El tamaño máximo se configura con `MAX_FOTO_MB` (5 MB por defecto); se comprueba extensión, MIME y firma del archivo.

Las imágenes se guardan en el almacenamiento existente (`uploads/cms`). Las miniaturas administrativas requieren autenticación. Una imagen solo se sirve públicamente cuando algún documento publicado la utiliza; las vistas previas autorizadas también pueden mostrar sus imágenes de borrador. No se incluye eliminación de imágenes para preservar las referencias de las revisiones históricas.

## Permisos

- **Jefatura (`ADMIN`):** editar, revisar, publicar, retirar y gestionar accesos.
- **Usuario con “Puede preparar páginas…”:** editar páginas y marca, restaurar borradores, generar vistas previas y gestionar la biblioteca; no puede publicar ni acceder a la administración de usuarios.
- **Usuario sin ese permiso:** conserva su acceso habitual a los proyectos asignados.

La jefatura asigna el permiso en **Accesos a la intranet**. El usuario debe recargar su sesión para que aparezcan las nuevas opciones del menú. Los permisos del servidor y la desactivación de cuentas se verifican en cada petición autenticada; no es necesario esperar a que expire el JWT para retirar su acceso.

Los módulos existentes **Servicios**, **Proyectos realizados** y **Datos de la empresa** mantienen sus controles de visibilidad y sus cambios directos. El flujo de borrador, historial y publicación del nuevo editor se aplica a páginas y configuración de marca/menú, no a los registros de esos módulos. Por ello, cambiar un servicio actualiza su listado en todas las páginas que lo muestran.

## Web pública y respaldo

El PHP lee `GET /api/v1/web` antes de generar HTML. La respuesta contiene datos de contacto, proyectos, servicios, documentos publicados, imágenes referenciadas y URL pública. Los servicios también se renderizan en el servidor, incluidas sus fotos; ya no dependen de un reemplazo posterior por JavaScript.

Una respuesta con `servicios: []` (todos ocultos desde la intranet) muestra cero servicios. Si la API no responde y no hay copia de respaldo, se muestran los servicios fijos de `config.php`, para que la web nunca se vea vacía.

Si la API falla, se usa la última respuesta buena, sin importar su antigüedad. Mientras la API siga caída puede verse una publicación que ya se retiró; se corrige sola cuando la API vuelve a responder. Los borradores de vista previa nunca se escriben en esa copia: usan una respuesta privada sin caché, con `noindex` y `Referrer-Policy: no-referrer`.

`sitemap.php` incluye las páginas originales y las páginas adicionales publicadas. No acepta vista previa. Los títulos, descripciones, imagen social y URL canónica se generan en PHP.

## Verificación

```powershell
npm run build
npm run test:cms
# PHP debe estar en PATH, o indicar su ejecutable:
$env:PHP_BIN = 'C:\xampp\php\php.exe'
npm run test:cms:web
```

`test:cms` prueba validación de contenido e imágenes y el flujo HTTP de permisos, publicación, borradores, conflictos, restauración y vistas previas con persistencia simulada. No prueba PostgreSQL ni aplica migraciones.

`test:cms:web` levanta PHP contra una API de prueba y usa una copia temporal de `web/`. Comprueba renderizado, escape de textos, formulario y CSRF, SEO, sitemap, lista vacía de servicios, caducidad de caché y aislamiento de vistas previas. No envía correos ni toca mensajes o caché reales.

Con la API y PostgreSQL disponibles, ejecuta además la colección existente con `npm run test:e2e` en una base de pruebas. La comprobación de despliegue debe incluir aplicar la migración y recorrer el editor con una cuenta administrativa y otra con permiso de editor.
