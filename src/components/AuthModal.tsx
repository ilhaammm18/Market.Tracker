"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Cloud,
  CloudOff,
  Mail,
  Lock,
  Github,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export const AuthModal: React.FC = () => {
  const {
    user,
    isConfigured,
    isAuthenticated,
    authModalOpen,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
    signInWithGitHub,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    setFeedback(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const res =
      mode === "signin"
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);

    setSubmitting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        text: res.message || "Autentikasi berhasil.",
      });
      setPassword("");
      if (mode === "signin") {
        setTimeout(() => {
          closeAuthModal();
        }, 700);
      }
    } else {
      setFeedback({
        type: "error",
        text: res.error || "Terjadi kesalahan autentikasi.",
      });
    }
  };

  const handleGitHubLogin = async () => {
    setSubmitting(true);
    setFeedback(null);
    const res = await signInWithGitHub();
    if (!res.success) {
      setSubmitting(false);
      setFeedback({
        type: "error",
        text: res.error || "Gagal memulai login GitHub.",
      });
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setFeedback(null);
    const res = await signOut();
    setSubmitting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        text: res.message || "Berhasil keluar.",
      });
      setTimeout(() => closeAuthModal(), 600);
    } else {
      setFeedback({
        type: "error",
        text: res.error || "Gagal keluar dari akun.",
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Autentikasi dan Status Cloud Sync"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#0A192F]/95 border border-white/15 shadow-2xl overflow-hidden ring-1 ring-[#F5B700]/20">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#040914]/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-2 rounded-xl border shrink-0 ${
                isAuthenticated
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/35"
                  : "bg-[#F5B700]/15 text-[#F5B700] border-[#F5B700]/30"
              }`}
            >
              {isAuthenticated ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-white text-sm sm:text-base truncate">
                {isAuthenticated
                  ? "Akun & Cloud Sync Aktif"
                  : "Masuk untuk Cloud Sync"}
              </h2>
              <p className="text-[11px] font-mono text-white/50 truncate">
                {isAuthenticated
                  ? "Data tersinkronisasi aman via Supabase RLS"
                  : "Guest Mode (Lokal) tetap aktif tanpa login"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Tutup modal autentikasi"
            className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {isAuthenticated && user ? (
            /* Authenticated Account Status View */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>CLOUD SYNCED · SUPABASE POSTGRESQL</span>
                </div>
                <p className="text-sm font-bold text-white break-all">
                  {user.email || user.user_metadata?.user_name || "Authenticated User"}
                </p>
                <p className="text-[11px] font-mono text-white/55">
                  UID: {user.id.slice(0, 8)}...{user.id.slice(-4)}
                </p>
              </div>

              <div className="rounded-2xl p-3.5 bg-[#040914]/70 border border-white/[0.08] space-y-1.5 text-xs text-white/70">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#F5B700] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Sinkronisasi Multi-Perangkat</span>
                </div>
                <p className="text-[11px] leading-relaxed text-white/55">
                  Portofolio, riwayat transaksi, watchlist, smart price alerts,
                  dan profil risiko Anda diamankan dengan Row Level Security
                  (RLS).
                </p>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSignOut}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-mono font-extrabold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>Keluar ke Guest Mode (Lokal)</span>
              </button>
            </div>
          ) : !isConfigured ? (
            /* Guest Mode Info when Supabase env vars are not configured */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-2">
                <div className="flex items-center gap-2 text-cyan-300 font-mono text-xs font-bold">
                  <CloudOff className="w-4 h-4 shrink-0" />
                  <span>MODE GUEST (LOCALSTORAGE) AKTIF</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  Seluruh fitur Market.Tracker berjalan penuh menggunakan
                  penyimpanan lokal browser. Kredensial Supabase pada{" "}
                  <code className="text-[#F5B700] font-mono">.env.local</code>{" "}
                  belum diatur pada environment ini.
                </p>
              </div>

              <div className="rounded-2xl p-3.5 bg-[#040914]/85 border border-white/[0.08] font-mono text-[11px] text-white/65 space-y-1.5">
                <span className="text-[10px] uppercase tracking-wider text-[#F5B700] font-bold block">
                  Cara Mengaktifkan Cloud Sync
                </span>
                <p>1. Jalankan skrip SQL di supabase/schema.sql.</p>
                <p>2. Salin .env.example menjadi .env.local.</p>
                <p>
                  3. Isi NEXT_PUBLIC_SUPABASE_URL &amp;
                  NEXT_PUBLIC_SUPABASE_ANON_KEY.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAuthModal}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs shadow-gold transition-all"
              >
                Lanjutkan dalam Guest Mode
              </button>
            </div>
          ) : (
            /* Sign In / Sign Up Form when Supabase is configured */
            <div className="space-y-4">
              {/* Mode Switcher */}
              <div
                role="tablist"
                aria-label="Pilih mode autentikasi"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#040914]/90 border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signin"}
                  onClick={() => {
                    setMode("signin");
                    setFeedback(null);
                  }}
                  className={`min-h-[36px] rounded-lg font-mono text-xs font-bold transition-all ${
                    mode === "signin"
                      ? "bg-[#F5B700] text-navy-950 shadow-gold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Masuk (Sign In)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "signup"}
                  onClick={() => {
                    setMode("signup");
                    setFeedback(null);
                  }}
                  className={`min-h-[36px] rounded-lg font-mono text-xs font-bold transition-all ${
                    mode === "signup"
                      ? "bg-[#F5B700] text-navy-950 shadow-gold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Daftar (Sign Up)
                </button>
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleSubmitEmail} className="space-y-3">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="text-[11px] font-mono text-white/60 block mb-1"
                  >
                    Alamat Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-[#040914]/90 border border-white/15 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="text-[11px] font-mono text-white/60 block mb-1"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={
                        mode === "signin" ? "current-password" : "new-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-[#040914]/90 border border-white/15 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] disabled:opacity-50 text-navy-950 font-mono font-extrabold text-xs tracking-wide shadow-gold flex items-center justify-center gap-2 transition-all"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {mode === "signin"
                      ? "Masuk & Aktifkan Cloud Sync"
                      : "Buat Akun Baru"}
                  </span>
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-white/10 w-full" />
                <span className="px-2.5 bg-[#0A192F] text-[10px] font-mono text-white/40 uppercase shrink-0">
                  atau
                </span>
                <div className="border-t border-white/10 w-full" />
              </div>

              {/* GitHub OAuth */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleGitHubLogin}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <Github className="w-4 h-4" />
                <span>Lanjutkan dengan GitHub</span>
              </button>

              <button
                type="button"
                onClick={closeAuthModal}
                className="w-full py-1.5 text-[11px] font-mono text-white/50 hover:text-white transition-colors"
              >
                Tetap gunakan Guest Mode (Lokal)
              </button>
            </div>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-mono flex items-start gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                  : "bg-rose-500/15 border-rose-500/35 text-rose-300"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
