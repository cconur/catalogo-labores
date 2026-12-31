/**
 * Catálogo de Labores de Flores: Instagram -> Google Sheets -> GitHub.
 * Las columnas Categorías, Visible y Precio son tuyas: el script nunca las modifica.
 */
const HOJA = 'Catálogo';
const COLUMNAS = [
  'foto', 'categorias', 'visible', 'precio',
  'categoria_auto', 'motivo', 'precio_auto', 'huella',
  'texto', 'fecha', 'enlace', 'estado', 'id', 'imagenes',
];
const TITULOS = [
  'Foto', 'Categorías (tuya)', 'Visible (sí/no)', 'Precio (tuyo)',
  'Categoría automática', 'Motivo', 'Precio automático', 'Huella',
  'Texto', 'Fecha', 'Enlace', 'Estado', 'ID', 'Imágenes',
];
const COL_AUTO = 5;    // categoria_auto..huella
const COL_ORIGEN = 9;  // texto..imagenes
const GRAPH_IG = 'https://graph.instagram.com';
const GRAPH_FB = 'https://graph.facebook.com';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Catálogo')
    .addItem('1. Configurar', 'configurar')
    .addItem('2. Sincronizar ahora', 'sincronizar')
    .addItem('Publicar la web ahora', 'publicarAhora')
    .addItem('Ver la clave para GitHub', 'verClave')
    .addToUi();
}

function configurar() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const datos = [
    ['IG_TOKEN', 'Token de Instagram'],
    ['IG_USER_ID', 'Identificador numérico de la cuenta de Instagram'],
    ['GITHUB_REPO', 'Repositorio de GitHub (usuario/repositorio)'],
    ['GITHUB_TOKEN', 'Token de GitHub'],
  ];
  for (const [nombre, etiqueta] of datos) {
    const r = ui.prompt(etiqueta, props.getProperty(nombre) ? 'Ya hay uno guardado. Déjalo vacío para conservarlo.' : nombre === 'IG_USER_ID' ? 'Si no lo sabes, déjalo vacío.' : 'Pégalo aquí.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    const valor = r.getResponseText().trim();
    if (valor) {
      props.setProperty(nombre, valor);
      if (nombre === 'IG_TOKEN') props.setProperty('IG_TOKEN_FECHA', String(Date.now()));
    }
  }
  props.setProperty('SHEET_ID', SpreadsheetApp.getActive().getId());
  if (!props.getProperty('CLAVE_API')) props.setProperty('CLAVE_API', Utilities.getUuid() + Utilities.getUuid());
  prepararHoja_();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sincronizar').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sincronizar').timeBased().everyMinutes(30).create();
  ui.alert('Configurado. La hoja se sincronizará cada 30 minutos.');
}

function verClave() {
  SpreadsheetApp.getUi().alert('HOJA_CLAVE', PropertiesService.getScriptProperties().getProperty('CLAVE_API') || 'Ejecuta antes "Configurar".', SpreadsheetApp.getUi().ButtonSet.OK);
}

function publicarAhora() {
  avisarGitHub_();
  SpreadsheetApp.getActive().toast('GitHub está publicando la web. Tarda unos minutos.');
}

/** Tarea programada. */
function sincronizar() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    renovarToken_();
    const publicaciones = leerInstagram_();
    if (!publicaciones.length) throw new Error('Instagram no ha devuelto publicaciones. No se cambia nada.');
    volcar_(publicaciones);
    SpreadsheetApp.flush();
    const props = PropertiesService.getScriptProperties();
    const firma = firma_();
    if (firma !== props.getProperty('FIRMA')) {
      avisarGitHub_();
      props.setProperty('FIRMA', firma); // solo si GitHub ha aceptado el aviso
    }
  } finally {
    lock.releaseLock();
  }
}

