import React from 'react';
import { AlertTriangle, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card.jsx';

const ModuleExplorer = () => {
  const navigate = useNavigate();
  return (
    <div className="space-y-8 pb-12">
      <button
        onClick={() => navigate('/portal/lms/student/courses')}
        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 transition-colors hover:text-red-600"
      >
        <BookOpen size={16} /> Back to courses
      </button>
      <Card className="flex items-start gap-4 border-amber-500/20 bg-white p-8 dark:bg-[#0a0a0b]">
        <AlertTriangle className="mt-1 shrink-0 text-amber-500" size={22} />
        <div className="space-y-3">
          <h1 className="text-xl font-black uppercase tracking-tight">Learning module content is not available</h1>
          <p className="text-sm leading-6 text-slate-500">
            No lesson or quiz content is stored by the backend yet. The sample lessons and quiz answers
            have been removed rather than shown as institutional course material.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default ModuleExplorer;
