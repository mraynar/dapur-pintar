import React from "react";
import { ChefHat, Camera, MapPin, MessageCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export default function LandingPage({ onGetStarted, onLogin }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#F2F2F7] flex flex-col font-sans text-[#1C1C1E] antialiased">
      {/* 1. Header Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md saturate-180 border-b border-black/5 h-16 flex items-center justify-between px-3 sm:px-4 lg:px-6 max-w-2xl sm:max-w-3xl lg:max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-[#34C759] rounded-xl flex items-center justify-center text-white shadow-md shadow-[#34C759]/20">
            <ChefHat size={19} className="stroke-[2.5]" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#1C1C1E]">DapurPintar</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onLogin}
            className="text-sm font-semibold text-[#34C759] hover:text-[#2db04e] px-4 py-2 rounded-full transition-colors cursor-pointer"
          >
            Masuk
          </button>
          <button
            onClick={onGetStarted}
            className="text-sm font-bold bg-[#34C759] hover:bg-[#2db04e] text-white px-5 py-2 rounded-full shadow-sm transition-colors cursor-pointer"
          >
            Daftar
          </button>
        </div>
      </header>

      {/* 2. Main Content Wrapper */}
      <main className="flex-1 max-w-2xl sm:max-w-3xl lg:max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 py-10 md:py-16 flex flex-col gap-12 z-10 w-full">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center flex flex-col items-center gap-5 mt-4"
        >
          <div className="inline-flex items-center gap-1.5 bg-[#E8F8ED] text-[#1E7A34] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Dapur Pintar Nusantara
          </div>
          <h1 className="text-3.5xl md:text-5xl font-black tracking-tight text-gray-950 font-sans leading-tight max-w-2xl">
            Dari bahan yang ada, <span className="text-[#34C759]">jadi masakan yang lezat</span>
          </h1>
          <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-full border border-blue-200">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            Ditenagai Google Gemini AI
          </div>
          <p className="text-base text-[#6D6D72] leading-relaxed max-w-2xl mt-1 font-sans">
            Dapur Pintar membaca bahan yang kamu punya lewat teks, suara, atau foto lalu Gemini AI merekomendasikan resep yang bisa kamu masak sekarang.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs sm:max-w-md mt-4 justify-center">
            <button
              onClick={onGetStarted}
              className="bg-[#34C759] hover:bg-[#2db04e] text-white font-bold h-13 px-8 rounded-2xl cursor-pointer transition-all shadow-md shadow-[#34C759]/20 flex items-center justify-center gap-2 text-[15px]"
            >
              <span>Mulai Memasak</span>
              <ArrowRight size={16} />
            </button>
           
          </div>

          {/* Google Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-[11px] font-semibold text-gray-500">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              Gemini AI
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              Cloud Run
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Google for Developers
            </span>
          </div>
        </motion.div>

        {/* 3 Core Propositions Layout */}
        <div className="flex flex-col gap-5 mt-4">
          <div className="text-center sm:text-left px-1">
            <h2 className="text-xs font-bold text-[#AEAEB2] uppercase tracking-widest leading-none">FITUR UNGGULAN</h2>
            <p className="text-[21px] font-bold text-gray-950 mt-1 font-sans tracking-tight">Eksplorasi Memasak Lebih Pintar</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Camera */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-white border border-[#E5E5EA] rounded-3xl p-6 shadow-sm flex flex-col gap-4"
            >
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500 shrink-0 shadow-inner">
                <Camera size={22} className="stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1C1C1E] font-sans">Foto Bahan, Gemini Kenali</h3>
                <p className="text-xs text-[#6D6D72] leading-relaxed font-sans">
                  Arahkan kamera ke kulkas atau meja dapur. Gemini AI mengidentifikasi semua bahan secara otomatis.
                </p>
              </div>
            </motion.div>

            {/* Card 2: MapPin */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="bg-white border border-[#E5E5EA] rounded-3xl p-6 shadow-sm flex flex-col gap-4"
            >
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500 shrink-0 shadow-inner">
                <MapPin size={22} className="stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1C1C1E] font-sans">Masakan Khas Daerahmu</h3>
                <p className="text-xs text-[#6D6D72] leading-relaxed font-sans">
                  Lokasi terdeteksi otomatis. Gemini merekomendasikan resep lokal yang bisa kamu buat dari bahan yang ada.
                </p>
              </div>
            </motion.div>

            {/* Card 3: MessageCircle */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="bg-white border border-[#E5E5EA] rounded-3xl p-6 shadow-sm flex flex-col gap-4"
            >
              <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-500 shrink-0 shadow-inner">
                <MessageCircle size={22} className="stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1C1C1E] font-sans">Tanya Gemini Sambil Memasak</h3>
                <p className="text-xs text-[#6D6D72] leading-relaxed font-sans">
                  Punya pertanyaan di tengah masak? Ngobrol langsung dengan AI — suara atau teks, tanpa keluar dari resep.
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Value Prop Checklist */}
        <div className="bg-white border border-[#E5E5EA] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col gap-5">
          <div className="space-y-1">
            <h3 className="text-[17px] font-bold text-gray-950">Mengapa Memilih DapurPintar?</h3>
            <p className="text-xs text-[#6D6D72] leading-relaxed">
              DapurPintar menggabungkan keunggulan data kuliner nusantara dengan model AI tercanggih demi hasil resep masakan yang lezat, bernutrisi, dan sehat.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            {[
              "Gratis & Tanpa Iklan",
              "Sarat Masakan Nusantara & Minuman Herbal",
              "UI Ringan, Bersih & Profesional",
              "Pelacak Kandungan Gizi & Kalori",
              "Pencarian Instan Bermacam Format",
              "Keamanan Data & Privasi Terjamin"
            ].map((text, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs font-semibold text-[#1C1C1E]">
                <CheckCircle2 size={16} className="text-[#34C759] shrink-0" />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer block */}
      <footer className="bg-white border-t border-black/5 py-8 mt-10">
        <div className="max-w-2xl sm:max-w-3xl lg:max-w-5xl mx-auto px-3 sm:px-4 lg:px-6 text-center space-y-2">
          <span className="text-xs font-semibold text-[#AEAEB2] tracking-wider uppercase">DapurPintar © 2026</span>
          <p className="text-[10px] text-[#AEAEB2] max-w-md mx-auto leading-normal">
            Dibuat dengan Gemini API & Google Cloud Run · #JuaraVibeCoding 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
