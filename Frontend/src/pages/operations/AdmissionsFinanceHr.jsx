import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserPlus, Wallet, Briefcase, CheckCircle2, Banknote } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { Can, useRbac } from '../../context/RbacContext';

const FEE_HEADS = [
  'TUITION FEE',
  'HOSTEL',
  'EXAM SECTION - CERTIFICATES',
  'END SEM EXAM FEE',
  'PLACEMENT',
  'SPORTS',
  'ERP/SAP FEE',
  'REMEDIAL CLASS FEE',
  'COURSERA FEE',
  'SKILL DEVELOPMENT FEES',
  'TRAININGS FEE',
  'RE REGISTRATION FEE',
  'DETAINED COURSE REGISTRATION',
  'EMPLOYABILITY CAREER PATH',
  'CAREER DEVELOPMENT FEES',
  'DUES',
  'OTHER FEES',
];

const FEE_TABS = ['My Payments', 'My SEM Fee Structure', 'Verify Fee Payment Status', 'Pay Fee Head'];

const AdmissionsFinanceHr = () => {
  const [searchParams] = useSearchParams();
  const { rbac } = useRbac();
  const [applications, setApplications] = useState([]);
  const [fees, setFees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [feeTab, setFeeTab] = useState('My Payments');
  const [selectedHead, setSelectedHead] = useState(FEE_HEADS[0]);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'CASUAL', substituteUsername: 'FAC1002', reason: '' });
  const [payrollForm, setPayrollForm] = useState({ periodKey: '2026-12', employeeUsername: 'FAC1001', grossSalary: '95000', deductions: '8500' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const tab = searchParams.get('tab');
    const head = searchParams.get('head');
    if (tab && FEE_TABS.includes(tab)) setFeeTab(tab);
    if (head && FEE_HEADS.includes(head)) {
      setFeeTab('Pay Fee Head');
      setSelectedHead(head);
    }
  }, [searchParams]);

  const load = async () => {
    setError('');
    try {
      const [apps, feeList, leaveList, payrollList] = await Promise.all([
        apiFetch('/api/admissions').catch(() => []),
        apiFetch('/api/finance/fees').catch(() => []),
        apiFetch('/api/hr/leaves').catch(() => []),
        apiFetch('/api/hr/payroll').catch(() => []),
      ]);
      setApplications(Array.isArray(apps) ? apps : []);
      setFees(Array.isArray(feeList) ? feeList : []);
      setLeaves(Array.isArray(leaveList) ? leaveList : []);
      setPayroll(Array.isArray(payrollList) ? payrollList : []);
    } catch (err) {
      setError(err.message || 'Unable to load operations data.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (path, msg) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(path, { method: 'POST' });
      setMessage(msg);
      await load();
    } catch (err) {
      setError(err.message || 'Operation blocked.');
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/hr/leaves', {
        method: 'POST',
        body: JSON.stringify(leaveForm),
      });
      setMessage('HR leave request submitted (W7).');
      setLeaveForm({ ...leaveForm, reason: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Failed to apply leave.');
    }
  };

  const handleComputePayroll = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/hr/payroll/compute', {
        method: 'POST',
        body: JSON.stringify({
          periodKey: payrollForm.periodKey,
          employeeUsername: payrollForm.employeeUsername,
          grossSalary: Number(payrollForm.grossSalary),
          deductions: Number(payrollForm.deductions),
        }),
      });
      setMessage(`Payroll computed for ${payrollForm.employeeUsername} (W9).`);
      await load();
    } catch (err) {
      setError(err.message || 'Payroll computation blocked.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">
          Fee Payments, Admissions &amp; <span className="text-red-500">HR.</span>
        </h1>
        <p className="text-sm text-slate-400">
          KLERP Fee Heads, W1 Admissions, W5/W6 Waivers &amp; Refunds, and W7–W9 HR Leaves &amp; Payroll.
        </p>
      </div>

      {feeTab === 'Pay Fee Head' && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-300">
          Selected Fee Head: <strong className="text-white">PAY - {selectedHead}</strong> (handled by Accounts Staff &amp; Finance Officer)
        </div>
      )}

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Wallet className="w-4 h-4 text-red-500" />
            <span>Fee Ledgers ({fees.length})</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {fees.map((f) => (
              <div key={f.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
                <span className="text-white">{f.studentId} · {f.feeHead}</span>
                <span className="text-emerald-400 font-semibold">{f.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <UserPlus className="w-4 h-4 text-red-500" />
            <span>Admissions W1 ({applications.length})</span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {applications.map((a) => (
              <div key={a.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-white font-semibold">{a.applicantName}</span> ({a.department}) · <span className="text-amber-400">{a.status}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {a.status === 'APPLIED' && (
                    <Can module="ADMISSION" action="EDIT">
                      <button type="button" onClick={() => act(`/api/admissions/${a.id}/verify`, `Verified application #${a.id}`)} className="rounded bg-blue-600 hover:bg-blue-700 px-2 py-0.5 text-white font-semibold">
                        Verify Docs
                      </button>
                    </Can>
                  )}
                  {a.status === 'DOCS_VERIFIED' && (
                    <Can module="ADMISSION" action="APPROVE">
                      <button type="button" onClick={() => act(`/api/admissions/${a.id}/approve-merit`, `Merit approved #${a.id}`)} className="rounded bg-amber-600 hover:bg-amber-700 px-2 py-0.5 text-white font-semibold">
                        Approve Merit
                      </button>
                    </Can>
                  )}
                  {['MERIT_APPROVED', 'FEE_PAID'].includes(a.status) && (
                    <Can module="ADMISSION" action="APPROVE">
                      <button type="button" onClick={() => act(`/api/admissions/${a.id}/enrol`, `Enrolled student for #${a.id}`)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-white font-semibold">
                        Enrol (W1)
                      </button>
                    </Can>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Briefcase className="w-4 h-4 text-red-500" />
            <span>HR Leave Requests W7 ({leaves.length})</span>
          </div>
          <Can module="HR_PAYROLL" action="CREATE">
            <form onSubmit={handleApplyLeave} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white">
                <option value="CASUAL">CASUAL</option>
                <option value="EARNED">EARNED</option>
                <option value="MEDICAL">MEDICAL</option>
              </select>
              <input type="text" required placeholder="Reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">Apply Leave</button>
            </form>
          </Can>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {leaves.map((l) => (
              <div key={l.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex items-center justify-between gap-2">
                <span className="text-white">{l.employeeUsername} · {l.leaveType} · <span className="text-amber-400">{l.status}</span></span>
                {l.status === 'PENDING' && (
                  <Can module="HR_PAYROLL" action="APPROVE">
                    <button type="button" onClick={() => act(`/api/hr/leaves/${l.id}/approve`, `Approved leave #${l.id}`)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-white font-semibold">
                      Approve
                    </button>
                  </Can>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Banknote className="w-4 h-4 text-red-500" />
            <span>Payroll Runs W9 ({payroll.length})</span>
          </div>
          {rbac?.role === 'ADMIN' && (
            <Can module="HR_PAYROLL" action="CREATE">
              <form onSubmit={handleComputePayroll} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input type="text" required placeholder="Period" value={payrollForm.periodKey} onChange={(e) => setPayrollForm({ ...payrollForm, periodKey: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
                <input type="text" required placeholder="Employee" value={payrollForm.employeeUsername} onChange={(e) => setPayrollForm({ ...payrollForm, employeeUsername: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
                <input type="number" required placeholder="Gross" value={payrollForm.grossSalary} onChange={(e) => setPayrollForm({ ...payrollForm, grossSalary: e.target.value })} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
                <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">Compute</button>
              </form>
            </Can>
          )}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {payroll.map((p) => {
              const sameActor = p.computedBy && rbac?.username && p.computedBy.toLowerCase() === rbac.username.toLowerCase();
              return (
                <div key={p.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex items-center justify-between gap-2">
                  <span className="text-white">{p.employeeUsername} ({p.periodKey}) · INR {p.netSalary} · <span className="text-emerald-400">{p.status}</span></span>
                  {p.status === 'COMPUTED' && rbac?.role === 'ADMIN' && (
                    <Can module="HR_PAYROLL" action="APPROVE" sodBlockedReason={sameActor ? 'SoD: Computer cannot approve own payroll.' : ''}>
                      <button type="button" onClick={() => act(`/api/hr/payroll/${p.id}/approve`, `Approved payroll #${p.id}`)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-white font-semibold">
                        Approve
                      </button>
                    </Can>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdmissionsFinanceHr;
