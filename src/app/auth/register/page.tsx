"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { registerUser, loginWithGoogle } from "@/lib/auth";
import { ChefHat, Mail, Lock, User, ArrowRight, AlertCircle } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!name || !email || !password) { setErrorMsg("Semua bidang harus diisi."); return; }
    if (password.length < 6) { setErrorMsg("Kata sandi minimal 6 karakter."); return; }
    setIsSubmitting(true);
    try { 
      await registerUser(name, email, password); 
      router.push("/home");
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (authErr.message?.toLowerCase().includes("already registered")) {
        setErrorMsg("Email sudah terdaftar. Silakan masuk.");
      } else {
        setErrorMsg(authErr.message || "Gagal mendaftar. Silakan coba lagi.");
      }
    } finally { 
      setIsSubmitting(false); 
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    try { 
      await loginWithGoogle(); 
      router.push("/home");
    } catch { 
      setErrorMsg("Gagal masuk menggunakan Google."); 
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-5 ios-page-enter"
      style={{ backgroundColor: "var(--color-bg-primary)" }}
    >
      {/* Brand */}
      <Link href="/" className="inline-flex items-center gap-2.5 mb-8">
        <div className="ios-nav-logo">
          <ChefHat className="w-4 h-4 text-white" />
        </div>
        <span className="ios-nav-brand-name">
          Dapur<span style={{ color: "var(--color-brand)" }}>Pintar</span>
        </span>
      </Link>

      {/* Heading */}
      <div className="text-center mb-8">
        <h1 style={{ fontSize: "var(--text-title-2)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
          Buat akun baru
        </h1>
        <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>
          Mulai temukan resep Nusantara favoritmu hari ini
        </p>
      </div>

      {/* Card */}
      <div className="ios-card-standard w-full flex flex-col" style={{ maxWidth: "440px", gap: "var(--space-5)" }}>

        {/* Error */}
        {errorMsg && (
          <div className="ios-tag-error flex items-start" style={{ borderRadius: "var(--radius-md)", padding: "var(--space-3)", width: "100%", gap: "var(--space-2)" }}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--color-error)" }} />
            <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-medium)" }}>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col" style={{ gap: "var(--space-4)" }}>
          {/* Name */}
          <div>
            <label htmlFor="reg-name" className="ios-field-label">Nama Lengkap</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User className="h-4 w-4" style={{ color: "var(--color-label-tertiary)" }} />
              </div>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Koki Dapur"
                className="ios-input"
                style={{ paddingLeft: "var(--space-10)" }}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="reg-email" className="ios-field-label">Alamat Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-4 w-4" style={{ color: "var(--color-label-tertiary)" }} />
              </div>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="ios-input"
                style={{ paddingLeft: "var(--space-10)" }}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="reg-password" className="ios-field-label">Kata Sandi</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-4 w-4" style={{ color: "var(--color-label-tertiary)" }} />
              </div>
              <input
                id="reg-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 karakter"
                className="ios-input"
                style={{ paddingLeft: "var(--space-10)" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="ios-btn-primary w-full flex items-center justify-center"
            style={{ gap: "var(--space-2)", marginTop: "var(--space-2)", opacity: isSubmitting ? 0.6 : 1 }}
          >
            <span>{isSubmitting ? "Mendaftarkan..." : "Daftar Akun"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
          <div className="flex-grow" style={{ borderTop: "0.5px solid var(--color-separator)" }} />
          <span style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-tertiary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Atau</span>
          <div className="flex-grow" style={{ borderTop: "0.5px solid var(--color-separator)" }} />
        </div>

        {/* Social Login — bg-tertiary, no border, height 44px */}
        <div className="grid grid-cols-2" style={{ gap: "var(--space-3)" }}>
          <button
            onClick={handleGoogleLogin}
            className="flex items-center justify-center"
            style={{
              height: "44px",
              backgroundColor: "var(--color-bg-tertiary)",
              borderRadius: "var(--radius-sm)",
              border: "none",
              cursor: "pointer",
              gap: "var(--space-2)",
              fontSize: "var(--text-footnote)",
              fontWeight: "var(--weight-semibold)",
              color: "var(--color-label-primary)",
              transition: "all var(--duration-fast) var(--ease-ios)"
            }}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Google</span>
          </button>

          <button
            onClick={handleGoogleLogin}
            className="flex items-center justify-center"
            style={{
              height: "44px",
              backgroundColor: "var(--color-bg-tertiary)",
              borderRadius: "var(--radius-sm)",
              border: "none",
              cursor: "pointer",
              gap: "var(--space-2)",
              fontSize: "var(--text-footnote)",
              fontWeight: "var(--weight-semibold)",
              color: "var(--color-label-primary)",
              transition: "all var(--duration-fast) var(--ease-ios)"
            }}
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M18.71 19.5C17.88 20.74 17 21.95 15.66 21.97C14.32 22 13.89 21.18 12.37 21.18C10.84 21.18 10.37 21.95 9.1 22C7.79 22.05 6.8 20.68 5.96 19.48C4.25 17 2.94 12.45 4.7 9.39C5.57 7.87 7.13 6.91 8.82 6.88C10.1 6.86 11.32 7.75 12.11 7.75C12.89 7.75 14.37 6.68 15.92 6.84C16.57 6.87 18.39 7.1 19.56 8.82C19.47 8.88 17.39 10.1 17.41 12.63C17.44 15.65 20.06 16.66 20.1 16.67C20.08 16.74 19.67 18.11 18.71 19.5M15.97 4.17C16.63 3.37 17.07 2.28 16.95 1C16 1.04 14.9 1.6 14.24 2.38C13.68 3.04 13.19 4.14 13.34 5.39C14.39 5.47 15.4 4.88 15.97 4.17Z" />
            </svg>
            <span>Apple</span>
          </button>
        </div>

        <div className="text-center">
          <span style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)" }}>Sudah punya akun? </span>
          <Link href="/auth/login" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-brand)" }}>
            Masuk Sekarang
          </Link>
        </div>
      </div>
    </div>
  );
}
