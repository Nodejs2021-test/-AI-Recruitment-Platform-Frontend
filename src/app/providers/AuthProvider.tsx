import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { toast } from 'react-toastify';
import { apiSlice } from '@/services/api/baseApi.js';
import { endSession, getStoredUser, saveSession, saveStoredUser, subscribeToSession } from '@/services/api/session.js';

export type UserRole = 'ADMIN' | 'HR' | 'CANDIDATE';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: UserRole;
  candidateId?: number;
  membershipType?: 'Premium' | 'Non-Premium';
}

type ThemeMode = 'light' | 'dark';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useDispatch();
  const [user, setUser] = useState<User | null>(getStoredUser);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    localStorage.getItem('theme_mode') === 'light' ? 'light' : 'dark');

  useEffect(() => subscribeToSession(() => setUser(getStoredUser())), []);

  // Drop the previous person's cached data once their pages have been unmounted.
  const previousUserId = useRef(user?.id);
  useEffect(() => {
    if (previousUserId.current !== undefined && previousUserId.current !== user?.id) {
      dispatch(apiSlice.util.resetApiState());
    }
    previousUserId.current = user?.id;
  }, [dispatch, user?.id]);

  const toggleTheme = () => {
    const nextTheme = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(nextTheme);
    localStorage.setItem('theme_mode', nextTheme);
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await axios.post('/auth/login', { email, password });
      saveSession(res.data);
      toast.success('Login successful!');
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'We could not reach the server. Please try again.');
    }
  };

  const register = async (data: any) => {
    try {
      const res = await axios.post('/auth/register', data);
      saveSession(res.data);
      toast.success('Registration successful!');
    } catch (err: any) {
      const errorObj = new Error(err.response?.data?.error || 'Registration failed. Please try again.') as any;
      errorObj.field = err.response?.data?.field;
      throw errorObj;
    }
  };

  const logout = () => {
    endSession();
    toast.success('Logged out successfully');
  };

  const updateUser = (data: Partial<User>) => {
    if (user) saveStoredUser({ ...user, ...data });
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, themeMode, toggleTheme, login, register, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
