import React from 'react';
import { motion } from 'framer-motion';
import logo from '../picture/logo.png';

const Overview = () => (
  <div className="min-h-[calc(100vh-12rem)] w-full flex items-center justify-center relative">
    <div className="absolute w-80 h-80 rounded-full bg-red-600/15 blur-[90px] pointer-events-none" />
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1, y: [0, -14, 0] }}
      transition={{
        opacity: { duration: 0.6 },
        scale: { duration: 0.6 },
        y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
      }}
      className="relative flex flex-col items-center justify-center p-10 rounded-[3rem] liquid-glass-card gap-5"
    >
      <img
        src={logo}
        alt="University Logo"
        className="w-56 h-56 md:w-72 md:h-72 object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)]"
      />
      <span className="rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-slate-300">
        Press <kbd className="text-red-400 font-black">⌘K</kbd> to jump to any module
      </span>
    </motion.div>
  </div>
);

export default Overview;
