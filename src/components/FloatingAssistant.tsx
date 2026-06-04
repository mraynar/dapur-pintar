import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Sparkles, X, Mic, Send, Volume2, VolumeX, Loader2, AlertCircle, Camera, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Recipe } from "../types";

interface FloatingAssistantProps {
  contextType: "recipe" | "program";
  recipeContext?: Recipe;
  programContext?: {
    goal: string;
    targetCalories: number;
    restrictions: string;
    mealPlan?: any[];
  };
  onScanFoodClick?: () => void;
}

export default function FloatingAssistant({
  contextType,
  recipeContext,
  programContext,
  onScanFoodClick
}: FloatingAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [apiLoading, setApiLoading] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<"idle" | "listening" | "answering" | "speaking">("idle");
  const [textToSpeechEnabled, setTextToSpeechEnabled] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [speechSupport, setSpeechSupport] = useState({ recognition: false, synthesis: false });
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  const [chatHistory, setChatHistory] = useState<{ id: string; sender: "user" | "ai"; text: string }[]>([]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Refs to avoid stale closures in browser event listeners (e.g. SpeechRecognition)
  const chatHistoryRef = useRef<any[]>([]);
  const contextTypeRef = useRef<string>(contextType);
  const recipeContextRef = useRef<any>(recipeContext);
  const programContextRef = useRef<any>(programContext);

  useEffect(() => {
    chatHistoryRef.current = chatHistory;
  }, [chatHistory]);

  useEffect(() => {
    contextTypeRef.current = contextType;
  }, [contextType]);

  useEffect(() => {
    recipeContextRef.current = recipeContext;
  }, [recipeContext]);

  useEffect(() => {
    programContextRef.current = programContext;
  }, [programContext]);

  // Sync and initialize chat welcome message on context load
  useEffect(() => {
    if (contextType === "recipe" && recipeContext) {
      setChatHistory([
        {
          id: "welcome-recipe",
          sender: "ai",
          text: `Halo sang koki! Saya asisten DapurPintar. Yuk, kita masak "${recipeContext.nama}". Apakah ada langkah atau bahan yang ingin ditanyakan kepada saya?`
        }
      ]);
    } else {
      setChatHistory([
        {
          id: "welcome-program",
          sender: "ai",
          text: "Halo! Saya pendamping program makanan sehat Anda. Ada yang bisa saya bantu terkait rencana gizi, kalori harian, atau resep pendamping diet hari ini?"
        }
      ]);
    }
  }, [contextType, recipeContext?.nama]);

  // Scroll bottom on new message
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory, apiLoading, speechStatus]);

  const handleClearChat = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    const type = contextTypeRef.current;
    const rCtx = recipeContextRef.current;
    if (type === "recipe" && rCtx) {
      setChatHistory([
        {
          id: "welcome-recipe",
          sender: "ai",
          text: `Halo sang koki! Saya asisten DapurPintar. Yuk, kita masak "${rCtx.nama}". Apakah ada langkah atau bahan yang ingin ditanyakan kepada saya?`
        }
      ]);
    } else {
      setChatHistory([
        {
          id: "welcome-program",
          sender: "ai",
          text: "Halo! Saya pendamping program makanan sehat Anda. Ada yang bisa saya bantu terkait rencana gizi, kalori harian, atau resep pendamping diet hari ini?"
        }
      ]);
    }
    setChatMessage("");
    setSpeechStatus("idle");
    setErrorText(null);
  };

  // Speech input / Speech Recognition & Synthesis setups
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    const recSupport = !!SpeechRecognition;
    const synSupport = "speechSynthesis" in window;

    setSpeechSupport({ recognition: recSupport, synthesis: synSupport });

    if (recSupport) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.lang = "id-ID";
      rec.interimResults = false;

      rec.onstart = () => {
        setSpeechStatus("listening");
        setErrorText(null);
      };

      rec.onerror = (e: any) => {
        const errType = e.error || "unknown";
        if (errType === "aborted") {
          setSpeechStatus("idle");
          return;
        }
        console.error("Speech Recognition Error:", errType);
        if (errType === "not-allowed") {
          setErrorText("Izin mikrofon diblokir. Harap izinkan mikrofon di penjelajah Anda.");
        } else {
          setErrorText("Gagal mengenali suara, silakan ulangi.");
        }
        setSpeechStatus("idle");
      };

      rec.onend = () => {
        setSpeechStatus((prev) => (prev === "listening" ? "idle" : prev));
      };

      rec.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          await handleSendChat(transcript);
        }
      };

      recognitionRef.current = rec;
    }

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (!textToSpeechEnabled || !speechSupport.synthesis) return;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      if (window.speechSynthesis) {
        const voices = window.speechSynthesis.getVoices();
        const indVoice = voices.find(v => v.lang.startsWith("id") || v.lang.includes("ID") || v.lang.includes("indonesia"));
        if (indVoice) {
          utterance.voice = indVoice;
        }
      }

      utterance.onstart = () => {
        setIsSynthesizing(true);
        setSpeechStatus("speaking");
      };

      utterance.onend = () => {
        setIsSynthesizing(false);
        setSpeechStatus("idle");
      };

      utterance.onerror = () => {
        setIsSynthesizing(false);
        setSpeechStatus("idle");
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("TTS Failure:", e);
    }
  };

  const handleSendChat = async (text: string) => {
    if (!text.trim()) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user" as const,
      text: text.trim()
    };

    // Append user message directly using the live history state reference array
    const updatedHistory = [...chatHistoryRef.current, userMsg];
    setChatHistory(updatedHistory);
    setChatMessage("");
    setApiLoading(true);
    setSpeechStatus("answering");

    try {
      const type = contextTypeRef.current;
      if (type === "recipe") {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pesan: text,
            konteksResep: recipeContextRef.current,
            riwayat: chatHistoryRef.current // synchronized live ref
          })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error);

        const aiReplyText = data.jawaban || "Maaf, silakan coba ajukan pertanyaan kembali.";
        const aiMsg = {
          id: `ai-${Date.now()}`,
          sender: "ai" as const,
          text: aiReplyText
        };

        setChatHistory((prev) => [...prev, aiMsg]);
        speakText(aiReplyText);
      } else {
        // program context
        const response = await fetch("/api/program-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: chatHistoryRef.current,
            context: {
              goal: programContextRef.current?.goal || "Hidup Sehat",
              targetCalories: programContextRef.current?.targetCalories || 2000,
              restrictions: programContextRef.current?.restrictions || ""
            }
          })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error);

        const aiReplyText = data.reply || "Maaf, koki DapurPintar agak sibuk. Coba ulangi.";
        const aiMsg = {
          id: `ai-${Date.now()}`,
          sender: "ai" as const,
          text: aiReplyText
        };

        setChatHistory((prev) => [...prev, aiMsg]);
        speakText(aiReplyText);
      }
    } catch (err: any) {
      console.error(err);
      setChatHistory((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: "ai" as const,
          text: err?.message || "Maaf, asisten terputus jaringan. Silakan ulangi pertanyaan Anda."
        }
      ]);
    } finally {
      setApiLoading(false);
      if (speechStatus === "answering") {
        setSpeechStatus("idle");
      }
    }
  };

  const handleMicClick = () => {
    if (!speechSupport.recognition || !recognitionRef.current) return;

    setErrorText(null);
    if (speechStatus === "listening") {
      recognitionRef.current.stop();
    } else {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error(err);
        setErrorText("Perekaman gagal diaktifkan.");
      }
    }
  };

  const toggleOpen = () => {
    if (isOpen) {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setSpeechStatus("idle");
    }
    setIsOpen(!isOpen);
  };

  return (
    <>
      {/* Dynamic Rounded Circular FAB Button */}
      <motion.button
        id={`fab-assistant-${contextType}`}
        type="button"
        onClick={toggleOpen}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-24 right-5 md:bottom-8 md:right-8 z-40 w-14 h-14 rounded-full bg-gradient-to-r from-[#34C759] to-[#30D158] text-white shadow-lg shadow-[#34C759]/30 flex items-center justify-center cursor-pointer focus:outline-none border border-[#34C759]/10"
      >
        <motion.div
          animate={isOpen ? { rotate: 90 } : { rotate: 0 }}
          transition={{ duration: 0.2 }}
        >
          {isOpen ? <X size={24} /> : <Sparkles className="animate-pulse" size={24} />}
        </motion.div>
      </motion.button>

      {/* Elegant Bottom Sheet Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop Dimmer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={toggleOpen}
              className="fixed inset-0 bg-black/35 backdrop-blur-[1px] z-45"
            />

            {/* Bottom Sheet Modal Container */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed bottom-0 left-0 right-0 max-w-md mx-auto h-[75vh] bg-white rounded-t-[32px] border-t border-[#E5E5EA] shadow-2xl z-50 flex flex-col overflow-hidden pb-safe"
            >
              {/* Drag Handle Top visual indicator */}
              <div className="w-full flex justify-center py-2 shrink-0">
                <div className="w-9 h-1.5 bg-[#E5E5EA] rounded-full" />
              </div>

              {/* Top Modal Navigation Header bar */}
              <div className="px-5 py-3 border-b border-[#F2F2F7] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#E8F8ED] flex items-center justify-center text-[#34C759]">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1C1C1E] leading-tight">Asisten DapurPintar</h3>
                    <p className="text-[10px] text-[#8E8E93] font-semibold uppercase leading-none mt-0.5 tracking-wider">
                      {contextType === "recipe" ? "Panduan Resep Cerdas" : "Konsultasi Diet Gizi"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Clear chat button */}
                  <button
                    onClick={handleClearChat}
                    className="p-2 rounded-xl transition-all border text-[#FF3B30] bg-[#FFF5F5] border-transparent hover:bg-[#FFE5E5] shrink-0 focus:outline-none cursor-pointer"
                    title="Hapus riwayat chat"
                  >
                    <Trash2 size={16} />
                  </button>

                  {/* Speech synthesis toggler */}
                  {speechSupport.synthesis && (
                    <button
                      onClick={() => {
                        setTextToSpeechEnabled(!textToSpeechEnabled);
                        if (textToSpeechEnabled && window.speechSynthesis) {
                          window.speechSynthesis.cancel();
                          setIsSynthesizing(false);
                          setSpeechStatus("idle");
                        }
                      }}
                      className={`p-2 rounded-xl transition-all border shrink-0 focus:outline-none ${
                        textToSpeechEnabled 
                          ? "text-[#34C759] bg-[#E8F8ED] border-transparent" 
                          : "text-[#6D6D72] bg-white border-gray-200"
                      }`}
                    >
                      {textToSpeechEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    </button>
                  )}

                  {/* Dismiss Close Icon */}
                  <button
                    onClick={toggleOpen}
                    className="p-2 rounded-full bg-[#F2F2F7] text-[#8E8E93] hover:text-[#555] active:scale-95 transition-all focus:outline-none"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Chat Message Scroll list area */}
              <div
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto px-5 py-4 bg-[#FAFAFC] flex flex-col gap-3.5 select-text scrollbar-thin"
              >
                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] ${
                      msg.sender === "user" ? "self-end items-end animate-fade-in" : "self-start items-start animate-fade-in"
                    }`}
                  >
                    <div
                      className={`p-3.5 px-4 rounded-2xl text-[14px] leading-relaxed shadow-xs ${
                        msg.sender === "user"
                          ? "bg-[#34C759] text-white rounded-tr-none font-medium"
                          : "bg-white border border-[#E5E5EA]/80 text-[#1C1C1E] rounded-tl-none font-medium"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}

                {apiLoading && (
                  <div className="self-start flex items-center gap-2 text-xs text-[#8E8E93] font-bold py-1 select-none">
                    <Loader2 size={12} className="animate-spin text-[#34C759]" />
                    <span>DapurPintar sedang merenung...</span>
                  </div>
                )}
              </div>

              {/* Bottom Send Written message Text Form input (Unified side-by-side bar) */}
              <div style={{ position: 'sticky', bottom: 0, background: 'white', borderTop: '0.5px solid #f3f4f6', padding: '12px 16px', display: 'flex', gap: '8px', alignItems: 'center' }} className="shrink-0">
                {errorText && (
                  <div className="absolute top-0 left-0 right-0 -translate-y-full text-[10px] text-[#FF3B30] bg-red-50 border border-red-100 p-1.5 px-3 rounded-lg flex items-center gap-1 mb-2 animate-fade-in z-50">
                    <AlertCircle size={10} className="shrink-0" />
                    <span>{errorText}</span>
                  </div>
                )}
                
                {contextType === "program" && onScanFoodClick && (
                  <button
                    type="button"
                    onClick={() => {
                      onScanFoodClick();
                      setIsOpen(false);
                    }}
                    style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#f2f2f7', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    title="Ambil Foto Hidangan"
                  >
                    <Camera size={18} className="text-[#34C759]" />
                  </button>
                )}

                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && chatMessage.trim() && !apiLoading) {
                      e.preventDefault();
                      handleSendChat(chatMessage);
                    }
                  }}
                  placeholder={
                    contextType === "recipe" 
                      ? "Tanya langkah resep..." 
                      : "Ketik pesanmu di sini..."
                  }
                  style={{ flex: 1, border: '1px solid #e5e7eb', borderRadius: '24px', padding: '10px 16px', fontSize: '15px', outline: 'none' }}
                />

                <button
                  type="button"
                  onClick={() => {
                    if (!speechSupport.recognition) {
                      alert('Gunakan Chrome atau Edge untuk fitur suara.');
                      return;
                    }
                    handleMicClick();
                  }}
                  style={{ width: '40px', height: '40px', borderRadius: '50%', background: speechStatus === "listening" ? '#ef4444' : '#f0fdf4', color: speechStatus === "listening" ? 'white' : '#16a34a', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  className={speechStatus === "listening" ? "animate-pulse" : ""}
                >
                  🎤
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (chatMessage.trim() && !apiLoading) {
                      handleSendChat(chatMessage);
                    }
                  }}
                  disabled={!chatMessage.trim() || apiLoading}
                  style={{ width: '40px', height: '40px', borderRadius: '50%', background: chatMessage.trim() && !apiLoading ? '#16a34a' : '#d1d5db', border: 'none', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {apiLoading ? (
                    <Loader2 size={16} className="animate-spin text-white" />
                  ) : (
                    "➤"
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
