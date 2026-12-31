import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import {routeAllowed} from '../../utils/routeAccess.js';
import Card from '../ui/Card.jsx';
import { MODULE_METADATA, resolveModuleDestination } from '../../utils/moduleRoutes.js';

const DashboardQuickActions = ({ rbac }) => {
  const role = rbac?.role;
  const permissions = rbac?.permissions || {};
  const allowedModules = (rbac?.allowedModules || []).filter(
    (m) => m !== 'ANALYTICS' && !(role === 'STUDENT' && m === 'STUDENT_RECORDS') && routeAllowed(resolveModuleDestination(m,{role,permissions}).path,rbac)
  );

  return (
    <Card className="border-white/10 bg-white/[0.03] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white">
            <LayoutGrid size={16} className="text-red-500" aria-hidden="true" />
            Package Modules ({allowedModules.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Jump directly to every tool enabled in your {rbac?.packageName || 'access package'}.
          </p>
        </div>
        <Link to="/portal/profile?tab=package" className="text-xs font-bold text-red-400 hover:underline">
          View Permission Matrix
        </Link>
      </div>

      {allowedModules.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">No modules assigned to your package yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {allowedModules.map((moduleKey) => {
            const meta = MODULE_METADATA[moduleKey] || { category: 'Module' };
            const dest = resolveModuleDestination(moduleKey, { role, permissions });
            return (
              <Link
                key={moduleKey}
                to={dest.path}
                className="group rounded-xl border border-white/10 bg-white/[0.02] hover:border-red-500/40 hover:bg-white/[0.06] p-3.5 flex items-center justify-between gap-3 transition-all"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-red-400">{meta.category}</p>
                  <p className="mt-0.5 text-xs font-bold text-white truncate">{dest.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate">{dest.mode}</p>
                </div>
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 group-hover:bg-red-600 group-hover:text-white group-hover:border-red-600 transition-colors">
                  <ArrowUpRight size={14} aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default DashboardQuickActions;
