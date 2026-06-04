import React, { useState } from "react";
import { ChefHat, Mail, Lock, LogIn, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";

interface LoginPageProps {
  onSuccess: (user: any) => void;
  onNavigateToRegister: () => void;
  onNavigateToLanding: () => void;
}

export default function LoginPage({
  onSuccess,
  onNavigateToRegister,
  onNavigateToLanding
}: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Email format validation helper
  const isValidEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setValidationError(null);

    if (auth && isFirebaseConfigured) {
      try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        if (result.user) {
          onSuccess(result.user);
        }
      } catch (err: any) {
        console.error(err);
        setValidationError(err.message || "Gagal masuk menggunakan Google.");
      } finally {
        setIsLoading(false);
      }
    } else {
      // Offline Simulated Nusantara Identity fallback
      setTimeout(() => {
        const mockUser = {
          uid: "guest-nusantara-99",
          displayName: "Koki Nusantara",
          email: "guest@dapurpintar.id",
          photoURL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80"
        };
        localStorage.setItem("dapurpintar_mock_user", JSON.stringify(mockUser));
        onSuccess(mockUser);
        setIsLoading(false);
      }, 700);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Client-side validations
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setValidationError("Harap masukkan alamat email Anda.");
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setValidationError("Format alamat email tidak valid.");
      return;
    }
    if (!password) {
      setValidationError("Harap masukkan kata sandi Anda.");
      return;
    }
    if (password.length < 6) {
      setValidationError("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }

    setIsLoading(true);

    if (auth && isFirebaseConfigured) {
      try {
        const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
        if (result.user) {
          onSuccess(result.user);
        }
      } catch (err: any) {
        console.error(err);
        // Translate common Firebase Auth errors
        const code = err.code || "";
        if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
          setValidationError("Alamat email atau kata sandi salah. Silakan periksa kembali.");
        } else if (code === "auth/too-many-requests") {
          setValidationError("Terlalu banyak percobaan masuk yang salah. Silakan coba beberapa saat lagi.");
        } else {
          setValidationError("Gagal masuk. Pastikan email dan kata sandi Anda benar.");
        }
      } finally {
        setIsLoading(false);
      }
    } else {
      // Local Mock Users check
      setTimeout(() => {
        try {
          const rawUsers = localStorage.getItem("dapurpintar_users") || "[]";
          const users = JSON.parse(rawUsers);
          const matchedUser = users.find(
            (u: any) => u.email.toLowerCase() === cleanEmail.toLowerCase() && u.password === password
          );

          if (matchedUser) {
            const sessionUser = {
              uid: matchedUser.uid,
              displayName: matchedUser.displayName,
              email: matchedUser.email,
              photoURL: matchedUser.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80"
            };
            localStorage.setItem("dapurpintar_mock_user", JSON.stringify(sessionUser));
            onSuccess(sessionUser);
          } else {
            // Default built-in credential fallback if no self-registered mock matches
            if (cleanEmail.toLowerCase() === "guest@dapurpintar.id" && password === "dapur123") {
              const sessionUser = {
                uid: "guest-nusantara-99",
                displayName: "Koki Nusantara",
                email: "guest@dapurpintar.id",
                photoURL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80"
              };
              localStorage.setItem("dapurpintar_mock_user", JSON.stringify(sessionUser));
              onSuccess(sessionUser);
            } else {
              setValidationError("Alamat email atau kata sandi simulasian salah. (Untuk tamu coba: guest@dapurpintar.id / dapur123 atau daftarkan akun baru)");
            }
          }
        } catch (error) {
          setValidationError("Terjadi kesalahan sistem saat membaca database simulasi.");
        } finally {
          setIsLoading(false);
        }
      }, 600);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] flex flex-col items-center justify-center p-6 antialiased select-none">
      {/* Back button */}
      <div className="w-full max-w-sm mb-4">
        <button
          onClick={onNavigateToLanding}
          className="flex items-center gap-1 text-xs font-bold text-[#6D6D72] hover:text-[#1C1C1E] transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Kembali ke Halaman Utama</span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md bg-white border border-[#E5E5EA] rounded-3xl p-6 shadow-sm flex flex-col gap-5"
      >
        {/* Brand identity */}
        <div className="flex flex-col items-center text-center gap-1.5">
          <div className="w-11 h-11 bg-[#34C759] rounded-xl flex items-center justify-center text-white shadow-md shadow-[#34C759]/15">
            <ChefHat size={22} className="stroke-[2.5]" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-gray-950 font-sans mt-1">Masuk Dapur</h2>
          <p className="text-xs text-[#AEAEB2] font-semibold tracking-wider uppercase">Masak Nusantara Cerdas</p>
        </div>

        {/* Validation Errors banner */}
        {validationError && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 text-left"
          >
            <AlertCircle className="text-[#FF3B30] shrink-0 mt-0.5" size={17} />
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-red-900 font-sans">Gagal Autentikasi</h4>
              <p className="text-xs text-red-700 leading-relaxed mt-0.5 font-sans whitespace-pre-line">{validationError}</p>
            </div>
          </motion.div>
        )}

        {/* Form elements */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="resep.lokal@dapurpintar.id"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#F2F2F7] border border-transparent focus:border-[#34C759]/30 focus:bg-white pl-10.5 pr-4 text-sm font-sans focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Kata Sandi</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#F2F2F7] border border-transparent focus:border-[#34C759]/30 focus:bg-white pl-10.5 pr-4 text-sm font-sans focus:outline-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full h-11.5 rounded-xl text-sm font-bold text-white shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2 transition-all ${
              isLoading
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#34C759] hover:bg-[#2db04e] active:scale-[99%]"
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin text-gray-500" />
                <span>Memproses...</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span>Masuk Sekarang</span>
              </>
            )}
          </button>
        </form>

        <div className="relative flex items-center justify-center my-1 select-none">
          <div className="absolute inset-0 border-t border-gray-150" />
          <span className="relative bg-white px-3 text-[10px] uppercase font-bold text-[#AEAEB2] tracking-widest leading-none font-mono">ATAU</span>
        </div>

        {/* Auth Provider: Google button */}
        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          style={{ height: '46px', borderColor: '#DADCE0' }}
          className="w-full rounded-xl border bg-white hover:bg-[#F8F9FA] text-[#3C4043] flex items-center justify-center gap-3 transition-all shadow-sm cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-[20px] h-[20px] shrink-0">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <span className="font-sans font-medium text-sm text-[#3C4043]">Lanjutkan dengan Google</span>
        </button>

        {/* Switch screen options */}
        <div className="text-center font-sans text-xs mt-1 text-[#6D6D72]">
          Belum punya akun?{" "}
          <button
            onClick={onNavigateToRegister}
            className="text-[#34C759] font-bold hover:underline bg-transparent cursor-pointer"
          >
            Daftar gratis sekarang
          </button>
        </div>
      </motion.div>
    </div>
  );
}
