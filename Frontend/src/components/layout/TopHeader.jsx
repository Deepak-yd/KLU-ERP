import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, Menu, MessageSquare, Moon, Palette, Search, Sun, X } from 'lucide-react';
import { ACCENT_OPTIONS, useTheme } from '../../context/ThemeContext.jsx';
import NotificationPopover from './NotificationPopover.jsx';
import logo from '../../picture/logo.png';
import { activeNavigationDestination, navigationDestinationKey } from '../../utils/routeAccess.js';

const TopHeader = ({
  user,
  activeMenu,
  scopeBadge,
  suspended = false,
  lockedPeriods = [],
  isSidebarOpen,
  onToggleSidebar,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const searchInputRef = useRef(null);
  const searchRef = useRef(null);
  const appearanceRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode, setIsDarkMode, accentColor, setAccentColor } = useTheme();

  const links = useMemo(() => {
    const seen = new Set();
    return activeMenu.flatMap(g => g.items.flatMap(i =>
      (i.subItems?.length ? i.subItems : [i]).map(item => ({ ...item, sectionLabel: g.group }))
    )).filter(item => {
      const key = navigationDestinationKey(item.path);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [activeMenu]);
  const destination = activeNavigationDestination(activeMenu, location.pathname + location.search);
  const current = links.find(item => navigationDestinationKey(item.path) === destination);
  const canMessage = links.some(item => item.path === '/portal/messages');
  const results = links.filter(item => (
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
    item.sectionLabel.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )).slice(0, 12);
  const displayName = user.name || user.username || 'User';
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join('') || 'U';
  const role = scopeBadge?.split(' • ')[0] || user.role || '';
  const openSearch = () => { setSearchOpen(true); setIsAppearanceOpen(false); };
  const closeSearch = () => { setSearchOpen(false); setSearchQuery(''); };
  const goTo = (path) => { closeSearch(); navigate(path); };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setIsAppearanceOpen(false);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
        setIsAppearanceOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  useEffect(() => { if (searchOpen) searchInputRef.current?.focus(); }, [searchOpen]);
  useEffect(() => {
    const dismiss = (e) => {
      if (!searchRef.current?.contains(e.target)) { setSearchOpen(false); setSearchQuery(''); }
      if (!appearanceRef.current?.contains(e.target)) setIsAppearanceOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);
  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setIsAppearanceOpen(false);
  }, [location.pathname, location.search]);

  return (
    <header className="portal-header erp-glass-header relative z-20 flex-shrink-0">
      <div className="erp-header-bar">
        <div className="erp-header-context">
          <button type="button" onClick={onToggleSidebar} className="erp-header-icon" aria-label="Toggle sidebar" aria-expanded={isSidebarOpen}>
            {isSidebarOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <img src={logo} onError={e=>{if(!e.currentTarget.src.endsWith('/logo.png'))e.currentTarget.src='/logo.png';}} alt="KL University logo" className="erp-header-logo" />
          <div className="erp-header-context-copy">
            <p className="erp-header-section"><span>{current?.sectionLabel || 'ERP'}</span><ChevronRight size={12}/><span title={role}>{role}</span></p>
            <p className="erp-header-title" title={current?.label || 'Workspace'}>{current?.label || 'Workspace'}</p>
            <p className="erp-header-scope" title={scopeBadge}>{scopeBadge}</p>
          </div>
        </div>

        <div className="erp-header-search" ref={searchRef} data-open={searchOpen}>
          <button type="button" className="erp-header-icon erp-header-search-trigger" aria-label="Search modules" aria-expanded={searchOpen} onClick={openSearch}><Search size={19}/></button>
          <div className="erp-header-search-content">
            <form role="search" className="erp-header-search-field" onSubmit={e=>{e.preventDefault();if (searchQuery.trim()&&results[0]) goTo(results[0].path);}}>
              <Search size={17} aria-hidden="true" />
              <input ref={searchInputRef} type="search" aria-label="Search modules" value={searchQuery} onChange={e=>{setSearchQuery(e.target.value);setSearchOpen(true);}} onFocus={openSearch} placeholder="Search modules…" autoComplete="off"/>
              <kbd className="erp-header-key">Ctrl K</kbd>
              <button type="button" aria-label="Close search" className="erp-header-search-close" onClick={closeSearch}><X size={16}/></button>
            </form>
            {searchOpen && (
              <div className="erp-header-search-results" aria-label="Module search results">
                <p className="erp-header-results-caption">{searchQuery.trim() ? 'Search results' : 'Available modules'}</p>
                {results.length ? results.map(item => (
                  <button key={navigationDestinationKey(item.path)} type="button" onClick={()=>goTo(item.path)} className="erp-header-result">
                    <span>{item.label}</span><small>{item.sectionLabel}</small>
                  </button>
                )) : <p className="erp-header-empty">No matching modules.</p>}
              </div>
            )}
          </div>
        </div>

        <div className="erp-header-actions">
          <div className="erp-header-action-group">
            <div ref={appearanceRef} className="erp-appearance-wrap relative">
              <button type="button" onClick={()=>{setIsAppearanceOpen(open=>!open);closeSearch();}} aria-label="Appearance settings" aria-expanded={isAppearanceOpen} className="erp-header-icon">
                <Palette size={19} />
              </button>
              <AnimatePresence>
                {isAppearanceOpen && (
                  <motion.div role="dialog" aria-label="Appearance settings" initial={{opacity:0,y:-6,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-6,scale:.98}} className="erp-appearance-dialog absolute right-0 top-14 z-50 w-72 rounded-2xl border border-white/10 bg-slate-950/95 backdrop-blur-xl p-5 text-white shadow-2xl">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">Appearance</h2>
                      <button type="button" aria-label="Close appearance settings" onClick={()=>setIsAppearanceOpen(false)} className="rounded-lg p-1 text-slate-400 hover:text-white"><X size={16}/></button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button type="button" aria-pressed={!isDarkMode} onClick={()=>setIsDarkMode(false)} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${!isDarkMode?'border-primary bg-primary/15 text-white':'border-white/10 bg-white/5 text-slate-400'}`}><Sun size={15}/> Light</button>
                      <button type="button" aria-pressed={isDarkMode} onClick={()=>setIsDarkMode(true)} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${isDarkMode?'border-primary bg-primary/15 text-white':'border-white/10 bg-white/5 text-slate-400'}`}><Moon size={15}/> Dark</button>
                    </div>
                    <p className="mt-5 text-[11px] font-semibold text-slate-400">Accent color</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      {ACCENT_OPTIONS.map(option=>(
                        <button key={option.id} type="button" aria-label={option.label} aria-pressed={accentColor===option.id} onClick={()=>setAccentColor(option.id)} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/20" style={{backgroundColor:option.color}}>
                          {accentColor===option.id&&<Check size={15} style={{color:'white'}}/>}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {canMessage && <button type="button" aria-label="Open Messages" title="Messages" aria-current={location.pathname==='/portal/messages'?'page':undefined} onClick={()=>navigate('/portal/messages')} className="erp-header-icon erp-header-message"><MessageSquare size={19}/></button>}
            <NotificationPopover />
          </div>
          <div className="erp-header-identity" title={displayName+' · '+user.username}>
            <span className="erp-header-avatar" aria-hidden="true">{initials}</span>
            <div className="erp-header-identity-copy"><p>{displayName}</p><span>{user.username}</span></div>
          </div>
        </div>
      </div>
      {(suspended || lockedPeriods.length > 0) && <div className="erp-header-status">
        {suspended && <span className="text-red-300">Suspended · View only</span>}
        {lockedPeriods.length > 0 && <span className="text-amber-300">Period locked ({lockedPeriods.length})</span>}
      </div>}
    </header>
  );
};

export default TopHeader;
