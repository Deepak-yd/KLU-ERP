import React, { useCallback, useEffect, useState } from 'react';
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
  const [semester, setSemester] = useState(() => searchParams.get('semester') || '');
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [savingRegistration, setSavingRegistration] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadWorkspace = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams({ semester, mode });
      const data = await apiFetch(`/api/academic/registrations/workspace?${params.toString()}`);
      setWorkspace(data);
      if (!semester && data.semester) setSemester(data.semester);
    } catch (err) {
      setError(err.message || 'Unable to load semester course registration.');
    } finally {
      setLoading(false);
    }
  }, [semester, mode]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleModeChange = (nextMode) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextMode);
    setSearchParams(next, { replace: true });
  };

  const handleRegisterCourse = async (course, chosenSection) => {
    setMessage('');
    setError('');
    setBusyKey(course.courseCode);
    const secCode = chosenSection?.sectionCode || 'S11';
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
    setMessage('');
    setError('');
    setSavingRegistration(true);
    try {
      const updated = await apiFetch('/api/academic/registrations/save', {
        method: 'POST',
        body: JSON.stringify({ semester }),
      });
      setWorkspace(updated);
      setMessage(`Registration submitted for ${semester}. Await faculty advisor approval.`);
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
  const dueInr = workspace?.outstandingFeeDue ?? 0;

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="Academic Registration"
        title={contentVisible ? mode.replace(' Registration', '') : 'Course'}
        accent="Registration."
        subtitle={
          contentVisible
            ? 'Select courses and sections below, verify your timetable slots, and click Save Registration to update ERP and lock the registration window.'
            : reviewPending
              ? 'Registration is submitted and locked pending faculty review. The confirmed timetable will update after approval.'
              : registrationSaved
              ? `Course registration for ${semester} is saved in ERP and locked. View your saved courses in Time Tables or Courses & Subjects.`
              : 'Faculty fee verification clearance is required before viewing and registering semester courses.'
        }
        actions={
          <button
            type="button"
            onClick={loadWorkspace}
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

      {loading && !workspace ? (
        <div className="space-y-5 animate-pulse">
          <div className="h-44 rounded-2xl border border-white/10 bg-white/[0.04]" />
        </div>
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
              {reviewPending ? 'Awaiting Faculty Approval' : registrationSaved ? 'Saved & Locked in ERP' : 'Faculty Fee Verification Required'}
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {registrationSaved
                ? reviewPending ? `Registration submitted (${semester})` : `Course Registration Locked (${semester})`
                : 'Contact Faculty for Fee Verification'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
              {registrationSaved ? (
                <>
                  {reviewPending ? 'Your course selections are awaiting faculty advisor approval. They will appear in your timetable after approval.' : 'Your course & section selections have been saved.'}<br/>Term: <strong className="text-white">{semester}</strong> is currently locked.
                  View your schedule and subjects in <strong className="text-white">Time Tables</strong> or <strong className="text-white">Courses &amp; Subjects</strong>. To make changes, ask your Faculty Advisor to deregister courses and re-open registration.
                </>
              ) : (
                <>
                  Course registration content, section selection, and timetable slots will only appear after you clear all fee dues and your Faculty Advisor grants registration access for <strong className="text-white">{semester}</strong>.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="flex items-center gap-2 text-xs">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Semester:</span>
              <select
                value={semester}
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
                    : 'Dues cleared. Contact your Faculty Advisor (Student Information -> Student Fee Verification).'}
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
            onChangeSemester={setSemester}
            onChangeMode={handleModeChange}
            onSaveRegistration={handleSaveRegistration}
          />

          <UnfilledTimetableGrid
            semester={semester}
            slots={workspace?.timetableSlots || []}
            registrations={workspace?.registrations || []}
            canModify={Boolean(workspace?.canModify)}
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
              canRegister={Boolean(workspace?.canModify)}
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
