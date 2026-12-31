import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';
import RegistrationAccessBanner from '../../components/academic/RegistrationAccessBanner.jsx';
import UnfilledTimetableGrid from '../../components/academic/UnfilledTimetableGrid.jsx';
import SemesterCourseCatalog from '../../components/academic/SemesterCourseCatalog.jsx';

const AcademicRegistrationPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('tab') || 'Regular Course Registration';
  const requestedSemester = searchParams.get('semester') || '';
  const selectionKey = requestedSemester + '|' + mode;
  const selectionRef = useRef(selectionKey);
  selectionRef.current = selectionKey;
  const requestId = useRef(0);
  const [loadedWorkspace, setLoadedWorkspace] = useState(null);
  const [loadedKey, setLoadedKey] = useState(null);
  const workspace = loadedKey === selectionKey ? loadedWorkspace : null;
  const semester = workspace?.semester || requestedSemester;
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [savingRegistration, setSavingRegistration] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const actionBusy = busyKey !== null || savingRegistration;

  const loadWorkspace = useCallback(async () => {
    if (selectionRef.current !== selectionKey) return;
    const request = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ semester: requestedSemester, mode });
      const data = await apiFetch(`/api/academic/registrations/workspace?${params.toString()}`);
      if (request === requestId.current && selectionRef.current === selectionKey) {
        setLoadedWorkspace(data);
        setLoadedKey(selectionKey);
      }
    } catch (err) {
      if (request === requestId.current && selectionRef.current === selectionKey) {
        setLoadedWorkspace(null);
        setLoadedKey(selectionKey);
        setError(err.message || 'Unable to load semester course registration.');
      }
    } finally {
      if (request === requestId.current && selectionRef.current === selectionKey) setLoading(false);
    }
  }, [requestedSemester, mode, selectionKey]);

  useEffect(() => {
    setMessage('');
    loadWorkspace();
    return () => { requestId.current++; };
  }, [loadWorkspace]);

  const setSemester = (nextSemester) => {
    if (actionBusy) return;
    const next = new URLSearchParams(searchParams);
    next.set('semester', nextSemester);
    setSearchParams(next, { replace: true });
  };

  const handleModeChange = (nextMode) => {
    if (actionBusy) return;
    const next = new URLSearchParams(searchParams);
    if (semester) next.set('semester', semester);
    next.set('tab', nextMode);
    setSearchParams(next, { replace: true });
  };

  const handleRegisterCourse = async (course, chosenSection) => {
    if (actionBusy || !workspace?.canModify || !chosenSection?.sectionCode) return;
    setMessage('');
    setError('');
    setBusyKey(course.courseCode);
    const secCode = chosenSection.sectionCode;
    try {
      await apiFetch('/api/academic/registrations', {
        method: 'POST',
        body: JSON.stringify({
          semester,
          registrationMode: mode,
          courseCode: course.courseCode,
          courseName: course.courseName,
          credits: course.credits,
          sectionCode: secCode,
          slotCode: chosenSection?.slotCode || course.slotCode,
          dayPattern: chosenSection?.dayPattern || course.dayPattern,
          timeFrame: chosenSection?.timeFrame || course.timeFrame,
        }),
      });
      setMessage(
        `Added ${course.courseCode} (Section ${secCode}${chosenSection?.facultyName ? ` · ${chosenSection.facultyName}` : ''}) to timetable draft. Click Save Registration when ready.`
      );
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Course registration failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDropCourse = async (reg) => {
    if (actionBusy || !workspace?.canModify || reg.status !== 'DRAFT') return;
    setMessage('');
    setError('');
    setBusyKey(reg.id);
    try {
      await apiFetch(`/api/academic/registrations/${reg.id}`, { method: 'DELETE' });
      setMessage(`Removed ${reg.courseCode} from draft and cleared slot ${reg.slotCode || ''}.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Unable to remove course.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveRegistration = async () => {
    if (actionBusy || !workspace?.canSave) return;
    setMessage('');
    setError('');
    setSavingRegistration(true);
    try {
      const updated = await apiFetch('/api/academic/registrations/save', {
        method: 'POST',
        body: JSON.stringify({ semester }),
      });
      if (selectionRef.current !== selectionKey) return;
      const pending = updated?.registrations?.some(r => r.status === 'SUBMITTED');
      setMessage(pending
        ? `Registration submitted for ${semester}. Await faculty advisor approval.`
        : `Registration for ${semester} is confirmed and locked.`);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Failed to save semester registration.');
    } finally {
      setSavingRegistration(false);
    }
  };

  const semesters = workspace?.availableSemesters || [];
  const contentVisible = Boolean(workspace?.contentVisible);
  const registrationSaved = Boolean(workspace?.registrationSaved);
  const reviewPending = workspace?.registrations?.some(r=>r.status==='SUBMITTED');
  const lockReasons = workspace?.lockReasons || [];
  const dueInr = workspace?.outstandingFeeDue ?? 0;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Academic Registration"
        title={contentVisible ? mode.replace(' Registration', '') : 'Course'}
        accent="Registration."
        showSubtitle
        subtitle={
          contentVisible
            ? 'Select courses and sections, then save your registration.'
            : reviewPending
              ? 'Submitted. Faculty approval is pending.'
              : registrationSaved
              ? `Registration for ${semester} is confirmed. View your timetable.`
              : lockReasons[0] || 'Registration is not currently open.'
        }
        actions={
          <button
            type="button"
            onClick={loadWorkspace}
            disabled={loading || actionBusy}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-slate-200"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {message}
        </div>
      )}

      {loading || (!workspace && loadedKey !== selectionKey) ? (
        <div className="space-y-5 animate-pulse">
          <div className="h-44 rounded-2xl border border-white/10 bg-white/[0.04]" />
        </div>
      ) : !workspace ? (
        <Card className="border-white/10 bg-white/[0.03] p-8 text-center">
          <p className="text-sm text-slate-300">Unable to load course registration. Use Refresh to try again.</p>
        </Card>
      ) : !contentVisible ? (
        <Card className={`${registrationSaved ? 'border-emerald-500/35' : 'border-amber-500/30'} bg-white/[0.03] p-8 sm:p-10 max-w-2xl mx-auto text-center space-y-6`}>
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border ${
            registrationSaved
              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/15 text-amber-400'
          }`}>
            <Lock size={28} aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className={`text-[10px] font-black uppercase tracking-[0.25em] ${registrationSaved ? 'text-emerald-400' : 'text-red-400'}`}>
              {reviewPending ? 'Awaiting Faculty Approval' : registrationSaved ? 'Saved & Locked in ERP' : 'Registration unavailable'}
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {registrationSaved
                ? reviewPending ? `Registration submitted (${semester})` : `Course Registration Locked (${semester})`
                : semester ? 'Course Registration Locked' : 'No academic term configured'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
              {registrationSaved ? (
                <>
                  {reviewPending ? 'Your course selections are awaiting faculty advisor approval. They will appear in your timetable after approval.' : 'Your course & section selections have been saved.'}<br/>Term: <strong className="text-white">{semester}</strong> is currently locked.
                  View your schedule and subjects in <strong className="text-white">Time Tables</strong> or <strong className="text-white">Courses &amp; Subjects</strong>. To make changes, ask your Faculty Advisor to deregister courses and re-open registration.
                </>
              ) : (
                <>
                  Registration for <strong className="text-white">{semester || 'the upcoming term'}</strong> can open only when the university window is open, finance clearance is complete, and your Faculty Advisor has granted access.
                </>
              )}
            </p>
          </div>

          {lockReasons.length > 0 && <ul aria-label="Registration status" className="list-disc rounded-xl border border-white/10 px-5 py-3 text-left text-xs text-slate-300 space-y-1">{lockReasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
          {workspace.registrations?.length > 0 && (
            <div className="text-left rounded-xl border border-white/10 p-4">
              <h3 className="font-bold text-sm text-white">Your existing course selections · {workspace.totalCredits} credits</h3>
              <ul className="mt-2 divide-y divide-white/5">
                {workspace.registrations.map(reg => <li key={reg.id} className="py-2 text-xs flex flex-wrap items-center justify-between gap-2"><span>{reg.courseCode} — {reg.courseName || reg.courseCode} · Section {reg.sectionCode}</span><span className="rounded-lg bg-white/10 px-2 py-1 font-bold">{reg.status}</span></li>)}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="flex items-center gap-2 text-xs">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Semester:</span>
              <select
                value={semester}
                disabled={!semesters.length || actionBusy}
                onChange={(e) => setSemester(e.target.value)}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-bold text-white outline-none focus:border-red-500"
              >
                {semesters.map((sem) => (
                  <option key={sem} value={sem} className="bg-[#101015]">
                    {sem}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {registrationSaved ? (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/portal/klerp/timetable"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white"
              >
                View Class Time Table
              </Link>
              <Link
                to="/portal/lms/courses"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white"
              >
                View Courses &amp; Subjects
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 flex flex-wrap items-center justify-between gap-3 text-left text-xs">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current Fee Balance</p>
                <p className={`mt-1 text-base font-black ${dueInr > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {dueInr > 0 ? `INR ${Number(dueInr).toLocaleString('en-IN')} Due` : 'INR 0 · Dues Cleared'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {dueInr > 0
                    ? 'Clear all pending dues first via Razorpay before contacting Faculty.'
                    : 'No outstanding dues. Check the registration status above for any remaining requirements.'}
                </p>
              </div>
              {dueInr > 0 && (
                <Link
                  to="/portal/finance/fees"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
                >
                  <CreditCard size={14} /> Clear Fee Dues
                </Link>
              )}
            </div>
          )}
        </Card>
      ) : (
        <>
          <RegistrationAccessBanner
            workspace={workspace}
            semester={semester}
            mode={mode}
            savingRegistration={savingRegistration}
            actionBusy={actionBusy}
            onChangeSemester={setSemester}
            onChangeMode={handleModeChange}
            onSaveRegistration={handleSaveRegistration}
          />

          <UnfilledTimetableGrid
            semester={semester}
            slots={workspace?.timetableSlots || []}
            registrations={workspace?.registrations || []}
            canModify={Boolean(workspace?.canModify) && !actionBusy}
            busyId={busyKey}
            onDropCourse={handleDropCourse}
          />

          {workspace?.registrationSaved ? (
            <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h2 className="text-sm font-black uppercase tracking-widest text-white">
                  Saved Semester Courses ({workspace.registrations?.length || 0})
                </h2>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-[10px] font-black uppercase text-emerald-300">
                  Saved &amp; Locked in ERP
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pr-4">Course Code</th>
                      <th className="py-2.5 pr-4">Course Name</th>
                      <th className="py-2.5 pr-4">Credits</th>
                      <th className="py-2.5 pr-4">Slot &amp; Schedule</th>
                      <th className="py-2.5 pr-4">Room</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(workspace.registrations || []).map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-mono font-black text-red-400">{r.courseCode}</td>
                        <td className="py-3 pr-4 font-bold text-white">{r.courseName || r.courseCode}</td>
                        <td className="py-3 pr-4 font-black text-white">{r.credits}</td>
                        <td className="py-3 pr-4 text-slate-300">
                          Slot {r.slotCode} · {r.dayPattern} {r.timeFrame}
                        </td>
                        <td className="py-3 pr-4 text-slate-400">{r.room || '—'}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <SemesterCourseCatalog
              semester={semester}
              mode={mode}
              offerings={workspace?.offerings || []}
              registrations={workspace?.registrations || []}
              canRegister={Boolean(workspace?.canModify) && !actionBusy}
              busyCode={busyKey}
              onRegister={handleRegisterCourse}
              onDrop={handleDropCourse}
            />
          )}
        </>
      )}
    </div>
  );
};

export default AcademicRegistrationPage;
