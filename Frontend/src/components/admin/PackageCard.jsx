import RecordDetails from '../ui/RecordDetails.jsx';
import React from 'react';
import { Edit2, Package, Trash2 } from 'lucide-react';

const PackageCard = ({ pkg, modules, onEdit, onDelete }) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Package size={18} className="text-red-500" />
          <h2 className="text-lg font-black text-white">{pkg.name}</h2>
          {pkg.systemDefault && (
            <span className="rounded bg-white/10 px-2 py-0.5 text-[9px] font-black uppercase text-slate-300">Default</span>
          )}
        </div>
        <p className="text-xs text-slate-400">{pkg.description}</p>
        <div className="flex items-center gap-2 pt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-red-400">{pkg.targetRole}</span>
          <span>·</span>
          <span>{pkg.assignedUserCount} assigned user(s)</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onEdit(pkg)}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase text-slate-200 hover:border-red-500 hover:text-white"
        >
          <Edit2 size={12} /> Edit
        </button>
        {!pkg.systemDefault && (
          <button
            onClick={() => onDelete(pkg)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-500/20 px-3 py-1.5 text-[10px] font-black uppercase text-red-400 hover:bg-red-500/10"
            aria-label={`Delete ${pkg.name}`}
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
      {(pkg.permissions || []).map((p) => {
        const modLabel = modules.find((m) => m.module === p.module)?.label || p.module;
        const badges = [];
        if (p.canView) badges.push('VIEW');
        if (p.canCreate) badges.push('CREATE');
        if (p.canEdit) badges.push('EDIT');
        if (p.canUpload) badges.push('UPLOAD');
        if (p.canDelete) badges.push('DELETE');
        if (p.canApprove) badges.push('APPROVE');
        return (
          <div key={p.module} className="rounded-xl border border-white/10 bg-black/30 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-white break-words">{modLabel}</span>
              <span className="text-[9px] font-bold text-slate-400">{p.dataScope}</span>
              <RecordDetails title={modLabel} compact fields={[{label:'Access package',value:pkg.name},{label:'Module',value:modLabel},{label:'Data scope',value:p.dataScope},{label:'Allowed actions',value:badges.join(', ') || 'None'}]}/>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {badges.map((b) => (
                <span
                  key={b}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-black ${
                    b === 'VIEW'
                      ? 'bg-sky-500/15 text-sky-300'
                      : b === 'UPLOAD' || b === 'EDIT'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : b === 'DELETE'
                          ? 'bg-red-500/15 text-red-300'
                          : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

export default PackageCard;
