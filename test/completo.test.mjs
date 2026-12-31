// Recorrido completo con Google, Instagram y GitHub simulados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, cpSync, mkdtempSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import vm from 'node:vm';
import sharp from 'sharp';

test('Instagram -> hoja -> clasificación -> web', async () => {
  const jpg = await sharp({ create: { width: 800, height: 1000, channels: 3, background: '#cfd8e6' } }).jpeg().toBuffer();
  let gas;
  const servidor = createServer((q, r) => {
    if (q.method === 'GET') return r.end(jpg);
    let b = ''; q.on('data', (d) => { b += d; }).on('end', () => r.end(gas.doPost({ postData: { contents: b } })));
  });
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${servidor.address().port}`;

  let celdas = [Array(14).fill('')];
  const hoja = {
    getLastRow: () => celdas.length, getMaxRows: () => 1000, setRowHeights() {}, insertRowsAfter() {},
    getRange: (f, c, n, m) => ({
      getValues: () => celdas.slice(f - 1, f - 1 + n).map((x) => x.slice(c - 1, c - 1 + m)),
      setValues: (v) => v.forEach((x, i) => {
        celdas[f - 1 + i] ??= Array(14).fill('');
        x.forEach((y, j) => { celdas[f - 1 + i][c - 1 + j] = typeof y === 'string' && y.startsWith("'") ? y.slice(1) : y; });
      }),
    }),
  };
  const props = { IG_TOKEN: 'IGt', IG_TOKEN_FECHA: '0', GITHUB_REPO: 'a/b', GITHUB_TOKEN: 'g', CLAVE_API: 'k', SHEET_ID: 's' };
  const media = (id, caption, extra = {}) => ({ id, caption, media_type: 'IMAGE', media_url: `${url}/${id}.jpg`, permalink: `https://instagram.com/p/${id}`, timestamp: `2026-12-0${id}T10:00:00+0000`, ...extra });
  let posts = [
    media('1', 'Pañuelo de bautizo. 25 €'),
    media('2', '=Rosario para la boda de R y J.A'),
    media('3', 'Recordatorios de bautizo'),
    media('4', undefined, { media_type: 'CAROUSEL_ALBUM', children: { data: [{ id: '41', media_type: 'IMAGE', media_url: `${url}/41.jpg` }, { id: '42', media_type: 'VIDEO', thumbnail_url: `${url}/42.jpg` }] } }),
  ];
  let avisos = 0, falla = false;
  const resp = (c, o) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(o) });
  gas = vm.createContext({
    console, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, setProperties: (o) => Object.assign(props, o) }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => hoja }), flush() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => t }) },
    Utilities: { DigestAlgorithm: {}, Charset: {}, computeDigest: (_, t) => createHash('sha256').update(t).digest(), base64Encode: (b) => b.toString('base64') },
    UrlFetchApp: { fetch: (u) => {
      if (u.includes('api.github.com')) { avisos++; return resp(204, {}); }
      if (u.includes('refresh_access_token')) return resp(200, { access_token: 'IGt2' });
      if (u.includes('pagina=2')) return falla ? resp(500, { error: { message: 'fallo' } }) : resp(200, { data: posts.slice(2) });
      return resp(200, { data: posts.slice(0, 2), paging: { next: 'https://graph.instagram.com/x?pagina=2' } });
    } },
  });
  vm.runInContext(readFileSync('apps-script/Codigo.gs', 'utf8'), gas);

  gas.sincronizar();
  assert.equal(props.IG_TOKEN, 'IGt2');
  assert.equal(celdas.length, 5);
  assert.equal(avisos, 1);
  assert.equal(JSON.parse(gas.doPost({ postData: { contents: '{"clave":"x","accion":"leer"}' } })).ok, false);

  // El modelo no está disponible en la prueba: la publicación sin texto debe quedar en REVISAR.
  const dir = mkdtempSync(join(tmpdir(), 'cat-'));
  for (const f of ['src', 'web', 'config.json', 'clasificacion-inicial.json', 'etiquetas-iniciales.json', 'configuradores.json', 'package.json']) cpSync(f, join(dir, f), { recursive: true });
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
  const cfg = JSON.parse(readFileSync('config.json', 'utf8'));
  const { writeFileSync } = await import('node:fs');
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ ...cfg, modelo: 'no/existe' }));
  writeFileSync(join(dir, 'src/vision.mjs'), 'export async function puntuar() { throw new Error("sin modelo"); }');
  const publicar = async () => {
    await promisify(execFile)('node', ['src/publicar.mjs'], { cwd: dir, env: { ...process.env, HOJA_URL: url, HOJA_CLAVE: 'k' } });
    return JSON.parse(readFileSync(join(dir, 'dist/catalogo.json'), 'utf8')).piezas;
  };
  let piezas = await publicar();
  assert.deepEqual(piezas.map((p) => [p.id, p.categorias, p.precio]), [['3', ['Recordatorios'], ''], ['2', ['Cintas de ramo'], ''], ['1', ['Pañuelos'], '25 €']]);
  assert.equal(piezas[1].texto, '=Rosario para la boda de R y J.A');
  assert.equal(celdas[4][4], 'REVISAR');

  // El configurador se publica entero o no se publica.
  const { configuradores } = JSON.parse(readFileSync(join(dir, 'dist/catalogo.json'), 'utf8'));
  for (const f of ['recordatorios.html', 'recordatorios.js', 'recordatorios.json', 'disenar.html', 'configuradores.json', 'recordatorios/lazo-1.webp', 'fuentes/sacramento-latin-400-normal.woff2']) {
    assert.equal(existsSync(join(dir, 'dist', f)), configuradores.length > 0, f);
  }

  // Clasificar no debe provocar otro aviso; corregir a mano, sí.
  gas.sincronizar(); assert.equal(avisos, 1);
  celdas[4][1] = 'virgencitas';
  celdas[3][2] = 'sí';
  gas.sincronizar(); assert.equal(avisos, 2);
  assert.equal(celdas[4][1], 'virgencitas');
  piezas = await publicar();
  assert.deepEqual(piezas.map((p) => p.id), ['4', '3', '2', '1']);
  assert.deepEqual(piezas[0].imagenes, ['41', '42']);

  // Si falla una página no se borra nada; si se borra una publicación, desaparece.
  falla = true;
  assert.throws(() => gas.sincronizar(), /fallo/);
  assert.ok(celdas.slice(1).every((c) => c[11] === 'activa'));
  falla = false;
  posts = posts.filter((p) => p.id !== '1');
  gas.sincronizar();
  piezas = await publicar();
  assert.deepEqual(piezas.map((p) => p.id), ['4', '3', '2']);
  assert.ok(!existsSync(join(dir, 'dist/img/1-480.webp')));
  servidor.close();
});
