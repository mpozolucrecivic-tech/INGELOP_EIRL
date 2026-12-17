# Compila el frontend de la intranet y lo sirve con Caddy (que además hace de proxy HTTPS)
# Contexto de build: raíz del repositorio

FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
# La API se sirve en el mismo dominio bajo /api/v1
ENV VITE_API_URL=/api/v1
# Dirección pública de la web informativa: muestras de plantillas, capturas y enlaces "Ver mi web".
# Sin ella, la intranet compilada apunta a http://localhost:8080.
ARG VITE_WEB_URL
RUN test -n "$VITE_WEB_URL" || (echo "Falta VITE_WEB_URL (lo pasa docker-compose.prod.yml desde DOMINIO_WEB)" && exit 1)
ENV VITE_WEB_URL=$VITE_WEB_URL
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv/intranet
COPY deploy/Caddyfile /etc/caddy/Caddyfile
