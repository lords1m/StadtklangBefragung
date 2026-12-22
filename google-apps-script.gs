/**
 * Empfänger für die Soundscape-Befragung (Google Apps Script).
 * Schreibt jede Antwort als Zeile in das Tabellenblatt „Antworten“ der
 * Google-Tabelle, zu der dieses Skript gehört. Einrichtung: siehe README.md.
 */
const BLATT = 'Antworten';
const SPALTEN = ['id', 'eingang', 'messpunkt', 'phase', 'status', 'pleasant', 'eventful', 'befinden', 'json'];
const MAX_ZEICHEN = 45000; // Eine Zelle fasst höchstens 50 000 Zeichen.

function doPost(e) {
  const text = (e && e.parameter && e.parameter.payload) || '';
  let r = null;
  try { r = JSON.parse(text); } catch (err) { /* wird unten abgelehnt */ }
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || r.consent !== true || text.length > MAX_ZEICHEN) {
    return antwort({ ok: false, error: 'ungueltig' });
  }

  // Gleichzeitige Antworten nacheinander schreiben.
  const sperre = LockService.getScriptLock();
  if (!sperre.tryLock(20000)) return antwort({ ok: false, error: 'ausgelastet' });
  try {
    const blatt = holeBlatt();
    if (schonVorhanden(blatt, r.id)) return antwort({ ok: true, doppelt: true });
    blatt.appendRow([
      zelle(r.id), new Date(), zelle(r.point_name), zelle(r.phase), zelle(r.status),
      zelle(r.iso_pleasant), zelle(r.iso_eventful), zelle(r.wb_index), text
    ]);
    SpreadsheetApp.flush();
    return antwort({ ok: true });
  } catch (err) {
    console.error(err);
    return antwort({ ok: false, error: 'schreibfehler' });
  } finally {
    sperre.releaseLock();
  }
}

/** Beim Öffnen der Adresse im Browser: zeigt nur, dass das Skript erreichbar ist. */
function doGet() {
  return antwort({ ok: true, info: 'Empfänger der Soundscape-Befragung ist erreichbar.' });
}

function holeBlatt() {
  const datei = SpreadsheetApp.getActiveSpreadsheet();
  const blatt = datei.getSheetByName(BLATT) || datei.insertSheet(BLATT);
  if (blatt.getLastRow() === 0) {
    blatt.appendRow(SPALTEN);
    blatt.setFrozenRows(1);
  }
  return blatt;
}

function schonVorhanden(blatt, id) {
  const n = blatt.getLastRow() - 1;
  return n > 0 && blatt.getRange(2, 1, n, 1).getValues().some(z => String(z[0]) === id);
}

/** Text mit führendem Apostroph ablegen, damit nichts als Formel, Zahl oder Datum gedeutet wird. */
function zelle(v) {
  if (v === null || v === undefined || v === '') return '';
  return typeof v === 'number' ? v : "'" + String(v);
}

function antwort(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
