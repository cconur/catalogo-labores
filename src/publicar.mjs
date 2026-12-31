// Lee la hoja, clasifica lo nuevo, guarda el resultado y genera la web en dist/.
import { readFile } from 'node:fs/promises';
import { REVISAR, clasificarPrevio, clasificarTexto, clasificarVision, etiquetar, extraerPrecio, huella, resolver } from './clasificar.mjs';
import { abrirHoja } from './hoja.mjs';
import { enParalelo, preparar } from './imagenes.mjs';
import { construir, limpiarTexto } from './construir.mjs';

const { HOJA_URL, HOJA_CLAVE } = process.env;
if (!HOJA_URL || !HOJA_CLAVE) throw new Error('Faltan los secretos HOJA_URL y HOJA_CLAVE en GitHub.');

const config = JSON.parse(await readFile('config.json', 'utf8'));
const inicial = JSON.parse(await readFile('clasificacion-inicial.json', 'utf8'));
const etiquetas = JSON.parse(await readFile('etiquetas-iniciales.json', 'utf8'));
const hoja = abrirHoja({ url: HOJA_URL, clave: HOJA_CLAVE });
const filas = await hoja.leer();
if (!filas.length) throw new Error('La hoja está vacía: no se publica para no borrar la web.');

const pendientes = filas.filter((f) => f.estado !== 'borrada' && f.huella !== huella(f, config, inicial));
console.log(`${filas.length} publicaciones, ${pendientes.length} por clasificar`);

let lote = [];
const enviar = async () => { if (lote.length) { await hoja.guardar(lote); lote = []; } };

for (const f of pendientes) {
  let r = clasificarPrevio(f, config, inicial) ?? clasificarTexto(f.texto, config.categorias);
  let definitivo = true;
  if (!r) {
    try {
      const { puntuar } = await import('./vision.mjs');
      const foto = await preparar(f.imagenes[0] ?? {});
      r = clasificarVision(await puntuar(foto.grande, config), f.texto, config.confianzaMinima);
    } catch (e) {
      console.warn(`${f.enlace}: no se pudo analizar la imagen (${e.message})`);
      r = { categorias: [REVISAR], motivo: 'no se pudo analizar la imagen; se reintentará' };
      definitivo = false;
    }
  }
  f.categoria_auto = r.categorias.join(', ');
  f.precio_auto = extraerPrecio(f.texto);
  lote.push({ id: f.id, categoria_auto: f.categoria_auto, motivo: r.motivo, precio_auto: f.precio_auto, huella: definitivo ? huella(f, config, inicial) : '' });
  if (lote.length >= 25) await enviar();
}
await enviar();

const visibles = filas.map((f) => ({ f, r: resolver(f, config, inicial) })).filter((x) => x.r.publicar)
  .sort((a, b) => String(b.f.fecha).localeCompare(String(a.f.fecha)));

const piezas = (await enParalelo(visibles, 4, async ({ f, r }) => {
  const imagenes = [];
  for (const i of f.imagenes) {
    try { imagenes.push(await preparar(i)); } catch (e) { console.warn(`${f.enlace}: foto omitida (${e.message})`); }
  }
  if (!imagenes.length) return null;
  const { texto, titulo } = limpiarTexto(f.texto);
  return { id: f.id, titulo: titulo || r.categorias[0], texto, categorias: r.categorias, etiquetas: etiquetar(f, r.categorias, config, etiquetas), precio: r.precio, enlace: f.enlace, fecha: f.fecha, imagenes };
})).filter(Boolean);

if (visibles.length && !piezas.length) throw new Error('No se pudo descargar ninguna foto: se conserva la web anterior.');
await construir(piezas, config);
const revisar = filas.filter((f) => f.estado !== 'borrada' && f.categoria_auto === REVISAR && !resolver(f, config, inicial).categorias.length).length;
console.log(`${piezas.length} piezas publicadas, ${revisar} por revisar en la hoja`);
