import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, MapPin, Award, PlayCircle } from 'lucide-react';
import StudentCgpaSummaryCard from '../../components/academic/StudentCgpaSummaryCard.jsx';
import { apiFetch } from '../../utils/api';

const ExamSectionPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'End Exam Result';
  const [marks, setMarks] = useState([]);
  const [cgpaSummary, setCgpaSummary] = useState(null);

  useEffect(() => {
    apiFetch('/api/students/me/marks')
      .then((d) => setMarks(Array.isArray(d) ? d : []))
      .catch(() => setMarks([]));
    apiFetch('/api/academic/cgpa-summary')
      .then((d) => setCgpaSummary(d))
      .catch(() => setCgpaSummary(null));
  }, [activeView]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Controller of Examinations</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Exam results, seating allocations, answer script inspection, and online assessments.</p>
      </div>

      {activeView === 'End Exam Result' && (
        <div className="space-y-5">
          <StudentCgpaSummaryCard summary={cgpaSummary} />
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 overflow-x-auto space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Award className="w-4 h-4 text-red-500" />
            <span>Published Course Results ({marks.length})</span>
          </div>
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-4">Subject</th>
                <th className="py-2 pr-4">Marks</th>
                <th className="py-2 pr-4">Grade</th>
              </tr>
            </thead>
            <tbody>
              {marks.length === 0 ? (
                <tr><td colSpan={3} className="py-5 text-center text-slate-500">No published exam marks yet.</td></tr>
              ) : (
                marks.map((m, idx) => (
                  <tr key={idx} className="border-b border-white/5">
                    <td className="py-2.5 pr-4 font-bold text-white">{m.subjectName || m.subject || 'Course'}</td>
                    <td className="py-2.5 pr-4">{m.marks}</td>
                    <td className="py-2.5 pr-4 font-bold text-emerald-400">{m.grade}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {activeView === 'Exam Seating Room' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <MapPin className="w-4 h-4 text-red-500" />
            <span>Room &amp; Seat Allocation</span>
          </div>
          <p className="text-xs text-slate-400">
            Seating plans are published by CoE 24 hours prior to each examination session (subject to Hall Ticket eligibility).
          </p>
        </div>
      )}

      {activeView === 'In Sem Answer Scripts' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FileText className="w-4 h-4 text-red-500" />
            <span>In-Sem Answer Scripts &amp; Revaluation</span>
          </div>
          <p className="text-xs text-slate-400">
            Evaluated answer scripts with dummy-number decoding and question-wise marks breakdown appear here once released by Exam Office.
          </p>
        </div>
      )}

      {activeView === 'Take an Exam' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <PlayCircle className="w-4 h-4 text-red-500" />
            <span>Online Examination Portal</span>
          </div>
          <p className="text-xs text-slate-400">
            Active proctored assessments scheduled by your faculty or CoE will unlock here during the exam window.
          </p>
        </div>
      )}
    </div>
  );
};

export default ExamSectionPage;
