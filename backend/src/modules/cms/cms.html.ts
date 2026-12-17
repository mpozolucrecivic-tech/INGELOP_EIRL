import sanitizeHtml from 'sanitize-html';

/**
 * Lista blanca de tipografías permitidas en textos enriquecidos del CMS.
 * Debe mantenerse idéntica a FUENTES_WEB en web/includes/cms.php.
 */
export const FUENTES_WEB = [
  'inherit',
  'Arial, sans-serif',
  'Verdana, sans-serif',
  "'Trebuchet MS', sans-serif",
  'Georgia, serif',
  "'Times New Roman', serif",
  "'Courier New', monospace",
  'Montserrat, sans-serif',
  'Roboto, sans-serif',
  'Lora, serif',
  "'Playfair Display', serif",
] as const;

export type FuenteWeb = (typeof FUENTES_WEB)[number];

/** Normaliza comillas y espacios de un valor font-family para compararlo con FUENTES_WEB */
function claveFuente(valor: string): string {
  return valor
    .split(',')
    .map((parte) => {
      const t = parte.trim();
      const sinComillas =
        (t.startsWith("'") && t.endsWith("'") && t.length >= 2) ||
        (t.startsWith('"') && t.endsWith('"') && t.length >= 2)
          ? t.slice(1, -1)
          : t;
      return sinComillas.trim().replace(/\s+/g, ' ').toLowerCase();
    })
    .join(', ');
}

const MAPA_FUENTES = new Map<string, FuenteWeb>(FUENTES_WEB.map((f) => [claveFuente(f), f]));

const escaparRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const REGEX_FUENTES: RegExp[] = FUENTES_WEB.map((f) => new RegExp(`^${escaparRegex(f)}$`, 'i'));

const CANAL_RGB = '(?:25[0-5]|2[0-4]\\d|[01]?\\d?\\d)';
const REGEX_COLOR: RegExp[] = [
  /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,
  new RegExp(`^rgb\\(\\s*${CANAL_RGB}\\s*,\\s*${CANAL_RGB}\\s*,\\s*${CANAL_RGB}\\s*\\)$`, 'i'),
  new RegExp(
    `^rgba\\(\\s*${CANAL_RGB}\\s*,\\s*${CANAL_RGB}\\s*,\\s*${CANAL_RGB}\\s*,\\s*(?:0(?:\\.\\d{1,4})?|1(?:\\.0{1,4})?|\\.\\d{1,4})\\s*\\)$`,
    'i',
  ),
  /^var\(\s*--marca-(?:50|[1-9]00)\s*\)$/,
];

const REGEX_TAMANO = [/^(?:[1-8]\d|9[0-6])px$/i];
const REGEX_ALINEACION = [/^(?:left|center|right|justify)$/i];
const REGEX_INTERLINEADO = [/^(?:[12](?:\.\d{1,2})?|3(?:\.0{1,2})?)$/];
const REGEX_PESO = [/^(?:bold|700|normal|400)$/i];
const REGEX_ESTILO = [/^(?:italic|normal)$/i];
const REGEX_DECORACION = [/^(?:none|underline|line-through|underline\s+line-through|line-through\s+underline)$/i];

const ESTILOS_BLOQUE: Record<string, RegExp[]> = {
  'text-align': REGEX_ALINEACION,
  'line-height': REGEX_INTERLINEADO,
};

/** Normaliza nombres de propiedad en minúsculas y canonicidad de font-family antes de pasar por PostCSS */
function normalizarStyle(style: string): string {
  const sinComentarios = style.replace(/\/\*[\s\S]*?\*\//g, '');
  const declaraciones: string[] = [];
  for (const parte of sinComentarios.split(';')) {
    const idx = parte.indexOf(':');
    if (idx === -1) continue;
    const prop = parte.slice(0, idx).trim().toLowerCase();
    let valor = parte.slice(idx + 1).trim();
    if (!prop || !valor) continue;
    if (prop === 'font-family') {
      const canonica = MAPA_FUENTES.get(claveFuente(valor));
      if (!canonica) continue;
      valor = canonica;
    } else if (prop === 'text-decoration' || prop === 'text-decoration-line') {
      valor = valor.replace(/\s+/g, ' ').toLowerCase();
    }
    declaraciones.push(`${prop}: ${valor}`);
  }
  return declaraciones.join('; ');
}

const OPCIONES_SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'span', 'ul', 'ol', 'li'],
  allowedAttributes: { '*': ['style'] },
  allowedStyles: {
    '*': {
      color: REGEX_COLOR,
      'background-color': REGEX_COLOR,
      'font-family': REGEX_FUENTES,
      'font-size': REGEX_TAMANO,
      'font-weight': REGEX_PESO,
      'font-style': REGEX_ESTILO,
      'text-decoration': REGEX_DECORACION,
      'text-decoration-line': REGEX_DECORACION,
    },
    p: ESTILOS_BLOQUE,
    li: ESTILOS_BLOQUE,
  },
  nonTextTags: ['script', 'style', 'iframe', 'object', 'svg', 'math'],
  disallowedTagsMode: 'discard',
  transformTags: {
    div: 'p',
    font: (_tagName, attribs) => {
      const partes: string[] = [];
      if (attribs.color && !/[;{}]/.test(attribs.color)) {
        partes.push(`color: ${attribs.color.trim()}`);
      }
      if (attribs.face && !/[;{}]/.test(attribs.face)) {
        partes.push(`font-family: ${attribs.face.trim()}`);
      }
      if (attribs.style) {
        partes.push(attribs.style);
      }
      const style = partes.join('; ');
      const nuevos: sanitizeHtml.Attributes = style ? { style } : {};
      return { tagName: 'span', attribs: nuevos };
    },
    '*': (tagName, attribs) => {
      if (!attribs.style) return { tagName, attribs };
      const style = normalizarStyle(attribs.style);
      if (!style) {
        const { style: _descartado, ...resto } = attribs;
        return { tagName, attribs: resto };
      }
      return { tagName, attribs: { ...attribs, style } };
    },
  },
};

/**
 * Limpia HTML enriquecido con una lista blanca estricta de etiquetas y estilos en línea.
 * Si el resultado no tiene contenido visible (solo etiquetas vacías o espacios), devuelve ''.
 */
export function limpiarHtml(html: string): string {
  if (!html) return '';
  const limpio = sanitizeHtml(html.replace(/\0/g, ''), OPCIONES_SANITIZE).trim();
  if (!limpio) return '';
  const soloTexto = limpio
    .replace(/<[^>]*>/g, '')
    .replace(/(?:&nbsp;|&#160;|&#xa0;|\u00a0|\u200b|\s)+/gi, '');
  return soloTexto === '' ? '' : limpio;
}
