import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export const ACCENT_OPTIONS = [
  { id: 'red', label: 'Ruby', color: '#ef4444', rgb: '239 68 68' },
  { id: 'blue', label: 'Ocean', color: '#3b82f6', rgb: '59 130 246' },
  { id: 'violet', label: 'Violet', color: '#8b5cf6', rgb: '139 92 246' },
  { id: 'emerald', label: 'Emerald', color: '#10b981', rgb: '16 185 129' },
  { id: 'amber', label: 'Amber', color: '#f59e0b', rgb: '245 158 11' },
];

const getSavedAccent = () => {
  try {
    const savedAccent = window.localStorage.getItem('nexus-accent-color');
    return ACCENT_OPTIONS.some((option) => option.id === savedAccent) ? savedAccent : 'red';
  } catch {
    return 'red';
  }
};

const getSavedTheme = () => {
  try {
    return window.localStorage.getItem('nexus-theme-mode') !== 'light';
  } catch {
    return true;
  }
};

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(getSavedTheme);
  const [accentColor, setAccentColor] = useState(getSavedAccent);

  useEffect(() => {
    const root = document.documentElement;
    const accent = ACCENT_OPTIONS.find((option) => option.id === accentColor) || ACCENT_OPTIONS[0];

    root.classList.toggle('dark', isDarkMode);
    root.dataset.theme = isDarkMode ? 'dark' : 'light';
    root.dataset.accent = accent.id;
    root.style.setProperty('--accent-color', accent.color);
    root.style.setProperty('--accent-rgb', accent.rgb);

    try {
      window.localStorage.setItem('nexus-theme-mode', isDarkMode ? 'dark' : 'light');
      window.localStorage.setItem('nexus-accent-color', accent.id);
    } catch {
      // Preferences still apply for the current page when storage is unavailable.
    }
  }, [isDarkMode, accentColor]);

  const toggleTheme = () => setIsDarkMode((current) => !current);

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme, setIsDarkMode, accentColor, setAccentColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider.');
  }
  return context;
};
