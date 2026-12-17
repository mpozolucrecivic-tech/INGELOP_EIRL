# Guía de despliegue – INGELOP en Amazon Lightsail con sslip.io

Esta guía publica **la web informativa y la intranet** en un servidor de Amazon Lightsail, **sin comprar dominio**. Sirve para una demostración o presentación de pocos días. Para dejarlo en producción con un dominio propio, sigue [DESPLIEGUE.md](DESPLIEGUE.md).

[sslip.io](https://sslip.io) es un servicio gratuito que convierte la IP del servidor en una dirección web: `3-85-120-45.sslip.io` lleva a la IP `3.85.120.45`. No hay que registrarse ni configurar DNS, y Caddy obtiene igual el certificado HTTPS (el candado del navegador).

Si la IP de tu servidor es `3.85.120.45`, el resultado será:

| Dirección | Qué muestra |
|---|---|
| `https://3-85-120-45.sslip.io` | Web informativa (PHP) |
| `https://intranet.3-85-120-45.sslip.io` | Intranet (sistema interno) |

> Tiempo estimado: 45 minutos. Costo: unos US$ 3 por una semana, o US$ 0 si lo cubren los créditos gratuitos de AWS.

---

## 1. Lo que necesitas antes de empezar

- **Una cuenta de AWS** con tarjeta registrada.
- **Un correo** para los avisos de los certificados HTTPS.
- Opcional: una **cuenta de Gmail** creada para el sistema, con verificación en 2 pasos y una "contraseña de aplicación", si quieres que en la demostración funcionen la recuperación de contraseña y los avisos del formulario de contacto.

**Antes que nada, crea una alerta de gasto:** en la consola de AWS, ve a *Billing and Cost Management* → *Budgets* → *Create budget* → plantilla *Zero spend budget* o un presupuesto mensual de US$ 5. Así te avisa por correo si algo empieza a cobrar.

## 2. Crear el servidor

1. Entra a [lightsail.aws.amazon.com](https://lightsail.aws.amazon.com) y pulsa **Create instance**.
2. **Región:** elige **São Paulo** si aparece, por cercanía a Perú. Si no, *Virginia (us-east-1)*.
3. **Plataforma:** *Linux/Unix*. **Blueprint:** *OS Only* → **Ubuntu 24.04 LTS**.
4. **Plan:** el de **2 GB de RAM**. Con menos memoria la base de datos, la API y la web no caben juntas.
5. Ponle un nombre (por ejemplo, `ingelop-demo`) y pulsa **Create instance**. Tarda uno o dos minutos en quedar *Running*.

## 3. IP fija y puertos

Abre el servidor en Lightsail y ve a la pestaña **Networking**:

1. **IP estática:** pulsa *Attach static IP* → *Create static IP*, y asígnala al servidor. Es gratis mientras esté asignada. **No te saltes este paso:** sin IP estática, la IP cambia si el servidor se reinicia y las direcciones dejan de funcionar.
2. **Anota la IP estática.** En el resto de la guía aparece como `3.85.120.45`: reemplázala siempre por la tuya.
3. **Firewall (IPv4):** deben estar abiertos estos puertos. Por defecto solo vienen el 22 y el 80, así que agrega el **443** con *Add rule* → *HTTPS*.

| Aplicación | Puerto |
|---|---|
| SSH | 22 |
| HTTP | 80 |
| HTTPS | 443 |

## 4. Conectarte al servidor

Lo más sencillo es la terminal del navegador: en la pestaña *Connect* del servidor, pulsa **Connect using SSH**.

Si prefieres la terminal de tu computadora, descarga la clave en Lightsail → *Account* → *SSH keys* → *Default keys* (la de tu región) y ejecuta:

```bash
chmod 400 ~/Downloads/LightsailDefaultKey-sa-east-1.pem
ssh -i ~/Downloads/LightsailDefaultKey-sa-east-1.pem ubuntu@3.85.120.45
```

Ya conectado, pasa a administrador. **Todos los comandos siguientes se ejecutan así:**

```bash
sudo -i
```

## 5. Preparar el servidor

```bash
# Actualizar el sistema
apt update && apt upgrade -y

# Docker (script oficial)
curl -fsSL https://get.docker.com | sh

# Zona horaria de Perú (fechas de los registros)
timedatectl set-timezone America/Lima

# Memoria de intercambio (swap) de 2 GB: sin ella, la primera compilación
# de las imágenes puede quedarse sin memoria en un servidor de 2 GB
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

> No hace falta activar `ufw`: el firewall de Lightsail del paso 3 ya deja pasar solo los puertos 22, 80 y 443.

## 6. Descargar el proyecto

```bash
git clone https://github.com/mpozolucrecivic-tech/INGELOP_EIRL.git /opt/ingelop
cd /opt/ingelop
```

> Si el repositorio es **privado**, GitHub te pedirá usuario y un *token* en lugar de contraseña (GitHub → Settings → Developer settings → Personal access tokens).

## 7. Configurar

Genera los dos secretos y cópialos en algún lado:

```bash
openssl rand -hex 24   # para POSTGRES_PASSWORD
openssl rand -hex 48   # para JWT_SECRET
```

Crea la configuración:

```bash
cp deploy/.env.example deploy/.env
nano deploy/.env
```

Completa estas líneas con **tu** IP, con los puntos cambiados por guiones:

```
DOMINIO_WEB=3-85-120-45.sslip.io
DOMINIO_INTRANET=intranet.3-85-120-45.sslip.io
EMAIL_ACME=tu-correo@gmail.com
POSTGRES_PASSWORD=<el primer valor generado>
JWT_SECRET=<el segundo valor generado>
```

- Escribe los dominios **sin** `https://` y **sin** `/` al final.
- No hace falta tocar nada más. La lista de orígenes permitidos de la API (CORS), los enlaces de los correos y la dirección de la API que usa la web se arman solos a partir de `DOMINIO_WEB` y `DOMINIO_INTRANET`.
- `SMTP_*` es opcional. Si lo dejas vacío, los mensajes del formulario igual se guardan y se ven en la intranet.

Guarda con `Ctrl+O`, `Enter` y sal con `Ctrl+X`. Luego protege el archivo:

```bash
chmod 600 deploy/.env
```

## 8. Levantar todo

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

La primera vez tarda entre 5 y 10 minutos, porque compila las imágenes. Para ver que todo esté arriba:

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env ps
```

Los 4 servicios (`db`, `api`, `web`, `caddy`) deben aparecer como `running`. Las migraciones de la base de datos se aplican solas al arrancar la API.

Abre `https://3-85-120-45.sslip.io` y `https://intranet.3-85-120-45.sslip.io` (con tu IP). Si el candado no aparece de inmediato, espera un par de minutos a que Caddy obtenga los certificados.

Los servicios arrancan solos si el servidor se reinicia.

## 9. Crear el administrador

En producción **no** se cargan datos de demostración. Crea tu usuario administrador (con una contraseña de al menos 10 caracteres):

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec \
  -e ADMIN_PASSWORD='<clave-segura>' api \
  node dist/scripts/crearAdmin.js correo.de.gerencia@gmail.com "Nombre Apellido"
```

Entra a la intranet con ese correo y contraseña.

## 10. Preparar la presentación

Hazlo **al menos un día antes**, para tener tiempo de corregir cualquier problema:

- [ ] La web y la intranet abren con candado HTTPS, también desde el celular con datos móviles (no solo con el wifi de tu casa).
- [ ] Puedes iniciar sesión en la intranet.
- [ ] Cargaste datos de muestra para mostrar: clientes, equipo técnico, algunos proyectos y cotizaciones, y las páginas de la web desde el CMS.
- [ ] Probaste subir un plano o documento.
- [ ] Enviaste un mensaje desde el formulario de contacto de la web y aparece en la intranet.
- [ ] Tienes anotadas las dos direcciones y el usuario y la contraseña de la demostración.

## 11. Actualizar después de un cambio

Si corriges algo y lo subes a GitHub antes de la presentación:

```bash
cd /opt/ingelop
git pull
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

Los datos que cargaste (base de datos, planos y certificados) están en volúmenes de Docker y **no se pierden** al actualizar.

## 12. Comandos útiles

```bash
C="docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env"
$C ps                     # estado de los servicios
$C logs -f api            # registros de la API
$C logs -f caddy          # certificados / HTTPS
$C logs -f web            # web PHP
$C restart api            # reiniciar un servicio
```

## 13. Apagar todo al terminar

Cuando ya no lo necesites, borra **las dos cosas**. Si no, AWS sigue cobrando:

1. Lightsail → el servidor → menú **⋮** → **Delete**.
2. Lightsail → **Networking** → la IP estática → **Delete**. Una IP estática que no está asignada a ningún servidor **sí cobra**.
3. Si creaste *snapshots* (copias del servidor), bórralos también en la pestaña *Snapshots*.

Al borrar el servidor se borran también todos los datos cargados. Si quieres conservarlos, descarga antes un respaldo de la base de datos:

```bash
cd /opt/ingelop
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec -T db \
  pg_dump -U ingelop -Fc ingelop > /home/ubuntu/ingelop.dump
```

Y desde tu computadora (con la clave del paso 4):

```bash
scp -i ~/Downloads/LightsailDefaultKey-sa-east-1.pem ubuntu@3.85.120.45:/home/ubuntu/ingelop.dump .
```

## Pasar después a un dominio propio

Si más adelante compras un dominio, crea sus registros DNS apuntando a la misma IP estática (paso 2 de [DESPLIEGUE.md](DESPLIEGUE.md)), cambia `DOMINIO_WEB` y `DOMINIO_INTRANET` en `deploy/.env` y ejecuta otra vez el comando del paso 8. No hay que reinstalar nada.

## Problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| La página no carga o dice "no seguro" | El puerto 443 no está abierto en el firewall de Lightsail (paso 3), o hay un error en la IP escrita en `DOMINIO_*` (recuerda: guiones, no puntos). Revisa `$C logs caddy` |
| Caddy muestra `rateLimited` en sus registros | Let's Encrypt limitó los certificados para sslip.io. Usa nip.io, que funciona igual: `DOMINIO_WEB=3-85-120-45.nip.io` y `DOMINIO_INTRANET=intranet.3-85-120-45.nip.io`, y repite el paso 8 |
| La compilación se corta con `Killed` o se queda colgada | Falta la memoria de intercambio. Revisa con `free -h` que aparezca `Swap: 2.0Gi` (paso 5) |
| La intranet abre pero no carga datos | `DOMINIO_INTRANET` no coincide con la dirección que usas en el navegador. Corrígelo y repite el paso 8 |
| Las direcciones dejaron de funcionar tras reiniciar | El servidor no tiene IP estática y la IP cambió (paso 3) |
| `Define POSTGRES_PASSWORD…` al levantar | Falta completar `deploy/.env` |
| Error 413 al subir un plano | El archivo supera `MAX_UPLOAD_MB` (50 MB por defecto) |
| Cambié `deploy/.env` y no hace efecto | Ejecuta de nuevo el comando del paso 8 |
