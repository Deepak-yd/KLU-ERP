import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Lock, Package, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import {routeAllowed} from '../../utils/routeAccess.js';
import Card from '../ui/Card.jsx';
import { MODULE_METADATA, resolveModuleDestination } from '../../utils/moduleRoutes.js';

const ProfilePackageAccessSection = ({ profile, rbac, isAdmin }) => {
  const allowedModules = rbac?.allowedModules || [];
  const permissions = rbac?.permissions || {};
  const lockedPeriods = rbac?.lockedPeriods || [];
  const dutyTags = rbac?.dutyTags || [];

  return (
    <div
      role="tabpanel"
      id="profile-panel-package"
      aria-labelledby="profile-tab-package"
      className="space-y-6"
    >
      <Card className="border-white/10 bg-white/[0.03] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-600/15 text-red-400">
              <Package size={20} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black uppercase tracking-tight text-white">
                  {profile.packageName || rbac?.packageName || `${profile.role} Package`}
                </h3>
                {(profile.packageCode || rbac?.packageCode) && (
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                    {profile.packageCode || rbac?.packageCode}
                  </span>
                )}
                {(profile.hasCustomOverrides || rbac?.hasCustomOverrides) && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    <SlidersHorizontal size={11} aria-hidden="true" /> Custom User Overrides
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {profile.packageDescription || 'Your assigned package defines every module and action visible in your sidebar and portal.'}
              </p>
            </div>
          </div>

          {isAdmin && (
            <Link
              to="/portal/admin/rbac"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-white transition-colors"
            >
              <span>Configure Packages</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Assigned Modules</p>
            <p className="mt-1 text-xl font-black text-white tabular-nums">{allowedModules.length}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Visibility Scope</p>
            <p className="mt-1 text-xl font-black text-white">{profile.dataScope || rbac?.dataScope || 'SELF'}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Active Duty Tags</p>
            <p className="mt-1 text-sm font-bold text-white">
              {dutyTags.length > 0 ? dutyTags.map((t) => t.tagType).join(', ') : 'Standard Package Scope'}
            </p>
          </div>
        </div>

        {lockedPeriods.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-300 flex items-center gap-2">
            <Lock size={14} aria-hidden="true" />
            <span>
              Locked Periods Active: {lockedPeriods.map((p) => `${p.module} (${p.periodKey})`).join(', ')}
            </span>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {allowedModules.map((moduleKey) => {
          const meta = MODULE_METADATA[moduleKey] || { label: moduleKey, category: 'Module', description: '' };
          const modPerm = permissions[moduleKey] || { actions: [], scope: 'SELF' };
          const dest = resolveModuleDestination(moduleKey, { role: profile.role, permissions });
          const actions = modPerm.actions || [];

          return (
            <Card key={moduleKey} className="border-white/10 bg-white/[0.03] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-red-400">{meta.category}</p>
                    <h4 className="mt-0.5 text-sm font-black text-white">{dest.label}</h4>
                  </div>
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    {modPerm.scope || 'SELF'}
                  </span>
                </div>

                {meta.description && (
                  <p className="text-xs text-slate-400 leading-relaxed">{meta.description}</p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {actions.map((action) => (
                    <span
                      key={action}
                      className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300"
                    >
                      {action}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <ShieldCheck size={13} className="text-red-400" aria-hidden="true" />
                  {dest.mode}
                </span>
                {routeAllowed(dest.path,rbac) ? <Link
                  to={dest.path}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 hover:bg-red-600 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-white transition-colors"
                >
                  <span>Open</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link> : <span className="text-xs text-slate-500">No dedicated page</span>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ProfilePackageAccessSection;
