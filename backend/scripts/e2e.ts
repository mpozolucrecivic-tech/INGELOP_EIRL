/**
 * Prueba end-to-end de TODOS los endpoints de la API contra un servidor en ejecución.
 * Crea sus propios datos (proyecto, usuario...) y los elimina/desactiva al final.
 *
 * Uso:  npm run dev   (en otra terminal)   y luego   npm run test:e2e
 * Variables opcionales: API_URL (default http://localhost:4000/api/v1), SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
 * Ojo: POST /contacto tiene límite anti-spam (RATE_LIMIT_CONTACTO por IP cada RATE_LIMIT_VENTANA_MIN minutos).
 * Si se ejecuta varias veces seguidas, reinicia la API (el contador está en memoria) o sube ese límite en .env.
 */
import 'dotenv/config';
import { prisma } from '../src/config/prisma';
import { mantenimiento } from '../src/modules/notificaciones/notificaciones.service';

const API = process.env.API_URL ?? `http://localhost:${process.env.PORT ?? 4000}/api/v1`;
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@ingelop.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? '';

let pasadas = 0;
const fallos: string[] = [];

type Resp = { status: number; body: any; headers: Headers };

async function call(method: string, path: string, opts: { token?: string; json?: unknown; form?: FormData; headers?: Record<string, string> } = {}): Promise<Resp> {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  let body: BodyInit | undefined;
  if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  } else if (opts.form) {
    body = opts.form;
  }
  const res = await fetch(`${API}${path}`, { method, headers, body });
  const text = await res.text();
  let parsed: any = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    /* respuesta no JSON (archivos) */
  }
  return { status: res.status, body: parsed, headers: res.headers };
}

function check(nombre: string, cond: boolean, detalle?: unknown) {
  if (cond) {
    pasadas++;
    console.log(`  ✔ ${nombre}`);
  } else {
    fallos.push(nombre);
    console.log(`  ✘ ${nombre}`, detalle !== undefined ? JSON.stringify(detalle).slice(0, 400) : '');
  }
}

const expectStatus = (nombre: string, r: Resp, status: number) => check(`${nombre} -> ${status}`, r.status === status, { status: r.status, body: r.body });

function seccion(titulo: string) {
  console.log(`\n■ ${titulo}`);
}

/** Fecha de hoy ± días como YYYY-MM-DD */
const fechaRel = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);

/** Fase 2: entregable ante la entidad, cobros enlazados, adelantos, penalidad, vencimientos y avisos */
async function pruebasVencimientos(t: { A: string; U: string; adminId: number; usuarioId: number; clienteId: number; sufijo: number }) {
  const { A, U, sufijo } = t;
  const par = async (clave: string) => (await call('GET', '/parametros', { token: A })).body.find((x: any) => x.clave === clave).valor as number;
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
  const rel = (dias: number) => new Date(new Date(`${hoy}T00:00:00Z`).getTime() + dias * 86_400_000).toISOString().slice(0, 10);

  seccion('Entregable ante la entidad y su cobro');
  const pr = await call('POST', '/proyectos', { token: A, json: { nombre: `Vencimientos E2E ${sufijo}`, clienteId: t.clienteId, tipoServicio: 'EXPEDIENTE_TECNICO', rubro: 'SANEAMIENTO', ubicacion: 'Chiclayo', fechaInicio: rel(-50), fechaFin: rel(10), montoContrato: 100000, responsableId: t.adminId } });
  const P = pr.body?.id as number;
  check('proyecto de prueba', pr.status === 201, pr.body);
  await call('POST', `/proyectos/${P}/usuarios`, { token: A, json: { usuarioId: t.usuarioId } });
  const e1 = (await call('POST', `/proyectos/${P}/entregables`, { token: A, json: { nombre: 'Estudio de suelos E2E', fechaLimite: rel(1), responsableId: t.usuarioId, especialidad: 'ESTRUCTURAS' } })).body;
  const e2 = (await call('POST', `/proyectos/${P}/entregables`, { token: A, json: { nombre: 'Planos E2E', fechaLimite: rel(-3) } })).body;
  check('el entregable guarda su especialidad', e1.especialidad === 'ESTRUCTURAS' && e1.estadoEntidad === null, e1);
  const ent = (id: number, json: unknown, token = A) => call('POST', `/entregables/${id}/entidad`, { token, json });
  expectStatus('USUARIO no registra ante la entidad', await ent(e1.id, { estado: 'PRESENTADO' }, U), 403);
  expectStatus('presentar sin aprobación interna', await ent(e1.id, { estado: 'PRESENTADO' }), 409);
  expectStatus('estado de la entidad inválido', await ent(e1.id, { estado: 'OTRO' }), 422);
  await call('PATCH', `/entregables/${e1.id}`, { token: A, json: { estado: 'APROBADO' } });
  expectStatus('conforme sin presentar', await ent(e1.id, { estado: 'CONFORME', fechaConformidad: hoy }), 409);
  const pres = await ent(e1.id, { estado: 'PRESENTADO', fechaPresentacion: rel(-5) });
  check('PRESENTADO con su fecha', pres.status === 200 && pres.body.estadoEntidad === 'PRESENTADO' && pres.body.fechaPresentacion.startsWith(rel(-5)), pres.body);
  expectStatus('no se presenta dos veces', await ent(e1.id, { estado: 'PRESENTADO' }), 409);
  expectStatus('presentado no vuelve a borrador', await call('PATCH', `/entregables/${e1.id}`, { token: A, json: { estado: 'BORRADOR' } }), 409);

  // La entidad observa: la observación enlazada marca el entregable
  expectStatus('observación con entregable ajeno', await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: 'Oficio 1', fechaRecepcion: rel(-2), descripcion: 'Falta el plano', entregableId: 99999999 } }), 422);
  const obs = await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: `Oficio ${sufijo}-E2E`, fechaRecepcion: rel(-2), fechaLimite: rel(1), descripcion: 'Falta el plano de ubicación', entregableId: e1.id, responsableId: t.usuarioId } });
  check('la observación enlazada deja el entregable OBSERVADO', obs.status === 201 && obs.body.entregable?.estadoEntidad === 'OBSERVADO', obs.body);
  expectStatus('observado no pasa a conforme', await ent(e1.id, { estado: 'CONFORME', fechaConformidad: hoy }), 409);
  expectStatus('se presenta otra vez', await ent(e1.id, { estado: 'PRESENTADO', fechaPresentacion: rel(-1) }), 200);

  // Cobro enlazado al entregable
  const cob = (json: unknown) => call('POST', `/proyectos/${P}/cobros`, { token: A, json });
  const ajeno = await call('GET', '/proyectos', { token: A }).then(async (r) => { for (const p of r.body) { if (p.id === P) continue; const l = (await call('GET', `/proyectos/${p.id}/entregables`, { token: A })).body; if (l?.length) return l[0].id as number; } return 99999999; });
  expectStatus('cobro con entregable de otro proyecto', await cob({ concepto: 'Cobro ajeno', monto: 100, entregableId: ajeno }), 422);
  const c1 = await cob({ concepto: 'Conformidad del estudio', monto: 50000, entregableId: e1.id, fechaProgramada: rel(5) });
  check('cobro enlazado a su entregable', c1.status === 201 && c1.body.tipo === 'ENTREGABLE' && c1.body.entregable?.id === e1.id, c1.body);
  expectStatus('un entregable tiene un solo cobro', await cob({ concepto: 'Cobro repetido', monto: 100, entregableId: e1.id }), 422);
  const sinFecha = await ent(e1.id, { estado: 'CONFORME' });
  check('CONFORME exige fecha -> 422', sinFecha.status === 422 && JSON.stringify(sinFecha.body).includes('fechaConformidad'), sinFecha.body);
  expectStatus('conformidad anterior a la presentación', await ent(e1.id, { estado: 'CONFORME', fechaConformidad: rel(-4) }), 422);
  expectStatus('conformidad futura', await ent(e1.id, { estado: 'CONFORME', fechaConformidad: rel(3) }), 422);
  const conf = await ent(e1.id, { estado: 'CONFORME', fechaConformidad: hoy, documentoConformidad: 'Informe N.° 045-2026' });
  check('CONFORME avisa qué cobro facturar', conf.status === 200 && conf.body.estadoEntidad === 'CONFORME' && conf.body.documentoConformidad === 'Informe N.° 045-2026' && conf.body.cobroPorFacturar === c1.body.id, conf.body);
  const lA = (await call('GET', `/proyectos/${P}/entregables`, { token: A })).body.find((e: any) => e.id === e1.id);
  const lU = (await call('GET', `/proyectos/${P}/entregables`, { token: U })).body.find((e: any) => e.id === e1.id);
  check('la jefatura ve el cobro del entregable; el equipo, no', lA.cobro?.monto === 50000 && !('cobro' in lU) && lU.estadoEntidad === 'CONFORME', { lA, lU });
  await mantenimiento(true);
  const avisoConf = await prisma.notificacion.findFirst({ where: { tipo: 'ENTREGABLE_CONFORME_SIN_FACTURAR', clave: { startsWith: `conforme:${c1.body.id}:` } } });
  check('aviso «ya puedes facturar» a la jefatura', !!avisoConf && avisoConf.enlace === `/proyectos/${P}/recursos/cobros?cobro=${c1.body.id}`, avisoConf);
  const avisoPlazo = await prisma.notificacion.count({ where: { tipo: 'PLAZO_PROYECTO_POR_VENCER', enlace: `/proyectos/${P}/contrato/plazo`, usuarioId: t.adminId } });
  check('aviso de plazo con entregables sin conformidad', avisoPlazo === 1, avisoPlazo);

  seccion('Adelanto, amortización y detracción');
  const pct = await par('detraccion_pct');
  const calc = (json: unknown, token = A) => call('POST', `/proyectos/${P}/cobros/calcular`, { token, json });
  expectStatus('USUARIO no calcula cobros', await calc({ monto: 100 }, U), 403);
  const sinA = await calc({ monto: 50010, detraccion: 6000, cobroId: c1.body.id });
  check('detracción sugerida por el parámetro y neto', sinA.status === 200 && sinA.body.detraccionPct === pct && sinA.body.sugerido.detraccion === Math.round((50010 * pct) / 100) && sinA.body.neto === 44010 && sinA.body.sugerido.motivo === 'SIN_ADELANTO', sinA.body);
  expectStatus('un adelanto no se amortiza a sí mismo', await cob({ concepto: 'Adelanto', tipo: 'ADELANTO', monto: 20000, amortizacion: 100 }), 422);
  expectStatus('no se amortiza sin adelanto', await cob({ concepto: 'Pago', monto: 1000, amortizacion: 100 }), 422);
  const ad = await cob({ concepto: 'Adelanto directo', tipo: 'ADELANTO', monto: 20000, estado: 'FACTURADO', comprobante: 'E001-90', fechaEmision: rel(-40) });
  const prop = await calc({ cobroId: c1.body.id, monto: 50000 });
  check('amortización proporcional: 20 % del pago', prop.body.sugerido.amortizacion === 10000 && prop.body.sugerido.motivo === 'PROPORCIONAL' && prop.body.saldoAdelanto === 20000, prop.body);
  const otroProg = await cob({ concepto: 'Segundo pago', monto: 50000 });
  const primero = await calc({ cobroId: c1.body.id, monto: 50000 });
  check('con otro pago pendiente, el primero amortiza solo su parte', primero.body.sugerido.amortizacion === 10000, primero.body);
  const chico = await calc({ cobroId: c1.body.id, monto: 60000, penalidad: 50000 });
  check('la sugerencia nunca deja el neto en negativo', chico.body.sugerido.amortizacion + chico.body.sugerido.detraccion + 50000 <= 60000, chico.body);
  // Dos personas amortizan a la vez: entre las dos no pueden superar lo adelantado
  const carrera = await Promise.all([c1.body.id, otroProg.body.id].map((x) => call('PUT', `/cobros/${x}`, { token: A, json: { amortizacion: 15000 } })));
  check('dos amortizaciones a la vez no superan el adelanto', carrera.map((x) => x.status).sort().join() === '200,422', carrera.map((x) => x.status));
  await call('PUT', `/cobros/${c1.body.id}`, { token: A, json: { amortizacion: 0 } });
  expectStatus('eliminar el segundo pago', await call('DELETE', `/cobros/${otroProg.body.id}`, { token: A }), 204);
  expectStatus('amortizar más que el adelanto', await call('PUT', `/cobros/${c1.body.id}`, { token: A, json: { amortizacion: 20001 } }), 422);
  const fact = await call('PUT', `/cobros/${c1.body.id}`, { token: A, json: { estado: 'FACTURADO', comprobante: 'E001-91', fechaEmision: hoy, amortizacion: 10000, detraccion: 6000 } });
  check('facturar con amortización: neto = monto − detracción − amortización', fact.status === 200 && fact.body.neto === 34000, fact.body);
  expectStatus('los descuentos no superan el monto', await call('PUT', `/cobros/${c1.body.id}`, { token: A, json: { penalidad: 34001 } }), 422);
  const ult = await calc({ monto: 50000 });
  check('el último pago amortiza el saldo', ult.body.sugerido.amortizacion === 10000, ult.body);
  const res = (await call('GET', `/proyectos/${P}/cobros`, { token: A })).body.resumen;
  check('el resumen no cuenta dos veces el adelanto', res.adelantos === 20000 && res.amortizado === 10000 && res.saldoAdelanto === 10000 && res.facturado === 60000, res);
  expectStatus('bajar un adelanto ya amortizado', await call('PUT', `/cobros/${ad.body.id}`, { token: A, json: { monto: 5000 } }), 422);
  expectStatus('eliminar un adelanto ya amortizado', await call('DELETE', `/cobros/${ad.body.id}`, { token: A }), 409);
  expectStatus('no se deshace la conformidad ya facturada', await ent(e1.id, { estado: 'PENDIENTE' }), 409);

  // Carta fianza del adelanto
  const fiel = await call('GET', `/proyectos/${P}/cartas-fianza/sugerencia`, { token: A });
  check('fiel cumplimiento sugerido por el parámetro', fiel.body.monto === (100000 * (await par('fianza_fiel_cumplimiento_pct'))) / 100, fiel.body);
  const sug = await call('GET', `/proyectos/${P}/cartas-fianza/sugerencia?tipo=ADELANTO`, { token: A });
  check('la carta del adelanto sugiere su monto', sug.body.monto === 20000 && sug.body.cobroAdelantoId === ad.body.id, sug.body);
  expectStatus('USUARIO no ve la sugerencia', await call('GET', `/proyectos/${P}/cartas-fianza/sugerencia`, { token: U }), 403);
  const datosCarta = { entidadFinanciera: 'Banco E2E', monto: 20000, fechaEmision: rel(-40), fechaVencimiento: rel(6) };
  expectStatus('fiel cumplimiento no garantiza un adelanto', await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { ...datosCarta, numero: 'X1', cobroAdelantoId: ad.body.id } }), 422);
  expectStatus('la carta exige un cobro de adelanto', await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { ...datosCarta, tipo: 'ADELANTO', numero: 'X2', cobroAdelantoId: c1.body.id } }), 422);
  const carta = await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { ...datosCarta, tipo: 'ADELANTO', numero: `CF-${sufijo}`, cobroAdelantoId: ad.body.id } });
  check('carta enlazada al adelanto', carta.status === 201 && carta.body.cobroAdelanto?.id === ad.body.id, carta.body);
  expectStatus('un adelanto tiene una sola carta', await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { ...datosCarta, tipo: 'ADELANTO', numero: 'X3', cobroAdelantoId: ad.body.id } }), 422);
  const ren = await call('POST', `/cartas-fianza/${carta.body.id}/renovar`, { token: A, json: { numero: `CF-${sufijo}-R`, fechaEmision: hoy, fechaVencimiento: rel(6) } });
  expectStatus('una carta ya renovada no se elimina', await call('DELETE', `/cartas-fianza/${carta.body.id}`, { token: A }), 409);
  check('al renovar, el adelanto pasa a la carta nueva', ren.status === 201 && ren.body.cobroAdelanto?.id === ad.body.id, ren.body);

  seccion('Penalidad por mora');
  expectStatus('USUARIO no estima la penalidad', await call('GET', `/proyectos/${P}/penalidad`, { token: U }), 403);
  const [k, corto, largo, umbral, topePct] = await Promise.all(['penalidad_factor', 'penalidad_f_corto', 'penalidad_f_largo', 'penalidad_umbral_dias', 'penalidad_tope_pct'].map(par));
  const pen = await call('GET', `/proyectos/${P}/penalidad?monto=100000&plazoDias=${umbral}&diasAtraso=3`, { token: A });
  const diaria = (k * 100000) / (corto * umbral);
  check('penalidad con los parámetros (plazo corto)', pen.status === 200 && pen.body.F === corto && Math.abs(pen.body.diaria - diaria) < 0.01 && Math.abs(pen.body.total - diaria * 3) < 0.01, pen.body);
  const penL = await call('GET', `/proyectos/${P}/penalidad?monto=100000&plazoDias=${umbral + 1}&diasAtraso=3650`, { token: A });
  check('plazo largo usa su F y aplica el tope', penL.body.F === largo && penL.body.superaTope && penL.body.total === (100000 * topePct) / 100, penL.body);
  expectStatus('penalidad con monto inválido', await call('GET', `/proyectos/${P}/penalidad?monto=-1`, { token: A }), 422);

  seccion('Vencimientos');
  expectStatus('vencimientos sin token', await call('GET', '/vencimientos'), 401);
  expectStatus('tipo inválido', await call('GET', '/vencimientos?tipo=otro', { token: A }), 422);
  const vA = await call('GET', `/vencimientos?proyectoId=${P}&rango=30dias`, { token: A });
  const de = (r: Resp, tipo: string) => (r.body?.vencimientos ?? []).filter((v: any) => v.tipo === tipo);
  check('la jefatura ve todo lo que vence del proyecto', vA.status === 200 && de(vA, 'entregables').length === 1 && de(vA, 'observaciones').length === 1 && de(vA, 'fianzas').length === 1 && de(vA, 'plazos').length === 1 && de(vA, 'cobros').length >= 1, vA.body);
  check('ordenado por fecha y con su nivel', vA.body.vencimientos[0].nivel === 'VENCIDO' && vA.body.vencimientos.every((v: any, i: number, l: any[]) => i === 0 || l[i - 1].dias <= v.dias) && de(vA, 'fianzas')[0].nivel === 'POR_VENCER' && de(vA, 'fianzas')[0].dias === 6, vA.body.vencimientos);
  const vV = await call('GET', `/vencimientos?proyectoId=${P}&rango=vencidos`, { token: A });
  check('vencidos: solo lo que ya pasó', vV.body.vencimientos.length > 0 && vV.body.vencimientos.every((v: any) => v.dias < 0) && vV.body.conteos.vencidos === vV.body.vencimientos.length, vV.body);
  const vF = await call('GET', '/vencimientos?tipo=fianzas&rango=mes', { token: A });
  check('cartas fianza del mes en una sola consulta', vF.status === 200 && vF.body.vencimientos.every((v: any) => v.tipo === 'fianzas'), vF.body);
  const vU = await call('GET', '/vencimientos?rango=todos', { token: U });
  check('el equipo solo ve lo suyo, sin dinero', vU.status === 200 && de(vU, 'observaciones').some((v: any) => v.proyecto.id === P) && !de(vU, 'entregables').some((v: any) => v.clave === `entregable-${e2.id}`) && !['fianzas', 'cobros', 'cotizaciones'].some((x) => de(vU, x).length || vU.body.tipos.includes(x)) && vU.body.vencimientos.every((v: any) => !('monto' in v)), vU.body);
  check('avisos de fianza y observación llevan a Vencimientos', (await prisma.notificacion.count({ where: { tipo: 'FIANZA_POR_VENCER', enlace: '/vencimientos?tipo=fianzas', clave: { startsWith: `fianza:${carta.body.id}:` } } })) === 0 && (await mantenimiento(true), (await prisma.notificacion.count({ where: { enlace: '/vencimientos?tipo=fianzas', clave: { startsWith: `fianza:${ren.body.id}:` } } })) > 0) && (await prisma.notificacion.count({ where: { enlace: '/vencimientos?tipo=observaciones', clave: { startsWith: `observacion:${obs.body.id}:` } } })) > 0);

  // Limpieza
  await call('POST', `/proyectos/${P}/archivar`, { token: A });
  expectStatus('eliminar el proyecto de vencimientos', await call('DELETE', `/proyectos/${P}`, { token: A }), 204);
  await prisma.notificacion.deleteMany({ where: { OR: [{ enlace: { startsWith: `/proyectos/${P}/` } }, { clave: { startsWith: `fianza:${ren.body.id}:` } }, { clave: { startsWith: `observacion:${obs.body.id}:` } }] } });
}

