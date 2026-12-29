import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import API_BASE_URL from '../../config';

const MaterialUploadForm = ({ courses, onUploaded, onError }) => {
  const [form, setForm] = useState({ title: '', description: '', materialType: 'NOTES', courseId: '', semester: '2026-27 ODD', externalUrl: '' });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const inputClass = 'w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-red-500';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description || '');
      fd.append('materialType', form.materialType);
      fd.append('semester', form.semester || '2026-27 ODD');
      if (form.courseId) fd.append('courseId', form.courseId);
      if (form.externalUrl) fd.append('externalUrl', form.externalUrl);
      if (file) fd.append('file', file);

      const res = await fetch(`${API_BASE_URL}/api/lms/materials`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Upload failed (${res.status})`);
      }
      setForm({ title: '', description: '', materialType: 'NOTES', courseId: '', semester: '2026-27 ODD', externalUrl: '' });
      setFile(null);
      await onUploaded();
    } catch (err) {
      onError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
      <div className="flex items-center gap-2 text-white font-bold text-sm">
        <Upload size={16} className="text-red-500" />
        <span>Upload Study Material / Notice for Students</span>
      </div>
      <input required placeholder="Material title (e.g. Unit 1 Notes)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} />
      <div className="grid grid-cols-3 gap-2">
        <select value={form.materialType} onChange={(e) => setForm({ ...form, materialType: e.target.value })} className={inputClass}>
          <option value="NOTES">Notes / PDF</option>
          <option value="SYLLABUS">Syllabus</option>
          <option value="ASSIGNMENT">Assignment Brief</option>
          <option value="NOTICE">Class Notice</option>
        </select>
        <select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className={inputClass}>
          <option value="">All / General Course</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className={inputClass}>
          <option value="2026-27 ODD">2026-27 ODD</option>
          <option value="2026-27 EVEN">2026-27 EVEN</option>
          <option value="2027-28 ODD">2027-28 ODD</option>
          <option value="2027-28 EVEN">2027-28 EVEN</option>
        </select>
      </div>
      <textarea rows={2} placeholder="Description or instructions" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
      <input placeholder="External link (optional, e.g. https://...)" value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} className={inputClass} />
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-red-600 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white" />
      <button disabled={uploading} className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-black uppercase text-white disabled:opacity-50">
        <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload for Students'}
      </button>
    </form>
  );
};

export default MaterialUploadForm;
