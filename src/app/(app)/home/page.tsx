"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useApp } from "@/context/AppContext";
import { RecipeDetailModal } from "@/components/RecipeDetailModal";
import { RecipeImage } from "@/components/RecipeImage";
import type { Recipe, LocationData, LocationMarket, LocationSupermarket } from "@/types/recipe";
import {
  Camera,
  Trash2,
  MapPin,
  Sparkles,
  Clock,
  ChefHat,
  Utensils,
  Flame,
  Plus,
  X,
  Store,
  Heart,
  Loader,
  Mic,
  MicOff
} from "lucide-react";

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export default function HomePage() {
  const {
    user,
    ingredients,
    addIngredient,
    removeIngredient,
    clearIngredients,
    locationContext,
    setLocationContext,
    toggleSaveRecipe,
    savedRecipes,
    recordRecipeHistory,
    recordVisionScan
  } = useApp();

  const [inputVal, setInputVal] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [geoLoading, setGeoLoading] = useState(false);
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const voiceRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 11) return "Selamat Pagi";
    if (hr < 15) return "Selamat Siang";
    if (hr < 19) return "Selamat Sore";
    return "Selamat Malam";
  };

  const detectLocation = useCallback(() => {
    if (typeof window === "undefined" || !navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(`/api/location?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
          if (res.ok) {
            const data = (await res.json()) as LocationData;
            setLocationData(data);
            setLocationContext(`${data.city}, ${data.region}`);
          }
        } catch (e) {
          console.error("Gagal sinkronisasi lokasi:", e);
        } finally { setGeoLoading(false); }
      },
      () => { setGeoLoading(false); }
    );
  }, [setLocationContext]);

  useEffect(() => {
    const id = setTimeout(() => {
      detectLocation();
    }, 0);
    return () => clearTimeout(id);
  }, [detectLocation]);

  const handleAddIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) { addIngredient(inputVal.trim()); setInputVal(""); }
  };

  const handlePhotoClick = () => fileInputRef.current?.click();

  useEffect(() => {
    return () => {
      try {
        voiceRecognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;
    if (isListeningVoice) {
      try {
        voiceRecognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListeningVoice(false);
      return;
    }

    const win = window as WindowWithSpeechRecognition;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg("Browser Anda belum mendukung fitur mikrofon input suara.");
      return;
    }

    setErrorMsg("");
    const rec = new SpeechRecognition();
    rec.lang = "id-ID";
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (event: SpeechRecognitionEventLike) => {
      const spoken = event.results[event.results.length - 1]?.[0]?.transcript || "";
      const parsed = spoken
        .split(/,|\bdan\b|\bserta\b/i)
        .map((item) => item.trim())
        .filter(Boolean);
      parsed.forEach((item) => addIngredient(item, "voice"));
    };
    rec.onerror = () => {
      setIsListeningVoice(false);
      setErrorMsg("Gagal mengenali suara. Pastikan izin mikrofon aktif.");
    };
    rec.onend = () => {
      setIsListeningVoice(false);
    };

    voiceRecognitionRef.current = rec;
    try {
      rec.start();
      setIsListeningVoice(true);
    } catch {
      setIsListeningVoice(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const file = files[0];
      setIsScanning(true);
      setErrorMsg("");
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64String = reader.result as string;
        try {
          const res = await fetch("/api/gemini/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64String })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.ingredients && Array.isArray(data.ingredients)) {
              data.ingredients.forEach((ing: string) => addIngredient(ing, "vision"));
              recordVisionScan(data.ingredients);
            }
          } else {
            setErrorMsg("Gagal memindai foto. Silakan coba unggah foto lain.");
          }
        } catch { setErrorMsg("Gagal menghubungi server pendeteksi gambar."); }
        finally { setIsScanning(false); }
      };
    }
  };

  const fetchRecipes = async () => {
    if (ingredients.length === 0) { setErrorMsg("Masukkan minimal 1 bahan makanan untuk mencari resep."); return; }
    setLoadingRecipes(true); setErrorMsg(""); setRecipes([]);
    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, locationContext })
      });
      if (res.ok) {
        const data = await res.json();
        const generated = data.recipes || [];
        setRecipes(generated);
        if (generated.length > 0) {
          recordRecipeHistory(ingredients, locationContext, generated);
        }
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || "Gagal mendapatkan resep. Pastikan API key Anda aktif.");
      }
    } catch { setErrorMsg("Koneksi gagal. Periksa koneksi internet Anda."); }
    finally { setLoadingRecipes(false); }
  };

  return (
    <div className="flex flex-col" style={{ gap: "var(--space-8)" }}>

      {/* ── Header Greeting ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 style={{ fontSize: "var(--text-title-1)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-snug)" }}>
            {getGreeting()}, <span style={{ color: "var(--color-brand)" }}>{user?.displayName}</span>
          </h1>
          <p style={{ fontSize: "var(--text-subhead)", color: "var(--color-label-secondary)", marginTop: "var(--space-1)" }}>Masak apa kita hari ini?</p>
        </div>

        {/* Location badge — pill, shadow only, no border */}
        <div
          className="flex items-center"
          style={{ padding: "var(--space-3) var(--space-4)", gap: "var(--space-3)", backgroundColor: "var(--color-bg-secondary)", borderRadius: "var(--radius-full)", boxShadow: "var(--shadow-sm)" }}
        >
          <MapPin className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
          <div className="text-left" style={{ lineHeight: "var(--leading-tight)" }}>
            <p style={{ fontSize: "9px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Lokasi Masak</p>
            <p style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
              {geoLoading ? "Mendeteksi..." : locationContext}
            </p>
          </div>
          <button
            onClick={detectLocation}
            disabled={geoLoading}
            className="ios-btn-ghost ios-btn-small"
            style={{ color: "var(--color-brand)", marginLeft: "var(--space-1)" }}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* ── Grid Layout ── */}
      <div className="grid md:grid-cols-12" style={{ gap: "var(--space-6)", alignItems: "start" }}>

        {/* LEFT / WIDE: Ingredients Input + Location Market */}
        <div
          className={
            loadingRecipes || recipes.length > 0
              ? "md:col-span-5 flex flex-col"
              : "md:col-span-12 grid md:grid-cols-2"
          }
          style={{
            gap: "var(--space-6)",
            alignItems: loadingRecipes || recipes.length > 0 ? "start" : "stretch",
          }}
        >
          <div
            className={`ios-card-standard flex flex-col justify-between ${
              loadingRecipes || recipes.length > 0 ? "" : "h-full"
            }`}
            style={{ gap: "var(--space-5)" }}
          >
            <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
              <Utensils className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
              <h2 style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Bahan Makananmu</h2>
            </div>

            <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
              Tulis bahan, ucapkan lewat mikrofon, atau unggah foto isi kulkas untuk deteksi instan.
            </p>

            {/* Input Form */}
            <form onSubmit={handleAddIngredient} className="flex" style={{ gap: "var(--space-2)" }}>
              <div className="relative flex-1">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Contoh: telur, ayam, cabai..."
                  className="ios-input"
                />
                <button
                  type="submit"
                  className="absolute"
                  style={{
                    right: "6px",
                    top: "6px",
                    width: "32px",
                    height: "32px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--color-brand)",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                    cursor: "pointer"
                  }}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={toggleVoiceInput}
                className="ios-btn-secondary"
                style={{
                  height: "44px",
                  width: "44px",
                  padding: "0",
                  borderRadius: "var(--radius-sm)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isListeningVoice ? "var(--color-error-tint)" : undefined,
                  color: isListeningVoice ? "var(--color-error)" : undefined,
                }}
                title={isListeningVoice ? "Hentikan Input Suara" : "Sebutkan Bahan via Mikrofon"}
              >
                {isListeningVoice ? <MicOff className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handlePhotoClick}
                className="ios-btn-secondary"
                style={{ height: "44px", width: "44px", padding: "0", borderRadius: "var(--radius-sm)", display: "flex", alignItems: "center", justifyContent: "center" }}
                title="Pindai Foto Bahan Makanan"
              >
                <Camera className="w-4 h-4" />
              </button>

              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </form>

            {/* Voice Loader */}
            {isListeningVoice && (
              <div className="ios-tag-brand flex items-center" style={{ width: "100%", borderRadius: "var(--radius-md)", padding: "var(--space-3)", gap: "var(--space-2)" }}>
                <Mic className="w-4 h-4 animate-pulse" style={{ color: "var(--color-brand)" }} />
                <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-medium)" }}>Mendengarkan... sebutkan bahan makanan Anda.</span>
              </div>
            )}

            {/* Scan Loader */}
            {isScanning && (
              <div className="ios-tag-info flex items-center" style={{ width: "100%", borderRadius: "var(--radius-md)", padding: "var(--space-3)", gap: "var(--space-2)" }}>
                <Loader className="w-4 h-4 animate-spin" style={{ color: "var(--color-info)" }} />
                <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>Memindai bahan makanan...</span>
              </div>
            )}

            {/* Error */}
            {errorMsg && (
              <div className="ios-tag-error flex items-center" style={{ width: "100%", borderRadius: "var(--radius-md)", padding: "var(--space-2)", gap: "var(--space-2)" }}>
                <span style={{ fontSize: "var(--text-caption)", fontWeight: "var(--weight-semibold)" }}>{errorMsg}</span>
              </div>
            )}

            {/* Chips */}
            <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
              <div className="flex justify-between items-center">
                <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-secondary)" }}>{ingredients.length} Bahan Masuk</span>
                {ingredients.length > 0 && (
                  <button
                    onClick={clearIngredients}
                    className="flex items-center"
                    style={{ color: "var(--color-error)", border: "none", background: "transparent", gap: "2px", fontSize: "var(--text-caption)", fontWeight: "var(--weight-semibold)", cursor: "pointer" }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua</span>
                  </button>
                )}
              </div>

              {ingredients.length === 0 ? (
                /* Empty state — NO border, use inset card */
                <div className="ios-card-inset text-center" style={{ padding: "var(--space-6) var(--space-4)" }}>
                  <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", fontWeight: "var(--weight-medium)" }}>Belum ada bahan makanan dimasukkan.</p>
                </div>
              ) : (
                <div className="flex flex-wrap" style={{ gap: "6px" }}>
                  {ingredients.map((ing) => (
                    <span
                      key={ing}
                      className="ios-tag-brand flex items-center"
                      style={{ gap: "4px", padding: "5px 12px" }}
                    >
                      <span>{ing}</span>
                      <button
                        onClick={() => removeIngredient(ing)}
                        className="w-4 h-4 rounded-full flex items-center justify-center"
                        style={{ border: "none", background: "transparent", cursor: "pointer" }}
                      >
                        <X className="w-3 h-3" style={{ color: "var(--color-label-secondary)" }} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Search Button — full brand color, never muted */}
            <button
              onClick={fetchRecipes}
              disabled={ingredients.length === 0 || loadingRecipes}
              className="ios-btn-primary w-full flex items-center justify-center"
              style={{
                gap: "var(--space-2)",
                opacity: (ingredients.length === 0 || loadingRecipes) ? 0.5 : 1,
                pointerEvents: (ingredients.length === 0 || loadingRecipes) ? "none" : "auto"
              }}
            >
              <Sparkles className="w-4 h-4" />
              <span>Cari Resep AI</span>
            </button>
          </div>

          {/* Location Market Card */}
          {locationData && (
            <div
              className={`ios-card-standard flex flex-col justify-between ${
                loadingRecipes || recipes.length > 0 ? "" : "h-full"
              }`}
              style={{ gap: "var(--space-4)" }}
            >
              <div className="flex items-center" style={{ gap: "var(--space-2)" }}>
                <Store className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
                <h3 style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>Kategori Wilayah</h3>
              </div>
              <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", fontStyle: "italic" }}>
                &ldquo;{locationData.cookingStyle}&rdquo;
              </p>

              <div className="flex flex-col" style={{ gap: "var(--space-2)", paddingTop: "var(--space-1)" }}>
                <p style={{ fontSize: "9px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Pasar / Toko Terdekat</p>

                {locationData.traditionalMarkets?.slice(0, 1).map((market: LocationMarket) => (
                  <div key={market.id} className="ios-card-inset flex justify-between items-center" style={{ padding: "var(--space-3)" }}>
                    <div className="text-left">
                      <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{market.name}</h4>
                      <p style={{ fontSize: "10px", color: "var(--color-label-secondary)", marginTop: "2px" }}>{market.specialty}</p>
                    </div>
                    <span className="ios-tag-brand shrink-0" style={{ fontSize: "9px", padding: "2px 8px" }}>{market.distance}</span>
                  </div>
                ))}

                {locationData.supermarkets?.slice(0, 1).map((market: LocationSupermarket) => (
                  <div key={market.id} className="ios-card-inset flex justify-between items-center" style={{ padding: "var(--space-3)" }}>
                    <div className="text-left">
                      <h4 style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>{market.name}</h4>
                      <p style={{ fontSize: "10px", color: "var(--color-label-secondary)", marginTop: "2px" }}>{market.availabilityHint}</p>
                    </div>
                    <span className="ios-tag-brand shrink-0" style={{ fontSize: "9px", padding: "2px 8px" }}>{market.distance}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: AI Recipe Results (hanya tampil saat loading atau sudah ada hasil) */}
        {(loadingRecipes || recipes.length > 0) && (
        <div className="md:col-span-7 flex flex-col" style={{ gap: "var(--space-4)" }}>
          <div className="flex justify-between items-center">
            <h2 className="flex items-center gap-2" style={{ fontSize: "var(--text-title-3)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
              <ChefHat className="w-5 h-5" style={{ color: "var(--color-brand)" }} />
              <span>Rekomendasi Resep AI</span>
            </h2>
            {recipes.length > 0 && (
              <span style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)" }}>{recipes.length} Hasil ditemukan</span>
            )}
          </div>

          {/* Loading Skeleton */}
          {loadingRecipes && (
            <div className="flex flex-col" style={{ gap: "var(--space-4)" }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="ios-card-standard flex flex-col sm:flex-row" style={{ gap: "var(--space-5)" }}>
                  <div className="ios-skeleton w-full sm:w-28 aspect-video sm:aspect-square shrink-0" style={{ borderRadius: "var(--radius-md)" }} />
                  <div className="flex-1 flex flex-col" style={{ gap: "var(--space-3)", padding: "4px 0" }}>
                    <div className="ios-skeleton h-5 w-2/3" />
                    <div className="ios-skeleton h-4 w-5/6" />
                    <div className="flex" style={{ gap: "var(--space-2)" }}>
                      <div className="ios-skeleton h-6 w-16" style={{ borderRadius: "var(--radius-full)" }} />
                      <div className="ios-skeleton h-6 w-16" style={{ borderRadius: "var(--radius-full)" }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recipe List */}
          {!loadingRecipes && recipes.length > 0 && (
            <div className="flex flex-col" style={{ gap: "var(--space-4)" }}>
              {recipes.map((recipe) => {
                const isSaved = savedRecipes.some(r => r.id === recipe.id);
                return (
                  <div
                    key={recipe.id}
                    onClick={() => setSelectedRecipe(recipe)}
                    className="ios-card-standard ios-card-clickable flex flex-col sm:flex-row group"
                    style={{ gap: "var(--space-5)" }}
                  >
                    {/* Thumbnail */}
                    <div
                      className="w-full sm:w-28 aspect-video sm:aspect-square rounded-[12px] overflow-hidden shrink-0"
                      style={{ backgroundColor: "var(--color-brand-tint)" }}
                    >
                      <RecipeImage
                        title={recipe.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-between" style={{ gap: "var(--space-3)", padding: "2px 0" }}>
                      <div className="flex flex-col" style={{ gap: "6px" }}>
                        <div className="flex justify-between items-start" style={{ gap: "var(--space-4)" }}>
                          <h3
                            className="group-hover:text-[var(--color-brand)] transition-colors line-clamp-1"
                            style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}
                          >
                            {recipe.title}
                          </h3>
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleSaveRecipe(recipe); }}
                            className="p-1.5 shrink-0"
                            style={{ border: "none", background: "transparent", borderRadius: "var(--radius-sm)", cursor: "pointer" }}
                          >
                            <Heart className="w-4 h-4" style={{ color: isSaved ? "var(--color-error)" : "var(--color-label-tertiary)", fill: isSaved ? "var(--color-error)" : "transparent" }} />
                          </button>
                        </div>
                        <p className="line-clamp-2" style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
                          {recipe.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center" style={{ gap: "6px" }}>
                        <div className="ios-tag-default flex items-center" style={{ gap: "var(--space-1)", padding: "4px 10px" }}>
                          <Clock className="w-3 h-3" />
                          <span>{recipe.cookTime || recipe.prepTime}</span>
                        </div>
                        <div className="ios-tag-default flex items-center" style={{ gap: "var(--space-1)", padding: "4px 10px" }}>
                          <Flame className="w-3 h-3" />
                          <span>{recipe.calories} kkal</span>
                        </div>
                        {recipe.isRegionalSpecialty && (
                          <span className="ios-tag-brand" style={{ padding: "4px 10px" }}>Khas Daerah</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <RecipeDetailModal
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      )}
    </div>
  );
}
