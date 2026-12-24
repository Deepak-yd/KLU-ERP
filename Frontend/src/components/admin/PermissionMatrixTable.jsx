import React from 'react';

export const PERMISSION_FLAGS = [
  { key: 'canView', label: 'View' },
  { key: 'canCreate', label: 'Create' },
  { key: 'canEdit', label: 'Edit' },
  { key: 'canUpload', label: 'Upload' },
  { key: 'canDelete', label: 'Delete' },
  { key: 'canApprove', label: 'Approve' },
  { key: 'canExport', label: 'Export' },
];

export const buildPermissionMatrix = (modules = [], permList = []) => {
  const map = new Map((permList || []).map((p) => [p.module, p]));
  return (modules || []).map((m) => {
    const existing = map.get(m.module);
    return {
      module: m.module,
      label: m.label,
      category: m.category,
      description: m.description,
      dataScope: existing?.dataScope || 'SELF',
      canView: Boolean(existing?.canView),
      canCreate: Boolean(existing?.canCreate),
      canEdit: Boolean(existing?.canEdit),
      canUpload: Boolean(existing?.canUpload),
      canDelete: Boolean(existing?.canDelete),
      canApprove: Boolean(existing?.canApprove),
      canExport: Boolean(existing?.canExport),
    };
  });
};

const PermissionMatrixTable = ({
  rows,
  disabled = false,
  showExport = false,
  showDescription = false,
  onToggleFlag,
  onChangeScope,
}) => {
  const flags = showExport ? PERMISSION_FLAGS : PERMISSION_FLAGS.filter((f) => f.key !== 'canExport');

  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40">
      <table className="w-full min-w-[720px] text-xs">
        <thead>
          <tr className="border-b border-white/10 text-left text-[9px] font-black uppercase tracking-widest text-slate-400">
            <th className="px-4 py-3">Module</th>
            <th className="px-3 py-3">Scope</th>
            {flags.map((f) => (
              <th key={f.key} className="px-3 py-3 text-center">{f.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row) => (
            <tr key={row.module} className="hover:bg-white/[0.02]">
              <td className="px-4 py-2.5">
                <p className="font-bold text-white">{row.label}</p>
                <p className="text-[10px] text-slate-500">
                  {showDescription && row.description ? row.description : row.category}
                </p>
              </td>
              <td className="px-3 py-2.5">
                <select
                  disabled={disabled}
                  value={row.dataScope}
                  onChange={(e) => onChangeScope(row.module, e.target.value)}
                  className="rounded-lg border border-white/10 bg-black/60 px-2 py-1 text-[11px] text-white disabled:opacity-50"
                >
                  <option value="SELF">SELF</option>
                  <option value="DEPT">DEPT</option>
                  <option value="ALL">ALL</option>
                </select>
              </td>
              {flags.map((f) => (
                <td key={f.key} className="px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={Boolean(row[f.key])}
                    onChange={() => onToggleFlag(row.module, f.key)}
                    className="h-4 w-4 accent-red-600 disabled:opacity-50 cursor-pointer"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PermissionMatrixTable;
