// Reglas de clasificación. Sin red ni modelo: todo lo de aquí se puede probar.
import { createHash } from 'node:crypto';

export const REVISAR = 'REVISAR';
export const FUERA = 'FUERA'; // no es una pieza: no se publica
const ROSARIOS = 'Rosarios';
const CINTAS = 'Cintas de ramo';
const VIRGENCITAS = 'Virgencitas';
const RECORDATORIOS = 'Recordatorios';

export const normalizar = (t) =>
  String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const contiene = (texto, palabras) =>
  palabras.some((p) => new RegExp(`(?<![a-z0-9])${normalizar(p).replace(/\s+/g, '\\s+')}(?![a-z0-9])`).test(texto));

const RAMO = ['ramo', 'ramos', 'novia', 'novias', 'novios', 'boda', 'bodas'];
const SACRAMENTO = ['bautizo', 'bautizos', 'bautismo', 'comunion', 'comuniones', 'vela', 'velas'];

/** true = boda, false = bautizo o comunión, null = no se sabe */
function esBoda(texto) {
  if (contiene(texto, ['testigo', 'testigos'])) return null; // rosarios de regalo, no cintas
  const boda = contiene(texto, RAMO);
  const sacramento = contiene(texto, SACRAMENTO);
  return boda === sacramento ? null : boda;
}

function buscar(texto, categorias) {
  return categorias.filter((c) => contiene(texto, c.palabras)).map((c) => c.nombre);
}

/** Aplica las reglas de Labores de Flores cuando el texto nombra varias piezas. */
function desempatar(lista, texto) {
  if (lista.length >= 3) return lista; // foto de conjunto: aparecen todas
  const tiene = (n) => lista.includes(n);
  // Un rosario largo de boda (frase, iniciales y fecha) se vende como cinta de ramo.
  if (tiene(ROSARIOS) && tiene(CINTAS)) return lista.filter((n) => n !== ROSARIOS);
  if (tiene(ROSARIOS) && esBoda(texto) === true) return lista.map((n) => (n === ROSARIOS ? CINTAS : n));
  // La virgen también aparece dibujada en los recordatorios: manda el tipo de pieza.
  if (tiene(RECORDATORIOS) && tiene(VIRGENCITAS)) return lista.filter((n) => n !== VIRGENCITAS);
  return lista;
}

