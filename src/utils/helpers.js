/**
 * This file keeps tiny reusable helpers so form code stays readable.
 */
export const formatAED = (value = 0) =>
  new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

/**
 * This function always returns dates in UAE format DD/MM/YYYY.
 */
export const formatDateDubai = (dateLike = new Date()) => {
  const date = new Date(dateLike);
  return date.toLocaleDateString("en-GB", { timeZone: "Asia/Dubai" });
};

/**
 * This function returns a UAE timezone timestamp for audit records.
 */
export const timestampDubai = () =>
  new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    hour12: false,
  });

/**
 * This helper creates IDs with a readable prefix.
 */
export const buildId = (prefix) =>
  `${prefix}-${Date.now().toString().slice(-8)}`;

/**
 * This function gives invoice numbers in INV-2024-001 style.
 */
export const makeInvoiceNumber = (count) => {
  const year = new Date().getFullYear();
  return `INV-${year}-${String(count + 1).padStart(3, "0")}`;
};
