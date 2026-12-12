# Auditoría UX/UI de la intranet — INGELOP_EIRL

**Fecha:** 2026-12-11
**Alcance:** intranet (`frontend/src`). Complementa la auditoría técnica del 2026-12-03 (`AUDITORIA.md`); no repite lo que esa ya documenta (dependencias vulnerables, CSP, 423 tests e2e).
**Modo:** solo lectura. No se modificó ningún archivo del proyecto salvo este informe.
**Criterios usados:** skills `frontend-design`, `vercel-react-best-practices` y `vercel-composition-patterns`, y WCAG 2.2 AA.
**Verificación:** revisión del código con archivo:línea, contraste calculado con la fórmula WCAG y `tsc -b` del frontend sin errores. **No se hizo recorrido en el navegador:** la extensión de Chrome no estaba conectada. Los hallazgos que dependen de verlo en pantalla van marcados como [no verificado en pantalla].

---

## 1. Resumen ejecutivo

La base es buena: hay componentes compartidos coherentes (`Button`, `Field`, `Modal` con trampa de foco, `useConfirm` en lugar de `confirm()` nativo), lazy loading por ruta, una tabla que se convierte en tarjetas en el celular y estados de vacío y error en casi todas las pantallas. Los problemas no son de "está roto", sino de fricción en el uso diario. Los tres cambios con más impacto para el usuario son:

1. **Guardar los filtros en la URL** (lista de proyectos y otras listas): hoy se pierden al volver atrás desde un proyecto.
2. **No perder lo escrito en un formulario**: un clic fuera del modal o la tecla Escape lo cierra y borra el formulario sin avisar.
3. **Corregir el contraste** del texto gris claro y de los títulos del menú lateral, que no cumple WCAG AA.

---

## 2. Hallazgos UX/UI

### 2.1 Navegación y layout general (`components/layout/AppLayout.tsx`)

| # | Problema | Por qué afecta al usuario | Evidencia | Mejora propuesta | Severidad | Esfuerzo |
|---|---|---|---|---|---|---|
| N1 | El menú móvil no se cierra con Escape, no retiene el foco y no bloquea el scroll del fondo (el `Modal` sí hace las tres cosas). | Con teclado o lector de pantalla, el foco se escapa detrás del menú. En el celular, el fondo se desplaza al hacer scroll dentro del menú. | `AppLayout.tsx:307-321` | Reutilizar la lógica de foco/Escape/overflow del `Modal` (extraerla a un hook `useCapaModal`) o montar el menú como un `Modal` lateral. | Media | S |
| N2 | El encabezado superior repite el nombre de la sección, que ya aparece en el `h1` de cada página, y agrega una etiqueta fija en mayúsculas ("Gestión de proyectos y documentos"). | Ocupa la franja más visible con información redundante; en el detalle de un proyecto solo dice "Detalle del proyecto". | `AppLayout.tsx:333-336` | Usar esa franja para una **ruta de migas** (Proyectos › nombre del proyecto › Planos) o para una búsqueda global. Quitar la etiqueta fija. | Media | M |
| N3 | No hay búsqueda global. El administrador tiene más de 15 destinos repartidos en dos paneles (Gestión / Página web). | Para llegar a un proyecto, un cliente o un documento hay que saber en qué sección está. | `AppLayout.tsx:57-107` | Búsqueda global con atajo `Ctrl/⌘+K` sobre proyectos, clientes y secciones del menú. | Media | M |
| N4 | El vocabulario cambia según la pantalla: en el menú dice "Accesos" (`/usuarios`) y "Cobranzas"; en el proyecto, la pestaña es "Dinero" y la de Ajustes vive en `/configuracion`; el estado vacío de la lista habla de la "pestaña Configuración", que no existe con ese nombre. | El usuario aprende la app por sus palabras. Si la misma cosa tiene dos nombres, busca en el lugar equivocado. | `ProyectoPage.tsx:51-52`, `ProyectosPage.tsx:98`, `AppLayout.tsx:70-75` | Elegir un nombre por concepto y usarlo en el menú, las pestañas, los mensajes y la URL (por ejemplo, "Ajustes" en todas partes). | Baja | S |
| N5 | Objetivos táctiles de 32 px: `Button size="sm"` (67 usos), `IconButton` (66 usos), hamburguesa y cerrar menú. | Cumple el mínimo AA de 24 px, pero queda lejos de los 44 px recomendados para el celular, y en las tablas los íconos de editar y eliminar quedan juntos (riesgo de tocar el que no es). | `Button.tsx:23`, `Button.tsx:63`, `AppLayout.tsx:325-330` | En `<640px`, subir `sm` e `IconButton` a 40-44 px (`max-sm:size-11`) o ampliar el área táctil con un pseudo-elemento. | Media | S |

