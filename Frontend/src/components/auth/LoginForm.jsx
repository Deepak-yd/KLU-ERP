import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { User, Lock, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import API_BASE_URL from '../../config';
import { useRbac } from '../../context/RbacContext.jsx';

const LoginForm = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { refreshRbac } = useRbac();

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
        setError('Backend service is unavailable. Please ensure the API server is running.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass p-6 sm:p-10 lg:p-20 rounded-[2rem] sm:rounded-[3rem] border-primary/10 shadow-2xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:bg-primary/20 transition-all duration-700" />

      <div className="relative z-10 space-y-6 sm:space-y-8">
        <div className="space-y-2 sm:space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-primary" size={20} />
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">
              Credential-Based Access
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-display font-black uppercase italic tracking-tighter text-slate-900 dark:text-white">
            Sign <span className="text-primary italic">In.</span>
          </h2>
          <p className="text-xs text-slate-500">
            Enter your account username or ID and password. Your role and assigned access package are loaded automatically.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 sm:space-y-6">
          {error && (
            <div role="alert" className="bg-red-600/10 border border-red-600/20 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-red-600 text-center">
              [ ACCESS_DENIED ]: {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="login-username" className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-4">
              Username / Institutional ID
            </label>
            <div className="relative">
              <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                placeholder="Enter your username or ID..."
                className="w-full bg-slate-50 dark:bg-white/5 border-2 border-primary/5 rounded-2xl py-4 sm:py-5 pl-16 pr-6 outline-none focus:border-primary/40 focus:bg-white dark:focus:bg-white/10 transition-all font-bold tracking-tight text-sm sm:text-base"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="login-password" className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500 ml-4">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password..."
                className="w-full bg-slate-50 dark:bg-white/5 border-2 border-primary/5 rounded-2xl py-4 sm:py-5 pl-16 pr-14 outline-none focus:border-primary/40 focus:bg-white dark:focus:bg-white/10 transition-all font-bold tracking-tight text-sm sm:text-base"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-4 sm:py-6 rounded-2xl font-display font-black uppercase tracking-[0.4em] text-[10px] shadow-glow shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4 group/btn disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing In...' : 'Sign In'} <ArrowRight className="group-hover/btn:translate-x-2 transition-transform" />
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-white/5">
          <Link to="/student-onboarding" className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:underline mt-2">
            Have a University ID? Activate &amp; Update Details
          </Link>
          <Link to="/forgot-password" className="text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-primary transition-colors italic mt-2">
            Forgot Password?
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
