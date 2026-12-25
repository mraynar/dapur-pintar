"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  ChefHat,
  Mic,
  Compass,
  Calendar,
  Heart,
  ArrowRight,
  Check,
  ChevronDown,
  Flame,
  Camera,
  MapPin,
  Star
} from "lucide-react";

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  /* ── Scroll Reveal ── */
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const stats = [
    { value: "10k+", label: "Rekomendasi AI Harian" },
    { value: "98.4%", label: "Akurasi Gemini Vision" },
    { value: "4.9/5", label: "Kepuasan Pengguna" }
  ];

  const features = [
    {
      icon: <Camera className="w-5 h-5" style={{ color: "var(--color-brand)" }} />,
      title: "Pindai Bahan Instan",
      description: "Ambil foto bahan masakan di dapurmu. AI mendeteksi, mengategorikan, dan menyusun daftarnya dalam hitungan detik."
    },
    {
      icon: <Mic className="w-5 h-5" style={{ color: "var(--color-accent)" }} />,
      title: "Asisten Suara Hands-free",
      description: "Masak tanpa menodai layar ponsel. Cukup navigasikan petunjuk langkah demi langkah menggunakan perintah suara Anda."
    },
    {
      icon: <Compass className="w-5 h-5" style={{ color: "var(--color-info)" }} />,
      title: "Resep Berbasis Geografi",
      description: "Rekomendasi disesuaikan dengan rempah khas Nusantara di wilayah tempat tinggal Anda untuk rasa orisinal."
    },
    {
      icon: <Flame className="w-5 h-5" style={{ color: "var(--color-error)" }} />,
      title: "Nutrisi Terintegrasi",
      description: "Visualisasi makro nutrisi lengkap (karbohidrat, lemak, protein, kalori) untuk mendukung gaya hidup sehat."
    },
    {
      icon: <Calendar className="w-5 h-5" style={{ color: "var(--color-brand)" }} />,
      title: "Notion-like Meal Planner",
      description: "Jadwalkan rencana menu harian Anda secara terstruktur untuk mengantisipasi limbah makanan rumah tangga."
    },
    {
      icon: <Heart className="w-5 h-5" style={{ color: "var(--color-error)" }} />,
      title: "Koleksi Favorit Kategori",
      description: "Kelompokkan resep yang paling disukai keluarga ke dalam folder kustomisasi sesuai kebutuhan Anda."
    }
  ];

  const testimonials = [
    {
      quote: "Sangat membantu sewaktu isi kulkas tinggal sedikit tapi malas belanja. Rekomendasi resep nusantaranya sangat cocok di lidah.",
      name: "Rian Kartowibowo",
      role: "Blogger & Ibu Rumah Tangga",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
    },
    {
      quote: "Fitur voice command-nya jempolan. Tangan saya sering kotor saat menguleni adonan, tapi saya tetap bisa pindah langkah resep dengan suara.",
      name: "Siti Rahmawati",
      role: "Home Baker",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80"
    },
    {
      quote: "DapurPintar bukan sekadar direktori resep. Rekomendasi AI mendeteksi bahan lokal dengan sangat presisi, menghemat waktu belanja mingguan.",
      name: "Budi Prasetyo",
      role: "Pegawai Swasta",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
    }
  ];

  const faqs = [
    {
      q: "Bagaimana cara DapurPintar merekomendasikan resep?",
      a: "DapurPintar mendeteksi bahan yang Anda miliki (baik melalui pemindaian foto kamera, suara, atau input teks) lalu menggunakan kecerdasan Gemini 1.5 Flash untuk merekomendasikan hidangan Nusantara yang lezat sesuai bahan aktif tersebut."
    },
    {
      q: "Apakah asisten panduan suara bekerja secara offline?",
      a: "Fitur kontrol suara menggunakan Web Speech API bawaan peramban Anda. Anda memerlukan jaringan internet yang stabil agar mesin pengenal suara kami dapat menerjemahkan instruksi Anda dengan akurasi tinggi."
    },
    {
      q: "Bagaimana fitur deteksi foto (Gemini Vision) bekerja?",
      a: "Cukup unggah foto bahan-bahan yang ada di atas meja dapur Anda. Model vision Gemini 1.5 Flash akan memproses visual tersebut untuk mengidentifikasi sayuran, protein, dan bumbu instan secara otomatis."
    },
    {
      q: "Apakah saya perlu membayar untuk menggunakan DapurPintar?",
      a: "Seluruh fitur utama DapurPintar—mulai dari deteksi bahan AI, rekomendasi resep masakan Nusantara, hingga asisten suara—dapat diakses secara gratis. Kami berkomitmen menyediakan asisten kuliner terbaik bagi semua keluarga Indonesia."
    }
  ];

  return (
    <div className="min-h-screen ios-page-enter" style={{ backgroundColor: "var(--color-bg-primary)", height: "100vh", overflowY: "scroll", scrollSnapType: "y mandatory" }}>

      {/* ── 1. NAVIGATION ── */}
      <header className="ios-nav-header">
        <div className="flex items-center gap-2.5">
          <div className="ios-nav-logo">
            <ChefHat className="w-4 h-4 text-white" />
          </div>
          <span className="ios-nav-brand-name">
            Dapur<span style={{ color: "var(--color-brand)" }}>Pintar</span>
          </span>
        </div>

        <nav className="hidden md:flex items-center" style={{ gap: "var(--space-6)" }}>
          <a href="#fitur" className="ios-nav-link">Fitur Utama</a>
          <a href="#cara-kerja" className="ios-nav-link">Cara Kerja</a>
          <a href="#testimoni" className="ios-nav-link">Testimoni</a>
          <a href="#faq" className="ios-nav-link">FAQ</a>
        </nav>

        <div className="flex items-center" style={{ gap: "var(--space-3)" }}>
          <Link href="/auth/login" className="ios-btn-ghost ios-btn-small" style={{ fontSize: "15px", fontWeight: "var(--weight-semibold)" }}>
            Masuk
          </Link>
          <Link href="/auth/register" className="ios-btn-pill-cta">
            Mulai Sekarang
          </Link>
        </div>
      </header>

      {/* ── 2. HERO ── */}
      <section className="ios-section w-full" style={{ height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="grid lg:grid-cols-12" style={{ gap: "var(--space-12)", alignItems: "center" }}>

          {/* Left Text Panel */}
          <div className="lg:col-span-6 flex flex-col" style={{ gap: "var(--space-6)" }}>
            <div className="self-start ios-tag-brand">
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--color-brand)", marginRight: "var(--space-2)" }} />
              <span>Google JuaraVibeCoding 2026 Project</span>
            </div>

            <h1 className="ios-section-title" style={{ fontSize: "var(--text-large-title)" }}>
              Dari bahan seadanya,<br />
              jadi hidangan <span style={{ color: "var(--color-brand)" }}>istimewa</span>.
            </h1>

            <p className="ios-section-subtitle" style={{ maxWidth: "560px" }}>
              Cukup tunjukkan bahan makanan yang Anda miliki saat ini. AI asisten masak Nusantara kami akan mendeteksi bahan secara instan, mencarikan resep terbaik, dan memandu proses memasak Anda bebas sentuh.
            </p>

            <div className="flex flex-col sm:flex-row" style={{ gap: "var(--space-3)", paddingTop: "var(--space-2)" }}>
              <Link href="/auth/register" className="ios-btn-primary flex items-center justify-center" style={{ gap: "var(--space-2)" }}>
                <span>Mulai Masak Gratis</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/auth/login" className="ios-btn-secondary flex items-center justify-center">
                <span>Coba Demo Sistem</span>
              </Link>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3" style={{ gap: "var(--space-4)", paddingTop: "var(--space-8)", borderTop: "0.5px solid var(--color-separator)" }}>
              {stats.map((stat, i) => (
                <div key={i} className="flex flex-col" style={{ gap: "var(--space-1)" }}>
                  <p style={{ fontSize: "var(--text-title-2)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{stat.value}</p>
                  <p style={{ fontSize: "var(--text-caption)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: App Mockup Card */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-lg ios-card-elevated flex flex-col" style={{ gap: "var(--space-4)", padding: "var(--space-6)" }}>

              {/* Fake Browser Bar */}
              <div className="flex items-center justify-between" style={{ paddingBottom: "var(--space-3)", borderBottom: "0.5px solid var(--color-separator)" }}>
                <div className="flex items-center animate-pulse" style={{ gap: "var(--space-1)" }}>
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--color-error)" }} />
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--color-warning)" }} />
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "var(--color-success)" }} />
                </div>
                <div className="font-mono text-center" style={{ padding: "2px var(--space-4)", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-bg-primary)", fontSize: "10px", color: "var(--color-label-secondary)" }}>
                  dapurpintar.id/home
                </div>
                <div className="w-6" />
              </div>

              {/* Mockup Content */}
              <div className="flex flex-col" style={{ gap: "var(--space-4)" }}>

                {/* Geolocation Tag — shadow only, no border */}
                <div className="flex items-center justify-between" style={{ padding: "var(--space-3)", borderRadius: "var(--radius-lg)", backgroundColor: "var(--color-brand-tint)", boxShadow: "var(--shadow-xs)" }}>
                  <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
                    <MapPin className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
                    <div className="text-left" style={{ lineHeight: "var(--leading-tight)" }}>
                      <p style={{ fontSize: "8px", fontWeight: "var(--weight-bold)", color: "var(--color-brand)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Lokasi Terdeteksi</p>
                      <p style={{ fontSize: "var(--text-caption)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Yogyakarta, D.I. Yogyakarta</p>
                    </div>
                  </div>
                  <span className="ios-tag-brand" style={{ fontSize: "9px", padding: "2px 8px" }}>Bahan Lokal Aktif</span>
                </div>

                {/* Detected Ingredients */}
                <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
                  <p style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Bahan Tersedia (Deteksi AI)</p>
                  <div className="flex flex-wrap" style={{ gap: "6px" }}>
                    {["Tempe", "Cabai Rawit", "Bawang Merah", "Kecap Manis", "Daun Jeruk"].map((ing, i) => (
                      <span key={i} className="ios-tag-default flex items-center" style={{ gap: "var(--space-1)", padding: "4px 10px" }}>
                        <Check className="w-3 h-3" style={{ color: "var(--color-brand)" }} />
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Recipe Card Inset */}
                <div className="ios-card-inset flex flex-col" style={{ gap: "var(--space-3)" }}>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="ios-tag-amber" style={{ fontSize: "9px", padding: "2px 8px" }}>Rekomendasi Spesial</span>
                      <h4 style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", marginTop: "var(--space-1)" }}>Tempe Oreg Basah Khas Jawa</h4>
                    </div>
                    <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-brand)" }}>Kecocokan 96%</span>
                  </div>

                  <div className="grid grid-cols-3" style={{ gap: "var(--space-2)", padding: "var(--space-2) 0", borderTop: "0.5px solid var(--color-separator)", borderBottom: "0.5px solid var(--color-separator)" }}>
                    {[["Persiapan", "10 Menit"], ["Memasak", "15 Menit"], ["Kesulitan", "Mudah"]].map(([label, val], i) => (
                      <div key={i} className="text-center">
                        <p style={{ fontSize: "9px", color: "var(--color-label-secondary)" }}>{label}</p>
                        <p style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: i === 2 ? "var(--color-success)" : "var(--color-label-primary)" }}>{val}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between" style={{ paddingTop: "var(--space-1)" }}>
                    <span style={{ fontSize: "10px", color: "var(--color-label-secondary)" }}>Kebutuhan Ekstra: Garam, Gula, Air</span>
                    <button className="ios-btn-primary ios-btn-small" style={{ height: "30px", padding: "0 12px" }}>
                      Mulai Masak
                    </button>
                  </div>
                </div>

                {/* Sari Voice HUD */}
                <div className="flex items-center" style={{ gap: "var(--space-3)", padding: "var(--space-3)", borderRadius: "var(--radius-lg)", backgroundColor: "var(--color-label-primary)", color: "var(--color-label-inverted)", boxShadow: "var(--shadow-md)" }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center animate-pulse" style={{ backgroundColor: "var(--color-brand)" }}>
                    <Mic className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: "8px", fontWeight: "var(--weight-bold)", color: "var(--color-brand-tint)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Asisten Suara Aktif</p>
                    <p style={{ fontSize: "var(--text-caption)", fontWeight: "var(--weight-medium)", color: "var(--color-label-inverted)", opacity: 0.9, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>&ldquo;Katakan &apos;Lanjut&apos; untuk instruksi potong tempe...&rdquo;</p>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. FEATURES ── */}
      <section id="fitur" className="w-full" style={{ backgroundColor: "var(--color-bg-secondary)", borderTop: "0.5px solid var(--color-separator)", borderBottom: "0.5px solid var(--color-separator)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section reveal">
          <div className="ios-section-header">
            <span className="ios-section-label">Manfaat Masak</span>
            <h2 className="ios-section-title">Fitur Cerdas untuk Dapur Modern</h2>
            <p className="ios-section-subtitle">
              Segala kemudahan memasak masakan Nusantara dirancang secara apik, memberikan kemudahan visual yang belum pernah ada sebelumnya.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3" style={{ gap: "var(--space-6)" }}>
            {features.map((feat, i) => (
              <div
                key={i}
                className="ios-card-standard ios-card-clickable flex flex-col"
                style={{ gap: "var(--space-3)", padding: "var(--space-6)", backgroundColor: "var(--color-bg-primary)" }}
              >
                {/* Icon container — shadow only, no border */}
                <div className="w-10 h-10 rounded-[10px] flex items-center justify-center" style={{ backgroundColor: "var(--color-bg-secondary)", boxShadow: "var(--shadow-sm)" }}>
                  {feat.icon}
                </div>
                <h3 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{feat.title}</h3>
                <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. HOW IT WORKS ── */}
      <section id="cara-kerja" className="w-full" style={{ backgroundColor: "var(--color-bg-primary)", borderBottom: "0.5px solid var(--color-separator)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section reveal">
          <div className="ios-section-header" style={{ marginBottom: "var(--space-16)" }}>
            <span className="ios-section-label">Alur Masak</span>
            <h2 className="ios-section-title">Cara Kerja DapurPintar</h2>
            <p className="ios-section-subtitle">
              Hanya membutuhkan tiga langkah sederhana untuk menyajikan masakan sehat dari dapur Anda.
            </p>
          </div>

          <div className="grid md:grid-cols-3" style={{ gap: "var(--space-8)" }}>
            {[
              { step: "1", title: "Input Bahan", desc: "Pindai isi kulkas Anda melalui foto kamera, ucapkan bahan Anda, atau tulis manual lewat search bar.", color: "var(--color-brand)" },
              { step: "2", title: "Dapatkan Resep AI", desc: "Gemini AI menyusun opsi resep Nusantara terbaik lengkap dengan takaran nutrisi dan kecocokan bumbu lokal.", color: "var(--color-accent)" },
              { step: "3", title: "Masak Hands-Free", desc: "Aktifkan panduan suara interaktif Sari. Memasak lebih higienis tanpa harus memegang layar gadget Anda.", color: "var(--color-info)" }
            ].map((step, idx) => (
              <div key={idx} className="relative z-10 flex flex-col items-start" style={{ gap: "var(--space-4)" }}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white" style={{ backgroundColor: step.color, boxShadow: "var(--shadow-sm)" }}>
                  {step.step}
                </div>
                <h3 style={{ fontSize: "var(--text-title-3)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{step.title}</h3>
                <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", maxWidth: "280px" }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. TESTIMONIALS ── */}
      <section id="testimoni" className="w-full" style={{ backgroundColor: "var(--color-bg-secondary)", borderBottom: "0.5px solid var(--color-separator)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section reveal">
          <div className="ios-section-header">
            <span className="ios-section-label">Ulasan Pengguna</span>
            <h2 className="ios-section-title">Kata Mereka Tentang Kami</h2>
            <p className="ios-section-subtitle">
              Pengalaman nyata dari pengguna yang telah mengubah cara mereka mengelola dapur harian.
            </p>
          </div>

          <div className="grid md:grid-cols-3" style={{ gap: "var(--space-6)" }}>
            {testimonials.map((test, i) => (
              <div key={i} className="ios-card-standard flex flex-col justify-between" style={{ gap: "var(--space-6)", backgroundColor: "var(--color-bg-primary)" }}>
                <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
                  <div className="flex" style={{ gap: "2px" }}>
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" style={{ color: "var(--color-warning)" }} />
                    ))}
                  </div>
                  <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", fontStyle: "italic" }}>
                    &ldquo;{test.quote}&rdquo;
                  </p>
                </div>
                <div className="flex items-center" style={{ gap: "var(--space-3)" }}>
                  <img src={test.avatar} alt={test.name} className="w-8 h-8 rounded-full object-cover" style={{ boxShadow: "var(--shadow-xs)" }} />
                  <div>
                    <h4 style={{ fontSize: "var(--text-caption)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{test.name}</h4>
                    <p style={{ fontSize: "10px", color: "var(--color-label-secondary)" }}>{test.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 6. FAQ ── */}
      <section id="faq" className="w-full" style={{ backgroundColor: "var(--color-bg-primary)", borderBottom: "0.5px solid var(--color-separator)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section reveal" style={{ maxWidth: "800px" }}>
          <div className="ios-section-header" style={{ textAlign: "center", alignItems: "center" }}>
            <span className="ios-section-label">FAQ Bantuan</span>
            <h2 className="ios-section-title">Tanya Jawab</h2>
            <p className="ios-section-subtitle" style={{ textAlign: "center" }}>Informasi selengkapnya mengenai platform asisten memasak DapurPintar.</p>
          </div>

          <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div key={i} className="ios-card-standard flex flex-col" style={{ padding: "0", overflow: "hidden" }}>
                  <button
                    onClick={() => toggleFaq(i)}
                    className="w-full flex items-center justify-between text-left"
                    style={{ padding: "var(--space-4) var(--space-5)", background: "transparent", border: "none", outline: "none", cursor: "pointer" }}
                  >
                    <span style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>{faq.q}</span>
                    <ChevronDown className="w-4 h-4 shrink-0" style={{ color: "var(--color-label-secondary)", transition: "transform var(--duration-base) var(--ease-ios)", transform: isOpen ? "rotate(180deg)" : "none" }} />
                  </button>

                  {isOpen && (
                    <div style={{ padding: "0 var(--space-5) var(--space-4)", fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", borderTop: "0.5px solid var(--color-separator)", paddingTop: "var(--space-3)" }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 7. CTA BANNER ── */}
      <section className="w-full" style={{ backgroundColor: "var(--color-bg-secondary)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section reveal">
          <div className="ios-card-elevated flex flex-col items-center text-center relative overflow-hidden" style={{ padding: "var(--space-10) var(--space-8)", backgroundColor: "var(--color-label-primary)", color: "var(--color-label-inverted)" }}>
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none" style={{ backgroundColor: "var(--color-brand)" }} />
            <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full blur-3xl opacity-10 pointer-events-none" style={{ backgroundColor: "var(--color-accent)" }} />

            <div className="relative z-10 flex flex-col items-center" style={{ gap: "var(--space-4)" }}>
              <h2 style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", letterSpacing: "var(--tracking-snug)" }}>
                Mulai Memasak Cerdas Nusantara Hari Ini
              </h2>
              <p style={{ fontSize: "var(--text-body)", opacity: 0.8, maxWidth: "560px", lineHeight: "var(--leading-normal)" }}>
                Gabung dengan ribuan koki rumahan Indonesia yang telah menghemat waktu belanja dan memasak dengan petunjuk interaktif.
              </p>
              <div style={{ paddingTop: "var(--space-2)" }}>
                <Link href="/auth/register" className="ios-btn-primary">
                  Daftar Akun Gratis Sekarang
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 8. FOOTER ── */}
      <footer className="w-full" style={{ backgroundColor: "var(--color-bg-secondary)", borderTop: "0.5px solid var(--color-separator)", height: "100vh", overflow: "hidden", scrollSnapAlign: "start", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        <div className="ios-section grid grid-cols-2 md:grid-cols-5" style={{ gap: "var(--space-8)", marginBottom: "var(--space-12)" }}>

          <div className="col-span-2 flex flex-col" style={{ gap: "var(--space-4)" }}>
            <div className="flex items-center gap-2.5">
              <div className="ios-nav-logo">
                <ChefHat className="w-4 h-4 text-white" />
              </div>
              <span className="ios-nav-brand-name">
                Dapur<span style={{ color: "var(--color-brand)" }}>Pintar</span>
              </span>
            </div>
            <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", maxWidth: "340px" }}>
              Asisten memasak berbasis AI terdepan di Indonesia. Kami membantu Anda meracik masakan terbaik dari bahan seadanya di dapur Anda.
            </p>
          </div>

          <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
            <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Platform</h4>
            <ul className="flex flex-col" style={{ gap: "var(--space-2)", fontSize: "var(--text-caption)", color: "var(--color-label-secondary)" }}>
              <li><a href="#fitur" className="ios-nav-link" style={{ fontSize: "inherit" }}>Fitur Utama</a></li>
              <li><a href="#cara-kerja" className="ios-nav-link" style={{ fontSize: "inherit" }}>Cara Kerja</a></li>
              <li><a href="#testimoni" className="ios-nav-link" style={{ fontSize: "inherit" }}>Testimoni</a></li>
              <li><Link href="/auth/login" className="ios-nav-link" style={{ fontSize: "inherit" }}>Masuk Aplikasi</Link></li>
            </ul>
          </div>

          <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
            <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Legalitas</h4>
            <ul className="flex flex-col" style={{ gap: "var(--space-2)", fontSize: "var(--text-caption)", color: "var(--color-label-secondary)" }}>
              <li><a href="#faq" className="ios-nav-link" style={{ fontSize: "inherit" }}>FAQ Bantuan</a></li>
              <li><span style={{ cursor: "not-allowed", opacity: 0.5 }}>Ketentuan Layanan</span></li>
              <li><span style={{ cursor: "not-allowed", opacity: 0.5 }}>Kebijakan Privasi</span></li>
              <li><span style={{ cursor: "not-allowed", opacity: 0.5 }}>Hubungi Kami</span></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-1 flex flex-col" style={{ gap: "var(--space-3)" }}>
            <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Download Aplikasi</h4>
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <div className="flex items-center" style={{ gap: "var(--space-2)", padding: "6px 12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-label-primary)", color: "var(--color-label-inverted)", cursor: "pointer" }}>
                <ChefHat className="w-4 h-4 text-white shrink-0" />
                <div style={{ textAlign: "left", lineHeight: "1" }}>
                  <p style={{ fontSize: "7px", opacity: 0.6 }}>Download on the</p>
                  <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)" }}>App Store</p>
                </div>
              </div>
              <div className="flex items-center" style={{ gap: "var(--space-2)", padding: "6px 12px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-label-primary)", color: "var(--color-label-inverted)", cursor: "pointer" }}>
                <Sparkles className="w-4 h-4 text-white shrink-0" />
                <div style={{ textAlign: "left", lineHeight: "1" }}>
                  <p style={{ fontSize: "7px", opacity: 0.6 }}>GET IT ON</p>
                  <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)" }}>Google Play</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div className="ios-section" style={{ borderTop: "0.5px solid var(--color-separator)", paddingTop: "var(--space-6)", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--space-4)" }}>
          <p style={{ fontSize: "var(--text-caption)", color: "var(--color-label-secondary)" }}>
            &copy; 2026 DapurPintar — JuaraVibeCoding Project. Dibuat dengan dedikasi penuh di Indonesia.
          </p>
          <div className="flex" style={{ gap: "var(--space-4)", fontSize: "var(--text-caption)" }}>
            <span style={{ cursor: "not-allowed", opacity: 0.6, color: "var(--color-label-secondary)" }}>Instagram</span>
            <span style={{ cursor: "not-allowed", opacity: 0.6, color: "var(--color-label-secondary)" }}>TikTok</span>
            <span style={{ cursor: "not-allowed", opacity: 0.6, color: "var(--color-label-secondary)" }}>YouTube</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
