import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarX, ClipboardCheck, Lock } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import { apiFetch } from '../../utils/api.js';

const StudentAttendance = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadAttendance = async () => {
      try {
        const data = await apiFetch('/api/students/me/attendance');
        if (active) {
          setRecords(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load attendance.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAttendance();
    const refresh = window.setInterval(loadAttendance, 10000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  const summary = useMemo(() => {
    const present = records.filter((record) => record.status === 'PRESENT').length;
    const absent = records.filter((record) => record.status === 'ABSENT').length;
    return {
      present,
      absent,
      percentage: records.length ? Math.round((present / records.length) * 100) : 0,
    };
  }, [records]);

  const bySubject = useMemo(() => {
    return records.reduce((result, record) => {
      const name = record.subject || 'Subject not assigned';
      const current = result.get(name) || { subject: name, present: 0, total: 0 };
      current.total += 1;
      if (record.status === 'PRESENT') current.present += 1;
      result.set(name, current);
      return result;
    }, new Map());
  }, [records]);

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-700">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900 dark:text-white">
            Attendance <span className="text-red-600">Records.</span>
          </h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Attendance saved for your account
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300">
          <Lock size={13} /> View Only
        </span>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      {loading ? <p className="text-sm text-slate-500">Loading attendance...</p> : (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            <SummaryCard icon={ClipboardCheck} label="Attendance rate" value={`${summary.percentage}%`} />
            <SummaryCard icon={CalendarCheck} label="Present" value={summary.present} />
            <SummaryCard icon={CalendarX} label="Absent" value={summary.absent} />
          </div>

          <Card className="overflow-hidden border-white/5 bg-white dark:bg-[#0a0a0b]">
            <div className="border-b border-slate-100 p-6 dark:border-white/5">
              <h3 className="text-sm font-black uppercase tracking-widest">Attendance by subject</h3>
            </div>
            {records.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No attendance records have been recorded for your account.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-widest text-slate-500 dark:bg-white/[0.02]">
                    <tr>
                      <th className="px-6 py-4">Subject</th>
                      <th className="px-6 py-4">Present / Total</th>
                      <th className="px-6 py-4">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {[...bySubject.values()].map((item) => (
                      <tr key={item.subject}>
                        <td className="px-6 py-4 font-semibold">{item.subject}</td>
                        <td className="px-6 py-4">{item.present} / {item.total}</td>
                        <td className="px-6 py-4">{Math.round((item.present / item.total) * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
};

const SummaryCard = ({ icon: Icon, label, value }) => (
  <Card className="flex items-center gap-4 border-white/5 bg-white p-6 dark:bg-[#0a0a0b]">
    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600/10 text-red-600">
      <Icon size={22} />
    </div>
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black">{value}</p>
    </div>
  </Card>
);

export default StudentAttendance;
