/**
 * Replace with your Google Sheet ID.
 * Find it in the sheet URL between /d/ and /edit.
 */
const SPREADSHEET_ID = "PASTE_SPREADSHEET_ID_HERE";

/**
 * This entry point handles all requests from the React app.
 */
function doPost(e) {
  const body = JSON.parse(e.postData.contents || "{}");
  const action = body.action;
  const payload = body.payload || {};

  if (action === "appendRow") return jsonResponse(appendRow(payload.sheetName, payload.row));
  if (action === "getRows") return jsonResponse(getRows(payload.sheetName));

  return jsonResponse({ ok: false, error: "Unknown action" });
}

/**
 * This function appends a JSON object's values to a sheet row.
 */
function appendRow(sheetName, rowObject) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(sheetName);
  if (!sheet) return { ok: false, error: `Sheet not found: ${sheetName}` };

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = headers.map((h) => rowObject[toCamel(h)] || "");
  sheet.appendRow(row);
  return { ok: true };
}

/**
 * This function returns all records as JSON objects.
 */
function getRows(sheetName) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(sheetName);
  if (!sheet) return { ok: false, error: `Sheet not found: ${sheetName}` };
  const values = sheet.getDataRange().getValues();
  const headers = values[0] || [];
  const data = values.slice(1).map((r) => {
    const item = {};
    headers.forEach((h, i) => {
      item[toCamel(h)] = r[i];
    });
    return item;
  });
  return { ok: true, data };
}

/**
 * This helper formats HTTP responses as JSON.
 */
function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * This helper converts sheet headers to camelCase keys.
 */
function toCamel(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .split(" ")
    .filter(Boolean)
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join("");
}
