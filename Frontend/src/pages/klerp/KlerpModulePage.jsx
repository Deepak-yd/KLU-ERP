import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Send, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const MODULE_META = {
  academic_registration: {
    key: 'ACADEMIC_REGISTRATION',
    title: 'Academic Registration',
    subtitle: 'Course registration workflows · Handled by Faculty Mentor & Academic Office',
    titleLabel: 'Course Code & Title',
    metaLabel: 'Semester / Section',
    subTabs: [
      'Regular Course Registration',
      'Betterment Course Registration',
      'Fail/ReCourse Registration',
      'Detain Course Registration',
      'Certificate Course Registration',
    ],
  },
  career_choice: {
    key: 'CAREER_CHOICE',
    title: 'Student Career Choice Options',
    subtitle: 'Priority-ranked career preferences · Handled by TPO',
    titleLabel: 'Career Choice (Placement / Higher Education / Social Service / R&D / Entrepreneurship / Others)',
    metaLabel: 'Priority (1 - 6)',
    subTabs: ['Career Options', 'Target Companies / Universities'],
  },
  crt: {
    key: 'CRT',
    title: 'CRT (Campus Recruitment Training)',
    subtitle: 'Aptitude, coding & soft-skills training sessions · Handled by TPO',
    titleLabel: 'Training Batch / Module',
    metaLabel: 'Assessment Score / Attendance',
    subTabs: ['CRT Schedule', 'Mock Tests & Scores', 'Training Attendance'],
  },
  counselling_diary: {
    key: 'COUNSELLING_DIARY',
    title: 'Student Counselling Diary',
    subtitle: 'Mentor-mentee academic & parent interaction log · Handled by Faculty Mentor',
    titleLabel: 'Counselling Category & Interaction With (Student / Parent)',
    metaLabel: 'Academic Year · Semester · Date',
    subTabs: ['Counselling Log', 'Parent Interactions'],
  },
  clubs: {
    key: 'CLUBS',
    title: 'Clubs / Activities',
    subtitle: 'Student clubs, SIL points & co-curriculars · Handled by Club Coordinator / Student Services',
    titleLabel: 'Club / Activity / Project Name',
    metaLabel: 'SIL Points / Role / Date',
    subTabs: [
      'Register to Club',
      'Club Events',
      'My SIL Points',
      'Projects/Consultations',
      'Fellowships/Internships',
      'Trainings List',
    ],
  },
  exam_section: {
    key: 'EXAM_SECTION',
    title: 'Exam Section',
    subtitle: 'Results, seating, answer scripts & online exams · Handled by CoE / Exam Office',
    titleLabel: 'Course Code / Exam Session',
    metaLabel: 'Room / Score / Reference',
    subTabs: [
      'End Exam Result',
      'Exam Seating Room',
      'In Sem Answer Scripts',
      'Take an Exam',
    ],
  },
  feedback: {
    key: 'FEEDBACK',
    title: 'Course & Faculty Feedback',
    subtitle: 'End-semester course & teaching feedback · Reviewed by IQAC / Dean',
    titleLabel: 'Course Code & Faculty',
    metaLabel: 'Rating (1 - 5)',
    subTabs: ['Session Feedback', 'End-Sem Feedback'],
  },
  nodue: {
    key: 'NODUE',
    title: 'No-Due & Consolidated Dues',
    subtitle: 'Consolidated due list & department sign-off across Library, Hostel, Accounts & Dept',
    titleLabel: 'Clearance Request',
    metaLabel: 'Semester / Purpose',
    subTabs: ['My Dues/Fines', 'Apply for No Dues', 'Application Status'],
  },
  psychometric: {
    key: 'PSYCHOMETRIC',
    title: 'Psychometric Tests',
    subtitle: 'Aptitude, personality & career readiness assessments · Handled by TPO / Mentor',
    titleLabel: 'Assessment Name',
    metaLabel: 'Self-Report / Percentile',
    subTabs: ['Available Tests', 'My Reports'],
  },
  registrar_office: {
    key: 'REGISTRAR_OFFICE',
    title: 'Registrar Office',
    subtitle: 'Bonafide, Transfer Certificate, Transcripts & Official Requests · Handled by Registrar',
    titleLabel: 'Certificate / Request Type',
    metaLabel: 'Purpose / Urgency',
    subTabs: ['Apply Certificate', 'Track Requests'],
  },
  transport: {
    key: 'TRANSPORT',
    title: 'My Transportation',
    subtitle: 'Bus route allocation, boarding stop & pass requests · Handled by Transport In-charge',
    titleLabel: 'Bus Route Number / Name',
    metaLabel: 'Boarding Stop',
    subTabs: ['Route Pass', 'Bus Timings & Stops'],
  },
  ticketing: {
    key: 'TICKETING',
    title: 'Ticketing Support',
    subtitle: 'IT, ERP & campus helpdesk support tickets · Handled by Service In-charge / Admin',
    titleLabel: 'Issue Subject',
    metaLabel: 'Priority (LOW / MEDIUM / HIGH)',
    subTabs: ['Raise Ticket', 'Ticket Status'],
  },
  timetable: {
    key: 'TIMETABLE',
    title: 'Time Tables',
    subtitle: 'Weekly class & exam schedules · Managed by Academic Office / HOD / Dean',
    titleLabel: 'Course / Section Slot',
    metaLabel: 'Day, Time & Room',
    subTabs: ['Class Time Table', 'Exam Time Table'],
  },
  phd_exit_survey: {
    key: 'PHD_EXIT_SURVEY',
    title: 'PhD Exit Survey Feedback',
    subtitle: 'Graduating scholar exit survey & research feedback · Handled by IQAC / Dean Research',
    titleLabel: 'Thesis Area / Department',
    metaLabel: 'Overall Satisfaction (1 - 5)',
    subTabs: ['Exit Survey Form'],
  },
};

