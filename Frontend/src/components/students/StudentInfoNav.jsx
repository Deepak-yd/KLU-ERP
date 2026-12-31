import React from 'react';
import {
  AlertTriangle, Award, Building2, CalendarCheck, ChevronRight,
  Clock, Download, FileSpreadsheet, FileText, GraduationCap,
  ShieldCheck, User, Users, Wallet
} from 'lucide-react';
import Card from '../ui/Card.jsx';

export const STUDENT_INFO_SECTIONS = [
  { id: 'list', label: 'Student List', icon: Users },
  { id: 'profile', label: 'Student Profile', icon: User },
  { id: 'end-exam', label: 'End Exam Result', icon: FileText },
  { id: 'internals', label: 'Internal Exam Marks', icon: FileSpreadsheet },
  { id: 'attendance', label: 'Student Attendance Register', icon: CalendarCheck },
  { id: 'attendance-download', label: 'Attendance Register Download', icon: Download },
  { id: 'cgpa', label: 'Student CGPA', icon: GraduationCap },
  { id: 'discipline', label: 'Student Discipline Issues', icon: AlertTriangle },
  { id: 'fees', label: 'Fee Details By RollNo', icon: Wallet },
  { id: 'fee-verification', label: 'Student Fee Verification', icon: ShieldCheck },
  { id: 'hostel', label: 'View Hostel Details', icon: Building2 },
  { id: 'timetable', label: 'Student Timetable', icon: Clock },
  { id: 'awards', label: 'Awards & Achievements', icon: Award },
];

const StudentInfoNav = ({ activeSection, onSelectSection, sections = STUDENT_INFO_SECTIONS }) => (
  <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
    <div className="bg-red-600/90 px-4 py-3 flex items-center gap-2 text-white">
      <Users size={16} aria-hidden="true" />
      <span className="text-xs font-black uppercase tracking-widest">Student Information</span>
    </div>
    <nav aria-label="Student information sections" className="divide-y divide-white/5">
      {sections.map((item) => {
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSection(item.id)}
            className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold transition-colors ${
              isActive
                ? 'bg-red-600/15 text-red-400 font-black'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <item.icon size={14} className={isActive ? 'text-red-400' : 'text-slate-400'} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </span>
            <ChevronRight size={13} className="flex-shrink-0 opacity-60" aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  </Card>
);

export default StudentInfoNav;
