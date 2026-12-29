import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Baby,
  HeartPulse,
  Scissors,
  ShieldCheck,
  Sprout,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useLang } from "../i18n";
import { Reveal, SectionHeading } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;

const ICONS: LucideIcon[] = [
  Baby,
  HeartPulse,
  Scissors,
  Sprout,
  Waves,
  ShieldCheck,
];

interface ServiceItem {
  title: string;
  description: string;
  tags: string[];
}

const FALLBACK_SERVICES_EN: ServiceItem[] = [
  {
    title: "Pregnancy & antenatal care",
    description:
      "Complete care from your first scan to postnatal recovery, with clear guidance at every visit.",
    tags: ["Antenatal", "Postnatal"],
  },
  {
    title: "High-risk pregnancy",
    description:
      "Specialist monitoring for twins, gestational diabetes, pre-eclampsia and previous pregnancy loss.",
    tags: ["Twin pregnancy", "Diabetes"],
  },
  {
    title: "Laparoscopic surgery",
    description:
      "Smaller incisions, less pain and faster recovery for ovarian cysts, fibroids and endometriosis.",
    tags: ["Fibroids", "Endometriosis"],
  },
  {
    title: "Fertility & conception care",
    description:
      "Calm, structured investigation and treatment for couples trying to conceive, with counselling alongside.",
    tags: ["Ovulation care", "Counselling"],
  },
  {
    title: "PCOS, hormones & periods",
    description:
      "Practical management for irregular cycles, PCOS, thyroid-related concerns and heavy bleeding.",
    tags: ["PCOS", "Cycle care"],
  },
  {
    title: "Cervical & uterine health",
    description:
      "Pap smears, HPV guidance, colposcopy and menopause support — always in a private setting.",
    tags: ["Pap smear", "Menopause"],
  },
];

