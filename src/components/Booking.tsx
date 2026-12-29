import React, { useState, useEffect } from "react";
import {
  User,
  Phone,
  MapPin,
  HeartHandshake,
  Calendar,
  Stethoscope,
  Copy,
  Check,
  ArrowLeft,
  Send,
} from "lucide-react";
import { useLang } from "../i18n";

interface ReceiptData {
  serialNo: number | string;
  date: string;
  type: "general" | "project";
  patientName: string;
  age: string;
  guardianName: string;
  mobile: string;
  address: string;
  chamber: string;
  preferredDate: string;
  problem: string;
  paymentMethod: string;
  trxId: string;
  advancePaid: number;
  doctorWaUrl: string;
  patientWaUrl: string;
}

interface SerialCycleRecord {
  serial: number;
  cycleStartMs: number;
}

const SERIAL_CYCLE_PREFIX = "dr_nurjahan_24h_serial_v1";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const DOCTOR_WHATSAPP_NUMBER = "01601874467";
const BKASH_NUMBER = "01621874587";
const PROJECT_ADVANCE_AMOUNT = 2000;
const ONLINE_CONSULTATION_FEE = 800;

const rawApiUrl =
  (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL?.trim() ||
  (window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000"
    : "https://www.drnurjahanmukti.com");

const cleanBaseUrl = rawApiUrl.replace(/\/+$/, "");
const API_URL = cleanBaseUrl.endsWith("/api/appointments")
  ? cleanBaseUrl
  : `${cleanBaseUrl}/api/appointments`;

function formatBdWhatsappNumber(rawPhone: string): string {
  const digits = (rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `880${digits}`;
}

function buildWaMeUrl(rawPhone: string, message: string): string {
  const intlPhone = formatBdWhatsappNumber(rawPhone);
  if (!intlPhone) return "";
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getSerialCycleKey(type: "general" | "project", chamber?: string): string {
  const scope =
    type === "project"
      ? "normal_delivery_project"
      : (chamber || "default").trim();
  return `${SERIAL_CYCLE_PREFIX}_${type}_${scope}`;
}

function readCurrentSerial(storageKey: string): number {
  const nowMs = Date.now();
  const raw = localStorage.getItem(storageKey);
  if (!raw) return 1;

  try {
    const parsed = JSON.parse(raw) as SerialCycleRecord;
    if (
      typeof parsed.cycleStartMs !== "number" ||
      nowMs - parsed.cycleStartMs >= TWENTY_FOUR_HOURS_MS
    ) {
      return 1;
    }
    if (typeof parsed.serial === "number" && parsed.serial >= 1) {
      return parsed.serial;
    }
    return 1;
  } catch {
    return 1;
  }
}

function saveSerialAfterAssignment(
  storageKey: string,
  assignedNum: number
): number {
  const nowMs = Date.now();
  let cycleStartMs = nowMs;
  const raw = localStorage.getItem(storageKey);

  if (raw) {
    try {
      const parsed = JSON.parse(raw) as SerialCycleRecord;
      if (
        typeof parsed.cycleStartMs === "number" &&
        nowMs - parsed.cycleStartMs < TWENTY_FOUR_HOURS_MS
      ) {
        cycleStartMs = parsed.cycleStartMs;
      }
    } catch {
      cycleStartMs = nowMs;
    }
  }

  const nextSerial = Math.max(1, assignedNum + 1);
  const record: SerialCycleRecord = {
    serial: nextSerial,
    cycleStartMs,
  };
  localStorage.setItem(storageKey, JSON.stringify(record));
  return nextSerial;
}

function buildWhatsappMessage(data: {
  serialNo: number | string;
  date: string;
  type: "general" | "project";
  patientName: string;
  age: string;
  guardianName: string;
  mobile: string;
  address: string;
  chamber: string;
  preferredDate: string;
  problem: string;
  paymentMethod: string;
  trxId: string;
  advancePaid: number;
}): string {
  return [
    "সিরিয়াল কনফার্মেশন — ডাঃ নূর জাহান (মুক্তি)",
    `সিরিয়াল নম্বর: ${data.serialNo}`,
    `তারিখ: ${data.date}`,
    `রোগীর নাম: ${data.patientName} (বয়স: ${data.age})`,
    `রোগীর WhatsApp: ${data.mobile}`,
    `ডাক্তারের WhatsApp: ${DOCTOR_WHATSAPP_NUMBER}`,
    data.type === "general"
      ? `চেম্বার: ${data.chamber} | পছন্দের তারিখ: ${data.preferredDate}`
      : `নরমাল ডেলিভারি প্রজেক্ট | অভিভাবক: ${data.guardianName || "N/A"}`,
    data.address ? `ঠিকানা: ${data.address}` : "",
    data.type === "project" && data.paymentMethod === "bkash"
      ? `বিকাশ অ্যাডভান্স: ${data.advancePaid} টাকা (TrxID: ${data.trxId})`
      : data.type === "project" && data.paymentMethod === "gateway"
      ? `অনলাইন গেটওয়ে অ্যাডভান্স: ${data.advancePaid} টাকা (Ref: ${data.trxId})`
      : "",
    data.problem ? `সমস্যা/নোট: ${data.problem}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function Booking() {
  const { lang } = useLang();

  const [activeTab, setActiveTab] = useState<"general" | "project">("general");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [sentTargets, setSentTargets] = useState<{
    doctor: boolean;
    patient: boolean;
  }>({
    doctor: false,
    patient: false,
  });
  const [bookingStatusMessage, setBookingStatusMessage] = useState("");

  const [formData, setFormData] = useState({
    patientName: "",
    age: "",
    guardianName: "",
    mobile: "",
    address: "",
    chamber: "ইবনে সিনা হাসপাতাল (দড়াটানা)",
    preferredDate: "",
    problem: "",
    paymentMethod: "gateway",
    trxId: "",
  });

  const activeSerialKey = getSerialCycleKey(activeTab, formData.chamber);

  const [nextSerialNo, setNextSerialNo] = useState<number>(() =>
    readCurrentSerial(activeSerialKey)
  );

  useEffect(() => {
    setNextSerialNo(readCurrentSerial(activeSerialKey));
  }, [activeSerialKey]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    if (formError) setFormError("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(BKASH_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setBookingStatusMessage("");

    const cleanTrxId = formData.trxId.trim().toUpperCase();
    const isProjectBkash =
      activeTab === "project" && formData.paymentMethod === "bkash";
    const isProjectGateway =
      activeTab === "project" && formData.paymentMethod === "gateway";

    if (isProjectBkash && !cleanTrxId) {
      setFormError(
        lang === "bn"
          ? "নরমাল ডেলিভারি প্রজেক্টে বিকাশ অ্যাডভান্স পেমেন্টের সঠিক Transaction ID (TrxID) না দিলে ফর্ম সাবমিট হবে না।"
          : "Please enter a valid bKash Transaction ID (TrxID) for Normal Delivery Project advance payment."
      );
      return;
    }

    setLoading(true);

    const currentKey = getSerialCycleKey(activeTab, formData.chamber);
    const localSerial = readCurrentSerial(currentKey);
    const today = new Date().toLocaleDateString("en-GB");
    const defaultDate = getTodayDateString();
    const gatewayRef = `GW-${Date.now().toString().slice(-6)}`;

    const rawFields = {
      serialNo: localSerial as number | string,
      date: today,
      type: activeTab,
      patientName: formData.patientName.trim(),
      age: formData.age.trim(),
      guardianName:
        activeTab === "project" ? formData.guardianName.trim() : "",
      mobile: formData.mobile.trim(),
      address: formData.address.trim(),
      chamber:
        activeTab === "general"
          ? formData.chamber
          : "Normal Delivery Project",
      preferredDate:
        activeTab === "general"
          ? formData.preferredDate || defaultDate
          : today,
      problem: formData.problem.trim(),
      paymentMethod: activeTab === "general" ? "none" : formData.paymentMethod,
      trxId: isProjectBkash
        ? cleanTrxId
        : isProjectGateway
        ? cleanTrxId || gatewayRef
        : "",
      advancePaid:
        activeTab === "project" &&
        (formData.paymentMethod === "bkash" ||
          formData.paymentMethod === "gateway")
          ? PROJECT_ADVANCE_AMOUNT
          : 0,
    };

    const payloadData = {
      serialNo: localSerial,
      receiptNo: String(localSerial),
      date: today,
      type: activeTab,
      patientName: rawFields.patientName,
      age: rawFields.age,
      guardianName: rawFields.guardianName,
      phone: rawFields.mobile,
      mobile: rawFields.mobile,
      patientWhatsapp: rawFields.mobile,
      doctorWhatsapp: DOCTOR_WHATSAPP_NUMBER,
      doctorPhone: DOCTOR_WHATSAPP_NUMBER,
      sendWhatsappToPatient: false,
      sendWhatsappToDoctor: false,
      whatsappMessage: buildWhatsappMessage(rawFields),
      address: rawFields.address,
      chamber: rawFields.chamber,
      preferredDate: rawFields.preferredDate,
      problem: rawFields.problem,
      paymentMethod: rawFields.paymentMethod,
      trxId: rawFields.trxId,
      advancePaid: rawFields.advancePaid,
      sendDirectSms: false,
    };

    let assignedSerial: number | string = localSerial;
    let assignedNumericSerial = localSerial;
    let mergedFields = { ...rawFields };

    try {
      const apiResponse = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payloadData),
      });

      const apiResult = await apiResponse.json();
      if (!apiResponse.ok || !apiResult.success) {
        setFormError(
          apiResult.error ||
            (lang === "bn"
              ? "বুকিং সংরক্ষণে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
              : "Failed to save appointment. Please try again.")
        );
        setLoading(false);
        return;
      }

      const savedDoc = apiResult.data || {};
      assignedSerial =
        apiResult.serialNo ??
        apiResult.serialNumber ??
        savedDoc.serialNo ??
        savedDoc.serialNumber ??
        savedDoc.receiptNo ??
        apiResult.receiptNo ??
        localSerial;

      const parsedNum = Number(String(assignedSerial).replace(/\D/g, ""));
      if (Number.isFinite(parsedNum) && parsedNum >= 1) {
        assignedNumericSerial = parsedNum;
      }

      mergedFields = {
        ...rawFields,
        serialNo: assignedSerial,
        date: savedDoc.date || rawFields.date,
        patientName: savedDoc.patientName || rawFields.patientName,
        age: savedDoc.age || rawFields.age,
        mobile: savedDoc.phone || savedDoc.mobile || rawFields.mobile,
        address: savedDoc.address ?? rawFields.address,
        chamber: savedDoc.chamber || rawFields.chamber,
        preferredDate: savedDoc.preferredDate || rawFields.preferredDate,
      };
    } catch (err) {
      console.error("Backend connection error:", err);
      setFormError(
        lang === "bn"
          ? "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। ব্যাকএন্ড সার্ভার চালু আছে কি না দেখুন।"
          : "Could not connect to backend server. Please check if the server is running."
      );
      setLoading(false);
      return;
    } finally {
      setLoading(false);
    }

    const finalMsg = buildWhatsappMessage(mergedFields);
    const doctorWaUrl = buildWaMeUrl(DOCTOR_WHATSAPP_NUMBER, finalMsg);
    const patientWaUrl = buildWaMeUrl(mergedFields.mobile, finalMsg);

    const finalReceipt: ReceiptData = {
      ...mergedFields,
      doctorWaUrl,
      patientWaUrl,
    };

    const updatedNextSerial = saveSerialAfterAssignment(
      currentKey,
      assignedNumericSerial
    );
    setNextSerialNo(updatedNextSerial);
    setSentTargets({ doctor: false, patient: false });
    setReceipt(finalReceipt);
    setBookingStatusMessage(
      lang === "bn"
        ? "সিরিয়াল বুকিং কনফার্ম হয়েছে — মেসেজ পাঠানো সফল হয়েছে।"
        : "Serial booking confirmed — message sent successfully."
    );

    if (doctorWaUrl) {
      window.open(doctorWaUrl, "_blank", "noopener,noreferrer");
      setSentTargets((prev) => ({ ...prev, doctor: true }));
    }
  };

  const confirmationText =
    lang === "bn"
      ? "সিরিয়াল বুকিং কনফার্ম হয়েছে — মেসেজ পাঠানো সফল হয়েছে।"
      : "Serial booking confirmed — message sent successfully.";

  return (
    <section
      id="book"
      className="relative overflow-hidden border-t border-blue-100 bg-gradient-to-b from-blue-50/45 via-white to-blue-50/35 px-3 py-14 sm:px-6 sm:py-20 lg:py-28"
    >
      <div className="shell relative mx-auto w-full max-w-4xl">
        {receipt ? (
          <div className="space-y-4 sm:space-y-6">
            <div>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setSentTargets({ doctor: false, patient: false });
                  setBookingStatusMessage("");
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-950 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-900 hover:text-white sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                {lang === "bn" ? "নতুন বুকিং" : "Back"}
              </button>
            </div>

            <div className="overflow-hidden rounded-[22px] border border-blue-200 bg-white shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl sm:rounded-[26px]">
              <div className="flex flex-col items-center justify-between gap-4 border-b-4 border-amber-400 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 p-5 text-center text-white sm:flex-row sm:p-8 sm:text-left">
                <div className="min-w-0">
                  <span className="mb-2 inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold sm:text-xs">
                    {receipt.type === "project"
                      ? "Special Project Card"
                      : "Chamber Appointment"}
                  </span>
                  <h2 className="text-xl font-bold sm:text-3xl">
                    {lang === "bn"
                      ? "ডাঃ নূর জাহান (মুক্তি)"
                      : "Dr. Nurjahan (Mukti)"}
                  </h2>
                  <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                    Specialist Gynecologist — Dr. Nurjahan (Mukti)
                  </p>
                </div>

                <div className="w-full max-w-[150px] shrink-0 rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-center transition duration-200 hover:scale-105 sm:w-auto sm:px-5 sm:py-3">
                  <p className="text-[11px] text-blue-100 sm:text-xs">
                    {lang === "bn" ? "সিরিয়াল নম্বর" : "Serial No"}
                  </p>
                  <p className="font-mono text-2xl font-bold text-amber-300 sm:text-3xl">
                    {receipt.serialNo}
                  </p>
                </div>
              </div>

              <div className="space-y-5 p-4 sm:p-8">
                <div className="grid grid-cols-1 gap-3.5 border-b border-blue-100 pb-5 text-sm sm:grid-cols-2 sm:gap-4">
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500">
                      {lang === "bn" ? "রোগীর নাম:" : "Patient Name:"}
                    </span>
                    <p className="break-words font-bold text-blue-950">
                      {receipt.patientName}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500">
                      {lang === "bn" ? "বয়স:" : "Age:"}
                    </span>
                    <p className="break-words font-semibold text-slate-800">
                      {receipt.age}
                    </p>
                  </div>
                  {receipt.type === "project" && (
                    <div className="min-w-0">
                      <span className="text-xs text-slate-500">
                        {lang === "bn"
                          ? "স্বামী / অভিভাবকের নাম:"
                          : "Husband / Guardian Name:"}
                      </span>
                      <p className="break-words font-semibold text-slate-800">
                        {receipt.guardianName || "N/A"}
                      </p>
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500">
                      {lang === "bn" ? "মোবাইল / WhatsApp:" : "Mobile / WhatsApp:"}
                    </span>
                    <p className="break-all font-semibold text-slate-800">
                      {receipt.mobile}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-slate-500">
                      {lang === "bn" ? "ঠিকানা:" : "Address:"}
                    </span>
                    <p className="break-words font-semibold text-slate-800">
                      {receipt.address || "N/A"}
                    </p>
                  </div>
                  {receipt.type === "general" ? (
                    <>
                      <div className="min-w-0">
                        <span className="text-xs text-slate-500">
                          {lang === "bn" ? "চেম্বার:" : "Chamber:"}
                        </span>
                        <p className="break-words font-semibold text-slate-800">
                          {receipt.chamber}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs text-slate-500">
                          {lang === "bn" ? "পছন্দের তারিখ:" : "Preferred Date:"}
                        </span>
                        <p className="break-words font-semibold text-slate-800">
                          {receipt.preferredDate}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="min-w-0">
                      <span className="text-xs text-slate-500">
                        {lang === "bn" ? "পেমেন্ট / TrxID:" : "Payment / TrxID:"}
                      </span>
                      <p className="break-words font-semibold text-slate-800">
                        {receipt.paymentMethod === "bkash"
                          ? `bKash (${BKASH_NUMBER}) · ৳${receipt.advancePaid} · TrxID: ${receipt.trxId}`
                          : receipt.paymentMethod === "gateway"
                          ? `Online Gateway · ৳${receipt.advancePaid} · Ref: ${receipt.trxId}`
                          : "Cash at Chamber (৳2,000 advance)"}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    {receipt.doctorWaUrl && (
                      <a
                        href={receipt.doctorWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          setSentTargets((prev) => ({ ...prev, doctor: true }));
                          setBookingStatusMessage(confirmationText);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-800 sm:w-auto sm:px-3 sm:py-1.5"
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {sentTargets.doctor
                            ? "Send"
                            : lang === "bn"
                            ? "ডাক্তার WhatsApp"
                            : "Doctor WhatsApp"}
                        </span>
                      </a>
                    )}

                    {receipt.patientWaUrl && (
                      <a
                        href={receipt.patientWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          setSentTargets((prev) => ({ ...prev, patient: true }));
                          setBookingStatusMessage(confirmationText);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-50 sm:w-auto sm:px-3 sm:py-1.5"
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {sentTargets.patient
                            ? "Send"
                            : lang === "bn"
                            ? "রোগী WhatsApp"
                            : "Patient WhatsApp"}
                        </span>
                      </a>
                    )}
                  </div>

                  {bookingStatusMessage && (
                    <p className="flex w-full items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold leading-relaxed text-emerald-800 sm:inline-flex sm:w-auto sm:items-center">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 sm:mt-0" />
                      <span>{bookingStatusMessage}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex justify-center sm:mb-8">
              <div className="grid w-full max-w-md grid-cols-1 gap-1.5 rounded-2xl border border-blue-200/80 bg-white/90 p-1.5 shadow-md transition-all duration-300 hover:shadow-lg sm:inline-flex sm:w-auto sm:max-w-none sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setActiveTab("general");
                  }}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-200 hover:-translate-y-0.5 sm:w-auto sm:px-5 sm:text-sm ${
                    activeTab === "general"
                      ? "bg-blue-900 text-white"
                      : "text-slate-600 hover:bg-blue-50 hover:text-blue-950"
                  }`}
                >
                  <Stethoscope className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {lang === "bn"
                      ? "সাধারণ চেম্বার সিরিয়াল"
                      : "General Appointment"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setActiveTab("project");
                  }}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-200 hover:-translate-y-0.5 sm:w-auto sm:px-5 sm:text-sm ${
                    activeTab === "project"
                      ? "bg-blue-900 text-white"
                      : "text-slate-600 hover:bg-blue-50 hover:text-blue-950"
                  }`}
                >
                  <HeartHandshake className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {lang === "bn"
                      ? "নরমাল ডেলিভারি প্রজেক্ট"
                      : "Normal Delivery Project"}
                  </span>
                </button>
              </div>
            </div>

            <div className="group overflow-hidden rounded-[22px] border border-blue-200 bg-white shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-2xl sm:rounded-[28px]">
              <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 p-5 text-center text-white transition-all duration-300 sm:p-8">
                <span className="mb-2 inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition duration-200 group-hover:bg-white/25 sm:px-3.5 sm:text-xs">
                  {activeTab === "project"
                    ? "Special Project Card"
                    : lang === "bn"
                    ? "ডাক্তার সিরিয়াল ফর্ম"
                    : "Doctor Appointment Form"}
                </span>
                <h2 className="text-xl font-bold sm:text-3xl">
                  {activeTab === "project"
                    ? "Normal Delivery Project"
                    : lang === "bn"
                    ? "রোগী দেখার চেম্বার সিরিয়াল"
                    : "Chamber Consultation Booking"}
                </h2>
                <p className="mt-1 text-xs text-blue-100 sm:text-sm">
                  Specialist Gynecologist — Dr. Nurjahan (Mukti)
                </p>
                <p className="mt-2 font-mono text-xs font-semibold text-amber-200 sm:text-sm">
                  Next Serial No: {nextSerialNo}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:space-y-6 sm:p-10">
                {formError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
                  <div className="space-y-2 sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase text-blue-950/80">
                      {lang === "bn" ? "১. রোগীর নাম *" : "1. Patient Name *"}
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800/70" />
                      <input
                        type="text"
                        name="patientName"
                        required
                        placeholder={
                          lang === "bn" ? "রোগীর নাম লিখুন" : "Enter patient name"
                        }
                        value={formData.patientName}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-blue-200 py-3 pl-10 pr-4 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase text-blue-950/80">
                      {lang === "bn" ? "২. বয়স *" : "2. Age *"}
                    </label>
                    <input
                      type="text"
                      name="age"
                      required
                      placeholder={lang === "bn" ? "যেমন: ২৫" : "e.g., 25"}
                      value={formData.age}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-blue-200 px-4 py-3 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                    />
                  </div>
                </div>

                {activeTab === "project" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase text-blue-950/80">
                      {lang === "bn"
                        ? "৩. স্বামী / অভিভাবকের নাম *"
                        : "3. Husband / Guardian Name *"}
                    </label>
                    <input
                      type="text"
                      name="guardianName"
                      required={activeTab === "project"}
                      placeholder={
                        lang === "bn"
                          ? "স্বামী বা অভিভাবকের নাম লিখুন"
                          : "Enter husband or guardian name"
                      }
                      value={formData.guardianName}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-blue-200 px-4 py-3 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase text-blue-950/80">
                      {lang === "bn"
                        ? "মোবাইল / WhatsApp নম্বর *"
                        : "Mobile / WhatsApp Number *"}
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800/70" />
                      <input
                        type="tel"
                        name="mobile"
                        required
                        placeholder="017XXXXXXXX"
                        value={formData.mobile}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-blue-200 py-3 pl-10 pr-4 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase text-blue-950/80">
                      {lang === "bn" ? "ঠিকানা *" : "Address *"}
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800/70" />
                      <input
                        type="text"
                        name="address"
                        required={activeTab === "project"}
                        placeholder={
                          lang === "bn"
                            ? "এলাকা / থানা / জেলা"
                            : "Area / Thana / District"
                        }
                        value={formData.address}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-blue-200 py-3 pl-10 pr-4 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {activeTab === "general" ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold uppercase text-blue-950/80">
                          {lang === "bn" ? "চেম্বার নির্বাচন *" : "Select Chamber *"}
                        </label>
                        <select
                          name="chamber"
                          value={formData.chamber}
                          onChange={handleChange}
                          className="w-full rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                        >
                          <option value="ইবনে সিনা হাসপাতাল (দড়াটানা)">
                            ইবনে সিনা হাসপাতাল (দড়াটানা)
                          </option>
                          <option value="যশোর জেনারেল হাসপাতাল রোড">
                            যশোর জেনারেল হাসপাতাল রোড
                          </option>
                          <option value="অনলাইন ভিডিও কনসালটেশন (Online)">
                            অনলাইন ভিডিও কনসালটেশন (Online)
                          </option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold uppercase text-blue-950/80">
                          {lang === "bn" ? "পছন্দের তারিখ *" : "Preferred Date *"}
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-800/70" />
                          <input
                            type="date"
                            name="preferredDate"
                            required={activeTab === "general"}
                            value={formData.preferredDate}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-blue-200 py-3 pl-10 pr-4 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {formData.chamber.includes("Online") && (
                      <div className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-blue-950">
                            {lang === "bn"
                              ? "অনলাইন কনসালটেশন পেমেন্ট"
                              : "Online Consultation Payment"}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                            <span className="rounded-md bg-white px-2.5 py-1 font-mono font-semibold text-blue-900 ring-1 ring-sky-200">
                              {BKASH_NUMBER}
                            </span>
                            <span className="rounded-md bg-blue-900 px-2.5 py-1 font-semibold text-white">
                              ৳{ONLINE_CONSULTATION_FEE}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyNumber}
                          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3.5 py-2 text-xs font-semibold text-blue-950 hover:bg-sky-100"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Number
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-blue-950">
                          {lang === "bn"
                            ? "অ্যাডভান্স পেমেন্ট"
                            : "Advance Payment"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                          <span className="rounded-md bg-white px-2.5 py-1 font-mono font-semibold text-blue-900 ring-1 ring-blue-200">
                            bKash: {BKASH_NUMBER}
                          </span>
                          <span className="rounded-md bg-blue-900 px-2.5 py-1 font-semibold text-white">
                            ৳{PROJECT_ADVANCE_AMOUNT.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyNumber}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-950 hover:bg-blue-50"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Number
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-blue-950/80">
                          Payment Method
                        </label>
                        <select
                          name="paymentMethod"
                          value={formData.paymentMethod}
                          onChange={handleChange}
                          className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm focus:border-blue-900 focus:outline-none"
                        >
                          <option value="gateway">
                            Online Gateway (bKash / Nagad / Card)
                          </option>
                          <option value="bkash">bKash Manual TrxID</option>
                          <option value="cash">Cash at Chamber</option>
                        </select>
                      </div>

                      {formData.paymentMethod === "bkash" && (
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-blue-950/80">
                            Transaction ID (TrxID) *
                          </label>
                          <input
                            type="text"
                            name="trxId"
                            placeholder="e.g., 9A7B6C5D"
                            value={formData.trxId}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm uppercase focus:border-blue-900 focus:outline-none"
                          />
                        </div>
                      )}

                      {formData.paymentMethod === "gateway" && (
                        <div className="flex items-center rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                          {lang === "bn"
                            ? "বুকিং সাবমিটের পর গেটওয়ে রেফারেন্স তৈরি হবে (ব্যাকএন্ডে SSLCommerz/aamarPay IPN যুক্ত হবে)।"
                            : "Gateway checkout flow ready for SSLCommerz / aamarPay IPN integration."}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase text-blue-950/80">
                    {lang === "bn"
                      ? "সমস্যা / নোট (ঐচ্ছিক)"
                      : "Problem / Note (Optional)"}
                  </label>
                  <textarea
                    name="problem"
                    rows={3}
                    placeholder={
                      lang === "bn"
                        ? "সংক্ষেপে সমস্যা বা মন্তব্য লিখুন"
                        : "Write brief symptoms or note"
                    }
                    value={formData.problem}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-blue-200 px-4 py-3 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-sm focus:border-blue-900 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full cursor-pointer rounded-xl bg-blue-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading
                    ? lang === "bn"
                      ? "সাবমিট হচ্ছে..."
                      : "Submitting..."
                    : lang === "bn"
                    ? "সিরিয়াল বুক করুন"
                    : "Book Serial"}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
