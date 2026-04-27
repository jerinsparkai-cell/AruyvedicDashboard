import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import LoginScreen from "./components/LoginScreen";
import RevenueDashboard from "./components/RevenueDashboard";
import { DHA_CONFIG, INSURERS } from "./config";
import { initialState, therapists } from "./data/seed";
import { appendSheetRow } from "./services/appsScriptApi";
import {
  buildId,
  formatAED,
  formatDateDubai,
  makeInvoiceNumber,
  timestampDubai,
} from "./utils/helpers";

const preAuthStatuses = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Partial Approval",
  "Pending More Info",
];
const treatments = DHA_CONFIG.cptCatalog.map((item) => item.treatment);
const navItems = ["Dashboard", "Phase 1", "Phase 2", "Audit Log"];

function App() {
  const [user, setUser] = useState(null);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [store, setStore] = useState(initialState);
  const [selectedPreAuthId, setSelectedPreAuthId] = useState("");
  const [adminDeletePassword, setAdminDeletePassword] = useState("");
  const [phase1Step, setPhase1Step] = useState(0);
  const [showRoleInfo, setShowRoleInfo] = useState(false);

  const logAction = (action, recordType, recordId, oldValue, newValue) => {
    const log = {
      timestamp: timestampDubai(),
      user: user?.username || "system",
      role: user?.role || "System",
      action,
      recordType,
      recordId,
      oldValue: JSON.stringify(oldValue || {}),
      newValue: JSON.stringify(newValue || {}),
    };
    setStore((prev) => ({ ...prev, auditLog: [log, ...prev.auditLog] }));
    appendSheetRow("AuditLog", log);
  };

  const selectedPreAuth = useMemo(
    () => store.preAuths.find((p) => p.preAuthId === selectedPreAuthId),
    [selectedPreAuthId, store.preAuths]
  );

  if (!user) return <LoginScreen onLogin={setUser} />;

  const canWrite = user.role !== "Viewer";
  const canDelete = user.role === "Admin";

  const handleIntakeSubmit = (event) => {
    event.preventDefault();
    if (!canWrite) return;
    const f = new FormData(event.currentTarget);
    const row = {
      umrn: buildId("UMRN"),
      fullName: f.get("fullName"),
      emiratesId: f.get("emiratesId"),
      dob: f.get("dob"),
      phone: f.get("phone"),
      email: f.get("email"),
      insuranceProvider: f.get("insuranceProvider"),
      policyNumber: f.get("policyNumber"),
      createdBy: user.username,
      createdDate: formatDateDubai(),
      consentGiven: f.get("consentGiven") === "on" ? "Yes" : "No",
    };

    const duplicate = store.patients.find(
      (p) => p.emiratesId === row.emiratesId || p.phone === row.phone
    );
    if (duplicate) return alert("Duplicate alert: Emirates ID or phone already exists.");
    if (row.consentGiven !== "Yes") return alert("Consent is required.");

    setStore((prev) => ({ ...prev, patients: [row, ...prev.patients] }));
    appendSheetRow("Patients", row);
    logAction("Create", "Patient", row.umrn, null, row);
    event.currentTarget.reset();
  };

  const handlePreAuthSubmit = (event) => {
    event.preventDefault();
    if (!canWrite) return;
    const f = new FormData(event.currentTarget);
    const row = {
      preAuthId: buildId("PA"),
      patientName: f.get("patientName"),
      insurer: f.get("insurer"),
      policyNo: f.get("policyNo"),
      treatment: f.get("treatment"),
      estAmount: Number(f.get("estAmount") || 0),
      submittedDate: f.get("submittedDate"),
      referenceNo: f.get("referenceNo"),
      status: f.get("status"),
      approvedAmount: Number(f.get("approvedAmount") || 0),
      createdBy: user.username,
    };
    setStore((prev) => ({ ...prev, preAuths: [row, ...prev.preAuths] }));
    appendSheetRow("PreAuthorizations", row);
    logAction("Create", "PreAuth", row.preAuthId, null, row);
    event.currentTarget.reset();
  };

  const handleInvoiceSubmit = (event) => {
    event.preventDefault();
    if (!canWrite) return;
    const f = new FormData(event.currentTarget);
    const treatment = f.get("treatment");
    const cpt = DHA_CONFIG.cptCatalog.find((c) => c.treatment === treatment);
    const sessions = Number(f.get("sessions") || 1);
    const subtotal = sessions * (cpt?.unitCost || 0);
    const vatAmount = subtotal * 0.05;
    const totalAed = subtotal + vatAmount;
    const approvedAmount = Number(f.get("approvedAmount") || 0);
    const preAuthStatus = f.get("preAuthStatus");

    if (preAuthStatus === "Rejected") {
      alert("Invoice blocked: Pre-Auth was rejected. Appeal or convert to self-pay.");
      return;
    }

    const invoice = {
      invoiceNo: makeInvoiceNumber(store.invoices.length),
      patientName: f.get("patientName"),
      umrn: f.get("umrn"),
      visitDate: f.get("visitDate"),
      treatment,
      cptCode: cpt?.code || "",
      icd10: f.get("icd10"),
      therapist: f.get("therapist"),
      dhaLicense: therapists.find((t) => t.name === f.get("therapist"))?.dhaLicense || "",
      sessions,
      unitCost: cpt?.unitCost || 0,
      subtotal,
      vatAmount,
      totalAed,
      preAuthRef: f.get("preAuthRef"),
      approvedAmount,
      insuranceLiable: approvedAmount,
      patientLiable: totalAed - approvedAmount,
      paymentMethod: f.get("paymentMethod"),
      status: "Created",
      createdBy: user.username,
    };
    setStore((prev) => ({ ...prev, invoices: [invoice, ...prev.invoices] }));
    appendSheetRow("Invoices", invoice);
    logAction("Create", "Invoice", invoice.invoiceNo, null, invoice);
    event.currentTarget.reset();
  };

  const exportInvoicePdf = (invoice) => {
    const doc = new jsPDF();
    doc.text(`Invoice: ${invoice.invoiceNo}`, 14, 14);
    autoTable(doc, {
      startY: 22,
      body: [
        ["Patient", invoice.patientName],
        ["UMRN", invoice.umrn],
        ["DHA Facility License", DHA_CONFIG.facilityLicenseNumber],
        ["Therapist DHA License", invoice.dhaLicense],
        ["ICD-10", invoice.icd10],
        ["CPT", invoice.cptCode],
        ["Total", formatAED(invoice.totalAed)],
      ],
    });
    doc.save(`${invoice.invoiceNo}.pdf`);
  };

  const exportAgingExcel = () => {
    const ws = XLSX.utils.json_to_sheet(store.claims);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ClaimAging");
    XLSX.writeFile(wb, "claim-aging-report.xlsx");
  };

  const deleteInvoice = (invoiceNo) => {
    if (!canDelete) return;
    if (adminDeletePassword !== "Admin@123") return alert("Invalid admin delete password.");
    const target = store.invoices.find((i) => i.invoiceNo === invoiceNo);
    setStore((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.invoiceNo !== invoiceNo),
    }));
    logAction("Delete", "Invoice", invoiceNo, target, null);
  };

  return (
    <div className="lux-shell">
      <aside className="lux-sidebar">
        <h1 className="lux-brand">Ayur Minar</h1>
        <p className="lux-subtitle">Wellness Centre Admin</p>
        <div className="mt-4 text-xs text-[#d8ccb7]">
          {user.username} ({user.role})
        </div>
        <nav className="lux-nav">
          {navItems.map((item) => (
            <button
              key={item}
              onClick={() => setActiveNav(item)}
              className={`lux-nav-btn ${activeNav === item ? "active" : ""}`}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="lux-main">
        {activeNav === "Dashboard" && (
          <RevenueDashboard
            invoices={store.invoices}
            preAuths={store.preAuths}
            claims={store.claims}
          />
        )}

        {activeNav === "Phase 1" && (
          <div className="phase1-wrap">
            <section className="app-card p-6">
              <h2 className="phase1-title">Phase 1 Operations</h2>
              <p className="phase1-subtitle">
                Complete each step to register a patient and generate a compliant invoice
              </p>
              <div className="phase1-kpi-row">
                <div className="phase1-kpi-pill"><span>Patients</span><strong>{store.patients.length}</strong></div>
                <div className="phase1-kpi-pill"><span>Pre-Auths</span><strong>{store.preAuths.length}</strong></div>
                <div className="phase1-kpi-pill"><span>Invoices</span><strong>{store.invoices.length}</strong></div>
                <div className="phase1-kpi-pill"><span>Pending Actions</span><strong>{store.preAuths.filter((p) => p.status === "Pending More Info").length}</strong></div>
              </div>

              <div className="phase1-stepper">
                {[
                  "DHA Compliance",
                  "Pre-Authorization",
                  "Patient Intake",
                  "Invoice & Billing",
                ].map((label, index) => (
                  <div key={label} className="phase1-step-item">
                    <button
                      type="button"
                      className={`phase1-step-node ${
                        phase1Step === index ? "active" : phase1Step > index ? "done" : ""
                      }`}
                      onClick={() => setPhase1Step(index)}
                    >
                      {phase1Step > index ? "✓" : index + 1}
                    </button>
                    <p className={`phase1-step-label ${phase1Step === index ? "active" : ""}`}>
                      {label}
                    </p>
                    {index < 3 && (
                      <span className={`phase1-step-line ${phase1Step > index ? "done" : ""}`} />
                    )}
                  </div>
                ))}
              </div>
            </section>

            {phase1Step === 0 && (
              <section className="phase1-panel">
                <div className="phase1-panel-head">
                  <h3>🏥 DHA Compliance Fields</h3>
                  <p>Required fields shown on every invoice and insurance claim.</p>
                </div>
                <div className="phase1-divider" />
                <div className="phase1-info-chip">
                  <strong>🔒 Facility License (Locked):</strong> {DHA_CONFIG.facilityLicenseNumber}
                </div>
                <div className="phase1-green-info">✓ ICD-10 searchable diagnosis code list loaded from settings.</div>
                <div className="phase1-green-info">✓ CPT procedure code is auto-mapped from selected treatment profile.</div>
                <button className="btn-primary mt-4 w-full" onClick={() => setPhase1Step(1)}>
                  Continue to Pre-Authorization →
                </button>
              </section>
            )}

            {phase1Step === 1 && (
              <section className="phase1-panel">
                <div className="phase1-panel-head">
                  <h3>📋 Pre-Authorization Tracking</h3>
                  <p>Capture insurer reference before invoice creation.</p>
                </div>
                <div className="phase1-divider" />
                <form className="form-grid mt-4" onSubmit={handlePreAuthSubmit}>
                  <div className="phase1-group-title">Patient & Insurer</div>
                  <div className="form-grid md:grid-cols-3">
                    <div className="field-wrap"><label className="form-label">Patient Name</label><input name="patientName" required placeholder="e.g. Fatima Al Mazrouei" className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">Insurer</label><select name="insurer" required className="form-control"><option value="">Select insurer</option>{INSURERS.map((ins) => <option key={ins}>{ins}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Policy Number</label><input name="policyNo" required placeholder="e.g. DAM-PL-78211" className="form-control" /></div>
                  </div>

                  <div className="phase1-group-title">Treatment & Amount</div>
                  <div className="form-grid md:grid-cols-2">
                    <div className="field-wrap"><label className="form-label">Treatment Requested</label><select name="treatment" required className="form-control"><option value="">Select treatment</option>{treatments.map((t) => <option key={t}>{t}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Estimated Amount (AED)</label><input name="estAmount" type="number" required placeholder="e.g. 1800" className="form-control" /></div>
                  </div>

                  <div className="phase1-group-title">Dates & Reference</div>
                  <div className="form-grid md:grid-cols-2">
                    <div className="field-wrap"><label className="form-label">Date Submitted</label><input name="submittedDate" type="date" required className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">Insurer Reference Number</label><input name="referenceNo" required placeholder="e.g. PA-REF-2026-1021" className="form-control" /></div>
                  </div>

                  <div className="phase1-group-title">Status</div>
                  <div className="form-grid md:grid-cols-2">
                    <div className="field-wrap"><label className="form-label">Status</label><select name="status" required className="form-control">{preAuthStatuses.map((s) => <option key={s}>{s}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Approved Amount</label><input name="approvedAmount" type="number" placeholder="Enter approved AED amount only when available" className="form-control" /></div>
                  </div>

                  {canWrite && <button className="btn-primary mt-2 w-full">Save Pre-Auth</button>}
                </form>
                <div className="phase1-nav-row">
                  <button className="btn-ghost" onClick={() => setPhase1Step(0)}>← Back</button>
                  <button className="btn-primary" onClick={() => setPhase1Step(2)}>Save & Continue →</button>
                </div>
              </section>
            )}

            {phase1Step === 2 && (
              <section className="phase1-panel">
                <div className="phase1-panel-head">
                  <h3>👤 Patient Intake Form</h3>
                  <p>Collect patient identity, policy, and consent in one step.</p>
                </div>
                <div className="phase1-divider" />
                <form className="form-grid mt-4 md:grid-cols-2" onSubmit={handleIntakeSubmit}>
                  <div className="field-wrap md:col-span-2"><label className="form-label">Full Name</label><input name="fullName" required placeholder="e.g. Mohammed Al Naqbi" className="form-control" /></div>
                  <div className="field-wrap"><label className="form-label">Emirates ID / Passport</label><input name="emiratesId" required placeholder="e.g. 784-1990-1234567-1" className="form-control" /></div>
                  <div className="field-wrap"><label className="form-label">Phone</label><input name="phone" required placeholder="e.g. +971 50 123 4567" className="form-control" /></div>
                  <div className="field-wrap"><label className="form-label">Email</label><input name="email" type="email" required placeholder="e.g. patient@email.com" className="form-control" /></div>
                  <div className="field-wrap"><label className="form-label">Date of Birth</label><input name="dob" type="date" required className="form-control" /></div>
                  <div className="field-wrap"><label className="form-label">Insurance Provider</label><select name="insuranceProvider" required className="form-control"><option value="">Select insurance provider</option>{INSURERS.map((ins) => <option key={ins}>{ins}</option>)}</select></div>
                  <div className="field-wrap"><label className="form-label">Policy Number</label><input name="policyNumber" required placeholder="e.g. AXA-UAE-991245" className="form-control" /></div>
                  <label className="phase1-consent-box md:col-span-2">
                    <input type="checkbox" name="consentGiven" />
                    I consent to data storage and treatment as per UAE PDPL regulations
                  </label>
                  {canWrite && <button className="btn-primary md:col-span-2 w-full">Create Patient</button>}
                </form>
                <div className="phase1-nav-row">
                  <button className="btn-ghost" onClick={() => setPhase1Step(1)}>← Back</button>
                  <button className="btn-primary" onClick={() => setPhase1Step(3)}>Create Patient & Continue →</button>
                </div>
              </section>
            )}

            {phase1Step === 3 && (
              <section className="phase1-panel">
                <div className="phase1-panel-head">
                  <h3>🧾 Invoice & Billing</h3>
                  <p>Generate invoice with DHA, CPT, VAT, and pre-auth linkage.</p>
                </div>
                <div className="phase1-divider" />
                <div className="phase1-subsection">
                  <h4>Create New Invoice</h4>
                  <form className="form-grid mt-4 md:grid-cols-2" onSubmit={handleInvoiceSubmit}>
                    <div className="field-wrap md:col-span-2"><label className="form-label">Patient Name</label><input name="patientName" required placeholder="Must match intake record" className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">UMRN</label><input name="umrn" required placeholder="e.g. UMRN-45211308" className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">Visit Date</label><input name="visitDate" type="date" required className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">Treatment</label><select name="treatment" required className="form-control"><option value="">Select treatment</option>{treatments.map((t) => <option key={t}>{t}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">ICD-10 Diagnosis</label><select name="icd10" required className="form-control"><option value="">Select ICD-10 code</option>{DHA_CONFIG.icd10Codes.map((code) => <option key={code}>{code}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Therapist</label><select name="therapist" required className="form-control"><option value="">Select therapist</option>{therapists.map((t) => <option key={t.name}>{t.name}</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Sessions</label><input name="sessions" type="number" min="1" defaultValue="1" placeholder="No. of sessions" className="form-control" /></div>
                    <div className="field-wrap"><label className="form-label">Pre-Auth Reference</label><select name="preAuthRef" value={selectedPreAuthId} onChange={(e) => setSelectedPreAuthId(e.target.value)} className="form-control"><option value="">Select pre-auth reference</option>{store.preAuths.map((p) => <option value={p.preAuthId} key={p.preAuthId}>{p.referenceNo} ({p.status})</option>)}</select></div>
                    <div className="field-wrap"><label className="form-label">Pre-Auth Status</label><input name="preAuthStatus" value={selectedPreAuth?.status || "Draft"} readOnly className="form-control bg-[#f7f1e6]" /></div>
                    <div className="field-wrap"><label className="form-label">Approved Amount</label><input name="approvedAmount" type="number" value={selectedPreAuth?.approvedAmount || ""} readOnly className="form-control bg-[#f7f1e6]" /></div>
                    <div className="field-wrap"><label className="form-label">Payment Method</label><select name="paymentMethod" required className="form-control"><option value="">Select payment method</option><option>Insurance</option><option>Cash</option><option>Card</option><option>Split</option></select></div>
                    {canWrite && <button className="btn-primary md:col-span-2 w-full">Create Invoice</button>}
                  </form>
                </div>

                {selectedPreAuth?.status === "Partial Approval" && (
                  <p className="alert-amber mt-3">
                    Partial approval gap warning: Requested {formatAED(selectedPreAuth.estAmount)} vs Approved {formatAED(selectedPreAuth.approvedAmount)}
                  </p>
                )}

                <div className="phase1-divider mt-4" />
                <h4 className="phase1-existing-title">Existing Invoices</h4>
                <div className="mt-3 overflow-auto">
                  <table className="lux-table text-sm">
                    <thead>
                      <tr>
                        <th>Invoice</th><th>Patient</th><th>Total</th><th>Patient Liable</th><th>Status</th><th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.invoices.map((i) => (
                        <tr key={i.invoiceNo}>
                          <td>{i.invoiceNo}</td>
                          <td>{i.patientName}</td>
                          <td>{formatAED(i.totalAed)}</td>
                          <td>{formatAED(i.patientLiable)}</td>
                          <td>
                            <span className={`badge ${
                              i.status === "Pending"
                                ? "badge-pending"
                                : i.status === "Paid"
                                ? "badge-paid"
                                : "badge-draft"
                            }`}>
                              {i.status}
                            </span>
                          </td>
                          <td className="space-x-2">
                            <button className="btn-ghost" onClick={() => exportInvoicePdf(i)}>PDF</button>
                            {canDelete && (
                              <button className="action-link" onClick={() => deleteInvoice(i.invoiceNo)}>Delete</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button className="btn-ghost mt-4" onClick={() => setShowRoleInfo((s) => !s)}>
                  ℹ️ Role-Based Access
                </button>
                {showRoleInfo && (
                  <div className="phase1-role-info mt-3">
                    Admin has full access. Staff can add/view only. Viewer is read-only.
                    {canDelete && (
                      <input
                        type="password"
                        value={adminDeletePassword}
                        onChange={(e) => setAdminDeletePassword(e.target.value)}
                        className="form-control mt-3 max-w-md"
                        placeholder="Re-enter admin password for delete confirmation"
                      />
                    )}
                  </div>
                )}

                <div className="phase1-nav-row">
                  <button className="btn-ghost" onClick={() => setPhase1Step(2)}>← Back</button>
                  <button className="btn-primary" onClick={() => setPhase1Step(3)}>Step 4 of 4</button>
                </div>
              </section>
            )}
          </div>
        )}

        {activeNav === "Phase 2" && (
          <div className="phase2-wrap">
            <header className="phase2-header">
              <h2 className="phase2-title">Phase 2 Operations</h2>
              <p className="phase2-subtitle">
                Advanced reporting, document management, VAT filing & scheduling
              </p>
            </header>

            <div className="phase2-grid">
              <section className="phase2-card">
                <div className="phase2-card-head">
                  <h3>📊 Claim Aging Report</h3>
                  <p>Track outstanding claims and escalation timelines.</p>
                </div>
                <div className="phase2-divider" />
                <div className="phase2-amber-alert">
                  ⚠️ Claims nearing 90-day resubmission deadlines must be escalated.
                </div>
                <button className="phase2-export-btn mt-4 w-full" onClick={exportAgingExcel}>
                  📥 Export to Excel
                </button>
                <p className="phase2-helper">
                  Downloads all claims as .xlsx for accounting review
                </p>
              </section>

              <section className="phase2-card">
                <div className="phase2-card-head">
                  <h3>📁 EOB Document Upload</h3>
                  <p>Upload pre-auth, EOB, rejection and correspondence files.</p>
                </div>
                <div className="phase2-divider" />
                <div className="phase2-upload-zone">
                  <p className="text-3xl">📁</p>
                  <p className="phase2-upload-title">Drag & drop files here</p>
                  <p className="phase2-upload-or">or</p>
                  <label className="btn-ghost cursor-pointer">
                    Browse Files
                    <input type="file" className="hidden" />
                  </label>
                </div>
                <p className="phase2-helper">Accepted: PDF, JPG, PNG · Max size: 10MB</p>
              </section>

              <section className="phase2-card">
                <div className="phase2-card-head">
                  <h3>🧾 VAT Filing Summary</h3>
                  <p>Monthly VAT reporting and filing preparation tools.</p>
                </div>
                <div className="phase2-divider" />
                <div className="phase2-vat-warning">
                  ⚠️ Consult your UAE tax advisor before filing.
                </div>
                <div className="phase2-vat-info">
                  ℹ️ Toggle include/exclude self-pay vs insurance before VAT export.
                </div>
                <div className="phase2-toggle-row">
                  <div>
                    <p className="phase2-toggle-label">Include self-pay in VAT export</p>
                    <p className="phase2-toggle-sub">Toggle before running VAT export report</p>
                  </div>
                  <div className="phase2-toggle-pill">
                    <span />
                  </div>
                </div>
              </section>

              <section className="phase2-card">
                <div className="phase2-card-head">
                  <h3>📅 Appointment Scheduling</h3>
                  <p>Therapist schedule planning and appointment status tracking.</p>
                </div>
                <div className="phase2-divider" />
                <div className="phase2-coming-soon">
                  <p className="text-4xl">📅</p>
                  <h4>Weekly Therapist Calendar</h4>
                  <p>
                    Scheduling module coming soon. Completed visits will auto-feed patient
                    intake forms.
                  </p>
                  <button className="btn-ghost mt-2">Notify me when ready</button>
                </div>
              </section>
            </div>
          </div>
        )}

        {activeNav === "Audit Log" && (
          <section className="audit-wrap">
            <header className="audit-header">
              <div>
                <h2 className="audit-title">Action Audit Log</h2>
                <p className="audit-subtitle">
                  Complete record of all admin actions across the system
                </p>
              </div>
              <div className="audit-actions">
                <input className="audit-input" placeholder="Search by user or action..." />
                <input className="audit-input" type="date" />
                <button className="btn-primary">⬇️ Export Log</button>
              </div>
            </header>

            <div className="audit-filter-pills">
              <button className="audit-pill active">All</button>
              <button className="audit-pill">Patient</button>
              <button className="audit-pill">Invoice</button>
              <button className="audit-pill">Pre-Auth</button>
              <button className="audit-pill">Settings</button>
            </div>

            <div className="audit-table-card">
              {store.auditLog.length === 0 ? (
                <div className="audit-empty">
                  <p className="text-5xl">📋</p>
                  <h3>No audit entries yet</h3>
                  <p>Actions taken in the system will appear here automatically.</p>
                </div>
              ) : (
                <div className="overflow-auto">
                  <table className="lux-table audit-table text-sm">
                    <thead>
                      <tr>
                        <th>Timestamp</th><th>User</th><th>Role</th><th>Action</th><th>Record Type</th><th>Record ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {store.auditLog.map((log) => (
                        <tr key={`${log.timestamp}-${log.recordId}`}>
                          <td className="audit-ts">{log.timestamp}</td>
                          <td>{log.user}</td>
                          <td>
                            <span className={`audit-role ${
                              log.role === "Admin"
                                ? "admin"
                                : log.role === "Staff"
                                ? "staff"
                                : "viewer"
                            }`}>
                              {log.role}
                            </span>
                          </td>
                          <td className="audit-action">{log.action}</td>
                          <td className="audit-record-type">{log.recordType}</td>
                          <td className="audit-record-id">{log.recordId}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="audit-pagination">
                <p>Showing {store.auditLog.length} of {store.auditLog.length} entries</p>
                <div className="audit-page-btns">
                  <button>← Prev</button>
                  <button className="active">1</button>
                  <button>Next →</button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
