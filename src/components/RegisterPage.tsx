import React, { useState } from "react";
import { ChefHat, Mail, Lock, User, UserPlus, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";

interface RegisterPageProps {
  onSuccess: (user: any) => void;
  onNavigateToLogin: () => void;
  onNavigateToLanding: () => void;
}

export default function RegisterPage({
  onSuccess,
  onNavigateToLogin,
  onNavigateToLanding
}: RegisterPageProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Email format validation helper
  const isValidEmail = (val: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Client-side validations
    const cleanName = fullName.trim();
    if (!cleanName) {
      setValidationError("Harap masukkan nama lengkap Anda.");
      return;
    }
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
      setValidationError("Harap tentukan kata sandi Anda.");
      return;
    }
    if (password.length < 6) {
      setValidationError("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setValidationError("Konfirmasi kata sandi tidak cocok. Silakan pastikan keduanya sama.");
      return;
    }

    setIsLoading(true);

    if (auth && isFirebaseConfigured) {
      try {
        const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (result.user) {
          // Update the user details with name and default avatar
          await updateProfile(result.user, {
            displayName: cleanName,
            photoURL: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&h=120&q=80"
          });
          onSuccess(result.user);
        }
      } catch (err: any) {
        console.error(err);
        const code = err.code || "";
        if (code === "auth/email-already-in-use") {
          setValidationError("Alamat email ini sudah terdaftar. Silakan gunakan email lain atau masuk.");
        } else if (code === "auth/invalid-email") {
          setValidationError("Format alamat email tidak diperbolehkan.");
        } else if (code === "auth/weak-password") {
          setValidationError("Kata sandi terlalu lemah. Gunakan kombinasi huruf dan angka.");
        } else {
          setValidationError(err.message || "Gagal membuat akun baru.");
        }
      } finally {
        setIsLoading(false);
      }
    } else {
      // Local Mock Database simulation writing
      setTimeout(() => {
        try {
          const rawUsers = localStorage.getItem("dapurpintar_users") || "[]";
          const users = JSON.parse(rawUsers);

          // Check if mock user already exists
          const exists = users.some((u: any) => u.email.toLowerCase() === cleanEmail.toLowerCase());
          if (exists) {
            setValidationError("Alamat email ini sudah terdaftar dalam sirkuit simulasi.");
            setIsLoading(false);
            return;
          }

          // Write new credentials
          const newId = `usr-${Date.now()}`;
          const newMockUser = {
            uid: newId,
            displayName: cleanName,
            email: cleanEmail,
            photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80",
            password: password
          };
          users.push(newMockUser);
          localStorage.setItem("dapurpintar_users", JSON.stringify(users));

          // Log user in
          const sessionUser = {
            uid: newId,
            displayName: cleanName,
            email: cleanEmail,
            photoURL: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80"
          };
          localStorage.setItem("dapurpintar_mock_user", JSON.stringify(sessionUser));
          onSuccess(sessionUser);
        } catch (error) {
          setValidationError("Gagal menyimpan data simulasi baru ke sistem.");
        } finally {
          setIsLoading(false);
        }
      }, 700);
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
          <h2 className="text-xl font-bold tracking-tight text-gray-950 font-sans mt-1">Daftar Akun Baru</h2>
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
              <h4 className="text-xs font-bold text-red-900 font-sans">Gagal Daftar</h4>
              <p className="text-xs text-red-700 leading-relaxed mt-0.5 font-sans whitespace-pre-line">{validationError}</p>
            </div>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4.5">
          {/* Full Name */}
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Nama Lengkap</label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="register-name-input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="re. Koki Nusantara"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#F2F2F7] border border-transparent focus:border-[#34C759]/30 focus:bg-white pl-10.5 pr-4 text-sm font-sans focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Email Address */}
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="resep.lokal@dapurpintar.id"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#F2F2F7] border border-transparent focus:border-[#34C759]/30 focus:bg-white pl-10.5 pr-4 text-sm font-sans focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Kata Sandi</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#F2F2F7] border border-transparent focus:border-[#34C759]/30 focus:bg-white pl-10.5 pr-4 text-sm font-sans focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider pl-1 font-sans">Ulangi Kata Sandi</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 text-[#AEAEB2]" size={16} />
              <input
                id="register-confirm-password-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Masukkan ulang kata sandi"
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
                <span>Membuat Akun...</span>
              </>
            ) : (
              <>
                <UserPlus size={16} />
                <span>Daftar Akun Baru</span>
              </>
            )}
          </button>
        </form>

        {/* Switch screen options */}
        <div className="text-center font-sans text-xs text-[#6D6D72] mt-1">
          Sudah memiliki akun?{" "}
          <button
            onClick={onNavigateToLogin}
            className="text-[#34C759] font-bold hover:underline bg-transparent cursor-pointer"
          >
            Masuk ke Dapur
          </button>
        </div>
      </motion.div>
    </div>
  );
}