const KlerpModulePage = () => {
  const { moduleKey = 'ticketing' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const meta = MODULE_META[moduleKey] || MODULE_META.ticketing;
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isHandler = user?.role && user.role !== 'STUDENT';

  const tabFromUrl = searchParams.get('tab');
  const [activeSubTab, setActiveSubTab] = useState(tabFromUrl || meta.subTabs?.[0] || '');
  const [entries, setEntries] = useState([]);
  const [noDues, setNoDues] = useState([]);
  const [form, setForm] = useState({ title: '', metaValue: '', details: '' });
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      if (meta.key === 'NODUE') {
        const list = await apiFetch('/api/klerp/nodue');
        setNoDues(Array.isArray(list) ? list : []);
      } else {
        const list = await apiFetch(`/api/klerp/entries/${meta.key}`);
        setEntries(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load module records.');
    }
  };

  useEffect(() => {
    const nextTab = searchParams.get('tab');
    setActiveSubTab(nextTab && meta.subTabs?.includes(nextTab) ? nextTab : (meta.subTabs?.[0] || ''));
    setForm({ title: '', metaValue: '', details: '' });
    loadData();
  }, [moduleKey, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const combinedMeta = activeSubTab
        ? `${activeSubTab}${form.metaValue ? ` · ${form.metaValue}` : ''}`
        : form.metaValue;
      await apiFetch(`/api/klerp/entries/${meta.key}`, {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          metaValue: combinedMeta,
          details: form.details,
        }),
      });
      setForm({ title: '', metaValue: '', details: '' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to submit.');
    }
  };

  const handleAction = async (id, status) => {
    setError('');
    try {
      await apiFetch(`/api/klerp/entries/${id}/handle`, {
        method: 'POST',
        body: JSON.stringify({ status, handlerNotes: `Marked ${status} by ${user.username}` }),
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to update entry.');
    }
  };

  const handleRequestNoDue = async () => {
    setError('');
    try {
      await apiFetch('/api/klerp/nodue/request', { method: 'POST' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to request No-Due.');
    }
  };

  const handleClearNoDue = async (id, dept) => {
    setError('');
    try {
      await apiFetch(`/api/klerp/nodue/${id}/clear?department=${dept}`, { method: 'POST' });
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to clear department.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">
          {meta.title} <span className="text-red-500">.</span>
        </h1>
        <p className="text-sm text-slate-400">{meta.subtitle}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {meta.key === 'NODUE' ? (
        <div className="space-y-4">
          {activeSubTab === 'My Dues/Fines' && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 overflow-x-auto">
              <div className="text-sm font-bold text-white mb-3">Consolidated Due List</div>
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Sem Fee</th>
                    <th className="py-2 pr-3">Hostel Fee</th>
                    <th className="py-2 pr-3">Transport Fee</th>
                    <th className="py-2 pr-3">Re-Reg Fee</th>
                    <th className="py-2 pr-3">Betterment</th>
                    <th className="py-2 pr-3">Certification</th>
                    <th className="py-2 pr-3">Detained</th>
                    <th className="py-2">Fine Due</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-white/5">
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5 pr-3">0</td>
                    <td className="py-2.5">0</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {user.role === 'STUDENT' && (
            <button
              type="button"
              onClick={handleRequestNoDue}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Apply for No-Due Clearance
            </button>
          )}

          <div className="space-y-3">
            {noDues.map((nd) => (
              <div key={nd.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{nd.studentUsername}</span>
                  <span className="text-xs font-bold text-emerald-400">{nd.status}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                  {[
                    ['LIBRARY', nd.libraryCleared],
                    ['HOSTEL', nd.hostelCleared],
                    ['ACCOUNTS', nd.accountsCleared],
                    ['DEPARTMENT', nd.departmentCleared],
                  ].map(([dept, cleared]) => (
                    <div key={dept} className="rounded-lg border border-white/10 bg-black/30 p-3 flex items-center justify-between">
                      <span className="text-slate-300 font-semibold">{dept}</span>
                      {cleared ? (
                        <span className="text-emerald-400 font-bold">CLEARED</span>
                      ) : isHandler ? (
                        <button
                          type="button"
                          onClick={() => handleClearNoDue(nd.id, dept)}
                          className="rounded bg-red-600/80 hover:bg-red-600 px-2 py-0.5 text-white font-semibold"
                        >
                          Clear
                        </button>
                      ) : (
                        <span className="text-amber-400">PENDING</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3 h-fit">
            <div className="text-sm font-bold text-white">
              {activeSubTab || 'Submit / Publish Record'}
            </div>
            <input
              type="text"
              required
              placeholder={meta.titleLabel}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              placeholder={meta.metaLabel}
              value={form.metaValue}
              onChange={(e) => setForm({ ...form, metaValue: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={3}
              placeholder="Details / Notes"
              value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white"
            >
              <Send className="w-4 h-4" /> Submit
            </button>
          </form>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-red-500" />
              <span>Records &amp; Handler Queue ({entries.length})</span>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {entries.length === 0 ? (
                <p className="text-xs text-slate-500">No records yet.</p>
              ) : (
                entries.map((entry) => (
                  <div key={entry.id} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{entry.title}</span>
                      <span className="font-semibold text-amber-400">{entry.status}</span>
                    </div>
                    <div className="text-slate-400">
                      By <strong className="text-slate-200">{entry.ownerUsername}</strong>
                      {entry.metaValue ? ` · ${entry.metaValue}` : ''}
                    </div>
                    {entry.details && <p className="text-slate-300">{entry.details}</p>}
                    {isHandler && entry.status === 'SUBMITTED' && (
                      <div className="pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAction(entry.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600/80 hover:bg-emerald-600 px-2.5 py-1 text-white font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve / Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(entry.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded bg-red-600/80 hover:bg-red-600 px-2.5 py-1 text-white font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KlerpModulePage;
