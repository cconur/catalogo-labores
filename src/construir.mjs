import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const LETRAS = ['mynerve', 'sacramento', 'over-the-rainbow', 'questrial', 'oooh-baby', 'charmonman', 'kalam', 'ms-madi', 'charm', 'licorice'];
const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Quita el bloque final de hashtags y saca un título de la primera línea. */
export function limpiarTexto(caption) {
  const texto = String(caption ?? '').replace(/(?:\s*#[\p{L}\p{N}_]+)+\s*$/u, '').trim();
  const primera = texto.split('\n').map((l) => l.replace(/#/g, '').trim()).find((l) => /\p{L}/u.test(l)) ?? '';
  const titulo = primera.length > 70 ? `${primera.slice(0, 68).replace(/\s+\S*$/, '')}…` : primera;
  return { texto, titulo };
}

/** piezas: [{ id, titulo, texto, categorias, precio, enlace, fecha, imagenes:[{id,grande,pequena}] }] */
export async function construir(piezas, config, destino = 'dist') {
  await rm(destino, { recursive: true, force: true });
  await mkdir(`${destino}/img`, { recursive: true });
  await mkdir(`${destino}/fuentes`, { recursive: true });
  for (const f of ['estilo.css', 'catalogo.js', 'logo.webp', 'icono.png']) await cp(`web/${f}`, `${destino}/${f}`);
  // Los configuradores solo se publican si están sus imágenes y sus letras.
  const letras = LETRAS.map((l) => [`${l}-latin-400-normal.woff2`, `node_modules/@fontsource/${l}/files/${l}-latin-400-normal.woff2`]);
  const configurador = Boolean(config.recordatorios) && ['web/recordatorios/lazo-1.webp', ...letras.map(([, r]) => r)].every((r) => existsSync(r));
  let piezasPropias = [];
  if (configurador) {
    for (const f of ['recordatorios', 'recordatorios.css', 'recordatorios.js', 'disenar.css', 'disenar.js']) await cp(`web/${f}`, `${destino}/${f}`, { recursive: true });
    for (const [n, r] of letras) await cp(r, `${destino}/fuentes/${n}`);
    await writeFile(`${destino}/recordatorios.json`, JSON.stringify(config.recordatorios));
    piezasPropias = JSON.parse(await readFile('configuradores.json', 'utf8')).configuradores;
    const recordatorios = Math.min(...config.recordatorios.formatos.map((x) => x.precio));
    await writeFile(`${destino}/configuradores.json`, JSON.stringify({ configuradores: piezasPropias, recordatorios }));
  } else {
    console.warn('Configuradores desactivados: faltan sus imágenes o sus letras.');
  }
  for (const [paquete, peso] of [['bellota-text', 400], ['bellota-text', 700]]) {
    const n = `${paquete}-latin-${peso}-normal.woff2`;
    await cp(`node_modules/@fontsource/${paquete}/files/${n}`, `${destino}/fuentes/${n}`);
  }
  for (const p of piezas) for (const i of p.imagenes) {
    await cp(i.grande, `${destino}/img/${i.id}-1200.webp`);
    await cp(i.pequena, `${destino}/img/${i.id}-480.webp`);
  }
  for (const pagina of configurador ? ['index.html', 'recordatorios.html', 'disenar.html'] : ['index.html']) {
    const html = (await readFile(`web/${pagina}`, 'utf8'))
      .replaceAll('{{nombre}}', () => escapar(config.nombre))
      .replaceAll('{{descripcion}}', () => escapar(config.descripcion))
      .replaceAll('{{cuenta}}', () => escapar(config.cuenta));
    await writeFile(`${destino}/${pagina}`, html);
  }
  await writeFile(`${destino}/.nojekyll`, '');
  await writeFile(`${destino}/catalogo.json`, JSON.stringify({
    cuenta: config.cuenta,
    // Accesos: en qué categoría (y tipo) aparece cada configurador.
    configuradores: configurador ? [
      ...piezasPropias.map((c) => ({ texto: c.boton, url: `disenar.html#${c.id}`, categoria: c.categoria, etiqueta: c.etiqueta ?? '' })),
      { texto: 'Diseña tu recordatorio', url: 'recordatorios.html', categoria: 'Recordatorios', etiqueta: '' },
    ] : [],
    categorias: config.categorias.map((c) => c.nombre),
    etiquetas: Object.fromEntries(config.categorias.map((c) => [c.nombre, Object.keys(c.etiquetas ?? {})])),
    piezas: piezas.map((p) => ({ ...p, imagenes: p.imagenes.map((i) => i.id) })),
  }));
}
