import React from 'react';
import { Award, BookOpen, Compass, FileText, Lightbulb, Sparkles } from 'lucide-react';
import Card from '../ui/Card.jsx';

const TAB_CONFIG = {
  publications: {
    dataKey: 'PUBLICATIONS',
    title: 'Publications',
    subtitle: 'Journal papers, conferences, and indexed academic publications.',
    icon: FileText,
    emptyText: 'No publications recorded yet. Submit entries via Clubs / Activities.',
  },
  patents: {
    dataKey: 'PATENTS',
    title: 'Patents & Intellectual Property',
    subtitle: 'Filed and published patents associated with your institutional profile.',
    icon: Lightbulb,
    emptyText: 'No patents recorded yet.',
  },
  activities: {
    dataKey: 'ACTIVITIES',
    title: 'Co-Curricular & Club Activities',
    subtitle: 'Club registrations, SIL events, and student campus participation.',
    icon: Sparkles,
    emptyText: 'No club or co-curricular activities recorded yet.',
  },
  awards: {
    dataKey: 'AWARDS',
    title: 'Awards & Achievements',
    subtitle: 'Merit honors, hackathons, scholarships, and competition awards.',
    icon: Award,
    emptyText: 'No awards recorded yet.',
  },
};

const ProfileKlerpExtrasSection = ({ activeTab, klerpTabs }) => {
  const tabsData = klerpTabs?.tabsData || {};

  if (activeTab === 'advisors') {
    const advisor = tabsData.ADVISORS || {};
    return (
      <div role="tabpanel" id="profile-panel-advisors" aria-labelledby="profile-tab-advisors">
        <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
            <Compass size={18} className="text-red-500" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-white">Academic Advisors &amp; Mentors</h3>
              <p className="text-xs text-slate-400">Assigned mentor &amp; department counseling contact.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Faculty Advisor</p>
              <p className="mt-1 text-sm font-bold text-white">{advisor.advisorName || 'Assigned Faculty Mentor'}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Advisor Email</p>
              <p className="mt-1 text-sm font-mono text-sky-300">{advisor.advisorEmail || 'mentor@klu.edu.in'}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Department Unit</p>
              <p className="mt-1 text-sm font-bold text-white">{advisor.department || '—'}</p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (activeTab === 'courses') {
    const courses = Array.isArray(tabsData.COURSES) ? tabsData.COURSES : [];
    return (
      <div role="tabpanel" id="profile-panel-courses" aria-labelledby="profile-tab-courses">
        <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <BookOpen size={18} className="text-red-500" />
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-white">Registered Courses ({courses.length})</h3>
                <p className="text-xs text-slate-400">Courses mapped across semesters in KL ERP.</p>
              </div>
            </div>
          </div>
          {courses.length === 0 ? (
            <p className="text-xs text-slate-400">No semester course registrations recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Course Code</th>
                    <th className="py-2 pr-4">Course Name</th>
                    <th className="py-2 pr-4">Semester</th>
                    <th className="py-2 pr-4">Section</th>
                    <th className="py-2 pr-4">Slot</th>
                    <th className="py-2 pr-4">Credits</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {courses.map((c) => (
                    <tr key={c.id || `${c.courseCode}-${c.semester}`}>
                      <td className="py-2.5 pr-4 font-mono font-bold text-red-400">{c.courseCode}</td>
                      <td className="py-2.5 pr-4 font-semibold text-white">{c.courseName || '—'}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300">{c.semester}</td>
                      <td className="py-2.5 pr-4">{c.sectionCode || '—'}</td>
                      <td className="py-2.5 pr-4 font-mono text-sky-300">{c.slotCode || '—'}</td>
                      <td className="py-2.5 pr-4 font-mono">{c.credits ?? 0}</td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    );
  }

  const cfg = TAB_CONFIG[activeTab];
  if (!cfg) return null;
  const entries = Array.isArray(tabsData[cfg.dataKey]) ? tabsData[cfg.dataKey] : [];
  const Icon = cfg.icon;

  return (
    <div role="tabpanel" id={`profile-panel-${activeTab}`} aria-labelledby={`profile-tab-${activeTab}`}>
      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
          <Icon size={18} className="text-red-500" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-white">{cfg.title} ({entries.length})</h3>
            <p className="text-xs text-slate-400">{cfg.subtitle}</p>
          </div>
        </div>
        {entries.length === 0 ? (
          <p className="text-xs text-slate-400">{cfg.emptyText}</p>
        ) : (
          <div className="space-y-2.5">
            {entries.map((entry) => (
              <div key={entry.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-white">{entry.title}</p>
                  {entry.details && <p className="mt-0.5 text-slate-400">{entry.details}</p>}
                  {entry.metaValue && <p className="mt-1 font-mono text-[11px] text-sky-300">{entry.metaValue}</p>}
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-200">
                  {entry.status || 'RECORDED'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default ProfileKlerpExtrasSection;
