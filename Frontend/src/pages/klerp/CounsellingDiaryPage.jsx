import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useEffect, useState } from 'react';
import { HeartHandshake, Plus } from 'lucide-react';
import { apiFetch } from '../../utils/api';

const CounsellingDiaryPage = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isMentorOrStaff = user?.role && user.role !== 'STUDENT';
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({
    academicYear: '2026-2027',
    semester: 'Odd Sem',
    category: 'Academic',
    interactionWith: 'Student',
    problem: '',
    remarks: '',
  });
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await apiFetch('/api/klerp/entries/COUNSELLING_DIARY').catch(() => []);
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load counselling diary.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/klerp/entries/COUNSELLING_DIARY', {
        method: 'POST',
        body: JSON.stringify({
          title: `${form.category} · ${form.interactionWith}`,
          metaValue: `${form.academicYear} | ${form.semester} | ${new Date().toISOString().slice(0, 10)}`,
          details: `${form.problem}${form.remarks ? ` — Mentor Remarks: ${form.remarks}` : ''}`,
        }),
      });
      setForm({ ...form, problem: '', remarks: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to save counselling entry.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Mentoring &amp; Advisory</p>
        <h1 className="text-3xl font-black tracking-tight text-white">Student Counselling Diary</h1>
        <p className="text-sm text-slate-400">Private mentor and student records.</p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      {isMentorOrStaff && (
        <form onSubmit={handleAdd} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            value={form.academicYear}
            onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
            placeholder="Academic Year"
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <select
            value={form.semester}
            onChange={(e) => setForm({ ...form, semester: e.target.value })}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          >
            <option value="Odd Sem">Odd Sem</option>
            <option value="Even Sem">Even Sem</option>
          </select>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          >
            <option value="Academic">Academic</option>
            <option value="Attendance">Attendance</option>
            <option value="Personal">Personal</option>
            <option value="Career">Career</option>
          </select>
          <select
            value={form.interactionWith}
            onChange={(e) => setForm({ ...form, interactionWith: e.target.value })}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          >
            <option value="Student">Interaction: Student</option>
            <option value="Parent">Interaction: Parent</option>
          </select>
          <input
            type="text"
            required
            placeholder="Student / Parent Discussion & Problem Summary"
            value={form.problem}
            onChange={(e) => setForm({ ...form, problem: e.target.value })}
            className="md:col-span-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Counsellor Remarks"
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white">
            <Plus className="w-3.5 h-3.5" /> Log Entry
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 overflow-x-auto">
        <div className="flex items-center gap-2 text-sm font-bold text-white mb-4">
          <HeartHandshake className="w-4 h-4 text-red-500" />
          <span>Diary Records ({entries.length})</span>
        </div>
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="py-2 pr-3">Ref No</th>
              <th className="py-2 pr-3">Academic Year / Sem</th>
              <th className="py-2 pr-3">Recorded By</th>
              <th className="py-2 pr-3">Category &amp; Interaction</th>
              <th className="py-2 pr-3">Problem / Discussion &amp; Remarks</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">No counselling diary entries recorded yet.</td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="border-b border-white/5 align-top">
                  <td className="py-3 pr-3 font-bold text-white">#{entry.id}</td>
                  <td className="py-3 pr-3">{entry.metaValue}</td>
                  <td className="py-3 pr-3">{entry.ownerUsername}</td>
                  <td className="py-3 pr-3">{entry.title}</td>
                  <td className="py-3 pr-3 max-w-md"><p className="line-clamp-3">{entry.details}</p><RecordDetails title={`Counselling entry #${entry.id}`} className="mt-2" fields={[{label:'Reference number',value:entry.id},{label:'Academic year / semester',value:entry.metaValue},{label:'Recorded by',value:entry.ownerUsername},{label:'Category and interaction',value:entry.title},{label:'Discussion and remarks',value:entry.details},{label:'Status',value:entry.status}]}/></td>
                  <td className="py-3 font-semibold text-emerald-400">{entry.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CounsellingDiaryPage;
