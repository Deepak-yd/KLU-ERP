import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, ShieldCheck, AlertCircle, Lock, CreditCard } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const NoDueClearancePage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'My Dues/Fines';

  const [rbac, setRbac] = useState(null);
  const [noDues, setNoDues] = useState([]);
  const [fees, setFees] = useState([]);
  const [duesReport, setDuesReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [me, nd, feeList, report] = await Promise.all([
        apiFetch('/api/rbac/me').catch(() => null),
        apiFetch('/api/klerp/nodue').catch(() => []),
        apiFetch('/api/finance/fees').catch(() => []),
        apiFetch('/api/finance/student-fee-dues').catch(() => null),
      ]);
      setRbac(me);
      setNoDues(Array.isArray(nd) ? nd : []);
      setFees(Array.isArray(feeList) ? feeList : []);
      setDuesReport(report);
    } catch (err) {
      setError(err.message || 'Unable to load No-Due details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeView]);

  const canClearNode = (dept) => {
    const role = rbac?.role;
    const svcActions = rbac?.permissions?.STUDENT_SERVICES?.actions || [];
    if (role === 'ADMIN') return true;
    if (svcActions.includes('APPROVE')) return true;
    if (svcActions.includes('EDIT')) {
      if (role === 'WARDEN') return dept === 'HOSTEL' || dept === 'TRANSPORT';
      if (role === 'FACULTY') return dept === 'LIBRARY' || dept === 'DEPARTMENT';
      return true;
    }
    return false;
  };

  const sumByHead = (keyword) =>
    fees
      .filter((f) => (f.feeHead || '').toUpperCase().includes(keyword))
      .reduce((acc, f) => acc + Math.max(0, (f.amount || 0) - (f.paidAmount || 0)), 0);

  const handleRequestNoDue = async () => {
    setError('');
    try {
      await apiFetch('/api/klerp/nodue/request', { method: 'POST' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to request No-Due.');
    }
  };

  const handleClear = async (id, dept) => {
    setError('');
    try {
      await apiFetch(`/api/klerp/nodue/${id}/clear?department=${dept}`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to clear department.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">6-Node No-Due Pipeline (W13)</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
          <p className="text-sm text-slate-400">Independent sign-offs unlock Registrar TC/Degree (W11) &amp; Caution Deposit Refund (W6).</p>
        </div>
        {rbac?.role === 'STUDENT' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/portal/finance/fees?head=SEMESTER%20TUITION%20FEE"
              className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5 text-red-400" /> Pay Dues via Razorpay
            </Link>
            <button
              type="button"
              onClick={handleRequestNoDue}
              className="rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-bold text-white"
            >
              Apply for No Dues
            </button>
          </div>
        )}
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      {rbac?.role==='STUDENT' && <div className="liquid-glass-card p-5 overflow-x-auto space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <span>Consolidated Due List</span>
        </div>
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-2 pr-3">Sem Fee Due</th>
              <th className="py-2 pr-3">Hostel Fee Due</th>
              <th className="py-2 pr-3">Transport Due</th>
              <th className="py-2 pr-3">Re-Reg Due</th>
              <th className="py-2 pr-3">Betterment Due</th>
              <th className="py-2 pr-3">Certification Due</th>
              <th className="py-2 pr-3">Detained Due</th>
              <th className="py-2">Fine Due</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-white/5 font-bold text-white tabular-nums">
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.semFeeDue ?? sumByHead('TUITION')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.hostelFeeDue ?? sumByHead('HOSTEL')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.transportFeeDue ?? sumByHead('TRANSPORT')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.reregistrationFeeDue ?? sumByHead('RE REG')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.bettermentFeeDue ?? sumByHead('BETTERMENT')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.certificationFeeDue ?? sumByHead('CERT')}</td>
              <td className="py-3 pr-3">{duesReport?.consolidatedDueList?.detainedFeeDue ?? sumByHead('DETAIN')}</td>
              <td className="py-3 text-amber-400">{duesReport?.consolidatedDueList?.fineDue ?? (sumByHead('FINE') + sumByHead('DUE'))}</td>
            </tr>
          </tbody>
        </table>
      </div>}

      {loading ? (
        <div className="flex gap-3"><span className="liquid-shimmer" /><span className="liquid-shimmer" /></div>
      ) : (
        <div className="space-y-3">
          {noDues.map((nd) => (
            <div key={nd.id} className="liquid-glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-white">
                  <CheckSquare className="w-4 h-4 text-red-500" />
                  <span>Student: {nd.studentUsername}</span>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                  nd.status === 'CLEARED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {nd.status === 'CLEARED' ? '6/6 CLEARED · W11/W6 UNLOCKED' : nd.status}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                {[
                  ['DEPARTMENT', nd.departmentCleared],
                  ['LIBRARY', nd.libraryCleared],
                  ['HOSTEL', nd.hostelCleared],
                  ['TRANSPORT', nd.transportCleared],
                  ['STORE', nd.storeCleared],
                  ['ACCOUNTS', nd.accountsCleared],
                ].map(([dept, cleared]) => {
                  const allowed = canClearNode(dept);
                  return (
                    <div key={dept} className="rounded-xl border border-white/10 bg-black/30 p-3.5 flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-200">{dept}</span>
                      {cleared ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" /> OK
                        </span>
                      ) : allowed ? (
                        <button
                          type="button"
                          onClick={() => handleClear(nd.id, dept)}
                          className="rounded-lg bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white font-semibold"
                        >
                          Clear
                        </button>
                      ) : (
                        <span title={`Restricted to ${dept} handler`} className="inline-flex items-center gap-1 text-slate-500">
                          <Lock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NoDueClearancePage;
