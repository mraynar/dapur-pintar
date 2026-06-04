import React, { useState, useEffect } from "react";
import { Loader2, Star, Store, ShoppingBag } from "lucide-react";

interface LocationObj {
  lat: number;
  lng: number;
  cityName: string;
  label?: string;
}

interface BeliBahanTabProps {
  location: LocationObj | null;
}

export function BeliBahanTab({ location }: BeliBahanTabProps) {
  const [traditionalMarkets, setTraditionalMarkets] = useState<any[]>([]);
  const [modernMarkets, setModernMarkets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("Semua");

  const fetchMarkets = async (filterVal: string) => {
    if (!location) return;
    setLoading(true);
    try {
      const res = await fetch("/api/nearby-grocery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: location.lat,
          lng: location.lng,
          cityName: location.cityName,
          district: (location as any).district,
          kelurahan: (location as any).kelurahan,
          keyword: filterVal,
        }),
      });
      if (res.ok) {
        const grocData = await res.json();
        const traditional = grocData.filter(
          (g: any) => g.category === "Pasar Tradisional" || g.category === "Toko Grosir"
        );
        const modern = grocData.filter(
          (g: any) => g.category === "Supermarket" || g.category === "Minimarket"
        );
        setTraditionalMarkets(traditional);
        setModernMarkets(modern);
      }
    } catch (err) {
      console.error("Error fetching groceries:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location) {
      fetchMarkets(filter);
    }
  }, [location, filter]);

  if (!location) return null;

  return (
    <div className="flex flex-col gap-4">
      {/* Horizontal Chips filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide select-none">
        {["Semua", "Supermarket", "Pasar Tradisional", "Minimarket"].map((tag) => {
          const isSel = filter === tag;
          return (
            <button
              key={tag}
              onClick={() => setFilter(tag)}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold shrink-0 transition-all border cursor-pointer ${
                isSel
                  ? "bg-[#34C759] text-white border-transparent"
                  : "bg-white border-[#E5E5EA] text-[#8E8E93] hover:text-[#1C1C1E]"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="bg-white border border-[#E5E5EA] rounded-3xl p-6 py-12 flex flex-col items-center justify-center text-center shadow-sm gap-3 animate-pulse">
          <Loader2 size={32} className="animate-spin text-[#34C759]" />
          <p className="text-xs font-bold text-[#6D6D72] uppercase tracking-wider font-sans">
            Mencari pasar & grocery terdekat...
          </p>
        </div>
      ) : traditionalMarkets.length > 0 || modernMarkets.length > 0 ? (
        <div className="space-y-6">
          {/* Pasar Tradisional segment */}
          {traditionalMarkets.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E5E5EA] pb-1">
                <span className="text-xs font-black text-[#1C1C1E] tracking-widest uppercase flex items-center gap-1.5">
                  <Store size={15} className="text-[#34C759]" /> Pasar Tradisional / Grosir
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {traditionalMarkets.map((place, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E5E5EA] rounded-3xl p-4.5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all select-text"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="text-[15px] font-extrabold text-[#1C1C1E] tracking-tight">
                          {place.name}
                        </h4>
                        <span className="shrink-0 text-[9px] bg-emerald-50 text-[#1E7A34] px-1.5 py-0.5 rounded-md font-bold uppercase font-sans">
                          Pasar
                        </span>
                      </div>
                      <p className="text-[11px] text-[#AEAEB2] mt-1 leading-relaxed font-sans">
                        {place.address}
                      </p>
                      {place.rating && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-500 font-extrabold mt-1.5">
                          <Star size={11} className="fill-amber-500" />
                          <span>{place.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-4 border-t border-[#F2F2F7] pt-3 flex justify-end">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=${location.lat},${location.lng}&destination=${encodeURIComponent(
                          place.name
                        )}&destination_place_id=${place.place_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#E8F8ED] text-[#1E7A34] text-xs font-bold py-2 px-3.5 rounded-xl text-center block transition-all hover:bg-[#A8E6BC]/20 focus:outline-none cursor-pointer"
                      >
                        Buka Rute
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Modern Markets segment */}
          {modernMarkets.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E5E5EA] pb-1">
                <span className="text-xs font-black text-[#1C1C1E] tracking-widest uppercase flex items-center gap-1.5">
                  <ShoppingBag size={15} className="text-[#34C759]" /> Supermarket / Minimarket
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {modernMarkets.map((place, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E5E5EA] rounded-3xl p-4.5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all select-text"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="text-[15px] font-extrabold text-[#1C1C1E] tracking-tight">
                          {place.name}
                        </h4>
                        <span className="shrink-0 text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-md font-bold uppercase font-sans">
                          {place.category || "Modern"}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#AEAEB2] mt-1 leading-relaxed font-sans">
                        {place.address}
                      </p>
                      {place.rating && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-500 font-extrabold mt-1.5">
                          <Star size={11} className="fill-amber-500" />
                          <span>{place.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-4 border-t border-[#F2F2F7] pt-3 flex justify-end">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=${location.lat},${location.lng}&destination=${encodeURIComponent(
                          place.name
                        )}&destination_place_id=${place.place_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#E8F8ED] text-[#1E7A34] text-xs font-bold py-2 px-3.5 rounded-xl text-center block transition-all hover:bg-[#A8E6BC]/20 focus:outline-none cursor-pointer"
                      >
                        Buka Rute
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E5E5EA] rounded-3xl p-8 text-center flex flex-col gap-2">
          <p className="text-xs text-[#AEAEB2] font-semibold">
            Tidak ada grocery terdekat ditemukan.
          </p>
          <button
            onClick={() => setFilter("Semua")}
            className="text-[#34C759] text-[11px] font-bold uppercase tracking-wider hover:underline cursor-pointer focus:outline-none"
          >
            Atur Ulang Filter
          </button>
        </div>
      )}
    </div>
  );
}