### 2.2 Lista de proyectos (`pages/ProyectosPage.tsx`)

| # | Problema | Por qué afecta al usuario | Evidencia | Mejora propuesta | Severidad | Esfuerzo |
|---|---|---|---|---|---|---|
| P1 | Estado, rubro, vista (lista/cronograma) y "ver archivados" viven en `useState`. La búsqueda se lee de la URL al entrar, pero nunca se escribe en ella. | Al filtrar, abrir un proyecto y volver con "Atrás", **todos los filtros se pierden**. Tampoco se puede compartir un enlace a una vista filtrada. | `ProyectosPage.tsx:20-25` | Guardar todos los filtros en `useSearchParams` (con `replace: true` para no llenar el historial). Aplicar lo mismo en Clientes, Documentos y Auditoría. | **Alta** | S |
| P2 | Cada cambio de filtro o de búsqueda cambia la `queryKey` y, sin `placeholderData`, la tabla se reemplaza por un spinner. | La lista "parpadea" en cada letra que se escribe y se pierde la posición de lectura. `auditoria.ts` y `documentos.ts` ya lo resuelven bien. | `api/proyectos.ts:43-47`, `ProyectosPage.tsx:85-86` | Añadir `placeholderData: (anterior) => anterior` y mostrar un indicador discreto mientras se actualiza (opacidad o una barra fina). | Media | S |
| P3 | Sin paginación ni ordenamiento por columna. | Con decenas de proyectos se vuelve una lista larga sin forma de ordenar por plazo, monto o estado. | `ProyectosPage.tsx:121-169` | Ordenar al hacer clic en la cabecera (Plazo, Contrato, Estado) y paginar o virtualizar a partir de unos 50 elementos. | Baja | M |
| P4 | En el celular, el tipo de servicio y el rubro usan badges violeta y azul, colores que no significan nada. | Compiten visualmente con el badge de estado, que es el único color que comunica algo. | `ProyectosPage.tsx:182-185` | Mostrarlos como texto gris secundario y reservar el color para el estado. | Baja | S |

### 2.3 Detalle del proyecto (`pages/proyecto/ProyectoPage.tsx`)

| # | Problema | Por qué afecta al usuario | Evidencia | Mejora propuesta | Severidad | Esfuerzo |
|---|---|---|---|---|---|---|
| D1 | Las pestañas principales usan `<Link>` con estilo manual: no tienen `aria-current="page"`. | El lector de pantalla no anuncia en qué área estás (Resumen / Expediente / Contrato / Dinero). | `ProyectoPage.tsx:101` | Usar `NavLink` (que ya pone `aria-current`) o añadir `aria-current={item.active ? 'page' : undefined}`. | Media | S |
| D2 | Navegación en dos niveles (pestaña y subpestaña) con 13 destinos. En el celular, ambas barras se desplazan horizontalmente sin ninguna señal de que hay más opciones (`scrollbar-width:none`). | Las opciones que quedan fuera de la pantalla no se descubren, por ejemplo "Cronograma y tareas" o "Cobros y garantías". | `ProyectoPage.tsx:99,119-128` | Añadir un degradado en el borde derecho cuando hay desborde, o reemplazar la subnavegación por un `<select>` en `<640px`. | Media | S |
| D3 | Mancha decorativa difuminada (`blur-3xl`) detrás de la cabecera del proyecto. | No aporta información; en `frontend-design` es un adorno genérico que resta seriedad a una herramienta de ingeniería. | `ProyectoPage.tsx:82` | Quitarla. Si se quiere énfasis, usar el dato que importa (avance o plazo restante) como elemento visual. | Baja | S |

### 2.4 Formularios y modales (`components/ui/Modal.tsx`, 28 modales)

| # | Problema | Por qué afecta al usuario | Evidencia | Mejora propuesta | Severidad | Esfuerzo |
|---|---|---|---|---|---|---|
| F1 | Un clic en el fondo o la tecla Escape cierran cualquier modal **sin comprobar si hay cambios sin guardar**. Solo el editor del CMS y Presupuestos avisan (`beforeunload`). | Se puede perder un formulario de 10 campos (Nuevo proyecto) por un clic accidental fuera del cuadro. | `Modal.tsx:73`, `Modal.tsx:43-45`; sin `isDirty` en `ProyectoForm.tsx:47-52` | Prop `bloquearCierre`/`haCambiado` en `Modal`: si hay cambios, pedir confirmación con `useConfirm` y no cerrar al hacer clic en el fondo. Pasarle `formState.isDirty` desde cada formulario. | **Alta** | M |
| F2 | `max-h-[92vh]` en el modal. En iOS Safari, `vh` incluye la barra del navegador. [no verificado en pantalla] | En el iPhone, el pie del modal (Guardar/Cancelar) puede quedar tapado por la barra inferior. | `Modal.tsx:82`, también `EvidenciasTab.tsx:142`, `ImportarGastosModal.tsx:576` | Usar `dvh` (`max-h-[92dvh]`) y `pb-[env(safe-area-inset-bottom)]` en el pie. | Media | S |
| F3 | Los formularios validan solo al enviar (modo por defecto de react-hook-form). | El usuario llena todo y recién al final descubre tres errores. | 22 `useForm` sin `mode` | `mode: 'onTouched'`: valida cada campo al salir de él, sin molestar mientras se escribe. | Baja | S |
| F4 | En el login, el placeholder del correo es `tucorreo@gmail.com` y no hay botón para mostrar la contraseña. | En una intranet corporativa, el ejemplo sugiere usar un correo personal. Sin "mostrar contraseña" hay más errores al escribirla en el celular. | `LoginPage.tsx:95,97` | Usar un placeholder neutro (`nombre@ingelop.com`) y añadir un botón de ojo con `aria-pressed`. | Baja | S |

