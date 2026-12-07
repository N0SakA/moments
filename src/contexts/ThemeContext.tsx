import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'system' | 'light' | 'dark';

interface ThemeContextType {
 theme: Theme;
 setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
 const [theme, setThemeState] = useState<Theme>(() => {
 const saved = localStorage.getItem('gemini-journal-theme');
 if (saved === 'light' || saved === 'dark') return saved;
 return 'system';
 });

 const setTheme = (newTheme: Theme) => {
 localStorage.setItem('gemini-journal-theme', newTheme);
 setThemeState(newTheme);
 };

 useEffect(() => {
 const root = window.document.documentElement;
 
 const applyTheme = (currentTheme: Theme) => {
 root.classList.remove('light', 'dark');
 
 if (currentTheme === 'system') {
 const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 root.classList.add(systemTheme);
 } else {
 root.classList.add(currentTheme);
 }
 };

 applyTheme(theme);

 if (theme === 'system') {
 const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
 const handleChange = () => applyTheme('system');
 mediaQuery.addEventListener('change', handleChange);
 return () => mediaQuery.removeEventListener('change', handleChange);
 }
 }, [theme]);

 return (
 <ThemeContext.Provider value={{ theme, setTheme }}>
 {children}
 </ThemeContext.Provider>
 );
}

export function useTheme() {
 const context = useContext(ThemeContext);
 if (context === undefined) {
 throw new Error('useTheme must be used within a ThemeProvider');
 }
 return context;
}
