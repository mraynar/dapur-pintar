"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { AVATAR_LIST } from "@/lib/avatars";
import { ChefHat, Check, Sparkles, Sliders, ShieldCheck, Save, History, Camera, Utensils } from "lucide-react";
import confetti from "canvas-confetti";

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateProfile, recipeHistory, visionScans, cookingSessions, ingredientHistory } = useApp();
  const { userData } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || userData?.displayName || "");
  const [avatarId, setAvatarId] = useState(userData?.avatarId || user?.photoURL || "chef-budi");
  const [avatarFrame, setAvatarFrame] = useState(userData?.avatarFrame || "default");
  const [cookingLevel, setCookingLevel] = useState(userData?.cookingLevel || "Pemula");
  const [dietaryPrefs, setDietaryPrefs] = useState<string[]>(userData?.dietaryPreferences || []);
  const [favCuisines, setFavCuisines] = useState<string[]>(userData?.favoriteCuisines || []);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!user) return null;

  const activeAvatar = AVATAR_LIST.find(a => a.id === avatarId) || AVATAR_LIST[0];
  const levels = ["Pemula / Anak Kos", "Hobi Masak", "Koki Rumah Tangga", "Profesional"];
  const dietaryOptions = ["Halal", "Vegetarian", "Rendah Garam", "Rendah Karbohidrat"];
  const cuisineOptions = ["Sunda", "Jawa", "Padang / Minang", "Betawi", "Bali"];

  const frames = [
    { id: "default", name: "Lingkaran Klasik", borderStyle: "4px solid var(--color-separator-opaque)", shadowStyle: "none" },
    { id: "glow",    name: "Cahaya AI",        borderStyle: "4px solid var(--color-brand)",             shadowStyle: "var(--shadow-brand)" },
    { id: "peach",   name: "Peach Hangat",     borderStyle: "4px solid var(--color-accent)",            shadowStyle: "0 4px 20px rgba(212,129,58,0.2)" }
  ];

  const toggleDietary = (item: string) => {
    setDietaryPrefs(dietaryPrefs.includes(item) ? dietaryPrefs.filter(d => d !== item) : [...dietaryPrefs, item]);
  };

  const toggleCuisine = (item: string) => {
    setFavCuisines(favCuisines.includes(item) ? favCuisines.filter(c => c !== item) : [...favCuisines, item]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);
    const wasAlreadyOnboarded = userData?.isOnboarded;
    await updateProfile({ displayName, avatarId, avatarFrame, cookingLevel, dietaryPreferences: dietaryPrefs, favoriteCuisines: favCuisines, isOnboarded: true });
    setSaveSuccess(true);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    if (!wasAlreadyOnboarded) {
      setTimeout(() => router.push("/home"), 1500);
    } else {
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  const activeFrameData = frames.find(f => f.id === avatarFrame) || frames[0];

  return (
    <div className="flex flex-col" style={{ gap: "var(--space-8)" }}>

      {/* Header */}
      <div>
        <h1 style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-snug)" }}>
          Profil &amp; Preferensi Dapur
        </h1>
        <p style={{ fontSize: "var(--text-subhead)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>
          {!userData?.isOnboarded
            ? "Tentukan karakter kokimu untuk mempersonalisasi rekomendasi asisten AI."
            : "Kustomisasi koki digitalmu dan atur preferensi kuliner sesuai selera."}
        </p>
      </div>

      <form onSubmit={handleSave} className="grid lg:grid-cols-12" style={{ gap: "var(--space-6)", alignItems: "start" }}>

        {/* LEFT: Avatar Builder */}
        <div className="lg:col-span-5 flex flex-col" style={{ gap: "var(--space-6)" }}>
          <div className="ios-card-standard flex flex-col items-center text-center" style={{ gap: "var(--space-5)" }}>
            <div className="flex items-center gap-2 self-start">
              <Sparkles className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
              <h2 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Karakter Koki Kamu</h2>
            </div>

            {/* Avatar Preview */}
            <div className="relative">
              <div
                className="w-28 h-28 rounded-full p-1 flex items-center justify-center transition-all duration-200"
                style={{ backgroundColor: "var(--color-bg-primary)", border: activeFrameData.borderStyle, boxShadow: activeFrameData.shadowStyle }}
                dangerouslySetInnerHTML={{ __html: activeAvatar.svg }}
              />
              <span
                className="absolute bottom-0 right-0 p-1.5 rounded-full text-white flex items-center justify-center"
                style={{ backgroundColor: "var(--color-brand)", boxShadow: "var(--shadow-sm)" }}
              >
                <ChefHat className="w-3.5 h-3.5" />
              </span>
            </div>

            <div>
              <h3 style={{ fontSize: "var(--text-title-3)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{activeAvatar.name}</h3>
              <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>{activeAvatar.role}</p>
            </div>

            {/* Frame Selector */}
            <div className="w-full text-left flex flex-col" style={{ gap: "var(--space-2)" }}>
              <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Pilih Frame Karakter</p>
              <div className="grid grid-cols-3" style={{ gap: "var(--space-2)" }}>
                {frames.map((frame) => {
                  const isSelected = avatarFrame === frame.id;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => setAvatarFrame(frame.id)}
                      style={{
                        height: "36px",
                        padding: "0 var(--space-2)",
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "var(--text-caption)",
                        fontWeight: "var(--weight-bold)",
                        backgroundColor: isSelected ? "var(--color-brand-tint)" : "var(--color-bg-primary)",
                        color: isSelected ? "var(--color-brand)" : "var(--color-label-secondary)",
                        boxShadow: isSelected ? "var(--shadow-sm)" : "none",
                        transition: "all var(--duration-fast) var(--ease-ios)",
                        fontFamily: "var(--font-sans)"
                      }}
                    >
                      {frame.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Avatar Grid — use box-shadow for selected, not CSS border property */}
            <div className="w-full text-left flex flex-col pt-1" style={{ gap: "var(--space-2)" }}>
              <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Koleksi Ilustrasi Koki</p>
              <div className="grid grid-cols-3" style={{ gap: "10px" }}>
                {AVATAR_LIST.map((avatar) => {
                  const isSelected = avatarId === avatar.id;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setAvatarId(avatar.id)}
                      className="flex flex-col items-center justify-center cursor-pointer"
                      style={{
                        padding: "var(--space-3) var(--space-2)",
                        borderRadius: "var(--radius-lg)",
                        backgroundColor: isSelected ? "var(--color-brand-tint)" : "var(--color-bg-primary)",
                        /* SHADOW to indicate selection — never a CSS border property */
                        boxShadow: isSelected ? "inset 0 0 0 1.5px var(--color-brand)" : "none",
                        transition: "all var(--duration-fast) var(--ease-ios)",
                        border: "none"
                      }}
                    >
                      <div className="w-12 h-12" dangerouslySetInnerHTML={{ __html: avatar.svg }} />
                      <span
                        className="truncate w-full text-center"
                        style={{ fontSize: "9px", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", marginTop: "4px" }}
                      >
                        {avatar.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Profile Settings */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="ios-card-standard flex flex-col" style={{ gap: "var(--space-5)" }}>
            <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
              <Sliders className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
              <h2 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Data &amp; Preferensi Kuliner</h2>
            </div>

            {/* Name */}
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <label htmlFor="displayName" className="ios-field-label" style={{ margin: "0" }}>Nama Kamu</label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="ios-input"
              />
            </div>

            {/* Cooking Level */}
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <label className="ios-field-label" style={{ margin: "0" }}>Level Memasak Kamu</label>
              <div className="grid grid-cols-2 md:grid-cols-2" style={{ gap: "var(--space-2)" }}>
                {levels.map(level => {
                  const isSelected = cookingLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setCookingLevel(level)}
                      style={{
                        height: "44px",
                        padding: "0 var(--space-3)",
                        borderRadius: "var(--radius-sm)",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "var(--weight-bold)",
                        backgroundColor: isSelected ? "var(--color-brand-tint)" : "var(--color-bg-primary)",
                        color: isSelected ? "var(--color-brand)" : "var(--color-label-secondary)",
                        boxShadow: isSelected ? "var(--shadow-sm)" : "var(--shadow-xs)",
                        transition: "all var(--duration-fast) var(--ease-ios)",
                        fontFamily: "var(--font-sans)",
                        textAlign: "center"
                      }}
                    >
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dietary Preferences */}
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <label className="ios-field-label" style={{ margin: "0" }}>Kebutuhan Diet Khusus</label>
              <div className="flex flex-wrap" style={{ gap: "6px" }}>
                {dietaryOptions.map((opt) => {
                  const isChecked = dietaryPrefs.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleDietary(opt)}
                      className="flex items-center"
                      style={{
                        height: "36px",
                        padding: "0 14px",
                        borderRadius: "var(--radius-full)",
                        fontSize: "var(--text-footnote)",
                        fontWeight: "var(--weight-semibold)",
                        backgroundColor: isChecked ? "var(--color-brand-tint)" : "var(--color-bg-primary)",
                        color: isChecked ? "var(--color-brand)" : "var(--color-label-secondary)",
                        boxShadow: isChecked ? "inset 0 0 0 1px var(--color-brand)" : "var(--shadow-xs)",
                        border: "none",
                        cursor: "pointer",
                        gap: "4px",
                        transition: "all var(--duration-fast) var(--ease-ios)",
                        fontFamily: "var(--font-sans)"
                      }}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5" />}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Favorite Cuisines */}
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <label className="ios-field-label" style={{ margin: "0" }}>Kategori Masakan Daerah Favorit</label>
              <div className="flex flex-wrap" style={{ gap: "6px" }}>
                {cuisineOptions.map((opt) => {
                  const isChecked = favCuisines.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleCuisine(opt)}
                      className="flex items-center"
                      style={{
                        height: "36px",
                        padding: "0 14px",
                        borderRadius: "var(--radius-full)",
                        fontSize: "var(--text-footnote)",
                        fontWeight: "var(--weight-semibold)",
                        backgroundColor: isChecked ? "var(--color-brand-tint)" : "var(--color-bg-primary)",
                        color: isChecked ? "var(--color-brand)" : "var(--color-label-secondary)",
                        boxShadow: isChecked ? "inset 0 0 0 1px var(--color-brand)" : "var(--shadow-xs)",
                        border: "none",
                        cursor: "pointer",
                        gap: "4px",
                        transition: "all var(--duration-fast) var(--ease-ios)",
                        fontFamily: "var(--font-sans)"
                      }}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5" />}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Success */}
            {saveSuccess && (
              <div className="ios-tag-success flex items-center" style={{ borderRadius: "var(--radius-md)", padding: "var(--space-3)", width: "100%", gap: "var(--space-2)" }}>
                <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--color-success)" }} />
                <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)" }}>Preferensi memasak Anda telah berhasil disimpan!</span>
              </div>
            )}

            <button type="submit" className="ios-btn-primary w-full flex items-center justify-center" style={{ gap: "var(--space-2)" }}>
              <Save className="w-4 h-4" />
              <span>Simpan Profil Preferensi</span>
            </button>
          </div>
        </div>

      </form>

      {/* Riwayat Aktivitas Supabase */}
      <div className="ios-card-standard flex flex-col" style={{ gap: "var(--space-5)", padding: "var(--space-6)" }}>
        <div className="flex items-center justify-between flex-wrap" style={{ gap: "var(--space-2)" }}>
          <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
            <History className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
            <h2 style={{ fontSize: "var(--text-title-3)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
              Riwayat Aktivitas Dapur
            </h2>
          </div>
          <span className="ios-tag-brand" style={{ fontSize: "10px", padding: "2px 10px" }}>
            Tersinkronisasi ke Supabase
          </span>
        </div>

        <div className="grid md:grid-cols-3" style={{ gap: "var(--space-4)" }}>
          {/* Recipe Generation History */}
          <div className="ios-card-inset flex flex-col" style={{ gap: "var(--space-2)" }}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--color-brand)" }} />
                Rekomendasi Resep AI
              </span>
              <span style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>{recipeHistory.length} sesi</span>
            </div>
            {recipeHistory.length === 0 ? (
              <p style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>Belum ada riwayat pencarian resep.</p>
            ) : (
              recipeHistory.slice(0, 4).map((item) => (
                <div key={item.id} style={{ fontSize: "11px", padding: "6px 8px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-bg-primary)" }}>
                  <p style={{ fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
                    {item.ingredients.slice(0, 3).join(", ")}
                  </p>
                  <p style={{ fontSize: "10px", color: "var(--color-label-secondary)" }}>
                    {item.recipes?.length || 0} resep • {item.location_context}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Vision Scans History */}
          <div className="ios-card-inset flex flex-col" style={{ gap: "var(--space-2)" }}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <Camera className="w-3.5 h-3.5" style={{ color: "var(--color-accent)" }} />
                Pindai Bahan Kamera
              </span>
              <span style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>{visionScans.length} scan</span>
            </div>
            {visionScans.length === 0 ? (
              <p style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>Belum ada riwayat pindai foto bahan.</p>
            ) : (
              visionScans.slice(0, 4).map((scan) => (
                <div key={scan.id} style={{ fontSize: "11px", padding: "6px 8px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-bg-primary)" }}>
                  <p style={{ fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
                    {scan.detected_ingredients.slice(0, 4).join(", ")}
                  </p>
                  <p style={{ fontSize: "10px", color: "var(--color-label-secondary)" }}>
                    {new Date(scan.created_at).toLocaleDateString("id-ID")}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Cooking Sessions History */}
          <div className="ios-card-inset flex flex-col" style={{ gap: "var(--space-2)" }}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <Utensils className="w-3.5 h-3.5" style={{ color: "var(--color-success)" }} />
                Sesi Memasak ({ingredientHistory.length} bahan)
              </span>
              <span style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>{cookingSessions.length} sesi</span>
            </div>
            {cookingSessions.length === 0 ? (
              <p style={{ fontSize: "11px", color: "var(--color-label-secondary)" }}>Belum ada riwayat mode memasak.</p>
            ) : (
              cookingSessions.slice(0, 4).map((sess) => (
                <div key={sess.id} style={{ fontSize: "11px", padding: "6px 8px", borderRadius: "var(--radius-sm)", backgroundColor: "var(--color-bg-primary)" }}>
                  <p style={{ fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
                    {sess.recipe_title}
                  </p>
                  <p style={{ fontSize: "10px", color: "var(--color-label-secondary)" }}>
                    {sess.status === "completed" ? "Selesai" : "Berlangsung"} • {sess.completed_steps}/{sess.total_steps} langkah
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
