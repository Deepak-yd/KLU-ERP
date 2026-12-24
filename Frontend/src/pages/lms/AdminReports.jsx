import React, { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const AdminReports = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      try {
        const data = await apiFetch('/api/admin/overview');
        if (active) {
          setOverview(data);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load reports.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOverview();
    const refresh = window.setInterval(loadOverview, 10000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  const metrics = [
    { label: 'Total accounts', value: overview?.totalUsers, icon: Users },
    { label: 'Students', value: overview?.totalStudents, icon: GraduationCap },
    { label: 'Faculty', value: overview?.totalFaculty, icon: Users },
    { label: 'Courses', value: overview?.totalCourses, icon: BookOpen },
  ];

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <header className="space-y-2">
        <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900 dark:text-white">
          Database <span className="text-red-600">Overview.</span>
        </h2>
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Counts reflect records currently stored in KLU ERP
        </p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex items-center gap-4 border-white/5 bg-white p-6 dark:bg-[#0a0a0b]">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600/10 text-red-600">
              <Icon size={22} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-black">{loading ? '…' : (value ?? 0)}</p>
            </div>
          </Card>
        ))}
      </section>

      <Card className="overflow-hidden border-white/5 bg-white dark:bg-[#0a0a0b]">
        <div className="border-b border-slate-100 p-6 dark:border-white/5">
          <h3 className="text-sm font-black uppercase tracking-widest">Student records by year and department</h3>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading database summary...</p>
        ) : !overview?.studentsByYearAndDepartment?.length ? (
          <p className="p-6 text-sm text-slate-500">No student records are currently stored.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-widest text-slate-500 dark:bg-white/[0.02]">
                <tr>
                  <th className="px-6 py-4">Admission year</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4">Students</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {overview.studentsByYearAndDepartment.map((row) => (
                  <tr key={`${row.admissionYear}-${row.department}`}>
                    <td className="px-6 py-4">{row.admissionYear}</td>
                    <td className="px-6 py-4">{row.department || 'Not specified'}</td>
                    <td className="px-6 py-4">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default AdminReports;