/** Lo ya revisado a mano y las fotos ajenas se resuelven antes que nada. */
export function clasificarPrevio(fila, config, inicial = {}) {
  if (inicial[fila.id]) return { categorias: inicial[fila.id].split(', '), motivo: 'foto revisada' };
  const texto = normalizar(fila.texto).replace(/#/g, '');
  if (contiene(texto, config.excluir ?? [])) return { categorias: [FUERA], motivo: 'foto ajena' };
  return null;
}

/** Devuelve { categorias, motivo } o null si el texto no lo aclara. */
export function clasificarTexto(caption, categorias) {
  const todo = normalizar(caption);
  const cuerpo = todo.replace(/#[\p{L}\p{N}_]+/gu, ' ');
  const hashtags = (todo.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.slice(1).replace(/_/g, ' ')).join(' | ');
  // En algunas categorías el hashtag se usa como tema, no como pieza ("hashtags": false).
  const enHashtags = buscar(hashtags, categorias.filter((c) => c.hashtags !== false));

  const enCuerpo = buscar(cuerpo, categorias);
  if (enCuerpo.length) {
    // "Rosario..." + #cintaderamo: el hashtag avisa de que es un rosario largo.
    if (enCuerpo.includes(ROSARIOS) && enHashtags.includes(CINTAS) && enHashtags.length < 3 && !enCuerpo.includes(CINTAS)) {
      return { categorias: enCuerpo.map((n) => (n === ROSARIOS ? CINTAS : n)), motivo: 'texto + hashtag' };
    }
    return { categorias: desempatar(enCuerpo, cuerpo), motivo: 'texto' };
  }

  // Tres o más suele ser un bloque de hashtags repetido en todas las publicaciones.
  if (enHashtags.length && enHashtags.length < 3) {
    return { categorias: desempatar(enHashtags, todo), motivo: 'hashtags' };
  }
  return null;
}

/** puntos: { nombreCategoria: 0..1 }, con "otros" incluido. */
export function clasificarVision(puntos, caption, minimo) {
  const texto = normalizar(caption);
  const cinta = (puntos[ROSARIOS] ?? 0) + (puntos[CINTAS] ?? 0);
  const candidatos = Object.entries(puntos).filter(([n]) => n !== ROSARIOS && n !== CINTAS);
  candidatos.push(['cinta', cinta]);
  candidatos.sort((a, b) => b[1] - a[1]);
  const [nombre, valor] = candidatos[0];
  const pct = `${Math.round(valor * 100)}%`;

  if (nombre === 'otros') return { categorias: [REVISAR], motivo: `imagen: no parece una pieza (${pct})` };
  if (nombre === 'cinta') {
    // La foto no basta para separar rosario y cinta de ramo: decide la ocasión.
    const boda = esBoda(texto);
    if (valor >= minimo && boda !== null) return { categorias: [boda ? CINTAS : ROSARIOS], motivo: `imagen ${pct} + ocasión` };
    return { categorias: [REVISAR], motivo: `imagen: ¿Rosarios o Cintas de ramo? (${pct})` };
  }
  if (valor < minimo) return { categorias: [REVISAR], motivo: `imagen: ¿${nombre}? (${pct})` };
  // Un Niño Jesús solo no es una virgencita: si el texto lo nombra y no habla de la Virgen, decide una persona.
  const cuerpo = texto.replace(/#[\p{L}\p{N}_]+/gu, ' ');
  if (nombre === VIRGENCITAS && contiene(cuerpo, ['niño jesús', 'divino niño', 'jesusito']) && !contiene(cuerpo, ['virgen', 'virgencita', 'maría'])) {
    return { categorias: [REVISAR], motivo: `imagen: ¿Encargos especiales (Niño Jesús) o Virgencitas? (${pct})` };
  }
  return { categorias: [nombre], motivo: `imagen ${pct}` };
}

export function extraerPrecio(caption) {
  const n = [...String(caption ?? '').matchAll(/(?<![\d.,])(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|euros?\b)/gi)]
    .map((m) => Number(m[1].replace(',', '.')));
  if (!n.length) return '';
  const texto = Math.min(...n).toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(Math.min(...n)) ? 0 : 2 });
  return new Set(n).size > 1 ? `Desde ${texto} €` : `${texto} €`;
}

/** Cambia cuando cambia el texto o las reglas; así no se repite trabajo. */
export const huella = (fila, config, inicial = {}) =>
  createHash('sha1').update(JSON.stringify([fila.texto, inicial[fila.id] ?? '', config.excluir, config.categorias, config.visionOtros, config.modelo, config.confianzaMinima])).digest('hex').slice(0, 12);

/** Etiquetas dentro de cada categoría: las tuyas, las revisadas en foto o las que nombre el texto. */
export function etiquetar(fila, categorias, config, iniciales = {}) {
  const posibles = config.categorias.filter((c) => categorias.includes(c.nombre)).flatMap((c) => Object.entries(c.etiquetas ?? {}));
  const elegir = (lista) => posibles.map(([n]) => n).filter((n) => lista.has(normalizar(n)));
  const partir = (t) => new Set(String(t ?? '').split(/[,;\n]/).map((x) => normalizar(x.trim())));
  const tuyas = elegir(partir(fila.categorias));
  if (tuyas.length) return tuyas;
  const revisadas = elegir(partir(iniciales[fila.id]));
  if (revisadas.length) return revisadas;
  const cuerpo = normalizar(fila.texto).replace(/#[\p{L}\p{N}_]+/gu, ' ');
  return posibles.filter(([, palabras]) => contiene(cuerpo, palabras)).map(([n]) => n);
}

/** Decide qué se enseña. Tu columna siempre gana a la automática. */
export function resolver(fila, config, inicial = {}) {
  const nombres = new Map(config.categorias.map((c) => [normalizar(c.nombre), c.nombre]));
  const leer = (t) => [...new Set(String(t ?? '').split(/[,;\n]/).map((x) => nombres.get(normalizar(x.trim()))).filter(Boolean))];
  const manual = leer(fila.categorias);
  const categorias = manual.length ? manual : leer(fila.categoria_auto);
  const visible = normalizar(fila.visible).trim();
  let publicar = categorias.length > 0 && fila.estado !== 'borrada' && visible !== 'no';
  // Los ya revisados se publican; los nuevos esperan a que pongas "sí".
  if (visible !== 'si' && !inicial[fila.id] && categorias.some((c) => config.ocultarHastaRevisar.includes(c))) publicar = false;
  return { categorias, publicar, precio: String(fila.precio ?? '').trim() || fila.precio_auto || '' };
}
