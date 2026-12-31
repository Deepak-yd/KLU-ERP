import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Plus, Trash2, Edit2, Users, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import CourseFormModal from '../../components/admin/CourseFormModal.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { useRbac } from '../../context/RbacContext.jsx';

const emptyCourse = { name: '', instructor: '', category: '', complexity: 'Core', description: '' };

const Courses = () => {
  const { can } = useRbac();
  const canCreate = can({ module: 'CURRICULUM', action: 'CREATE' });
  const canEdit = can({ module: 'CURRICULUM', action: 'EDIT' });
  const canDelete = can({ module: 'CURRICULUM', action: 'DELETE' });

  const [activeTab, setActiveTab] = useState('catalog');
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyCourse);
  const [saving, setSaving] = useState(false);
  const [busySectionId, setBusySectionId] = useState(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const [courseRows, sectionResp] = await Promise.all([
        apiFetch(`/api/lms/courses?${params.toString()}`),
        apiFetch(`/api/academic/registrations/sections?${params.toString()}`).catch(() => ({ sections: [], facultyList: [] })),
      ]);
      setCourses(Array.isArray(courseRows) ? courseRows : []);
      setSections(Array.isArray(sectionResp?.sections) ? sectionResp.sections : []);
      setFacultyList(Array.isArray(sectionResp?.facultyList) ? sectionResp.facultyList : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load courses.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => !normalized
      || [course.courseCode, course.name, course.instructor, course.category, course.description, course.semester]
        .some((value) => value?.toLowerCase().includes(normalized)));
  }, [courses, query]);

  const visibleSections = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return sections.filter((s) => !normalized
      || [s.courseCode, s.courseName, s.sectionCode, s.facultyName, s.facultyUsername, s.semester, s.slotCode]
        .some((v) => v?.toLowerCase().includes(normalized)));
  }, [sections, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyCourse);
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditingId(course.id);
    setForm({
      name: course.name || '',
      instructor: course.instructor || '',
      category: course.category || '',
      complexity: 'Core',
      description: course.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiFetch(editingId ? `/api/lms/courses/${editingId}` : '/api/lms/courses', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      });
      setModalOpen(false);
      setNotice(editingId ? 'Course updated.' : 'Course created.');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to save course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete course "${course.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await apiFetch(`/api/lms/courses/${course.id}`, { method: 'DELETE' });
      setNotice('Course deleted.');
      await load();
    } catch (err) {
      setError(err.message || 'Failed to delete course.');
    }
  };

  const handleReassignFaculty = async (section, nextFacultyUsername) => {
    if (!nextFacultyUsername) return;
    setError('');
    setNotice('');
    setBusySectionId(section.id);
    try {
      await apiFetch('/api/academic/registrations/sections/assign', {
        method: 'POST',
        body: JSON.stringify({
          semester: section.semester,
          courseCode: section.courseCode,
          courseName: section.courseName,
          sectionCode: section.sectionCode,
          facultyUsername: nextFacultyUsername,
        }),
      });
      setNotice(`Assigned faculty ${nextFacultyUsername} to ${section.courseCode} Section ${section.sectionCode} (${section.semester}).`);
      await load();
    } catch (err) {
      setError(err.message || 'Failed to assign faculty to section.');
    } finally {
      setBusySectionId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Manage"
        accent="Courses."
        subtitle="Create and edit courses, inspect subjects, and assign dedicated Faculty to every course section."
        viewOnly={!canCreate && !canEdit}
        actions={canCreate ? (
          <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-3 text-xs font-black uppercase tracking-widest text-white">
            <Plus size={16} /> Add Course
          </button>
        ) : null}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition ${
            activeTab === 'catalog'
              ? 'bg-red-600 text-white'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <BookOpen size={14} /> Course Catalog ({visibleCourses.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sections')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition ${
            activeTab === 'sections'
              ? 'bg-red-600 text-white'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Users size={14} /> Section &amp; Faculty Mapping ({visibleSections.length})
        </button>
      </div>

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
        extraControls={
          <label className="relative flex-1 min-w-[220px]">
            <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
              Search
            </span>
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-10 pr-3.5 text-xs font-semibold text-white outline-none focus:border-red-500"
                placeholder="Search course, section, code, or faculty..."
              />
            </div>
          </label>
        }
      />

      {activeTab === 'catalog' ? (
        <Card className="border-white/5 bg-white dark:bg-[#0a0a0b]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px]">
              <thead>
                <tr className="bg-slate-50 text-left dark:bg-white/[0.02]">
                  {['Course', 'Instructor', 'Category', 'Description', ...(canEdit || canDelete ? ['Actions'] : [])].map((heading) => (
                    <th key={heading} className="px-5 py-4 text-[9px] font-black uppercase tracking-widest text-slate-400">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {!loading && visibleCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{course.name}</p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        {course.courseCode || `CRS-${course.id}`} · {course.credits || 3} Cr{course.semester ? ` · ${course.semester}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">{course.instructor || '—'}</td>
                    <td className="px-5 py-4"><Badge className="bg-indigo-500/10 text-indigo-500">{course.category || 'General'}</Badge></td>
                    <td className="px-5 py-4 text-xs text-slate-400 max-w-xs"><p className="line-clamp-2">{course.description || '—'}</p><RecordDetails title={course.name} fields={[
                        {label:'Course code',value:course.courseCode || `CRS-${course.id}`},{label:'Credits',value:course.credits || 3},{label:'Semester',value:course.semester},{label:'Instructor',value:course.instructor},{label:'Category',value:course.category || 'General'},{label:'Description',value:course.description}
                      ]} className="mt-2"/></td>
                    {(canEdit || canDelete) && (
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {canEdit && (
                            <button onClick={() => openEdit(course)} className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white" title="Edit">
                              <Edit2 size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button onClick={() => handleDelete(course)} className="rounded-lg border border-red-500/20 p-2 text-red-400 hover:bg-red-500/10" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {loading && <tr><td colSpan="5" className="px-5 py-12 text-center text-sm text-slate-500">Loading course data…</td></tr>}
                {!loading && visibleCourses.length === 0 && <tr><td colSpan="5" className="px-5 py-12 text-center text-sm text-slate-500">No courses found.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="border-white/10 bg-white/[0.03] overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              Course Sections &amp; Assigned Faculty
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Each section has one assigned Faculty member who gets attendance access for registered students in that section.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="px-4 py-3">Semester</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Slot &amp; Room</th>
                  <th className="px-4 py-3">Assigned Faculty</th>
                  {canEdit && <th className="px-4 py-3 text-right">Reassign Faculty</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleSections.length === 0 ? (
                  <tr>
                    <td colSpan={canEdit ? 6 : 5} className="px-4 py-10 text-center text-slate-400">
                      No sections found for the selected Academic Year &amp; Semester.
                    </td>
                  </tr>
                ) : (
                  visibleSections.map((sec) => (
                    <tr key={sec.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-mono text-slate-300">{sec.semester}</td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-black text-red-400 mr-2">{sec.courseCode}</span>
                        <span className="font-bold text-white">{sec.courseName}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono font-black text-sky-300">
                          Sec {sec.sectionCode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">
                        Slot {sec.slotCode} · {sec.dayPattern} {sec.timeFrame} ({sec.room})
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-emerald-300">{sec.facultyName}</p>
                        {sec.facultyUsername && (
                          <p className="font-mono text-[10px] text-slate-400">{sec.facultyUsername}</p>
                        )}
                        <RecordDetails title={`${sec.courseCode} · Section ${sec.sectionCode}`} className="mt-2" fields={[
                          {label:'Course',value:sec.courseName},{label:'Course code',value:sec.courseCode},{label:'Semester',value:sec.semester},{label:'Section',value:sec.sectionCode},{label:'Slot',value:sec.slotCode},{label:'Days',value:sec.dayPattern},{label:'Time',value:sec.timeFrame},{label:'Room',value:sec.room},{label:'Faculty',value:sec.facultyName},{label:'Faculty ID',value:sec.facultyUsername}
                        ]}/>
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3.5 text-right">
                          <select
                            disabled={busySectionId === sec.id || facultyList.length === 0}
                            value={sec.facultyUsername || ''}
                            onChange={(e) => handleReassignFaculty(sec, e.target.value)}
                            className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-bold text-white outline-none focus:border-red-500 disabled:opacity-50"
                          >
                            <option value="">
                              {facultyList.length === 0 ? 'No Faculty Accounts Created' : 'Select Faculty...'}
                            </option>
                            {facultyList.map((f) => (
                              <option key={f.username} value={f.username} className="bg-[#101015]">
                                {f.name} ({f.username}) — {f.department || 'Faculty'}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <CourseFormModal
        open={modalOpen}
        editingId={editingId}
        form={form}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        onChangeField={(field, val) => setForm((curr) => ({ ...curr, [field]: val }))}
      />
    </div>
  );
};

export default Courses;
