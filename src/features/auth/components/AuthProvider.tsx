import React, { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { toast } from 'react-toastify';
import { AuthContext } from '@/features/auth/hooks/useAuth.js';
import { apiSlice } from '@/services/api.js';
import { endSession, getStoredUser, saveSession, saveStoredUser, subscribeToSession } from '@/services/session.js';
import type { User } from '@/types/common.js';
import { ENDPOINTS } from '@/services/endpoints.js';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const dispatch = useDispatch();
  const [user, setUser] = useState<User | null>(getStoredUser);

  useEffect(() => subscribeToSession(() => setUser(getStoredUser())), []);

  // Drop the previous person's cached data once their pages have been unmounted.
  const previousUserId = useRef(user?.id);
  useEffect(() => {
    if (previousUserId.current !== undefined && previousUserId.current !== user?.id) {
      dispatch(apiSlice.util.resetApiState());
    }
    previousUserId.current = user?.id;
  }, [dispatch, user?.id]);

  const login = async (email: string, password: string) => {
    try {
      const res = await axios.post(ENDPOINTS.auth.login, { email, password });
      saveSession(res.data);
      toast.success('Login successful!');
    } catch (err: any) {
      throw new Error(err.response?.data?.error || 'We could not reach the server. Please try again.');
    }
  };

  const register = async (data: any) => {
    try {
      const res = await axios.post(ENDPOINTS.auth.register, data);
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
    <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
