import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  FileUp,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useLang } from "../i18n";

interface AdminPanelProps {
  isAdmin: boolean;
  onBackToHome: () => void;
  onGoToPortal: () => void;
}

type PaymentStatus = "Paid" | "Pending" | "Verified";
type VisitStatus = "Confirmed" | "Checked-In" | "Completed";

interface PatientRow {
  id: string;
  regNo: string;
  name: string;
  phone: string;
  chamber: string;
  serialNo: number;
  edd: string;
  paymentStatus: PaymentStatus;
  visitStatus: VisitStatus;
  reportsCount: number;
}

interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  action: string;
  target: string;
}

const INITIAL_PATIENTS: PatientRow[] = [
  {
    id: "p-1",
    regNo: "ND-2026-10421",
    name: "নুসরাত জাহান",
    phone: "01711223344",
    chamber: "ইবনে সিনা হাসপাতাল (দড়াটানা)",
    serialNo: 4,
    edd: "2027-02-18",
    paymentStatus: "Verified",
    visitStatus: "Confirmed",
    reportsCount: 3,
  },
  {
    id: "p-2",
    regNo: "ND-2026-10422",
    name: "তাসনিম আক্তার",
    phone: "01819887766",
    chamber: "অনলাইন ভিডিও কনসালটেশন (Online)",
    serialNo: 7,
    edd: "2027-03-04",
    paymentStatus: "Paid",
    visitStatus: "Checked-In",
    reportsCount: 1,
  },
  {
    id: "p-3",
    regNo: "ND-2026-10423",
    name: "ফারজানা ইয়াসমিন",
    phone: "01915566778",
    chamber: "যশোর জেনারেল হাসপাতাল রোড",
    serialNo: 11,
    edd: "2027-01-29",
    paymentStatus: "Pending",
    visitStatus: "Confirmed",
    reportsCount: 2,
  },
];

const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: "a-1",
    time: "Today, 11:20 AM",
    actor: "Admin",
    action: "Verified bKash TrxID",
    target: "ND-2026-10421",
  },
  {
    id: "a-2",
    time: "Today, 09:45 AM",
    actor: "Admin",
    action: "Assigned Serial #7",
    target: "ND-2026-10422",
  },
];

