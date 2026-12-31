import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, MapPin, Award, PlayCircle } from 'lucide-react';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import StudentCgpaSummaryCard from '../../components/academic/StudentCgpaSummaryCard.jsx';
import { apiFetch } from '../../utils/api';

const ExamSectionPage = () => {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('tab') || 'End Exam Result';
  const [year,setYear]=useState('All Years'),[semester,setSemester]=useState('All Semesters'),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const [marks, setMarks] = useState([]);
  const [cgpaSummary, setCgpaSummary] = useState(null);

  const load=async()=>{
    if(activeView!=='End Exam Result')return;
    setLoading(true);setError('');
    try { const p=new URLSearchParams({academicYear:year,semester}); const [m,c]=await Promise.all([apiFetch('/api/students/me/marks?'+p),apiFetch('/api/academic/cgpa-summary?'+p)]);setMarks(Array.isArray(m)?m:[]);setCgpaSummary(c); }
    catch(e){setMarks([]);setCgpaSummary(null);setError(e.message);}finally{setLoading(false);}
  };
  useEffect(()=>{load()},[activeView,year,semester]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-500">Controller of Examinations</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{activeView}</h1>
        <p className="text-sm text-slate-400">Exam results, seating allocations, answer script inspection, and online assessments.</p>
      </div>

      {activeView === 'End Exam Result' && (
        <div className="space-y-5">
          <AcademicTermFilter academicYear={year} semesterTerm={semester} onChangeAcademicYear={setYear} onChangeSemesterTerm={setSemester} onSearch={load} onReset={()=>{setYear('All Years');setSemester('All Semesters');}}/>
          {error&&<p role="alert" className="rounded-xl bg-red-500/10 p-3 text-red-300">{error}</p>}
          <StudentCgpaSummaryCard summary={cgpaSummary} loading={loading} />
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
                <tr><td colSpan={3} className="py-5 text-center text-slate-500">{loading?"Loading results...":"No published exam marks for this term."}</td></tr>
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
            No seating plan has been published in this ERP. Check your hall ticket and eligibility below.
          </p>
          <Link to="/portal/exams" className="inline-block rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white">View Hallticket</Link>
        </div>
      )}

      {activeView === 'In Sem Answer Scripts' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FileText className="w-4 h-4 text-red-500" />
            <span>In-Sem Answer Scripts &amp; Revaluation</span>
          </div>
          <p className="text-xs text-slate-400">
            No answer scripts have been published in this ERP. View available published coursework results.
          </p>
          <Link to="/portal/student/results?tab=internals" className="inline-block rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white">View Course Internals</Link>
        </div>
      )}

      {activeView === 'Take an Exam' && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <PlayCircle className="w-4 h-4 text-red-500" />
            <span>Online Examination Portal</span>
          </div>
          <p className="text-xs text-slate-400">
            Open scheduled assessments. Enrolled students enter protected exams in fullscreen after the camera, microphone and consent checks; the server enforces the exam window and saves answers.
          </p>
          <Link to="/portal/klerp/quiz" className="inline-block rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white">Open Available Assessments</Link>
        </div>
      )}
    </div>
  );
};

export default ExamSectionPage;
