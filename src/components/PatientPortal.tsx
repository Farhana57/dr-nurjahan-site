import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  LogOut,
  Pill,
  UploadCloud,
  UserCheck,
  X,
} from "lucide-react";
import { useLang } from "../i18n";

interface PatientPortalProps {
  isAuthenticated: boolean;
  onAuthChange: (loggedIn: boolean, isAdmin?: boolean) => void;
  onBackToHome: () => void;
}

interface MedicalItem {
  id: string;
  title: string;
  date: string;
  kind: "report" | "prescription";
  fileName?: string;
  summary: string;
}

interface SavedRegistration {
  regNo?: string;
  patientName?: string;
  phone?: string;
  edd?: string;
}

function readLastRegistration(): SavedRegistration | null {
  try {
    const raw = localStorage.getItem("dr_nurjahan_last_normal_delivery_reg");
    if (!raw) return null;
    return JSON.parse(raw) as SavedRegistration;
  } catch {
    return null;
  }
}

export function PatientPortal({
  isAuthenticated,
  onAuthChange,
  onBackToHome,
}: PatientPortalProps) {
  const { lang } = useLang();
  const isBn = lang === "bn";

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoRole, setDemoRole] = useState<"patient" | "admin">("patient");
  const [activeTab, setActiveTab] = useState<"overview" | "records" | "billing">(
    "overview"
  );
  const [previewItem, setPreviewItem] = useState<MedicalItem | null>(null);
  const [uploadNotice, setUploadNotice] = useState("");

  const savedReg = useMemo(() => readLastRegistration(), [isAuthenticated]);
  const displayRegNo = savedReg?.regNo || "ND-2026-00001";
  const displayName = savedReg?.patientName || (isBn ? "রোগী" : "Patient");

  const [reports, setReports] = useState<MedicalItem[]>([
    {
      id: "rep-1",
      title: isBn ? "আল্ট্রাসাউন্ড রিপোর্ট (৩২ সপ্তাহ)" : "Ultrasound Report (32w)",
      date: "18/12/2026",
      kind: "report",
      fileName: "usg-32w.pdf",
      summary: isBn
        ? "ভ্রূণের অবস্থান ও গ্রোথ স্বাভাবিক রয়েছে। পরবর্তী চেকআপের আগে সংরক্ষণ করুন।"
        : "Fetal growth and position within normal range.",
    },
    {
      id: "rep-2",
      title: isBn ? "সিবিসি ও ব্লাড সুগার" : "CBC & Blood Glucose",
      date: "04/12/2026",
      kind: "report",
      fileName: "cbc-report.jpg",
      summary: isBn
        ? "হিমোগ্লোবিন সন্তোষজনক; আয়রন সাপ্লিমেন্ট চালিয়ে যান।"
        : "Hemoglobin satisfactory; continue iron supplementation.",
    },
  ]);

  const prescriptions: MedicalItem[] = [
    {
      id: "rx-1",
      title: isBn ? "অ্যান্টিনেটাল প্রেসক্রিপশন #০৪" : "Antenatal Prescription #04",
      date: "19/12/2026",
      kind: "prescription",
      summary: isBn
        ? "ফোলিক অ্যাসিড, ক্যালসিয়াম ও আয়রন নিয়মিত সেবন। পর্যাপ্ত পানি পান ও হালকা হাঁটা।"
        : "Continue folic acid, calcium, and iron; stay hydrated.",
    },
  ];

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    onAuthChange(true, demoRole === "admin");
  };

  const handleReportUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newItem: MedicalItem = {
      id: `rep-${Date.now()}`,
      title: file.name.replace(/\.[^.]+$/, ""),
      date: new Date().toLocaleDateString("en-GB"),
      kind: "report",
      fileName: file.name,
      summary: isBn
        ? "ডেমো ফ্রন্টএন্ডে যুক্ত হয়েছে। ব্যাকএন্ড যুক্ত হলে প্রাইভেট স্টোরেজে আপলোড হবে।"
        : "Added in UI preview. Will upload to private storage once backend is connected.",
    };

    setReports((prev) => [newItem, ...prev]);
    setUploadNotice(
      isBn
        ? `"${file.name}" প্রিভিউ লিস্টে যুক্ত হয়েছে।`
        : `"${file.name}" added to preview list.`
    );
    e.target.value = "";
  };

  return (
    <section className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-sky-50/45 pb-20 pt-36 sm:pt-40">
      <div className="shell mx-auto max-w-5xl px-4">
        <button
          type="button"
          onClick={onBackToHome}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-900 shadow-sm transition hover:bg-blue-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {isBn ? "হোম পেজে ফিরে যান" : "Back to Home"}
        </button>

        {!isAuthenticated ? (
          <div className="mx-auto max-w-md overflow-hidden rounded-[26px] border border-blue-200/80 bg-white shadow-xl">
            <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 px-6 py-7 text-center text-white">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25">
                <UserCheck className="h-6 w-6" />
              </div>
              <h1 className="font-display text-2xl font-bold">
                {isBn ? "রোগী লগইন / পোর্টাল" : "Patient Login / Portal"}
              </h1>
              <p className="mt-1 text-xs text-blue-100">
                {isBn
                  ? "ডেমো UI দেখতে নিচে যেকোনো নম্বর দিয়ে লগইন করুন।"
                  : "Enter any demo credentials to preview the dashboard UI."}
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 p-6 sm:p-8">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isBn ? "মোবাইল বা রেজিস্ট্রেশন নম্বর" : "Phone or Reg No"}
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX / ND-2026-00001"
                  className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isBn ? "পাসওয়ার্ড / OTP" : "Password / OTP"}
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-blue-200 py-2.5 pl-3.5 pr-11 text-sm outline-none focus:border-blue-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? isBn
                          ? "পাসওয়ার্ড লুকান"
                          : "Hide password"
                        : isBn
                          ? "পাসওয়ার্ড দেখুন"
                          : "Show password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-900"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setDemoRole("patient")}
                  className={`flex-1 cursor-pointer rounded-xl border py-2.5 font-semibold transition ${
                    demoRole === "patient"
                      ? "border-blue-900 bg-blue-900 text-white"
                      : "border-blue-200 text-slate-600 hover:bg-blue-50"
                  }`}
                >
                  {isBn ? "রোগী ভিউ" : "Patient View"}
                </button>
                <button
                  type="button"
                  onClick={() => setDemoRole("admin")}
                  className={`flex-1 cursor-pointer rounded-xl border py-2.5 font-semibold transition ${
                    demoRole === "admin"
                      ? "border-blue-900 bg-blue-900 text-white"
                      : "border-blue-200 text-slate-600 hover:bg-blue-50"
                  }`}
                >
                  {isBn ? "অ্যাডমিন ভিউ" : "Admin View"}
                </button>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-full bg-blue-900 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-blue-950"
              >
                {isBn ? "লগইন করুন" : "Login"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Profile Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-blue-200/80 bg-white p-6 shadow-md">
              <div>
                <span className="inline-block rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-semibold text-blue-900">
                  {isBn ? "সক্রিয় রোগী প্রোফাইল" : "Active Patient Profile"}
                </span>
                <h1 className="mt-1 font-display text-2xl font-bold text-blue-950">
                  {displayName}
                </h1>
                <p className="font-mono text-xs text-slate-600">
                  Reg No: {displayRegNo}
                  {savedReg?.edd ? ` · EDD: ${savedReg.edd}` : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onAuthChange(false, false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <LogOut className="h-4 w-4" />
                {isBn ? "লগআউট" : "Logout"}
              </button>
            </div>

            {/* Summary Stats Row */}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {isBn ? "রেজিস্ট্রেশন" : "Reg No"}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-blue-950">
                  {displayRegNo}
                </p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {isBn ? "পরবর্তী ভিজিট" : "Next Visit"}
                </p>
                <p className="mt-1 text-sm font-bold text-blue-950">
                  05/01/2027
                </p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {isBn ? "পেমেন্ট স্ট্যাটাস" : "Payment Status"}
                </p>
                <p className="mt-1 text-sm font-bold text-emerald-700">
                  {isBn ? "পরিশোধিত" : "Paid"}
                </p>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {isBn ? "রিপোর্ট সংখ্যা" : "Reports"}
                </p>
                <p className="mt-1 text-sm font-bold text-blue-950">
                  {reports.length}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: "overview",
                    label: isBn ? "রিপোর্ট ও প্রেসক্রিপশন" : "Records & Rx",
                  },
                  {
                    id: "records",
                    label: isBn ? "অ্যাপয়েন্টমেন্ট" : "Appointments",
                  },
                  { id: "billing", label: isBn ? "পেমেন্ট রিসিট" : "Billing" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-blue-900 text-white shadow"
                      : "border border-blue-200 bg-white text-blue-950 hover:bg-blue-50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {uploadNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                {uploadNotice}
              </div>
            )}

            {activeTab === "overview" && (
              <div className="grid gap-5 md:grid-cols-2">
                {/* Reports */}
                <div className="rounded-[26px] border border-blue-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
                      <FileText className="h-5 w-5 text-blue-700" />
                      {isBn ? "ডায়াগনস্টিক রিপোর্ট" : "Diagnostic Reports"}
                    </h2>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-950">
                      <UploadCloud className="h-3.5 w-3.5" />
                      {isBn ? "আপলোড" : "Upload"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleReportUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="space-y-3">
                    {reports.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-blue-950">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.date} {item.fileName ? `· ${item.fileName}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {isBn ? "দেখুন" : "View"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prescriptions */}
                <div className="rounded-[26px] border border-blue-100 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
                      <Pill className="h-5 w-5 text-emerald-700" />
                      {isBn ? "প্রেসক্রিপশন" : "Prescriptions"}
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {prescriptions.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-blue-950">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">{item.date}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {isBn ? "দেখুন" : "View"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "records" && (
              <div className="rounded-[26px] border border-blue-100 bg-white p-6 shadow-sm">
                <h2 className="mb-4 inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
                  <Calendar className="h-5 w-5 text-blue-700" />
                  {isBn ? "সাম্প্রতিক অ্যাপয়েন্টমেন্ট" : "Recent Appointments"}
                </h2>
                <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-blue-950">
                      {isBn
                        ? "ইবনে সিনা হাসপাতাল (দড়াটানা)"
                        : "Ibn Sina Hospital Chamber"}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
                      {isBn ? "কনফার্মড" : "Confirmed"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {isBn
                      ? "তারিখ: ০৫/০১/২০২৭ · সিরিয়াল: #০৪"
                      : "Date: 05/01/2027 · Serial: #04"}
                  </p>
                </div>
              </div>
            )}

            {activeTab === "billing" && (
              <div className="rounded-[26px] border border-blue-100 bg-white p-6 shadow-sm">
                <h2 className="mb-4 inline-flex items-center gap-2 font-display text-lg font-bold text-blue-950">
                  <CreditCard className="h-5 w-5 text-blue-700" />
                  {isBn ? "পেমেন্ট রিসিট" : "Payment Receipts"}
                </h2>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 text-sm">
                  <div>
                    <p className="font-semibold text-blue-950">
                      {isBn ? "অনলাইন কনসালটেশন ফি" : "Online Consultation Fee"}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      Ref: GW-849201 · 19/12/2026
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-900 px-3 py-1 font-semibold text-white">
                    ৳800
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Preview Modal */}
        {previewItem && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center bg-blue-950/50 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-lg rounded-3xl border border-blue-200 bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-blue-100 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase text-blue-700">
                    {previewItem.kind === "report"
                      ? isBn
                        ? "রিপোর্ট প্রিভিউ"
                        : "Report Preview"
                      : isBn
                        ? "প্রেসক্রিপশন প্রিভিউ"
                        : "Prescription Preview"}
                  </span>
                  <h3 className="font-display text-lg font-bold text-blue-950">
                    {previewItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 py-4 text-sm text-slate-700">
                <p className="text-xs text-slate-500">
                  {isBn ? "তারিখ:" : "Date:"} {previewItem.date}
                  {previewItem.fileName ? ` · ${previewItem.fileName}` : ""}
                </p>
                <p className="rounded-2xl bg-blue-50/60 p-4 leading-relaxed">
                  {previewItem.summary}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="cursor-pointer rounded-full bg-blue-900 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-950"
                >
                  {isBn ? "বন্ধ করুন" : "Close"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
