import React, { useCallback, useEffect, useState } from 'react';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { Trash2, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';
import { useRbac } from '../../context/RbacContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import MaterialUploadForm from '../../components/lms/MaterialUploadForm.jsx';
import AssignmentCreateForm from '../../components/lms/AssignmentCreateForm.jsx';
import MaterialList from '../../components/lms/MaterialList.jsx';
import MaterialEditModal from '../../components/lms/MaterialEditModal.jsx';

const InstructorCourses = () => {
  const { can } = useRbac();
  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingMat, setEditingMat] = useState(null);

  const canUploadMaterial = can({ module: 'LMS', action: 'UPLOAD' });
  const canEditMaterial = can({ module: 'LMS', action: 'EDIT' });
  const canDeleteMaterial = can({ module: 'LMS', action: 'DELETE' });
  const canCreateAssign = can({ module: 'LMS', action: 'CREATE' });

  const loadAll = useCallback(async () => {
    try {
      const params = new URLSearchParams({ academicYear, semester: semesterTerm });
      const qs = `?${params.toString()}`;
      const [cRows, mRows, aRows] = await Promise.all([
        apiFetch(`/api/lms/courses${qs}`).catch(() => []),
        apiFetch(`/api/lms/materials${qs}`).catch(() => []),
        apiFetch(`/api/lms/assignments${qs}`).catch(() => []),
      ]);
      setCourses(Array.isArray(cRows) ? cRows : []);
      setMaterials(Array.isArray(mRows) ? mRows : []);
      setAssignments(Array.isArray(aRows) ? aRows : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load LMS workspace.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveMaterialEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/api/lms/materials/${editingMat.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingMat.title,
          description: editingMat.description,
          materialType: editingMat.materialType,
          externalUrl: editingMat.externalUrl,
          courseId: editingMat.courseId ? Number(editingMat.courseId) : null,
        }),
      });
      setEditingMat(null);
      setNotice('Material updated.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteMaterial = async (id) => {
    if (!window.confirm('Delete this material?')) return;
    try {
      await apiFetch(`/api/lms/materials/${id}`, { method: 'DELETE' });
      setNotice('Material deleted.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAssignment = async (id) => {
    if (!window.confirm('Delete this assignment?')) return;
    try {
      await apiFetch(`/api/lms/assignments/${id}`, { method: 'DELETE' });
      setNotice('Assignment deleted.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        eyebrow="Academic Workspace"
        title="LMS Uploads &"
        accent="Assignments."
        subtitle="Upload study materials, lecture notes, and publish assignments for students."
        viewOnly={!canUploadMaterial && !canEditMaterial && !canCreateAssign}
      />

      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
      />

      {error && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canUploadMaterial && (
          <MaterialUploadForm
            courses={courses}
            onUploaded={async () => {
              setNotice('Material uploaded and visible to students (read-only).');
              await loadAll();
            }}
            onError={setError}
          />
        )}
        {canCreateAssign && (
          <AssignmentCreateForm
            courses={courses}
            onCreated={async () => {
              setNotice('Assignment published for students.');
              await loadAll();
            }}
            onError={setError}
          />
        )}
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-white">Uploaded Materials ({materials.length})</h2>
        <MaterialList
          materials={materials}
          loading={loading}
          canEdit={canEditMaterial}
          canDelete={canDeleteMaterial}
          onEdit={(mat) => setEditingMat({ ...mat })}
          onDelete={handleDeleteMaterial}
          onError={setError}
        />
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-white">Assignments ({assignments.length})</h2>
        {assignments.length === 0 ? (
          <p className="text-xs text-slate-500">No assignments created yet.</p>
        ) : (
          <div className="space-y-2">
            {assignments.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-xs">
                <div>
                  <span className="font-bold text-white">{a.title}</span>
                  <span className="ml-2 text-slate-400">{a.course || 'General'} · Due: {a.deadline ? new Date(a.deadline).toLocaleString() : '—'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-slate-200">{a.priority}</span>
                  {canDeleteMaterial && (
                    <button onClick={() => handleDeleteAssignment(a.id)} className="text-red-400 hover:text-red-300" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <MaterialEditModal
        material={editingMat}
        onChange={setEditingMat}
        onClose={() => setEditingMat(null)}
        onSave={handleSaveMaterialEdit}
      />
    </div>
  );
};

export default InstructorCourses;
