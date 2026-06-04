import React, { useEffect, useRef, useState } from "react";
import { Camera, X, RefreshCw, Check } from "lucide-react";

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (base64: string, mimeType: string) => void;
}

export default function CameraModal({ isOpen, onClose, onCapture }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Start live viewport camera
  const startCamera = async () => {
    try {
      setCameraError(null);
      setCapturedImage(null);
      
      // Stop old tracks if any
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error("Camera access failed", err);
      setCameraError("Gagal mengakses kamera. Harap izinkan akses kamera di peramban Anda.");
    }
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
    }
    return () => {
      // Clean up track stream on close/unmount
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isOpen]);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current || !stream) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Set canvas dimensions to match video stream resolution
    const videoWidth = video.videoWidth || video.clientWidth || 640;
    const videoHeight = video.videoHeight || video.clientHeight || 480;
    
    canvas.width = videoWidth;
    canvas.height = videoHeight;
    
    const context = canvas.getContext("2d");
    if (!context) return;

    // Draw frame
    context.drawImage(video, 0, 0, videoWidth, videoHeight);
    
    // Base64 conversion
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedImage(dataUrl);

    // Stop streams once frame is snatched to conserve resource/battery
    stream.getTracks().forEach(track => track.stop());
    setStream(null);
  };

  const handleRetake = () => {
    startCamera();
  };

  const handleConfirm = () => {
    if (!capturedImage) return;
    const base64Clean = capturedImage.split(",")[1];
    onCapture(base64Clean, "image/jpeg");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black z-[99999] flex flex-col justify-between overflow-hidden">
      {/* Hidden processing canvas standard */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Top action bar */}
      <div className="absolute top-0 left-0 right-0 h-16 flex items-center justify-between px-5 bg-gradient-to-b from-black/60 to-transparent z-50">
        <span className="text-white text-sm font-bold tracking-tight">
          {capturedImage ? "Pratinjau Foto" : "Arahkan Kamera"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 bg-black/40 hover:bg-black/60 active:scale-95 text-white rounded-full flex items-center justify-center transition-all cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      {/* Camera stream view or preview */}
      <div className="flex-1 w-full bg-black flex items-center justify-center relative overflow-hidden">
        {cameraError ? (
          <div className="text-center p-6 text-white max-w-sm">
            <p className="text-sm border border-red-500/20 bg-red-500/10 p-4 rounded-2xl leading-relaxed text-red-300">
              {cameraError}
            </p>
            <button
              onClick={startCamera}
              className="mt-4 px-5 py-2 text-xs font-bold bg-white text-black hover:bg-gray-100 rounded-full cursor-pointer transition-all"
            >
              Coba Lagi
            </button>
          </div>
        ) : capturedImage ? (
          <img
            src={capturedImage}
            alt="Captured preview"
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Bottom bar control action layout */}
      <div className="bg-black/95 border-t border-white/5 py-8 px-6 flex items-center justify-center min-h-[140px] z-50">
        {!capturedImage ? (
          <div className="flex flex-col items-center gap-2">
            {/* Capture button outer circle boundary */}
            <button
              type="button"
              disabled={!!cameraError}
              onClick={handleCapture}
              className="w-20 h-20 bg-white hover:bg-gray-100 active:scale-90 rounded-full border-4 border-black ring-4 ring-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
            />
            <span className="text-white/60 text-[10px] font-semibold tracking-wider uppercase mt-1">SAY CHEESE!</span>
          </div>
        ) : (
          <div className="flex gap-4 w-full max-w-md">
            <button
              type="button"
              onClick={handleRetake}
              className="flex-1 h-13 bg-[#2C2C2E] text-white hover:bg-[#3A3A3C] active:scale-[0.98] transition-all rounded-2xl flex items-center justify-center gap-2 font-bold text-sm cursor-pointer"
            >
              <RefreshCw size={16} />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 h-13 bg-[#34C759] text-white hover:bg-[#2db04e] active:scale-[0.98] transition-all rounded-2xl flex items-center justify-center gap-2 font-bold text-sm cursor-pointer shadow-lg shadow-[#34C759]/20"
            >
              <Check size={16} />
              <span>Gunakan Foto Ini</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
