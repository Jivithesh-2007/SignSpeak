import { Play, Square, Volume2, RotateCcw, Sliders, Clock, Camera, Zap, Cpu } from "lucide-react";

interface ControlPanelProps {
  isStreamActive: boolean;
  onToggleStream: () => void;
  onSpeakNow: () => void;
  onClear: () => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  ttsSpeed: number;
  onTtsSpeedChange: (speed: number) => void;
  captureMode: "auto_safe" | "manual" | "auto_rapid";
  onCaptureModeChange: (mode: "auto_safe" | "manual" | "auto_rapid") => void;
  engineMode: "gemini" | "mock";
  onEngineModeChange: (mode: "gemini" | "mock") => void;
}

export default function ControlPanel({
  isStreamActive,
  onToggleStream,
  onSpeakNow,
  onClear,
  autoSpeak,
  onToggleAutoSpeak,
  ttsSpeed,
  onTtsSpeedChange,
  captureMode,
  onCaptureModeChange,
  engineMode,
  onEngineModeChange,
}: ControlPanelProps) {
  return (
    <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm" id="control-panel-card">
      <div className="flex items-center gap-2 mb-4" id="controls-header">
        <Sliders className="text-blue-600" size={18} />
        <h3 className="font-sans font-bold text-sm text-slate-800 tracking-wide">SYSTEM CONTROLS</h3>
      </div>

      <div className="space-y-5" id="controls-body">
        {/* Toggle Webcam Capturing stream */}
        <div className="flex flex-col gap-2" id="controls-actions">
          <button
            onClick={onToggleStream}
            className={`flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
              isStreamActive
                ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 active:scale-95"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100 active:scale-95"
            }`}
            id="btn-toggle-webcam"
          >
            {isStreamActive ? (
              <>
                <Square size={16} fill="currentColor" /> Stop Webcam Stream
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" /> Start Webcam Translator
              </>
            )}
          </button>
        </div>

        {/* Quick Speak and Clear Operations */}
        <div className="grid grid-cols-2 gap-3" id="controls-triggers">
          <button
            onClick={onSpeakNow}
            disabled={!isStreamActive}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 disabled:hover:bg-blue-50 text-blue-700 border border-blue-100 rounded-xl text-xs font-semibold transition-all duration-150"
            id="btn-speak-sentence"
          >
            <Volume2 size={14} /> Speak Sentence
          </button>
          
          <button
            onClick={onClear}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all duration-150"
            id="btn-clear-sentence"
          >
            <RotateCcw size={14} /> Clear Buffers
          </button>
        </div>

        <div className="h-px bg-slate-100 my-1" />

        {/* NEW: AI Engine Mode Selector */}
        <div className="space-y-2.5 text-left" id="controls-ai-engine">
          <span className="text-xs font-bold text-slate-800 font-sans tracking-wide uppercase">AI Translation Engine</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" id="ai-engine-options">
            
            <label className={`flex flex-col gap-1.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-150 h-full ${
              engineMode === "gemini" 
                ? "bg-blue-50/50 border-blue-200 text-slate-800 ring-1 ring-blue-100" 
                : "bg-slate-50/40 border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
              <div className="flex items-center gap-2 font-sans text-xs font-bold text-slate-800">
                <input
                  type="radio"
                  name="engineMode"
                  value="gemini"
                  checked={engineMode === "gemini"}
                  onChange={() => onEngineModeChange("gemini")}
                  className="text-blue-600 focus:ring-blue-500 border-slate-300"
                />
                <Cpu size={14} className="text-blue-600" />
                Gemini 3.5 Live
              </div>
              <p className="text-[10px] text-slate-500 leading-normal pl-5">
                Real-time multimodal AI fingerspelling. Requires API key.
              </p>
            </label>

            <label className={`flex flex-col gap-1.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-150 h-full ${
              engineMode === "mock" 
                ? "bg-amber-50/40 border-amber-200 text-slate-800 ring-1 ring-amber-100" 
                : "bg-slate-50/40 border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
              <div className="flex items-center gap-2 font-sans text-xs font-bold text-slate-800">
                <input
                  type="radio"
                  name="engineMode"
                  value="mock"
                  checked={engineMode === "mock"}
                  onChange={() => onEngineModeChange("mock")}
                  className="text-amber-600 focus:ring-amber-500 border-slate-300"
                />
                <Cpu size={14} className="text-amber-600" />
                Mock (No Key)
              </div>
              <p className="text-[10px] text-slate-500 leading-normal pl-5">
                Rate safe, instant local predictions. No key needed!
              </p>
            </label>

          </div>
        </div>

        <div className="h-px bg-slate-100 my-1" />

        {/* NEW: Camera Translation Mode Selector to prevent 429 errors */}
        <div className="space-y-2.5 text-left" id="controls-capture-mode">
          <span className="text-xs font-bold text-slate-800 font-sans tracking-wide uppercase">Camera Translation Mode</span>
          <div className="grid grid-cols-1 gap-2" id="capture-mode-options">
            
            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-150 ${
              captureMode === "auto_safe" 
                ? "bg-blue-50/50 border-blue-200 text-slate-800 ring-1 ring-blue-100" 
                : "bg-slate-50/40 border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
              <input
                type="radio"
                name="captureMode"
                value="auto_safe"
                checked={captureMode === "auto_safe"}
                onChange={() => onCaptureModeChange("auto_safe")}
                className="mt-0.5 text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              <div className="text-left font-sans text-xs">
                <span className="font-bold flex items-center gap-1.5 text-slate-800">
                  <Clock size={13} className="text-blue-600" />
                  Auto-Save Quota (12s interval)
                </span>
                <p className="text-[10px] text-slate-550 mt-0.5 leading-normal">
                  Fitted perfectly for free tier (handles Max 5 calls/min).
                </p>
              </div>
            </label>

            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-150 ${
              captureMode === "manual" 
                ? "bg-blue-50/50 border-blue-200 text-slate-800 ring-1 ring-blue-100" 
                : "bg-slate-50/40 border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
              <input
                type="radio"
                name="captureMode"
                value="manual"
                checked={captureMode === "manual"}
                onChange={() => onCaptureModeChange("manual")}
                className="mt-0.5 text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              <div className="text-left font-sans text-xs">
                <span className="font-bold flex items-center gap-1.5 text-slate-800">
                  <Camera size={13} className="text-amber-600 fill-amber-50" />
                  Manual Shutter (Rate Safe)
                </span>
                <p className="text-[10px] text-slate-550 mt-0.5 leading-normal">
                  Take dynamic snapshots when ready. Consumes 0 auto quota!
                </p>
              </div>
            </label>

            <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-150 ${
              captureMode === "auto_rapid" 
                ? "bg-rose-50/30 border-rose-200 text-slate-800 ring-1 ring-rose-100/55" 
                : "bg-slate-50/40 border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}>
              <input
                type="radio"
                name="captureMode"
                value="auto_rapid"
                checked={captureMode === "auto_rapid"}
                onChange={() => onCaptureModeChange("auto_rapid")}
                className="mt-0.5 text-rose-500 focus:ring-rose-400 border-slate-300"
              />
              <div className="text-left font-sans text-xs">
                <span className="font-bold flex items-center gap-1.5 text-slate-800">
                  <Zap size={13} className="text-rose-500" />
                  Rapid Auto (1s interval)
                </span>
                <p className="text-[10px] text-rose-700/80 mt-0.5 leading-normal">
                  Original real-time rate. Strong chance of triggering 429 quota block on free keys.
                </p>
              </div>
            </label>

          </div>
        </div>

        <div className="h-px bg-slate-100 my-1" />

        {/* Configurations Parameters */}
        <div className="space-y-4" id="controls-params">
          {/* Toggle AutoSpeak */}
          <div className="flex items-center justify-between" id="control-auto-speak-container">
            <span className="text-xs text-slate-600 font-medium font-sans text-left">Auto-Speak on Complete</span>
            <label className="relative inline-flex items-center cursor-pointer" id="switch-auto-speak">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={onToggleAutoSpeak}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-305 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600" />
            </label>
          </div>

          {/* Speech Rate Slider */}
          <div className="space-y-1.5" id="control-tts-rate-container">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600 font-medium font-sans">Speech Speed (Rate)</span>
              <span className="text-blue-700 font-mono text-[10px] bg-blue-50 px-1.5 py-0.5 rounded font-bold">
                {ttsSpeed} wpm
              </span>
            </div>
            <input
              type="range"
              min="100"
              max="200"
              step="10"
              value={ttsSpeed}
              onChange={(e) => onTtsSpeedChange(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
              id="slider-tts-rate"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-mono">
              <span>Slower</span>
              <span>Default (150)</span>
              <span>Faster</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
