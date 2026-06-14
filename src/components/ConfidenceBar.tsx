interface ConfidenceBarProps {
  confidence: number;
}

export default function ConfidenceBar({ confidence }: ConfidenceBarProps) {
  // Turn score to percentage (0.0 to 1.0 -> 0% to 100%)
  const percentage = Math.min(100, Math.max(0, confidence * 100));

  // Determine scoring colors
  let barColor = "bg-rose-500 shadow-rose-500/10";
  let textColor = "text-rose-600";
  let glowColor = "border-rose-200";
  
  if (confidence >= 0.8) {
    barColor = "bg-emerald-500 shadow-emerald-500/10";
    textColor = "text-emerald-600";
    glowColor = "border-emerald-200";
  } else if (confidence >= 0.6) {
    barColor = "bg-amber-500 shadow-amber-500/10";
    textColor = "text-amber-600";
    glowColor = "border-amber-200";
  } else {
    glowColor = "border-slate-200";
  }

  return (
    <div className={`bg-white border ${glowColor} rounded-xl p-4 shadow-sm`} id="confidence-bar-panel">
      <div className="flex justify-between items-center mb-2" id="confidence-bar-text-row">
        <span className="text-xs text-slate-500 font-mono tracking-wide font-medium">CLASSIFIER CONFIDENCE</span>
        <span className={`text-sm font-semibold font-mono ${textColor}`}>
          {percentage.toFixed(0)}%
        </span>
      </div>
      
      {/* ProgressBar Track Wrapper */}
      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden/80" id="confidence-bar-track">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${barColor}`}
          style={{ width: `${percentage}%` }}
          id="confidence-bar-indicator"
        />
      </div>

      <div className="flex justify-between text-[9px] text-slate-400 font-mono mt-1.5" id="confidence-ticks">
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}
