import React, { useState } from 'react';
import { Video, CalendarCheck, MessageSquare, Copy, Check, X } from 'lucide-react';
import { useLang } from '../i18n';

const BKASH_NUMBER = '01621874587';
const ONLINE_FEE = 800;
const ONLINE_SERIAL_STORAGE_KEY = 'dr_nurjahan_online_serial_v1';

function saveNextOnlineSerial(assignedNum: number): void {
  try {
    const nextNum = Math.max(1, Math.floor(assignedNum) + 1);
    localStorage.setItem(ONLINE_SERIAL_STORAGE_KEY, String(nextNum));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

function parseSerialNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().replace(/^#/, '');
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : null;
  }
  return null;
}

export function TelehealthBanner() {
  const { lang } = useLang();
  const [openModal, setOpenModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serialNo, setSerialNo] = useState<string | number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [form, setForm] = useState({
    patientName: '',
    age: '',
    mobile: '',
    address: '',
    preferredDate: '',
    problem: '',
    paymentMethod: 'bkash',
    trxId: '',
  });

  const apiBase = ((import.meta as { env?: Record<string, string> }).env?.VITE_API_URL || '').trim();
  const apiUrl = apiBase ? `${apiBase.replace(/\/$/, '')}/api/appointments` : '/api/appointments';

  const fetchLatestOnlineSerial = async (): Promise<number | null> => {
    try {
      const res = await fetch(`${apiUrl}?type=online`, { cache: 'no-store' });
      if (!res.ok) return null;
      const json = await res.json().catch(() => ({}));
      const list = Array.isArray(json.data) ? json.data : [];
      let maxSerial = 0;

      for (const item of list) {
        const candidate = parseSerialNumber(
          item?.serialNo ?? item?.serialNumber ?? item?.receiptNo
        );
        if (candidate !== null && candidate > maxSerial) {
          maxSerial = candidate;
        }
      }

      return maxSerial >= 1 ? maxSerial : null;
    } catch {
      return null;
    }
  };

  const handleCopyBkash = async () => {
    try {
      await navigator.clipboard.writeText(BKASH_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSerialNo(null);

    const trx = form.trxId.trim().toUpperCase();
    if ((form.paymentMethod === 'bkash' || form.paymentMethod === 'nagad') && !trx) {
      setStatusMsg({
        type: 'err',
        text:
          lang === 'bn'
            ? 'অনলাইন অ্যাপয়েন্টমেন্টের জন্য Transaction ID (TrxID) দিন।'
            : 'Please enter a Transaction ID (TrxID) for online consultation.',
      });
      return;
    }

    setSubmitting(true);
    const today = new Date().toLocaleDateString('en-GB');
    const cleanPhone = form.mobile.trim();

    const payload = {
      date: today,
      type: 'online',
      fee: ONLINE_FEE,
      consultationFee: ONLINE_FEE,
      patientName: form.patientName.trim(),
      age: form.age.trim(),
      phone: cleanPhone,
      mobile: cleanPhone,
      patientWhatsapp: cleanPhone,
      address: form.address.trim(),
      chamber: 'Online Video Consultation',
      preferredDate: form.preferredDate || today,
      problem: form.problem.trim(),
      paymentMethod: form.paymentMethod,
      trxId: form.paymentMethod === 'later' ? '' : trx,
    };

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.success === false) {
        setStatusMsg({
          type: 'err',
          text:
            data.error ||
            (lang === 'bn'
              ? `বুকিং সংরক্ষণ করা যায়নি (${res.status})। আবার চেষ্টা করুন।`
              : `Could not save online appointment (${res.status}). Please try again.`),
        });
        return;
      }

      const saved = data.data || {};
      const rawSerial =
        data.serialNo ??
        saved.serialNo ??
        data.serialNumber ??
        saved.serialNumber ??
        saved.receiptNo ??
        data.receiptNo;

      let parsedServerSerial = parseSerialNumber(rawSerial);

      if (parsedServerSerial === null) {
        parsedServerSerial = await fetchLatestOnlineSerial();
      }

      const resolvedSerial: number | string =
        parsedServerSerial ??
        (typeof rawSerial === 'string' && rawSerial.trim() && !/^confirmed$/i.test(rawSerial.trim())
          ? rawSerial.trim()
          : 'Pending Sync');

      if (parsedServerSerial !== null) {
        saveNextOnlineSerial(parsedServerSerial);
      }

      setSerialNo(resolvedSerial);
      setStatusMsg({
        type: 'ok',
        text:
          lang === 'bn'
            ? `অনলাইন অ্যাপয়েন্টমেন্ট সিরিয়াল কনফার্ম হয়েছে! (ফি: ৳${ONLINE_FEE})`
            : `Online appointment confirmed! (Fee: ৳${ONLINE_FEE})`,
      });
      setForm({
        patientName: '',
        age: '',
        mobile: '',
        address: '',
        preferredDate: '',
        problem: '',
        paymentMethod: 'bkash',
        trxId: '',
      });
    } catch (err) {
      console.error('Online appointment submit failed:', err);
      setStatusMsg({
        type: 'err',
        text:
          lang === 'bn'
            ? 'ব্যাকএন্ড সার্ভারে সংযোগ করা যাচ্ছে না। সার্ভার চালু আছে কি না দেখুন।'
            : 'Unable to connect to the backend server. Please check if the server is running.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="bg-white pb-12 pt-4">
        <div className="shell">
          <div className="relative overflow-hidden rounded-[28px] border border-royal/15 bg-gradient-to-r from-royal/[0.04] via-mist to-royal-100/30 p-6 sm:p-10 shadow-soft">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-royal/10 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col items-center justify-between gap-8 lg:flex-row">
              <div className="space-y-3 text-center lg:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  <span className="inline-flex items-center gap-2 rounded-full border border-royal/20 bg-white px-3.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-royal shadow-sm">
                    <Video className="h-3.5 w-3.5 text-royal md:animate-pulse" aria-hidden="true" />
                    {lang === 'bn' ? 'অনলাইন ভিডিও কনসালটেশন' : 'Online Telehealth Consultation'}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 shadow-xs">
                    {lang === 'bn' ? `নির্ধারিত ফি: ৳${ONLINE_FEE}` : `Fixed Fee: ৳${ONLINE_FEE}`}
                  </span>
                </div>

                <h3 className="font-display text-[1.75rem] leading-tight text-ink sm:text-[2.1rem]">
                  {lang === 'bn'
                    ? 'দূরদূরান্ত থেকে ভিডিও কলের মাধ্যমে পরামর্শ নিন'
                    : 'Consult via Video Call from Anywhere'}
                </h3>
                <p className="max-w-xl text-[0.9rem] leading-relaxed text-muted sm:text-[0.95rem]">
                  {lang === 'bn'
                    ? `নির্ধারিত কনসালটেশন ফি ৳${ONLINE_FEE}। সরাসরি চেম্বারে আসার সুযোগ না থাকলে বা জরুরি রিপোর্ট পর্যালোচনার জন্য ঘরে বসেই ভিডিও কল বা WhatsApp-এর মাধ্যমে সিরিয়াল বুক করতে পারেন।`
                    : `Fixed consultation fee is ৳${ONLINE_FEE}. Book an online session via video call or WhatsApp for quick report reviews and expert gynecological consultation from home.`}
                </p>
              </div>

              <div className="flex w-full shrink-0 flex-col gap-3.5 sm:flex-row lg:w-auto">
                <a
                  href={`https://wa.me/8801601874467?text=${encodeURIComponent(
                    `Hello, I want to book an online consultation (Fixed Fee: ৳${ONLINE_FEE}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/20 transition hover:-translate-y-0.5 hover:from-emerald-700 hover:to-teal-700"
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  {lang === 'bn' ? 'হোয়াটসঅ্যাপে বুক করুন' : 'Book on WhatsApp'}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setStatusMsg(null);
                    setSerialNo(null);
                    setOpenModal(true);
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-blue-900/25 bg-gradient-to-r from-blue-50 to-sky-50 px-5 py-3 text-sm font-semibold text-blue-950 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-900 hover:from-blue-950 hover:to-sky-800 hover:text-white hover:shadow-md"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  {lang === 'bn' ? `অনলাইন সিরিয়াল (৳${ONLINE_FEE})` : `Online Serial (৳${ONLINE_FEE})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
                Online Video Consultation
              </span>
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                {lang === 'bn' ? `নির্ধারিত ফি: ৳${ONLINE_FEE}` : `Fixed Fee: ৳${ONLINE_FEE}`}
              </span>
            </div>

            <h4 className="mt-2 text-xl font-bold text-blue-950">
              {lang === 'bn' ? 'অনলাইন অ্যাপয়েন্টমেন্ট বুকিং' : 'Book Online Appointment'}
            </h4>
            <p className="mt-1 text-xs text-slate-600">
              {lang === 'bn'
                ? `ভিডিও কল বা WhatsApp পরামর্শের জন্য ৳${ONLINE_FEE} নির্ধারিত ফি নিচের বিকাশ নম্বরে পাঠিয়ে TrxID ও তথ্য দিন।`
                : `Send the fixed ৳${ONLINE_FEE} fee to the bKash number below and submit your details with TrxID.`}
            </p>

            {serialNo !== null && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                <p className="font-semibold">{statusMsg?.text}</p>
                <p className="mt-1 font-mono text-xs">
                  {lang === 'bn' ? 'সিরিয়াল নম্বর: ' : 'Serial / Receipt No: '}
                  {typeof serialNo === 'number' ? `#${serialNo}` : serialNo} ·{' '}
                  {lang === 'bn' ? `ফি: ৳${ONLINE_FEE}` : `Fee: ৳${ONLINE_FEE}`}
                </p>
              </div>
            )}

            {statusMsg?.type === 'err' && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {statusMsg.text}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  name="patientName"
                  required
                  placeholder={lang === 'bn' ? 'রোগীর নাম *' : 'Patient Name *'}
                  value={form.patientName}
                  onChange={handleChange}
                  className="rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm sm:col-span-2"
                />
                <input
                  type="text"
                  name="age"
                  required
                  placeholder={lang === 'bn' ? 'বয়স *' : 'Age *'}
                  value={form.age}
                  onChange={handleChange}
                  className="rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="tel"
                  name="mobile"
                  required
                  placeholder="017XXXXXXXX *"
                  value={form.mobile}
                  onChange={handleChange}
                  className="rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="date"
                  name="preferredDate"
                  required
                  value={form.preferredDate}
                  onChange={handleChange}
                  className="rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <input
                type="text"
                name="address"
                placeholder={lang === 'bn' ? 'ঠিকানা / জেলা' : 'Address / District'}
                value={form.address}
                onChange={handleChange}
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  name="paymentMethod"
                  value={form.paymentMethod}
                  onChange={handleChange}
                  className="rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="bkash">bKash (৳{ONLINE_FEE})</option>
                  <option value="nagad">Nagad (৳{ONLINE_FEE})</option>
                  <option value="later">
                    {lang === 'bn'
                      ? `কনফার্মেশনের পর পেমেন্ট (৳${ONLINE_FEE})`
                      : `Pay After Confirmation (৳${ONLINE_FEE})`}
                  </option>
                </select>

                {form.paymentMethod !== 'later' && (
                  <input
                    type="text"
                    name="trxId"
                    required
                    placeholder="Transaction ID (TrxID) *"
                    value={form.trxId}
                    onChange={handleChange}
                    className="rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm uppercase"
                  />
                )}
              </div>

              {form.paymentMethod === 'bkash' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-200 bg-pink-50/70 px-3.5 py-2.5 text-xs text-slate-800">
                  <div>
                    <span className="font-semibold text-pink-900">
                      {lang === 'bn' ? 'বিকাশ নম্বর: ' : 'bKash Number: '}
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-950">{BKASH_NUMBER}</span>
                    <span className="ml-2 rounded-md bg-pink-100 px-2 py-0.5 font-semibold text-pink-900">
                      ৳{ONLINE_FEE}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyBkash}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-pink-600 to-rose-600 px-2.5 py-1 font-semibold text-white shadow-xs transition hover:from-pink-700 hover:to-rose-700"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied
                      ? lang === 'bn'
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : lang === 'bn'
                        ? 'কপি করুন'
                        : 'Copy'}
                  </button>
                </div>
              )}

              <textarea
                name="problem"
                rows={3}
                placeholder={
                  lang === 'bn' ? 'সমস্যা বা রিপোর্ট সম্পর্কে লিখুন' : 'Brief note or report details'
                }
                value={form.problem}
                onChange={handleChange}
                className="w-full rounded-xl border border-blue-200 px-3.5 py-2.5 text-sm"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-950 via-blue-800 to-sky-700 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition hover:from-blue-900 hover:to-sky-600 disabled:opacity-60"
              >
                {submitting
                  ? lang === 'bn'
                    ? 'সাবমিট হচ্ছে...'
                    : 'Submitting...'
                  : lang === 'bn'
                    ? `অনলাইন সিরিয়াল বুক করুন (৳${ONLINE_FEE})`
                    : `Confirm Online Appointment (৳${ONLINE_FEE})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
