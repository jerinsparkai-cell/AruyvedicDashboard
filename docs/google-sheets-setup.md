# Google Sheets Setup (Exact Tabs + Columns)

Create one Google Sheet and add these tabs exactly:

## `Patients`
`UMRN | Full Name | Emirates ID | DOB | Phone | Email | Insurance Provider | Policy Number | Created By | Created Date | Consent Given`

## `PreAuthorizations`
`PreAuth ID | UMRN | Patient Name | Insurer | Policy No | Treatment | Est. Amount | Submitted Date | Reference No | Status | Approved Amount | Approved By | Notes | Created By`

## `Invoices`
`Invoice No | UMRN | Patient Name | Visit Date | Treatment | CPT Code | ICD-10 | Therapist | DHA License | Sessions | Unit Cost | Subtotal | VAT Amount | Total AED | PreAuth Ref | Insurance Liable | Patient Liable | Payment Method | Status | Created By`

## `InsuranceClaims`
`Claim ID | Invoice No | Patient Name | Insurer | Submitted Date | Claim Amount | Approved Amount | Status | Days Open | EOB Uploaded | Rejection Reason | Resubmission Count | Last Updated By`

## `AuditLog`
`Timestamp | User | Role | Action | Record Type | Record ID | Old Value | New Value`

## Steps
1. Open Google Sheets and create a new spreadsheet named `Ayur Admin Data`.
2. Add all tabs above with exact names and column order.
3. Open `Extensions > Apps Script`.
4. Paste the `apps-script/Code.gs` file from this project.
5. In script editor, set `SPREADSHEET_ID`.
6. Deploy as web app (`Execute as Me`, `Anyone with the link`).
7. Copy deployment URL and paste it into `src/services/appsScriptApi.js`.
