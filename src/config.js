export const DHA_CONFIG = {
  facilityLicenseNumber: "DHA-FAC-882771",
  icd10Codes: ["M54.5", "M79.1", "G44.2", "R53.8", "M25.5", "F41.1"],
  cptCatalog: [
    { treatment: "Panchakarma", code: "97124", unitCost: 450 },
    { treatment: "Shirodhara", code: "97026", unitCost: 380 },
    { treatment: "Abhyanga", code: "97140", unitCost: 320 },
    { treatment: "Kati Basti", code: "97110", unitCost: 290 },
    { treatment: "Nasya", code: "30999", unitCost: 210 },
    { treatment: "Udvartana", code: "97039", unitCost: 260 },
    { treatment: "Custom", code: "99999", unitCost: 300 },
  ],
};

export const INSURERS = [
  "Daman",
  "AXA",
  "Neuron",
  "Thiqa",
  "ADNIC",
  "MSH",
  "Self-pay",
  "Other",
];

export const ROLE_PASSWORDS = {
  Admin: "Admin@123",
  Staff: "Staff@123",
  Viewer: "Viewer@123",
};
