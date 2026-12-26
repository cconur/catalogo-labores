// SigLIP en la CPU de GitHub Actions. El modelo se descarga una vez y queda en caché.
let clasificador;

export async function puntuar(rutaImagen, config) {
  if (!clasificador) {
    const { pipeline, env } = await import('@huggingface/transformers');
    env.cacheDir = './cache/modelo';
    clasificador = await pipeline('zero-shot-image-classification', config.modelo, { dtype: 'q8' });
  }
  const grupo = new Map();
  for (const c of config.categorias) for (const f of c.vision) grupo.set(f, c.nombre);
  for (const f of config.visionOtros) grupo.set(f, 'otros');

  const salida = await clasificador(rutaImagen, [...grupo.keys()], { hypothesis_template: '{}' });
  const total = salida.reduce((s, x) => s + x.score, 0) || 1;
  const puntos = {};
  for (const { label, score } of salida) puntos[grupo.get(label)] = (puntos[grupo.get(label)] ?? 0) + score / total;
  return puntos;
}
