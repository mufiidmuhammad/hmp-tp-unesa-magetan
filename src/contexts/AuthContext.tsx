import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { INITIAL_DEMO_STORE } from '../lib/seedData';
import type { AdminUser, RoleCode } from '../types/database';

interface AuthContextValue {
  admin: AdminUser | null;
  loading: boolean;
  isDemoMode: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signInDemoRole: (role: RoleCode) => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_SESSION_KEY = 'hmp_tp_demo_role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const isDemoMode = !isSupabaseConfigured;

  // 1. Inisialisasi sesi Auth (hindari await DB di dalam callback onAuthStateChange agar tidak deadlock)
  useEffect(() => {
    if (isDemoMode || !supabase) {
      const savedRole = window.localStorage.getItem(DEMO_SESSION_KEY) as RoleCode | null;
      if (savedRole) {
        const matched = INITIAL_DEMO_STORE.admins.find((a) => a.role_code === savedRole) ?? null;
        setAdmin(matched);
      }
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSessionUserId(data.session?.user?.id ?? null);
      if (!data.session) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Hanya simpan userId secara sinkron; pengambilan profil dilakukan oleh effect terpisah
      setSessionUserId(session?.user?.id ?? null);
      if (!session) {
        setAdmin(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [isDemoMode]);

  // 2. Ambil profil & peran dari tabel public.admin_users (tidak pernah dari JWT metadata)
  const loadAdminRecord = async (userId: string) => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      setAdmin(null);
    } else {
      setAdmin(data as AdminUser);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isDemoMode || !sessionUserId) return;
    void loadAdminRecord(sessionUserId);
  }, [isDemoMode, sessionUserId]);

  const signInWithPassword = async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi. Gunakan Mode Demo atau isi file .env.');
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
  };

  const signInDemoRole = (role: RoleCode) => {
    if (!isDemoMode) return;
    const matched = INITIAL_DEMO_STORE.admins.find((a) => a.role_code === role) ?? null;
    if (matched) {
      window.localStorage.setItem(DEMO_SESSION_KEY, role);
      setAdmin(matched);
    }
  };

  const signOut = async () => {
    if (isDemoMode) {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
      setAdmin(null);
      return;
    }
    await supabase?.auth.signOut();
    setAdmin(null);
    setSessionUserId(null);
  };

  const refreshProfile = async () => {
    if (sessionUserId) await loadAdminRecord(sessionUserId);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isDemoMode,
        signInWithPassword,
        signInDemoRole,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
