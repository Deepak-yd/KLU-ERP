import React, { useEffect, useState } from 'react';
import { Briefcase, FlaskConical, AlertTriangle, CheckCircle2, Users } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { Can, useRbac } from '../../context/RbacContext';

const SpecializedPortals = () => {
  const { rbac } = useRbac();
  const [research, setResearch] = useState([]);
  const [drives, setDrives] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [wards, setWards] = useState([]);
  const [iqac, setIqac] = useState(null);
  const [researchForm, setResearchForm] = useState({ title: '', fundingAgency: 'DST-SERB', grantAmount: '500000' });
  const [driveForm, setDriveForm] = useState({ companyName: '', jobRole: 'SDE-1', minCgpa: '7.5', ctcLpa: '12.0' });
  const [grievanceForm, setGrievanceForm] = useState({ category: 'ACADEMIC', description: '', anonymous: false });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    Promise.all([
      apiFetch('/api/modules/research').catch(() => []),
      apiFetch('/api/modules/placement/drives').catch(() => []),
      apiFetch('/api/modules/grievances').catch(() => []),
      apiFetch('/api/modules/parent/wards').catch(() => []),
      apiFetch('/api/modules/iqac/summary').catch(() => null),
    ]).then(([r, d, g, w, q]) => {
      setResearch(Array.isArray(r) ? r : []);
      setDrives(Array.isArray(d) ? d : []);
      setGrievances(Array.isArray(g) ? g : []);
      setWards(Array.isArray(w) ? w : []);
      setIqac(q);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleResearchSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/modules/research', {
        method: 'POST',
        body: JSON.stringify({ ...researchForm, grantAmount: Number(researchForm.grantAmount) }),
      });
      setMessage('Research proposal submitted (W14).');
      setResearchForm({ ...researchForm, title: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to submit research proposal.');
    }
  };

  const handleSanctionResearch = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/api/modules/research/${id}/sanction`, { method: 'POST' });
      setMessage(`Research proposal #${id} sanctioned (W14).`);
      await load();
    } catch (err) {
      setError(err.message || 'Sanction blocked.');
    }
  };

  const handlePostDrive = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/modules/placement/drives', {
        method: 'POST',
        body: JSON.stringify({
          companyName: driveForm.companyName,
          jobRole: driveForm.jobRole,
          minCgpa: Number(driveForm.minCgpa),
          ctcLpa: Number(driveForm.ctcLpa),
        }),
      });
      setMessage(`Placement drive posted for ${driveForm.companyName}.`);
      setDriveForm({ ...driveForm, companyName: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Failed to post placement drive.');
    }
  };

  const handleFileGrievance = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/modules/grievances', {
        method: 'POST',
        body: JSON.stringify(grievanceForm),
      });
      setMessage('Grievance filed (W15).');
      setGrievanceForm({ ...grievanceForm, description: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Failed to file grievance.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">
          Research, Placement &amp; <span className="text-red-500">Quality.</span>
        </h1>
        <p className="text-sm text-slate-400">
          Sponsored Research (W14), TPO Placement Drives, Grievance Redressal (W15), Parent Wards, and IQAC Telemetry.
        </p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {message}
        </div>
      )}

      {wards.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Users className="w-4 h-4 text-red-500" />
            <span>Linked Wards ({wards.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wards.map((w) => (
              <div key={w.studentId} className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs flex justify-between">
                <span className="text-white font-semibold">{w.name} ({w.studentId} · {w.branch})</span>
                <span className="text-emerald-400">Att: {w.attendancePct}% · CGPA: {w.cgpa} · Due: INR {w.feeDue}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {iqac && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            ['Students', iqac.totalStudents],
            ['Faculty', iqac.totalFaculty],
            ['Courses', iqac.totalCourses],
            ['Research', iqac.researchProjects],
            ['Drives', iqac.placementDrives],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="text-[11px] uppercase tracking-widest text-slate-400">{label}</div>
              <div className="text-2xl font-black text-white mt-1">{val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <FlaskConical className="w-4 h-4 text-red-500" />
            <span>Research Projects ({research.length})</span>
          </div>
          <Can module="RESEARCH" action="CREATE">
            <form onSubmit={handleResearchSubmit} className="space-y-2">
              <input type="text" required placeholder="Grant title" value={researchForm.title} onChange={(e) => setResearchForm({ ...researchForm, title: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <div className="flex gap-2">
                <input type="text" required placeholder="Agency" value={researchForm.fundingAgency} onChange={(e) => setResearchForm({ ...researchForm, fundingAgency: e.target.value })} className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
                <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">Submit</button>
              </div>
            </form>
          </Can>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {research.map((r) => (
              <div key={r.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex items-center justify-between gap-2">
                <span className="text-white">{r.title} · <span className="text-amber-400">{r.status}</span></span>
                {r.status !== 'SANCTIONED' && rbac?.role === 'ADMIN' && (
                  <button type="button" onClick={() => handleSanctionResearch(r.id)} className="rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-white font-semibold">
                    Sanction
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Briefcase className="w-4 h-4 text-red-500" />
            <span>Placement Drives ({drives.length})</span>
          </div>
          <Can module="PLACEMENT" action="CREATE">
            <form onSubmit={handlePostDrive} className="space-y-2">
              <input type="text" required placeholder="Company name" value={driveForm.companyName} onChange={(e) => setDriveForm({ ...driveForm, companyName: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
              <div className="flex gap-2">
                <input type="text" required placeholder="Role" value={driveForm.jobRole} onChange={(e) => setDriveForm({ ...driveForm, jobRole: e.target.value })} className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
                <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-xs font-semibold text-white">Post Drive</button>
              </div>
            </form>
          </Can>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {drives.map((d) => (
              <div key={d.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
                <span className="text-white">{d.companyName} · {d.jobRole}</span>
                <span className="text-emerald-400">CGPA &ge; {d.minCgpa}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span>Grievances W15 ({grievances.length})</span>
          </div>
          <form onSubmit={handleFileGrievance} className="space-y-2">
            <input type="text" required placeholder="Describe grievance..." value={grievanceForm.description} onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })} className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-xs text-white" />
            <div className="flex items-center justify-between text-xs text-slate-300">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={grievanceForm.anonymous} onChange={(e) => setGrievanceForm({ ...grievanceForm, anonymous: e.target.checked })} />
                Anonymous
              </label>
              <button type="submit" className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 font-semibold text-white">File Grievance</button>
            </div>
          </form>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {grievances.map((g) => (
              <div key={g.id} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs flex justify-between">
                <span className="text-white">{g.category}</span>
                <span className="text-amber-400">{g.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpecializedPortals;
