import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import Card from '../../components/ui/Card.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { apiFetch } from '../../utils/api.js';

const CourseList = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    let active = true;
    const loadCourses = async () => {
      try {
        const data = await apiFetch('/api/lms/courses');
        if (active) {
          setCourses(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load courses.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCourses();
    const refresh = window.setInterval(loadCourses, 10000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, []);

  const categories = useMemo(() => [
    'All',
    ...new Set(courses.map((course) => course.category).filter(Boolean)),
  ], [courses]);

  const filteredCourses = courses.filter((course) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
    const matchesQuery = !query || [course.name, course.category, course.instructor]
      .some((value) => (value || '').toLowerCase().includes(query));
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        eyebrow="Academic Catalog"
        title="Course"
        accent="Catalog."
        subtitle="Courses currently registered in KLU ERP"
        viewOnly
      />

      <div className="flex flex-col gap-4 sm:flex-row">
        <label className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search course, category, or instructor"
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-red-500 dark:border-white/10 dark:bg-white/5"
          />
        </label>
        <select
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#0a0a0b]"
          aria-label="Filter by course category"
        >
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="text-sm text-slate-500">Loading course catalog...</p>
      ) : filteredCourses.length === 0 ? (
        <Card className="border-white/5 bg-white p-8 text-sm text-slate-500 dark:bg-[#0a0a0b]">
          {courses.length ? 'No courses match the current search.' : 'No courses are currently recorded in the database.'}
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => (
            <Card key={course.id} className="space-y-5 border-white/5 bg-white p-6 dark:bg-[#0a0a0b]">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600/10 text-red-600">
                  <BookOpen size={22} />
                </div>
                <div>
                  <h2 className="font-black uppercase tracking-tight">{course.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{course.category || 'Category not specified'}</p>
                </div>
              </div>
              <p className="min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {course.description || 'No description has been provided.'}
              </p>
              <div className="border-t border-slate-100 pt-4 text-sm dark:border-white/5">
                <p className="text-slate-500">Instructor: {course.instructor || 'Not assigned'}</p>
                {course.complexity && <p className="mt-1 text-slate-500">Complexity: {course.complexity}</p>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default CourseList;
