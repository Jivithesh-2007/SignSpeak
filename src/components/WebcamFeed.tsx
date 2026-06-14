import { useRef, useState, useEffect } from "react";
import { Camera, CameraOff, Sparkles, RefreshCw } from "lucide-react";
import HandLandmarkOverlay from "./HandLandmarkOverlay";

interface WebcamFeedProps {
  isStreamActive: boolean;
  onFrameResult: (result: any) => void;
  handDetected: boolean;
  predictedLabel: string;
  confidence: number;
  currentWord: string;
  fps: number;
  captureMode?: "auto_safe" | "manual" | "auto_rapid";
  engineMode?: "gemini" | "mock";
}

export default function WebcamFeed({
  isStreamActive,
  onFrameResult,
  handDetected,
  predictedLabel,
  confidence,
  currentWord,
  fps,
  captureMode = "auto_safe",
  engineMode = "gemini",
}: WebcamFeedProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [activeVirtualSign, setActiveVirtualSign] = useState<string | null>(null);

  // Dimension scaling constants
  const width = 640;
  const height = 480;

  // Toggle user camera stream
  useEffect(() => {
    if (isStreamActive) {
      setCameraError(null);
      navigator.mediaDevices
        .getUserMedia({ video: { width: 640, height: 480 } })
        .then((mediaStream) => {
          setStream(mediaStream);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        })
        .catch((err) => {
          console.warn("Camera capture error:", err);
          setCameraError(
            "Webcam permission blocked/unavailable. Use the Virtual Gesture Panel below to try SignSpeak without a camera!"
          );
        });
    } else {
      // Release camera streams
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setIsTranslating(false);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isStreamActive]);

  // Periodic frame grabber with configurable intervals
  useEffect(() => {
    let intervalId: any = null;

    if (isStreamActive && stream && !cameraError && captureMode !== "manual") {
      // auto_safe -> 12s interval (5 requests per minute maximum), auto_rapid -> 1s interval
      const intervalMs = captureMode === "auto_safe" ? 12000 : 1000;
      intervalId = setInterval(() => {
        captureAndTranslateFrame();
      }, intervalMs);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isStreamActive, stream, cameraError, captureMode]);

  const captureAndTranslateFrame = async () => {
    const video = videoRef.current;
    if (!video || video.paused || video.ended) return;

    // Create a hidden canvas to grab the JPEG frame
    const canvas = document.createElement("canvas");
    canvas.width = 320; // Downscale slightly to save bandwidth and improve API speeds
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Render frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get Base64 image data
    const base64Image = canvas.toDataURL("image/jpeg", 0.7);

    setIsTranslating(true);
    try {
      const response = await fetch("/api/translate-frame", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          image: base64Image,
          forceMock: engineMode === "mock"
        }),
      });

      if (response.ok) {
        const result = await response.json();
        onFrameResult(result);
      }
    } catch (e) {
      console.error("Frame translation dispatch error:", e);
    } finally {
      setIsTranslating(false);
    }
  };

  // Virtual sign triggers (lets users mock sign creations)
  const triggerVirtualSign = (label: string) => {
    setActiveVirtualSign(label);
    
    // Construct mock frame output JSON conforming to spec
    const isL = label.length === 1;
    onFrameResult({
      hand_detected: true,
      both_hands_detected: label === "SPEAK" || label === "CLEAR",
      predicted_label: label,
      confidence: 0.96,
      letter_prediction: isL ? label : null,
      word_prediction: !isL ? label : null,
      simulator: false, // Make it act as a successful API response
    });

    // Clear active highlight after brief time
    setTimeout(() => {
      // Simulate hand removal after gesture input
      onFrameResult({
        hand_detected: false,
        both_hands_detected: false,
        predicted_label: null,
        confidence: 0.0,
        letter_prediction: null,
        word_prediction: null,
        simulator: false,
      });
      setActiveVirtualSign(null);
    }, 1200);
  };

  return (
    <div className="flex flex-col gap-4" id="webcam-feed-container">
      {/* Primary Video Screen */}
      <div
        className={`relative aspect-[4/3] w-full rounded-2xl bg-slate-900 border overflow-hidden shadow-sm group transition-all duration-300 ${
          handDetected
            ? "border-emerald-500 shadow-emerald-100 ring-1 ring-emerald-400/30"
            : "border-slate-200 shadow-sm"
        }`}
        id="camera-frame-screen"
      >
        {/* Top Indicators Bar */}
        <div className="absolute top-4 left-4 z-20 flex gap-2" id="camera-overlay-capsules">
          {handDetected && (
            <span className="flex items-center gap-1 bg-emerald-500/90 text-[10px] text-zinc-950 font-bold px-2 py-1 rounded-full uppercase tracking-wider animate-pulse shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-950" /> Hand Detected
            </span>
          )}
          {isTranslating && (
            <span className="flex items-center gap-1 bg-blue-600/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-md">
              <RefreshCw size={10} className="animate-spin" /> Translating...
            </span>
          )}
        </div>

        {/* FPS Indicator Top-Right Corner */}
        {isStreamActive && (
          <span className="absolute top-4 right-4 z-20 bg-slate-950/80 text-[10px] font-mono text-emerald-400 font-semibold px-2 py-1 rounded-md border border-slate-700/50">
            {fps} FPS
          </span>
        )}

        {/* Video stream rendering */}
        {isStreamActive && !cameraError ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
              id="webcam-video-node"
            />
            {/* Real Canvas element to copy image details */}
            <canvas ref={canvasRef} className="hidden" />
            {/* Draw MediaPipe joints overlay */}
            <HandLandmarkOverlay
              handDetected={handDetected}
              predictedLabel={predictedLabel}
              canvasRef={overlayCanvasRef}
              width={640}
              height={480}
            />
          </>
        ) : (
          /* Blank state screen */
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none bg-slate-50" id="camera-blank-state">
            <div className="w-16 h-16 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-4 shadow-sm animate-pulse">
              <CameraOff size={28} />
            </div>
            {cameraError ? (
              <div className="max-w-md px-4" id="camera-error-message">
                <p className="text-sm font-semibold text-amber-700 mb-1">Camera Permission Blocked</p>
                <p className="text-xs text-slate-500 leading-relaxed font-sans">{cameraError}</p>
              </div>
            ) : (
              <div id="camera-prompt-message">
                <p className="text-sm font-semibold text-slate-700">Camera Feed Offline</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm font-sans">
                  Click log parameters above or start the webcam to begin real-time gesture matching.
                </p>
              </div>
            )}
          </div>
        )}

        {/* bottom overlay text overlay details */}
        {isStreamActive && (
          <div
              className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent pt-12 pb-4 px-5 text-left z-20"
            id="camera-overlay-info"
          >
            <div className="flex flex-wrap items-center justify-between gap-3" id="camera-info-row">
              <div className="space-y-0.5" id="camera-sign-group">
                <span className="text-[10px] text-slate-400 font-mono block tracking-wider uppercase">Active Interpretation</span>
                <span className="text-lg font-bold text-white font-sans">
                  Letter:{" "}
                  <span className="text-blue-400 font-mono font-extrabold">
                    {predictedLabel && predictedLabel.length === 1 ? predictedLabel : "NONE"}
                  </span>
                  {"  "}|{"  "}
                  Word:{" "}
                  <span className="text-emerald-400 font-bold uppercase">
                    {currentWord || "(building)"}
                  </span>
                </span>
              </div>
              
              {/* Shutter Button for captures (Rate safe & intuitive) */}
              <div className="flex-1 min-w-[120px] max-w-xs" id="shutter-button-container">
                <button
                  onClick={() => captureAndTranslateFrame()}
                  disabled={isTranslating}
                  className={`flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl font-bold font-sans text-xs transition-all shadow-md active:scale-95 disabled:opacity-60 whitespace-nowrap ${
                    captureMode === "manual"
                      ? "bg-amber-500 hover:bg-amber-600 text-zinc-950 hover:shadow-amber-500/20 ring-1 ring-amber-400 animate-pulse font-extrabold"
                      : "bg-blue-600 hover:bg-blue-700 text-white hover:shadow-blue-500/20"
                  }`}
                  id="btn-shutter-capture"
                  title={captureMode === "manual" ? "Press to capture and recognize sign instantly!" : "Capture frame immediately"}
                >
                  <Camera size={13} className={captureMode === "manual" ? "animate-bounce" : ""} />
                  {isTranslating ? "Translating..." : captureMode === "manual" ? "CAPTURE SHUTTER" : "SNAP FRAME NOW"}
                </button>
              </div>

              {handDetected && (
                <div className="bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-lg text-right" id="camera-confidence-metric">
                  <span className="text-[9px] text-slate-500 font-mono block">ACCURACY MATCH</span>
                  <span className="text-xs font-bold font-mono text-emerald-400">
                    {(confidence * 100).toFixed(0)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Virtual Sign Panel (Requirement: fallback interactive mode for iframe preview) */}
      <div className="bg-white border border-slate-200 hover:border-slate-300 transition-colors rounded-2xl p-4 text-left shadow-sm" id="virtual-sign-panel font-sans">
        <div className="flex items-center gap-1.5 mb-3" id="virtual-header">
          <Sparkles className="text-blue-600" size={15} />
          <h4 className="font-sans font-bold text-xs text-slate-800 tracking-wide uppercase">
            Virtual Hands Trainer (Click to test)
          </h4>
        </div>
        
        <div className="space-y-3" id="virtual-panel-body">
          {/* Alphanumeric sign triggers */}
          <div>
            <span className="text-[10px] text-slate-500 font-mono block mb-1.5">Alphabet Signs (Fingerspelling)</span>
            <div className="flex flex-wrap gap-1.5" id="virtual-alphabet-triggers">
              {["A", "B", "C", "D", "E", "H", "O", "S", "W", "Y"].map((letter) => (
                <button
                  key={letter}
                  onClick={() => triggerVirtualSign(letter)}
                  className={`w-8 h-8 flex items-center justify-center font-mono font-bold text-xs rounded-lg border transition-all ${
                    activeVirtualSign === letter
                      ? "bg-blue-600 text-white border-blue-600 shadow-md scale-110"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-750 border-slate-200 hover:border-slate-300 hover:text-slate-900 shadow-sm active:scale-95"
                  }`}
                  id={`btn-virtual-${letter}`}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Dialog Signs and Controls */}
          <div>
            <span className="text-[10px] text-slate-500 font-mono block mb-1.5">Direct Word Signs & Control Gestures</span>
            <div className="flex flex-wrap gap-1.5" id="virtual-word-triggers">
              {["HELLO", "THANK YOU", "YES", "NO", "SPACE", "DELETE", "SPEAK", "CLEAR"].map((word) => (
                <button
                  key={word}
                  onClick={() => triggerVirtualSign(word)}
                  className={`px-2.5 py-1.5 text-[10px] font-semibold rounded-lg border transition-all capitalize shadow-sm ${
                    activeVirtualSign === word
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-md scale-105"
                      : word === "SPACE" || word === "DELETE" || word === "SPEAK" || word === "CLEAR"
                      ? "bg-blue-50 hover:bg-blue-105 text-blue-700 border-blue-100 font-bold"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                  id={`btn-virtual-${word}`}
                >
                  {word.toLowerCase().replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
