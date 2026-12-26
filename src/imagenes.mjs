import { access, mkdir, rename } from 'node:fs/promises';
import sharp from 'sharp';

const DIR = 'cache/img';
const existe = (f) => access(f).then(() => true, () => false);

/** Descarga y comprime una foto (480 y 1200 px). Las ya descargadas no se repiten. */
export async function preparar(imagen) {
  if (!/^\d+$/.test(String(imagen.id))) throw new Error('identificador de imagen no válido');
  await mkdir(DIR, { recursive: true });
  const base = `${DIR}/${imagen.id}`;
  if (!(await existe(`${base}-1200.webp`)) || !(await existe(`${base}-480.webp`))) {
    const r = await fetch(imagen.url, { signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`descarga ${r.status}`);
    const original = Buffer.from(await r.arrayBuffer());
    for (const w of [480, 1200]) {
      const s = sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: w === 480 ? 74 : 80 });
      await s.toFile(`${base}-${w}.tmp`);
      await rename(`${base}-${w}.tmp`, `${base}-${w}.webp`);
    }
  }
  return { id: String(imagen.id), grande: `${base}-1200.webp`, pequena: `${base}-480.webp` };
}

export async function enParalelo(lista, n, tarea) {
  const salida = new Array(lista.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < lista.length) { const k = i++; salida[k] = await tarea(lista[k]); }
  }));
  return salida;
}
