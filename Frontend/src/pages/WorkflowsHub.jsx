import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitPullRequest, Clock, CheckCircle2, XCircle, RotateCcw, Send, Zap, ArrowRight, Layers } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { WorkflowTrackerDrawer } from '../components/erp/ErpArchetypes';
import {routeAllowed} from '../utils/routeAccess.js';
import { useRbac } from '../context/RbacContext.jsx';

const WorkflowsHub = () => {
  const { isAdmin, role,rbac } = useRbac();
  const [definitions, setDefinitions] = useState([]);
  const [myWorkflows, setMyWorkflows] = useState({ initiated: [], assignedToMyRole: [] });
  const [lifecycle, setLifecycle] = useState(null);
  const [outbox, setOutbox] = useState([]);
  const [selectedWf, setSelectedWf] = useState(null);
  const [selectedHistory, setSelectedHistory] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    workflowType: 'W2_SEMESTER_REGISTRATION',
    entityType: 'CourseRegistration',
    entityId: '',
    comment: '',
  });

  const loadData = async () => {
    setError('');
    let storedRole = '';
    try {
      storedRole = JSON.parse(localStorage.getItem('user') || '{}')?.role || '';
    } catch {
      storedRole = '';
    }
    const adminAccess = isAdmin || role === 'ADMIN' || storedRole === 'ADMIN';
    try {
      const [defs, mine, lifecycleRes, events] = await Promise.all([
        apiFetch('/api/workflows/definitions'),
        apiFetch('/api/workflows/my'),
        apiFetch('/api/workflows/university-lifecycle').catch(() => null),
        adminAccess ? apiFetch('/api/workflows/events/outbox').catch(() => []) : Promise.resolve([]),
      ]);
      setDefinitions(Array.isArray(defs) ? defs : []);
      setMyWorkflows(mine || { initiated: [], assignedToMyRole: [] });
      setLifecycle(lifecycleRes);
      setOutbox(Array.isArray(events) ? events : []);
    } catch (err) {
      setError(err.message || 'Unable to load workflows.');
    }
  };

  useEffect(() => {
    loadData();
  }, [isAdmin, role]);

  const handleStart = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/workflows', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ ...form, entityId: '', comment: '' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to start workflow.');
    }
  };

  const openDrawer = async (wf) => {
    setSelectedWf(wf);
    const hist = await apiFetch(`/api/workflows/${wf.id}/history`).catch(() => []);
    setSelectedHistory(Array.isArray(hist) ? hist : []);
  };

  const handleAct = async (id, decision) => {
    setError('');
    try {
      await apiFetch(`/api/workflows/${id}/act`, {
        method: 'POST',
        body: JSON.stringify({ decision, comment: `${decision} via Workflows Hub` }),
      });
      setSelectedWf(null);
      await loadData();
    } catch (err) {
      setError(err.message || `Failed to ${decision.toLowerCase()} workflow.`);
    }
  };

  const visibleStages=(lifecycle?.stages||[]).filter(s=>s.targetPath&&routeAllowed(s.targetPath,rbac));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">
          Workflow <span className="text-red-500">Tracker</span>
        </h1>
        <p className="text-sm text-slate-400">
          Review your assigned approvals and requests.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {visibleStages.length>0&&(
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white font-bold">
              <Layers className="w-4 h-4 text-red-500" />
              <span>University ERP Lifecycle · {lifecycle.role}</span>
            </div>
            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
              {lifecycle.assignedActionCount || 0} Pending Role Approval(s)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleStages.map((stage) => {
              const statusUpper = String(stage.status || '').toUpperCase();
              const tone = ['CLEARED', 'ELIGIBLE', 'COMPLETED', 'VERIFIED'].includes(statusUpper)
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : ['ACTION_REQUIRED', 'BLOCKED'].includes(statusUpper)
                  ? 'border-red-500/30 bg-red-500/10 text-red-300'
                  : 'border-sky-500/30 bg-sky-500/10 text-sky-300';
              return (
                <Link
                  key={`${stage.step}-${stage.title}`}
                  to={stage.targetPath || '/portal/dashboard'}
                  className="group rounded-xl border border-white/10 bg-black/30 hover:border-red-500/40 hover:bg-black/50 p-3.5 transition flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-slate-400">Step {stage.step} · {stage.workflowCode}</span>
                      <span className={`rounded px-1.5 py-0.5 border ${tone}`}>{stage.status}</span>
                    </div>
                    <div className="text-sm font-bold text-white group-hover:text-red-400 transition">{stage.title}</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{stage.summary}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400">
                    Open Module <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isAdmin&&<div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold">
            <GitPullRequest className="w-4 h-4 text-red-500" />
            <span>Initiate Workflow (W1–W17)</span>
          </div>
          <form onSubmit={handleStart} className="space-y-3">
            <select
              value={form.workflowType}
              onChange={(e) => setForm({ ...form, workflowType: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            >
              {definitions.map((def) => (
                <option key={def.type} value={def.type}>
                  {def.type} — {def.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Entity Type"
                value={form.entityType}
                onChange={(e) => setForm({ ...form, entityType: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Entity / Ref ID"
                value={form.entityId}
                onChange={(e) => setForm({ ...form, entityId: e.target.value })}
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              type="text"
              placeholder="Request comment / justification"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              <Send className="w-4 h-4" /> Submit Request
            </button>
          </form>
        </div>}

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold">
            <Clock className="w-4 h-4 text-red-500" />
            <span>Pending My Role Approval ({myWorkflows.assignedToMyRole?.length || 0})</span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {!myWorkflows.assignedToMyRole?.length ? (
              <p className="text-xs text-slate-500">No pending approvals for your role.</p>
            ) : (
              myWorkflows.assignedToMyRole.map((wf) => (
                <div key={wf.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => openDrawer(wf)} className="font-bold text-white hover:text-red-400 text-left">
                      #{wf.id} · {wf.workflowType} ({wf.entityType}:{wf.entityId})
                    </button>
                    <span className="text-amber-400 font-semibold">
                      Step {wf.currentStep}/{wf.totalSteps} · {wf.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAct(wf.id, 'APPROVE')}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600/80 hover:bg-emerald-600 px-2.5 py-1 text-white font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAct(wf.id, 'RETURN')}
                      className="inline-flex items-center gap-1 rounded bg-amber-600/80 hover:bg-amber-600 px-2.5 py-1 text-white font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Return
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAct(wf.id, 'REJECT')}
                      className="inline-flex items-center gap-1 rounded bg-red-600/80 hover:bg-red-600 px-2.5 py-1 text-white font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
        <div className="flex items-center gap-2 text-white font-bold">
          <Zap className="w-4 h-4 text-red-500" />
          <span>My Initiated Requests ({myWorkflows.initiated?.length || 0})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {myWorkflows.initiated?.map((wf) => (
            <div key={wf.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex items-center justify-between">
              <span className="text-slate-200">
                <strong className="text-white">{wf.workflowType}</strong> · {wf.entityType}:{wf.entityId}
              </span>
              <span className="font-semibold text-red-400">{wf.status}</span>
            </div>
          ))}
        </div>
      </div>

      {outbox.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="text-white font-bold text-sm">Cross-Module Event Outbox</div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {outbox.map((evt) => (
              <div key={evt.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex items-center justify-between">
                <span className="text-slate-200">
                  <strong className="text-white">{evt.eventType}</strong> ({evt.sourceModule} → {evt.targetModules})
                </span>
                <span className="font-semibold text-emerald-400">{evt.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <WorkflowTrackerDrawer
        workflow={selectedWf}
        history={selectedHistory}
        onClose={() => setSelectedWf(null)}
        onAct={handleAct}
      />
    </div>
  );
};

export default WorkflowsHub;
