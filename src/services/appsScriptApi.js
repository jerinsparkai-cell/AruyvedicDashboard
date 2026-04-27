/**
 * This service sends and receives records from Google Apps Script.
 * Keep the API URL in one place so non-developers can update easily.
 */
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxNAYkB50H5v9oJkuXdZeHOQx4qc14d2jUOvn0DcR4wXWVnLH6dKdLnBYULk4pVhN6iDQ/exec";

/**
 * This helper calls Apps Script with an action and payload.
 */
export const callAppsScript = async (action, payload = {}) => {
  if (APPS_SCRIPT_URL.includes("PASTE_YOUR")) {
    console.warn("Apps Script URL is not configured yet.");
    return { ok: true, localMode: true, data: payload };
  }

  const response = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, payload }),
  });

  return response.json();
};

/**
 * This function stores one row in a named Google Sheet tab.
 */
export const appendSheetRow = (sheetName, row) =>
  callAppsScript("appendRow", { sheetName, row });

/**
 * This function fetches all rows from a named Google Sheet tab.
 */
export const getSheetRows = (sheetName) =>
  callAppsScript("getRows", { sheetName });