export function Services() {
  const { t, lang } = useLang();
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const eyebrow = t?.services?.eyebrow || "Areas of care";
  const heading = t?.services?.heading || "Specialised, whole-woman care";
  const intro =
    t?.services?.intro ||
    "Each service is shaped around the person in front of me — from delivery room to operating theatre, from adolescence to menopause.";

  const items: ServiceItem[] =
    Array.isArray(t?.services?.items) && t.services.items.length >= 6
      ? t.services.items.slice(0, 6)
      : FALLBACK_SERVICES_EN;

  const ctaTitle =
    t?.services?.ctaTitle ||
    (lang === "bn"
      ? "পরামর্শ বা সিরিয়ালের জন্য অ্যাপয়েন্টমেন্ট বুক করুন"
      : "Book a consultation or serial");
  const ctaText =
    t?.services?.ctaText ||
    (lang === "bn"
      ? "আপনার প্রয়োজন অনুযায়ী সঠিক পরামর্শ ও চিকিৎসার জন্য সরাসরি চেম্বারে সিরিয়াল নিন।"
      : "Schedule a visit for personalised guidance, evaluation and care.");
  const ctaButton =
    t?.services?.ctaButton ||
    (lang === "bn" ? "অ্যাপয়েন্টমেন্ট নিন" : "Book Appointment");

  return (
    <section
      id="services"
      className="relative overflow-hidden border-t border-blue-100 bg-gradient-to-b from-white via-blue-50/40 to-white py-20 lg:py-28"
    >
      <motion.div
        animate={isDesktop ? { x: [0, 18, 0], y: [0, -14, 0] } : { x: 0, y: 0 }}
        transition={
          isDesktop
            ? { duration: 9, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0 }
        }
        className="pointer-events-none absolute right-0 top-1/3 h-[420px] w-[420px] translate-x-1/2 rounded-full bg-blue-200/35 blur-3xl"
        aria-hidden="true"
      />
      <motion.div
        animate={isDesktop ? { x: [0, -18, 0], y: [0, 14, 0] } : { x: 0, y: 0 }}
        transition={
          isDesktop
            ? { duration: 10, repeat: Infinity, ease: "easeInOut" }
            : { duration: 0 }
        }
        className="pointer-events-none absolute -left-28 bottom-20 h-80 w-80 rounded-full bg-sky-200/25 blur-3xl"
        aria-hidden="true"
      />

      <div className="shell relative">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-16">
          <SectionHeading eyebrow={eyebrow} title={heading} />
          <Reveal delay={isDesktop ? 0.12 : 0.04}>
            <p className="max-w-lg text-[1rem] leading-[1.9] text-slate-700 sm:text-[1.06rem] lg:ml-auto lg:border-l lg:border-blue-200 lg:pl-8">
              {intro}
            </p>
          </Reveal>
        </div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: isDesktop ? 0.12 : 0.05 }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: isDesktop ? 0.09 : 0.04,
              },
            },
          }}
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((service, index) => {
            const Icon = ICONS[index % ICONS.length];
            const fromLeft = index % 2 === 0;
            const slideOffset = isDesktop ? 36 : 18;

            return (
              <motion.article
                key={`${service.title}-${index}`}
                variants={{
                  hidden: {
                    opacity: 0,
                    x: fromLeft ? -slideOffset : slideOffset,
                    y: isDesktop ? 16 : 8,
                  },
                  visible: {
                    opacity: 1,
                    x: 0,
                    y: 0,
                    transition: {
                      duration: isDesktop ? 0.6 : 0.35,
                      ease: EASE,
                    },
                  },
                }}
                whileHover={isDesktop ? { x: 5, y: -8 } : undefined}
                whileTap={!isDesktop ? { scale: 0.99 } : undefined}
                transition={{ duration: 0.28, ease: EASE }}
                className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-blue-100 bg-white p-6 shadow-[0_18px_38px_-14px_rgba(30,58,138,0.24)] transition-all duration-500 ease-out active:border-blue-300 active:shadow-[0_24px_56px_-14px_rgba(30,58,138,0.3)] lg:shadow-[0_14px_36px_-14px_rgba(23,37,84,0.16)] lg:hover:-translate-y-2 lg:hover:translate-x-1 lg:hover:border-blue-300 lg:hover:bg-gradient-to-b lg:hover:from-white lg:hover:via-blue-50/35 lg:hover:to-sky-50/65 lg:hover:shadow-[0_24px_56px_-14px_rgba(30,58,138,0.3)] sm:p-7"
              >
                <span
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-100 bg-gradient-to-r from-blue-950 via-blue-700 to-sky-400 transition-transform duration-500 lg:scale-x-0 lg:group-hover:scale-x-100"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute -right-2 -top-4 font-display text-[5.4rem] leading-none text-blue-950/[0.05] transition-all duration-500 lg:group-hover:-translate-y-1 lg:group-hover:text-blue-800/[0.11]"
                  aria-hidden="true"
                >
                  0{index + 1}
                </span>

                <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-blue-950/5 text-blue-900 ring-1 ring-blue-900/15 transition-all duration-500 lg:group-hover:scale-110 lg:group-hover:rotate-3 lg:group-hover:bg-blue-900 lg:group-hover:text-white lg:group-hover:shadow-[0_14px_28px_-10px_rgba(30,58,138,0.75)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>

                <h3 className="mt-6 font-display text-[1.55rem] leading-[1.25] text-blue-950 transition-all duration-300 lg:group-hover:translate-x-1 lg:group-hover:text-blue-900">
                  {service.title}
                </h3>
                <p className="mt-3 text-[0.9rem] leading-[1.85] text-slate-600 transition-colors duration-300 lg:group-hover:text-slate-700">
                  {service.description}
                </p>

                <div className="mt-auto flex flex-wrap gap-2 border-t border-blue-100/80 pt-5 transition-colors duration-300 lg:group-hover:border-blue-200">
                  {service.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-blue-200/80 bg-blue-50/60 px-3 py-1 text-[0.7rem] font-medium text-blue-900/80 transition-all duration-300 lg:group-hover:border-blue-400/60 lg:group-hover:bg-blue-900 lg:group-hover:text-white"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.article>
            );
          })}
        </motion.div>

        <Reveal>
          <div className="group relative mt-12 flex flex-col gap-5 overflow-hidden rounded-[26px] border border-blue-400/20 bg-gradient-to-br from-blue-950 via-blue-900 to-blue-950 px-6 py-8 text-white shadow-[0_22px_54px_-15px_rgba(23,37,84,0.45)] transition-all duration-500 lg:hover:-translate-y-1 lg:hover:shadow-[0_28px_64px_-15px_rgba(23,37,84,0.58)] sm:flex-row sm:items-center sm:justify-between sm:px-9">
            <HeartPulse
              className="pointer-events-none absolute -bottom-10 right-20 h-44 w-44 text-sky-300/[0.08] transition-transform duration-700 lg:group-hover:scale-110"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="font-display text-[1.68rem] leading-tight text-white">
                {ctaTitle}
              </p>
              <p className="mt-2 max-w-xl text-[0.9rem] leading-relaxed text-blue-100/80">
                {ctaText}
              </p>
            </div>
            <a
              href="#book"
              className="relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold text-blue-950 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-sky-100 hover:shadow-lg"
            >
              {ctaButton}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 lg:group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default Services;
