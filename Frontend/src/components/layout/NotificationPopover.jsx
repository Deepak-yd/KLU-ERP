import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, Smartphone, X } from 'lucide-react';
import { apiFetch } from '../../utils/api.js';

const NotificationPopover = () => {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pushStatus, setPushStatus] = useState('');
  const containerRef = useRef(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const res = await apiFetch('/api/klerp/notifications/unread-count');
      const count = Number(res?.count ?? res?.unreadCount ?? 0);
      setUnreadCount(Number.isFinite(count) ? count : 0);
    } catch {
      // Non-blocking polling failure
    }
  }, []);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/klerp/notifications');
      const list = Array.isArray(res?.notifications) ? res.notifications : [];
      setNotifications(list);
      setUnreadCount(Number(res?.unreadCount ?? list.filter((n) => !n.read).length));
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUnreadCount();
    const interval = window.setInterval(loadUnreadCount, 20000);
    return () => window.clearInterval(interval);
  }, [loadUnreadCount]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      loadInbox();
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open, loadInbox]);

  const handleMarkRead = async (id) => {
    try {
      await apiFetch(`/api/klerp/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Ignore transient error
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/api/klerp/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore transient error
    }
  };

  const handleRegisterWebPush = async () => {
    try {
      const existing = localStorage.getItem('klerp_fcm_token');
      const token = existing || `web-${(window.crypto?.randomUUID?.() || Date.now()).toString()}`;
      localStorage.setItem('klerp_fcm_token', token);
      await apiFetch('/api/klerp/notifications/fcm-token', {
        method: 'POST',
        body: JSON.stringify({ token, platform: 'web' }),
      });
      setPushStatus('Web push active');
    } catch {
      setPushStatus('Registration unavailable');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-colors"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={18} className={unreadCount > 0 ? 'text-red-400' : 'text-slate-400'} />
        <span
          className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black flex items-center justify-center border border-[#0b0b0f] tabular-nums ${
            unreadCount > 0 ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
          }`}
        >
          {unreadCount}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="KL ERP notifications"
          className="absolute right-0 top-14 z-50 w-80 sm:w-96 rounded-2xl border border-white/10 bg-slate-950/95 backdrop-blur-xl p-4 text-white shadow-2xl space-y-3"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-white">Notifications</h2>
              <p className="text-[11px] text-slate-400">{unreadCount} unread alert(s)</p>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-200"
                >
                  <CheckCheck size={12} /> Read All
                </button>
              )}
              <button
                type="button"
                onClick={loadInbox}
                aria-label="Refresh notifications"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {loading && notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Loading alerts...</p>
            ) : notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No notifications yet.</p>
            ) : (
              notifications.slice(0, 15).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => !item.read && handleMarkRead(item.id)}
                  className={`w-full text-left rounded-xl border p-3 text-xs transition-colors ${
                    item.read
                      ? 'border-white/5 bg-white/[0.02] text-slate-400'
                      : 'border-red-500/30 bg-red-500/10 text-slate-100 hover:bg-red-500/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-400">
                      {item.sourceModule || item.type || 'ERP'}
                    </span>
                    {!item.read && <span className="h-2 w-2 rounded-full bg-red-500" />}
                  </div>
                  <p className="leading-snug">{item.text}</p>
                  {item.createdAt && (
                    <p className="mt-1 font-mono text-[10px] text-slate-500">
                      {String(item.createdAt).replace('T', ' ').slice(0, 19)}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[10px]">
            <button
              type="button"
              onClick={handleRegisterWebPush}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-2.5 py-1.5 font-bold text-sky-300"
            >
              <Smartphone size={12} /> Enable Browser Push Token
            </button>
            {pushStatus && <span className="text-emerald-300 font-semibold">{pushStatus}</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPopover;
