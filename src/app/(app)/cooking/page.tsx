"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  X,
  Clock
} from "lucide-react";
import confetti from "canvas-confetti";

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

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export default function CookingPage() {
  const router = useRouter();
  const { activeCookingRecipe, activeCookingStep, setActiveCookingStep, exitCookingMode } = useApp();

  const [isMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [sariTalking, setSariTalking] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerActive, setTimerActive] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isListeningRef = useRef(false);

  const instructions = useMemo(
    () => activeCookingRecipe?.instructions || [],
    [activeCookingRecipe]
  );
  const currentStepText = instructions[activeCookingStep] || "";

  const speakText = useCallback((text: string) => {
    if (typeof window === "undefined") return;
    window.speechSynthesis.cancel();
    setSariTalking(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID"; utterance.rate = 1.25;
    utterance.onend = () => setSariTalking(false);
    utterance.onerror = () => setSariTalking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakStep = useCallback((stepIndex: number) => {
    speakText(`Langkah ke ${stepIndex + 1}. ${instructions[stepIndex] || ""}`);
  }, [instructions, speakText]);

  const handleFinish = useCallback(() => {
    speakText("Selamat! Anda telah menyelesaikan seluruh langkah memasak. Selamat menikmati hidangan!");
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    setTimeout(() => { exitCookingMode(true); router.push("/home"); }, 4500);
  }, [exitCookingMode, router, speakText]);

  const handleNext = useCallback(() => {
    if (activeCookingStep < instructions.length - 1) setActiveCookingStep(activeCookingStep + 1);
    else handleFinish();
  }, [activeCookingStep, handleFinish, instructions.length, setActiveCookingStep]);

  const handlePrev = useCallback(() => {
    if (activeCookingStep > 0) setActiveCookingStep(activeCookingStep - 1);
  }, [activeCookingStep, setActiveCookingStep]);

  const handleVoiceCommand = useCallback((command: string) => {
    if (command.includes("lanjut") || command.includes("berikutnya") || command.includes("next")) handleNext();
    else if (command.includes("kembali") || command.includes("sebelumnya") || command.includes("back")) handlePrev();
    else if (command.includes("ulang") || command.includes("ulangi") || command.includes("repeat")) speakStep(activeCookingStep);
    else if (command.includes("tips") || command.includes("resep")) speakText("Gunakan api sedang agar masakan Anda matang merata tanpa gosong di luar.");
    else if (command.includes("selesai") || command.includes("stop") || command.includes("batal")) handleFinish();
  }, [activeCookingStep, handleFinish, handleNext, handlePrev, speakStep, speakText]);

  const handleVoiceCommandRef = useRef(handleVoiceCommand);
  useEffect(() => {
    handleVoiceCommandRef.current = handleVoiceCommand;
  }, [handleVoiceCommand]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    if (!activeCookingRecipe) router.push("/home");
  }, [activeCookingRecipe, router]);

  useEffect(() => {
    if (activeCookingRecipe && activeCookingRecipe.instructions && !isMuted) {
      const id = setTimeout(() => {
        speakStep(activeCookingStep);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [activeCookingStep, activeCookingRecipe, isMuted, speakStep]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as WindowWithSpeechRecognition;
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = true; rec.interimResults = false; rec.lang = "id-ID";

    rec.onstart = () => { setIsListening(true); setTranscript("Mendengarkan..."); };
    rec.onresult = (event: SpeechRecognitionEventLike) => {
      const command = event.results[event.results.length - 1][0].transcript.trim().toLowerCase();
      setTranscript(command);
      handleVoiceCommandRef.current(command);
    };
    rec.onerror = (event: SpeechRecognitionErrorEventLike) => { if (event.error === "not-allowed") setIsListening(false); };
    rec.onend = () => { if (isListeningRef.current) { try { rec.start(); } catch {} } else setIsListening(false); };

    recognitionRef.current = rec;
    try { rec.start(); } catch {}

    return () => {
      isListeningRef.current = false;
      try { rec.stop(); } catch {}
      if (typeof window !== "undefined") window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (timerActive && timerSeconds > 0) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) { setTimerActive(false); speakText("Waktu timer memasak telah habis!"); confetti({ particleCount: 80, spread: 60 }); return 0; }
          return prev - 1;
        });
      }, 1000);
    } else if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerActive, timerSeconds, speakText]);

  if (!activeCookingRecipe) return null;

  const toggleMic = () => {
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); }
    else { try { recognitionRef.current?.start(); setIsListening(true); } catch {} }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const adjustTimer = (amount: number) => {
    setTimerSeconds((prev) => Math.max(0, prev + amount));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col md:flex-row h-screen overflow-hidden"
      style={{ backgroundColor: "var(--color-bg-primary)" }}
    >
      {/* ── Top Floating HUD ── */}
      <div
        className="absolute top-3 left-3 right-3 md:top-4 md:left-6 md:right-6 z-20 flex justify-between items-center px-4 py-3 md:px-6 md:py-4"
        style={{
          borderRadius: "var(--radius-xl)",
          backgroundColor: "rgba(255,255,255,0.88)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: "var(--color-accent)" }}>
            <Clock className="w-4 h-4" />
          </div>
          <span className="line-clamp-1" style={{ fontSize: "var(--text-subhead)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)" }}>
            {activeCookingRecipe.title}
          </span>
        </div>
        <button
          onClick={() => { exitCookingMode(); router.push("/home"); }}
          className="ios-btn-secondary ios-btn-small flex items-center justify-center"
          style={{ gap: "var(--space-2)", height: "36px" }}
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Keluar Memasak</span>
        </button>
      </div>

      {/* ── LEFT PANE: Step Details ── */}
      <div
        className="flex-1 flex flex-col justify-center px-6 md:px-16 pt-24 pb-10 h-1/2 md:h-full relative"
        style={{ borderRight: "0.5px solid var(--color-separator)" }}
      >
        <div className="flex flex-col max-w-xl mx-auto w-full" style={{ gap: "var(--space-6)" }}>

          {/* Progress */}
          <div className="flex items-center justify-between">
            <span className="ios-tag-brand" style={{ padding: "6px 14px" }}>
              Langkah {activeCookingStep + 1} dari {instructions.length}
            </span>
            <span style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-secondary)" }}>
              {Math.round(((activeCookingStep + 1) / instructions.length) * 100)}% Selesai
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-separator-opaque)" }}>
            <div
              className="h-full transition-all duration-500 ease-out"
              style={{ width: `${((activeCookingStep + 1) / instructions.length) * 100}%`, backgroundColor: "var(--color-brand)" }}
            />
          </div>

          {/* Instruction Text */}
          <div className="min-h-[140px] flex items-center">
            <p style={{ fontSize: "var(--text-title-3)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", lineHeight: "1.5" }}>
              {currentStepText}
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center" style={{ gap: "var(--space-4)", paddingTop: "var(--space-4)" }}>
            <button
              onClick={handlePrev}
              disabled={activeCookingStep === 0}
              className="ios-btn-secondary flex items-center justify-center"
              style={{ width: "52px", height: "52px", padding: "0", opacity: activeCookingStep === 0 ? 0.4 : 1, pointerEvents: activeCookingStep === 0 ? "none" : "auto" }}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              onClick={() => speakStep(activeCookingStep)}
              className="ios-btn-secondary flex-1 flex items-center justify-center"
              style={{ gap: "var(--space-2)" }}
            >
              <Volume2 className="w-5 h-5" style={{ color: "var(--color-brand)" }} />
              <span>Dengarkan Petunjuk</span>
            </button>

            <button
              onClick={handleNext}
              className="ios-btn-primary flex items-center justify-center"
              style={{ width: "52px", height: "52px", padding: "0" }}
            >
              <ChevronRight className="w-6 h-6 text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* ── RIGHT PANE: Sari Assistant & Timer ── */}
      <div
        className="flex-1 flex flex-col justify-center px-6 md:px-16 pt-10 md:pt-24 pb-10 h-1/2 md:h-full relative"
        style={{ backgroundColor: "var(--color-bg-secondary)" }}
      >
        <div className="max-w-md mx-auto w-full flex flex-col items-center" style={{ gap: "var(--space-6)" }}>

          {/* Voice Visualizer */}
          <div className="flex flex-col items-center" style={{ gap: "var(--space-4)" }}>
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full blur-sm opacity-50"
                style={{
                  background: "linear-gradient(to right, var(--color-brand-tint), var(--color-accent-tint))",
                  animation: sariTalking ? "spin 1.5s linear infinite" : "pulse 2s infinite"
                }}
              />
              <button
                onClick={toggleMic}
                className="relative rounded-full flex items-center justify-center transition-all"
                style={{
                  width: "72px",
                  height: "72px",
                  boxShadow: "var(--shadow-lg)",
                  backgroundColor: isListening ? "var(--color-brand)" : "var(--color-bg-primary)",
                  color: isListening ? "white" : "var(--color-label-secondary)",
                  border: "none",
                  cursor: "pointer"
                }}
              >
                {isListening ? <Mic className="w-8 h-8 animate-bounce" /> : <MicOff className="w-8 h-8" />}
              </button>
            </div>

            {isListening && (
              <div className="flex items-center gap-1 h-8">
                <div className="w-1.5 rounded-full wave-bar" style={{ backgroundColor: "var(--color-brand)" }} />
                <div className="w-1.5 rounded-full wave-bar" style={{ backgroundColor: "var(--color-info)" }} />
                <div className="w-1.5 rounded-full wave-bar" style={{ backgroundColor: "var(--color-accent)" }} />
                <div className="w-1.5 rounded-full wave-bar" style={{ backgroundColor: "var(--color-warning)" }} />
                <div className="w-1.5 rounded-full wave-bar" style={{ backgroundColor: "var(--color-brand)" }} />
              </div>
            )}

            <div className="text-center">
              <p style={{ fontSize: "10px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>
                {sariTalking ? "Sari sedang berbicara" : isListening ? "Mendengarkan Perintah Suara" : "Mic Tidak Aktif"}
              </p>
              <p className="max-w-xs truncate" style={{ fontSize: "var(--text-footnote)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)", fontStyle: "italic", marginTop: "4px" }}>
                {isListening ? `"${transcript}"` : "Sentuh ikon mic untuk menyalakan asisten"}
              </p>
            </div>
          </div>

          {/* Voice Commands — shadow only, no border property */}
          <div className="w-full ios-card-inset flex flex-col text-center" style={{ padding: "var(--space-4)", gap: "var(--space-2)" }}>
            <p style={{ fontSize: "9px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>Perintah Suara Khas</p>
            <div className="flex flex-wrap justify-center" style={{ gap: "6px", fontSize: "var(--text-caption)", fontWeight: "var(--weight-semibold)", color: "var(--color-label-primary)" }}>
              {["\u201cLanjut\u201d", "\u201cKembali\u201d", "\u201cUlang\u201d", "\u201cSelesai\u201d"].map((cmd) => (
                <span
                  key={cmd}
                  style={{
                    padding: "4px var(--space-2)",
                    backgroundColor: "var(--color-bg-secondary)",
                    borderRadius: "var(--radius-sm)",
                    boxShadow: "var(--shadow-xs)"
                  }}
                >
                  {cmd}
                </span>
              ))}
            </div>
          </div>

          {/* Timer */}
          <div
            className="w-full ios-card-inset flex items-center justify-between"
            style={{ padding: "var(--space-5)", borderRadius: "var(--radius-xl)", gap: "var(--space-4)" }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: "var(--color-bg-secondary)", boxShadow: "var(--shadow-xs)" }}
              >
                <Clock className="w-5 h-5" style={{ color: "var(--color-brand)" }} />
              </div>
              <div className="text-left">
                <p style={{ fontSize: "9px", fontWeight: "var(--weight-bold)", color: "var(--color-label-secondary)", textTransform: "uppercase", letterSpacing: "var(--tracking-wide)" }}>
                  Timer Memasak
                </p>
                <p style={{ fontSize: "var(--text-title-2)", fontWeight: "var(--weight-bold)", color: "var(--color-label-primary)", letterSpacing: "var(--tracking-tight)", margin: "0" }}>
                  {formatTime(timerSeconds)}
                </p>
              </div>
            </div>

            <div className="flex items-center" style={{ gap: "6px" }}>
              <button
                onClick={() => adjustTimer(-60)}
                className="ios-btn-secondary ios-btn-small"
                style={{ width: "32px", height: "32px", padding: "0", minWidth: "0", fontSize: "10px", fontWeight: "var(--weight-bold)" }}
                title="Kurangi 1 Menit"
              >
                -1m
              </button>
              <button
                onClick={() => setTimerActive(!timerActive)}
                className="ios-btn-primary ios-btn-small flex items-center justify-center"
                style={{
                  width: "36px",
                  height: "36px",
                  padding: "0",
                  minWidth: "0",
                  backgroundColor: timerActive ? "var(--color-accent)" : "var(--color-brand)",
                  boxShadow: "none"
                }}
              >
                {timerActive ? <Pause className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white" />}
              </button>
              <button
                onClick={() => adjustTimer(60)}
                className="ios-btn-secondary ios-btn-small"
                style={{ width: "32px", height: "32px", padding: "0", minWidth: "0", fontSize: "10px", fontWeight: "var(--weight-bold)" }}
                title="Tambah 1 Menit"
              >
                +1m
              </button>
              <button
                onClick={() => { setTimerActive(false); setTimerSeconds(300); }}
                className="ios-btn-secondary ios-btn-small flex items-center justify-center"
                style={{ width: "32px", height: "32px", padding: "0", minWidth: "0" }}
                title="Reset Timer"
              >
                <RotateCcw className="w-3.5 h-3.5" style={{ color: "var(--color-label-secondary)" }} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