/** Fase 4: costo previsto frente a gasto real de cada proyecto */
async function pruebasRentabilidad(t: { A: string; U: string; adminId: number; usuarioId: number; clienteId: number; sufijo: number }) {
  const { A, U, sufijo } = t;
  const umbrales = await prisma.parametroNegocio.findMany({ where: { clave: { in: ['costo_aviso_pct', 'costo_limite_pct'] } } });
  const original = Object.fromEntries(umbrales.map((u) => [u.clave, Number(u.valor)]));
  let R = 0;
  try {
    seccion('Rentabilidad por proyecto');
    const base = { nombre: `Rentabilidad E2E ${sufijo}`, clienteId: t.clienteId, ubicacion: 'Chiclayo', fechaInicio: '2026-09-01', fechaFin: '2027-02-28', montoContrato: 10000, responsableId: t.adminId };
    expectStatus('costo previsto negativo', await call('POST', '/proyectos', { token: A, json: { ...base, costoPrevisto: -1 } }), 422);
    expectStatus('costo previsto cero', await call('POST', '/proyectos', { token: A, json: { ...base, costoPrevisto: 0 } }), 422);
    const creado = await call('POST', '/proyectos', { token: A, json: { ...base, costoPrevisto: '' } });
    R = creado.body.id;
    check('el costo previsto es opcional', creado.status === 201 && creado.body.costoPrevisto === null, creado.body);
    const ver = async () => (await call('GET', `/proyectos/${R}/rentabilidad`, { token: A })).body;
    const enInicio = async () => (await call('GET', '/dashboard/general', { token: A })).body;
    const sin = await ver();
    check('sin costo previsto no hay desviación ni nivel', sin.costoPrevisto === null && sin.desviacion === null && sin.porcentajeCosto === null && sin.nivel === null && sin.margen === 10000, sin);

    expectStatus('rentabilidad sin token', await call('GET', `/proyectos/${R}/rentabilidad`), 401);
    expectStatus('USUARIO no asignado', await call('GET', `/proyectos/${R}/rentabilidad`, { token: U }), 403);
    await call('POST', `/proyectos/${R}/usuarios`, { token: A, json: { usuarioId: t.usuarioId } });
    expectStatus('USUARIO asignado tampoco la ve', await call('GET', `/proyectos/${R}/rentabilidad`, { token: U }), 403);
    expectStatus('proyecto inexistente', await call('GET', '/proyectos/999999/rentabilidad', { token: A }), 404);

    await call('PUT', '/parametros/costo_limite_pct', { token: A, json: { valor: 100 } });
    await call('PUT', '/parametros/costo_aviso_pct', { token: A, json: { valor: 80 } });
    expectStatus('PUT costo previsto', await call('PUT', `/proyectos/${R}`, { token: A, json: { costoPrevisto: 5000 } }), 200);
    const gasto = (monto: number, proyectoId: number | null = R) =>
      call('POST', proyectoId ? `/proyectos/${proyectoId}/gastos` : '/gastos/empresa', { token: A, json: { categoria: proyectoId ? 'OTROS' : 'ALQUILER', descripcion: 'Gasto E2E rentabilidad', monto, fecha: '2026-10-01' } });
    expectStatus('gasto hasta el 80 %', await gasto(4000), 201);
    const ochenta = await ver();
    check('80 % justo sigue al día', ochenta.nivel === 'AL_DIA' && ochenta.porcentajeCosto === 80 && ochenta.desviacion === -1000 && ochenta.margen === 6000 && ochenta.margenPrevisto === 5000, ochenta);
    await gasto(0.01);
    check('un céntimo más ya avisa', (await ver()).nivel === 'AVISO');
    await gasto(999.99);
    const cien = await ver();
    check('100 % justo todavía es aviso', cien.nivel === 'AVISO' && cien.gastado === 5000 && cien.desviacion === 0, cien);
    await gasto(500);
    const pasado = await ver();
    check('pasado el 100 %: excedido y desviación positiva', pasado.nivel === 'EXCEDIDO' && pasado.desviacion === 500 && pasado.porcentajeCosto === 110, pasado);
    const oficina = await gasto(3000, null);
    check('un gasto de la oficina no cambia el margen del proyecto', oficina.status === 201 && (await ver()).margen === pasado.margen, oficina.body);
    if (oficina.body?.id) await call('DELETE', `/gastos/${oficina.body.id}`, { token: A });

    const general = await enInicio();
    const fila = general.resumenProyectos?.find((p: any) => p.id === R);
    check('el inicio trae el mismo nivel y los umbrales', fila?.nivel === 'EXCEDIDO' && fila.costoPrevisto === 5000 && fila.gastado === 5500 && general.umbralesCosto?.avisoPct === 80 && general.umbralesCosto?.limitePct === 100, fila);

    expectStatus('el aviso no puede llegar al límite', await call('PUT', '/parametros/costo_aviso_pct', { token: A, json: { valor: 100 } }), 422);
    expectStatus('el límite no puede bajar del aviso', await call('PUT', '/parametros/costo_limite_pct', { token: A, json: { valor: 80 } }), 422);
    await call('PUT', '/parametros/costo_aviso_pct', { token: A, json: { valor: 50 } });
    await call('PUT', `/proyectos/${R}`, { token: A, json: { costoPrevisto: 10000 } });
    const cambiado = await ver();
    check('los umbrales salen de los parámetros', cambiado.nivel === 'AVISO' && cambiado.porcentajeCosto === 55 && cambiado.umbrales.avisoPct === 50, cambiado);
    const quitado = await call('PUT', `/proyectos/${R}`, { token: A, json: { costoPrevisto: null } });
    check('se puede quitar el costo previsto', quitado.status === 200 && quitado.body.costoPrevisto === null && (await ver()).nivel === null, quitado.body);
    expectStatus('USUARIO no cambia el costo previsto', await call('PUT', `/proyectos/${R}`, { token: U, json: { costoPrevisto: 1 } }), 403);
  } finally {
    // El servidor guarda los parámetros en memoria: se restauran por la API (primero el límite, que siempre es mayor)
    for (const clave of ['costo_limite_pct', 'costo_aviso_pct']) await call('PUT', `/parametros/${clave}`, { token: A, json: { valor: original[clave] } });
    if (R) {
      await call('POST', `/proyectos/${R}/archivar`, { token: A });
      await call('DELETE', `/proyectos/${R}`, { token: A });
    }
  }
}

/** Fase 6: oportunidades (convocatorias y contactos directos) hasta su cotización */
async function pruebasOportunidades(t: { A: string; U: string; adminId: number; clienteId: number; sufijo: number }) {
  const { A, U, sufijo } = t;
  const creadas: number[] = [];
  const entidad = `Municipalidad E2E op ${sufijo}`;
  try {
    seccion('Oportunidades');
    const base = { origen: 'CONVOCATORIA', entidad, objeto: `Expediente E2E op ${sufijo}`, nomenclatura: `CP-E2E-${sufijo}`, rubro: 'VIALES', categoriaExigida: 'D', valorReferencial: 120000.5, fechaConsultas: fechaRel(1), fechaPresentacion: fechaRel(3), fechaBuenaPro: fechaRel(9) };
    expectStatus('USUARIO no ve oportunidades', await call('GET', '/oportunidades', { token: U }), 403);
    expectStatus('USUARIO no crea oportunidades', await call('POST', '/oportunidades', { token: U, json: base }), 403);
    expectStatus('oportunidades sin token', await call('GET', '/oportunidades'), 401);
    expectStatus('sin cliente ni entidad', await call('POST', '/oportunidades', { token: A, json: { ...base, entidad: '' } }), 422);
    expectStatus('cliente inexistente', await call('POST', '/oportunidades', { token: A, json: { ...base, clienteId: 999999 } }), 422);
    expectStatus('categoría fuera de A–D', await call('POST', '/oportunidades', { token: A, json: { ...base, categoriaExigida: 'F' } }), 422);
    expectStatus('presentación antes de las consultas', await call('POST', '/oportunidades', { token: A, json: { ...base, fechaConsultas: fechaRel(5) } }), 422);
    expectStatus('buena pro antes de la presentación', await call('POST', '/oportunidades', { token: A, json: { ...base, fechaBuenaPro: fechaRel(2) } }), 422);
    const op = await call('POST', '/oportunidades', { token: A, json: base });
    const O = op.body.id as number;
    creadas.push(O);
    check('crear oportunidad', op.status === 201 && op.body.estado === 'NUEVA' && op.body.valorReferencial === 120000.5 && op.body.diasParaPresentar === 3 && op.body.cotizacion === null, op.body);
    check('avisa si el RNP no alcanza', op.body.rnp?.categoriaExigida === 'D' && op.body.rnp.problema !== null, op.body.rnp);
    expectStatus('editar: la fecha se compara con lo ya guardado', await call('PUT', `/oportunidades/${O}`, { token: A, json: { fechaPresentacion: fechaRel(0) } }), 422);
    const lista = await call('GET', `/oportunidades?estado=ABIERTAS&q=cp-e2e-${sufijo}`, { token: A });
    check('se busca por nomenclatura', lista.status === 200 && lista.body.length === 1 && lista.body[0].id === O, lista.body);
    expectStatus('estado de filtro no válido', await call('GET', '/oportunidades?estado=OTRO', { token: A }), 422);

    await mantenimiento(true);
    const avisos = await prisma.notificacion.findMany({ where: { usuarioId: t.adminId, tipo: 'OPORTUNIDAD_PLAZO', clave: { startsWith: `oportunidad:${O}:` } } });
    check('avisa de las consultas y de la presentación', avisos.length === 2 && avisos.every((n) => n.enlace === `/oportunidades/${O}`), avisos);
    check('no avisa al equipo técnico', (await prisma.notificacion.count({ where: { clave: { startsWith: `oportunidad:${O}:` }, usuario: { rol: 'USUARIO' } } })) === 0);
    const enAgenda = async () => (await call('GET', '/vencimientos?tipo=oportunidades&rango=todos', { token: A })).body.vencimientos.map((v: any) => v.clave) as string[];
    check('aparece en Vencimientos', (await enAgenda()).filter((c) => [`consultas-${O}`, `presentacion-${O}`].includes(c)).length === 2);
    const vU = await call('GET', '/vencimientos?rango=todos', { token: U });
    check('el equipo no ve oportunidades en Vencimientos', !vU.body.tipos.includes('oportunidades') && !vU.body.vencimientos.some((v: any) => v.tipo === 'oportunidades'), vU.body.tipos);

    expectStatus('descartar sin motivo', await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'DESCARTADA' } }), 422);
    expectStatus('no se marca COTIZADA a mano', await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'COTIZADA' } }), 422);
    const desc = await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'DESCARTADA', motivoDescarte: 'Plazo muy corto' } });
    check('descartar con motivo', desc.status === 200 && desc.body.estado === 'DESCARTADA' && desc.body.motivoDescarte === 'Plazo muy corto' && desc.body.diasParaPresentar === null, desc.body);
    check('descartada sale de Vencimientos', !(await enAgenda()).includes(`presentacion-${O}`));
    expectStatus('descartada no se cotiza', await call('POST', `/oportunidades/${O}/cotizacion`, { token: A, json: { tipoServicio: 'EXPEDIENTE_TECNICO', tipoCliente: 'MUNICIPALIDAD' } }), 409);
    const eva = await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'EN_EVALUACION' } });
    check('retomarla borra el motivo', eva.body.estado === 'EN_EVALUACION' && eva.body.motivoDescarte === null, eva.body);
    expectStatus('evaluar dos veces', await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'EN_EVALUACION' } }), 409);

    expectStatus('USUARIO no cotiza', await call('POST', `/oportunidades/${O}/cotizacion`, { token: U, json: { tipoServicio: 'EXPEDIENTE_TECNICO' } }), 403);
    expectStatus('cotizar a una entidad nueva pide su tipo', await call('POST', `/oportunidades/${O}/cotizacion`, { token: A, json: { tipoServicio: 'EXPEDIENTE_TECNICO' } }), 422);
    const dos = await Promise.all([1, 2].map(() => call('POST', `/oportunidades/${O}/cotizacion`, { token: A, json: { tipoServicio: 'SUPERVISION', tipoCliente: 'MUNICIPALIDAD' } })));
    check('dos clics a la vez crean una sola cotización', dos.map((r) => r.status).sort().join() === '201,409', dos.map((r) => r.body));
    const cot = dos.find((r) => r.status === 201)!.body;
    check('la cotización hereda los datos', cot.objeto === base.objeto && cot.rubro === 'VIALES' && cot.categoriaExigida === 'D' && cot.tipoServicio === 'SUPERVISION' && cot.cliente.nombre === entidad && cot.cliente.tipo === 'MUNICIPALIDAD' && cot.oportunidad?.id === O, cot);
    check('el cliente se registra una sola vez', (await prisma.cliente.count({ where: { nombre: entidad } })) === 1);
    const cotizada = await call('GET', `/oportunidades/${O}`, { token: A });
    check('la oportunidad queda cotizada y enlazada', cotizada.body.estado === 'COTIZADA' && cotizada.body.cotizacion?.id === cot.id && cotizada.body.clienteId === cot.clienteId && cotizada.body.diasParaPresentar === 3, cotizada.body);
    check('sigue avisando hasta enviar la propuesta', (await enAgenda()).includes(`presentacion-${O}`));
    expectStatus('cotizar otra vez', await call('POST', `/oportunidades/${O}/cotizacion`, { token: A, json: { tipoServicio: 'SUPERVISION' } }), 409);
    expectStatus('cotizada: la especialidad no se cambia aquí', await call('PUT', `/oportunidades/${O}`, { token: A, json: { rubro: 'EDIFICACIONES' } }), 409);
    expectStatus('cotizada: el cliente no se cambia aquí', await call('PUT', `/oportunidades/${O}`, { token: A, json: { clienteId: null, entidad: 'Otra entidad E2E' } }), 409);
    const reprogramada = await call('PUT', `/oportunidades/${O}`, { token: A, json: { clienteId: cot.clienteId, entidad: null, rubro: 'VIALES', categoriaExigida: 'D', fechaPresentacion: fechaRel(4) } });
    check('cotizada: las fechas sí se reprograman', reprogramada.status === 200 && reprogramada.body.diasParaPresentar === 4, reprogramada.body);
    expectStatus('cotizada no se descarta', await call('POST', `/oportunidades/${O}/estado`, { token: A, json: { estado: 'DESCARTADA', motivoDescarte: 'No va' } }), 409);
    expectStatus('con cotización no se elimina', await call('DELETE', `/oportunidades/${O}`, { token: A }), 409);
    expectStatus('un cliente con oportunidades no se elimina', await call('DELETE', `/clientes/${cot.clienteId}`, { token: A }), 409);
    expectStatus('eliminar la cotización en borrador', await call('DELETE', `/cotizaciones/${cot.id}`, { token: A }), 204);
    check('la oportunidad vuelve a evaluación', (await call('GET', `/oportunidades/${O}`, { token: A })).body.estado === 'EN_EVALUACION');
    expectStatus('eliminar oportunidad', await call('DELETE', `/oportunidades/${O}`, { token: A }), 204);
    expectStatus('oportunidad eliminada', await call('GET', `/oportunidades/${O}`, { token: A }), 404);

    const directo = await call('POST', '/oportunidades', { token: A, json: { origen: 'DIRECTO', clienteId: t.clienteId, entidad: 'Sobra', objeto: `Llamada E2E op ${sufijo}` } });
    creadas.push(directo.body.id);
    check('contacto directo: manda el cliente registrado', directo.status === 201 && directo.body.entidad === null && directo.body.cliente.id === t.clienteId && directo.body.rnp === null, directo.body);
    expectStatus('sin especialidad hay que indicarla al cotizar', await call('POST', `/oportunidades/${directo.body.id}/cotizacion`, { token: A, json: { tipoServicio: 'CONSULTORIA' } }), 422);
  } finally {
    await prisma.cotizacion.deleteMany({ where: { oportunidadId: { in: creadas } } });
    await prisma.oportunidad.deleteMany({ where: { id: { in: creadas } } });
    await prisma.cliente.deleteMany({ where: { nombre: entidad } });
    await prisma.notificacion.deleteMany({ where: { tipo: 'OPORTUNIDAD_PLAZO', OR: creadas.map((i) => ({ clave: { startsWith: `oportunidad:${i}:` } })) } });
  }
}

/** Fase 3: RNP, experiencia acreditada y documentos de la empresa. El RNP es un dato real: se deja como estaba. */
async function pruebasEmpresa(t: { A: string; U: string; adminId: number; clienteId: number; sufijo: number }) {
  const { A, U, sufijo } = t;
  const original = await prisma.inscripcionRnp.findMany();
  try {
    seccion('Empresa: RNP');
    expectStatus('USUARIO no ve el RNP', await call('GET', '/rnp', { token: U }), 403);
    expectStatus('USUARIO no cambia el RNP', await call('PUT', '/rnp/VIALES', { token: U, json: { categoria: 'D' } }), 403);
    expectStatus('RNP sin token', await call('GET', '/rnp'), 401);
    expectStatus('especialidad inexistente', await call('PUT', '/rnp/OTRA', { token: A, json: { categoria: 'A' } }), 422);
    expectStatus('categoría fuera de A–D', await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'E' } }), 422);
    expectStatus('fecha de vigencia inválida', await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'B', vigenteHasta: 'mañana' } }), 422);
    const sinFecha = await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'B', vigenteHasta: '' } });
    check('sin vigencia queda SIN_FECHA', sinFecha.status === 200 && sinFecha.body.estado === 'SIN_FECHA' && sinFecha.body.vigenteHasta === null, sinFecha.body);
    const rnp = await call('GET', '/rnp', { token: A });
    check('GET /rnp: las cinco especialidades', rnp.status === 200 && rnp.body.length === 5 && rnp.body.every((r: any) => 'experiencias' in r), rnp.body);

    // Regla al enviar una cotización
    const nueva = await call('POST', '/cotizaciones', { token: A, json: { clienteId: t.clienteId, objeto: `Puente E2E ${sufijo}`, tipoServicio: 'EXPEDIENTE_TECNICO', rubro: 'VIALES', plazoDias: 30 } });
    const Q = nueva.body.id as number;
    check('sin vigencia no bloquea, solo se advierte', nueva.body.rnp?.estado === 'SIN_FECHA' && nueva.body.rnp.problema === null, nueva.body.rnp);
    await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: { gastosGeneralesPct: 0, utilidadPct: 0, igvPct: 18, partidas: [{ descripcion: 'Diseño', precioUnitario: 1000 }], hitos: [{ concepto: 'Pago', porcentaje: 100 }] } });
    expectStatus('categoría exigida inválida', await call('PUT', `/cotizaciones/${Q}`, { token: A, json: { categoriaExigida: 'Z' } }), 422);
    const exige = await call('PUT', `/cotizaciones/${Q}`, { token: A, json: { categoriaExigida: 'C' } });
    check('categoría B no alcanza para C', exige.body.rnp?.problema === 'CATEGORIA_MENOR', exige.body.rnp);
    const bloqueada = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
    check('enviar con categoría menor -> 409 con el detalle', bloqueada.status === 409 && JSON.stringify(bloqueada.body).includes('CATEGORIA_MENOR'), bloqueada.body);
    expectStatus('motivo demasiado corto', await call('POST', `/cotizaciones/${Q}/enviar`, { token: A, json: { motivoRnp: 'sí' } }), 422);
    await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'C', vigenteHasta: fechaRel(-2) } });
    const vencida = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
    check('enviar con el RNP vencido -> 409', vencida.status === 409 && JSON.stringify(vencida.body).includes('VENCIDA'), vencida.body);
    expectStatus('quitar la inscripción', await call('DELETE', '/rnp/VIALES', { token: A }), 204);
    const sin = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
    check('enviar sin inscripción -> 409', sin.status === 409 && JSON.stringify(sin.body).includes('SIN_INSCRIPCION'), sin.body);
    const motivo = `Se postula en consorcio E2E ${sufijo}`;
    const forzada = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A, json: { motivoRnp: motivo } });
    check('con motivo se envía y queda en la cotización', forzada.status === 200 && forzada.body.estado === 'ENVIADA' && forzada.body.motivoRnp === motivo, forzada.body);
    await new Promise((r) => setTimeout(r, 300)); // la auditoría se escribe en segundo plano
    check('y el motivo queda en la auditoría', (await prisma.auditoria.count({ where: { modulo: 'cotizaciones', registroId: String(Q), detalle: { path: ['motivoRnp'], equals: motivo } } })) === 1);
    await prisma.cotizacion.delete({ where: { id: Q } });

    // Avisos y vencimientos
    await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'B', vigenteHasta: fechaRel(5) } });
    const por = (await call('GET', '/rnp', { token: A })).body.find((r: any) => r.rubro === 'VIALES');
    check('por vencer según el parámetro', por.estado === 'POR_VENCER', por);

    seccion('Empresa: documentos');
    const pdf = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF');
    const form = (campos: Record<string, string>, archivo: string | null = 'documento.pdf', contenido: Buffer | string = pdf) => {
      const f = new FormData();
      Object.entries(campos).forEach(([k, v]) => f.append(k, v));
      if (archivo) f.append('archivo', new Blob([contenido as BlobPart], { type: 'application/pdf' }), archivo);
      return f;
    };
    const datosDoc = { tipo: 'Vigencia de poder', nombre: `Vigencia E2E ${sufijo}`, venceEl: fechaRel(3) };
    expectStatus('USUARIO no ve los documentos de la empresa', await call('GET', '/documentos-empresa', { token: U }), 403);
    expectStatus('documento sin archivo', await call('POST', '/documentos-empresa', { token: A, form: form(datosDoc, null) }), 422);
    expectStatus('documento con contenido falso', await call('POST', '/documentos-empresa', { token: A, form: form(datosDoc, 'x.pdf', 'no soy un pdf') }), 400);
    expectStatus('formato no permitido', await call('POST', '/documentos-empresa', { token: A, form: form(datosDoc, 'x.exe') }), 400);
    const doc = await call('POST', '/documentos-empresa', { token: A, form: form(datosDoc) });
    check('subir documento con vencimiento', doc.status === 201 && doc.body.nivel === 'POR_VENCER' && !('ruta' in doc.body), doc.body);
    expectStatus('descargar documento', await call('GET', `/documentos-empresa/${doc.body.id}/archivo`, { token: A }), 200);
    expectStatus('USUARIO no descarga documentos', await call('GET', `/documentos-empresa/${doc.body.id}/archivo`, { token: U }), 403);
    await mantenimiento(true);
    check('avisa del documento por vencer', (await prisma.notificacion.count({ where: { usuarioId: t.adminId, tipo: 'DOCUMENTO_EMPRESA_POR_VENCER', clave: { startsWith: `documento-empresa:${doc.body.id}:` } } })) === 1);
    check('avisa del RNP por vencer', (await prisma.notificacion.count({ where: { usuarioId: t.adminId, tipo: 'RNP_POR_VENCER', clave: { startsWith: 'rnp:VIALES:vence:' } } })) === 1);
    const vA = await call('GET', '/vencimientos?tipo=empresa', { token: A });
    check('RNP y documentos aparecen en Vencimientos', vA.status === 200 && vA.body.vencimientos.some((v: any) => v.clave === 'rnp-VIALES') && vA.body.vencimientos.some((v: any) => v.clave === `documento-${doc.body.id}`), vA.body);
    const vU = await call('GET', '/vencimientos?rango=todos', { token: U });
    check('el equipo no ve lo que vence de la empresa', !vU.body.tipos.includes('empresa') && !vU.body.vencimientos.some((v: any) => v.tipo === 'empresa'), vU.body.tipos);
    const renovado = await call('PUT', `/documentos-empresa/${doc.body.id}`, { token: A, form: form({ venceEl: fechaRel(400) }, 'renovado.pdf') });
    check('renovar reemplaza el archivo y la fecha', renovado.status === 200 && renovado.body.nivel === 'AL_DIA' && renovado.body.nombreArchivo === 'renovado.pdf' && renovado.body.nombre === datosDoc.nombre, renovado.body);
    expectStatus('eliminar documento', await call('DELETE', `/documentos-empresa/${doc.body.id}`, { token: A }), 204);
    expectStatus('documento eliminado', await call('GET', `/documentos-empresa/${doc.body.id}/archivo`, { token: A }), 404);

    seccion('Empresa: experiencia acreditada');
    const pr = await call('POST', '/proyectos', { token: A, json: { nombre: `Experiencia E2E ${sufijo}`, clienteId: t.clienteId, tipoServicio: 'EXPEDIENTE_TECNICO', rubro: 'SANEAMIENTO', ubicacion: 'Chiclayo', fechaInicio: fechaRel(-90), fechaFin: fechaRel(-5), montoContrato: 50000, responsableId: t.adminId } });
    const P = pr.body.id as number;
    const e = (await call('POST', `/proyectos/${P}/entregables`, { token: A, json: { nombre: 'Expediente' } })).body;
    const esCandidato = async () => (await call('GET', '/experiencias/candidatos', { token: A })).body.find((c: any) => c.proyectoId === P);
    check('un proyecto sin conformidad no se propone', !(await esCandidato()));
    await call('PATCH', `/entregables/${e.id}`, { token: A, json: { estado: 'APROBADO' } });
    await call('POST', `/entregables/${e.id}/entidad`, { token: A, json: { estado: 'PRESENTADO', fechaPresentacion: fechaRel(-4) } });
    await call('POST', `/entregables/${e.id}/entidad`, { token: A, json: { estado: 'CONFORME', fechaConformidad: fechaRel(-3) } });
    const cand = await esCandidato();
    check('con todo conforme se propone con sus datos', cand?.monto === 50000 && cand.rubro === 'SANEAMIENTO' && cand.fechaConformidad?.startsWith(fechaRel(-3)), cand);
    const pen = await call('GET', `/proyectos/${P}/penalidad`, { token: A });
    check('el atraso se cuenta hasta la presentación, no hasta la conformidad', pen.body.diasAtraso === 1, pen.body);
    const datosExp = { proyectoId: String(P), cliente: cand.cliente, objeto: cand.objeto, rubro: cand.rubro, monto: '50000.50', fechaConformidad: fechaRel(-3), tipoDocumento: 'Conformidad' };
    expectStatus('USUARIO no ve la experiencia', await call('GET', '/experiencias', { token: U }), 403);
    expectStatus('experiencia sin cliente', await call('POST', '/experiencias', { token: A, form: form({ ...datosExp, cliente: '' }, null) }), 422);
    expectStatus('conformidad futura', await call('POST', '/experiencias', { token: A, form: form({ ...datosExp, fechaConformidad: fechaRel(9) }, null) }), 422);
    expectStatus('proyecto inexistente', await call('POST', '/experiencias', { token: A, form: form({ ...datosExp, proyectoId: '99999999' }, null) }), 422);
    const exp = await call('POST', '/experiencias', { token: A, form: form(datosExp, null) });
    check('registrar sin documento', exp.status === 201 && exp.body.monto === 50000.5 && exp.body.descargaUrl === null && exp.body.proyecto?.id === P, exp.body);
    check('ya no se propone otra vez', !(await esCandidato()));
    const conDoc = await call('PUT', `/experiencias/${exp.body.id}`, { token: A, form: form({}, 'conformidad.pdf') });
    check('adjuntar la conformidad después', conDoc.status === 200 && conDoc.body.descargaUrl && conDoc.body.nombreArchivo === 'conformidad.pdf', conDoc.body);
    expectStatus('descargar la conformidad', await call('GET', `/experiencias/${exp.body.id}/archivo`, { token: A }), 200);
    const lista = await call('GET', `/experiencias?rubro=SANEAMIENTO&q=${sufijo}&desde=${fechaRel(-30)}`, { token: A });
    check('filtra por especialidad, texto y fecha, con su total', lista.body.experiencias?.length === 1 && lista.body.total === 50000.5 && lista.body.sinDocumento === 0, lista.body);
    // Publicar en la web un servicio ya acreditado
    const webDe = async () => (await call('GET', '/web')).body;
    const enWeb = { titulo: `Saneamiento E2E ${sufijo}`, servicio: 'Expediente técnico', rubro: 'SANEAMIENTO', experienciaId: exp.body.id };
    expectStatus('especialidad inválida en la web', await call('POST', '/portafolio', { token: A, json: { ...enWeb, rubro: 'MINERIA' } }), 422);
    expectStatus('servicio acreditado inexistente', await call('POST', '/portafolio', { token: A, json: { ...enWeb, experienciaId: 99999999 } }), 422);
    expectStatus('USUARIO no publica proyectos', await call('POST', '/portafolio', { token: U, json: enWeb }), 403);
    const pub = await call('POST', '/portafolio', { token: A, json: enWeb });
    check('publicar con especialidad y servicio acreditado', pub.status === 201 && pub.body.rubro === 'SANEAMIENTO' && pub.body.experienciaId === exp.body.id, pub.body);
    expectStatus('el mismo servicio no se publica dos veces', await call('POST', '/portafolio', { token: A, json: enWeb }), 409);
    expectStatus('guardarlo de nuevo con su propio servicio', await call('PUT', `/portafolio/${pub.body.id}`, { token: A, json: { experienciaId: exp.body.id } }), 200);
    const publico = (await webDe()).proyectos.find((p: any) => p.id === pub.body.id);
    check('la web recibe la especialidad, no el registro interno', publico?.rubro === 'SANEAMIENTO' && !('experienciaId' in publico), publico);
    expectStatus('eliminar experiencia', await call('DELETE', `/experiencias/${exp.body.id}`, { token: A }), 204);
    check('borrar la experiencia no borra el proyecto de la web', (await prisma.proyectoWeb.findUnique({ where: { id: pub.body.id } }))?.experienciaId === null);
    const sinRubro = await call('PUT', `/portafolio/${pub.body.id}`, { token: A, json: { rubro: '' } });
    check('se puede quitar la especialidad', sinRubro.status === 200 && sinRubro.body.rubro === null, sinRubro.body);
    await prisma.proyectoWeb.delete({ where: { id: pub.body.id } });

    // El RNP que publica la web
    await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'D', vigenteHasta: '' } });
    const w1 = await webDe();
    check('la web recibe las categorías del RNP sin fechas', w1.rnp?.find((r: any) => r.rubro === 'VIALES')?.categoria === 'D' && w1.rnp.every((r: any) => Object.keys(r).length === 2), w1.rnp);
    check('y el tamaño máximo del adjunto', typeof w1.adjuntoMaxMb === 'number' && w1.adjuntoMaxMb > 0);
    await call('PUT', '/rnp/VIALES', { token: A, json: { categoria: 'D', vigenteHasta: fechaRel(-2) } });
    check('una inscripción vencida no se publica', !(await webDe()).rnp.some((r: any) => r.rubro === 'VIALES'));

    // Dos ampliaciones aprobadas a la vez suman las dos
    const amps = [];
    for (const dias of [15, 10]) amps.push((await call('POST', `/proyectos/${P}/ampliaciones`, { token: A, json: { motivo: 'Demora de la entidad E2E', diasSolicitados: dias, fechaSolicitud: fechaRel(-10) } })).body);
    await Promise.all(amps.map((a) => call('POST', `/ampliaciones/${a.id}/resolver`, { token: A, json: { estado: 'APROBADA', diasAprobados: a.diasSolicitados, fechaResolucion: fechaRel(-6) } })));
    const plazo = await call('GET', `/proyectos/${P}/ampliaciones`, { token: A });
    check('dos ampliaciones a la vez suman las dos', plazo.body.plazo.fechaFin.startsWith(fechaRel(20)) && plazo.body.plazo.diasAmpliados === 25, plazo.body.plazo);
    await call('POST', `/proyectos/${P}/archivar`, { token: A });
    expectStatus('eliminar el proyecto de experiencia', await call('DELETE', `/proyectos/${P}`, { token: A }), 204);
    await prisma.notificacion.deleteMany({ where: { OR: [{ enlace: { startsWith: `/proyectos/${P}/` } }, { clave: { startsWith: `documento-empresa:${doc.body.id}:` } }] } });
  } finally {
    await prisma.inscripcionRnp.deleteMany();
    await prisma.inscripcionRnp.createMany({ data: original });
    await prisma.notificacion.deleteMany({ where: { clave: { startsWith: 'rnp:VIALES:' } } });
  }
}

