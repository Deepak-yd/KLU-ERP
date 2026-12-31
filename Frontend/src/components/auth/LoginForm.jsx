import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { User, Lock, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import API_BASE_URL from '../../config';
import { useRbac } from '../../context/RbacContext.jsx';

const FlutterButterflyMark = ({ reduce }) => (
  <motion.svg
    viewBox="0 0 36 28"
    className="w-6 h-5 text-primary shrink-0"
    aria-hidden="true"
    animate={reduce ? {} : { y: [0, -3, 0] }}
    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
  >
    <g className="login-wing-left">
      <path
        d="M17 14C12 6 3 4 2 11c-.5 4 4 7 9 6-3 2-5 6-1 8 4 2 7-3 7-11Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
    </g>
    <g className="login-wing-right">
      <path
        d="M19 14c5-8 14-10 15-3 .5 4-4 7-9 6 3 2 5 6 1 8-4 2-7-3-7-11Z"
        fill="currentColor"
        fillOpacity="0.65"
      />
    </g>
    <rect x="17" y="7" width="2" height="14" rx="1" fill="currentColor" />
  </motion.svg>
);

const springItem = (reduce, delay = 0) =>
  reduce
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 250, damping: 22, delay },
      };

const LoginForm = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { refreshRbac } = useRbac();
  const reduce = useReducedMotion();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const text = await response.text();
      const data = text ? JSON.parse(text) : {};

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      await refreshRbac();

      navigate('/portal/overview');
    } catch (err) {
      if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setError('Unable to connect to the ERP. Please try again.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 210, damping: 22 }}
      className="login-card-polish glass p-6 sm:p-10 lg:p-20 rounded-[2rem] sm:rounded-[3rem] border-primary/10 shadow-2xl relative overflow-hidden group"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:bg-primary/20 transition-all duration-700" />
      <div className="login-float-orb w-24 h-24 bg-primary/5 -bottom-8 -left-8 pointer-events-none" />

      <div className="relative z-10 space-y-6 sm:space-y-8">
        <motion.div {...springItem(reduce, 0.05)} className="space-y-2 sm:space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-primary" size={20} />
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.19em] text-slate-400">
                Secure access
              </span>
            </div>
            <FlutterButterflyMark reduce={reduce} />
          </div>
          <h2 className="text-3xl sm:text-4xl font-display font-black uppercase italic tracking-tighter text-slate-900 dark:text-white">
            Sign <span className="text-primary italic">In.</span>
          </h2>
          <p className="text-xs text-slate-500">
            Use your institutional ID and password.
          </p>
        </motion.div>

        <form onSubmit={handleLogin} className="space-y-4 sm:space-y-6">
          <AnimatePresence>
            {error && (
              <motion.div
                role="alert"
                initial={reduce ? false : { opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="bg-red-600/10 border border-red-600/20 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-red-600 text-center"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div {...springItem(reduce, 0.12)} className="space-y-2">
            <label htmlFor="login-username" className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-4">
              Username / Institutional ID
            </label>
            <motion.div
              animate={reduce ? {} : { y: focusedField === 'username' ? -2 : 0 }}
              transition={{ type: 'spring', stiffness: 350, damping: 24 }}
              className="relative"
            >
              <User
                className={`absolute left-6 top-1/2 -translate-y-1/2 transition-colors ${
                  focusedField === 'username' ? 'text-primary' : 'text-slate-400'
                }`}
                size={18}
              />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username or ID..."
                className="w-full bg-slate-50 dark:bg-white/5 border-2 border-primary/5 rounded-2xl py-4 sm:py-5 pl-16 pr-6 outline-none focus:border-primary/40 focus:bg-white dark:focus:bg-white/10 transition-all font-bold tracking-tight text-sm sm:text-base"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
                required
              />
            </motion.div>
          </motion.div>

          <motion.div {...springItem(reduce, 0.18)} className="space-y-2">
            <label htmlFor="login-password" className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-4">
              Password
            </label>
            <motion.div
              animate={reduce ? {} : { y: focusedField === 'password' ? -2 : 0 }}
              transition={{ type: 'spring', stiffness: 350, damping: 24 }}
              className="relative"
            >
              <Lock
                className={`absolute left-6 top-1/2 -translate-y-1/2 transition-colors ${
                  focusedField === 'password' ? 'text-primary' : 'text-slate-400'
                }`}
                size={18}
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password..."
                className="w-full bg-slate-50 dark:bg-white/5 border-2 border-primary/5 rounded-2xl py-4 sm:py-5 pl-16 pr-14 outline-none focus:border-primary/40 focus:bg-white dark:focus:bg-white/10 transition-all font-bold tracking-tight text-sm sm:text-base"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </motion.div>
          </motion.div>

          <motion.div {...springItem(reduce, 0.24)}>
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={reduce || loading ? {} : { scale: 1.02, y: -1 }}
              whileTap={reduce || loading ? {} : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 350, damping: 22 }}
              className="login-btn-sheen w-full bg-primary text-white py-4 sm:py-6 rounded-2xl font-display font-black uppercase tracking-[0.19em] text-[10px] shadow-glow shadow-primary/30 transition-all flex items-center justify-center gap-4 group/btn disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing In...' : 'Sign In'} <ArrowRight className="group-hover/btn:translate-x-2 transition-transform" />
            </motion.button>
          </motion.div>
        </form>

        <motion.div {...springItem(reduce, 0.3)} className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/5">
          <Link to="/student-onboarding" className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:underline mt-2">
            Activate student account
          </Link>
          <Link to="/forgot-password" className="text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-primary transition-colors italic mt-2">
            Forgot Password?
          </Link>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default LoginForm;
