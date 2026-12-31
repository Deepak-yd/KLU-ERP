import React from 'react';
import {Link} from 'react-router-dom';
export default function AssignmentCreateForm(){return <div className="rounded-xl border border-white/10 p-5"><h3 className="font-bold">Coursework & grading</h3><p className="my-2 text-sm text-slate-400">Create section-scoped assignments, publish, review student submissions, and synchronize marks to Results.</p><Link className="inline-block rounded-xl bg-red-600 px-4 py-2 text-white" to="/portal/lms/instructor/assignments">Open assignment workspace</Link></div>}
