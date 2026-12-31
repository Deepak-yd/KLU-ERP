import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, LogOut, ShieldCheck } from 'lucide-react';
import logo from '../../picture/logo.png';

const SidebarNav = ({
  activeMenu,
  role,
  packageLabel,
  isSidebarOpen,
  isHoverRevealed,
  setIsHoverRevealed,
  onLogout,
}) => {
  const [openMenu, setOpenMenu] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isRevealed = isSidebarOpen || isHoverRevealed;
  const currentFullUrl = `${location.pathname}${location.search || ''}`;

  return (
    <aside
      onMouseEnter={() => { if (window.matchMedia('(min-width: 1024px) and (hover: hover)').matches) setIsHoverRevealed(true); }}
      onMouseLeave={() => {
        if (!isSidebarOpen) setIsHoverRevealed(false);
      }}
      className={`
        portal-sidebar z-30 h-[calc(100vh-2rem)]
        glass bg-white/5 backdrop-blur-2xl border border-white/10
        rounded-[2.5rem] flex-shrink-0 transition-all duration-300 ease-out
        flex flex-col overflow-hidden shadow-2xl shadow-black/40
        ${isRevealed
          ? 'fixed left-4 top-4 w-72 md:relative md:left-0 md:top-0 translate-x-0 opacity-100'
          : 'fixed left-4 top-4 w-72 -translate-x-[120%] opacity-0 pointer-events-none md:pointer-events-auto md:relative md:left-0 md:top-0 md:translate-x-0 md:opacity-100 md:w-24'
        }
      `}
    >
      <div className="p-8 pb-4 relative">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/95 rounded-[1.25rem] flex items-center justify-center p-2 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
            <img src={logo} alt="Logo" className="w-full h-full object-contain" />
          </div>
          {isRevealed && (
            <div className="animate-in fade-in slide-in-from-left-4 duration-500">
              <h2 className="text-lg font-black text-white tracking-widest uppercase italic leading-none">
                KLU <span className="text-red-600">ERP</span>
              </h2>
              <div className="h-[2px] w-12 bg-red-600 rounded-full mt-2" />
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-8 px-4 scrollbar-hide">
        <nav className="flex flex-col gap-8">
          {activeMenu.map((group, idx) => (
            <div key={idx} className="space-y-3">
              {isRevealed && (
                <span className="px-5 text-[9px] font-black uppercase tracking-[0.35em] text-slate-500 opacity-70 italic block">
                  {group.group}
                </span>
              )}
              {!isRevealed && <div className="h-px bg-white/5 mx-4" />}
              <ul className="space-y-1.5">
                {group.items.map((item) => {
                  const hasSub = Array.isArray(item.subItems) && item.subItems.length > 0;
                  const subActive = hasSub && item.subItems.some((sub) => {
                    const subBase = sub.path.split('?')[0];
                    return currentFullUrl === sub.path || (!location.search && location.pathname === subBase);
                  });
                  const isMenuOpen = openMenu === item.label || (openMenu === null && subActive);
                  const isActive = (!hasSub && location.pathname === item.path.split('?')[0]) || subActive;
                  return (
                    <li key={item.label}>
                      {hasSub ? (
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isRevealed) navigate(item.path);
                              else setOpenMenu((prev) => (prev === item.label ? '__CLOSED__' : item.label));
                            }}
                            className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-[1.5rem] transition-all duration-300 relative group
                              ${!isRevealed ? 'justify-center px-0 mx-1' : ''}
                              ${isActive ? 'bg-red-600 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                          >
                            <item.icon size={19} />
                            {isRevealed && <span className="text-[10px] font-black uppercase tracking-[0.18em] whitespace-nowrap truncate">{item.label}</span>}
                            {isRevealed && <ChevronRight size={14} className={`ml-auto flex-shrink-0 transition-transform ${isMenuOpen ? 'rotate-90' : ''}`} />}
                          </button>
                          {isRevealed && isMenuOpen && (
                            <ul className="mt-1.5 ml-4 pl-3 border-l border-white/10 space-y-1">
                              {item.subItems.map((sub, subIdx) => {
                                const subBase = sub.path.split('?')[0];
                                const hasExactSiblingMatch = item.subItems.some((s) => currentFullUrl === s.path);
                                const isSubActive = hasExactSiblingMatch
                                  ? currentFullUrl === sub.path
                                  : (subIdx === 0 && location.pathname === subBase);
                                return (
                                  <li key={`${sub.label}-${sub.path}`}>
                                    <Link
                                      to={sub.path}
                                      onClick={() => setIsHoverRevealed(false)}
                                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-bold transition-colors ${
                                        isSubActive
                                          ? 'bg-red-600/20 text-red-400'
                                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                      }`}
                                    >
                                      <span className="text-red-400">»</span>
                                      <span className="truncate">{sub.label}</span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      ) : (
                        <Link
                          to={item.path}
                          onClick={() => setIsHoverRevealed(false)}
                          className={`flex items-center gap-4 px-5 py-3.5 rounded-[1.5rem] transition-all duration-300 relative group
                            ${!isRevealed ? 'justify-center px-0 mx-1' : ''}
                            ${isActive ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white hover:translate-x-1'}`}
                        >
                          {isActive && (
                            <motion.div
                              layoutId="activeNavPill"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              className="absolute inset-0 rounded-[1.5rem] liquid-crimson-pill -z-10"
                            />
                          )}
                          <item.icon size={19} />
                          {isRevealed && (
                            <span className="text-[10px] font-black uppercase tracking-[0.18em] whitespace-nowrap">
                              {item.label}
                            </span>
                          )}
                          {!isRevealed && (
                            <div className="absolute left-full ml-4 px-3 py-2 bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 whitespace-nowrap">
                              {item.label}
                            </div>
                          )}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 bg-white/[0.02] border-t border-white/5 space-y-2">
        {isRevealed && (
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-300 truncate">
            <div className="flex items-center gap-1.5 text-white">
              <ShieldCheck size={12} className="text-red-500" />
              <span>{role}</span>
            </div>
            <div className="text-[9px] text-slate-400 mt-0.5 truncate">{packageLabel}</div>
          </div>
        )}
        <button
          onClick={onLogout}
          className={`flex items-center gap-4 px-5 py-4 w-full rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.3em] transition-all duration-300 hover:bg-red-600 group text-slate-400 hover:text-white ${!isRevealed ? 'justify-center' : ''}`}
        >
          <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
          {isRevealed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default SidebarNav;
