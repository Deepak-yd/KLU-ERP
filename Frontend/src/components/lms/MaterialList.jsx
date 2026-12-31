import RecordDetails from '../ui/RecordDetails.jsx';
import React from 'react';
import { Download, Edit2, Trash2 } from 'lucide-react';
import API_BASE_URL from '../../config';

const MaterialList = ({
  materials,
  loading = false,
  canEdit = false,
  canDelete = false,
  onEdit,
  onDelete,
  onError,
}) => {
  const handleDownload = async (mat) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/lms/materials/${mat.id}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = mat.originalFileName || mat.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (onError) onError(err.message);
    }
  };

  if (loading) return <p className="text-xs text-slate-500">Loading materials…</p>;
  if (!materials.length) return <p className="text-xs text-slate-500">No study materials uploaded yet.</p>;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {materials.map((m) => (
        <div key={m.id} className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="rounded bg-red-500/15 px-2 py-0.5 text-[9px] font-black uppercase text-red-400">
                {m.materialType}
              </span>
              <h3 className="mt-1 font-bold text-white text-sm">{m.title}</h3>
              <p className="text-[11px] text-slate-400">
                {m.courseName || 'General'} · Uploaded by {m.uploadedBy}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {m.hasFile && (
                <button onClick={() => handleDownload(m)} className="rounded-lg border border-white/10 p-1.5 text-sky-400 hover:bg-sky-500/10" title="Download">
                  <Download size={14} />
                </button>
              )}
              {canEdit && onEdit && (
                <button onClick={() => onEdit(m)} className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:bg-white/10" title="Edit">
                  <Edit2 size={14} />
                </button>
              )}
              {canDelete && onDelete && (
                <button onClick={() => onDelete(m.id)} className="rounded-lg border border-red-500/20 p-1.5 text-red-400 hover:bg-red-500/10" title="Delete">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          {m.description && <p className="text-xs text-slate-300 line-clamp-3">{m.description}</p>}
          <RecordDetails title={m.title} fields={[
            {label:'Material type',value:m.materialType},{label:'Course',value:m.courseName || 'General'},{label:'Uploaded by',value:m.uploadedBy},{label:'Description',value:m.description},{label:'Original file name',value:m.originalFileName},{label:'External URL',value:m.externalUrl}
          ]}/>
          {m.originalFileName && <p className="text-[10px] font-mono text-emerald-400">File: {m.originalFileName}</p>}
          {m.externalUrl && (
            <a href={m.externalUrl} target="_blank" rel="noreferrer" className="text-[11px] text-sky-400 hover:underline block truncate">
              {m.externalUrl}
            </a>
          )}
        </div>
      ))}
    </div>
  );
};

export default MaterialList;