/** Punto de acceso de GitHub Actions. */
function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const clave = PropertiesService.getScriptProperties().getProperty('CLAVE_API');
    if (!clave || p.clave !== clave) return json_({ ok: false, error: 'clave incorrecta' });
    if (p.accion === 'leer') return json_({ ok: true, filas: leerFilas_() });
    if (p.accion === 'guardar') {
      const lock = LockService.getScriptLock();
      lock.waitLock(60000);
      try { guardar_(p.resultados); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'acción desconocida' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Instagram ----------

function pedir_(url) {
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const cuerpo = r.getContentText();
  if (r.getResponseCode() !== 200) {
    let mensaje = 'código ' + r.getResponseCode();
    try { mensaje = JSON.parse(cuerpo).error.message; } catch (_) {}
    throw new Error('Instagram: ' + mensaje);
  }
  return JSON.parse(cuerpo);
}

/** Los tokens antiguos (IG...) son de Instagram; los del porfolio empresarial (EAA...), de Facebook. */
function esTokenInstagram_(token) {
  return /^IG/.test(token);
}

/** Solo caducan los tokens de Instagram (60 días); se renuevan cada semana. */
function renovarToken_() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('IG_TOKEN') || '';
  if (!esTokenInstagram_(token)) return;
  if (Date.now() - Number(props.getProperty('IG_TOKEN_FECHA') || 0) < 7 * 864e5) return;
  try {
    const r = pedir_(GRAPH_IG + '/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(token));
    props.setProperties({ IG_TOKEN: r.access_token, IG_TOKEN_FECHA: String(Date.now()) });
  } catch (err) {
    console.warn('No se pudo renovar el token: ' + err.message);
  }
}

/** Dirección de la cuenta de Instagram. Con el token del porfolio hay que averiguar su identificador. */
function cuenta_(token) {
  if (esTokenInstagram_(token)) return GRAPH_IG + '/me';
  const props = PropertiesService.getScriptProperties();
  const guardado = props.getProperty('IG_USER_ID');
  if (guardado) return GRAPH_FB + '/' + guardado;

  const t = encodeURIComponent(token);
  const datos = pedir_(GRAPH_FB + '/debug_token?input_token=' + t + '&access_token=' + t).data || {};
  const ids = [];
  (datos.granular_scopes || []).forEach(p => {
    if (p.scope === 'instagram_basic') (p.target_ids || []).forEach(id => ids.push(String(id)));
  });
  if (ids.length !== 1) {
    throw new Error('No puedo averiguar qué cuenta de Instagram leer. Usa Catálogo > Configurar y escribe su identificador numérico.');
  }
  props.setProperty('IG_USER_ID', ids[0]);
  return GRAPH_FB + '/' + ids[0];
}

/** Lee todas las páginas. Si una falla, lanza error y no se marca nada como borrado. */
function leerInstagram_() {
  const token = PropertiesService.getScriptProperties().getProperty('IG_TOKEN');
  if (!token) throw new Error('Falta el token de Instagram. Usa Catálogo > Configurar.');
  const campos = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{id,media_type,media_url,thumbnail_url}';
  let url = cuenta_(token) + '/media?limit=50&fields=' + encodeURIComponent(campos) + '&access_token=' + encodeURIComponent(token);
  const todo = [];
  while (url) {
    const pagina = pedir_(url);
    for (const m of pagina.data) todo.push(m);
    url = pagina.paging && pagina.paging.next;
  }
  return todo;
}

function imagenesDe_(m) {
  const partes = m.children && m.children.data ? m.children.data : [m];
  return partes
    .map(p => ({ id: String(p.id), url: p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url }))
    .filter(p => p.url);
}

// ---------- Hoja ----------

function hoja_() {
  const libro = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  const h = libro.getSheetByName(HOJA);
  if (!h) throw new Error('No encuentro la pestaña "' + HOJA + '". Usa Catálogo > Configurar.');
  return h;
}

function prepararHoja_() {
  const libro = SpreadsheetApp.getActive();
  if (libro.getSheetByName(HOJA)) return;
  const h = libro.insertSheet(HOJA, 0);
  h.getRange(1, 1, 1, TITULOS.length).setValues([TITULOS]).setFontWeight('bold');
  h.getRange(1, 2, 1, 3).setBackground('#dfe6f0');
  h.setFrozenRows(1);
  h.setColumnWidth(1, 110);
  h.setColumnWidth(2, 170);
  h.setColumnWidth(9, 360);
  h.getRange('B:B').setNumberFormat('@');
  h.getRange('D:D').setNumberFormat('@');
  h.getRange('H:N').setNumberFormat('@');
  h.getRange('I:I').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  h.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['sí', 'no'], true).build());
  h.getRange('B1').setNote('Escribe una o varias categorías separadas por comas. Si la dejas vacía se usa la automática.');
  h.getRange('C1').setNote('Vacío: automático. Los recordatorios no salen en la web hasta que pongas "sí".');
  h.hideColumns(8);
  h.hideColumns(13, 2);
}

