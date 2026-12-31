import React from 'react';
import LoginForm from '../components/auth/LoginForm.jsx';
import { motion, useReducedMotion } from 'framer-motion';
import { Home, Target, Globe, Sparkles, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '../picture/logo.png';
import './login-polish.css';

const FLOATING_PILLS = [
    { label: 'Secure Login', icon: Shield, className: 'top-8 left-8', duration: 4.8, delay: 0 },
    { label: 'Campus ERP', icon: Sparkles, className: 'bottom-8 right-8', duration: 5.4, delay: 0.6 },
];

const Login = () => {
    const reduce = useReducedMotion();
    return (
        <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
            className="login-polish spatial-scene min-h-screen bg-white dark:bg-[#050507] relative overflow-hidden flex items-center justify-center p-6 transition-colors duration-700"
        >
            {/* Background Canvas Sync */}
            <div className="absolute inset-0 bg-red-600/[0.02] login-grid opacity-10 pointer-events-none" />
            <div className="absolute top-0 right-0 w-[1000px] h-[1000px] bg-red-600/[0.04] rounded-full blur-[200px] -z-10 translate-x-1/3 -translate-y-1/3" />
            <div className="login-float-orb w-28 h-28 bg-red-500/10 top-24 left-[12%] -z-10" />
            <div className="login-float-orb w-40 h-40 bg-rose-500/10 bottom-20 right-[14%] -z-10" style={{ animationDelay: '2.2s' }} />

            {/* Return Portal Node */}
            <motion.div
                initial={reduce ? false : { opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="fixed top-4 left-4 sm:top-10 sm:left-10 z-[100]"
            >
                <Link to="/" className="group flex items-center gap-4 bg-white/80 dark:bg-white/5 backdrop-blur-2xl border border-red-600/20 px-4 py-3 sm:px-8 sm:py-4 rounded-3xl shadow-2xl hover:bg-red-600 transition-all active:scale-95">
                    <div className="w-10 h-10 bg-red-600/10 rounded-xl flex items-center justify-center text-red-600 group-hover:bg-white transition-all shadow-inner">
                        <Home size={20} />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-800 dark:text-white group-hover:text-white leading-none">Home</span>
                        <span className="text-sm font-black uppercase tracking-tight text-red-600 group-hover:text-white italic">KLU ERP</span>
                    </div>
                </Link>
            </motion.div>

            <div className="max-w-7xl w-full grid lg:grid-cols-2 gap-10 lg:gap-20 pt-20 pb-12 items-center relative z-10">
                {/* 3D Floating Focal Hub Node */}
                <motion.div
                    initial={reduce ? false : { opacity: 0, x: -30, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    className="hidden lg:block relative"
                >
                    <motion.div
                        animate={reduce ? {} : { y: [0, -14, 0], rotate: [0, 0.8, 0, -0.8, 0] }}
                        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
                        whileHover={reduce ? {} : { scale: 1.02 }}
                        className="login-logo-panel w-full max-w-[450px] aspect-square bg-gradient-to-br from-red-600/5 to-red-600/20 backdrop-blur-3xl rounded-[5rem] border border-red-600/10 flex items-center justify-center relative shadow-2xl overflow-hidden group"
                    >
                        <div className="login-orbit-ring" aria-hidden="true" />
                        <div className="login-orbit" aria-hidden="true" />

                        <motion.img
                            src={logo}
                            animate={reduce ? {} : { y: [0, -6, 0], scale: [1, 1.02, 1] }}
                            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="w-64 h-64 object-contain drop-shadow-2xl z-10 brightness-110 drop-shadow-[0_0_50px_rgba(255,255,255,0.4)]"
                            alt="KL University logo"
                        />

                        {FLOATING_PILLS.map(({ label, icon: Icon, className, duration, delay }) => (
                            <motion.div
                                key={label}
                                animate={reduce ? {} : { y: [0, -8, 0] }}
                                transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
                                className={`absolute ${className} z-20 flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 dark:bg-slate-900/80 border border-red-600/15 shadow-lg backdrop-blur-md`}
                            >
                                <Icon size={13} className="text-red-600" />
                                <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-700 dark:text-slate-200">
                                    {label}
                                </span>
                            </motion.div>
                        ))}

                        <Target className="absolute top-12 right-12 text-red-600 opacity-20 animate-pulse" size={40} />
                        <Globe className="absolute bottom-12 left-12 text-red-600 opacity-20 animate-spin-slow" size={40} />
                    </motion.div>
                </motion.div>

                {/* Form Matrix Cluster */}
                <motion.div
                    initial={reduce ? false : { opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: 'spring', stiffness: 190, damping: 22, delay: 0.08 }}
                    className="w-full"
                >
                    <div className="lg:hidden flex justify-center pb-5">
                        <img src={logo} onError={e=>{if(!e.currentTarget.src.endsWith('/logo.png'))e.currentTarget.src='/logo.png';}} alt="KL University logo" className="block h-24 w-24 object-contain sm:h-28 sm:w-28" />
                    </div>
                    <LoginForm />
                </motion.div>
            </div>

        </motion.div>
    );
};

export default Login;
