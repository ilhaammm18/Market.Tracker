"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { AuthModal } from "@/components/AuthModal";

export interface AuthActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

export interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isConfigured: boolean;
  isAuthenticated: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signUpWithEmail: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signInWithGitHub: () => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_CONFIGURED_ERROR: AuthActionResult = {
  success: false,
  error:
    "Supabase belum dikonfigurasi pada .env.local. Aplikasi berjalan aman dalam Guest Mode (Lokal).",
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isConfigured = isSupabaseConfigured();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isConfigured);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!isConfigured) {
      setIsLoading(false);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setUser(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return NOT_CONFIGURED_ERROR;

      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return {
          success: false,
          error: "Email dan kata sandi wajib diisi.",
        };
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          return { success: false, error: error.message };
        }
        return {
          success: true,
          message: "Berhasil masuk! Cloud Sync kini aktif.",
        };
      } catch {
        return {
          success: false,
          error: "Gagal menghubungi layanan autentikasi Supabase.",
        };
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return NOT_CONFIGURED_ERROR;

      const cleanEmail = email.trim();
      if (!cleanEmail || password.length < 6) {
        return {
          success: false,
          error: "Masukkan email valid dan kata sandi minimal 6 karakter.",
        };
      }

      try {
        const redirectTo =
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined;

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: redirectTo,
          },
        });

        if (error) {
          return { success: false, error: error.message };
        }

        if (data.session) {
          return {
            success: true,
            message: "Akun berhasil dibuat dan Cloud Sync aktif!",
          };
        }

        return {
          success: true,
          message:
            "Pendaftaran berhasil! Silakan cek inbox email Anda untuk konfirmasi akun.",
        };
      } catch {
        return {
          success: false,
          error: "Gagal mendaftarkan akun baru.",
        };
      }
    },
    []
  );

  const signInWithGitHub = useCallback(async (): Promise<AuthActionResult> => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return NOT_CONFIGURED_ERROR;

    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo,
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return {
        success: true,
        message: "Mengarahkan ke halaman login GitHub...",
      };
    } catch {
      return {
        success: false,
        error: "Gagal memulai autentikasi GitHub OAuth.",
      };
    }
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setSession(null);
      setUser(null);
      return { success: true, message: "Kembali ke Guest Mode (Lokal)." };
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return { success: false, error: error.message };
      }
      return {
        success: true,
        message: "Berhasil keluar. Aplikasi kembali ke Guest Mode (Lokal).",
      };
    } catch {
      return {
        success: false,
        error: "Gagal keluar dari sesi akun.",
      };
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      isConfigured,
      isAuthenticated: Boolean(user),
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      signInWithEmail,
      signUpWithEmail,
      signInWithGitHub,
      signOut,
    }),
    [
      user,
      session,
      isLoading,
      isConfigured,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      signInWithEmail,
      signUpWithEmail,
      signInWithGitHub,
      signOut,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal />
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Graceful fallback if rendered outside provider (e.g. isolated unit tests)
    return {
      user: null,
      session: null,
      isLoading: false,
      isConfigured: false,
      isAuthenticated: false,
      authModalOpen: false,
      openAuthModal: () => {},
      closeAuthModal: () => {},
      signInWithEmail: async () => NOT_CONFIGURED_ERROR,
      signUpWithEmail: async () => NOT_CONFIGURED_ERROR,
      signInWithGitHub: async () => NOT_CONFIGURED_ERROR,
      signOut: async () => ({ success: true }),
    };
  }
  return ctx;
}