function valores_(h) {
  const n = h.getLastRow() - 1;
  return n > 0 ? h.getRange(2, 1, n, COLUMNAS.length).getValues() : [];
}

function leerFilas_() {
  return valores_(hoja_()).filter(v => v[12]).map(v => {
    const f = {};
    COLUMNAS.forEach((c, i) => { if (c !== 'foto') f[c] = v[i] instanceof Date ? v[i].toISOString() : String(v[i]); });
    f.imagenes = JSON.parse(f.imagenes || '[]');
    return f;
  });
}

/** Evita que un texto que empieza por = + - @ se interprete como fórmula. */
function seguro_(t) {
  t = String(t == null ? '' : t);
  return /^[=+\-@']/.test(t) ? "'" + t : t;
}

function volcar_(publicaciones) {
  const h = hoja_();
  const actuales = valores_(h);
  const filaDe = {};
  actuales.forEach((v, i) => { if (v[12]) filaDe[String(v[12])] = i; });

  const origen = actuales.map(v => v.slice(COL_ORIGEN - 1).map(seguro_));
  const fotos = actuales.map(() => ['']);
  origen.forEach(o => { if (o[4]) o[3] = 'borrada'; });
  const nuevas = [];

  for (const m of publicaciones) {
    const imagenes = imagenesDe_(m);
    const datos = [seguro_(m.caption), String(m.timestamp), m.permalink, 'activa', String(m.id), JSON.stringify(imagenes)];
    const foto = imagenes.length ? '=IMAGE("' + imagenes[0].url.replace(/"/g, '%22') + '")' : '';
    const i = filaDe[String(m.id)];
    if (i === undefined) nuevas.push([foto, '', '', '', '', '', '', ''].concat(datos));
    else { origen[i] = datos; fotos[i] = [foto]; }
  }
  if (actuales.length) {
    h.getRange(2, COL_ORIGEN, origen.length, 6).setValues(origen);
    h.getRange(2, 1, fotos.length, 1).setValues(fotos);
  }
  if (nuevas.length) {
    const inicio = actuales.length + 2;
    const faltan = inicio + nuevas.length - 1 - h.getMaxRows();
    if (faltan > 0) h.insertRowsAfter(h.getMaxRows(), faltan);
    h.getRange(inicio, 1, nuevas.length, COLUMNAS.length).setValues(nuevas);
    h.setRowHeights(inicio, nuevas.length, 110);
  }
}

function guardar_(resultados) {
  const h = hoja_();
  const v = valores_(h);
  if (!v.length) return;
  const por = {};
  resultados.forEach(r => { por[r.id] = r; });
  const auto = v.map(f => {
    const r = por[String(f[12])];
    return r ? [r.categoria_auto, r.motivo, r.precio_auto, r.huella].map(seguro_) : f.slice(COL_AUTO - 1, COL_AUTO + 3);
  });
  h.getRange(2, COL_AUTO, auto.length, 4).setValues(auto);
}

/** Resume lo que afecta a la web: publicaciones y tus tres columnas. */
function firma_() {
  const datos = leerFilas_().map(f => [f.id, f.texto, f.estado, f.categorias, f.visible, f.precio, f.imagenes.map(i => i.id)]);
  datos.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(datos), Utilities.Charset.UTF_8));
}

// ---------- GitHub ----------

function avisarGitHub_() {
  const props = PropertiesService.getScriptProperties();
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + props.getProperty('GITHUB_REPO') + '/actions/workflows/publicar.yml/dispatches', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + props.getProperty('GITHUB_TOKEN'), Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() >= 300) throw new Error('GitHub ha respondido ' + r.getResponseCode() + '. Revisa el repositorio y el token.');
}
