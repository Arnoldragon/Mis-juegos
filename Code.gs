// Pegar en: Google Sheets > Extensiones > Apps Script
const CLAVE = 'CAMBIA-ESTA-CLAVE';           // la misma que pondrás en la app
const SGDB_KEY = 'PEGA-AQUI-TU-API-KEY-DE-STEAMGRIDDB'; // gratis, ver README
const ESTADOS = ['Sin empezar','Jugando','Completado','Abandonado'];
const COLS = ['id','titulo','plataforma','estado','finalizado','caratula','actualizado','eliminado'];

function hoja_() {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName('Juegos');
  if (!h) { h = ss.insertSheet('Juegos'); h.appendRow(COLS); h.getRange('E:E').setNumberFormat('@'); }
  return h;
}
function leer_() {
  const v = hoja_().getDataRange().getValues(); v.shift();
  return v.filter(r => r[0]).map(r => ({
    id: String(r[0]), t: String(r[1]), p: String(r[2]),
    s: Math.max(0, ESTADOS.indexOf(r[3])),
    f: r[4] instanceof Date ? Utilities.formatDate(r[4], 'UTC', 'yyyy-MM-dd') : String(r[4] || ''),
    c: String(r[5] || ''), u: Number(r[6]) || 0, d: r[7] === true || r[7] === 'TRUE'
  }));
}
function doGet() { return ContentService.createTextOutput('Mis juegos: servicio activo'); }
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  try {
    const b0 = JSON.parse(e.postData.contents);
    if (b0.action === 'cover') return out(b0.token !== CLAVE ? { error: 'clave incorrecta' } : portada_(b0.title));
  } catch (err) { return out({ error: String(err) }); }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== CLAVE) return out({ error: 'clave incorrecta' });
    const por = {}; leer_().forEach(g => por[g.id] = g);
    (body.games || []).forEach(g => { const l = por[g.id]; if (!l || (g.u || 0) > l.u) por[g.id] = g; });
    const todos = Object.keys(por).map(k => por[k]);
    const h = hoja_(); h.clearContents();
    h.getRange(1, 1, 1, COLS.length).setValues([COLS]);
    h.getRange('E:E').setNumberFormat('@');
    if (todos.length) h.getRange(2, 1, todos.length, COLS.length).setValues(
      todos.map(g => [g.id, g.t, g.p, ESTADOS[g.s] || ESTADOS[0], g.f || '', (g.c || '').slice(0, 45000), g.u || 0, !!g.d]));
    return out({ games: todos });
  } catch (err) { return out({ error: String(err) }); }
  finally { lock.releaseLock(); }
}

function portada_(titulo) {
  if (!SGDB_KEY || SGDB_KEY.indexOf('PEGA') === 0) return { error: 'Falta la API key de SteamGridDB en el script' };
  const o = { headers: { Authorization: 'Bearer ' + SGDB_KEY }, muteHttpExceptions: true };
  const base = 'https://www.steamgriddb.com/api/v2';
  const r = JSON.parse(UrlFetchApp.fetch(base + '/search/autocomplete/' + encodeURIComponent(titulo), o).getContentText());
  if (!r.success || !r.data.length) return { error: 'No encontré ese juego en SteamGridDB' };
  const g = JSON.parse(UrlFetchApp.fetch(base + '/grids/game/' + r.data[0].id + '?dimensions=600x900&types=static', o).getContentText());
  if (!g.success || !g.data.length) return { error: 'Ese juego no tiene carátula vertical' };
  return { url: g.data[0].thumb || g.data[0].url };
}
