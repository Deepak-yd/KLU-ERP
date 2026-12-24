import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Plus, Trash2, Edit2 } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import CourseFormModal from '../../components/admin/CourseFormModal.jsx';
import { useRbac } from '../../context/RbacContext.jsx';

const emptyCourse = { name: '', instructor: '', category: '', complexity: 'Core', description: '' };

const Courses = () => {
  const { can } = useRbac();
  const canCreate = can({ module: 'CURRICULUM', action: 'CREATE' });
  const canEdit = can({ module: 'CURRICULUM', action: 'EDIT' });
  const canDelete = can({ module: 'CURRICULUM', action: 'DELETE' });

  const [courses, setCourses] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyCourse);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const courseRows = await apiFetch('/api/lms/courses');
      setCourses(Array.isArray(courseRows) ? courseRows : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visibleCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return courses.filter((course) => !normalized
      || [course.name, course.instructor, course.category, course.description]
        .some((value) => value?.toLowerCase().includes(normalized)));
  }, [courses, query]);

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

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Manage"
        accent="Courses."
        subtitle="Create, edit, and remove courses and linked subjects for Marks & Attendance."
        viewOnly={!canCreate && !canEdit}
        actions={canCreate ? (
          <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-3 text-xs font-black uppercase tracking-widest text-white">
            <Plus size={16} /> Add Course
          </button>
        ) : null}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-500">{notice}</div>}

      <Card className="border-white/5 bg-white dark:bg-[#0a0a0b]">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-red-500" />
            <div>
              <h2 className="font-black uppercase tracking-wider text-slate-900 dark:text-white">Course Catalog</h2>
              <p className="mt-0.5 text-xs text-slate-500">{courses.length} course(s) available</p>
            </div>
          </div>
          <label className="relative block w-full sm:max-w-sm">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-semibold text-slate-900 outline-none focus:border-red-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              placeholder="Search courses..."
            />
          </label>
        </div>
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
                    <p className="mt-1 font-mono text-[10px] text-slate-500">CRS-{course.id}</p>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-500">{course.instructor || '—'}</td>
                  <td className="px-5 py-4"><Badge className="bg-indigo-500/10 text-indigo-500">{course.category || 'General'}</Badge></td>
                  <td className="px-5 py-4 text-xs text-slate-400 max-w-xs truncate">{course.description || '—'}</td>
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