### 2.5 Estados de carga

| # | Problema | Por qué afecta al usuario | Evidencia | Mejora propuesta | Severidad | Esfuerzo |
|---|---|---|---|---|---|---|
| C1 | Hay 55 `<Spinner>` y solo 2 skeletons. Todo el contenido se reemplaza por un "Cargando…" centrado. | La página salta cuando llegan los datos y parece más lenta de lo que es. | `grep "<Spinner"`: 55 usos | Crear skeletons para las tres formas que más se repiten: tabla, tarjetas de cifras y cabecera de proyecto. Mantener el spinner solo para acciones puntuales. | Media | M |

---

## 3. Diagnóstico de diseño visual (`frontend-design`)

**Dirección actual.** Es una intranet sobria: el grafito del logotipo (escala `slate` reajustada a gris verdoso), el verde institucional como acento y la tipografía Plus Jakarta Sans. La paleta sí está pensada para la marca (`index.css:6-31`), lo cual es un buen punto de partida.

**Qué la debilita:**

- **El verde de la marca casi no aparece.** El botón primario es grafito (`Button.tsx:16`) y el verde queda en anillos de foco, bordes de 3 px y estados activos. El resultado se parece a cualquier panel administrativo en gris.
- **Rasgos de plantilla genérica:**
  - etiquetas en MAYÚSCULAS con espaciado amplio, 10 veces (`Display.tsx:107`, `AppLayout.tsx:214`, `AppLayout.tsx:335`);
  - un borde izquierdo verde en *todas* las tarjetas de cifras, sin importar si la cifra es buena o mala (`Display.tsx:103`);
  - la frase resaltada en otro color en el titular del login (`LoginPage.tsx:65`);
  - la mancha difuminada del detalle del proyecto.
- **Contraste insuficiente** (calculado con la fórmula WCAG):

| Combinación | Ratio | AA texto pequeño (4.5) |
|---|---|---|
| `slate-400` sobre blanco (17 textos) | 2.85 | ❌ |
| `slate-500` sobre el fondo `slate-100` (subtítulos de `PageHeader`, `Display.tsx:124`) | 4.48 | ❌ (por poco) |
| `slate-500` sobre el menú `slate-950` (títulos de grupo, 10 px, `AppLayout.tsx:214`) | 3.50 | ❌ |
| `slate-500` sobre blanco | 5.12 | ✅ |
| `brand-700` sobre blanco (enlaces) | 6.80 | ✅ |
| `slate-950` sobre `brand-500` (selector de panel) | 5.45 | ✅ |

**Propuesta concreta.** La idea es que la intranet se lea como una herramienta de ingeniería, sin adornos:

- **Color:** usar el grafito `#202625` como superficie de trabajo y el verde `#3f821c` (brand-600, 5.2:1 sobre blanco) para el botón primario y la acción principal de cada pantalla. El verde claro `#75bb47` queda solo para estados "al día" o "completado". Ámbar y rojo se reservan para plazos y penalidades. El color debe significar estado, no decorar.
- **Tipografía:** mantener Plus Jakarta Sans para la interfaz y añadir una monoespaciada tabular (IBM Plex Mono o JetBrains Mono) **solo para montos, metrados y fechas** en tablas y presupuestos. Es el lenguaje propio de un expediente técnico y mejora la alineación de las cifras. Escala: 12 / 14 / 16 / 20 / 28 px. Las etiquetas en minúscula, en `slate-600` y con 12-13 px.
- **Espaciado:** cuadrícula de 4 px. Tablas densas (`py-2`) en computadora y tarjetas con aire (`p-4`) en el celular. El borde de color en las tarjetas de cifras solo cuando la cifra está en alerta.
- **Un elemento memorable:** el avance y el plazo del proyecto como una barra de cronograma en la cabecera del detalle, en lugar de la mancha decorativa. Es el dato que el ingeniero mira primero.