/**
 * Comercial: cotizaciones, parámetros y búsqueda. Para probar la validez vencida hay que retroceder la fecha
 * de envío, y una cotización enviada no se puede eliminar por la API: ambas cosas se hacen directo en la base.
 */
async function pruebasComercial(t: { A: string; U: string; adminId: number; usuarioId: number; clienteId: number; sufijo: number }) {
  const { A, U, sufijo } = t;
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF');

  seccion('Parámetros del negocio');
  const pars = await call('GET', '/parametros', { token: A });
  const detr = pars.body?.find?.((x: any) => x.clave === 'detraccion_pct');
  check('GET /parametros: detracción por confirmar', pars.status === 200 && typeof detr?.valor === 'number' && typeof detr.confirmado === 'boolean', detr);
  expectStatus('USUARIO consulta parámetros', await call('GET', '/parametros', { token: U }), 200);
  expectStatus('GET /parametros sin token', await call('GET', '/parametros'), 401);
  expectStatus('USUARIO no cambia parámetros', await call('PUT', '/parametros/detraccion_pct', { token: U, json: { valor: 10 } }), 403);
  expectStatus('porcentaje mayor a 100', await call('PUT', '/parametros/detraccion_pct', { token: A, json: { valor: 120 } }), 422);
  expectStatus('días con decimales', await call('PUT', '/parametros/aviso_fianza_dias', { token: A, json: { valor: 2.5 } }), 422);
  expectStatus('parámetro inexistente', await call('PUT', '/parametros/no_existe', { token: A, json: { valor: 1 } }), 404);
  expectStatus('sin campos', await call('PUT', '/parametros/detraccion_pct', { token: A, json: {} }), 422);
  const igual = await call('PUT', '/parametros/detraccion_pct', { token: A, json: { valor: detr.valor } });
  check('PUT /parametros/:clave', igual.status === 200 && igual.body.valor === detr.valor && igual.body.confirmado === detr.confirmado, igual.body);

  seccion('Cotizaciones');
  const base = { clienteId: t.clienteId, objeto: `Expediente técnico E2E ${sufijo}`, tipoServicio: 'EXPEDIENTE_TECNICO', rubro: 'EDIFICACIONES', ubicacion: 'Chiclayo' };
  expectStatus('USUARIO GET /cotizaciones', await call('GET', '/cotizaciones', { token: U }), 403);
  expectStatus('USUARIO GET /cotizaciones/resumen', await call('GET', '/cotizaciones/resumen', { token: U }), 403);
  expectStatus('USUARIO POST /cotizaciones', await call('POST', '/cotizaciones', { token: U, json: base }), 403);
  expectStatus('cotización sin objeto', await call('POST', '/cotizaciones', { token: A, json: { ...base, objeto: '' } }), 422);
  expectStatus('cliente inexistente', await call('POST', '/cotizaciones', { token: A, json: { ...base, clienteId: 99999999 } }), 422);
  expectStatus('responsable del equipo técnico', await call('POST', '/cotizaciones', { token: A, json: { ...base, responsableId: t.usuarioId } }), 422);
  const cot = await call('POST', '/cotizaciones', { token: A, json: base });
  const Q = cot.body?.id as number;
  const anio = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric' }).format(new Date());
  check('POST /cotizaciones: código COT-NNN-AAAA y versión 1 en borrador', cot.status === 201 && new RegExp(`^COT-\\d{3,}-${anio}$`).test(cot.body.codigo) && cot.body.estado === 'BORRADOR' && cot.body.borrador?.numero === 1, cot.body);
  check('validez y porcentajes salen de los parámetros', cot.body.validezDias === pars.body.find((x: any) => x.clave === 'cotizacion_validez_dias').valor && cot.body.borrador.igvPct === pars.body.find((x: any) => x.clave === 'igv_pct').valor, cot.body.borrador);

  const enviarVacia = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
  check('enviar sin partidas -> 422', enviarVacia.status === 422 && JSON.stringify(enviarVacia.body).includes('partidas'), enviarVacia.body);
  const version = {
    gastosGeneralesPct: 10,
    utilidadPct: 5,
    igvPct: 18,
    partidas: [
      { tipo: 'ENTREGABLE', descripcion: 'Estudio de topografía', especialidad: 'TOPOGRAFIA', esEntregable: true, diasDesdeInicio: 15, precioUnitario: 6000 },
      { tipo: 'ESPECIALIDAD', descripcion: 'Planos de estructuras', especialidad: 'ESTRUCTURAS', esEntregable: true, diasDesdeInicio: 60, cantidad: 2, precioUnitario: 2000.5 },
      { tipo: 'OTRO', descripcion: 'Gestión y coordinación', esEntregable: false, precioUnitario: 1000 },
    ],
    hitos: [
      { concepto: 'Adelanto', tipo: 'ADELANTO', porcentaje: 33.33 },
      { concepto: 'Conformidad de topografía', porcentaje: 33.33, partidaIndice: 0 },
    ],
  };
  expectStatus('USUARIO no guarda el borrador', await call('PUT', `/cotizaciones/${Q}/borrador`, { token: U, json: version }), 403);
  expectStatus('hito con partida inexistente', await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: { ...version, hitos: [{ concepto: 'Pago', porcentaje: 100, partidaIndice: 9 }] } }), 422);
  const guardada = await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: version });
  const tot = guardada.body?.borrador?.totales;
  check('los totales se calculan en la API', guardada.status === 200 && tot.costoDirecto === 11001 && tot.gastosGenerales === 1100.1 && tot.utilidad === 550.05 && tot.igv === 2277.21 && tot.total === 14928.36, tot);
  const previa = await call('POST', '/cotizaciones/calcular', { token: A, json: { gastosGeneralesPct: 10, utilidadPct: 5, igvPct: 18, partidas: [{ cantidad: 1, precioUnitario: 6000 }, { cantidad: '', precioUnitario: null }], hitos: [{ porcentaje: 50 }] } });
  check('calcular totales sin guardar (filas a medio llenar)', previa.status === 200 && previa.body.totales.total === 8142 && previa.body.montosHitos[0] === 4071, previa.body);
  expectStatus('USUARIO no calcula', await call('POST', '/cotizaciones/calcular', { token: U, json: {} }), 403);
  const exacta = await call('POST', '/cotizaciones/calcular', { token: A, json: { gastosGeneralesPct: 0, utilidadPct: 0, igvPct: 0, partidas: [{ cantidad: 1, precioUnitario: 100.01 }], hitos: [{ porcentaje: 50 }, { porcentaje: 50 }] } });
  check('los hitos suman exactamente el total', exacta.body.montosHitos?.[0] === 50.01 && exacta.body.montosHitos[1] === 50, exacta.body);
  expectStatus('porcentaje de hito con 3 decimales', await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: { ...version, hitos: [{ concepto: 'Pago', porcentaje: 33.333 }] } }), 422);
  const sinPlazo = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
  check('enviar sin plazo -> 422', sinPlazo.status === 422 && JSON.stringify(sinPlazo.body).includes('plazoDias'), sinPlazo.body);
  expectStatus('PUT /cotizaciones/:id plazo', await call('PUT', `/cotizaciones/${Q}`, { token: A, json: { plazoDias: 90 } }), 200);
  const noCien = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
  check('hitos que no suman 100 % -> 422', noCien.status === 422 && JSON.stringify(noCien.body).includes('hitos'), noCien.body);
  version.hitos.push({ concepto: 'Conformidad final', porcentaje: 33.34, partidaIndice: 1 });
  await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: version });
  expectStatus('un borrador no pasa a GANADA', await call('POST', `/cotizaciones/${Q}/estado`, { token: A, json: { estado: 'GANADA' } }), 409);
  expectStatus('USUARIO no envía', await call('POST', `/cotizaciones/${Q}/enviar`, { token: U }), 403);
  const enviada = await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
  check('enviar congela la versión', enviada.status === 200 && enviada.body.estado === 'ENVIADA' && enviada.body.borrador === null && enviada.body.vigente?.numero === 1 && enviada.body.diasParaVencer === enviada.body.validezDias, enviada.body);
  expectStatus('no se envía dos veces', await call('POST', `/cotizaciones/${Q}/enviar`, { token: A }), 409);
  expectStatus('una versión enviada no se edita', await call('PUT', `/cotizaciones/${Q}/borrador`, { token: A, json: version }), 409);
  expectStatus('una cotización enviada no se elimina', await call('DELETE', `/cotizaciones/${Q}`, { token: A }), 409);
  const v2 = await call('POST', `/cotizaciones/${Q}/versiones`, { token: A });
  check('versión 2 copia partidas e hitos enlazados', [200, 201].includes(v2.status) && v2.body.borrador?.numero === 2 && v2.body.borrador.partidas.length === 3 && v2.body.borrador.hitos[2].partidaIndice === 1 && v2.body.vigente.numero === 1, v2.body);
  const enLista = (await call('GET', `/cotizaciones?q=${sufijo}`, { token: A })).body.find((x: any) => x.id === Q);
  check('el listado muestra la versión enviada, no el borrador', enLista?.version === 1, enLista);
  expectStatus('una enviada no se queda sin plazo', await call('PUT', `/cotizaciones/${Q}`, { token: A, json: { plazoDias: 0 } }), 422);
  expectStatus('solo una versión en borrador', await call('POST', `/cotizaciones/${Q}/versiones`, { token: A }), 409);
  expectStatus('enviar la versión 2', await call('POST', `/cotizaciones/${Q}/enviar`, { token: A }), 200);
  const enEval = await call('POST', `/cotizaciones/${Q}/estado`, { token: A, json: { estado: 'EN_EVALUACION' } });
  check('pasa a EN_EVALUACION', enEval.status === 200 && enEval.body.estado === 'EN_EVALUACION', enEval.body);
  const sinMotivo = await call('POST', `/cotizaciones/${Q}/estado`, { token: A, json: { estado: 'PERDIDA' } });
  check('PERDIDA sin motivo -> 422', sinMotivo.status === 422 && JSON.stringify(sinMotivo.body).includes('motivoPerdida'), sinMotivo.body);

  // Vence la validez: el mantenimiento la marca y avisa; se reabre con una versión nueva
  await prisma.cotizacion.update({ where: { id: Q }, data: { fechaEnvio: new Date(`${fechaRel(-enviada.body.validezDias - 5)}T00:00:00Z`) } });
  await mantenimiento(true);
  const vencida = await call('GET', `/cotizaciones/${Q}`, { token: A });
  check('pasada la validez queda VENCIDA', vencida.body?.estado === 'VENCIDA', vencida.body?.estado);
  check('y avisa al responsable', (await prisma.notificacion.count({ where: { usuarioId: t.adminId, tipo: 'COTIZACION_VENCIDA', enlace: `/cotizaciones/${Q}` } })) === 1);
  await mantenimiento(true);
  check('el aviso no se repite', (await prisma.notificacion.count({ where: { usuarioId: t.adminId, enlace: `/cotizaciones/${Q}` } })) === 1);
  expectStatus('una vencida no se gana sin reabrir', await call('POST', `/cotizaciones/${Q}/estado`, { token: A, json: { estado: 'GANADA' } }), 409);
  const v3 = await call('POST', `/cotizaciones/${Q}/versiones`, { token: A });
  check('se reabre con una versión nueva', v3.body?.estado === 'BORRADOR' && v3.body.borrador?.numero === 3, v3.body?.estado);
  await call('POST', `/cotizaciones/${Q}/enviar`, { token: A });
  await prisma.cotizacion.update({ where: { id: Q }, data: { fechaEnvio: new Date(`${fechaRel(-enviada.body.validezDias + 2)}T00:00:00Z`) } });
  await mantenimiento(true);
  check('avisa antes de que venza', (await prisma.notificacion.count({ where: { usuarioId: t.adminId, tipo: 'COTIZACION_POR_VENCER', enlace: `/cotizaciones/${Q}` } })) === 1);

  const conv = { fechaInicio: '2026-03-02', responsableId: t.adminId, numeroContrato: 'Contrato E2E', fechaContrato: '2026-02-25' };
  expectStatus('convertir sin ganar', await call('POST', `/cotizaciones/${Q}/convertir`, { token: A, json: conv }), 409);
  const ganada = await call('POST', `/cotizaciones/${Q}/estado`, { token: A, json: { estado: 'GANADA', montoAdjudicado: 10000 } });
  check('GANADA con monto adjudicado', ganada.status === 200 && ganada.body.estado === 'GANADA' && ganada.body.montoAdjudicado === 10000 && !!ganada.body.fechaResultado, ganada.body);
  expectStatus('con resultado ya no se edita', await call('PUT', `/cotizaciones/${Q}`, { token: A, json: { objeto: 'Otro objeto' } }), 409);
  expectStatus('con resultado no hay versión nueva', await call('POST', `/cotizaciones/${Q}/versiones`, { token: A }), 409);
  expectStatus('USUARIO no convierte', await call('POST', `/cotizaciones/${Q}/convertir`, { token: U, json: conv }), 403);
  expectStatus('convertir sin fecha de inicio', await call('POST', `/cotizaciones/${Q}/convertir`, { token: A, json: { responsableId: t.adminId } }), 422);
  // Dos personas a la vez: solo una crea el proyecto
  const dobles = await Promise.all([1, 2].map(() => call('POST', `/cotizaciones/${Q}/convertir`, { token: A, json: conv })));
  const hecho = dobles.find((r) => r.status === 201 || r.status === 200);
  check('convertir a la vez crea un solo proyecto', !!hecho && dobles.filter((r) => r.status === 409).length === 1, dobles.map((r) => r.status));
  expectStatus('convertir dos veces', await call('POST', `/cotizaciones/${Q}/convertir`, { token: A, json: conv }), 409);
  const PC = hecho!.body.id as number;
  const pc = await call('GET', `/proyectos/${PC}`, { token: A });
  check('el proyecto hereda cliente, monto, plazo y contrato', pc.status === 200 && pc.body.clienteId === t.clienteId && Number(pc.body.montoContrato) === 10000 && Number(pc.body.costoPrevisto) === 11001 && pc.body.fechaFin.startsWith('2026-05-31') && pc.body.numeroContrato === 'Contrato E2E', pc.body);
  check('y enlaza su cotización', pc.body.cotizacion?.id === Q, pc.body.cotizacion);
  await call('POST', `/proyectos/${PC}/usuarios`, { token: A, json: { usuarioId: t.usuarioId } });
  const pcU = await call('GET', `/proyectos/${PC}`, { token: U });
  check('el equipo no ve el costo previsto ni la cotización', pcU.status === 200 && !('costoPrevisto' in pcU.body) && !('cotizacion' in pcU.body), pcU.body);
  await call('DELETE', `/proyectos/${PC}/usuarios/${t.usuarioId}`, { token: A });
  const ents = await call('GET', `/proyectos/${PC}/entregables`, { token: A });
  const lista = ents.body?.entregables ?? ents.body;
  check('crea un entregable por cada partida marcada', lista?.length === 2 && lista[0].fechaLimite?.startsWith('2026-03-17'), lista);
  const cobs = await call('GET', `/proyectos/${PC}/cobros`, { token: A });
  const cc = cobs.body?.cobros ?? [];
  check('crea un cobro programado por hito que suma el contrato', cc.length === 3 && cc.every((c: any) => c.estado === 'PROGRAMADO') && Math.round(cc.reduce((s: number, c: any) => s + c.monto, 0) * 100) === 1_000_000, cc);
  check('cada cobro sale con su tipo y su entregable', cc.find((c: any) => c.tipo === 'ADELANTO')?.entregableId === null && cc.filter((c: any) => c.entregable).length === 2 && lista[0].especialidad === 'TOPOGRAFIA', cc);
  const incl = await call('POST', `/proyectos/${PC}/cobros/calcular`, { token: A, json: { cobroId: cc.find((c: any) => c.entregable)?.id, monto: cc.find((c: any) => c.entregable)?.monto } });
  check('si los hitos ya suman el contrato no se amortiza otra vez', incl.body.sugerido.motivo === 'YA_INCLUIDO' && incl.body.sugerido.amortizacion === 0, incl.body);
  const resu = await call('GET', '/cotizaciones/resumen', { token: A });
  check('GET /cotizaciones/resumen', resu.status === 200 && resu.body.porEstado.GANADA.cantidad >= 1 && resu.body.tasaExito > 0, resu.body);
  const listaQ = await call('GET', `/cotizaciones?q=${sufijo}&estado=GANADA`, { token: A });
  check('GET /cotizaciones filtra por estado y texto', listaQ.status === 200 && listaQ.body.length === 1 && listaQ.body[0].proyecto?.id === PC && listaQ.body[0].total > 0, listaQ.body);

  // Adjuntos
  const adj = new FormData();
  adj.append('archivo', new Blob([pdf], { type: 'application/pdf' }), 'anexo.pdf');
  const subido = await call('POST', `/cotizaciones/${Q}/adjuntos`, { token: A, form: adj });
  check('subir anexo', subido.status === 201 && subido.body.nombreArchivo === 'anexo.pdf' && !('ruta' in subido.body), subido.body);
  const falso = new FormData();
  falso.append('archivo', new Blob(['no soy un pdf'], { type: 'application/pdf' }), 'falso.pdf');
  expectStatus('anexo con contenido falso', await call('POST', `/cotizaciones/${Q}/adjuntos`, { token: A, form: falso }), 400);
  expectStatus('USUARIO no descarga el anexo', await call('GET', `/adjuntos-cotizacion/${subido.body.id}/archivo`, { token: U }), 403);
  expectStatus('descargar anexo', await call('GET', `/adjuntos-cotizacion/${subido.body.id}/archivo`, { token: A }), 200);
  expectStatus('los anexos de una cotización resuelta se conservan', await call('DELETE', `/adjuntos-cotizacion/${subido.body.id}`, { token: A }), 409);

  // Perdida con motivo y desierta; borrar un borrador
  const cot2 = await call('POST', '/cotizaciones', { token: A, json: { ...base, objeto: `Segunda E2E ${sufijo}`, plazoDias: 30 } });
  const dup = cot2.body.codigo !== cot.body.codigo;
  check('el correlativo avanza', cot2.status === 201 && dup, cot2.body?.codigo);
  await call('PUT', `/cotizaciones/${cot2.body.id}/borrador`, { token: A, json: { ...version, hitos: [{ concepto: 'Pago único', porcentaje: 100 }] } });
  await call('POST', `/cotizaciones/${cot2.body.id}/enviar`, { token: A });
  const perdida = await call('POST', `/cotizaciones/${cot2.body.id}/estado`, { token: A, json: { estado: 'PERDIDA', motivoPerdida: 'PRECIO', detalleResultado: 'Otra oferta menor' } });
  check('PERDIDA con motivo', perdida.status === 200 && perdida.body.motivoPerdida === 'PRECIO', perdida.body);
  const cot3 = await call('POST', '/cotizaciones', { token: A, json: base });
  const adj3 = new FormData();
  adj3.append('archivo', new Blob([pdf], { type: 'application/pdf' }), 'anexo.pdf');
  const sub3 = await call('POST', `/cotizaciones/${cot3.body.id}/adjuntos`, { token: A, form: adj3 });
  expectStatus('eliminar anexo de un borrador', await call('DELETE', `/adjuntos-cotizacion/${sub3.body.id}`, { token: A }), 204);
  expectStatus('USUARIO no elimina', await call('DELETE', `/cotizaciones/${cot3.body.id}`, { token: U }), 403);
  expectStatus('eliminar un borrador', await call('DELETE', `/cotizaciones/${cot3.body.id}`, { token: A }), 204);
  expectStatus('cotización eliminada', await call('GET', `/cotizaciones/${cot3.body.id}`, { token: A }), 404);

  seccion('De mensaje a cotización');
  const tdr = (contenido: BlobPart, nombre: string) => {
    const f = new FormData();
    const campos = { nombre: 'Ana E2E', correo: `ana${sufijo}@ejemplo.com`, entidad: `Municipalidad E2E ${sufijo}`, tipoCliente: 'MUNICIPALIDAD', ubicacion: 'Pimentel', plazoDeseado: '3 meses', mensaje: `Necesitamos un expediente MSJ-${sufijo}` };
    for (const [k, v] of Object.entries(campos)) f.append(k, v);
    f.append('archivo', new Blob([contenido], { type: 'application/pdf' }), nombre);
    return f;
  };
  // Un solo envío: con los otros 4 de esta suite se llega justo al límite anti-spam por defecto (5)
  expectStatus('POST /contacto con TDR', await call('POST', '/contacto', { form: tdr(pdf, 'tdr.pdf') }), 201);
  const msj = (await call('GET', `/contacto?q=MSJ-${sufijo}`, { token: A })).body?.[0];
  check('el mensaje guarda los datos calificados y el TDR', msj?.tipoCliente === 'MUNICIPALIDAD' && msj.ubicacion === 'Pimentel' && msj.plazoDeseado === '3 meses' && msj.adjuntoNombre === 'tdr.pdf' && !('adjuntoRuta' in msj), msj);
  expectStatus('USUARIO no descarga el TDR', await call('GET', `/contacto/${msj?.id}/adjunto`, { token: U }), 403);
  expectStatus('descargar el TDR', await call('GET', `/contacto/${msj?.id}/adjunto`, { token: A }), 200);
  expectStatus('USUARIO no crea cotización desde el mensaje', await call('POST', `/mensajes/${msj?.id}/cotizacion`, { token: U }), 403);
  const desde = await call('POST', `/mensajes/${msj?.id}/cotizacion`, { token: A });
  check('crea la cotización con cliente, ubicación y TDR', desde.status === 201 && desde.body.cliente.nombre === `Municipalidad E2E ${sufijo}` && desde.body.cliente.tipo === 'MUNICIPALIDAD' && desde.body.ubicacion === 'Pimentel' && desde.body.adjuntos[0]?.esTdr, desde.body);
  expectStatus('un mensaje da una sola cotización', await call('POST', `/mensajes/${msj?.id}/cotizacion`, { token: A }), 409);
  const msj2 = (await call('GET', `/contacto?q=MSJ-${sufijo}`, { token: A })).body?.[0];
  check('el mensaje queda respondido y enlazado', msj2?.estado === 'RESPONDIDO' && msj2.cotizacion?.id === desde.body.id, msj2);
  expectStatus('cliente con cotizaciones no se elimina', await call('DELETE', `/clientes/${desde.body.cliente.id}`, { token: A }), 409);
  expectStatus('eliminar el mensaje', await call('DELETE', `/contacto/${msj?.id}`, { token: A }), 204);
  expectStatus('el TDR sigue en la cotización', await call('GET', `/adjuntos-cotizacion/${desde.body.adjuntos[0]?.id}/archivo`, { token: A }), 200);
  expectStatus('eliminar la cotización del mensaje', await call('DELETE', `/cotizaciones/${desde.body.id}`, { token: A }), 204);
  expectStatus('eliminar el cliente creado', await call('DELETE', `/clientes/${desde.body.cliente.id}`, { token: A }), 204);

  seccion('Búsqueda global');
  expectStatus('menos de 2 letras', await call('GET', '/buscar?q=a', { token: A }), 422);
  const bA = await call('GET', `/buscar?q=${sufijo}`, { token: A });
  check('la jefatura encuentra proyectos, clientes y cotizaciones', bA.status === 200 && bA.body.proyectos.length > 0 && bA.body.clientes.length > 0 && bA.body.cotizaciones.length > 0, bA.body);
  const bU = await call('GET', `/buscar?q=${sufijo}`, { token: U });
  check('el equipo no ve clientes, cotizaciones ni proyectos ajenos', bU.status === 200 && !bU.body.clientes.length && !bU.body.cotizaciones.length && !bU.body.proyectos.some((x: any) => x.id === PC), bU.body);

  // Limpieza: proyecto creado y cotizaciones ya enviadas
  await call('POST', `/proyectos/${PC}/archivar`, { token: A });
  expectStatus('eliminar el proyecto convertido', await call('DELETE', `/proyectos/${PC}`, { token: A }), 204);
  await prisma.cotizacion.deleteMany({ where: { clienteId: t.clienteId } });
  await prisma.notificacion.deleteMany({ where: { enlace: `/cotizaciones/${Q}` } });
}

