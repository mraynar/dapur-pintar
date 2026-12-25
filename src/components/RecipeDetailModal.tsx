"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { X, Check, Clock, Utensils, Mic, Play, User } from "lucide-react";
import type { Recipe } from "@/types/recipe";

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  onClose: () => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({ recipe, onClose }) => {
  const router = useRouter();
  const { startCooking } = useApp();
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  if (!recipe) return null;

  const mockVideos = [
    {
      id: "v1_yt",
      title: `Resep Rahasia & Cara Membuat ${recipe.title} Otentik`,
      creator: "Chef Arnold Poernomo",
      duration: "12:45",
      thumbnail: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&auto=format&fit=crop&q=60",
      embedId: "dQw4w9WgXcQ"
    },
    {
      id: "v2_yt",
      title: `Tips Memasak ${recipe.title} ala Dapur Rumahan`,
      creator: "Devina Hermawan",
      duration: "08:20",
      thumbnail: "https://images.unsplash.com/photo-1547592180-85f173990554?w=400&auto=format&fit=crop&q=60",
      embedId: "dQw4w9WgXcQ"
    }
  ];

  return (
    <div className="ios-modal-backdrop" onClick={onClose} style={{ padding: "var(--space-4)" }}>
      <div
        className="ios-modal-container flex flex-col justify-between overflow-hidden"
        style={{ maxHeight: "90vh", maxWidth: "600px", padding: "0" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrollable Content */}
        <div className="overflow-y-auto" style={{ padding: "var(--space-6) var(--space-6) var(--space-20) var(--space-6)" }}>

          <button
            onClick={onClose}
            className="absolute flex items-center justify-center"
            style={{
              top: "16px",
              right: "16px",
              width: "32px",
              height: "32px",
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              zIndex: 30
            }}
          >
            <X className="w-5 h-5" style={{ color: "var(--color-label-tertiary)" }} />
          </button>

          <div className="flex flex-col" style={{ gap: "var(--space-5)" }}>

            {/* Header */}
            <div className="flex flex-col pt-4" style={{ gap: "var(--space-3)" }}>
              <div className="flex flex-wrap" style={{ gap: "6px" }}>
                <span className="ios-tag-brand" style={{ fontSize: "9px", padding: "2px 8px" }}>{recipe.difficulty}</span>
                <span className="ios-tag-amber" style={{ fontSize: "9px", padding: "2px 8px" }}>{recipe.calories} Kalori</span>
              </div>
              <h2 style={{ fontSize: "var(--text-title-2)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", lineHeight: "var(--leading-tight)" }}>
                {recipe.title}
              </h2>
              <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)" }}>
                {recipe.description}
              </p>

              {recipe.isRegionalSpecialty && (
                <div className="ios-card-inset text-left">
                  <p style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-primary)", lineHeight: "var(--leading-normal)", margin: "0" }}>
                    <strong style={{ color: "var(--color-brand)" }}>Konteks Daerah:</strong> {recipe.regionalContext}
                  </p>
                </div>
              )}
            </div>

            {/* Nutrient Macros */}
            <div className="grid grid-cols-3" style={{ gap: "var(--space-3)" }}>
              {[
                { label: "Karb",  value: recipe.nutrients?.carbs   || "45g", color: "var(--color-success)", offset: 0.70 },
                { label: "Prot",  value: recipe.nutrients?.protein  || "15g", color: "var(--color-warning)", offset: 0.55 },
                { label: "Lemak", value: recipe.nutrients?.fat      || "10g", color: "var(--color-error)",   offset: 0.40 }
              ].map((macro) => (
                <div
                  key={macro.label}
                  className="ios-card-inset flex flex-col items-center justify-center text-center relative"
                  style={{ minHeight: "96px" }}
                >
                  <svg className="w-14 h-14 transform -rotate-90">
                    <circle cx="28" cy="28" r="22" stroke="rgba(0,0,0,0.04)" strokeWidth="4.5" fill="transparent" />
                    <circle
                      cx="28" cy="28" r="22" stroke={macro.color} strokeWidth="4.5" fill="transparent"
                      strokeDasharray={2 * Math.PI * 22}
                      strokeDashoffset={2 * Math.PI * 22 * (1 - macro.offset)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute font-bold" style={{ top: "34px", fontSize: "8px", color: "var(--color-label-secondary)" }}>{macro.label}</div>
                  <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", marginTop: "4px" }}>
                    {macro.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Ingredients — ios-card-inset items, no border property */}
            <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
              <h3 className="flex items-center gap-1.5" style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <Utensils className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
                <span>Bahan yang Dibutuhkan</span>
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: "var(--space-2)" }}>
                {recipe.ingredientsNeeded?.map((ing: string, index: number) => (
                  <li
                    key={index}
                    className="ios-card-inset flex items-center"
                    style={{ gap: "var(--space-2)", padding: "var(--space-3)" }}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--color-brand)" }} />
                    <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-medium)", color: "var(--color-label-secondary)" }}>{ing}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructions — step badge: brand-tint bg + xs shadow, no border */}
            <div className="flex flex-col" style={{ gap: "var(--space-3)" }}>
              <h3 className="flex items-center gap-1.5" style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <Clock className="w-4 h-4" style={{ color: "var(--color-brand)" }} />
                <span>Petunjuk Memasak</span>
              </h3>
              <ol className="flex flex-col" style={{ gap: "var(--space-3)" }}>
                {recipe.instructions?.map((inst: string, index: number) => (
                  <li key={index} className="flex" style={{ gap: "var(--space-3)" }}>
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center font-bold shrink-0"
                      style={{
                        backgroundColor: "var(--color-brand-tint)",
                        color: "var(--color-brand)",
                        fontSize: "9px",
                        boxShadow: "var(--shadow-xs)"
                      }}
                    >
                      {index + 1}
                    </span>
                    <span
                      className="flex-1 text-left"
                      style={{ fontSize: "var(--text-footnote)", color: "var(--color-label-secondary)", lineHeight: "var(--leading-normal)", marginTop: "2px" }}
                    >
                      {inst}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Video Tutorial */}
            <div className="flex flex-col" style={{ gap: "var(--space-3)", paddingTop: "var(--space-3)", borderTop: "0.5px solid var(--color-separator)" }}>
              <h3 className="flex items-center gap-1.5" style={{ fontSize: "var(--text-headline)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" style={{ color: "var(--color-error)" }}>
                  <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.107C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.388.511a3.003 3.003 0 0 0-2.11 2.107C0 8.053 0 12 0 12s0 3.947.502 5.837a3.003 3.003 0 0 0 2.11 2.107C4.495 20.455 12 20.455 12 20.455s7.505 0 9.388-.511a3.003 3.003 0 0 0 2.11-2.107C24 15.947 24 12 24 12s0-3.947-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>Video Tutorial Masak</span>
              </h3>

              {activeVideo ? (
                <div className="flex flex-col" style={{ gap: "var(--space-2)" }}>
                  <div className="relative aspect-video overflow-hidden bg-black" style={{ borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-sm)" }}>
                    <iframe
                      className="absolute inset-0 w-full h-full"
                      src={`https://www.youtube.com/embed/${activeVideo}?autoplay=1`}
                      title="YouTube video player"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <button
                    onClick={() => setActiveVideo(null)}
                    style={{ alignSelf: "flex-start", color: "var(--color-error)", border: "none", background: "transparent", cursor: "pointer", fontSize: "var(--text-caption)", fontWeight: "var(--weight-bold)" }}
                  >
                    Tutup Video Preview
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2" style={{ gap: "var(--space-3)" }}>
                  {mockVideos.map((video) => (
                    <div
                      key={video.id}
                      onClick={() => setActiveVideo(video.embedId)}
                      className="ios-card-standard ios-card-clickable flex flex-col group"
                      style={{ padding: "0", overflow: "hidden" }}
                    >
                      <div className="aspect-video relative overflow-hidden" style={{ backgroundColor: "var(--color-bg-tertiary)" }}>
                        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/10 flex items-center justify-center hover:bg-black/20 transition-all">
                          <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center" style={{ boxShadow: "var(--shadow-sm)" }}>
                            <Play className="w-4 h-4 fill-current ml-0.5" style={{ color: "var(--color-error)" }} />
                          </div>
                        </div>
                        <span className="absolute bottom-1.5 right-1.5 px-1 py-0.5 bg-black/60 text-white text-[9px] font-bold rounded">
                          {video.duration}
                        </span>
                      </div>
                      <div className="p-3 flex flex-col" style={{ gap: "4px" }}>
                        <h4 className="line-clamp-1" style={{ fontSize: "11px", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
                          {video.title}
                        </h4>
                        <div className="flex items-center text-[9px] font-semibold" style={{ gap: "4px", color: "var(--color-label-secondary)" }}>
                          <User className="w-3 h-3" />
                          <span>{video.creator}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Sticky Footer */}
        <div
          className="absolute bottom-0 left-0 right-0 p-4"
          style={{ backgroundColor: "var(--color-bg-secondary)", borderTop: "0.5px solid var(--color-separator)", zIndex: 20 }}
        >
          <button
            onClick={() => { startCooking(recipe); onClose(); router.push("/cooking"); }}
            className="ios-btn-primary w-full flex items-center justify-center"
            style={{ gap: "var(--space-2)" }}
          >
            <Mic className="w-4 h-4" />
            <span>Mulai Masak (Mode Asisten Suara)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetailModal;
