import RecordDetails from '../../components/ui/RecordDetails.jsx';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ChevronRight, Search } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import AcademicTermFilter from '../../components/academic/AcademicTermFilter.jsx';
import { apiFetch } from '../../utils/api.js';
import { useRbac } from '../../context/RbacContext.jsx';
import { buildTermLabel } from '../../utils/academicTerm.js';

const courseDetails = course => [
  {label:'Course code',value:course.courseCode || `CRS-${course.id}`},{label:'Course name',value:course.name},{label:'Category',value:course.category},{label:'Credits',value:course.credits || 3},{label:'Semester',value:course.semester},{label:'Instructor',value:course.instructor},{label:'Registration status',value:course.status || course.registrationStatus},{label:'Slot',value:course.slotCode},{label:'Days',value:course.dayPattern},{label:'Time',value:course.timeFrame},{label:'Room',value:course.room},{label:'Description',value:course.description}
];

const CourseList = () => {
  const { rbac,can,suspended } = useRbac();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = rbac?.role || user.role || 'STUDENT';
  const isStudent = role === 'STUDENT';

  const [academicYear, setAcademicYear] = useState('All Years');
  const [semesterTerm, setSemesterTerm] = useState('All Semesters');
  const [courses, setCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [newCourse,setNewCourse]=useState({name:'',category:'',complexity:'Core',description:''});
  const [savingCourse,setSavingCourse]=useState(false);
  const [courseNotice,setCourseNotice]=useState('');
  const createAllowed=role==='FACULTY'&&!suspended&&can({module:'CURRICULUM',action:'CREATE'});
  useEffect(()=>setNewCourse(v=>({...v,category:rbac?.departmentId||user.department||v.category})),[rbac?.departmentId,user.department]);
  const createCourse=async e=>{
    e.preventDefault();setSavingCourse(true);setError('');setCourseNotice('');
    try{
      const result=await apiFetch('/api/lms/courses',{method:'POST',body:JSON.stringify({...newCourse,category:user.department||newCourse.category})});
      setCourseNotice('Course '+result.courseCode+' created. Academic coordinator publication is required before registration.');
      setNewCourse(v=>({...v,name:'',description:''}));await loadCourses();
    }catch(err){setError(err.message||'Unable to create course.')}finally{setSavingCourse(false)}
  };

  const loadCourses = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        academicYear,
        semester: semesterTerm,
      });
      const qs = `?${params.toString()}`;
      const [catalogData, studentCoursesData] = await Promise.all([
        apiFetch(`/api/lms/courses${qs}`),
        isStudent && user.username
          ? apiFetch(`/api/lms/my-courses/${encodeURIComponent(user.username)}${qs}`).catch(() => [])
          : Promise.resolve([]),
      ]);
      setCourses(Array.isArray(catalogData) ? catalogData : []);
      setMyCourses(Array.isArray(studentCoursesData) ? studentCoursesData : []);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load courses.');
    } finally {
      setLoading(false);
    }
  }, [academicYear, semesterTerm, isStudent, user.username]);

  useEffect(() => {
    loadCourses();
    const refresh = window.setInterval(loadCourses, 15000);
    return () => window.clearInterval(refresh);
  }, [loadCourses]);

  const categories = useMemo(() => [
    'All',
    ...new Set(courses.map((course) => course.category).filter(Boolean)),
  ], [courses]);

  const matchesSearchAndCategory = (course) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
    const matchesQuery = !query || [
      course.courseCode,
      course.name,
      course.category,
      course.instructor,
      course.semester,
    ].some((value) => (value || '').toLowerCase().includes(query));
    return matchesCategory && matchesQuery;
  };

  const filteredCourses = courses.filter(matchesSearchAndCategory);
  const filteredMyCourses = myCourses.filter(matchesSearchAndCategory);
  const termLabel = buildTermLabel(academicYear, semesterTerm);

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        eyebrow="Academic Catalog"
        title="Courses &"
        accent="Subjects."
        subtitle={
          isStudent
            ? `Your saved registered courses and university course catalog · ${termLabel}`
            : `Courses and subjects synchronized across KLU ERP · ${termLabel}`
        }
        viewOnly={!createAllowed}
      />

      {createAllowed&&<Card className="border-white/10 p-5 space-y-3"><h2 className="font-bold">Create course</h2>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={createCourse}>
          <label className="text-xs">Course title<input required value={newCourse.name} onChange={e=>setNewCourse(v=>({...v,name:e.target.value}))} className="block w-full mt-1 bg-black/30 border border-white/10 rounded-lg p-3"/></label>
          <label className="text-xs">Department<input required value={user.department||newCourse.category} onChange={e=>setNewCourse(v=>({...v,category:e.target.value}))} readOnly={!!user.department} className="block w-full mt-1 bg-black/30 border border-white/10 rounded-lg p-3"/></label>
          <label className="text-xs">Course level<select value={newCourse.complexity} onChange={e=>setNewCourse(v=>({...v,complexity:e.target.value}))} className="block w-full mt-1 bg-black/30 border border-white/10 rounded-lg p-3"><option>Core</option><option>Elective</option><option>Advanced</option></select></label>
          <label className="text-xs md:col-span-2">Description<textarea required rows={3} value={newCourse.description} onChange={e=>setNewCourse(v=>({...v,description:e.target.value}))} className="block w-full mt-1 bg-black/30 border border-white/10 rounded-lg p-3"/></label>
          <button disabled={savingCourse} type="submit" className="bg-red-600 disabled:opacity-50 rounded-xl px-4 py-3 text-sm font-bold">{savingCourse?'Saving…':'Create course'}</button>
        </form>{courseNotice&&<p role="status" className="text-emerald-400 text-sm">{courseNotice}</p>}</Card>}
      <AcademicTermFilter
        academicYear={academicYear}
        semesterTerm={semesterTerm}
        onChangeAcademicYear={setAcademicYear}
        onChangeSemesterTerm={setSemesterTerm}
        extraControls={
          <>
            <label className="relative flex-1 min-w-[220px]">
              <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Search Courses &amp; Codes
              </span>
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Code, title, semester, instructor..."
                  className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-10 pr-3.5 text-xs font-semibold text-white outline-none focus:border-red-500"
                />
              </div>
            </label>
            <label className="block w-full sm:w-52">
              <span className="mb-1.5 block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Department / Category
              </span>
              <select
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-red-500"
                aria-label="Filter by course category"
              >
                {categories.map((category) => (
                  <option key={category} value={category} className="bg-[#101015]">
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      />

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading courses &amp; subjects...</p>
      ) : (
        <>
          {isStudent && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                  <span>My Saved Registered Courses &amp; Subjects ({filteredMyCourses.length})</span>
                </h2>
                <span className="text-xs font-semibold text-slate-400">{termLabel}</span>
              </div>

              {filteredMyCourses.length === 0 ? (
                <Card className="border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
                  No saved course registrations match {termLabel}. Once you save courses in Academic Registration, they appear here automatically.
                </Card>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredMyCourses.map((course) => (
                    <Card key={`${course.id}-${course.courseCode}-${course.semester || 'gen'}`} className="space-y-4 border-emerald-500/25 bg-emerald-500/[0.04] p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <BookOpen size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-black text-emerald-300">
                              {course.courseCode || `CRS-${course.id}`}
                            </p>
                            <h3 className="font-black uppercase tracking-tight text-white truncate">
                              {course.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {course.semester || 'Active Enrollment'} · {course.credits || 3} Credits
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                          {course.status || 'SAVED'}
                        </span>
                      </div>

                      <div className="border-t border-white/10 pt-3 text-xs space-y-1 text-slate-300">
                        <p>Faculty: {course.instructor || 'Not assigned'}</p>
                        {course.slotCode && (
                          <p>
                            Schedule: Slot <span className="font-mono font-bold text-sky-300">{course.slotCode}</span> · {course.dayPattern} {course.timeFrame}
                          </p>
                        )}
                        {course.room && <p>Room: {course.room}</p>}
                      </div>

                      <RecordDetails title={course.name} fields={courseDetails(course)} />
                      <Link
                        to={`/portal/lms/player/${course.id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-red-600 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white transition-colors"
                      >
                        Open Course Materials <ChevronRight size={14} />
                      </Link>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              University Course &amp; Subject Catalog ({filteredCourses.length})
            </h2>
            {filteredCourses.length === 0 ? (
              <Card className="border-white/10 bg-white/[0.03] p-8 text-sm text-slate-400">
                {courses.length ? 'No courses match the current filter.' : 'No courses are currently recorded in the database.'}
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {filteredCourses.map((course) => (
                  <Card key={`${course.id}-${course.courseCode || ''}`} className="space-y-4 border-white/10 bg-white/[0.03] p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600/15 text-red-400">
                          <BookOpen size={20} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-black text-red-400">
                            {course.courseCode || `CRS-${course.id}`}
                          </p>
                          <h3 className="font-black uppercase tracking-tight text-white">{course.name}</h3>
                          <p className="mt-1 text-xs text-slate-400">
                            {course.category || 'Core'} · {course.credits || 3} Credits
                            {course.semester ? ` · ${course.semester}` : ''}
                          </p>
                        </div>
                      </div>
                      {course.registeredByCurrentStudent && (
                        <span className="shrink-0 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                          {course.registrationStatus || 'Saved'}
                        </span>
                      )}
                    </div>
                    <p className="min-h-10 text-xs leading-5 text-slate-300">
                      {course.description || 'Synchronized KLU ERP subject & course record.'}
                    </p>
                    <div className="border-t border-white/10 pt-3 text-xs text-slate-400 space-y-1">
                      <p>Instructor: <span className="text-slate-200">{course.instructor || 'Not assigned'}</span></p>
                      {course.slotCode && (
                        <p>
                          Slot {course.slotCode} · {course.dayPattern || ''} {course.timeFrame || ''} {course.room ? `(${course.room})` : ''}
                        </p>
                      )}
                    </div>
                    <RecordDetails title={course.name} fields={courseDetails(course)} />
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default CourseList;
