"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginUser, loginWithGoogle } from "@/lib/auth";
import { ChefHat, Mail, Lock, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("raynarham23@gmail.com");
  const [password, setPassword] = useState("raynar123");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!email || !password) { setErrorMsg("Semua bidang harus diisi."); return; }
    setIsSubmitting(true);
    try { 
      await loginUser(email, password); 
      router.push("/home");
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      if (
        authErr.code === "invalid_credentials" ||
        authErr.message?.toLowerCase().includes("invalid login credentials")
      ) {
        setErrorMsg("Email atau kata sandi salah.");
      } else {
        setErrorMsg(authErr.message || "Terjadi kesalahan. Coba lagi.");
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
      setErrorMsg("Login Google gagal. Coba lagi."); 
    }
  };

  return (
    <>
      <style>{`
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-left-panel {
          animation: slideInLeft 0.5s var(--ease-ios) both;
        }
        .stagger-1 { animation: fadeUp 0.4s var(--ease-ios) 0.1s both; }
        .stagger-2 { animation: fadeUp 0.4s var(--ease-ios) 0.2s both; }
        .stagger-3 { animation: fadeUp 0.4s var(--ease-ios) 0.25s both; }
        .stagger-4 { animation: fadeUp 0.4s var(--ease-ios) 0.3s both; }
        .stagger-5 { animation: fadeUp 0.4s var(--ease-ios) 0.35s both; }
        .stagger-6 { animation: fadeUp 0.4s var(--ease-ios) 0.4s both; }
        .stagger-7 { animation: fadeUp 0.4s var(--ease-ios) 0.45s both; }
      `}</style>

      {/* Mobile blob decoration */}
      <div className="md:hidden" style={{
        position: "fixed",
        top: "-80px",
        right: "-80px",
        width: "200px",
        height: "200px",
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(46,125,82,0.08) 0%, transparent 70%)",
        pointerEvents: "none",
        zIndex: 0
      }} />

      <div style={{
        minHeight: "100vh",
        backgroundColor: "var(--color-bg-primary)",
        display: "grid",
        gridTemplateColumns: "1fr", // default for mobile
      }} className="md:grid-cols-2 relative z-10">

        {/* ── BACK BUTTON ── */}
        <Link 
          href="/" 
          className="absolute top-6 left-6 z-50 flex items-center gap-2 px-4 py-2 rounded-full border bg-transparent text-[var(--color-label-primary)] border-[var(--color-separator)] md:text-white md:border-white/30 hover:opacity-80 transition-opacity" 
          style={{ textDecoration: "none" }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span style={{ fontSize: "14px", fontWeight: "500" }}>Kembali</span>
        </Link>

        {/* ── LEFT PANEL (Brand Side - Hidden on Mobile) ── */}
        <div className="hidden md:flex animate-left-panel" style={{
          backgroundColor: "var(--color-brand)",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "64px 56px",
          position: "relative",
          overflow: "hidden"
        }}>
          {/* Decorative circles */}
          <div style={{
            position: "absolute",
            top: "-100px",
            right: "-100px",
            width: "400px",
            height: "400px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.06)",
            pointerEvents: "none"
          }} />
          <div style={{
            position: "absolute",
            bottom: "-60px",
            left: "-60px",
            width: "240px",
            height: "240px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.04)",
            pointerEvents: "none"
          }} />

          {/* Large Logo */}
          <div style={{
            width: "52px",
            height: "52px",
            backgroundColor: "rgba(255,255,255,0.15)",
            borderRadius: "14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "40px",
            position: "relative",
            zIndex: 10
          }}>
            <ChefHat style={{ color: "white", width: "24px", height: "24px" }} />
          </div>

          <h2 style={{
            fontSize: "36px",
            fontWeight: "700",
            color: "white",
            letterSpacing: "-1px",
            lineHeight: "1.15",
            marginBottom: "16px",
            position: "relative",
            zIndex: 10
          }}>
            Masak lebih cerdas, hidup lebih sehat.
          </h2>

          <p style={{
            fontSize: "16px",
            color: "rgba(255,255,255,0.65)",
            lineHeight: "1.6",
            maxWidth: "340px",
            fontWeight: "400",
            position: "relative",
            zIndex: 10
          }}>
            AI asisten masak Nusantara yang memandu Anda dari bahan hingga hidangan.
          </p>

          <div style={{ marginTop: "auto", display: "flex", gap: "32px", paddingTop: "48px", position: "relative", zIndex: 10 }}>
            {[
              { num: "10k+", label: "Pengguna Aktif" },
              { num: "98%", label: "Akurasi AI" },
              { num: "4.9", label: "Rating" }
            ].map((stat, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "24px", fontWeight: "700", color: "white" }}>{stat.num}</span>
                <span style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "1px", color: "rgba(255,255,255,0.5)", marginTop: "2px" }}>
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT PANEL (Form Side) ── */}
        <div style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "40px 24px",
          backgroundColor: "var(--color-bg-primary)"
        }} className="md:p-[64px_48px]">

          <div style={{ width: "100%", maxWidth: "380px" }}>

            {/* Small Logo (Centered) */}
            <div className="stagger-1" style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "40px", justifyContent: "center" }}>
              <div style={{
                width: "36px",
                height: "36px",
                backgroundColor: "var(--color-brand)",
                borderRadius: "10px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <ChefHat style={{ color: "white", width: "18px", height: "18px" }} />
              </div>
              <span style={{ fontSize: "17px", fontWeight: "600" }}>
                <span style={{ color: "var(--color-label-primary)" }}>Dapur</span>
                <span style={{ color: "var(--color-brand)" }}>Pintar</span>
              </span>
            </div>

            {/* Headers */}
            <h1 className="stagger-2" style={{
              fontSize: "28px",
              fontWeight: "700",
              letterSpacing: "-0.5px",
              color: "var(--color-label-primary)",
              marginBottom: "6px",
              textAlign: "left"
            }}>
              Selamat datang kembali
            </h1>
            <p className="stagger-3" style={{
              fontSize: "15px",
              color: "var(--color-label-secondary)",
              marginBottom: "32px",
              textAlign: "left"
            }}>
              Masuk untuk melanjutkan petualangan memasak.
            </p>

            {/* Global Error message removed from here, put under password */}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column" }}>
              
              {/* Email */}
              <div className="stagger-4" style={{ marginBottom: "16px" }}>
                <label htmlFor="login-email" style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.8px",
                  color: "var(--color-label-secondary)",
                  marginBottom: "8px"
                }}>
                  Alamat Email
                </label>
                <div style={{ position: "relative" }}>
                  <Mail style={{
                    position: "absolute",
                    left: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--color-label-tertiary)",
                    width: "16px",
                    height: "16px",
                    pointerEvents: "none"
                  }} />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    style={{
                      width: "100%",
                      height: "52px",
                      backgroundColor: "var(--color-bg-secondary)",
                      border: "none",
                      borderRadius: "var(--radius-md)",
                      padding: "0 16px 0 44px",
                      fontSize: "16px",
                      color: "var(--color-label-primary)",
                      boxShadow: "var(--shadow-xs)",
                      transition: "all 150ms var(--ease-ios)",
                      outline: "none"
                    }}
                    onFocus={(e) => {
                      e.target.style.boxShadow = "0 0 0 3px var(--color-brand-glow), var(--shadow-xs)";
                    }}
                    onBlur={(e) => {
                      e.target.style.boxShadow = "var(--shadow-xs)";
                    }}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="stagger-5">
                <label htmlFor="login-password" style={{
                  display: "block",
                  fontSize: "12px",
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.8px",
                  color: "var(--color-label-secondary)",
                  marginBottom: "8px"
                }}>
                  Kata Sandi
                </label>
                <div style={{ position: "relative" }}>
                  <Lock style={{
                    position: "absolute",
                    left: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--color-label-tertiary)",
                    width: "16px",
                    height: "16px",
                    pointerEvents: "none"
                  }} />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: "100%",
                      height: "52px",
                      backgroundColor: "var(--color-bg-secondary)",
                      border: "none",
                      borderRadius: "var(--radius-md)",
                      padding: "0 44px 0 44px",
                      fontSize: "16px",
                      color: "var(--color-label-primary)",
                      boxShadow: "var(--shadow-xs)",
                      transition: "all 150ms var(--ease-ios)",
                      outline: "none"
                    }}
                    onFocus={(e) => {
                      e.target.style.boxShadow = "0 0 0 3px var(--color-brand-glow), var(--shadow-xs)";
                    }}
                    onBlur={(e) => {
                      e.target.style.boxShadow = "var(--shadow-xs)";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: "14px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--color-label-tertiary)",
                      cursor: "pointer",
                      padding: "4px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "color 150ms var(--ease-ios)"
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-label-secondary)")}
                    onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-label-tertiary)")}
                  >
                    {showPassword ? <EyeOff style={{ width: "16px", height: "16px" }} /> : <Eye style={{ width: "16px", height: "16px" }} />}
                  </button>
                </div>
                
                <a href="#" style={{
                  display: "block",
                  textAlign: "right",
                  fontSize: "13px",
                  color: "var(--color-brand)",
                  fontWeight: "500",
                  textDecoration: "none",
                  marginTop: "8px",
                  marginBottom: "24px"
                }}>
                  Lupa kata sandi?
                </a>

                {errorMsg && (
                  <p style={{ color: "var(--color-error)", fontSize: "13px", marginTop: "-8px", marginBottom: "16px", textAlign: "left" }}>
                    {errorMsg}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="stagger-6"
                style={{
                  width: "100%",
                  height: "52px",
                  backgroundColor: "var(--color-brand)",
                  color: "white",
                  border: "none",
                  borderRadius: "var(--radius-md)",
                  fontSize: "17px",
                  fontWeight: "600",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "var(--shadow-brand)",
                  transition: "all 200ms var(--ease-ios)",
                  marginBottom: "20px",
                  letterSpacing: "-0.1px",
                  opacity: isSubmitting ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.backgroundColor = "var(--color-brand-hover)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.backgroundColor = "var(--color-brand)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }
                }}
                onMouseDown={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.transform = "scale(0.98)";
                    e.currentTarget.style.transition = "all 100ms var(--ease-ios)";
                  }
                }}
                onMouseUp={(e) => {
                  if (!isSubmitting) {
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.transition = "all 200ms var(--ease-ios)";
                  }
                }}
              >
                {isSubmitting ? "Memproses..." : "Masuk  →"}
              </button>
            </form>

            <div className="stagger-7">
              {/* Divider */}
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                <div style={{ flex: 1, height: "0.5px", backgroundColor: "var(--color-separator-opaque)" }} />
                <span style={{ fontSize: "12px", color: "var(--color-label-tertiary)", textTransform: "uppercase", letterSpacing: "0.8px", whiteSpace: "nowrap" }}>
                  atau
                </span>
                <div style={{ flex: 1, height: "0.5px", backgroundColor: "var(--color-separator-opaque)" }} />
              </div>

              {/* Social Login Buttons */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "28px" }}>
                <button
                  onClick={handleGoogleLogin}
                  style={{
                    height: "48px",
                    backgroundColor: "var(--color-bg-secondary)",
                    border: "none",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "var(--shadow-xs)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    fontSize: "15px",
                    fontWeight: "500",
                    color: "var(--color-label-primary)",
                    cursor: "pointer",
                    transition: "all 150ms var(--ease-ios)"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = "var(--shadow-xs)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  <svg style={{ width: "18px", height: "18px" }} viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  onClick={handleGoogleLogin}
                  style={{
                    height: "48px",
                    backgroundColor: "var(--color-bg-secondary)",
                    border: "none",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "var(--shadow-xs)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    fontSize: "15px",
                    fontWeight: "500",
                    color: "var(--color-label-primary)",
                    cursor: "pointer",
                    transition: "all 150ms var(--ease-ios)"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = "var(--shadow-xs)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  <svg style={{ width: "18px", height: "18px", fill: "currentColor" }} viewBox="0 0 24 24">
                    <path d="M18.71 19.5C17.88 20.74 17 21.95 15.66 21.97C14.32 22 13.89 21.18 12.37 21.18C10.84 21.18 10.37 21.95 9.1 22C7.79 22.05 6.8 20.68 5.96 19.48C4.25 17 2.94 12.45 4.7 9.39C5.57 7.87 7.13 6.91 8.82 6.88C10.1 6.86 11.32 7.75 12.11 7.75C12.89 7.75 14.37 6.68 15.92 6.84C16.57 6.87 18.39 7.1 19.56 8.82C19.47 8.88 17.39 10.1 17.41 12.63C17.44 15.65 20.06 16.66 20.1 16.67C20.08 16.74 19.67 18.11 18.71 19.5M15.97 4.17C16.63 3.37 17.07 2.28 16.95 1C16 1.04 14.9 1.6 14.24 2.38C13.68 3.04 13.19 4.14 13.34 5.39C14.39 5.47 15.4 4.88 15.97 4.17Z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>

              {/* Register Link */}
              <div style={{ textAlign: "center", fontSize: "14px", color: "var(--color-label-secondary)" }}>
                <span>Belum punya akun? </span>
                <Link
                  href="/auth/register"
                  style={{ color: "var(--color-brand)", fontWeight: "600", textDecoration: "none" }}
                  onMouseEnter={(e) => (e.currentTarget.style.textDecoration = "underline")}
                  onMouseLeave={(e) => (e.currentTarget.style.textDecoration = "none")}
                >
                  Daftar Sekarang
                </Link>
              </div>
            </div>
            
          </div>
        </div>
      </div>
    </>
  );
}
