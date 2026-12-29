import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Menu, Moon, Palette, Search, Sun, X } from 'lucide-react';
import { ACCENT_OPTIONS, useTheme } from '../../context/ThemeContext.jsx';
import { useRbac } from '../../context/RbacContext.jsx';
import { apiFetch } from '../../utils/api.js';
import NotificationPopover from './NotificationPopover.jsx';

const TopHeader = ({
  user,
  activeMenu,
  scopeBadge,
  suspended = false,
  lockedPeriods,
  isSidebarOpen,
  onToggleSidebar,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [menuSearchHits, setMenuSearchHits] = useState([]);
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const { isDarkMode, setIsDarkMode, accentColor, setAccentColor } = useTheme();
  const { can } = useRbac();

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setMenuSearchHits([]);
      return undefined;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch(`/api/klerp/menu-search?q=${encodeURIComponent(trimmed)}`);
        if (!active || !Array.isArray(res)) return;
        const allowed = res.filter(
          (item) => !item.moduleCode || can({ module: item.moduleCode, action: 'VIEW' })
        );
        setMenuSearchHits(allowed.slice(0, 10));
      } catch {
        if (active) setMenuSearchHits([]);
      }
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, can]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="portal-header relative flex-shrink-0 border-b border-white/10 bg-white/[0.03] h-20 md:h-24 flex items-center justify-between md:justify-end px-4 md:px-10 z-20">
      <button
        onClick={onToggleSidebar}
        className="md:hidden p-3.5 bg-white/5 hover:bg-red-600 rounded-2xl border border-white/10"
        aria-label="Toggle sidebar"
      >
        {isSidebarOpen ? <X size={20} className="text-white" /> : <Menu size={20} className="text-white" />}
      </button>

      <div className="flex items-center gap-4 md:gap-6">
        <div className="hidden xl:flex items-center gap-2">
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300">
            {scopeBadge}
          </span>
          {suspended && (
            <span className="rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-red-300">
              SUSPENDED • VIEW ONLY
            </span>
          )}
          {lockedPeriods.length > 0 && (
            <span className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
              PERIOD LOCKED ({lockedPeriods.length})
            </span>
          )}
        </div>

        <div className="relative hidden lg:flex items-center gap-3 px-5 py-2.5 bg-white/5 border border-white/10 rounded-2xl text-slate-500">
          <Search size={16} />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SEARCH MODULES..."
            className="bg-transparent border-none outline-none text-[9px] font-black tracking-[0.25em] w-40 placeholder:text-slate-600 text-white"
          />
          <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">⌘K</span>
          <AnimatePresence>
            {searchQuery.trim() && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                className="absolute left-0 top-12 w-72 rounded-2xl border border-white/10 bg-[#0b0b0f]/95 backdrop-blur-xl p-2 shadow-2xl z-50 max-h-64 overflow-y-auto"
              >
                {(() => {
                  const localMatches = activeMenu
                    .flatMap((g) => g.items)
                    .filter((i) => i.label.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((i) => ({ label: i.label, path: i.path, sectionLabel: 'Portal' }));
                  const remoteMatches = menuSearchHits.map((m) => ({
                    label: m.label,
                    path: m.nexusPath,
                    sectionLabel: m.sectionLabel,
                  }));
                  const combined = [...localMatches, ...remoteMatches];
                  const seen = new Set();
                  return combined.filter((item) => {
                    const key = `${item.label}|${item.path}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                  }).slice(0, 12).map((item) => (
                    <button
                      key={`${item.label}-${item.path}`}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigate(item.path);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{item.label}</span>
                      <span className="text-[9px] uppercase tracking-wider text-slate-400">{item.sectionLabel}</span>
                    </button>
                  ));
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsAppearanceOpen((open) => !open)}
              aria-label="Appearance settings"
              className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all"
            >
              <Palette size={18} className="text-slate-400" />
            </button>
            <AnimatePresence>
              {isAppearanceOpen && (
                <motion.div
                  role="dialog"
                  aria-label="Appearance settings"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  className="absolute right-0 top-14 z-50 w-72 rounded-2xl border border-white/10 bg-slate-950/95 backdrop-blur-xl p-5 text-white shadow-2xl"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-black uppercase tracking-widest">Appearance</h2>
                    <button type="button" onClick={() => setIsAppearanceOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white">
                      <X size={16} />
                    </button>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsDarkMode(false)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${!isDarkMode ? 'border-primary bg-primary/15 text-white' : 'border-white/10 bg-white/5 text-slate-400'}`}
                    >
                      <Sun size={15} /> Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDarkMode(true)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${isDarkMode ? 'border-primary bg-primary/15 text-white' : 'border-white/10 bg-white/5 text-slate-400'}`}
                    >
                      <Moon size={15} /> Dark
                    </button>
                  </div>
                  <p className="mt-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Accent color</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    {ACCENT_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setAccentColor(option.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/20"
                        style={{ backgroundColor: option.color }}
                      >
                        {accentColor === option.id && <Check size={15} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <NotificationPopover />
          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-white leading-none">{user.name || user.username}</p>
            <p className="text-[10px] text-slate-400 mt-1">{user.username}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
