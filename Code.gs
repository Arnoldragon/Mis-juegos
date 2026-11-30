// === Configuración ===
const API_KEY_SGDB = 'PEGA_AQUI_TU_API_KEY_DE_STEAMGRIDDB';
const CLAVE = 'INVENTA_UNA_CLAVE_LARGA';   // la misma que pegás en la app
const HOJA = 'Juegos';                     // nombre de tu pestaña (si no existe usa la primera)
const LOTE = 8;                            // carátulas a buscar por sincronización
const ST = ['Sin empezar', 'Jugando', 'Completado', 'Abandonado'];
// Columnas: A Nombre | B Portada | C Plataforma | D Estado | E Finalizado | F Enlace | G ID | H Modificado

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(HOJA) || ss.getSheets()[0];
}

// Marca la fila como modificada cuando editás la hoja a mano
function onEdit(e) {
  const r = e.range, sh = r.getSheet();
  if (sh.getName() !== hoja_().getName() || r.getRow() < 2 || r.getColumn() > 6) return;
  sh.getRange(r.getRow(), 8, r.getNumRows(), 1).setValue(Date.now());
}

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.tok !== CLAVE) return out({ ok: false, err: 'Clave incorrecta' });
    if (d.cover) return out({ ok: true, url: buscar_(d.cover) });
    lock.waitLock(20000);
    return out(sincronizar_(d.games || []));
  } catch (err) {
    return out({ ok: false, err: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function sincronizar_(entrantes) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = hoja_(), tz = ss.getSpreadsheetTimeZone(), ahora = Date.now();
  let bor = ss.getSheetByName('_borrados');
  if (!bor) { bor = ss.insertSheet('_borrados'); SpreadsheetApp.setActiveSheet(sh); bor.hideSheet(); }
  if (!sh.getRange(1, 1).getValue()) sh.getRange(1, 1, 1, 8).setValues([['Nombre del Juego', 'Portada', 'Plataforma', 'Estado', 'Finalizado', 'Enlace', 'ID', 'Modificado']]);

  const n = sh.getLastRow() - 1;
  const filas = n > 0 ? sh.getRange(2, 1, n, 8).getValues() : [];
  let juegos = filas.filter(r => String(r[0]).trim()).map(r => ({
    id: String(r[6] || ''), t: String(r[0]).trim(), p: String(r[2] || '').trim(),
    s: estado_(r[3]), f: fecha_(r[4], tz),
    c: /^http/.test(r[5]) ? String(r[5]) : '', nf: r[5] === 'NO ENCONTRADO', u: Number(r[7]) || 0
  }));
  juegos.forEach(g => { if (!g.id) { g.id = Utilities.getUuid().slice(0, 8); g.u = ahora; g._nuevo = true; } });

  const por = {}; juegos.forEach(g => por[g.id] = g);
  const borr = bor.getLastRow() > 0 ? bor.getRange(1, 1, bor.getLastRow(), 2).getValues().map(r => [String(r[0]), Number(r[1])]) : [];
  const nuevosBor = [];

  entrantes.forEach(x => {
    const l = por[x.id];
    if (x.d) {
      if (!l || (x.u || 0) >= l.u) { juegos = juegos.filter(g => g.id !== x.id); delete por[x.id]; nuevosBor.push([x.id, x.u || ahora]); }
      return;
    }
    if (!l) {
      if (borr.some(b => b[0] === x.id && b[1] >= (x.u || 0))) return;
      // Fila de la hoja sin ID que es el mismo juego: se le asigna el ID de la app
      const dup = juegos.find(g => g._nuevo && g.t.toLowerCase() === String(x.t).toLowerCase() && g.p.toLowerCase() === String(x.p || '').toLowerCase());
      if (dup) { delete por[dup.id]; dup.id = x.id; dup._nuevo = false; por[x.id] = dup; if (!dup.c && /^http/.test(x.c)) dup.c = x.c; return; }
      const g = { id: x.id, t: String(x.t), p: x.p || '', s: x.s || 0, f: x.f || '', c: /^http/.test(x.c) ? x.c : '', nf: false, u: x.u || ahora };
      juegos.push(g); por[g.id] = g;
    } else if ((x.u || 0) > l.u) {
      l.t = String(x.t); l.p = x.p || ''; l.s = x.s || 0; l.f = x.f || ''; if (/^http/.test(x.c)) l.c = x.c; l.u = x.u;
    }
  });

  // Carátulas faltantes (un lote por sincronización)
  let hechos = 0, pend = 0, cerr = '';
  const t0 = Date.now();
  juegos.forEach(g => {
    if (g.c || g.nf) return;
    if (!cerr && hechos < LOTE && Date.now() - t0 < 60000) {
      try {
        const u = buscar_(g.t);
        if (u) g.c = u; else g.nf = true;
        g.u = ahora; hechos++;
      } catch (err) { cerr = err.message; pend++; }
    } else pend++;
  });

  juegos.sort((a, b) => a.t.localeCompare(b.t, 'es', { sensitivity: 'base', numeric: true }));

  // Escribir la hoja
  if (n > 0) sh.getRange(2, 1, n, 8).clearContent();
  const m = juegos.length;
  if (m) {
    sh.getRange(2, 1, m, 8).setValues(juegos.map(g => [g.t, '', g.p, ST[g.s], g.f ? fechaDate_(g.f) : '', g.c || (g.nf ? 'NO ENCONTRADO' : ''), g.id, g.u]));
    sh.getRange(2, 2, m, 1).setFormulas(juegos.map((g, i) => ['=IF(LEFT(F' + (i + 2) + ',4)="http",IMAGE(F' + (i + 2) + ',4,150,100),"")']));
    sh.getRange(2, 5, m, 1).setNumberFormat('d/M/yyyy');
    sh.setRowHeights(2, m, 155); sh.setColumnWidth(2, 105);
  }
  if (nuevosBor.length) bor.getRange(bor.getLastRow() + 1, 1, nuevosBor.length, 2).setValues(nuevosBor);

  return {
    ok: true,
    games: juegos.map(g => ({ id: g.id, t: g.t, p: g.p, s: g.s, f: g.f, c: g.c, u: g.u })),
    del: borr.concat(nuevosBor).slice(-500), pend: pend, prog: hechos, cerr: cerr
  };
}

function buscar_(titulo) {
  const base = 'https://www.steamgriddb.com/api/v2';
  const o = { headers: { Authorization: 'Bearer ' + API_KEY_SGDB }, muteHttpExceptions: true };
  const get = u => {
    const r = UrlFetchApp.fetch(base + u, o), c = r.getResponseCode();
    if (c === 404) return [];
    if (c !== 200) throw new Error('SteamGridDB respondió ' + c + ' (revisá la API key)');
    return JSON.parse(r.getContentText()).data || [];
  };
  const juegos = get('/search/autocomplete/' + encodeURIComponent(titulo));
  if (!juegos.length) return null;
  const grids = get('/grids/game/' + juegos[0].id + '?dimensions=600x900&types=static');
  return grids.length ? (grids[0].thumb || grids[0].url) : null;
}

function estado_(v) {
  const i = ST.indexOf(String(v).trim()); if (i >= 0) return i;
  v = String(v).toLowerCase();
  if (/complet|termin|final/.test(v)) return 2;
  if (/jug|curso/.test(v)) return 1;
  if (/abandon/.test(v)) return 3;
  return 0;
}

function fecha_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  v = String(v || '').trim();
  let m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}

function fechaDate_(iso) {
  const a = iso.split('-');
  return new Date(+a[0], +a[1] - 1, +a[2]);
}