---

## 4. Arquitectura de componentes y rendimiento

| # | Hallazgo | Regla | Evidencia | Mejora | Severidad |
|---|---|---|---|---|---|
| R1 | `ProyectoPage` importa sus 13 pestañas de forma estática: un chunk de 143 kB aunque solo se vea una. | `bundle-dynamic-imports` | `ProyectoPage.tsx:9-21`; `dist/assets/ProyectoPage-*.js` 143 018 B | `lazy()` por pestaña con un `Suspense` local (la cabecera del proyecto se queda fija). | Media |
| R2 | Cada evento del servidor (`/eventos`) ejecuta `queryClient.invalidateQueries()` **sin clave**: vuelve a pedir todas las consultas activas, aunque el cambio sea de otra pantalla. | `client-swr-dedup` / invalidación selectiva | `api/tiempoReal.ts:20` | Que el servidor envíe el tipo de entidad (`{ tipo: 'proyecto', id }`) e invalidar solo esa clave. | Media |
| R3 | Componentes monolíticos con mucho estado local: `PlanosTab` (627 líneas, 26 `useState`), `CmsEditorPage` (983 líneas, 19 `useState` y 12 `useEffect`), `ImportarGastosModal` (749 líneas, 16 `useState`). | `architecture-compound-components`, `state-lift-state` | conteo con `grep` | Separar cada uno en un proveedor de estado (`useReducer` + contexto) y subcomponentes (lista, filtros, modal de carga). Así es más fácil probarlos y modificarlos. | Media |
| R4 | `useEffect` que solo copian props a estado para "resetear" formularios. | `rerender-derived-state-no-effect` | `EntregablesTab.tsx:156`, `MaterialesTab.tsx:236`, `PresupuestosTab.tsx:277`, `EvidenciasTab.tsx:182` | Montar el formulario con `key={entidad.id}` para que se reinicie solo, o usar `reset()` de react-hook-form. | Baja |
| R5 | `forwardRef` en `Button` y `Field` con React 19. | `react19-no-forwardref` | `Button.tsx:1,27`, `Field.tsx:1` | En React 19, `ref` es una prop normal: se puede quitar `forwardRef`. | Baja |
| R6 | `exceljs` (929 kB) se carga bajo demanda y Recharts está en su propio chunk (377 kB). | `bundle-conditional` | `lib/importarExcel.ts:26,347` | Ya está bien resuelto; no hay acción. | ✅ |

**Buenas prácticas ya presentes:** lazy loading de rutas (`App.tsx:8-31`); `useDeferredValue` en la búsqueda; política de reintentos que no repite errores 4xx (`main.tsx:16-19`); `Modal` con trampa de foco y devolución del foco; `useConfirm` en lugar de diálogos nativos; `ErrorState` con "Reintentar".

**Seguridad (ya anotado en `AUDITORIA.md`, sin cambios):** el token se guarda en `localStorage` (`api/client.ts:11-25`) y la intranet no tiene CSP. Juntos, cualquier XSS podría robar la sesión.

---

## 5. Plan priorizado (impacto/esfuerzo, quick wins primero)

1. **P1** Filtros en la URL. Alto impacto, esfuerzo S.
2. **F1** Avisar antes de cerrar un formulario con cambios. Alto, M.
3. **Contraste:** cambiar `slate-400` → `slate-500` en textos, `slate-500` → `slate-600` en subtítulos sobre `slate-100` y `slate-500` → `slate-400` en los títulos del menú oscuro. Alto, S.
4. **P2** `placeholderData` en `useProyectos` y en las demás listas filtrables. Medio, S.
5. **D1 + N1** `aria-current` en las pestañas y Escape/foco en el menú móvil. Medio, S.
6. **N5 + F2** Objetivos táctiles de 44 px y `dvh` en los modales en el celular. Medio, S.
7. **N4** Unificar el vocabulario (Ajustes/Configuración, Dinero/Cobranzas). Bajo, S.
8. **R1** Lazy loading de las pestañas del proyecto. Medio, S.
9. **R2** Invalidación selectiva en tiempo real. Medio, M.
10. **C1** Skeletons para tabla, cifras y cabecera. Medio, M.
11. **N2 + N3** Ruta de migas y búsqueda global `⌘K`. Medio, M.
12. **Diseño visual:** verde como color de acción, monoespaciada para cifras y quitar los adornos genéricos. Medio, M.
13. **R3** Dividir `PlanosTab`, `CmsEditorPage` e `ImportarGastosModal`. Medio, L.

**Pendiente:** el recorrido en el navegador a 1440 px y 375 px, para confirmar F2, D2 y N5 en pantalla y capturar evidencia visual. Requiere la extensión Claude in Chrome conectada.
