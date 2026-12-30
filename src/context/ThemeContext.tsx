'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'night';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  isTransitioning: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {},
  isTransitioning: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('wn_theme') as Theme | null;
    if (saved === 'night') {
      setTheme('night');
      document.documentElement.classList.add('dark', 'night-mode');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark', 'night-mode');
    }
  }, []);

  const toggleTheme = () => {
    setIsTransitioning(true);
    setTheme((prev) => {
      const nextTheme: Theme = prev === 'light' ? 'night' : 'light';
      localStorage.setItem('wn_theme', nextTheme);
      if (nextTheme === 'night') {
        document.documentElement.classList.add('dark', 'night-mode');
      } else {
        document.documentElement.classList.remove('dark', 'night-mode');
      }
      return nextTheme;
    });

    setTimeout(() => {
      setIsTransitioning(false);
    }, 1400);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isTransitioning }}>
      <div className={theme === 'night' ? 'dark bg-[#0A0F1D] text-white' : 'bg-[#FAFCFF] text-black'}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

