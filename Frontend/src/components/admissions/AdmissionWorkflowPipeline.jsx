import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Info,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import Card from '../ui/Card.jsx';

const WORKFLOW_STAGES = [
  {
    step: 1,
    title: 'Application Creation',
    actor: 'Admission Desk',
    statusBadge: 'APPLIED',
    icon: UserPlus,
    tab: 'new',
    summary: 'Enter student details, 10th/12th marks, entrance score, and select JEE, Board Merit, University Entrance Test, or Management Quota.',
    highlights: [
      'Name, phone, email, department, and admission year',
      'Admission type: JEE, 12th Board Merit, University Entrance Test, or Management Quota',
      'Attach Marksheet & Aadhaar Card and optionally pay upfront or after approval',
    ],
  },
  {
    step: 2,
    title: 'Document & Eligibility Verification',
    actor: 'Admission Officer',
    statusBadge: 'DOCS_VERIFIED',
    icon: FileCheck2,
    tab: 'verification',
    summary: 'Verify identity, academic records, and eligibility manually, and record supporting review notes.',
    highlights: [
      'Inspect uploaded Marksheet and Aadhaar Card documents',
      'Confirm identity, academic certificates, and eligibility checklist',
      'Record mandatory supporting review note (minimum 8 characters)',
    ],
  },
  {
    step: 3,
    title: 'Merit Approval (SoD)',
    actor: 'Different Authorized Officer / Admin',
    statusBadge: 'MERIT_APPROVED',
    icon: Award,
    tab: 'verification',
    summary: 'Review verified application and enter positive merit rank. Segregation of duties blocks self-approval.',
    highlights: [
      'Officer who performed verification cannot approve the same application',
      'Record positive merit rank before unlocking Admission Finance',
      'Transitions application status to MERIT_APPROVED',
    ],
  },
  {
    step: 4,
    title: 'Admission Fee',
    actor: 'Admission Finance',
    statusBadge: 'PAYMENT_PENDING',
    icon: CreditCard,
    tab: 'payments',
    summary: 'Generate INR 15,000 demo registration fee demand, Razorpay order, and fee ledger. Verified payment unlocks enrollment.',
    highlights: [
      'Creates ADM-APP fee ledger demand and Razorpay payment order',
      'HMAC-SHA256 verification captures transaction (simulated test gateway)',
      'Captured payment is required before University ID issuance unlocks',
    ],
  },
  {
    step: 5,
    title: 'Confirm Enrollment',
    actor: 'Admission Desk / Admin',
    statusBadge: 'ENROLLED',
    icon: GraduationCap,
    tab: 'enrollment',
    summary: 'Confirm paid admission to generate unique University ID, student account, extended profile, and one-time onboarding code.',
    highlights: [
      'Allocates sequential institutional ID (YY000DDNNNN)',
      'Rebinds fee ledger & GST receipt automatically to the new student ID',
      'Issues single-use activation code and creates STUDENT ERP account',
    ],
  },
  {
    step: 6,
    title: 'Student Activation',
    actor: 'Student',
    statusBadge: 'ACTIVE PORTAL',
    icon: KeyRound,
    path: '/student-onboarding',
    summary: 'Student enters University ID and one-time activation code, sets their password, and completes profile details.',
    highlights: [
      'Single-use verification code validated with expiry protection',
      'Student sets personal ERP login password and updates profile',
      'Unlocks full Student ERP portal access',
    ],
  },
  {
    step: 7,
    title: 'Academic Lifecycle',
    actor: 'Academic & Exam Office',
    statusBadge: 'SEMESTER FLOW',
    icon: BookOpenCheck,
    path: '/portal/admin/academic-terms',
    summary: 'Term/course allocation -> semester fee verification -> course registration -> adviser approval -> timetable -> attendance -> assignments -> exams & results.',
    highlights: [
      'Term setup, course offerings, and adviser-approved registrations',
      'Timetable synchronization, attendance, assignments, and quizzes',
      'Verified exam marks publication and CGPA updates',
    ],
  },
];

