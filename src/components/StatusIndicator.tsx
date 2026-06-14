import { Activity, Camera, Cpu, Volume2 } from "lucide-react";

interface StatusIndicatorProps {
  isWebcamActive: boolean;
  handDetected: boolean;
  simulatorActive: boolean;
  isTtsActive: boolean;
}

export default function StatusIndicator({
  isWebcamActive,
  handDetected,
  simulatorActive,
  isTtsActive,
}: StatusIndicatorProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6" id="status-indicator-grid">
      {/* Webcam State */}
      <div className="flex items-center gap-3 bg-white border border-slate-200/80 rounded-xl p-3 shadow-sm" id="status-webcam">
        <div
          className={`flex items-center justify-center w-8 h-8 rounded-lg ${
            isWebcamActive ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-400"
          }`}
        >
          <Camera size={16} />
        </div>
        <div className="text-left">
          <div className="text-[10px] text-slate-400 tracking-wider font-mono font-medium">WEBCAM</div>
          <div className="text-xs font-semibold text-slate-700">
            {isWebcamActive ? "active" : "disabled"}
          </div>
        </div>
      </div>

      {/* Model State */}
      <div className="flex items-center gap-3 bg-white border border-slate-200/80 rounded-xl p-3 shadow-sm" id="status-model">
        <div
          className={`flex items-center justify-center w-8 h-8 rounded-lg ${
            simulatorActive ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
          }`}
        >
          <Cpu size={16} />
        </div>
        <div className="text-left">
          <div className="text-[10px] text-slate-400 tracking-wider font-mono font-medium">AI ENGINE</div>
          <div className="text-xs font-semibold text-slate-700">
            {simulatorActive ? "Mock (No Key)" : "Gemini 3.5 Active"}
          </div>
        </div>
      </div>

      {/* Detection State */}
      <div className="flex items-center gap-3 bg-white border border-slate-200/80 rounded-xl p-3 shadow-sm" id="status-detection">
        <div
          className={`flex items-center justify-center w-8 h-8 rounded-lg ${
            handDetected ? "bg-emerald-50 text-emerald-600 animate-pulse" : "bg-slate-100 text-slate-400"
          }`}
        >
          <Activity size={16} />
        </div>
        <div className="text-left">
          <div className="text-[10px] text-slate-400 tracking-wider font-mono font-medium">SIGN STATUS</div>
          <div className="text-xs font-semibold text-slate-700">
            {handDetected ? "Hand Tracked" : "Searching..."}
          </div>
        </div>
      </div>

      {/* TTS Engine */}
      <div className="flex items-center gap-3 bg-white border border-slate-200/80 rounded-xl p-3 shadow-sm" id="status-tts">
        <div
          className={`flex items-center justify-center w-8 h-8 rounded-lg ${
            isTtsActive ? "bg-blue-100 text-blue-700 animate-bounce" : "bg-slate-100 text-slate-500"
          }`}
        >
          <Volume2 size={16} />
        </div>
        <div className="text-left">
          <div className="text-[10px] text-slate-400 tracking-wider font-mono font-medium">SPEECH ENGINE</div>
          <div className="text-xs font-semibold text-slate-700">
            {isTtsActive ? "Speaking..." : "Web Speech API"}
          </div>
        </div>
      </div>
    </div>
  );
}
