import { buildId, formatDateDubai, makeInvoiceNumber } from "../utils/helpers";

export const therapists = [
  { name: "Dr. Sana Kareem", dhaLicense: "DHA-P-33451" },
  { name: "Dr. Meera Nair", dhaLicense: "DHA-P-76812" },
  { name: "Dr. Rohan Iyer", dhaLicense: "DHA-P-55210" },
];

export const users = [
  { username: "admin", role: "Admin" },
  { username: "reception1", role: "Staff" },
  { username: "auditor", role: "Viewer" },
];

export const initialState = {
  patients: [],
  preAuths: [],
  invoices: [
    {
      invoiceNo: makeInvoiceNumber(0),
      patientName: "Ayesha Noor",
      insurer: "Daman",
      totalAed: 840,
      approvedAmount: 500,
      status: "Pending",
      submittedDate: formatDateDubai(new Date()),
      umrn: buildId("UMRN"),
    },
  ],
  claims: [],
  auditLog: [],
};