export function AdminPanel({
  isAdmin,
  onBackToHome,
  onGoToPortal,
}: AdminPanelProps) {
  const { lang } = useLang();
  const isBn = lang === "bn";

  const [patients, setPatients] = useState<PatientRow[]>(INITIAL_PATIENTS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");
  const [toast, setToast] = useState("");

  // Upload modal state
  const [uploadTarget, setUploadTarget] = useState<PatientRow | null>(null);
  const [docType, setDocType] = useState<"report" | "prescription">("report");
  const [docTitle, setDocTitle] = useState("");
  const [docFileName, setDocFileName] = useState("");

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesStatus =
        statusFilter === "ALL" ? true : p.paymentStatus === statusFilter;
      const matchesQuery =
        !q ||
        p.regNo.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [patients, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = patients.length;
    const pendingPayments = patients.filter(
      (p) => p.paymentStatus === "Pending"
    ).length;
    const totalReports = patients.reduce((sum, p) => sum + p.reportsCount, 0);
    const activeSerials = patients.filter(
      (p) => p.visitStatus !== "Completed"
    ).length;
    return { total, pendingPayments, totalReports, activeSerials };
  }, [patients]);

  const pushAudit = (action: string, target: string) => {
    const entry: AuditEntry = {
      id: `a-${Date.now()}`,
      time: isBn ? "এইমাত্র" : "Just now",
      actor: "Admin",
      action,
      target,
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const handlePaymentVerify = (patient: PatientRow) => {
    setPatients((prev) =>
      prev.map((item) =>
        item.id === patient.id ? { ...item, paymentStatus: "Verified" } : item
      )
    );
    pushAudit("Verified payment", patient.regNo);
    setToast(
      isBn
        ? `${patient.regNo}-এর পেমেন্ট ভেরিফাই করা হয়েছে।`
        : `Payment verified for ${patient.regNo}.`
    );
  };

  const handleVisitStatusChange = (
    patient: PatientRow,
    nextStatus: VisitStatus
  ) => {
    setPatients((prev) =>
      prev.map((item) =>
        item.id === patient.id ? { ...item, visitStatus: nextStatus } : item
      )
    );
    pushAudit(`Status -> ${nextStatus}`, patient.regNo);
  };

  const handleUploadSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!uploadTarget) return;

    const label = docTitle.trim() || docFileName || "Medical Document";
    setPatients((prev) =>
      prev.map((item) =>
        item.id === uploadTarget.id
          ? { ...item, reportsCount: item.reportsCount + 1 }
          : item
      )
    );
    pushAudit(
      `Uploaded ${docType}: ${label}`,
      uploadTarget.regNo
    );
    setToast(
      isBn
        ? `${uploadTarget.regNo}-এ "${label}" যুক্ত হয়েছে।`
        : `"${label}" attached to ${uploadTarget.regNo}.`
    );

    setUploadTarget(null);
    setDocTitle("");
    setDocFileName("");
  };

  if (!isAdmin) {
    return (
      <section className="min-h-screen bg-blue-50/50 pb-20 pt-40">
        <div className="shell mx-auto max-w-md px-4 text-center">
          <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-lg">
            <ShieldAlert className="mx-auto mb-3 h-12 w-12 text-amber-500" />
            <h1 className="font-display text-xl font-bold text-slate-900">
              {isBn ? "অ্যাডমিন অ্যাক্সেস প্রয়োজন" : "Admin Access Required"}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {isBn
                ? "এই প্যানেলটি দেখার জন্য অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।"
                : "Please sign in with an admin account to access this panel."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={onGoToPortal}
                className="cursor-pointer rounded-full bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-950"
              >
                {isBn ? "লগইনে যান" : "Go to Login"}
              </button>
              <button
                type="button"
                onClick={onBackToHome}
                className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700"
              >
                {isBn ? "হোম" : "Home"}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-sky-50/45 pb-20 pt-36 sm:pt-40">
      <div className="shell mx-auto max-w-6xl px-4">
        <button
          type="button"
          onClick={onBackToHome}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-900 shadow-sm transition hover:bg-blue-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {isBn ? "হোম পেজে ফিরে যান" : "Back to Home"}
        </button>

        {/* Header Banner */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-blue-200/80 bg-white p-6 shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-900 text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-blue-950">
                {isBn
                  ? "অ্যাডমিন প্যানেল — রোগী ব্যবস্থাপনা"
                  : "Admin Panel — Patient Management"}
              </h1>
              <p className="text-xs text-slate-600">
                {isBn
                  ? "নরমাল ডেলিভারি রেজিস্ট্রেশন, সিরিয়াল, পেমেন্ট ভেরিফিকেশন ও রিপোর্ট আপলোড।"
                  : "Manage normal delivery registrations, serials, payment verification, and report uploads."}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-900 ring-1 ring-blue-200">
            {isBn ? "UI প্রিভিউ মোড" : "Frontend UI Preview"}
          </span>
        </div>

        {/* KPI Cards */}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              {isBn ? "মোট রোগী" : "Total Patients"}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-blue-950">
              {stats.total}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              {isBn ? "সক্রিয় সিরিয়াল" : "Active Serials"}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-blue-900">
              {stats.activeSerials}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              {isBn ? "পেন্ডিং পেমেন্ট" : "Pending Payments"}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-600">
              {stats.pendingPayments}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              {isBn ? "মোট রিপোর্ট" : "Total Reports"}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
              {stats.totalReports}
            </p>
          </div>
        </div>

        {toast && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast("")}
              className="cursor-pointer text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBn
                  ? "Reg No, নাম বা ফোন দিয়ে খুঁজুন..."
                  : "Search by Reg No, name, or phone..."
              }
              className="w-full rounded-xl border border-blue-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-900"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "Verified", "Paid", "Pending"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  statusFilter === st
                    ? "bg-blue-900 text-white"
                    : "border border-blue-200 bg-white text-blue-950 hover:bg-blue-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Patients Table */}
        <div className="mb-6 overflow-hidden rounded-[26px] border border-blue-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-blue-100 px-6 py-4">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
              <Users className="h-5 w-5 text-blue-700" />
              {isBn ? "রোগীর তালিকা ও সিরিয়াল" : "Patients & Serial Queue"}
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {filteredPatients.length} {isBn ? "জন" : "records"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-blue-50/60 text-[11px] font-semibold uppercase text-blue-950">
                <tr>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">{isBn ? "রোগী" : "Patient"}</th>
                  <th className="px-4 py-3">{isBn ? "সিরিয়াল" : "Serial"}</th>
                  <th className="px-4 py-3">{isBn ? "পেমেন্ট" : "Payment"}</th>
                  <th className="px-4 py-3">{isBn ? "ভিজিট" : "Visit"}</th>
                  <th className="px-4 py-3 text-right">
                    {isBn ? "অ্যাকশন" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {filteredPatients.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/30">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-blue-950">
                      {p.regNo}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.phone} · EDD {p.edd}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-blue-900">
                      #{p.serialNo}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          p.paymentStatus === "Verified"
                            ? "bg-emerald-100 text-emerald-800"
                            : p.paymentStatus === "Paid"
                              ? "bg-sky-100 text-sky-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <select
                        value={p.visitStatus}
                        onChange={(e) =>
                          handleVisitStatusChange(
                            p,
                            e.target.value as VisitStatus
                          )
                        }
                        className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-blue-900"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Checked-In">Checked-In</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {p.paymentStatus !== "Verified" && (
                          <button
                            type="button"
                            onClick={() => handlePaymentVerify(p)}
                            className="cursor-pointer rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            {isBn ? "ভেরিফাই" : "Verify"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setUploadTarget(p)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-50"
                        >
                          <FileUp className="h-3.5 w-3.5" />
                          {isBn ? "রিপোর্ট" : "Upload"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredPatients.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-slate-500"
                    >
                      {isBn
                        ? "কোনো রোগীর রেকর্ড পাওয়া যায়নি।"
                        : "No matching patient records."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log */}
        <div className="rounded-[26px] border border-blue-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
            <ClipboardList className="h-5 w-5 text-blue-700" />
            {isBn ? "অডিট লগ" : "Audit Log"}
          </h2>
          <div className="divide-y divide-blue-50 text-xs">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="text-slate-700">
                  <span className="font-semibold text-blue-950">
                    {log.actor}
                  </span>{" "}
                  — {log.action}{" "}
                  <span className="font-mono text-blue-800">({log.target})</span>
                </div>
                <span className="text-slate-400">{log.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Upload Modal */}
        {uploadTarget && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center bg-blue-950/50 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-3xl border border-blue-200 bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-start justify-between gap-3 border-b border-blue-100 pb-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-blue-700">
                    {uploadTarget.regNo}
                  </p>
                  <h3 className="font-display text-lg font-bold text-blue-950">
                    {isBn
                      ? "রিপোর্ট / প্রেসক্রিপশন আপলোড"
                      : "Upload Report / Prescription"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setUploadTarget(null)}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "ধরন" : "Document Type"}
                  </label>
                  <select
                    value={docType}
                    onChange={(e) =>
                      setDocType(e.target.value as "report" | "prescription")
                    }
                    className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  >
                    <option value="report">
                      {isBn ? "ডায়াগনস্টিক রিপোর্ট" : "Diagnostic Report"}
                    </option>
                    <option value="prescription">
                      {isBn ? "প্রেসক্রিপশন" : "Prescription"}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "শিরোনাম *" : "Title *"}
                  </label>
                  <input
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder={
                      isBn
                        ? "যেমন: আল্ট্রাসাউন্ড ৩৪ সপ্তাহ"
                        : "e.g. Ultrasound 34w"
                    }
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "ফাইল (PDF / JPG / PNG)" : "File (PDF / JPG / PNG)"}
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) =>
                      setDocFileName(e.target.files?.[0]?.name || "")
                    }
                    className="w-full rounded-xl border border-blue-200 px-3 py-2 text-xs text-slate-600"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setUploadTarget(null)}
                    className="cursor-pointer rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {isBn ? "বাতিল" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-blue-900 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-950"
                  >
                    {isBn ? "সংরক্ষণ করুন" : "Save Upload"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
