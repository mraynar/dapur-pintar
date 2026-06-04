import React, { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, AlertCircle } from "lucide-react";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";

interface LocationMapProps {
  mapsApiKey: string;
  coord: { lat: number; lng: number } | null;
  onLocationChange: (lat: number, lng: number) => void;
}

export default function LocationMap({ mapsApiKey, coord, onLocationChange }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<any>(null);
  const [loadState, setLoadState] = useState<"loading" | "success" | "error">("loading");
  const [retryTrigger, setRetryTrigger] = useState(0);

  useEffect(() => {
    if (!mapsApiKey) {
      setLoadState("error");
      return;
    }

    setLoadState("loading");

    // Prevent duplicate setOptions calls which trigger console warnings
    if (!(window as any).__google_maps_options_set) {
      setOptions({
        key: mapsApiKey,
        v: "weekly"
      });
      (window as any).__google_maps_options_set = true;
    }

    Promise.all([importLibrary("maps"), importLibrary("marker")])
      .then(([mapsLib, markerLib]) => {
        if (!containerRef.current) return;

        const centerCoords = {
          lat: coord?.lat ?? -6.2088,
          lng: coord?.lng ?? 106.8456
        };

        const map = new mapsLib.Map(containerRef.current, {
          center: centerCoords,
          zoom: 15,
          mapId: "DEMO_MAP_ID", // Required for AdvancedMarkerElement
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        mapRef.current = map;

        // Create advanced marker
        const marker = new markerLib.AdvancedMarkerElement({
          position: centerCoords,
          map: map,
          gmpDraggable: true,
        });

        markerRef.current = marker;

        // Listener: dragend to update coordinates
        marker.addListener("dragend", () => {
          const pos = marker.position;
          if (pos) {
            const lat = typeof pos.lat === "function" ? pos.lat() : pos.lat;
            const lng = typeof pos.lng === "function" ? pos.lng() : pos.lng;
            onLocationChange(lat, lng);
          }
        });

        // Listener: click on map to move marker there
        map.addListener("click", (e: any) => {
          const latLng = e.latLng;
          if (latLng) {
            marker.position = latLng;
            onLocationChange(latLng.lat(), latLng.lng());
          }
        });

        setLoadState("success");
      })
      .catch((err) => {
        console.error("Failed to load Google Maps:", err);
        setLoadState("error");
      });
  }, [mapsApiKey, retryTrigger]);

  // Sync with changes from parent (e.g. search suggestions)
  useEffect(() => {
    if (loadState === "success" && mapRef.current && markerRef.current && coord) {
      const posLiteral = { lat: coord.lat, lng: coord.lng };
      markerRef.current.position = posLiteral;
      mapRef.current.panTo(posLiteral);
    }
  }, [coord, loadState]);

  const handleRetry = () => {
    setRetryTrigger(prev => prev + 1);
  };

  return (
    <div className="relative w-full rounded-3xl overflow-hidden shadow-inner border border-[#E5E5EA]">
      {/* Map Container */}
      <div 
        ref={containerRef} 
        style={{ width: "100%" }}
        className="h-[300px] md:h-[450px] bg-gray-50 flex items-center justify-center"
      />

      {/* Loading state overlay */}
      {loadState === "loading" && (
        <div className="absolute inset-0 bg-[#F2F2F7]/95 flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center">
            <Loader2 className="animate-spin text-[#34C759]" size={24} />
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-[#1C1C1E]">Memuat peta...</p>
            <p className="text-[10px] text-[#8E8E93] mt-0.5 font-sans">Sedang menyambungkan ke satelit Google Maps</p>
          </div>
        </div>
      )}

      {/* Error state overlay */}
      {loadState === "error" && (
        <div className="absolute inset-0 bg-[#F2F2F7] flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="w-12 h-12 bg-red-50 text-[#FF3B30] rounded-2xl flex items-center justify-center border border-red-100 shadow-sm">
            <AlertCircle size={24} />
          </div>
          <div className="space-y-1 max-w-xs">
            <p className="text-xs font-bold text-red-950 font-sans leading-normal">
              Peta tidak dapat dimuat. Periksa koneksi internetmu.
            </p>
            <p className="text-[10px] text-red-700/80 font-sans leading-relaxed">
              Pastikan Anda terhubung atau periksa api key Google Maps Anda.
            </p>
          </div>
          <button
            onClick={handleRetry}
            className="px-5 py-2.5 bg-white border border-[#E5E5EA] text-[#1C1C1E] text-xs font-bold rounded-2xl shadow-sm hover:bg-gray-50 active:scale-95 transition-all cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}
    </div>
  );
}
