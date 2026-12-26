// Prueba SigLIP con las fotos de fotos-prueba/, sin mirar ningún texto.
import { readFile, readdir } from 'node:fs/promises';
import { clasificarVision } from './clasificar.mjs';
import { puntuar } from './vision.mjs';

const config = JSON.parse(await readFile('config.json', 'utf8'));
const fotos = (await readdir('fotos-prueba').catch(() => [])).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
if (!fotos.length) { console.log('Pon algunas fotos en la carpeta fotos-prueba/ y repite.'); process.exit(1); }
for (const f of fotos) {
  const p = await puntuar(`fotos-prueba/${f}`, config);
  const r = clasificarVision(p, '', config.confianzaMinima);
  console.log(`\n${f}: ${r.categorias.join(', ')} (${r.motivo})`);
  for (const [n, v] of Object.entries(p).sort((a, b) => b[1] - a[1])) console.log(`   ${(v * 100).toFixed(0).padStart(3)}%  ${n}`);
}
