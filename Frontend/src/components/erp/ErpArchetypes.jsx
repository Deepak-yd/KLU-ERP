import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Lock, X, Clock } from 'lucide-react';

export const KpiStatCard = ({ label, value, subtitle, icon: Icon, accent = 'text-red-500', to }) => {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  const inner = (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="liquid-glass-card p-5 h-full flex flex-col justify-between min-h-[138px]"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center ${accent}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="mt-4">
        {value !== null && value !== undefined ? (
          <motion.div
            key={String(value)}
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            className="text-3xl font-black tracking-tight text-white tabular-nums"
          >
            {value}
          </motion.div>
        ) : (
          <div className="liquid-shimmer my-1" />
        )}
        {subtitle && <div className="mt-2 text-xs text-slate-400">{subtitle}</div>}
      </div>
    </motion.div>
  );
  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner;
};

export const FourGateComplianceCard = ({ title, gates = [], footerAction }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    className="liquid-glass-card p-5 space-y-4"
  >
    <div className="text-sm font-bold text-white">{title}</div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {gates.map((gate, idx) => (
        <motion.div
          key={gate.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: idx * 0.05 }}
          className={`rounded-xl border p-3.5 space-y-2 ${
            gate.passed
              ? 'border-emerald-500/30 bg-emerald-500/10'
              : 'border-red-500/30 bg-red-500/10'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">{gate.label}</span>
            {gate.passed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <Lock className="w-4 h-4 text-red-400" />
            )}
          </div>
          <div className="text-xs text-slate-300 tabular-nums">{gate.detail}</div>
          {!gate.passed && gate.ctaTo && (
            <Link
              to={gate.ctaTo}
              className="inline-block rounded-lg bg-red-600 hover:bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              {gate.ctaLabel || 'Resolve'}
            </Link>
          )}
        </motion.div>
      ))}
    </div>
    {footerAction}
  </motion.div>
);

export const WorkflowTrackerDrawer = ({ workflow, history = [], onClose, onAct }) => (
  <AnimatePresence>
    {workflow && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      >
        <motion.div
          initial={{ x: 420 }}
          animate={{ x: 0 }}
          exit={{ x: 420 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="w-full max-w-[420px] h-full bg-[#0a0a0d] border-l border-white/10 p-6 flex flex-col justify-between overflow-y-auto"
        >
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-red-500">
                {workflow.workflowType}
              </div>
              <h3 className="text-lg font-black text-white">
                #{workflow.id} · {workflow.entityType}:{workflow.entityId}
              </h3>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
            <span className="text-slate-400">
              Stage {workflow.currentStep}/{workflow.totalSteps} · {workflow.currentApproverRole || 'Completed'}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-400">
              <Clock className="w-3.5 h-3.5" /> {workflow.status}
            </span>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Timeline</div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">Initiated by {workflow.initiatorUsername}</p>
            ) : (
              history.map((h) => (
                <div key={h.id} className="rounded-xl border border-white/10 bg-black/40 p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">{h.actorUsername} ({h.actorRole})</span>
                    <span className="text-emerald-400 font-semibold">{h.decision}</span>
                  </div>
                  {h.comment && <p className="text-slate-400 italic">"{h.comment}"</p>}
                </div>
              ))
            )}
          </div>
        </div>

        {onAct && !['APPROVED', 'REJECTED', 'CANCELLED'].includes(workflow.status) && (
          <div className="pt-4 border-t border-white/10 flex gap-2">
            <button
              type="button"
              onClick={() => onAct(workflow.id, 'APPROVE')}
              className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 py-2 text-xs font-bold text-white"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => onAct(workflow.id, 'RETURN')}
              className="flex-1 rounded-lg bg-amber-600 hover:bg-amber-700 py-2 text-xs font-bold text-white"
            >
              Revise
            </button>
            <button
              type="button"
              onClick={() => onAct(workflow.id, 'REJECT')}
              className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 py-2 text-xs font-bold text-white"
            >
              Reject
            </button>
          </div>
        )}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export const SplitScreenScrutinyCard = ({ title, documentUrl, checklist = [], onApprove, onReject }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    className="liquid-glass-card p-5 grid grid-cols-1 lg:grid-cols-2 gap-5"
  >
    <div className="rounded-xl border border-white/10 bg-black/40 p-4 flex flex-col justify-between min-h-[260px]">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-400">Document Preview</div>
      {documentUrl ? (
        <iframe title={title} src={documentUrl} className="w-full h-56 rounded-lg border border-white/10 mt-2" />
      ) : (
        <div className="flex-1 flex items-center justify-center text-xs text-slate-500">No document attached</div>
      )}
    </div>
    <div className="space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="space-y-2">
          {checklist.map((item) => (
            <div key={item.label} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
              <span className="text-slate-400">{item.label}</span>
              <span className="font-bold text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
      {(onApprove || onReject) && (
        <div className="flex gap-2 pt-2">
          {onApprove && (
            <button type="button" onClick={onApprove} className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 py-2 text-xs font-bold text-white">
              Verify &amp; Approve
            </button>
          )}
          {onReject && (
            <button type="button" onClick={onReject} className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 py-2 text-xs font-bold text-white">
              Reject
            </button>
          )}
        </div>
      )}
    </div>
  </motion.div>
);

export const WeeklyMatrixGrid = ({ days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], slotsByDay = {} }) => (
  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
    {days.map((day, dayIdx) => {
      const items = slotsByDay[day] || [];
      return (
        <motion.div
          key={day}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: dayIdx * 0.04 }}
          className="liquid-glass-card p-4 space-y-2.5"
        >
          <div className="text-xs font-black uppercase tracking-widest text-red-500">{day}</div>
          {items.length === 0 ? (
            <p className="text-[11px] text-slate-500">No slots</p>
          ) : (
            items.map((slot, idx) => (
              <div key={slot.id ?? idx} className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-xs space-y-0.5">
                <div className="font-bold text-white">{slot.title}</div>
                <div className="text-[11px] text-slate-400">{slot.time}</div>
                <div className="text-[11px] text-emerald-400">{slot.room}</div>
              </div>
            ))
          )}
        </motion.div>
      );
    })}
  </div>
);
