// Habla con la aplicación web de Apps Script.
export function abrirHoja({ url, clave }) {
  async function llamar(accion, datos = {}) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ clave, accion, ...datos }),
      signal: AbortSignal.timeout(120_000),
    });
    const texto = await r.text();
    let json;
    try { json = JSON.parse(texto); } catch {
      throw new Error('La hoja no ha devuelto datos. Revisa HOJA_URL y que la aplicación web esté implementada con acceso "Cualquier usuario".');
    }
    if (!json.ok) throw new Error(`La hoja ha respondido: ${json.error}`);
    return json;
  }
  return {
    leer: async () => (await llamar('leer')).filas,
    guardar: (resultados) => llamar('guardar', { resultados }),
  };
}
