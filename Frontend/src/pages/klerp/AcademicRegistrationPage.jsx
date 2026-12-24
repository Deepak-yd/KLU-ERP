import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, CheckCircle2, Plus, BookOpen } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CATALOG_BY_MODE = {
  'Regular Course Registration': [
    { code: '24CS3101', title: 'Compiler Design', credits: 4, ltp: '3-0-2', slot: 'A1' },
    { code: '24CS3102', title: 'Distributed Systems', credits: 4, ltp: '3-1-0', slot: 'B1' },
    { code: '24AD3105', title: 'Deep Learning Architectures', credits: 3, ltp: '3-0-0', slot: 'C1' },
  ],
  'Betterment Course Registration': [
    { code: '23EC1203', title: 'Basic Electrical & Electronic Circuits', credits: 3, ltp: '3-0-0', slot: 'D1' },
    { code: '24CS2202', title: 'Computer Networks', credits: 4, ltp: '3-0-2', slot: 'E1' },
  ],
  'Fail/ReCourse Registration': [
    { code: '23MT1001', title: 'Linear Algebra & Calculus', credits: 4, ltp: '3-1-0', slot: 'F1' },
  ],
  'Detain Course Registration': [
    { code: '24CS2101', title: 'Operating Systems', credits: 4, ltp: '3-0-2', slot: 'G1' },
  ],
  'Certificate Course Registration': [
    { code: 'CERT-AWS-01', title: 'AWS Cloud Practitioner Certification', credits: 2, ltp: '2-0-0', slot: 'WEEKEND' },
    { code: 'CERT-PY-02', title: 'Applied Generative AI with Python', credits: 2, ltp: '2-0-0', slot: 'WEEKEND' },
  ],
};

const AcademicRegistrationPage = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('tab') || 'Regular Course Registration';
  const [registrations, setRegistrations] = useState([]);
  const [customCourse, setCustomCourse] = useState({ semester: '2026-27 ODD', courseCode: '', credits: 4 });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await apiFetch('/api/academic/registrations/my').catch(() => []);
      setRegistrations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load registrations.');
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const registerCourse = async (courseCode, credits) => {
    setMessage('');
    setError('');
    try {
      await apiFetch('/api/academic/registrations', {
        method: 'POST',
        body: JSON.stringify({ semester: `${customCourse.semester} (${mode})`, courseCode, credits }),
      });
      setMessage(`Registered ${courseCode} under ${mode}. Sent to Mentor & Academic Office.`);
      await load();
    } catch (err) {
      setError(err.message || 'Registration failed.');
    }
  };

  const totalCredits = registrations.reduce((sum, r) => sum + (r.credits || 0), 0);
  const catalog = CATALOG_BY_MODE[mode] || CATALOG_BY_MODE['Regular Course Registration'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Academic Registration</p>
          <h1 className="text-3xl font-black tracking-tight text-white">{mode}</h1>
          <p className="text-sm text-slate-400">CBCS course selection · Workflow W2 (Student → Mentor → Academic Office)</p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-center">
            <div className="text-[10px] uppercase tracking-widest text-slate-400">Registered Credits</div>
            <div className="text-xl font-black text-white">{totalCredits} / 24</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
        <div className="flex justify-between text-xs font-bold text-slate-300">
          <span>Credit Bucket Progress</span>
          <span>{totalCredits} / 24 Credits</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-black/50 overflow-hidden flex">
          <div className="bg-red-600 transition-all" style={{ width: `${Math.min(100, (totalCredits / 24) * 100)}%` }} />
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <BookOpen className="w-4 h-4 text-red-500" />
          <span>Available Courses for {mode}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-4">Course Code</th>
                <th className="py-2 pr-4">Course Title</th>
                <th className="py-2 pr-4">L-T-P</th>
                <th className="py-2 pr-4">Credits</th>
                <th className="py-2 pr-4">Slot</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {catalog.map((c) => (
                <tr key={c.code} className="border-b border-white/5">
                  <td className="py-3 pr-4 font-bold text-white">{c.code}</td>
                  <td className="py-3 pr-4">{c.title}</td>
                  <td className="py-3 pr-4">{c.ltp}</td>
                  <td className="py-3 pr-4">{c.credits}</td>
                  <td className="py-3 pr-4">{c.slot}</td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => registerCourse(c.code, c.credits)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Plus className="w-3.5 h-3.5" /> Register
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            registerCourse(customCourse.courseCode.trim(), Number(customCourse.credits));
            setCustomCourse({ ...customCourse, courseCode: '' });
          }}
          className="pt-3 border-t border-white/10 flex flex-wrap gap-2 items-center"
        >
          <input
            type="text"
            required
            placeholder="Or enter custom Course Code"
            value={customCourse.courseCode}
            onChange={(e) => setCustomCourse({ ...customCourse, courseCode: e.target.value })}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            min="1"
            max="6"
            value={customCourse.credits}
            onChange={(e) => setCustomCourse({ ...customCourse, credits: e.target.value })}
            className="w-24 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold text-white">
            Add Course
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ClipboardList className="w-4 h-4 text-red-500" />
          <span>My Submitted Registrations ({registrations.length})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {registrations.map((r) => (
            <div key={r.id} className="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold text-white">{r.courseCode} · {r.credits} Credits</div>
                <div className="text-slate-400">{r.semester}</div>
              </div>
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-300">{r.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AcademicRegistrationPage;
