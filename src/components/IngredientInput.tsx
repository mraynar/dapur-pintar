import React, { useState, useEffect, useRef } from "react";
import { Search, Loader2, Trash2, Plus, Check, Mic, MicOff, AlertCircle, Camera, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { parseIngredients } from "../utils/ingredientParser";

interface IngredientInputProps {
  ingredients: string[];
  setIngredients: React.Dispatch<React.SetStateAction<string[]>>;
  onSearch: (ingredients: string[]) => void;
  isLoading: boolean;
  isAnalyzing: boolean;
  photoProgressText: string;
  uploadedPhotos: { id: string; src: string; count: number }[];
  photoError: string | null;
  showPhotoConfidenceWarning: boolean;
  onTriggerPhotoUpload: () => void;
}

export default function IngredientInput({
  ingredients,
  setIngredients,
  onSearch,
  isLoading,
  isAnalyzing,
  photoProgressText,
  uploadedPhotos,
  photoError,
  showPhotoConfidenceWarning,
  onTriggerPhotoUpload
}: IngredientInputProps) {
  const [rawText, setRawText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // Setup Web Speech API for Indonesian
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "id-ID";

      rec.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimText("");
      };

      rec.onerror = (event: any) => {
        if (event.error === "aborted") {
          setIsListening(false);
          return;
        }
        console.error("Speech Recognition error:", event.error);
        const msg: Record<string, string> = { 
          "not-allowed": "Izin mikrofon ditolak.", 
          "no-speech": "Tidak ada suara." 
        };
        setSpeechError(msg[event.error] || "Gagal merekam suara.");
        setIsListening(false);
        setInterimText("");
      };

      rec.onresult = async (event: any) => {
        const transcript = Array.from(event.results)
          .map((r: any) => r[0].transcript)
          .join("");

        setInterimText(transcript);

        if (event.results[event.results.length - 1].isFinal) {
          try {
            const parsed = await parseIngredients(transcript);
            setIngredients(prev => {
              const merged = [...prev];
              parsed.forEach(item => {
                if (item && !merged.some(m => m.toLowerCase() === item.toLowerCase())) {
                  merged.push(item);
                }
              });
              return merged;
            });
            setInterimText("");
          } catch (e) {
            console.error("Error parsing voice transcript:", e);
          }
        }
      };

      setRecognition(rec);
    }
  }, [setIngredients]);

  const toggleListening = () => {
    if (!isSupported || !recognition) {
      setSpeechError("Pengenalan suara tidak didukung browser ini.");
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      try {
        setInterimText("");
        recognition.start();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddChipFromText = async () => {
    const textToAdd = rawText.trim();
    if (!textToAdd) return;

    // Call smart parsing utility
    const parsed = await parseIngredients(textToAdd);
    setIngredients(prev => {
      const merged = [...prev];
      parsed.forEach(item => {
        if (item && !merged.some(m => m.toLowerCase() === item.toLowerCase())) {
          merged.push(item);
        }
      });
      return merged;
    });

    setRawText("");
  };

  // Detect enters or commas inside input
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddChipFromText();
    } else if (e.key === ",") {
      e.preventDefault();
      handleAddChipFromText();
    }
  };

  const handleRemoveChip = (chipName: string) => {
    setIngredients(prev => prev.filter(c => c.toLowerCase() !== chipName.toLowerCase()));
  };

  const handleClearAll = () => {
    setRawText("");
    setInterimText("");
    setIngredients([]);
    setSpeechError(null);
  };

  const presets = [
    "Telur", "Tempe", "Tahu", "Ayam", 
    "Jahe", "Suku", "Madu", "Lemon", "Teh", "Santan", "Kunyit", "Kayu Manis"
  ];

  const handleAddPreset = async (preset: string) => {
    setIngredients(prev => {
      if (prev.some(p => p.toLowerCase() === preset.toLowerCase())) {
        return prev;
      }
      return [...prev, preset];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Force commit any remaining rawText in the field first
    let finalIngredients = [...ingredients];
    if (rawText.trim()) {
      const parsed = await parseIngredients(rawText.trim());
      parsed.forEach(item => {
        if (item && !finalIngredients.some(m => m.toLowerCase() === item.toLowerCase())) {
          finalIngredients.push(item);
        }
      });
      setIngredients(finalIngredients);
      setRawText("");
    }

    if (finalIngredients.length > 0) {
      onSearch(finalIngredients);
    }
  };

  return (
    <div id="ingredient-input-container" className="w-full flex flex-col gap-6 select-none">
      
      {/* Container Custom Premium Modern Style */}
      <div className="bg-white rounded-3xl shadow-sm border border-[#E5E5EA] p-5">
        
        {/* Header Row */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-[17px] font-semibold text-[#1C1C1E] leading-tight font-sans">
            Bahan yang dimiliki
          </span>
          {ingredients.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[13px] font-bold text-[#FF3B30] hover:text-[#FF3B30]/80 transition-colors cursor-pointer"
            >
              Hapus Semua
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {/* Main Input Text Area with Overlay text */}
          <div className="relative w-full rounded-2xl bg-[#E8F8ED] min-h-[110px] transition-all focus-within:ring-2 focus-within:ring-[#34C759]">
            
            {/* Custom display behind */}
            <div className="absolute inset-0 p-4 font-sans text-base leading-relaxed text-[#1C1C1E] pointer-events-none whitespace-pre-wrap break-words overflow-y-auto">
              {!rawText && !interimText && (
                <span className="text-[#AEAEB2] leading-normal font-sans">
                  Ketik bahan (pisahkan dgn enter), ketuk mic, atau ambil foto bahan dapur...
                </span>
              )}
              {interimText && (
                <span className="text-[#AEAEB2] italic ml-1 select-none font-sans">
                  {interimText}
                </span>
              )}
            </div>

            {/* Styled Textarea overlay */}
            <textarea
              id="textarea-ingredients"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleAddChipFromText}
              className="w-full h-full min-h-[110px] bg-transparent text-[#1C1C1E] p-4 text-base focus:outline-none resize-none font-sans absolute inset-0 select-text"
              disabled={isLoading || isAnalyzing}
              aria-label="Input daftar bahan masakan"
            />

            {/* Quick Actions overlay inside text panel */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
              {rawText.trim() && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAddChipFromText}
                  className="w-10 h-10 bg-white rounded-full text-[#34C759] border border-gray-100 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  title="Tambah Bahan"
                >
                  <Plus size={18} />
                </motion.button>
              )}

              <motion.button
                id="btn-image-input-textarea"
                type="button"
                onClick={onTriggerPhotoUpload}
                whileTap={{ scale: 0.92 }}
                disabled={isAnalyzing}
                className="w-10 h-10 rounded-full bg-white border border-gray-200 text-[#34C759] hover:bg-gray-50 flex items-center justify-center transition-all focus:outline-none shadow-sm cursor-pointer"
                title="Unggah Foto Bahan"
              >
                <Camera size={18} />
              </motion.button>

              {isSupported ? (
                <motion.button
                  id="btn-voice-input-textarea"
                  type="button"
                  onClick={toggleListening}
                  whileTap={{ scale: 0.92 }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all focus:outline-none cursor-pointer ${
                    isListening
                      ? "bg-[#34C759] text-white animate-voicePulse scale-105"
                      : "bg-white border border-gray-200 text-[#6D6D72] hover:bg-gray-50 shadow-sm"
                  }`}
                  title={isListening ? "Mendengarkan... Ketuk selesai" : "Masukan suara"}
                >
                  <Mic size={18} className={isListening ? "animate-pulse" : ""} />
                </motion.button>
              ) : (
                <span className="text-[10px] text-[#AEAEB2] flex items-center gap-1 bg-white border border-gray-100 p-1.5 px-2.5 rounded-full select-none shadow-sm font-sans">
                  <MicOff size={11} />
                  Mic Mati
                </span>
              )}
            </div>
          </div>

          {/* Interactive Removable Chips/Tags Display */}
          <AnimatePresence>
            {ingredients.length > 0 && (
              <div className="flex flex-wrap gap-2 py-0.5" id="parsed-chips-list">
                {ingredients.map((chip) => (
                  <motion.div
                    key={chip}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="bg-[#E8F8ED] border border-[#34C759]/20 text-[#1E7A34] px-3.5 py-1.5 rounded-full text-[13px] font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <span className="capitalize">{chip}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveChip(chip)}
                      className="w-4 h-4 rounded-full hover:bg-[#34C759]/15 flex items-center justify-center text-[#1E7A34] transition-colors cursor-pointer"
                    >
                      <X size={12} strokeWidth={2.5} />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>

          {/* Vision analysis loading state */}
          {isAnalyzing && (
            <div className="flex flex-col gap-1.5 bg-[#E8F8ED] p-3 rounded-2xl border border-dashed border-[#A8E6BC] select-text">
              <div className="flex items-center gap-2 text-xs text-[#1E7A34]">
                <Loader2 size={15} className="animate-spin text-[#34C759]" />
                <span className="font-sans font-extrabold uppercase tracking-wide">Proses Foto Bahan:</span>
              </div>
              <p className="text-xs text-[#1E7A34]/90 font-sans pl-6 font-semibold animate-pulse">{photoProgressText || "Sedang memproses..."}</p>
            </div>
          )}

          {/* Thumbnail preview of analyzed images */}
          {uploadedPhotos.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider">Foto Teranalisis</span>
              <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
                {uploadedPhotos.map((img) => (
                  <div key={img.id} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E5E5EA] shrink-0">
                    <img src={img.src} alt="Uploaded preview" className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-white font-sans font-bold text-center py-0.5 leading-none">
                      +{img.count} bahan
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Low-confidence warning */}
          {showPhotoConfidenceWarning && (
            <div className="text-xs text-[#FF9F0A] bg-[#FFF3E0] border border-[#FF9F0A]/20 p-2.5 rounded-xl flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span className="font-sans font-medium">Bahan kuliner kurang terdeteksi dengan jelas. Periksa dan tambahkan manual jika diperlukan.</span>
            </div>
          )}

          {/* Error notifications banners */}
          {(photoError || speechError) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-[#FF6B6B] bg-[#FF3B30]/10 border border-[#FF3B30]/20 p-2.5 rounded-xl flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span className="font-sans font-medium">{photoError || speechError}</span>
              </div>
              {photoError && (
                <button
                  type="button"
                  onClick={onTriggerPhotoUpload}
                  className="px-2 py-1 bg-white hover:bg-gray-50 active:scale-95 text-[#FF6B6B] border border-[#FF3B30]/20 rounded-md font-bold text-[10px] shrink-0 cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
            </motion.div>
          )}

          {/* Quick-add preset chips horizontal roll */}
          <div className="mt-1">
            <h3 className="text-[11px] font-bold text-[#AEAEB2] uppercase tracking-wider mb-2">
              TAMBAh CEPAT BAHAN DAPUR
            </h3>
            <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none scroll-smooth">
              {presets.map((preset) => {
                const isSelected = ingredients.some(i => i.toLowerCase() === preset.toLowerCase());
                return (
                  <motion.button
                    type="button"
                    key={preset}
                    onClick={() => handleAddPreset(preset)}
                    disabled={isLoading || isSelected}
                    whileTap={{ scale: 0.95 }}
                    className={`text-sm px-3.5 py-1.5 rounded-full border shrink-0 transition-all font-sans cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? "bg-[#34C759] text-white border-transparent cursor-not-allowed opacity-90 font-semibold"
                        : "bg-white text-[#1C1C1E] border-gray-200 hover:bg-gray-50 focus:border-[#34C759]/40"
                    }`}
                  >
                    {isSelected ? <Check size={12} strokeWidth={3} /> : <Plus size={12} className="text-[#6D6D72]" />}
                    {preset}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Core Search Action Button */}
          <div className="mt-2 text-center">
            {ingredients.length > 0 && (
              <p className="text-[11px] text-[#8E8E93] font-semibold uppercase tracking-wider mb-2 select-none">
                Mengevaluasi resep dengan <span className="text-[#34C759] font-bold">{ingredients.length} bahan</span> yang Anda miliki
              </p>
            )}
            <motion.button
              id="btn-find-recipes-cta"
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={ingredients.length === 0 || isLoading || isAnalyzing}
              className={`w-full h-[54px] rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 text-[17px] font-semibold focus:outline-none ${
                ingredients.length === 0 || isLoading || isAnalyzing
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
                  : "bg-gradient-to-r from-[#34C759] to-[#30D158] text-white shadow-lg shadow-[#34C759]/25 hover:brightness-[103%]"
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin text-white" />
                  <span>Sedang mencari...</span>
                </>
              ) : (
                <>
                  <Search size={20} strokeWidth={2.5} className="text-white" />
                  <span>Temukan Resep</span>
                </>
              )}
            </motion.button>
          </div>
        </form>
      </div>
    </div>
  );
}
