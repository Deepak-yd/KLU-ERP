import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { apiFetch } from '../utils/api';

const MUTATION_ACTIONS = new Set(['CREATE', 'EDIT', 'UPLOAD', 'DELETE', 'APPROVE']);

const RbacContext = createContext({
  rbac: null,
  loading: false,
  error: null,
  refreshRbac: async () => {},
  clearRbac: () => {},
  can: () => false,
  canAny: () => false,
  isPeriodLocked: () => false,
  isAdmin: false,
  role: null,
  packageName: null,
  packageCode: null,
  hasCustomOverrides: false,
  suspended: false,
  suspensionReason: null,
  suspendedUntil: null,
  dataScope: 'SELF',
  departmentId: null,
  allowedModules: [],
  lockedPeriods: [],
});

export const RbacProvider = ({ children }) => {
  const [rbac, setRbac] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,setError]=useState(null);

  const clearRbac = useCallback(() => {
    setRbac(null);
    setError(null);
  }, []);

  const refreshRbac = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setRbac(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const profile = await apiFetch('/api/rbac/me');
      setRbac(profile);
    } catch(err) {
      setRbac(null);
      setError(err?.message||"Unable to load your authorized access.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRbac();
  }, [refreshRbac]);

  const isPeriodLocked = (module) => {
    if (!module || !rbac?.lockedPeriods) return false;
    return rbac.lockedPeriods.some((p) => p.module === module);
  };

  const can = ({ module, action } = {}) => {
    if (!rbac) return false;
    if (module && action) {
      const modPerms = rbac.permissions?.[module]?.actions || [];
      return modPerms.includes(action);
    }
    if (module) {
      const modPerms = rbac.permissions?.[module]?.actions || [];
      return modPerms.length > 0;
    }
    return true;
  };

  const canAny = (module, actions = []) => {
    if (!rbac || !module) return false;
    const modPerms = rbac.permissions?.[module]?.actions || [];
    return actions.some((a) => modPerms.includes(a));
  };

  return (
    <RbacContext.Provider
      value={{
        rbac,
        loading,
        error,
        refreshRbac,
        clearRbac,
        can,
        canAny,
        isPeriodLocked,
        isAdmin: rbac?.role === 'ADMIN',
        role: rbac?.role || null,
        packageName: rbac?.packageName || null,
        packageCode: rbac?.packageCode || null,
        hasCustomOverrides: Boolean(rbac?.hasCustomOverrides),
        suspended: Boolean(rbac?.suspended),
        suspensionReason: rbac?.suspensionReason || null,
        suspendedUntil: rbac?.suspendedUntil || null,
        dataScope: rbac?.dataScope || 'SELF',
        departmentId: rbac?.departmentId || rbac?.department || null,
        allowedModules: rbac?.allowedModules || [],
        lockedPeriods: rbac?.lockedPeriods || [],
      }}
    >
      {children}
    </RbacContext.Provider>
  );
};

export const useRbac = () => useContext(RbacContext);

export const Can = ({
  module,
  action,
  periodLockedReason = '',
  fallback = null,
  children,
}) => {
  const { can, isPeriodLocked } = useRbac();
  if (!can({ module, action })) {
    return fallback;
  }

  const autoPeriodLock = action && MUTATION_ACTIONS.has(action) && isPeriodLocked(module);
  const lockReason =
    periodLockedReason ||
    (autoPeriodLock ? `${module} is currently locked by PeriodLock.` : '');

  if (lockReason) {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        title={lockReason}
        aria-disabled="true"
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300 cursor-not-allowed select-none"
      >
        <Lock size={12} />
        Period Locked
      </motion.span>
    );
  }

  return children;
};
