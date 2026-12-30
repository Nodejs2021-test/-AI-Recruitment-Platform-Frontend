import React, { useEffect } from 'react';
import { useAuth } from './AuthProvider.js';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { themeMode } = useAuth();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  return <>{children}</>;
};
