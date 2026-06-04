import React, { useState, useEffect } from "react";
import { Loader2, Globe } from "lucide-react";

interface LocationObj {
  lat: number;
  lng: number;
  cityName: string;
  label?: string;
}

interface MakananDaerahTabProps {
  location: LocationObj | null;
}

function RegionalDishCard({ dish }: { dish: any }) {
  return (
    <div className="bg-white border border-[#E5E5EA] rounded-3xl p-4.5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all select-text h-full">
      <div className="space-y-3">
        <div className="flex justify-between items-start gap-2">
          <h4 className="text-[16px] font-extrabold text-[#1C1C1E] font-sans tracking-tight">
            {dish.name}
          </h4>
          <span className="shrink-0 text-[9px] bg-[#E8F8ED] text-[#1E7A34] px-2 py-0.5 rounded-md font-bold uppercase font-sans">
            {dish.localName || "Citarasa Khas"}
          </span>
        </div>
        
        <p className="text-xs text-[#6D6D72] leading-relaxed font-sans">
          {dish.description}
        </p>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {dish.keyIngredients?.map((ing: string, i: number) => (
            <span
              key={i}
              className="text-[10px] bg-[#F2F2F7] text-[#555] font-bold px-2 py-0.5 rounded-full"
            >
              {ing}
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-[#F2F2F7] mt-4 pt-3.5 space-y-2 text-xs">
        <p className="text-gray-700">
          <span className="font-extrabold text-[#1C1C1E] text-[11px] block text-[#8E8E93] uppercase tracking-wider font-sans mb-0.5">Rekomendasi Cari:</span>{" "}
          {dish.whereToFind}
        </p>
        <p className="text-[#AEAEB2] leading-relaxed text-[11px]">
          <strong className="text-gray-500 font-sans uppercase text-[9px] tracking-wider block mb-0.5">
            Fakta Budaya & Sejarah
          </strong>{" "}
          {dish.culturalFact}
        </p>
      </div>
    </div>
  );
}

export function MakananDaerahTab({ location }: MakananDaerahTabProps) {
  const [regionalFoodData, setRegionalFoodData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchRegionalFood = async () => {
      if (!location) return;
      setLoading(true);
      try {
        const res = await fetch("/api/regional-food", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: location.lat,
            lng: location.lng,
            city: location.cityName,
            province: "", // provincial context parsed server-side
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setRegionalFoodData(data);
        }
      } catch (err) {
        console.error("Error fetching regional foods:", err);
      } finally {
        setLoading(false);
      }
    };

    if (location) {
      fetchRegionalFood();
    }
  }, [location]);

  if (!location) return null;

  return (
    <div className="flex flex-col gap-5">
      {loading ? (
        <div className="bg-white border border-[#E5E5EA] rounded-3xl p-6 py-12 flex flex-col items-center justify-center text-center shadow-sm gap-3">
          <Loader2 size={32} className="animate-spin text-[#34C759]" />
          <p className="text-xs font-bold text-[#6D6D72] uppercase tracking-wider font-sans">
            Merumuskan legenda pusaka kuliner lokal...
          </p>
        </div>
      ) : regionalFoodData ? (
        <div className="space-y-5">
          {/* Cultured Header Banner card */}
          <div className="bg-gradient-to-br from-[#1E7A34] to-[#124D20] text-white rounded-3xl p-5.5 shadow-md flex flex-col gap-1.5 relative overflow-hidden select-text">
            <span className="text-[10px] uppercase font-black tracking-widest text-[#A8E6BC]/80 font-sans">
              Eksplorasi Warisan Nusantara
            </span>
            <h3 className="text-xl font-extrabold font-sans tracking-tight">
              Khas {regionalFoodData.region || location.cityName}
            </h3>
            <p className="text-xs text-[#E8F8ED] font-medium leading-relaxed font-sans">
              {regionalFoodData.tagline}
            </p>
            <div className="absolute right-[-10px] bottom-[-20px] opacity-10 text-white select-none pointer-events-none">
              <Globe size={180} />
            </div>
          </div>

          {/* Dishes list */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5.5">
            {regionalFoodData.dishes?.map((dish: any, idx: number) => (
              <div key={idx}>
                <RegionalDishCard dish={dish} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E5EA] rounded-3xl p-8 text-center flex flex-col gap-2">
          <p className="text-xs text-[#AEAEB2] font-semibold">
            Gagal memuat rekomendasi masakan daerah.
          </p>
        </div>
      )}
    </div>
  );
}
