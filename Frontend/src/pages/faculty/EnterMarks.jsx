import React, { useCallback, useEffect, useState } from 'react';
import { FileText, CheckCircle2, ShieldCheck, Send, Upload, Trash2, Lock } from 'lucide-react';
import API_BASE_URL from '../../config';
import { apiFetch } from '../../utils/api';
import { SmartDataGrid } from '../../components/erp/SmartDataGrid';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { ACADEMIC_YEARS, SEMESTER_TERMS } from '../../utils/academicTerm.js';

const EnterMarks = () => {
  const [rbac, setRbac] = useState(null);
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [entrySemester, setEntrySemester] = useState('2026-27 ODD');
  const [marksList, setMarksList] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ studentInstitutionalId: '', subjectId: '', marks: '' });
  const [csvFile, setCsvFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [me, rows, subs] = await Promise.all([
        apiFetch('/api/rbac/me').catch(() => null),
        apiFetch(`/api/academic/marks?${params.toString()}`).catch(() => []),
        apiFetch('/api/academic/subjects').catch(() => []),
      ]);
      setRbac(me);
      setMarksList(Array.isArray(rows) ? rows : []);
      setSubjects(Array.isArray(subs) ? subs : []);
    } catch (err) {
      setError(err.message || 'Unable to load marks.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    load();
  }, [load]);

  const examActions = rbac?.permissions?.EXAMINATION?.actions || [];
  const canCreate = examActions.includes('CREATE');
  const canEdit = examActions.includes('EDIT');
  const canUpload = examActions.includes('UPLOAD');
  const canDelete = examActions.includes('DELETE');
  const canApprove = examActions.includes('APPROVE') || rbac?.role === 'ADMIN';
  const isViewOnly = !canCreate && !canEdit && !canUpload && !canApprove;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const saved = await apiFetch('/api/academic/marks', {
        method: 'POST',
        body: JSON.stringify({
          studentInstitutionalId: form.studentInstitutionalId.trim(),
          subjectId: form.subjectId ? Number(form.subjectId) : null,
          marks: Number(form.marks),
          semester: entrySemester,
        }),
      });
      setMessage(`Marks (${saved.marks}, Grade ${saved.grade}) saved for ${entrySemester}.`);
      setForm({ studentInstitutionalId: '', subjectId: '', marks: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to save marks.');
    }
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) return;
    setMessage('');
    setError('');
    try {
      const token = localStorage.getItem('token');
      const fd = new FormData();
      fd.append('file', csvFile);
      fd.append('semester', entrySemester);
      if (form.subjectId) fd.append('subjectId', form.subjectId);
      const res = await fetch(`${API_BASE_URL}/api/academic/marks/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'CSV upload failed.');
      setMessage(`Uploaded ${data.imported} mark record(s) for ${entrySemester}${data.skippedCount ? ` (${data.skippedCount} skipped)` : ''}.`);
      setCsvFile(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleVerify = async (id) => {
    setError('');
    try {
      await apiFetch(`/api/academic/marks/${id}/verify`, { method: 'POST' });
      setMessage(`Mark #${id} verified.`);
      await load();
    } catch (err) {
      setError(err.message || 'Verification failed.');
    }
  };

  const handlePublish = async (id) => {
    setError('');
    try {
      await apiFetch(`/api/academic/marks/${id}/publish`, { method: 'POST' });
      setMessage(`Mark #${id} published.`);
      await load();
    } catch (err) {
      setError(err.message || 'Publication failed.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this mark record?')) return;
    try {
      await apiFetch(`/api/academic/marks/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    { key: 'studentId', label: 'Roll No', sortable: true },
    { key: 'studentName', label: 'Student', sortable: true },
    { key: 'courseCode', label: 'Code', sortable: true },
    { key: 'subjectName', label: 'Subject', sortable: true },
    { key: 'semester', label: 'Year / Sem', sortable: true },
    { key: 'marks', label: 'Marks', sortable: true },
    { key: 'grade', label: 'Grade', sortable: true },
    {
      key: 'approvalStatus',
      label: 'Status',
      sortable: true,
      render: (r) => (
        <span className={`font-bold ${
          r.approvalStatus === 'PUBLISHED' ? 'text-emerald-400'
            : r.approvalStatus === 'VERIFIED' ? 'text-sky-400'
              : 'text-amber-400'
        }`}>
          {r.approvalStatus}
        </span>
      ),
    },
    {
      key: '_actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          {canApprove && r.approvalStatus === 'DRAFT' && (
            <button onClick={() => handleVerify(r.id)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-700 px-2.5 py-1 text-[11px] font-semibold text-white">
              <ShieldCheck className="w-3 h-3" /> Verify
            </button>
          )}
          {canApprove && r.approvalStatus !== 'PUBLISHED' && (
            <button onClick={() => handlePublish(r.id)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
              <Send className="w-3 h-3" /> Publish
            </button>
          )}
          {canDelete && (
            <button onClick={() => handleDelete(r.id)} className="rounded-lg border border-red-500/20 p-1 text-red-400 hover:bg-red-500/10" title="Delete">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-500">Examination &amp; Marks</p>
          <h1 className="text-3xl font-black tracking-tight text-white">Marks Entry &amp; CSV Upload</h1>
          <p className="text-sm text-slate-400">
            {isViewOnly
              ? 'View student marks and publication status filtered by Academic Year & Semester.'
              : 'Enter or bulk-upload student marks by Year & Semester.'}
          </p>
        </div>
        {isViewOnly && (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300">
            <Lock size={13} /> View Only
          </span>
        )}
      </div>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        yearOptions={ACADEMIC_YEARS}
        semesterOptions={SEMESTER_TERMS}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      {canCreate && (
        <form onSubmit={handleSubmit} className="liquid-glass-card p-6 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1">Student ID</label>
            <input type="text" required placeholder="e.g. 26000010001" value={form.studentInstitutionalId} onChange={(e) => setForm({ ...form, studentInstitutionalId: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1">Year / Sem</label>
            <select value={entrySemester} onChange={(e) => setEntrySemester(e.target.value)} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white">
              <option value="2026-27 ODD">2026-27 ODD</option>
              <option value="2026-27 EVEN">2026-27 EVEN</option>
              <option value="2027-28 ODD">2027-28 ODD</option>
              <option value="2027-28 EVEN">2027-28 EVEN</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1">Course / Subject</label>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white">
              <option value="">General</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1">Marks (0–100)</label>
            <input type="number" min="0" max="100" required placeholder="0 - 100" value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-sm font-semibold text-white">
            <FileText className="w-4 h-4" /> Save Marks
          </button>
        </form>
      )}

      {canUpload && (
        <form onSubmit={handleCsvUpload} className="liquid-glass-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-white flex items-center gap-2"><Upload size={14} className="text-red-500" /> Bulk Upload Marks CSV ({entrySemester})</p>
            <p className="text-[11px] text-slate-400">CSV format: <code className="text-slate-200">studentId,marks</code> (optional header row).</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input type="file" accept=".csv,text/csv" onChange={(e) => setCsvFile(e.target.files?.[0] || null)} className="text-xs text-slate-300" />
            <button type="submit" disabled={!csvFile} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-4 py-2 text-xs font-bold uppercase text-white">
              Upload CSV
            </button>
          </div>
        </form>
      )}

      <SmartDataGrid
        title="Marks Ledger"
        columns={columns}
        rows={marksList}
        getDetails={r=>({title:`${r.studentName || r.studentId} · ${r.subjectName || r.courseCode}`,fields:[{label:'Student ID',value:r.studentId},{label:'Student name',value:r.studentName},{label:'Course code',value:r.courseCode},{label:'Course / subject',value:r.subjectName},{label:'Semester',value:r.semester},{label:'Marks',value:r.marks},{label:'Grade',value:r.grade},{label:'Publication status',value:r.approvalStatus}]})}
        loading={loading}
        filterOptions={['DRAFT', 'VERIFIED', 'PUBLISHED']}
        filterField="approvalStatus"
        exportFilename="marks-ledger.csv"
      />
    </div>
  );
};

export default EnterMarks;