async function main() {
  const sufijo = Date.now();

  seccion('Auth');
  expectStatus('GET /proyectos sin token', await call('GET', '/proyectos'), 401);
  expectStatus('GET /proyectos con token basura', await call('GET', '/proyectos', { token: 'abc.def.ghi' }), 401);
  expectStatus('POST /auth/login password incorrecto', await call('POST', '/auth/login', { json: { email: ADMIN_EMAIL, password: 'mala' } }), 401);
  expectStatus('POST /auth/login email inexistente', await call('POST', '/auth/login', { json: { email: 'no@existe.com', password: 'x' } }), 401);
  expectStatus('POST /auth/login body inválido', await call('POST', '/auth/login', { json: { email: 'no-es-email' } }), 422);
  const loginAdmin = await call('POST', '/auth/login', { json: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  expectStatus('POST /auth/login admin', loginAdmin, 200);
  check('login devuelve token y usuario sin hash', !!loginAdmin.body?.token && loginAdmin.body.usuario?.rol === 'ADMIN' && !('passwordHash' in loginAdmin.body.usuario));
  const A = loginAdmin.body.token as string;
  const payload = JSON.parse(Buffer.from(A.split('.')[1], 'base64url').toString());
  check('payload JWT solo contiene id, rol, iat, exp', Object.keys(payload).sort().join() === 'exp,iat,id,rol', payload);
  const me = await call('GET', '/auth/me', { token: A });
  expectStatus('GET /auth/me', me, 200);
  check('/auth/me sin passwordHash', me.body && !('passwordHash' in me.body));

  seccion('Usuarios (ADMIN)');
  const emailU = `e2e.${sufijo}@ingelop.com`;
  const nuevoU = await call('POST', '/usuarios', { token: A, json: { nombre: 'Usuario E2E', email: emailU, password: 'Clave12345' } });
  expectStatus('POST /usuarios', nuevoU, 201);
  const usuarioId = nuevoU.body.id as number;
  check('usuario creado con rol USUARIO por defecto y sin hash', nuevoU.body.rol === 'USUARIO' && !('passwordHash' in nuevoU.body));
  expectStatus('POST /usuarios email duplicado', await call('POST', '/usuarios', { token: A, json: { nombre: 'Otro', email: emailU, password: 'Clave12345' } }), 409);
  expectStatus('POST /usuarios password corto', await call('POST', '/usuarios', { token: A, json: { nombre: 'Otro', email: `x${sufijo}@a.com`, password: '123' } }), 422);
  const listaU = await call('GET', '/usuarios', { token: A });
  expectStatus('GET /usuarios', listaU, 200);
  check('lista de usuarios sin passwordHash', Array.isArray(listaU.body) && listaU.body.every((u: any) => !('passwordHash' in u)));
  expectStatus('PUT /usuarios/:id', await call('PUT', `/usuarios/${usuarioId}`, { token: A, json: { nombre: 'Usuario E2E Editado' } }), 200);
  expectStatus('PUT /usuarios/:id inexistente', await call('PUT', '/usuarios/999999', { token: A, json: { nombre: 'Nadie' } }), 404);
  expectStatus('DELETE /usuarios/:id a sí mismo', await call('DELETE', `/usuarios/${me.body.id}`, { token: A }), 409);

  const loginU = await call('POST', '/auth/login', { json: { email: emailU, password: 'Clave12345' } });
  expectStatus('login USUARIO', loginU, 200);
  const U = loginU.body.token as string;
  expectStatus('USUARIO GET /usuarios', await call('GET', '/usuarios', { token: U }), 403);
  expectStatus('USUARIO POST /usuarios', await call('POST', '/usuarios', { token: U, json: {} }), 403);

  seccion('Clientes (ADMIN)');
  const ruc = `20${String(sufijo).slice(-9)}`;
  const cli = await call('POST', '/clientes', { token: A, json: { tipo: 'EMPRESA_PRIVADA', nombre: `Cliente E2E ${sufijo}`, documento: ruc, email: 'contacto@e2e.pe' } });
  expectStatus('POST /clientes', cli, 201);
  const C = cli.body.id as number;
  expectStatus('POST /clientes RUC duplicado', await call('POST', '/clientes', { token: A, json: { tipo: 'EMPRESA_PRIVADA', nombre: 'Otro', documento: ruc } }), 409);
  expectStatus('POST /clientes documento inválido', await call('POST', '/clientes', { token: A, json: { tipo: 'PERSONA', nombre: 'Otro', documento: '123' } }), 422);
  expectStatus('GET /clientes', await call('GET', `/clientes?q=${sufijo}`, { token: A }), 200);
  expectStatus('PUT /clientes/:id', await call('PUT', `/clientes/${C}`, { token: A, json: { contacto: 'Gerencia' } }), 200);
  expectStatus('USUARIO GET /clientes', await call('GET', '/clientes', { token: U }), 403);

  seccion('Proyectos');
  const proyectoBody = {
    nombre: `Proyecto E2E ${sufijo}`,
    clienteId: C,
    tipoServicio: 'EXPEDIENTE_TECNICO',
    rubro: 'SANEAMIENTO',
    ubicacion: 'Chiclayo',
    fechaInicio: '2026-09-01',
    fechaFin: '2027-02-28',
    montoContrato: 100000,
    responsableId: me.body.id,
  };
  expectStatus('POST /proyectos fechas incoherentes', await call('POST', '/proyectos', { token: A, json: { ...proyectoBody, fechaFin: '2026-01-01' } }), 422);
  expectStatus('USUARIO POST /proyectos', await call('POST', '/proyectos', { token: U, json: proyectoBody }), 403);
  const proy = await call('POST', '/proyectos', { token: A, json: proyectoBody });
  expectStatus('POST /proyectos', proy, 201);
  const P = proy.body.id as number;
  check('montoContrato serializado como number e incluye cliente', proy.body.montoContrato === 100000 && proy.body.cliente?.id === C && proy.body.rubro === 'SANEAMIENTO', proy.body);
  expectStatus('DELETE /clientes/:id con proyectos', await call('DELETE', `/clientes/${C}`, { token: A }), 409);
  expectStatus('GET /proyectos (admin)', await call('GET', '/proyectos', { token: A }), 200);
  const porRubro = await call('GET', '/proyectos?rubro=SANEAMIENTO', { token: A });
  check('GET /proyectos?rubro filtra por rubro OSCE', porRubro.status === 200 && porRubro.body.every((p: any) => p.rubro === 'SANEAMIENTO') && porRubro.body.some((p: any) => p.id === P), porRubro.body?.length);
  expectStatus('POST /proyectos rubro inválido', await call('POST', '/proyectos', { token: A, json: { ...proyectoBody, rubro: 'MINERIA' } }), 422);
  expectStatus('GET /proyectos/:id', await call('GET', `/proyectos/${P}`, { token: A }), 200);
  expectStatus('GET /proyectos/:id inexistente', await call('GET', '/proyectos/999999', { token: A }), 404);
  expectStatus('GET /proyectos/abc (id inválido)', await call('GET', '/proyectos/abc', { token: A }), 422);
  expectStatus('PUT /proyectos/:id', await call('PUT', `/proyectos/${P}`, { token: A, json: { estado: 'EN_EJECUCION' } }), 200);
  expectStatus('USUARIO PUT /proyectos/:id', await call('PUT', `/proyectos/${P}`, { token: U, json: { estado: 'FINALIZADA' } }), 403);

  // USUARIO aún no asignado
  const listaAntes = await call('GET', '/proyectos', { token: U });
  check('USUARIO no asignado no ve el proyecto en la lista', listaAntes.status === 200 && !listaAntes.body.some((p: any) => p.id === P));
  expectStatus('USUARIO GET /proyectos/:id no asignado', await call('GET', `/proyectos/${P}`, { token: U }), 403);

  expectStatus('POST /proyectos/:id/usuarios', await call('POST', `/proyectos/${P}/usuarios`, { token: A, json: { usuarioId } }), 201);
  expectStatus('POST /proyectos/:id/usuarios duplicado', await call('POST', `/proyectos/${P}/usuarios`, { token: A, json: { usuarioId } }), 409);
  expectStatus('GET /proyectos/:id/usuarios', await call('GET', `/proyectos/${P}/usuarios`, { token: A }), 200);
  const listaDespues = await call('GET', '/proyectos', { token: U });
  check('USUARIO asignado ve el proyecto', listaDespues.body.some((p: any) => p.id === P));
  expectStatus('USUARIO GET /proyectos/:id asignado', await call('GET', `/proyectos/${P}`, { token: U }), 200);

  seccion('Sprints y actividades (Scrum)');
  const sprint = await call('POST', `/proyectos/${P}/sprints`, { token: A, json: { fechaInicio: '2026-09-01', fechaFin: '2026-09-30', objetivo: 'Obras preliminares' } });
  expectStatus('POST /proyectos/:id/sprints', sprint, 201);
  check('sprint numerado automáticamente (1)', sprint.body.numero === 1);
  const S = sprint.body.id as number;
  expectStatus('POST sprint número duplicado', await call('POST', `/proyectos/${P}/sprints`, { token: A, json: { numero: 1, fechaInicio: '2026-10-01', fechaFin: '2026-10-30', objetivo: 'Duplicado' } }), 409);
  expectStatus('USUARIO POST sprint', await call('POST', `/proyectos/${P}/sprints`, { token: U, json: {} }), 403);
  const sprints = await call('GET', `/proyectos/${P}/sprints`, { token: U });
  expectStatus('USUARIO GET /proyectos/:id/sprints', sprints, 200);

  const act = await call('POST', `/sprints/${S}/actividades`, { token: A, json: { nombre: 'Limpieza de terreno', responsableId: usuarioId } });
  expectStatus('POST /sprints/:id/actividades', act, 201);
  const ACT = act.body.id as number;
  check('actividad inicia en BACKLOG con avance 0', act.body.estado === 'BACKLOG' && act.body.avance === 0);
  expectStatus('POST actividad avance > 100', await call('POST', `/sprints/${S}/actividades`, { token: A, json: { nombre: 'Mala', responsableId: usuarioId, avance: 150 } }), 422);
  expectStatus('GET /sprints/:id/actividades', await call('GET', `/sprints/${S}/actividades`, { token: U }), 200);
  const kanban = await call('GET', `/sprints/${S}/actividades?vista=kanban`, { token: A });
  check('vista kanban con 5 columnas', kanban.status === 200 && kanban.body.columnas?.length === 5, kanban.body);
  expectStatus('PATCH /actividades/:id -> EN_PROCESO', await call('PATCH', `/actividades/${ACT}`, { token: A, json: { estado: 'EN_PROCESO', avance: 40 } }), 200);
  const completada = await call('PATCH', `/actividades/${ACT}`, { token: A, json: { estado: 'COMPLETADA' } });
  check('COMPLETADA sin avance -> avance 100', completada.status === 200 && completada.body.avance === 100, completada.body);
  expectStatus('PATCH estado inválido', await call('PATCH', `/actividades/${ACT}`, { token: A, json: { estado: 'TERMINADO' } }), 422);
  expectStatus('USUARIO PATCH /actividades/:id', await call('PATCH', `/actividades/${ACT}`, { token: U, json: { avance: 10 } }), 403);

  seccion('Materiales y stock');
  const mat = await call('POST', `/proyectos/${P}/materiales`, { token: A, json: { nombre: 'Cemento', unidad: 'bolsa', stockMinimo: 20, stockInicial: 50 } });
  expectStatus('POST /proyectos/:id/materiales', mat, 201);
  const M = mat.body.id as number;
  check('stock inicial 50', mat.body.stockActual === 50);
  expectStatus('GET /proyectos/:id/materiales', await call('GET', `/proyectos/${P}/materiales`, { token: A }), 200);
  expectStatus('USUARIO GET /proyectos/:id/materiales', await call('GET', `/proyectos/${P}/materiales`, { token: U }), 403);
  const salida = await call('POST', `/materiales/${M}/movimientos`, { token: A, json: { tipo: 'SALIDA', cantidad: 35 } });
  expectStatus('POST /materiales/:id/movimientos SALIDA', salida, 201);
  check('stock tras salida = 15 y en alerta', salida.body.material?.stockActual === 15 && salida.body.material?.enAlerta === true, salida.body);
  const sinStock = await call('POST', `/materiales/${M}/movimientos`, { token: A, json: { tipo: 'SALIDA', cantidad: 16 } });
  expectStatus('SALIDA con stock insuficiente', sinStock, 409);
  check('409 informa stock actual', sinStock.body.details?.stockActual === 15, sinStock.body);
  expectStatus('POST movimiento cantidad 0', await call('POST', `/materiales/${M}/movimientos`, { token: A, json: { tipo: 'ENTRADA', cantidad: 0 } }), 422);
  expectStatus('USUARIO POST movimiento', await call('POST', `/materiales/${M}/movimientos`, { token: U, json: { tipo: 'ENTRADA', cantidad: 1 } }), 403);
  const alertas = await call('GET', `/proyectos/${P}/materiales/alertas`, { token: U });
  expectStatus('GET /proyectos/:id/materiales/alertas', alertas, 200);
  check('alertas incluye el cemento', alertas.body.some((m: any) => m.id === M));
  const entrada = await call('POST', `/materiales/${M}/movimientos`, { token: A, json: { tipo: 'ENTRADA', cantidad: 100.5, observacion: 'Compra' } });
  check('ENTRADA suma stock (115.5) y sale de alerta', entrada.body.material?.stockActual === 115.5 && entrada.body.material?.enAlerta === false, entrada.body);
  const movs = await call('GET', `/materiales/${M}/movimientos`, { token: A });
  check('GET /materiales/:id/movimientos lista 3 movimientos', movs.status === 200 && movs.body.length === 3, movs.body);

  // Concurrencia: 5 salidas simultáneas de 30 con stock 115.5 -> solo 3 deben pasar
  const concurrentes = await Promise.all(
    Array.from({ length: 5 }, () => call('POST', `/materiales/${M}/movimientos`, { token: A, json: { tipo: 'SALIDA', cantidad: 30 } })),
  );
  const ok = concurrentes.filter((r) => r.status === 201).length;
  const conflictos = concurrentes.filter((r) => r.status === 409).length;
  const matFinal = (await call('GET', `/proyectos/${P}/materiales`, { token: A })).body.find((m: any) => m.id === M);
  check(`salidas concurrentes: 3 OK / 2 rechazadas, stock final 25.5 (obtenido ${ok}/${conflictos}, ${matFinal?.stockActual})`, ok === 3 && conflictos === 2 && matFinal?.stockActual === 25.5);

  seccion('Gastos');
  const gasto = await call('POST', `/proyectos/${P}/gastos`, { token: A, json: { categoria: 'MATERIALES', descripcion: 'Compra de cemento', monto: 12500.75, fecha: '2026-09-05' } });
  expectStatus('POST /proyectos/:id/gastos', gasto, 201);
  await call('POST', `/proyectos/${P}/gastos`, { token: A, json: { categoria: 'TRANSPORTE', descripcion: 'Flete', monto: 499.25, fecha: '2026-10-02' } });
  expectStatus('POST gasto monto negativo', await call('POST', `/proyectos/${P}/gastos`, { token: A, json: { categoria: 'OTROS', descripcion: 'Malo', monto: -5, fecha: '2026-09-05' } }), 422);
  expectStatus('POST gasto 3 decimales', await call('POST', `/proyectos/${P}/gastos`, { token: A, json: { categoria: 'OTROS', descripcion: 'Malo', monto: 1.234, fecha: '2026-09-05' } }), 422);
  expectStatus('USUARIO POST gasto', await call('POST', `/proyectos/${P}/gastos`, { token: U, json: {} }), 403);
  expectStatus('USUARIO GET gastos', await call('GET', `/proyectos/${P}/gastos`, { token: U }), 403);
  const filtrados = await call('GET', `/proyectos/${P}/gastos?categoria=MATERIALES`, { token: A });
  check('GET /proyectos/:id/gastos?categoria filtra', filtrados.status === 200 && filtrados.body.length === 1, filtrados.body);
  const resumen = await call('GET', `/proyectos/${P}/gastos/resumen`, { token: U });
  expectStatus('GET /proyectos/:id/gastos/resumen', resumen, 200);
  check('resumen: total 13000, saldo 87000, 13%', resumen.body.totalGastado === 13000 && resumen.body.saldo === 87000 && resumen.body.porcentajeEjecutado === 13, resumen.body);
  check('resumen: 4 categorías y 2 meses', resumen.body.porCategoria?.length === 4 && resumen.body.porMes?.length === 2);
  expectStatus('PUT /gastos/:id', await call('PUT', `/gastos/${gasto.body.id}`, { token: A, json: { descripcion: 'Compra de cemento Sol' } }), 200);

  seccion('Cobros y cartas fianza');
  expectStatus('USUARIO GET /proyectos/:id/cobros', await call('GET', `/proyectos/${P}/cobros`, { token: U }), 403);
  const cob1 = await call('POST', `/proyectos/${P}/cobros`, { token: A, json: { concepto: 'Primer entregable – 30 %', monto: 30000, fechaProgramada: '2026-01-15' } });
  check('POST cobro programado', cob1.status === 201 && cob1.body.estado === 'PROGRAMADO' && cob1.body.neto === 30000 && cob1.body.monto === 30000, cob1.body);
  const sinComp = await call('POST', `/proyectos/${P}/cobros`, { token: A, json: { concepto: 'Segundo entregable', monto: 40000, estado: 'FACTURADO' } });
  check('facturado sin comprobante -> 422 en comprobante', sinComp.status === 422 && JSON.stringify(sinComp.body).includes('comprobante'), sinComp.body);
  expectStatus('detracción mayor al monto', await call('POST', `/proyectos/${P}/cobros`, { token: A, json: { concepto: 'Otro cobro', monto: 100, detraccion: 90, penalidad: 20 } }), 422);
  const cob2 = await call('POST', `/proyectos/${P}/cobros`, { token: A, json: { concepto: 'Segundo entregable', monto: 40000, estado: 'FACTURADO', comprobante: 'e001-25', fechaEmision: '2026-02-01', detraccion: 4800 } });
  check('POST cobro facturado (comprobante en mayúsculas)', cob2.status === 201 && cob2.body.comprobante === 'E001-25' && cob2.body.neto === 35200 && typeof cob2.body.diasPorCobrar === 'number', cob2.body);
  expectStatus('cobrado sin fecha de pago', await call('PUT', `/cobros/${cob2.body.id}`, { token: A, json: { estado: 'COBRADO' } }), 422);
  expectStatus('pago anterior a la emisión', await call('PUT', `/cobros/${cob2.body.id}`, { token: A, json: { estado: 'COBRADO', fechaCobro: '2026-01-20' } }), 422);
  const cobrado = await call('PUT', `/cobros/${cob2.body.id}`, { token: A, json: { estado: 'COBRADO', fechaCobro: '2026-03-01', penalidad: 1000 } });
  check('PUT cobro -> COBRADO con penalidad', cobrado.status === 200 && cobrado.body.estado === 'COBRADO' && cobrado.body.neto === 34200 && cobrado.body.diasPorCobrar === null, cobrado.body);
  const resCob = await call('GET', `/proyectos/${P}/cobros`, { token: A });
  const rc = resCob.body?.resumen;
  check(
    'resumen de cobros del proyecto',
    resCob.status === 200 && rc.programado === 70000 && rc.facturado === 40000 && rc.cobrado === 40000 && rc.porCobrar === 0 && rc.netoRecibido === 34200 && rc.detracciones === 4800 && rc.penalidades === 1000 && rc.sinProgramar === 30000 && rc.porcentajeCobrado === 40,
    rc,
  );
  const atras = await call('PUT', `/cobros/${cob2.body.id}`, { token: A, json: { estado: 'FACTURADO' } });
  check('volver a FACTURADO borra la fecha de pago', atras.status === 200 && atras.body.fechaCobro === null, atras.body);
  const pendCob = await call('GET', `/cobros?estado=PENDIENTES&proyectoId=${P}`, { token: A });
  check('GET /cobros pendientes (toda la empresa) con proyecto', pendCob.status === 200 && pendCob.body.cobros.length === 2 && pendCob.body.cobros[0].proyecto?.id === P && typeof pendCob.body.resumen.porCobrar === 'number', pendCob.body);
  expectStatus('USUARIO GET /cobros', await call('GET', '/cobros', { token: U }), 403);

  const carta = await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { numero: 'CF-001', entidadFinanciera: 'Banco de Crédito', monto: 10000, fechaEmision: '2026-01-10', fechaVencimiento: '2026-07-10' } });
  check('POST carta fianza (fiel cumplimiento por defecto)', carta.status === 201 && carta.body.tipo === 'FIEL_CUMPLIMIENTO' && carta.body.estado === 'VIGENTE' && typeof carta.body.diasParaVencer === 'number', carta.body);
  expectStatus('vencimiento antes de la emisión', await call('POST', `/proyectos/${P}/cartas-fianza`, { token: A, json: { numero: 'X', entidadFinanciera: 'Banco', monto: 1, fechaEmision: '2026-05-01', fechaVencimiento: '2026-04-01' } }), 422);
  expectStatus('no se asigna RENOVADA a mano', await call('PUT', `/cartas-fianza/${carta.body.id}`, { token: A, json: { estado: 'RENOVADA' } }), 422);
  const renov = await call('POST', `/cartas-fianza/${carta.body.id}/renovar`, { token: A, json: { numero: 'CF-001-R1', fechaEmision: '2026-07-01', fechaVencimiento: '2027-01-10' } });
  check('renovar crea la carta nueva enlazada (hereda banco y monto)', renov.status === 201 && renov.body.renovadaDe?.id === carta.body.id && renov.body.monto === 10000 && renov.body.entidadFinanciera === 'Banco de Crédito', renov.body);
  expectStatus('no se renueva dos veces', await call('POST', `/cartas-fianza/${carta.body.id}/renovar`, { token: A, json: { numero: 'CF-001-R2', fechaEmision: '2026-07-01', fechaVencimiento: '2027-01-10' } }), 409);
  const cartasP = await call('GET', `/proyectos/${P}/cartas-fianza`, { token: A });
  check('la anterior queda RENOVADA', cartasP.body?.find((c: any) => c.id === carta.body.id)?.estado === 'RENOVADA' && cartasP.body?.find((c: any) => c.id === carta.body.id)?.renovadaPor?.id === renov.body.id, cartasP.body);
  expectStatus('eliminar la renovación', await call('DELETE', `/cartas-fianza/${renov.body.id}`, { token: A }), 204);
  const vuelve = await call('GET', `/cartas-fianza?proyectoId=${P}`, { token: A });
  check('al borrar la renovación, la anterior vuelve a VIGENTE', vuelve.body?.length === 1 && vuelve.body[0].estado === 'VIGENTE' && vuelve.body[0].proyecto?.id === P, vuelve.body);
  const devuelta = await call('PUT', `/cartas-fianza/${carta.body.id}`, { token: A, json: { estado: 'DEVUELTA' } });
  check('marcar carta como devuelta', devuelta.status === 200 && devuelta.body.estado === 'DEVUELTA' && devuelta.body.diasParaVencer === null, devuelta.body);
  expectStatus('USUARIO GET cartas fianza', await call('GET', `/proyectos/${P}/cartas-fianza`, { token: U }), 403);
  expectStatus('DELETE /cobros/:id', await call('DELETE', `/cobros/${cob1.body.id}`, { token: A }), 204);

  seccion('Gastos de la empresa e importación desde Excel');
  const gEmp = await call('POST', '/gastos/empresa', { token: A, json: { categoria: 'ALQUILER', descripcion: 'Alquiler de oficina setiembre', monto: 1500, fecha: '2026-09-01' } });
  expectStatus('POST /gastos/empresa', gEmp, 201);
  check('gasto de la empresa sin proyecto', gEmp.body.proyectoId === null, gEmp.body);
  expectStatus('POST /gastos/empresa con categoría de proyecto', await call('POST', '/gastos/empresa', { token: A, json: { categoria: 'MATERIALES', descripcion: 'Malo', monto: 5, fecha: '2026-09-01' } }), 400);
  expectStatus('POST gasto de proyecto con categoría de empresa', await call('POST', `/proyectos/${P}/gastos`, { token: A, json: { categoria: 'ALQUILER', descripcion: 'Malo', monto: 5, fecha: '2026-09-01' } }), 400);
  expectStatus('PUT gasto de empresa a categoría de proyecto', await call('PUT', `/gastos/${gEmp.body.id}`, { token: A, json: { categoria: 'MATERIALES' } }), 400);
  expectStatus('PUT gasto de empresa (OTROS sirve para ambos)', await call('PUT', `/gastos/${gEmp.body.id}`, { token: A, json: { categoria: 'OTROS' } }), 200);
  await call('PUT', `/gastos/${gEmp.body.id}`, { token: A, json: { categoria: 'ALQUILER' } });
  expectStatus('USUARIO GET /gastos/empresa', await call('GET', '/gastos/empresa', { token: U }), 403);
  const listaEmp = await call('GET', '/gastos/empresa?categoria=ALQUILER', { token: A });
  check('GET /gastos/empresa lista solo gastos sin proyecto', listaEmp.status === 200 && listaEmp.body.some((g: any) => g.id === gEmp.body.id) && listaEmp.body.every((g: any) => g.proyectoId === null));
  const resEmp = await call('GET', '/gastos/empresa/resumen?desde=2026-09-01&hasta=2026-09-30', { token: A });
  check('resumen de la empresa: 7 categorías e incluye el alquiler', resEmp.status === 200 && resEmp.body.porCategoria?.length === 7 && resEmp.body.total >= 1500, resEmp.body);

  const fila = (n: number, extra: Record<string, unknown>) => ({ fila: n, proyectoId: P, categoria: 'TRANSPORTE', descripcion: `Movilidad e2e ${sufijo}`, monto: 80, fecha: '2026-09-20', ...extra });
  const verif = await call('POST', '/gastos/importar/verificar', {
    token: A,
    json: { filas: [fila(2, { categoria: 'MATERIALES', descripcion: '  compra de CEMENTO sol ', monto: 12500.75, fecha: '2026-09-05' }), fila(3, {}), fila(4, {})] },
  });
  check(
    'verificar: detecta gasto existente (sin importar mayúsculas/espacios) y repetido en el archivo',
    verif.status === 200 && verif.body[0]?.duplicado === 'EXISTE' && verif.body[0]?.gastoId === gasto.body.id && verif.body[1]?.duplicado === null && verif.body[2]?.duplicado === 'ARCHIVO',
    verif.body,
  );
  const ajena = await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'x.xlsx', origenProyectoId: P, filas: [fila(2, {}), fila(3, { proyectoId: null, categoria: 'ALQUILER' })] } });
  check('importar desde un proyecto rechaza filas de otro destino e indica la fila', ajena.status === 400 && ajena.body.details?.some((d: any) => d.fila === 3), ajena.body);
  const malaCat = await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'x.xlsx', origenProyectoId: P, filas: [fila(7, { categoria: 'SUELDOS' })] } });
  check('importar rechaza categoría de empresa en un proyecto (fila 7)', malaCat.status === 400 && malaCat.body.details?.[0]?.fila === 7, malaCat.body);
  expectStatus('importar fila con monto 0', await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'x.xlsx', origenProyectoId: P, filas: [fila(2, { monto: 0 })] } }), 422);
  expectStatus('importar más de 1000 filas', await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'x.xlsx', origenProyectoId: null, filas: Array.from({ length: 1001 }, (_, i) => fila(i + 2, {})) } }), 422);
  expectStatus('importar a proyecto inexistente', await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'x.xlsx', origenProyectoId: null, filas: [fila(2, { proyectoId: 99999999 })] } }), 400);
  expectStatus('USUARIO POST /gastos/importar', await call('POST', '/gastos/importar', { token: U, json: {} }), 403);
  const antesImp = (await call('GET', `/proyectos/${P}/gastos/resumen`, { token: A })).body.totalGastado;

  const impP = await call('POST', '/gastos/importar', { token: A, json: { nombreArchivo: 'gastos-obra.xlsx', origenProyectoId: P, filas: [fila(2, {}), fila(3, { monto: 120.5, categoria: 'OTROS' })] } });
  expectStatus('POST /gastos/importar (desde el proyecto)', impP, 201);
  check('importación: 2 filas, total 200.50', impP.body.cantidad === 2 && impP.body.total === 200.5, impP.body);
  const impMixta = await call('POST', '/gastos/importar', {
    token: A,
    json: { nombreArchivo: 'gastos-mezclados.xlsx', origenProyectoId: null, filas: [fila(2, { monto: 50 }), fila(3, { proyectoId: null, categoria: 'SERVICIOS_BASICOS', descripcion: 'Luz oficina', monto: 230.4 })] },
  });
  expectStatus('POST /gastos/importar (mezcla obra y empresa)', impMixta, 201);
  const trasImp = (await call('GET', `/proyectos/${P}/gastos/resumen`, { token: A })).body.totalGastado;
  check('los gastos importados suman al proyecto (200.50 + 50)', Math.abs(trasImp - antesImp - 250.5) < 0.001, { antesImp, trasImp });
  const histP = await call('GET', `/gastos/importaciones?proyectoId=${P}`, { token: A });
  check('historial del proyecto: la importación con 2 gastos vigentes y quién la hizo', histP.status === 200 && histP.body[0]?.id === impP.body.id && histP.body[0]?.gastosVigentes === 2 && histP.body[0]?.usuario?.id === payload.id, histP.body[0]);
  const histEmp = await call('GET', '/gastos/importaciones', { token: A });
  check('historial de la empresa: incluye la mixta y no la del proyecto', histEmp.body.some((i: any) => i.id === impMixta.body.id) && !histEmp.body.some((i: any) => i.id === impP.body.id));
  const generalEmp = await call('GET', '/dashboard/general?meses=36', { token: A });
  const septiembre = generalEmp.body.finanzas?.porMes?.find((m: any) => m.mes === '2026-09');
  check(
    'dashboard general separa obras y empresa',
    generalEmp.body.finanzas?.gastoEmpresa >= 1730.4 && generalEmp.body.finanzas?.porCategoriaEmpresa?.length === 7 && generalEmp.body.finanzas?.porCategoria?.length === 4 && septiembre?.empresa >= 1730.4 && septiembre?.obras > 0,
    generalEmp.body.finanzas,
  );
  const deshacer = await call('DELETE', `/gastos/importaciones/${impP.body.id}`, { token: A });
  check('deshacer importación borra sus 2 gastos', deshacer.status === 200 && deshacer.body.gastosEliminados === 2, deshacer.body);
  expectStatus('deshacer dos veces', await call('DELETE', `/gastos/importaciones/${impP.body.id}`, { token: A }), 409);
  expectStatus('USUARIO deshacer importación', await call('DELETE', `/gastos/importaciones/${impMixta.body.id}`, { token: U }), 403);
  check('deshecha queda en el historial', (await call('GET', `/gastos/importaciones?proyectoId=${P}`, { token: A })).body[0]?.deshechaEn != null);
  expectStatus('deshacer la importación mixta', await call('DELETE', `/gastos/importaciones/${impMixta.body.id}`, { token: A }), 200);
  check('el proyecto vuelve a su total anterior', (await call('GET', `/proyectos/${P}/gastos/resumen`, { token: A })).body.totalGastado === antesImp);
  expectStatus('DELETE gasto de la empresa', await call('DELETE', `/gastos/${gEmp.body.id}`, { token: A }), 204);

  seccion('Evidencias (multipart)');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const formFoto = () => {
    const f = new FormData();
    f.append('tipo', 'FOTO');
    f.append('titulo', 'Avance de muros');
    f.append('descripcion', 'Foto tomada por el residente');
    f.append('actividadId', String(ACT));
    f.append('archivo', new Blob([png], { type: 'image/png' }), 'avance.png');
    return f;
  };
  const evU = await call('POST', `/proyectos/${P}/evidencias`, { token: U, form: formFoto() });
  expectStatus('USUARIO asignado sube FOTO', evU, 201);
  check('evidencia con archivoUrl y descargaUrl', !!evU.body.archivoUrl && evU.body.descargaUrl === `/api/v1/evidencias/${evU.body.id}/archivo`, evU.body);

  const archivo = await fetch(`${API}/evidencias/${evU.body.id}/archivo`, { headers: { Authorization: `Bearer ${U}` } });
  const bytes = Buffer.from(await archivo.arrayBuffer());
  check('GET /evidencias/:id/archivo devuelve el mismo archivo', archivo.status === 200 && bytes.equals(png) && archivo.headers.get('content-type') === 'image/png');
  expectStatus('GET archivo sin token', await call('GET', `/evidencias/${evU.body.id}/archivo`), 401);

  const obs = await call('POST', `/proyectos/${P}/evidencias`, { token: A, json: { tipo: 'OBSERVACION', titulo: 'Observación sin archivo' } });
  expectStatus('ADMIN crea OBSERVACION sin archivo (JSON)', obs, 201);
  const sinArchivo = new FormData();
  sinArchivo.append('tipo', 'INFORME');
  sinArchivo.append('titulo', 'Informe sin archivo');
  expectStatus('INFORME sin archivo', await call('POST', `/proyectos/${P}/evidencias`, { token: U, form: sinArchivo }), 400);
  const exe = new FormData();
  exe.append('tipo', 'DOCUMENTO');
  exe.append('titulo', 'Archivo peligroso');
  exe.append('archivo', new Blob(['MZ'], { type: 'application/x-msdownload' }), 'virus.exe');
  expectStatus('tipo de archivo no permitido', await call('POST', `/proyectos/${P}/evidencias`, { token: U, form: exe }), 400);
  const invalida = formFoto();
  invalida.set('titulo', 'x');
  expectStatus('evidencia con título inválido', await call('POST', `/proyectos/${P}/evidencias`, { token: U, form: invalida }), 422);
  const lista = await call('GET', `/proyectos/${P}/evidencias`, { token: U });
  check('GET /proyectos/:id/evidencias: solo 2 evidencias (las fallidas no se guardaron)', lista.status === 200 && lista.body.length === 2, lista.body?.length);
  expectStatus('GET evidencias filtro tipo', await call('GET', `/proyectos/${P}/evidencias?tipo=FOTO`, { token: A }), 200);
  expectStatus('USUARIO DELETE evidencia', await call('DELETE', `/evidencias/${obs.body.id}`, { token: U }), 403);
  expectStatus('ADMIN DELETE evidencia', await call('DELETE', `/evidencias/${obs.body.id}`, { token: A }), 204);

  seccion('Planos (revisiones)');
  const pdf = Buffer.from('%PDF-1.4 demo');
  const formPlano = (codigo: string, conArchivo = true, nombre = 'plano.pdf') => {
    const f = new FormData();
    f.append('codigo', codigo);
    f.append('titulo', 'Planta de cimentación');
    f.append('especialidad', 'ESTRUCTURAS');
    if (conArchivo) f.append('archivo', new Blob([pdf], { type: 'application/octet-stream' }), nombre);
    return f;
  };
  const plano = await call('POST', `/proyectos/${P}/planos`, { token: U, form: formPlano('e-01') });
  expectStatus('USUARIO crea plano con archivo', plano, 201);
  const PL = plano.body.id as number;
  check('plano: código en mayúsculas, EN_REVISION, Rev 1', plano.body.codigo === 'E-01' && plano.body.estado === 'EN_REVISION' && plano.body.ultimaVersion?.revision === 1, plano.body);
  expectStatus('plano con código repetido', await call('POST', `/proyectos/${P}/planos`, { token: A, form: formPlano('E-01', false) }), 409);
  const borrador = await call('POST', `/proyectos/${P}/planos`, { token: A, form: formPlano('E-02', false) });
  check('plano sin archivo queda en BORRADOR', borrador.status === 201 && borrador.body.estado === 'BORRADOR', borrador.body);
  expectStatus('aprobar plano sin archivo', await call('PATCH', `/planos/${borrador.body.id}`, { token: A, json: { estado: 'APROBADO' } }), 409);
  expectStatus('formato de plano no permitido', await call('POST', `/proyectos/${P}/planos`, { token: U, form: formPlano('E-09', true, 'virus.exe') }), 400);
  expectStatus('USUARIO no puede aprobar', await call('PATCH', `/planos/${PL}`, { token: U, json: { estado: 'APROBADO' } }), 403);
  expectStatus('OBSERVADO sin observación', await call('PATCH', `/planos/${PL}`, { token: A, json: { estado: 'OBSERVADO' } }), 422);
  const observado = await call('PATCH', `/planos/${PL}`, { token: A, json: { estado: 'OBSERVADO', observacion: 'Falta detalle de zapata Z-2' } });
  check('ADMIN observa el plano', observado.status === 200 && observado.body.estado === 'OBSERVADO', observado.body);
  const fv = new FormData();
  fv.append('comentario', 'Se agregó detalle de Z-2');
  fv.append('archivo', new Blob([pdf], { type: 'application/pdf' }), 'E-01_revB.pdf');
  const v2 = await call('POST', `/planos/${PL}/versiones`, { token: U, form: fv });
  check('USUARIO sube Rev 2', v2.status === 201 && v2.body.revision === 2, v2.body);
  const detalle = await call('GET', `/planos/${PL}`, { token: U });
  check('plano vuelve a EN_REVISION con 2 versiones', detalle.body.estado === 'EN_REVISION' && detalle.body.versiones?.length === 2, detalle.body);
  const descarga = await fetch(`${API}${detalle.body.versiones[0].descargaUrl.replace('/api/v1', '')}`, { headers: { Authorization: `Bearer ${U}` } });
  check('descarga de versión con nombre CÓDIGO_RevX', descarga.status === 200 && /E-01_RevB\.pdf/.test(decodeURIComponent(descarga.headers.get('content-disposition') ?? '')), descarga.headers.get('content-disposition'));
  expectStatus('ADMIN aprueba', await call('PATCH', `/planos/${PL}`, { token: A, json: { estado: 'APROBADO' } }), 200);
  const listaPlanos = await call('GET', `/proyectos/${P}/planos?especialidad=ESTRUCTURAS`, { token: U });
  check('GET /proyectos/:id/planos filtra por especialidad', listaPlanos.status === 200 && listaPlanos.body.length === 2, listaPlanos.body);
  expectStatus('USUARIO DELETE plano', await call('DELETE', `/planos/${borrador.body.id}`, { token: U }), 403);
  expectStatus('ADMIN DELETE plano', await call('DELETE', `/planos/${borrador.body.id}`, { token: A }), 204);

  seccion('Notificaciones');
  await new Promise((r) => setTimeout(r, 600)); // los avisos se crean en segundo plano
  expectStatus('GET /notificaciones sin token', await call('GET', '/notificaciones'), 401);
  const notifA = await call('GET', '/notificaciones?limite=50', { token: A });
  const enRevisionA = notifA.body?.notificaciones?.filter((n: any) => n.tipo === 'PLANO_EN_REVISION' && n.enlace === `/proyectos/${P}/expediente/planos`) ?? [];
  check('la jefatura recibe los planos que pasan a revisión (Rev. A y B)', notifA.status === 200 && enRevisionA.length >= 2, notifA.body);
  const notifU = await call('GET', '/notificaciones?limite=50', { token: U });
  const tiposU = (notifU.body?.notificaciones ?? []).map((n: any) => n.tipo);
  check('quien subió el plano recibe la observación y la aprobación', tiposU.includes('PLANO_OBSERVADO') && tiposU.includes('PLANO_APROBADO'), tiposU);
  check('…y el aviso de acceso al proyecto', tiposU.includes('ACCESO_PROYECTO'), tiposU);
  check('nadie recibe aviso de su propia acción', !tiposU.includes('PLANO_EN_REVISION') && !(notifA.body?.notificaciones ?? []).some((n: any) => n.tipo === 'PLANO_APROBADO'), { tiposU });
  const contU = await call('GET', '/notificaciones/contador', { token: U });
  check('GET /notificaciones/contador', contU.status === 200 && contU.body.noLeidas === notifU.body.noLeidas && contU.body.noLeidas > 0, contU.body);
  const idU = notifU.body.notificaciones[0].id;
  expectStatus('marcar notificación ajena', await call('POST', `/notificaciones/${idU}/leer`, { token: A }), 404);
  expectStatus('POST /notificaciones/:id/leer', await call('POST', `/notificaciones/${idU}/leer`, { token: U }), 204);
  const contU2 = await call('GET', '/notificaciones/contador', { token: U });
  check('el contador baja al leer', contU2.body.noLeidas === contU.body.noLeidas - 1, contU2.body);
  const todas = await call('POST', '/notificaciones/leer-todas', { token: U });
  check('POST /notificaciones/leer-todas', todas.status === 200 && todas.body.marcadas === contU2.body.noLeidas, todas.body);
  const soloNo = await call('GET', '/notificaciones?soloNoLeidas=true', { token: U });
  check('soloNoLeidas queda vacío', soloNo.status === 200 && soloNo.body.notificaciones.length === 0 && soloNo.body.noLeidas === 0, soloNo.body);
  const audLeer = await call('GET', '/auditoria?modulo=notificaciones', { token: A });
  check('marcar como leída no llena la auditoría', audLeer.status === 200 && (audLeer.body.registros ?? audLeer.body.items ?? []).filter((r: any) => r.resultado === 'EXITO').length === 0, audLeer.body);

  seccion('Presupuestos');
  const pres = await call('POST', `/proyectos/${P}/presupuestos`, { token: U, json: { nombre: 'Presupuesto de obra' } });
  expectStatus('USUARIO crea presupuesto', pres, 201);
  const PR = pres.body.id as number;
  check('porcentajes por defecto GG 10 / U 5 / IGV 18', pres.body.gastosGeneralesPct === 10 && pres.body.utilidadPct === 5 && pres.body.igvPct === 18, pres.body);
  const partidas = [
    { item: '01', descripcion: 'OBRAS PROVISIONALES', esTitulo: true },
    { item: '01.01', descripcion: 'Cartel de obra', unidad: 'und', metrado: 1, precioUnitario: 1000 },
    { item: '02', descripcion: 'CONCRETO', esTitulo: true },
    { item: '02.01', descripcion: 'Concreto fc 210', unidad: 'm3', metrado: 10, precioUnitario: 400 },
  ];
  const guardado = await call('PUT', `/presupuestos/${PR}/partidas`, { token: U, json: { partidas } });
  expectStatus('PUT /presupuestos/:id/partidas', guardado, 200);
  const t = guardado.body.totales;
  // CD 5000 · GG 500 · U 250 · Subtotal 5750 · IGV 1035 · Total 6785
  check('totales: CD 5000, GG 500, U 250, IGV 1035, total 6785', t?.costoDirecto === 5000 && t.gastosGenerales === 500 && t.utilidad === 250 && t.igv === 1035 && t.total === 6785, t);
  check('título 02 suma sus partidas (4000)', guardado.body.partidas?.find((x: any) => x.item === '02')?.parcial === 4000, guardado.body.partidas);
  expectStatus('partida sin metrado', await call('PUT', `/presupuestos/${PR}/partidas`, { token: U, json: { partidas: [{ item: '01', descripcion: 'X' }] } }), 422);
  expectStatus('ítem repetido', await call('PUT', `/presupuestos/${PR}/partidas`, { token: U, json: { partidas: [partidas[1], partidas[1]] } }), 400);
  expectStatus('USUARIO envía a revisión', await call('PUT', `/presupuestos/${PR}`, { token: U, json: { estado: 'EN_REVISION' } }), 200);
  expectStatus('USUARIO no puede aprobar', await call('PUT', `/presupuestos/${PR}`, { token: U, json: { estado: 'APROBADO' } }), 403);
  expectStatus('ADMIN aprueba', await call('PUT', `/presupuestos/${PR}`, { token: A, json: { estado: 'APROBADO' } }), 200);
  expectStatus('aprobado no se puede editar', await call('PUT', `/presupuestos/${PR}/partidas`, { token: A, json: { partidas } }), 409);
  const v2p = await call('POST', `/presupuestos/${PR}/duplicar`, { token: U });
  check('duplicar crea versión 2 en BORRADOR con las mismas partidas', v2p.status === 201 && v2p.body.version === 2 && v2p.body.estado === 'BORRADOR' && v2p.body.totales?.total === 6785, v2p.body);
  const listaP = await call('GET', `/proyectos/${P}/presupuestos`, { token: U });
  check('GET /proyectos/:id/presupuestos lista 2 versiones con totales', listaP.status === 200 && listaP.body.length === 2 && listaP.body.every((x: any) => x.totales && !x.partidas), listaP.body);
  expectStatus('USUARIO DELETE presupuesto', await call('DELETE', `/presupuestos/${v2p.body.id}`, { token: U }), 403);
  expectStatus('ADMIN DELETE presupuesto', await call('DELETE', `/presupuestos/${v2p.body.id}`, { token: A }), 204);

  seccion('Entregables');
  const plantilla = await call('POST', `/proyectos/${P}/entregables/plantilla`, { token: A });
  check('plantilla agrega 14 entregables', plantilla.status === 201 && plantilla.body.agregados === 14, plantilla.body);
  const otraVez = await call('POST', `/proyectos/${P}/entregables/plantilla`, { token: A });
  check('plantilla no duplica', otraVez.body.agregados === 0, otraVez.body);
  const ent = await call('POST', `/proyectos/${P}/entregables`, { token: A, json: { nombre: 'Estudio de impacto vial', fechaLimite: '2026-01-10' } });
  expectStatus('POST /proyectos/:id/entregables', ent, 201);
  check('entregable con fecha pasada figura como vencido', ent.body.vencido === true, ent.body);
  const aprobado = await call('PATCH', `/entregables/${ent.body.id}`, { token: A, json: { estado: 'APROBADO' } });
  check('al aprobar registra fecha de entrega y deja de estar vencido', aprobado.status === 200 && !!aprobado.body.fechaEntrega && aprobado.body.vencido === false, aprobado.body);
  expectStatus('USUARIO PATCH entregable', await call('PATCH', `/entregables/${ent.body.id}`, { token: U, json: { estado: 'BORRADOR' } }), 403);
  const listaE = await call('GET', `/proyectos/${P}/entregables`, { token: U });
  check('USUARIO ve los 15 entregables', listaE.status === 200 && listaE.body.length === 15, listaE.body?.length);
  expectStatus('DELETE /entregables/:id', await call('DELETE', `/entregables/${ent.body.id}`, { token: A }), 204);

  seccion('Dashboard');
  const dash = await call('GET', `/proyectos/${P}/dashboard`, { token: U });
  expectStatus('GET /proyectos/:id/dashboard', dash, 200);
  check('dashboard: avance 100, gasto 13000, 1 foto', dash.body.avance?.avanceGeneral === 100 && dash.body.finanzas?.totalGastado === 13000 && dash.body.evidencias?.porTipo?.FOTO === 1, dash.body);
  check('dashboard: plano aprobado, 14 entregables, 1 presupuesto', dash.body.planos?.total === 1 && dash.body.planos?.porEstado?.APROBADO === 1 && dash.body.entregables?.total === 14 && dash.body.presupuestos?.length === 1, { planos: dash.body.planos, entregables: dash.body.entregables });
  const general = await call('GET', '/dashboard/general?meses=6', { token: A });
  expectStatus('GET /dashboard/general', general, 200);
  check('dashboard general incluye cobranzas', typeof general.body?.cobranzas?.cobrado === 'number' && typeof general.body?.cobranzas?.fianzasPorVencer === 'number', general.body?.cobranzas);
  check('dashboard general: serie de 6 meses e incluye el proyecto', general.body.finanzas?.porMes?.length === 6 && general.body.resumenProyectos?.some((p: any) => p.id === P));
  check('dashboard general: planos por revisar y entregables vencidos', Array.isArray(general.body.planosPorRevisar) && Array.isArray(general.body.entregablesVencidos));
  expectStatus('USUARIO GET /dashboard/general', await call('GET', '/dashboard/general', { token: U }), 403);

  seccion('Web pública: servicios');
  const pub = await call('GET', '/servicios');
  expectStatus('GET /servicios sin token (público)', pub, 200);
  check('servicios públicos ordenados y sin ruta interna de la foto', Array.isArray(pub.body) && pub.body.every((s: any, i: number, a: any[]) => s.activo && !('foto' in s) && (i === 0 || a[i - 1].orden <= s.orden)), pub.body);
  expectStatus('GET /servicios/todos sin token', await call('GET', '/servicios/todos'), 401);
  expectStatus('USUARIO GET /servicios/todos', await call('GET', '/servicios/todos', { token: U }), 403);
  expectStatus('USUARIO POST /servicios', await call('POST', '/servicios', { token: U, json: { nombre: 'X', descripcion: 'X' } }), 403);
  expectStatus('POST /servicios inválido', await call('POST', '/servicios', { token: A, json: { nombre: 'ab', descripcion: 'corta', slug: 'No Valido' } }), 422);
  const slugE2E = `e2e-${sufijo}`;
  const serv = await call('POST', '/servicios', { token: A, json: { nombre: 'Servicio E2E', descripcion: 'Servicio creado por la prueba e2e', slug: slugE2E, icono: 'lupa', items: ['Uno', 'Dos'] } });
  expectStatus('POST /servicios', serv, 201);
  const SV = serv.body.id as number;
  expectStatus('POST /servicios slug duplicado', await call('POST', '/servicios', { token: A, json: { nombre: 'Otro E2E', descripcion: 'Servicio con slug repetido', slug: slugE2E } }), 409);
  const servEd = await call('PUT', `/servicios/${SV}`, { token: A, json: { orden: 999 } });
  check('PUT /servicios/:id parcial conserva los puntos', servEd.status === 200 && servEd.body.orden === 999 && servEd.body.items?.length === 2, servEd.body);
  const formServ = (tipo: string, nombre: string, datos: BlobPart = png) => {
    const f = new FormData();
    f.append('archivo', new Blob([datos], { type: tipo }), nombre);
    return f;
  };
  expectStatus('USUARIO POST /servicios/:id/foto', await call('POST', `/servicios/${SV}/foto`, { token: U, form: formServ('image/png', 'f.png') }), 403);
  expectStatus('POST /servicios/:id/foto tipo no permitido', await call('POST', `/servicios/${SV}/foto`, { token: A, form: formServ('application/pdf', 'f.pdf') }), 400);
  const conFoto = await call('POST', `/servicios/${SV}/foto`, { token: A, form: formServ('image/png', 'f.png') });
  expectStatus('POST /servicios/:id/foto', conFoto, 200);
  const fotoPub = await fetch(`${API}${conFoto.body.fotoUrl}`);
  check('foto pública visible sin token', fotoPub.status === 200 && fotoPub.headers.get('content-type') === 'image/png', fotoPub.status);
  check('DELETE /servicios/:id/foto', (await call('DELETE', `/servicios/${SV}/foto`, { token: A })).body?.fotoUrl === null);
  expectStatus('DELETE /servicios/:id (ocultar)', await call('DELETE', `/servicios/${SV}`, { token: A }), 204);
  check('servicio oculto no aparece en la web', !(await call('GET', '/servicios')).body.some((s: any) => s.id === SV));
  expectStatus('foto de servicio oculto', await call('GET', `/servicios/${SV}/foto`), 404);

  seccion('Web pública: contacto');
  expectStatus('POST /contacto inválido', await call('POST', '/contacto', { json: { nombre: 'A', correo: 'malo', mensaje: 'corto' } }), 422);
  const marca = `E2E-${sufijo}`;
  expectStatus('POST /contacto (público)', await call('POST', '/contacto', { json: { nombre: 'Visitante E2E', correo: 'visitante@ejemplo.com', tipo: 'CONSULTA_TECNICA', mensaje: `Consulta de prueba ${marca}` } }), 201);
  expectStatus('GET /contacto sin token', await call('GET', '/contacto'), 401);
  expectStatus('USUARIO GET /contacto', await call('GET', '/contacto', { token: U }), 403);
  const msgs = await call('GET', `/contacto?q=${marca}`, { token: A });
  check('ADMIN ve el mensaje guardado', msgs.status === 200 && msgs.body.length === 1 && msgs.body[0].tipo === 'CONSULTA_TECNICA' && !msgs.body[0].leido, msgs.body);
  const leido = await call('PATCH', `/contacto/${msgs.body[0]?.id}/leido`, { token: A, json: { leido: true } });
  check('PATCH /contacto/:id/leido', leido.status === 200 && leido.body.leido === true, leido.body);
  expectStatus('USUARIO PATCH /contacto/:id/leido', await call('PATCH', `/contacto/${msgs.body[0]?.id}/leido`, { token: U, json: { leido: false } }), 403);
  const MSG = msgs.body[0]?.id;
  check('mensaje nuevo queda por atender', msgs.body[0]?.estado === 'NUEVO' && msgs.body[0]?.nota === null, msgs.body[0]);
  expectStatus('PATCH /contacto/:id sin campos', await call('PATCH', `/contacto/${MSG}`, { token: A, json: {} }), 422);
  expectStatus('PATCH /contacto/:id estado inválido', await call('PATCH', `/contacto/${MSG}`, { token: A, json: { estado: 'BORRADO' } }), 422);
  expectStatus('USUARIO PATCH /contacto/:id', await call('PATCH', `/contacto/${MSG}`, { token: U, json: { estado: 'ARCHIVADO' } }), 403);
  const resp = await call('PATCH', `/contacto/${MSG}`, { token: A, json: { estado: 'RESPONDIDO', nota: '  Cotización enviada  ' } });
  check('PATCH /contacto/:id respondido + nota', resp.status === 200 && resp.body.estado === 'RESPONDIDO' && !!resp.body.respondidoEn && resp.body.nota === 'Cotización enviada', resp.body);
  const pend = await call('GET', `/contacto?q=${marca}&estado=PENDIENTES`, { token: A });
  check('PENDIENTES incluye respondidos', pend.status === 200 && pend.body.length === 1, pend.body);
  const arch = await call('PATCH', `/contacto/${MSG}`, { token: A, json: { estado: 'ARCHIVADO' } });
  check('archivar conserva la fecha de respuesta', arch.status === 200 && arch.body.estado === 'ARCHIVADO' && arch.body.respondidoEn === resp.body.respondidoEn, arch.body);
  const pend2 = await call('GET', `/contacto?q=${marca}&estado=PENDIENTES`, { token: A });
  check('PENDIENTES excluye archivados', pend2.status === 200 && pend2.body.length === 0, pend2.body);
  const sinNota = await call('PATCH', `/contacto/${MSG}`, { token: A, json: { nota: '' } });
  check('nota vacía la borra', sinNota.status === 200 && sinNota.body.nota === null, sinNota.body);
  const nuevo = await call('PATCH', `/contacto/${MSG}`, { token: A, json: { estado: 'NUEVO' } });
  check('volver a NUEVO limpia la respuesta', nuevo.status === 200 && nuevo.body.respondidoEn === null, nuevo.body);
  expectStatus('USUARIO DELETE /contacto/:id', await call('DELETE', `/contacto/${MSG}`, { token: U }), 403);
  expectStatus('DELETE /contacto/:id', await call('DELETE', `/contacto/${MSG}`, { token: A }), 204);
  expectStatus('DELETE /contacto/:id inexistente', await call('DELETE', `/contacto/${MSG}`, { token: A }), 404);

  seccion('Web pública: datos de la empresa y proyectos realizados');
  const web0 = await call('GET', '/web');
  check('GET /web público con datos y proyectos', web0.status === 200 && typeof web0.body.datos === 'object' && Array.isArray(web0.body.proyectos), web0.body);
  expectStatus('GET /sitio sin token', await call('GET', '/sitio'), 401);
  expectStatus('USUARIO GET /sitio', await call('GET', '/sitio', { token: U }), 403);
  const sitioAntes = await call('GET', '/sitio', { token: A });
  check('GET /sitio devuelve las 8 claves', sitioAntes.status === 200 && sitioAntes.body.length === 8, sitioAntes.body);
  const original = (clave: string) => sitioAntes.body.find((d: any) => d.clave === clave);
  expectStatus('PUT /sitio clave desconocida', await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'clave', valor: 'x', publicado: false }] } }), 422);
  expectStatus('PUT /sitio WhatsApp con formato inválido', await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'whatsapp', valor: '979660255', publicado: false }] } }), 422);
  expectStatus('PUT /sitio publicar un dato vacío', await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'horario', valor: '', publicado: true }] } }), 422);
  expectStatus('USUARIO PUT /sitio', await call('PUT', '/sitio', { token: U, json: { datos: [{ clave: 'horario', valor: 'x', publicado: false }] } }), 403);
  const horarioE2E = `Horario E2E ${sufijo}`;
  expectStatus('PUT /sitio guardar oculto', await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'horario', valor: horarioE2E, publicado: false }] } }), 200);
  check('dato oculto NO sale en /web', (await call('GET', '/web')).body.datos.horario !== horarioE2E);
  expectStatus('PUT /sitio publicar', await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'horario', valor: horarioE2E, publicado: true }] } }), 200);
  check('dato publicado sale en /web', (await call('GET', '/web')).body.datos.horario === horarioE2E);
  // Se restaura el horario como estaba
  await call('PUT', '/sitio', { token: A, json: { datos: [{ clave: 'horario', valor: original('horario').valor, publicado: original('horario').publicado }] } });

  expectStatus('GET /portafolio sin token', await call('GET', '/portafolio'), 401);
  expectStatus('USUARIO POST /portafolio', await call('POST', '/portafolio', { token: U, json: { titulo: 'Proyecto de usuario' } }), 403);
  expectStatus('POST /portafolio inválido', await call('POST', '/portafolio', { token: A, json: { titulo: 'abc', anio: 1990 } }), 422);
  const pw = await call('POST', '/portafolio', { token: A, json: { titulo: `Proyecto realizado E2E ${sufijo}`, cliente: 'Cliente E2E', anio: 2025, servicio: 'Expediente técnico' } });
  expectStatus('POST /portafolio', pw, 201);
  const PW = pw.body.id as number;
  const fotoPw = new FormData();
  fotoPw.append('archivo', new Blob([png], { type: 'image/png' }), 'pw.png');
  const pwFoto = await call('POST', `/portafolio/${PW}/foto`, { token: A, form: fotoPw });
  expectStatus('POST /portafolio/:id/foto', pwFoto, 200);
  check('foto del proyecto realizado pública', (await fetch(`${API}${pwFoto.body.fotoUrl}`)).status === 200);
  check('proyecto realizado sale en /web sin ruta interna', (await call('GET', '/web')).body.proyectos.some((p: any) => p.id === PW && !('foto' in p)));
  expectStatus('DELETE /portafolio/:id/foto', await call('DELETE', `/portafolio/${PW}/foto`, { token: A }), 200);
  expectStatus('DELETE /portafolio/:id (ocultar)', await call('DELETE', `/portafolio/${PW}`, { token: A }), 204);
  check('proyecto oculto no sale en /web', !(await call('GET', '/web')).body.proyectos.some((p: any) => p.id === PW));
  const pwVias = await call('POST', '/portafolio', {
    token: A,
    json: { titulo: 'Vías', rubro: 'VIALES', detalle: 'Pistas y veredas\nPavimentos' },
  });
  check('POST /portafolio acepta título «Vías» y detalle', pwVias.status === 201 && pwVias.body.titulo === 'Vías' && pwVias.body.detalle === 'Pistas y veredas\nPavimentos', pwVias.body);
  if (pwVias.body?.id) expectStatus('DELETE /portafolio/:id (ocultar Vías)', await call('DELETE', `/portafolio/${pwVias.body.id}`, { token: A }), 204);

  seccion('Mis webs (varias webs)');
  expectStatus('GET /sitios sin token', await call('GET', '/sitios'), 401);
  expectStatus('USUARIO GET /sitios', await call('GET', '/sitios', { token: U }), 403);
  expectStatus('USUARIO POST /sitios', await call('POST', '/sitios', { token: U, json: { slug: `u-${sufijo}`, nombre: 'Web usuario' } }), 403);

  const sitios0 = await call('GET', '/sitios', { token: A });
  expectStatus('GET /sitios (admin)', sitios0, 200);
  const principales = Array.isArray(sitios0.body) ? sitios0.body.filter((s: any) => s.principal) : [];
  check('GET /sitios tiene exactamente una web principal', principales.length === 1, sitios0.body);
  const principalId = principales[0]?.id as number;

  expectStatus('POST /sitios inválido', await call('POST', '/sitios', { token: A, json: { slug: 'No Valido', nombre: 'Web inválida', url: 'ftp://x' } }), 422);
  const slugSitio = `e2e-${sufijo}`;
  const sitioNuevo = await call('POST', '/sitios', {
    token: A,
    json: { slug: slugSitio, nombre: `Web E2E ${sufijo}`, url: `https://e2e-${sufijo}.example.pe` },
  });
  expectStatus('POST /sitios', sitioNuevo, 201);
  const S2 = sitioNuevo.body.id as number;
  const hS2 = { 'X-Sitio': String(S2) };
  expectStatus('POST /sitios slug duplicado', await call('POST', '/sitios', { token: A, json: { slug: slugSitio, nombre: 'Web duplicada' } }), 409);

  expectStatus('PUT /sitios/:principalId pausar la principal', await call('PUT', `/sitios/${principalId}`, { token: A, json: { activo: false } }), 400);
  expectStatus('PUT /sitios/999999 inexistente', await call('PUT', '/sitios/999999', { token: A, json: { nombre: 'Nadie' } }), 404);
  expectStatus('PUT /sitios/:id vacío', await call('PUT', `/sitios/${S2}`, { token: A, json: {} }), 422);
  const sitioEdit = await call('PUT', `/sitios/${S2}`, { token: A, json: { nombre: 'Web E2E editada' } });
  expectStatus('PUT /sitios/:id renombrar', sitioEdit, 200);
  check('nombre de la web actualizado', sitioEdit.body?.nombre === 'Web E2E editada', sitioEdit.body);

  // Aislamiento de servicios
  const slugServWeb = `e2e-web-${sufijo}`;
  const servS2 = await call('POST', '/servicios', {
    token: A,
    headers: hS2,
    json: { nombre: 'Servicio web E2E', descripcion: 'Servicio aislado en segunda web E2E', slug: slugServWeb },
  });
  expectStatus('POST /servicios en segunda web (X-Sitio)', servS2, 201);
  const SV2 = servS2.body.id as number;
  const todosS2 = await call('GET', '/servicios/todos', { token: A, headers: hS2 });
  check('GET /servicios/todos con X-Sitio incluye el servicio de S2', todosS2.status === 200 && todosS2.body.some((s: any) => s.id === SV2), todosS2.body);
  const todosPrin = await call('GET', '/servicios/todos', { token: A });
  check('GET /servicios/todos sin cabecera (principal) NO incluye el servicio de S2', todosPrin.status === 200 && !todosPrin.body.some((s: any) => s.id === SV2), todosPrin.body);
  const pubS2 = await call('GET', `/servicios?sitio=${slugSitio}`);
  check('GET /servicios?sitio=<slug S2> público incluye el servicio de S2', pubS2.status === 200 && pubS2.body.some((s: any) => s.id === SV2), pubS2.body);
  const pubPrin = await call('GET', '/servicios');
  check('GET /servicios público (principal) NO incluye el servicio de S2', pubPrin.status === 200 && !pubPrin.body.some((s: any) => s.id === SV2), pubPrin.body);
  const servMismoSlug = await call('POST', '/servicios', {
    token: A,
    json: { nombre: 'Servicio principal mismo slug', descripcion: 'Mismo slug permitido en otra web', slug: slugServWeb },
  });
  expectStatus('POST /servicios en principal con el mismo slug de S2', servMismoSlug, 201);
  expectStatus('DELETE /servicios/:id limpieza servicio principal', await call('DELETE', `/servicios/${servMismoSlug.body.id}`, { token: A }), 204);

  // Aislamiento de portafolio
  const pwS2 = await call('POST', '/portafolio', {
    token: A,
    headers: hS2,
    json: { titulo: `Proyecto web E2E ${sufijo}`, anio: 2025 },
  });
  expectStatus('POST /portafolio en segunda web (X-Sitio)', pwS2, 201);
  check('el RNP solo sale en la web principal', !('rnp' in (await call('GET', `/web?sitio=${slugSitio}`)).body));
  const PW2 = pwS2.body.id as number;
  const portPrin = await call('GET', '/portafolio', { token: A });
  check('GET /portafolio sin cabecera NO incluye el proyecto de S2', portPrin.status === 200 && !portPrin.body.some((p: any) => p.id === PW2), portPrin.body);
  const portS2 = await call('GET', '/portafolio', { token: A, headers: hS2 });
  check('GET /portafolio con X-Sitio S2 SÍ incluye el proyecto de S2', portS2.status === 200 && portS2.body.some((p: any) => p.id === PW2), portS2.body);

  // Datos de contacto y cabecera X-Sitio inexistente
  const datosS2 = await call('GET', '/sitio', { token: A, headers: hS2 });
  check('GET /sitio con X-Sitio S2: datos propios, vacíos y ocultos (no hereda los de la principal)', datosS2.status === 200 && Array.isArray(datosS2.body) && datosS2.body.length > 0 && datosS2.body.every((d: any) => d.valor === '' && d.publicado === false), datosS2.body);
  expectStatus('GET /servicios/todos con X-Sitio inexistente', await call('GET', '/servicios/todos', { token: A, headers: { 'X-Sitio': '999999' } }), 404);
  // El rol se comprueba antes que la web: un USUARIO recibe 403 (no 404) con X-Sitio inválido
  expectStatus('USUARIO GET /servicios/todos con X-Sitio inexistente', await call('GET', '/servicios/todos', { token: U, headers: { 'X-Sitio': '999999' } }), 403);
  expectStatus('USUARIO GET /servicios/todos con X-Sitio no numérico', await call('GET', '/servicios/todos', { token: U, headers: { 'X-Sitio': 'abc' } }), 403);
  expectStatus('USUARIO GET /portafolio con X-Sitio inexistente', await call('GET', '/portafolio', { token: U, headers: { 'X-Sitio': '999999' } }), 403);
  expectStatus('USUARIO POST /portafolio con X-Sitio inexistente', await call('POST', '/portafolio', { token: U, headers: { 'X-Sitio': '999999' }, json: { titulo: 'Proyecto de usuario', anio: 2025 } }), 403);
  expectStatus('USUARIO POST /servicios con X-Sitio inexistente', await call('POST', '/servicios', { token: U, headers: { 'X-Sitio': '999999' }, json: { nombre: 'Servicio de usuario', descripcion: 'No debería poder crearlo', slug: `u-serv-${sufijo}` } }), 403);
  expectStatus('ADMIN GET /portafolio con X-Sitio inexistente (sigue 404)', await call('GET', '/portafolio', { token: A, headers: { 'X-Sitio': '999999' } }), 404);
  expectStatus('ADMIN GET /servicios/todos con X-Sitio no numérico (sigue 404)', await call('GET', '/servicios/todos', { token: A, headers: { 'X-Sitio': 'abc' } }), 404);

  // Web pública por slug
  expectStatus('GET /web?sitio=<slug S2>', await call('GET', `/web?sitio=${slugSitio}`), 200);
  expectStatus('GET /web?sitio=no-existe-xyz', await call('GET', '/web?sitio=no-existe-xyz'), 404);

  // Contacto filtrado por web (respetando el límite anti-spam: máximo 2 POST /contacto en esta sección)
  const marcaS2 = `E2E-WEB-${sufijo}`;
  expectStatus(
    'POST /contacto?sitio=<slug S2> (público)',
    await call('POST', `/contacto?sitio=${slugSitio}`, {
      json: { nombre: 'Visitante E2E', correo: 'visitante@ejemplo.com', tipo: 'CONSULTA_TECNICA', mensaje: `Consulta de prueba ${marcaS2}` },
    }),
    201,
  );
  const msgsS2 = await call('GET', `/contacto?q=${marcaS2}&sitioId=${S2}`, { token: A });
  check('GET /contacto?sitioId=S2 trae el mensaje con sitio.id === S2', msgsS2.status === 200 && msgsS2.body.length === 1 && msgsS2.body[0]?.sitio?.id === S2, msgsS2.body);
  const msgsPrin = await call('GET', `/contacto?q=${marcaS2}&sitioId=${principalId}`, { token: A });
  check('GET /contacto?sitioId=principal NO trae el mensaje de S2', msgsPrin.status === 200 && msgsPrin.body.length === 0, msgsPrin.body);
  const msgS2Id = msgsS2.body[0]?.id as number;
  expectStatus('DELETE /contacto/:id mensaje de S2', await call('DELETE', `/contacto/${msgS2Id}`, { token: A }), 204);

  // Resumen de S2 en GET /sitios
  const sitiosConDatos = await call('GET', '/sitios', { token: A });
  const resumenS2 = sitiosConDatos.body?.find((s: any) => s.id === S2)?.resumen;
  check('GET /sitios resumen de S2 tiene servicios >= 1 y proyectos >= 1', sitiosConDatos.status === 200 && resumenS2?.servicios >= 1 && resumenS2?.proyectos >= 1, resumenS2);

  // Limpieza: desactivar servicio y ocultar proyecto de S2, y pausar la web.
  // No existe borrado de webs: la web de prueba queda pausada a propósito para no dejarla visible al público.
  expectStatus('DELETE /servicios/:id de S2 (ocultar)', await call('DELETE', `/servicios/${SV2}`, { token: A, headers: hS2 }), 204);
  expectStatus('DELETE /portafolio/:id de S2 (ocultar)', await call('DELETE', `/portafolio/${PW2}`, { token: A, headers: hS2 }), 204);
  const pausada = await call('PUT', `/sitios/${S2}`, { token: A, json: { activo: false } });
  expectStatus('PUT /sitios/:id pausar web S2', pausada, 200);
  expectStatus('GET /web?sitio=<slug S2> con web pausada', await call('GET', `/web?sitio=${slugSitio}`), 404);
  expectStatus(
    'POST /contacto?sitio=<slug S2> con web pausada',
    await call('POST', `/contacto?sitio=${slugSitio}`, {
      json: { nombre: 'Visitante E2E', correo: 'visitante@ejemplo.com', tipo: 'CONSULTA_TECNICA', mensaje: `Mensaje a web pausada ${marcaS2}` },
    }),
    404,
  );
  expectStatus('GET /servicios/todos con X-Sitio de web pausada (sigue editable en intranet)', await call('GET', '/servicios/todos', { token: A, headers: hS2 }), 200);

  seccion('Etapas');
  expectStatus('USUARIO no inicia etapas', await call('POST', `/proyectos/${P}/etapas`, { token: U, json: { tipo: 'EXPEDIENTE_TECNICO' } }), 403);
  const et1 = await call('POST', `/proyectos/${P}/etapas`, { token: A, json: { tipo: 'EXPEDIENTE_TECNICO' } });
  expectStatus('iniciar primera etapa (cualquiera)', et1, 201);
  const E1 = et1.body.id as number;
  check('nace en elaboración', et1.body.estado === 'EN_ELABORACION');
  // Equipo de la etapa: varias personas; quien no tenía acceso al proyecto lo recibe
  check('etapa sin equipo al iniciarla sin elegir', Array.isArray(et1.body.encargados) && et1.body.encargados.length === 0, et1.body);
  const otro = await call('POST', '/usuarios', { token: A, json: { nombre: 'Ingeniera E2E', email: `equipo.${sufijo}@gmail.com`, password: 'Clave12345' } });
  const conEquipo = await call('PATCH', `/etapas/${E1}`, { token: A, json: { encargadosIds: [usuarioId, otro.body.id] } });
  check('equipo de dos personas', conEquipo.status === 200 && conEquipo.body.encargados.length === 2, conEquipo.body);
  const accesosEquipo = await call('GET', `/proyectos/${P}/usuarios`, { token: A });
  check('quien no tenía acceso al proyecto lo recibe', accesosEquipo.status === 200 && accesosEquipo.body.some((u: any) => (u.usuarioId ?? u.id ?? u.usuario?.id) === otro.body.id), accesosEquipo.body);
  expectStatus('persona inexistente en el equipo', await call('PATCH', `/etapas/${E1}`, { token: A, json: { encargadosIds: [99999999] } }), 400);
  expectStatus('USUARIO no cambia el equipo', await call('PATCH', `/etapas/${E1}`, { token: U, json: { encargadosIds: [] } }), 403);
  const uno = await call('PATCH', `/etapas/${E1}`, { token: A, json: { encargadosIds: [usuarioId] } });
  check('quitar a alguien del equipo', uno.status === 200 && uno.body.encargados.length === 1 && uno.body.encargados[0].id === usuarioId, uno.body);
  // Quien tiene acceso al proyecto pero no está en el equipo no puede enviar la etapa
  const loginOtro = await call('POST', '/auth/login', { json: { email: `equipo.${sufijo}@gmail.com`, password: 'Clave12345' } });
  expectStatus('fuera del equipo no envía a revisión', await call('POST', `/etapas/${E1}/enviar`, { token: loginOtro.body.token }), 403);
  await call('DELETE', `/usuarios/${otro.body.id}`, { token: A });
  expectStatus('no se repite la misma etapa', await call('POST', `/proyectos/${P}/etapas`, { token: A, json: { tipo: 'EXPEDIENTE_TECNICO' } }), 409);
  expectStatus('no se vuelve a una etapa anterior', await call('POST', `/proyectos/${P}/etapas`, { token: A, json: { tipo: 'PREINVERSION' } }), 409);
  const sinAprobar = await call('POST', `/proyectos/${P}/etapas`, { token: A, json: { tipo: 'SUPERVISION' } });
  check('no se inicia la siguiente sin aprobar la anterior -> 409', sinAprobar.status === 409 && /aprobarse/.test(sinAprobar.body.message), sinAprobar.body);
  expectStatus('USUARIO ve las etapas de su proyecto', await call('GET', `/proyectos/${P}/etapas`, { token: U }), 200);
  expectStatus('USUARIO no aprueba', await call('POST', `/etapas/${E1}/aprobar`, { token: U }), 403);
  expectStatus('responsable envía a revisión', await call('POST', `/etapas/${E1}/enviar`, { token: U }), 200);
  expectStatus('no se envía dos veces', await call('POST', `/etapas/${E1}/enviar`, { token: U }), 409);
  expectStatus('observar sin comentario', await call('POST', `/etapas/${E1}/observar`, { token: A, json: { observacion: '' } }), 422);
  const obsEtapa = await call('POST', `/etapas/${E1}/observar`, { token: A, json: { observacion: 'Falta el plano de cortes' } });
  check('jefatura observa con comentario', obsEtapa.status === 200 && obsEtapa.body.estado === 'OBSERVADO' && obsEtapa.body.observacion === 'Falta el plano de cortes' && obsEtapa.body.observadoPor?.id, obsEtapa.body);
  expectStatus('responsable corrige y reenvía', await call('POST', `/etapas/${E1}/enviar`, { token: U }), 200);
  await new Promise((r) => setTimeout(r, 400));
  const avisoObs = (await call('GET', '/notificaciones?soloNoLeidas=true', { token: U })).body?.notificaciones ?? [];
  check('el equipo recibe la etapa observada con el comentario', avisoObs.some((n: any) => n.tipo === 'ETAPA_OBSERVADA' && /plano de cortes/.test(n.mensaje ?? '')), avisoObs);
  const avisoEnv = (await call('GET', '/notificaciones?soloNoLeidas=true', { token: A })).body?.notificaciones ?? [];
  check('la jefatura recibe la etapa enviada a revisión', avisoEnv.some((n: any) => n.tipo === 'ETAPA_EN_REVISION'), avisoEnv);

  seccion('Documentos');
  const archivoDoc = (nombre: string, contenido: Buffer | string, categoria = 'MEMORIA') => {
    const f = new FormData();
    f.append('categoria', categoria);
    f.append('descripcion', 'Documento de prueba');
    f.append('archivo', new Blob([typeof contenido === 'string' ? contenido : new Uint8Array(contenido)]), nombre);
    return f;
  };
  const pdfDoc = Buffer.from('%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF');
  const rutaDocs = `/proyectos/${P}/etapas/${E1}/documentos`;
  expectStatus('formato no permitido (.exe)', await call('POST', rutaDocs, { token: U, form: archivoDoc('virus.exe', 'MZ') }), 400);
  expectStatus('PDF falso (texto renombrado)', await call('POST', rutaDocs, { token: U, form: archivoDoc('falso.pdf', 'no soy un pdfDoc') }), 400);
  expectStatus('categoría inválida', await call('POST', rutaDocs, { token: U, form: archivoDoc('memoria.pdf', pdfDoc, 'OTRA') }), 422);
  const docU = await call('POST', rutaDocs, { token: U, form: archivoDoc('memoria.pdf', pdfDoc) });
  expectStatus('USUARIO sube un PDF', docU, 201);
  check('guarda quién lo subió y sin ruta interna', docU.body.usuario?.id === usuarioId && !('ruta' in docU.body) && docU.body.descargaUrl, docU.body);
  const docA = await call('POST', rutaDocs, { token: A, form: archivoDoc('plano.dwg', Buffer.from('AC1032' + '\0'.repeat(20)), 'PLANOS') });
  expectStatus('jefatura sube un DWG', docA, 201);
  const vistosU = await call('GET', `/proyectos/${P}/documentos`, { token: U });
  check('USUARIO ve solo sus documentos dentro del proyecto', vistosU.body.length === 1 && vistosU.body[0].id === docU.body.id, vistosU.body.map((d: any) => d.id));
  check('jefatura ve todos', (await call('GET', `/proyectos/${P}/documentos`, { token: A })).body.length === 2);
  expectStatus('USUARIO no descarga el de otro', await call('GET', `/documentos/${docA.body.id}/archivo`, { token: U }), 403);
  const bajada = await fetch(`${API}/documentos/${docU.body.id}/archivo`, { headers: { Authorization: `Bearer ${U}` } });
  check('USUARIO descarga el suyo', bajada.status === 200 && (await bajada.text()).startsWith('%PDF'));
  expectStatus('USUARIO GET /documentos (global)', await call('GET', '/documentos', { token: U }), 403);
  const mios = await call('GET', '/documentos/mios', { token: U });
  check('Mis documentos: solo los suyos', mios.status === 200 && mios.body.total >= 1 && mios.body.documentos.every((d: any) => d.usuario.id === usuarioId), mios.body);
  const filtradosDoc = await call('GET', `/documentos?proyectoId=${P}&etapa=EXPEDIENTE_TECNICO&categoria=PLANOS`, { token: A });
  check('jefatura filtra por proyecto, etapa y categoría', filtradosDoc.body.total === 1 && filtradosDoc.body.documentos[0].id === docA.body.id, filtradosDoc.body);
  expectStatus('USUARIO edita la descripción del suyo', await call('PATCH', `/documentos/${docU.body.id}`, { token: U, json: { descripcion: 'Memoria corregida' } }), 200);
  expectStatus('USUARIO no elimina', await call('DELETE', `/documentos/${docU.body.id}`, { token: U }), 403);
  expectStatus('no se elimina una etapa con documentos', await call('DELETE', `/etapas/${E1}`, { token: A }), 409);

  // Aprobar y avanzar
  expectStatus('jefatura aprueba', await call('POST', `/etapas/${E1}/aprobar`, { token: A }), 200);
  expectStatus('etapa aprobada no admite documentos', await call('POST', rutaDocs, { token: U, form: archivoDoc('tarde.pdf', pdfDoc) }), 409);
  const et2 = await call('POST', `/proyectos/${P}/etapas`, { token: A, json: { tipo: 'SUPERVISION' } });
  expectStatus('con la anterior aprobada, se inicia la siguiente', et2, 201);
  expectStatus('no se reabre una etapa aprobada con otra posterior', await call('POST', `/etapas/${E1}/observar`, { token: A, json: { observacion: 'Reabrir por error' } }), 409);
  expectStatus('la última etapa sin documentos se puede eliminar', await call('DELETE', `/etapas/${et2.body.id}`, { token: A }), 204);
  expectStatus('jefatura elimina un documento', await call('DELETE', `/documentos/${docA.body.id}`, { token: A }), 204);
  expectStatus('documento eliminado ya no existe', await call('GET', `/documentos/${docA.body.id}/archivo`, { token: A }), 404);

  seccion('Auditoría');
  await new Promise((r) => setTimeout(r, 400)); // los eventos se guardan al terminar cada petición
  expectStatus('USUARIO GET /auditoria', await call('GET', '/auditoria', { token: U }), 403);
  expectStatus('GET /auditoria sin token', await call('GET', '/auditoria'), 401);
  const fallidos = await call('GET', '/auditoria?accion=LOGIN_FALLIDO&porPagina=50', { token: A });
  check('login fallido registrado con correo, IP y motivo (sin contraseña)', fallidos.status === 200 && fallidos.body.registros.some((r: any) => r.correo === ADMIN_EMAIL && r.ip && r.detalle?.motivo === 'credenciales'), fallidos.body.registros?.[0]);
  const denegados = await call('GET', '/auditoria?accion=ACCESO_DENEGADO&porPagina=50', { token: A });
  check('acceso denegado registrado con el usuario', denegados.body.registros.some((r: any) => r.usuarioId === usuarioId && r.codigoHttp === 403));
  const permisos = await call('GET', `/auditoria?accion=CAMBIO_PERMISOS&porPagina=50`, { token: A });
  const subidas = await call('GET', '/auditoria?accion=SUBIR&modulo=documentos&porPagina=20', { token: A });
  check('subida de documento auditada con usuario e IP', subidas.body.registros.some((r: any) => r.usuarioId === usuarioId && r.ip && r.detalle?.archivo?.nombre === 'memoria.pdf'), subidas.body.registros?.[0]);
  const observadas = await call('GET', '/auditoria?accion=OBSERVAR&porPagina=20', { token: A });
  check('observación de etapa auditada', observadas.body.registros.some((r: any) => r.modulo === 'etapas' && r.registroId === String(E1)));
  const descargas = await call('GET', '/auditoria?accion=DESCARGAR&modulo=documentos&porPagina=20', { token: A });
  check('descarga de documento auditada', descargas.body.registros.some((r: any) => r.usuarioId === usuarioId));
  check('creación de usuario registrada como cambio de permisos', permisos.body.registros.some((r: any) => r.registroId === String(usuarioId)));
  const importaciones = await call('GET', '/auditoria?accion=IMPORTAR&modulo=gastos&porPagina=20', { token: A });
  check('importación de gastos auditada con archivo y filas', importaciones.body.registros.some((r: any) => r.registroId === String(impP.body.id) && r.detalle?.archivo === 'gastos-obra.xlsx' && r.detalle?.filas === 2), importaciones.body.registros?.[0]);
  const deshechas = await call('GET', '/auditoria?accion=DESHACER_IMPORTACION&porPagina=20', { token: A });
  check('deshacer importación auditado', deshechas.body.registros.some((r: any) => r.registroId === String(impP.body.id) && r.detalle?.gastosEliminados === 2));
  const todo = await call('GET', '/auditoria?porPagina=200', { token: A });
  check('ningún registro guarda contraseñas', !JSON.stringify(todo.body).includes('Clave12345') && !JSON.stringify(todo.body).includes(ADMIN_PASSWORD));
  check('las rutas se guardan como plantilla (/x/:id)', todo.body.registros.filter((r: any) => r.ruta).every((r: any) => !/\/\d+(\/|$)/.test(r.ruta)));
  // Bloqueo por cuenta: tras LOGIN_BLOQUEO_INTENTOS fallos seguidos, el correo queda bloqueado (aunque no exista)
  const correoBloqueo = `bloqueo.${sufijo}@ejemplo.com`;
  const intentos: number[] = [];
  for (let i = 0; i < 5; i++) intentos.push((await call('POST', '/auth/login', { json: { email: correoBloqueo, password: 'incorrecta' } })).status);
  check('5 intentos fallidos -> 401', intentos.every((c) => c === 401), intentos);
  expectStatus('6.º intento con la cuenta bloqueada', await call('POST', '/auth/login', { json: { email: correoBloqueo, password: 'incorrecta' } }), 429);
  await new Promise((r) => setTimeout(r, 300));
  const bloqueos = await call('GET', `/auditoria?accion=LOGIN_BLOQUEADO&porPagina=20`, { token: A });
  check('bloqueo registrado', bloqueos.body.registros.some((r: any) => r.correo === correoBloqueo));
  const alertasSeg = await call('GET', '/auditoria/alertas', { token: A });
  check('GET /auditoria/alertas', alertasSeg.status === 200 && alertasSeg.body.loginsFallidos >= 5 && alertasSeg.body.bloqueos >= 1, alertasSeg.body);
  const accesos = await call('GET', '/auditoria/ultimos-accesos', { token: A });
  check('GET /auditoria/ultimos-accesos incluye al usuario de prueba', accesos.status === 200 && accesos.body.some((a: any) => a.usuarioId === usuarioId));
  const csv = await fetch(`${API}/auditoria/exportar?accion=LOGIN_OK`, { headers: { Authorization: `Bearer ${A}` } });
  check('GET /auditoria/exportar devuelve CSV', csv.status === 200 && (csv.headers.get('content-type') ?? '').includes('text/csv'));

  seccion('Contraseñas');
  const emailC = `clave.${sufijo}@ingelop.com`;
  const userC = await call('POST', '/usuarios', { token: A, json: { nombre: 'Clave E2E', email: emailC, password: 'Inicial123' } });
  const tokenC1 = (await call('POST', '/auth/login', { json: { email: emailC, password: 'Inicial123' } })).body?.token as string;
  expectStatus('POST /auth/cambiar-contrasena sin token', await call('POST', '/auth/cambiar-contrasena', { json: { actual: 'x', nueva: 'Nueva12345' } }), 401);
  const malActual = await call('POST', '/auth/cambiar-contrasena', { token: tokenC1, json: { actual: 'incorrecta', nueva: 'Nueva12345' } });
  check('contraseña actual incorrecta -> 422 en el campo actual', malActual.status === 422 && JSON.stringify(malActual.body).includes('actual'), malActual.body);
  expectStatus('nueva igual a la actual', await call('POST', '/auth/cambiar-contrasena', { token: tokenC1, json: { actual: 'Inicial123', nueva: 'Inicial123' } }), 422);
  expectStatus('nueva demasiado corta', await call('POST', '/auth/cambiar-contrasena', { token: tokenC1, json: { actual: 'Inicial123', nueva: 'corta' } }), 422);
  // iat va en segundos: espera para que el token anterior sea claramente más antiguo que el cambio
  await new Promise((r) => setTimeout(r, 1100));
  const cambio = await call('POST', '/auth/cambiar-contrasena', { token: tokenC1, json: { actual: 'Inicial123', nueva: 'Nueva12345' } });
  check('POST /auth/cambiar-contrasena devuelve token nuevo', cambio.status === 200 && typeof cambio.body?.token === 'string', cambio.body);
  expectStatus('la sesión anterior deja de valer', await call('GET', '/auth/me', { token: tokenC1 }), 401);
  expectStatus('el token nuevo sigue valiendo', await call('GET', '/auth/me', { token: cambio.body?.token }), 200);
  // (sin probar el login con la contraseña anterior: el límite de RATE_LIMIT_LOGIN fallos por IP ya está casi lleno en esta prueba)
  const tokenC2 = (await call('POST', '/auth/login', { json: { email: emailC, password: 'Nueva12345' } })).body?.token as string;
  check('login con la contraseña nueva', !!tokenC2);
  expectStatus('ADMIN no cambia su propia contraseña desde Accesos', await call('PUT', `/usuarios/${payload.id}`, { token: A, json: { password: 'OtraClave123' } }), 409);
  await new Promise((r) => setTimeout(r, 1100));
  expectStatus('ADMIN asigna contraseña a otro usuario', await call('PUT', `/usuarios/${userC.body.id}`, { token: A, json: { password: 'Asignada123' } }), 200);
  expectStatus('…y cierra sus sesiones abiertas', await call('GET', '/auth/me', { token: tokenC2 }), 401);

  const opciones = await call('GET', '/auth/opciones');
  check('GET /auth/opciones (público)', opciones.status === 200 && typeof opciones.body?.recuperacionContrasena === 'boolean', opciones.body);
  expectStatus('restablecer con enlace mal formado', await call('POST', '/auth/restablecer-contrasena', { json: { token: 'corto', nueva: 'Nueva12345' } }), 422);
  expectStatus('restablecer con enlace inexistente', await call('POST', '/auth/restablecer-contrasena', { json: { token: 'A'.repeat(43), nueva: 'Nueva12345' } }), 400);
  if (!opciones.body?.recuperacionContrasena) {
    expectStatus('recuperar sin correo configurado', await call('POST', '/auth/recuperar-contrasena', { json: { email: emailC } }), 503);
  } else {
    const inexistente = await call('POST', '/auth/recuperar-contrasena', { json: { email: `nadie.${sufijo}@ingelop.com` } });
    const existente = await call('POST', '/auth/recuperar-contrasena', { json: { email: emailC } });
    check('recuperar responde igual exista o no la cuenta', inexistente.status === 200 && existente.status === 200 && inexistente.body.message === existente.body.message, [inexistente.body, existente.body]);
    // Con MAILPIT_URL (servidor SMTP de pruebas) se sigue el enlace real del correo
    const mailpit = process.env.MAILPIT_URL;
    if (mailpit) {
      await new Promise((r) => setTimeout(r, 1500));
      const lista = await (await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${emailC}`)}`)).json();
      const correo = await (await fetch(`${mailpit}/api/v1/message/${lista.messages?.[0]?.ID}`)).json();
      const tokenRec = String(correo.Text ?? '').match(/restablecer-contrasena#([A-Za-z0-9_-]{43})/)?.[1];
      check('el correo trae el enlace de recuperación', !!tokenRec);
      const rest = await call('POST', '/auth/restablecer-contrasena', { json: { token: tokenRec, nueva: 'Recuperada123' } });
      expectStatus('POST /auth/restablecer-contrasena', rest, 200);
      expectStatus('el enlace sirve una sola vez', await call('POST', '/auth/restablecer-contrasena', { json: { token: tokenRec, nueva: 'OtraVez12345' } }), 400);
      check('login con la contraseña restablecida', !!(await call('POST', '/auth/login', { json: { email: emailC, password: 'Recuperada123' } })).body?.token);
    }
  }
  await call('DELETE', `/usuarios/${userC.body.id}`, { token: A });

  seccion('Contrato: correspondencia');
  const sig = await call('GET', '/correspondencia/siguiente-numero', { token: A });
  check('número sugerido NNN-AAAA', sig.status === 200 && /^\d{3}-\d{4}$/.test(sig.body.sugerido), sig.body);
  const formCarta = (campos: Record<string, string>, archivo?: [Buffer, string]) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(campos)) f.append(k, v);
    if (archivo) f.append('archivo', new Blob([new Uint8Array(archivo[0])], { type: 'application/pdf' }), archivo[1]);
    return f;
  };
  const oficio = await call('POST', `/proyectos/${P}/correspondencia`, { token: A, form: formCarta({ tipo: 'RECIBIDA', numero: 'Oficio N.° 123-2026-MD', fecha: '2026-10-01', asunto: 'Observaciones al expediente', entidad: 'Municipalidad Distrital' }, [pdf, 'oficio.pdf']) });
  check('POST correspondencia recibida con PDF', oficio.status === 201 && oficio.body.tieneArchivo && !('ruta' in oficio.body), oficio.body);
  expectStatus('USUARIO no registra correspondencia', await call('POST', `/proyectos/${P}/correspondencia`, { token: U, form: formCarta({ tipo: 'ENVIADA', numero: 'X', fecha: '2026-10-02', asunto: 'Prueba', entidad: 'MD' }) }), 403);
  expectStatus('PDF falso rechazado', await call('POST', `/proyectos/${P}/correspondencia`, { token: A, form: formCarta({ tipo: 'ENVIADA', numero: 'X', fecha: '2026-10-02', asunto: 'Prueba', entidad: 'MD' }, [Buffer.from('MZ ejecutable'), 'cartaEnv.pdf']) }), 400);
  const cartaEnv = await call('POST', `/proyectos/${P}/correspondencia`, { token: A, form: formCarta({ tipo: 'ENVIADA', numero: `Carta N.° ${sig.body.sugerido}-INGELOP`, fecha: '2026-10-10', asunto: 'Levantamiento de observaciones', entidad: 'Municipalidad Distrital', respondeAId: String(oficio.body.id) }) });
  check('cartaEnv enviada que responde al oficio (sin archivo)', cartaEnv.status === 201 && cartaEnv.body.respondeA?.id === oficio.body.id && !cartaEnv.body.tieneArchivo, cartaEnv.body);
  expectStatus('no se responde a sí misma', await call('PUT', `/correspondencia/${cartaEnv.body.id}`, { token: A, json: { respondeAId: cartaEnv.body.id } }), 422);
  const listaCorr = await call('GET', `/proyectos/${P}/correspondencia?q=levantamiento`, { token: U });
  check('USUARIO consulta y busca correspondencia', listaCorr.status === 200 && listaCorr.body.length === 1 && listaCorr.body[0].id === cartaEnv.body.id, listaCorr.body);
  const arcOficio = await fetch(`${API}/correspondencia/${oficio.body.id}/archivo`, { headers: { Authorization: `Bearer ${U}` } });
  check('USUARIO descarga el oficio', arcOficio.status === 200 && (await arcOficio.text()).startsWith('%PDF'));
  expectStatus('archivo de un documento sin archivo', await call('GET', `/correspondencia/${cartaEnv.body.id}/archivo`, { token: A }), 404);

  seccion('Contrato: observaciones de la entidad');
  const obs1 = await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: 'Oficio N.° 123-2026-MD', fechaRecepcion: '2026-10-01', fechaLimite: '2026-10-11', descripcion: 'Falta el plano de cortes de la cisterna', responsableId: usuarioId, etapaId: E1 } });
  check('POST observación (N.° 1, pendiente)', obs1.status === 201 && obs1.body.numero === 1 && obs1.body.estado === 'PENDIENTE' && obs1.body.responsable?.id === usuarioId, obs1.body);
  expectStatus('plazo antes de la recepción', await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: 'Oficio', fechaRecepcion: '2026-10-05', fechaLimite: '2026-10-01', descripcion: 'Algo que corregir' } }), 422);
  expectStatus('responsable sin acceso al proyecto', await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: 'Oficio', fechaRecepcion: '2026-10-05', descripcion: 'Algo que corregir', responsableId: userC.body.id } }), 422);
  const obs2 = await call('POST', `/proyectos/${P}/observaciones`, { token: A, json: { documento: 'Informe de revisión 05', fechaRecepcion: '2026-10-02', descripcion: 'Revisar metrados de concreto' } });
  check('correlativo N.° 2', obs2.body?.numero === 2, obs2.body);
  expectStatus('USUARIO no registra observaciones', await call('POST', `/proyectos/${P}/observaciones`, { token: U, json: { documento: 'X', fechaRecepcion: '2026-10-02', descripcion: 'Algo que corregir' } }), 403);
  const enProc = await call('PATCH', `/observaciones/${obs1.body.id}`, { token: U, json: { estado: 'EN_PROCESO', respuesta: 'Se agregó la lámina IS-05 con los cortes' } });
  check('USUARIO avanza a EN_PROCESO y redacta la respuesta', enProc.status === 200 && enProc.body.estado === 'EN_PROCESO' && /IS-05/.test(enProc.body.respuesta), enProc.body);
  expectStatus('USUARIO no marca LEVANTADA', await call('PATCH', `/observaciones/${obs1.body.id}`, { token: U, json: { estado: 'LEVANTADA' } }), 403);
  expectStatus('USUARIO no cambia el plazo', await call('PATCH', `/observaciones/${obs1.body.id}`, { token: U, json: { fechaLimite: '2026-12-31' } }), 403);
  const lev = await call('PATCH', `/observaciones/${obs1.body.id}`, { token: A, json: { estado: 'LEVANTADA', correspondenciaId: cartaEnv.body.id } });
  check('jefatura la levanta con la cartaEnv (fecha de respuesta automática)', lev.status === 200 && lev.body.estado === 'LEVANTADA' && !!lev.body.fechaRespuesta && lev.body.correspondencia?.id === cartaEnv.body.id && lev.body.diasParaVencer === null, lev.body);
  expectStatus('USUARIO no edita una observación cerrada', await call('PATCH', `/observaciones/${obs1.body.id}`, { token: U, json: { respuesta: 'otra' } }), 403);
  const listaObs = await call('GET', `/proyectos/${P}/observaciones?estado=ABIERTAS`, { token: U });
  check('listar abiertas con resumen', listaObs.status === 200 && listaObs.body.observaciones.length === 1 && listaObs.body.resumen.levantadas === 1 && listaObs.body.resumen.abiertas === 1, listaObs.body);
  await new Promise((r) => setTimeout(r, 400));
  check('el responsable recibe el aviso de la observación', ((await call('GET', '/notificaciones?limite=100', { token: U })).body?.notificaciones ?? []).some((n: any) => n.tipo === 'OBSERVACION_ENTIDAD'));
  expectStatus('DELETE /observaciones/:id', await call('DELETE', `/observaciones/${obs2.body.id}`, { token: A }), 204);
  expectStatus('DELETE /correspondencia/:id con archivo', await call('DELETE', `/correspondencia/${oficio.body.id}`, { token: A }), 204);

  seccion('Contrato: plazo y ampliaciones');
  const plazo0 = await call('GET', `/proyectos/${P}/ampliaciones`, { token: U });
  const fin0 = plazo0.body?.plazo?.fechaFin;
  check('GET plazo (USUARIO)', plazo0.status === 200 && plazo0.body.plazo.diasAmpliados === 0 && plazo0.body.ampliaciones.length === 0, plazo0.body);
  expectStatus('USUARIO no solicita ampliaciones', await call('POST', `/proyectos/${P}/ampliaciones`, { token: U, json: { motivo: 'Demora de la entidad', diasSolicitados: 10, fechaSolicitud: '2026-10-05' } }), 403);
  const amp = await call('POST', `/proyectos/${P}/ampliaciones`, { token: A, json: { motivo: 'Demora de la entidad en entregar el estudio de suelos', diasSolicitados: 20, fechaSolicitud: '2026-10-05' } });
  check('POST ampliación N.° 1 solicitada', amp.status === 201 && amp.body.numero === 1 && amp.body.estado === 'SOLICITADA', amp.body);
  expectStatus('aprobar sin días', await call('POST', `/ampliaciones/${amp.body.id}/resolver`, { token: A, json: { estado: 'APROBADA', fechaResolucion: '2026-10-10' } }), 422);
  const apr = await call('POST', `/ampliaciones/${amp.body.id}/resolver`, { token: A, json: { estado: 'APROBADA', diasAprobados: 15, fechaResolucion: '2026-10-10', documentoResolucion: 'Resolución N.° 045-2026' } });
  check('aprobar 15 días', apr.status === 200 && apr.body.estado === 'APROBADA' && apr.body.diasAprobados === 15, apr.body);
  expectStatus('no se resuelve dos veces', await call('POST', `/ampliaciones/${amp.body.id}/resolver`, { token: A, json: { estado: 'DENEGADA', fechaResolucion: '2026-10-10' } }), 409);
  expectStatus('no se edita una resuelta', await call('PUT', `/ampliaciones/${amp.body.id}`, { token: A, json: { diasSolicitados: 30 } }), 409);
  const plazo1 = await call('GET', `/proyectos/${P}/ampliaciones`, { token: A });
  const corrido = (new Date(plazo1.body.plazo.fechaFin).getTime() - new Date(fin0).getTime()) / 86_400_000;
  check('la fecha de fin del proyecto se corre 15 días', corrido === 15 && plazo1.body.plazo.diasAmpliados === 15 && plazo1.body.plazo.fechaFinOriginal === fin0, plazo1.body.plazo);
  const den = await call('POST', `/proyectos/${P}/ampliaciones`, { token: A, json: { motivo: 'Lluvias intensas en la zona', diasSolicitados: 5, fechaSolicitud: '2026-10-12' } });
  expectStatus('denegar no mueve la fecha', await call('POST', `/ampliaciones/${den.body.id}/resolver`, { token: A, json: { estado: 'DENEGADA', fechaResolucion: '2026-10-15' } }), 200);
  expectStatus('eliminar la aprobada', await call('DELETE', `/ampliaciones/${amp.body.id}`, { token: A }), 204);
  const plazo2 = await call('GET', `/proyectos/${P}/ampliaciones`, { token: A });
  check('al eliminarla, la fecha de fin vuelve', plazo2.body?.plazo?.fechaFin === fin0 && plazo2.body.plazo.diasAmpliados === 0, plazo2.body?.plazo);

  await pruebasComercial({ A, U, adminId: me.body.id, usuarioId, clienteId: C, sufijo });
  await pruebasVencimientos({ A, U, adminId: me.body.id, usuarioId, clienteId: C, sufijo });
  await pruebasEmpresa({ A, U, adminId: me.body.id, clienteId: C, sufijo });
  await pruebasOportunidades({ A, U, adminId: me.body.id, clienteId: C, sufijo });
  await pruebasRentabilidad({ A, U, adminId: me.body.id, usuarioId, clienteId: C, sufijo });

  seccion('Varios');
  expectStatus('ruta inexistente', await call('GET', '/no-existe', { token: A }), 404);
  const malJson = await fetch(`${API}/proyectos`, { method: 'POST', headers: { Authorization: `Bearer ${A}`, 'Content-Type': 'application/json' }, body: '{malo' });
  check('JSON mal formado -> 400', malJson.status === 400);

  seccion('Proyectos archivados');
  expectStatus('no se elimina un proyecto activo', await call('DELETE', `/proyectos/${P}`, { token: A }), 409);
  expectStatus('USUARIO no archiva', await call('POST', `/proyectos/${P}/archivar`, { token: U }), 403);
  const archP = await call('POST', `/proyectos/${P}/archivar`, { token: A });
  check('POST /proyectos/:id/archivar', archP.status === 200 && !!archP.body.archivadoEn, archP.body);
  expectStatus('no se archiva dos veces', await call('POST', `/proyectos/${P}/archivar`, { token: A }), 409);
  expectStatus('USUARIO asignado ya no entra al proyecto archivado', await call('GET', `/proyectos/${P}`, { token: U }), 403);
  check('USUARIO no lo ve en su lista', !((await call('GET', '/proyectos?archivados=true', { token: U })).body ?? []).some((p: any) => p.id === P));
  check('la lista normal no incluye archivados', !((await call('GET', '/proyectos', { token: A })).body ?? []).some((p: any) => p.id === P));
  check('?archivados=true los muestra', ((await call('GET', '/proyectos?archivados=true', { token: A })).body ?? []).some((p: any) => p.id === P));
  check('el inicio no cuenta el archivado', !((await call('GET', '/dashboard/general', { token: A })).body?.resumenProyectos ?? []).some((p: any) => p.id === P));
  expectStatus('la jefatura sí lo consulta', await call('GET', `/proyectos/${P}`, { token: A }), 200);
  const react = await call('POST', `/proyectos/${P}/desarchivar`, { token: A });
  check('POST /proyectos/:id/desarchivar', react.status === 200 && react.body.archivadoEn === null, react.body);
  expectStatus('reactivado: el USUARIO vuelve a entrar', await call('GET', `/proyectos/${P}`, { token: U }), 200);

  seccion('Limpieza');
  expectStatus('DELETE /proyectos/:id/usuarios/:usuarioId', await call('DELETE', `/proyectos/${P}/usuarios/${usuarioId}`, { token: A }), 204);
  expectStatus('USUARIO desasignado pierde acceso', await call('GET', `/proyectos/${P}`, { token: U }), 403);
  expectStatus('DELETE /actividades/:id', await call('DELETE', `/actividades/${ACT}`, { token: A }), 204);
  expectStatus('DELETE /sprints/:id', await call('DELETE', `/sprints/${S}`, { token: A }), 204);
  expectStatus('DELETE /gastos/:id', await call('DELETE', `/gastos/${gasto.body.id}`, { token: A }), 204);
  expectStatus('USUARIO DELETE /proyectos/:id', await call('DELETE', `/proyectos/${P}`, { token: U }), 403);
  expectStatus('archivar antes de eliminar', await call('POST', `/proyectos/${P}/archivar`, { token: A }), 200);
  expectStatus('DELETE /proyectos/:id archivado (cascade)', await call('DELETE', `/proyectos/${P}`, { token: A }), 204);
  expectStatus('GET proyecto eliminado', await call('GET', `/proyectos/${P}`, { token: A }), 404);
  const restantes = [...((await call('GET', '/notificaciones?limite=100', { token: A })).body?.notificaciones ?? []), ...((await call('GET', '/notificaciones?limite=100', { token: U })).body?.notificaciones ?? [])];
  check('se borran los avisos del proyecto eliminado', !restantes.some((n: any) => n.enlace === `/proyectos/${P}` || n.enlace?.startsWith(`/proyectos/${P}/`)), restantes.map((n: any) => n.enlace));
  expectStatus('DELETE /clientes/:id sin proyectos', await call('DELETE', `/clientes/${C}`, { token: A }), 204);
  expectStatus('DELETE /usuarios/:id (baja lógica)', await call('DELETE', `/usuarios/${usuarioId}`, { token: A }), 204);
  expectStatus('usuario desactivado no puede loguearse', await call('POST', '/auth/login', { json: { email: emailU, password: 'Clave12345' } }), 401);

  console.log(`\n${fallos.length ? '❌' : '✅'} ${pasadas} pruebas OK, ${fallos.length} fallidas`);
  if (fallos.length) {
    fallos.forEach((f) => console.log(`   - ${f}`));
    process.exit(1);
  }
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error('Error ejecutando las pruebas:', e);
  process.exit(1);
});
