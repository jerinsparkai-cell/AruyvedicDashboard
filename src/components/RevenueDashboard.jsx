import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { formatAED } from "../utils/helpers";

const trendData = [
  { month: "Nov", value: 32000 },
  { month: "Dec", value: 37000 },
  { month: "Jan", value: 42000 },
  { month: "Feb", value: 39000 },
  { month: "Mar", value: 46000 },
  { month: "Apr", value: 51500 },
];

const treatmentData = [
  { name: "Panchakarma", value: 18000 },
  { name: "Shirodhara", value: 15000 },
  { name: "Abhyanga", value: 12000 },
  { name: "Nasya", value: 6000 },
];

const claimStatusData = [
  { name: "Approved", value: 18 },
  { name: "Pending", value: 9 },
  { name: "Rejected", value: 4 },
];

const agingData = [
  { band: "0-15", aed: 12000 },
  { band: "16-30", aed: 7000 },
  { band: "31+", aed: 9000 },
];

/**
 * This component is the home dashboard with KPI cards and charts.
 */
function RevenueDashboard({ invoices, preAuths, claims }) {
  const collected = invoices.reduce((sum, i) => sum + (i.totalAed || 0), 0);
  const outstanding = invoices.reduce(
    (sum, i) => sum + Math.max(0, (i.totalAed || 0) - (i.approvedAmount || 0)),
    0
  );

  const kpi = [
    { title: "Revenue Collected (Month)", value: formatAED(collected), type: "default" },
    {
      title: "Invoiced vs Collected Gap",
      value: formatAED(outstanding),
      type: "gap",
    },
    {
      title: "Insurance Receivables",
      value: formatAED(
        claims.reduce((sum, c) => sum + Math.max(0, (c.claimAmount || 0) - (c.approvedAmount || 0)), 0)
      ),
      type: "default",
    },
    {
      title: "Pending Pre-Auth at Risk",
      value: `${preAuths.filter((p) => p.status?.includes("Pending")).length} items`,
      type: "default",
    },
  ];
  const pendingAtRiskCount = preAuths.filter((p) => p.status?.includes("Pending")).length;

  return (
    <div className="dashboard-wrap">
      <div className="dashboard-header">
        <h2 className="dashboard-title">Revenue Dashboard</h2>
        <p className="dashboard-subtitle">Financial overview for this month</p>
      </div>

      <div className="dashboard-kpi-grid">
        {kpi.map((item) => (
          <div
            key={item.title}
            className={`dashboard-kpi-card ${
              item.title === "Invoiced vs Collected Gap"
                ? "dashboard-kpi-gap"
                : item.title === "Pending Pre-Auth at Risk" && pendingAtRiskCount > 0
                ? "dashboard-kpi-risk"
                : ""
            }`}
          >
            <p className="dashboard-kpi-icon">
              {item.title === "Revenue Collected (Month)"
                ? "💰"
                : item.title === "Invoiced vs Collected Gap"
                ? "📊"
                : item.title === "Insurance Receivables"
                ? "🏥"
                : "⚠️"}
            </p>
            <p className="dashboard-kpi-label">{item.title}</p>
            <p className="dashboard-kpi-value">{item.value}</p>
            <p className="dashboard-kpi-subtext">
              {item.title === "Pending Pre-Auth at Risk"
                ? "Requires follow-up"
                : "This month"}
            </p>
          </div>
        ))}
      </div>

      <div className="dashboard-chart-grid">
        <div className="dashboard-chart-card">
          <p className="dashboard-chart-title">Monthly Revenue Trend</p>
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD0" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line dataKey="value" stroke="#1B4332" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="dashboard-chart-card">
          <p className="dashboard-chart-title">Revenue by Treatment</p>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={treatmentData} layout="vertical">
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" />
              <Tooltip />
              <Bar dataKey="value" fill="#1B4332" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="dashboard-chart-card">
          <p className="dashboard-chart-title">Claim Status Split</p>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie dataKey="value" data={claimStatusData} outerRadius={80}>
                {claimStatusData.map((entry, i) => (
                  <Cell
                    key={entry.name}
                    fill={["#1B4332", "#C9A84C", "#9D3A2D"][i % 3]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="dashboard-chart-card">
          <p className="dashboard-chart-title">Claim Aging Bands</p>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={agingData}>
              <XAxis dataKey="band" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="aed" fill="#C9A84C" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <section className="dashboard-data-card">
        <div className="dashboard-data-head">
          <div>
            <h3 className="dashboard-data-title">Recent Patients</h3>
            <p className="dashboard-data-subtitle">
              Latest 10 intake or invoice-linked patient records.
            </p>
          </div>
          <span className="dashboard-count-badge">{invoices.slice(0, 10).length}</span>
        </div>
        <div className="dashboard-table-wrap">
          <div className="overflow-auto">
            <table className="lux-table text-sm">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Insurer</th>
                  <th>Invoice</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {invoices.slice(0, 10).map((item) => (
                  <tr key={item.invoiceNo}>
                    <td>{item.patientName}</td>
                    <td>{item.insurer || "-"}</td>
                    <td>{item.invoiceNo}</td>
                    <td>{formatAED(item.totalAed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="dashboard-data-card">
        <div className="dashboard-data-head">
          <div>
            <h3 className="dashboard-data-title">Pre-Auth Expirations</h3>
            <p className="dashboard-data-subtitle">Next 7-day follow-up watchlist.</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {preAuths.slice(0, 5).map((item) => (
            <div key={item.preAuthId} className="card-soft">
              <p className="text-sm font-semibold text-[var(--color-primary)]">{item.patientName}</p>
              <p className="text-xs text-[var(--color-muted)]">{item.referenceNo} - {item.status}</p>
            </div>
          ))}
          {!preAuths.length && (
            <div className="dashboard-empty-state">
              <p className="text-lg">✅</p>
              <p>No upcoming pre-auth expirations</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default RevenueDashboard;