export default function AdmissionWorkflowPipeline({ applications = [] }) {
  const containerRef = useRef(null);
  const detailRef = useRef(null);
  const [selectedStep, setSelectedStep] = useState(1);

  const counts = {
    1: applications.filter((a) => a.status === 'APPLIED').length,
    2: applications.filter((a) => a.status === 'DOCS_VERIFIED').length,
    3: applications.filter((a) => a.status === 'MERIT_APPROVED').length,
    4: applications.filter((a) => a.status === 'PAYMENT_PENDING' && a.paymentStatus !== 'PAID').length,
    5: applications.filter((a) => a.status === 'ENROLLED').length,
    6: applications.filter((a) => a.onboardingCompleted).length,
    7: applications.filter((a) => a.onboardingCompleted).length,
  };

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.adm-stage-card', {
          opacity: 0,
          scale: 0.94,
          y: 16,
          duration: 0.4,
          stagger: { each: 0.06, from: 'start', grid: 'auto' },
          ease: 'back.out(1.4)',
          clearProps: 'transform,opacity',
        });
      });
    }, containerRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (detailRef.current) {
          gsap.fromTo(
            detailRef.current,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
        }
      });
    }, detailRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, [selectedStep]);

  const activeStage = WORKFLOW_STAGES.find((s) => s.step === selectedStep) || WORKFLOW_STAGES[0];
  const ActiveIcon = activeStage.icon;

  return (
    <Card ref={containerRef} className="border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0B1220] p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 dark:border-white/10 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F]/10 dark:bg-[#2563EB]/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#1E3A5F] dark:text-sky-300">
            <ClipboardCheck size={12} aria-hidden="true" />
            New Admission Workflow — KL-ERP
          </span>
          <h2 className="mt-2 text-lg font-black tracking-tight text-slate-900 dark:text-white">
            7-Stage Admission-to-Academic Pipeline
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Select any stage to inspect ownership, state transitions, and live counts across active applications.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-600/25 bg-emerald-600/10 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          Verified End-to-End · Simulated Demo Payments
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {WORKFLOW_STAGES.map((stage) => {
          const Icon = stage.icon;
          const isSelected = stage.step === selectedStep;
          return (
            <button
              key={stage.step}
              type="button"
              onClick={() => setSelectedStep(stage.step)}
              className={`adm-stage-card cursor-pointer rounded-xl border p-3.5 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                isSelected
                  ? 'border-[#2563EB] bg-[#1E3A5F] text-white shadow-md'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] text-slate-900 dark:text-slate-100 hover:border-[#2563EB]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black ${
                    isSelected ? 'bg-white/15 text-white' : 'bg-[#1E3A5F]/10 dark:bg-white/10 text-[#1E3A5F] dark:text-sky-300'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-black tabular-nums ${
                    isSelected ? 'bg-[#16A34A] text-white' : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {counts[stage.step]}
                </span>
              </div>
              <p className={`mt-2.5 text-[10px] font-black uppercase tracking-widest ${isSelected ? 'text-sky-200' : 'text-slate-500 dark:text-slate-400'}`}>
                Step {stage.step}
              </p>
              <p className="mt-0.5 text-xs font-bold leading-snug">{stage.title}</p>
              <p className={`mt-1.5 font-mono text-[10px] font-bold ${isSelected ? 'text-emerald-300' : 'text-[#2563EB] dark:text-sky-400'}`}>
                {stage.statusBadge}
              </p>
            </button>
          );
        })}
      </div>

      <div
        ref={detailRef}
        className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
      >
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
              <ActiveIcon size={17} aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {activeStage.step}. {activeStage.title} — <span className="text-[#2563EB] dark:text-sky-400">{activeStage.actor}</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{activeStage.summary}</p>
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
            {activeStage.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-xl border border-slate-200/70 dark:border-white/10 bg-white dark:bg-black/25 px-3 py-2 text-xs text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#16A34A]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          to={activeStage.path || `/portal/admissions?tab=${activeStage.tab}`}
          className="cursor-pointer inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-emerald-700 px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-sm transition-colors"
        >
          <span>Open Step {activeStage.step}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          The admission-to-activation flow is active. Automatic seat reservation, batch allocation, and term fee setup directly from admission remain pending; demo payments are simulated and not real university transactions.
        </p>
      </div>
    </Card>
  );
}
