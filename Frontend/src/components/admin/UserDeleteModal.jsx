import React from 'react';

const UserDeleteModal = ({ target, deleting, onCancel, onConfirm }) => {
  if (!target) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-3xl border border-red-500/30 bg-[#101013] p-6 space-y-4">
        <h3 className="text-lg font-black uppercase text-white">Delete User?</h3>
        <p className="text-sm text-slate-300">
          Permanently delete <strong>{target.name}</strong> (<span className="font-mono text-red-400">{target.username}</span>, {target.role}) and all linked profile, enrollment, attendance, and permission override records?
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onCancel} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-bold uppercase text-slate-300">
            Cancel
          </button>
          <button disabled={deleting} onClick={onConfirm} className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2 text-xs font-black uppercase text-white disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDeleteModal;
