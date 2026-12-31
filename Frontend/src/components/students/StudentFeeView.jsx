import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, RotateCcw, ShieldCheck, Trash2, Unlock, Wallet } from 'lucide-react';
import Card from '../ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const formatCurrency = (val) => `INR ${Number(val || 0).toLocaleString('en-IN')}`;
const SEMESTERS = [];

const StudentFeeView = ({ dossier, verificationMode = false }) => {
  const [accessOverview, setAccessOverview] = useState(null);
  const [selectedSemester, setSelectedSemester] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const studentId = dossier?.student?.id;

  const loadAccess = useCallback(async () => {
    if (!verificationMode || !studentId) return;
    setError('');
    try {
      const data = await apiFetch(`/api/academic/registrations/access/${studentId}`);
      setAccessOverview(data);
      setSelectedSemester(old=>data.semesters?.some(s=>s.semester===old)?old:data.semesters?.[0]?.semester||'');
    } catch (err) {
      setError(err.message || 'Unable to check course registration clearance.');
    }
  }, [verificationMode, studentId]);

  useEffect(() => {
    setNotice('');
    setError('');
    loadAccess();
  }, [loadAccess]);

  if (!dossier?.student) {
    return (
      <Card className="border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
        Select a student to view {verificationMode ? 'fee verification & course registration clearance' : 'fee ledger details'}.
      </Card>
    );
  }

  const s = dossier.student;
  const fees = Array.isArray(dossier.fees) ? dossier.fees : [];
  const payments = Array.isArray(dossier.payments) ? dossier.payments : [];
  const feeDue = accessOverview?.outstandingFeeDue ?? s.feeDue ?? 0;
  const feesCleared = feeDue <= 0;
  const allRegs = accessOverview?.registrations || [];
  const selectedSemesterRegs = allRegs.filter(
    (r) => (r.semester || '').toUpperCase() === selectedSemester.toUpperCase()
  );

  const handleGrantAccess = async (semester) => {
    setError('');
    setNotice('');
    setBusyKey(`grant:${semester}`);
    try {
      const updated = await apiFetch('/api/academic/registrations/access/grant', {
        method: 'POST',
        body: JSON.stringify({
          studentIdentifier: String(s.id),
          semester,
          remarks: remarks.trim() || undefined,
        }),
      });
      setAccessOverview(updated);
      setRemarks('');
      setNotice(`Verified fees (INR 0 due) & opened ${semester} course registration for ${s.institutionalId}.`);
    } catch (err) {
      setError(err.message || 'Could not grant registration access.');
    } finally {
      setBusyKey('');
    }
  };

  const handleRevokeAccess = async (semester) => {
    setError('');
    setNotice('');
    setBusyKey(`revoke:${semester}`);
    try {
      const updated = await apiFetch('/api/academic/registrations/access/revoke', {
        method: 'POST',
        body: JSON.stringify({
          studentIdentifier: String(s.id),
          semester,
          remarks: remarks.trim() || 'Locked by faculty advisor',
        }),
      });
      setAccessOverview(updated);
      setNotice(`Locked ${semester} course registration for ${s.institutionalId}.`);
    } catch (err) {
      setError(err.message || 'Could not lock registration access.');
    } finally {
      setBusyKey('');
    }
  };

  const review = async (semester,approve) => {
    if(!approve&&!remarks.trim()){setError('Enter a reason for returning registration.');return;}
    setBusyKey('review');setError('');setNotice('');
    try{const updated=await apiFetch('/api/academic/registrations/access/review',{method:'POST',body:JSON.stringify({studentIdentifier:String(s.id),semester,approve,reason:remarks.trim()})});
      setAccessOverview(updated);setNotice(approve?'Registration approved; timetable and enrollment synchronized.':'Registration returned for correction.');
    }catch(e){setError(e.message)}finally{setBusyKey('')}
  };

  const handleDeregister = async (semester, registrationId = null, label = 'all semester courses') => {
    setError('');
    setNotice('');
    setBusyKey(registrationId ? `dereg:${registrationId}` : `dereg-all:${semester}`);
    try {
      const updated = await apiFetch('/api/academic/registrations/access/deregister', {
        method: 'POST',
        body: JSON.stringify({
          studentIdentifier: String(s.id),
          semester,
          registrationId,
          remarks: remarks.trim() || `Deregistered ${label} by Faculty`,
        }),
      });
      setAccessOverview(updated);
      setNotice(
        `Deregistered ${label} for ${s.institutionalId} (${semester}). Click "Verify & Open" to re-open registration for the student.`
      );
    } catch (err) {
      setError(err.message || 'Could not deregister student courses.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Outstanding Due</p>
          <p className={`mt-1 text-2xl font-black tabular-nums ${feeDue > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {formatCurrency(feeDue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {feesCleared ? 'Verification: Cleared (Eligible)' : 'Verification: Pending Dues'}
          </p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Ledger Entries</p>
          <p className="mt-1 text-2xl font-black text-white tabular-nums">{fees.length}</p>
          <p className="mt-1 text-xs text-slate-400">Demands on record</p>
        </Card>
        <Card className="border-white/10 bg-white/[0.04] p-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Captured Receipts</p>
          <p className="mt-1 text-2xl font-black text-emerald-400 tabular-nums">{payments.length}</p>
          <p className="mt-1 text-xs text-slate-400">Verified gateway transactions</p>
        </Card>
      </div>

      {verificationMode && (
        <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
                <ShieldCheck size={16} className="text-emerald-400" aria-hidden="true" />
                <span>Semester Course Registration Access &amp; Deregistration</span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Verify cleared fee dues to open registration for {s.name} ({s.institutionalId}). Once saved in ERP, deregister courses first before re-opening registration.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${
                feesCleared
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-red-500/15 text-red-300 border border-red-500/30'
              }`}
            >
              {feesCleared ? 'Fees Cleared · Eligible' : `Blocked · ${formatCurrency(feeDue)} Due`}
            </span>
          </div>

          {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">{error}</div>}
          {notice && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
              <CheckCircle2 size={14} /> {notice}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-4 block">
              <span className="mb-1 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Target Semester
              </span>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
              >
                {(accessOverview?.semesters||[]).map(s=>s.semester).map((sem) => (
                  <option key={sem} value={sem} className="bg-[#101015]">
                    {sem}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-5 block">
              <span className="mb-1 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Verification / Deregistration Remark
              </span>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Fee verified / Re-open for elective change"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs font-semibold text-white outline-none focus:border-red-500"
              />
            </label>

            <div className="md:col-span-3 flex gap-2">
              <button
                type="button"
                disabled={!selectedSemester || !feesCleared || busyKey === `grant:${selectedSemester}`}
                onClick={() => handleGrantAccess(selectedSemester)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Unlock size={13} />
                <span>{busyKey === `grant:${selectedSemester}` ? 'Opening...' : 'Verify & Open'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(accessOverview?.semesters || SEMESTERS.map((sem) => ({ semester: sem, accessGranted: false, registrationSaved: false }))).map((item) => {
              const semCount = item.registeredCourseCount || 0;
              const pending = allRegs.some(r=>r.semester===item.semester&&r.status==='SUBMITTED');
              return (
                <div
                  key={item.semester}
                  className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-black text-white">{item.semester}</p>
                      <p className="text-[11px] text-slate-400">
                        {pending ? 'Submitted — awaiting approval' : item.registrationSaved
                          ? `Saved in ERP (${semCount} course${semCount === 1 ? '' : 's'})`
                          : item.accessGranted
                            ? `Open for registration (${item.grantedBy || 'Faculty'})`
                            : 'Locked — verification required'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        item.registrationSaved
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : item.accessGranted
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-500/15 text-slate-400 border border-white/10'
                      }`}
                    >
                      {pending ? 'PENDING REVIEW' : item.registrationSaved ? 'SAVED IN ERP' : item.accessGranted ? 'OPEN' : 'LOCKED'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {pending && <><button disabled={busyKey==='review'||!feesCleared} className="rounded-lg bg-emerald-700 px-3 py-2" onClick={()=>review(item.semester,true)}>Approve registration</button><button disabled={busyKey==='review'} className="rounded-lg bg-amber-700 px-3 py-2" onClick={()=>review(item.semester,false)}>Return for correction</button></>}
                    {!pending && (item.registrationSaved || semCount > 0) ? (
                      <button
                        type="button"
                        disabled={busyKey === `dereg-all:${item.semester}`}
                        onClick={() => handleDeregister(item.semester, null, `all ${item.semester} courses`)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-black uppercase text-amber-300 hover:bg-amber-500/20 disabled:opacity-40"
                      >
                        <RotateCcw size={11} />
                        <span>{busyKey === `dereg-all:${item.semester}` ? 'Deregistering...' : 'Deregister Courses'}</span>
                      </button>
                    ) : null}

                    {!item.registrationSaved && (item.accessGranted ? (
                      <button
                        type="button"
                        disabled={busyKey === `revoke:${item.semester}`}
                        onClick={() => handleRevokeAccess(item.semester)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-red-300 hover:bg-red-500/10"
                      >
                        <Lock size={11} /> Lock
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!feesCleared || busyKey === `grant:${item.semester}`}
                        onClick={() => handleGrantAccess(item.semester)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <Unlock size={11} /> Verify &amp; Open
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-200">
                Registered Courses for {selectedSemester} ({selectedSemesterRegs.length})
              </p>
              {selectedSemesterRegs.length > 0 && (
                <button
                  type="button"
                  disabled={busyKey === `dereg-all:${selectedSemester}`}
                  onClick={() => handleDeregister(selectedSemester, null, `all ${selectedSemester} courses`)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-[10px] font-black uppercase text-white"
                >
                  <RotateCcw size={11} /> Deregister All ({selectedSemester})
                </button>
              )}
            </div>

            {selectedSemesterRegs.length === 0 ? (
              <p className="text-xs text-slate-400">
                No courses registered yet for {selectedSemester}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-4">Course Code</th>
                      <th className="py-2 pr-4">Course Name</th>
                      <th className="py-2 pr-4">Section &amp; Faculty</th>
                      <th className="py-2 pr-4">Credits</th>
                      <th className="py-2 pr-4">Slot</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {selectedSemesterRegs.map((reg) => (
                      <tr key={reg.id}>
                        <td className="py-2.5 pr-4 font-mono font-bold text-red-400">{reg.courseCode}</td>
                        <td className="py-2.5 pr-4 font-semibold text-white">{reg.courseName || reg.courseCode}</td>
                        <td className="py-2.5 pr-4 text-slate-300">
                          <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300 mr-1.5">
                            {reg.sectionCode || 'S11'}
                          </span>
                          <span className="text-[11px]">{reg.instructor || 'Faculty'}</span>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-200">{reg.credits}</td>
                        <td className="py-2.5 pr-4 text-slate-400">{reg.slotCode || '—'}</td>
                        <td className="py-2.5 pr-4">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            reg.status === 'SAVED'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}>
                            {reg.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            disabled={busyKey === `dereg:${reg.id}`}
                            onClick={() => handleDeregister(reg.semester, reg.id, reg.courseCode)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1 text-[10px] font-black uppercase text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 size={11} /> Deregister
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            {verificationMode ? <ShieldCheck size={16} className="text-emerald-400" /> : <Wallet size={16} className="text-red-500" />}
            <span>{verificationMode ? 'Student Fee Verification & Receipts' : 'Fee Details By Roll Number'}</span>
          </h3>
          <span className="font-mono text-xs text-red-400">{s.institutionalId}</span>
        </div>

        {verificationMode ? (
          payments.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              {feeDue === 0
                ? 'Zero fee dues pending; no online payment transactions recorded.'
                : `Fee verification pending (${formatCurrency(feeDue)} remaining).`}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-4">Receipt No</th>
                    <th className="py-2 pr-4">Fee Head</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-mono text-emerald-400">{p.receiptNo}</td>
                      <td className="py-2.5 pr-4 font-bold text-white">{p.feeHead}</td>
                      <td className="py-2.5 pr-4 tabular-nums text-white">{formatCurrency((p.amountPaise || 0) / 100)}</td>
                      <td className="py-2.5 pr-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                          <CheckCircle2 size={11} /> {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : fees.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No individual fee demands recorded. Current student balance: {formatCurrency(feeDue)}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-4">Fee Head</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Paid</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {fees.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2.5 pr-4 font-bold text-white">{f.feeHead}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-slate-200">{formatCurrency(f.amount)}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-emerald-400">{formatCurrency(f.paidAmount)}</td>
                    <td className="py-2.5 pr-4 font-black text-slate-300">{f.status}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">{f.receiptNo || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default StudentFeeView;
