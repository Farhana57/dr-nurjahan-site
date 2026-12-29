import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Baby,
  Calendar,
  CheckCircle2,
  Copy,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { useLang } from "../i18n";

interface NormalDeliveryProps {
  onBackToHome: () => void;
  onGoToPortal: () => void;
}

interface RegistrationRecord {
  regNo: string;
  createdAt: string;
  patientName: string;
  age: string;
  phone: string;
  bloodGroup: string;
  lmp: string;
  edd: string;
  address: string;
  emergencyContact: string;
  notes: string;
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return "";
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day + days));
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function calculateGestationalAge(lmp: string): { weeks: number; days: number } | null {
  if (!lmp) return null;
  const parts = lmp.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [year, month, day] = parts;
  const lmpUtc = Date.UTC(year, month - 1, day);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayUtc - lmpUtc) / (1000 * 60 * 60 * 24));
  if (diffDays < 0 || diffDays > 315) return null;
  return {
    weeks: Math.floor(diffDays / 7),
    days: diffDays % 7,
  };
}

export function NormalDelivery({
  onBackToHome,
  onGoToPortal,
}: NormalDeliveryProps) {
  const { lang } = useLang();
  const isBn = lang === "bn";

  const [record, setRecord] = useState<RegistrationRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    patientName: "",
    age: "",
    phone: "",
    bloodGroup: "O+",
    lmp: "",
    edd: "",
    address: "",
    emergencyContact: "",
    notes: "",
  });

  const ga = useMemo(() => calculateGestationalAge(form.lmp), [form.lmp]);

  const handleLmpChange = (value: string) => {
    const calculatedEdd = value ? addDaysToIsoDate(value, 280) : "";
    setForm((prev) => ({
      ...prev,
      lmp: value,
      edd: calculatedEdd || prev.edd,
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const regNo = `ND-2026-${randomNum}`;
    const nextRecord: RegistrationRecord = {
      regNo,
      createdAt: new Date().toLocaleDateString("en-GB"),
      ...form,
    };

    try {
      localStorage.setItem(
        "dr_nurjahan_last_normal_delivery_reg",
        JSON.stringify(nextRecord)
      );
    } catch {
      // ignore storage errors
    }

    setRecord(nextRecord);
  };

  const handleCopy = async () => {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(record.regNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-sky-50/45 pb-20 pt-36 sm:pt-40">
      <div className="shell mx-auto max-w-4xl px-4">
        <button
          type="button"
          onClick={onBackToHome}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-900 shadow-sm transition hover:bg-blue-50 print:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
          {isBn ? "হোম পেজে ফিরে যান" : "Back to Home"}
        </button>

        <div className="overflow-hidden rounded-[26px] border border-blue-200/80 bg-white shadow-xl">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 px-6 py-7 text-white sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25">
                  <Baby className="h-6 w-6" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                    {isBn ? "মাতৃত্বকালীন সেবা" : "Maternity Care"}
                  </span>
                  <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                    {isBn
                      ? "নরমাল ডেলিভারি রোগী রেজিস্ট্রেশন"
                      : "Normal Delivery Patient Registration"}
                  </h1>
                  <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                    {isBn
                      ? "প্রাথমিক তথ্য দিয়ে রেজিস্ট্রেশন করুন এবং ইউনিক রেজিস্ট্রেশন নম্বর সংগ্রহ করুন।"
                      : "Complete registration to receive a unique registration number."}
                  </p>
                </div>
              </div>

              {(ga || form.edd) && (
                <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-left sm:text-right">
                  {ga && (
                    <p className="text-xs font-semibold text-amber-200">
                      {isBn
                        ? `গর্ভকাল: ${ga.weeks} সপ্তাহ ${ga.days} দিন`
                        : `GA: ${ga.weeks}w ${ga.days}d`}
                    </p>
                  )}
                  {form.edd && (
                    <p className="mt-0.5 font-mono text-xs text-blue-100">
                      EDD: {form.edd}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {record ? (
              <div className="space-y-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
                <div className="text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                  <h2 className="mt-2 font-display text-xl font-bold text-emerald-950">
                    {isBn
                      ? "রেজিস্ট্রেশন সফল হয়েছে!"
                      : "Registration Successful!"}
                  </h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    {isBn
                      ? "আপনার ইউনিক রেজিস্ট্রেশন নম্বর (সংরক্ষণ করুন):"
                      : "Your Unique Registration Number (please save it):"}
                  </p>
                  <div className="mx-auto mt-3 inline-flex items-center gap-3 rounded-xl border border-emerald-300 bg-white px-5 py-3 shadow-sm">
                    <span className="font-mono text-lg font-bold tracking-wider text-blue-950">
                      {record.regNo}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-950 print:hidden"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied
                        ? isBn
                          ? "কপি হয়েছে"
                          : "Copied"
                        : isBn
                          ? "কপি"
                          : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 text-sm sm:grid-cols-2">
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "রোগীর নাম:" : "Patient Name:"}
                    </span>
                    <p className="font-semibold text-blue-950">
                      {record.patientName} ({record.age})
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "মোবাইল:" : "Phone:"}
                    </span>
                    <p className="font-semibold text-slate-800">{record.phone}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "রক্তের গ্রুপ:" : "Blood Group:"}
                    </span>
                    <p className="font-semibold text-slate-800">
                      {record.bloodGroup}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "সম্ভাব্য ডেলিভারি (EDD):" : "EDD:"}
                    </span>
                    <p className="font-semibold text-slate-800">
                      {record.edd || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "জরুরি যোগাযোগ:" : "Emergency Contact:"}
                    </span>
                    <p className="font-semibold text-slate-800">
                      {record.emergencyContact || "N/A"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      {isBn ? "ঠিকানা:" : "Address:"}
                    </span>
                    <p className="font-semibold text-slate-800">
                      {record.address}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3 print:hidden">
                  <button
                    type="button"
                    onClick={onGoToPortal}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-blue-900 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-950"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {isBn ? "পেশেন্ট পোর্টালে যান" : "Go to Patient Portal"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-white px-5 py-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-50"
                  >
                    <Printer className="h-4 w-4" />
                    {isBn ? "প্রিন্ট কার্ড" : "Print Card"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecord(null)}
                    className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {isBn ? "নতুন রেজিস্ট্রেশন" : "New Registration"}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "রোগীর নাম *" : "Patient Name *"}
                  </label>
                  <input
                    required
                    value={form.patientName}
                    onChange={(e) =>
                      setForm({ ...form, patientName: e.target.value })
                    }
                    placeholder={isBn ? "পুরো নাম লিখুন" : "Enter full name"}
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "বয়স *" : "Age *"}
                  </label>
                  <input
                    required
                    type="number"
                    min="15"
                    max="55"
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    placeholder={isBn ? "যেমন: ২৬" : "e.g. 26"}
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "মোবাইল নম্বর *" : "Phone Number *"}
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "জরুরি যোগাযোগ নম্বর" : "Emergency Contact"}
                  </label>
                  <input
                    type="tel"
                    value={form.emergencyContact}
                    onChange={(e) =>
                      setForm({ ...form, emergencyContact: e.target.value })
                    }
                    placeholder={isBn ? "স্বামী বা অভিভাবকের নম্বর" : "Husband / Guardian phone"}
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "রক্তের গ্রুপ" : "Blood Group"}
                  </label>
                  <select
                    value={form.bloodGroup}
                    onChange={(e) =>
                      setForm({ ...form, bloodGroup: e.target.value })
                    }
                    className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  >
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(
                      (bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn
                      ? "শেষ মাসিকের তারিখ (LMP)"
                      : "Last Menstrual Period (LMP)"}
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-700/70" />
                    <input
                      type="date"
                      value={form.lmp}
                      onChange={(e) => handleLmpChange(e.target.value)}
                      className="w-full rounded-xl border border-blue-200 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-blue-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn
                      ? "সম্ভাব্য ডেলিভারির তারিখ (EDD)"
                      : "Expected Delivery Date (EDD)"}
                  </label>
                  <input
                    type="date"
                    value={form.edd}
                    onChange={(e) => setForm({ ...form, edd: e.target.value })}
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn ? "ঠিকানা / জেলা *" : "Address / District *"}
                  </label>
                  <input
                    required
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder={isBn ? "সিলেট" : "Sylhet"}
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {isBn
                      ? "পূর্ববর্তী স্বাস্থ্য তথ্য / নোট"
                      : "Medical History / Notes"}
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder={
                      isBn
                        ? "পূর্ববর্তী ডেলিভারি বা বিশেষ কোনো সমস্যা থাকলে লিখুন..."
                        : "Mention previous deliveries or special notes..."
                    }
                    className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-900"
                  />
                </div>

                <div className="pt-2 sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-full bg-blue-900 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-950"
                  >
                    {isBn
                      ? "রেজিস্ট্রেশন সম্পন্ন করুন"
                      : "Submit Registration"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
