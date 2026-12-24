import React from 'react';
import { Users } from 'lucide-react';

const HostelResidentsTable = ({ residents }) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
    <div className="flex items-center gap-2 text-sm font-bold text-white">
      <Users className="w-4 h-4 text-red-500" />
      <span>Student Hostel Residents ({residents.length})</span>
    </div>
    {residents.length === 0 ? (
      <p className="text-xs text-slate-500">No students registered yet.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-4">ID</th>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Department</th>
              <th className="py-2 pr-4">Hostel Block</th>
              <th className="py-2 pr-4">Room</th>
              <th className="py-2 pr-4">Phone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {residents.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 pr-4 font-mono text-red-400">{r.username}</td>
                <td className="py-2.5 pr-4 text-white font-semibold">{r.name}</td>
                <td className="py-2.5 pr-4 text-slate-400">{r.department || '—'}</td>
                <td className="py-2.5 pr-4 text-slate-300">{r.hostelBlock || 'Unassigned'}</td>
                <td className="py-2.5 pr-4 text-slate-300">{r.roomNumber || '—'}</td>
                <td className="py-2.5 pr-4 text-slate-400">{r.phone || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

export default HostelResidentsTable;
