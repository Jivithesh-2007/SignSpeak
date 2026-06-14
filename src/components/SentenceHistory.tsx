import { useState } from "react";
import { History, Copy, Check, Trash2, Clock } from "lucide-react";
import { HistoryItem } from "../types";

interface SentenceHistoryProps {
  history: HistoryItem[];
  onClearHistory: () => void;
}

export default function SentenceHistory({
  history,
  onClearHistory,
}: SentenceHistoryProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-sm" id="sentence-history-card">
      <div className="flex justify-between items-center mb-4" id="history-header">
        <div className="flex items-center gap-2" id="history-tab">
          <History className="text-emerald-600" size={18} />
          <h3 className="font-sans font-bold text-sm text-slate-800 tracking-wide">SPEECH HISTORY LOG</h3>
        </div>
        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-rose-600 transition-colors"
            id="btn-trash-history"
          >
            <Trash2 size={12} /> Clear Log
          </button>
        )}
      </div>

      <div className="max-h-[220px] overflow-y-auto pr-1 space-y-3 custom-scrollbar" id="history-list">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center" id="history-empty">
            <Clock size={28} className="text-slate-300 mb-2" />
            <p className="text-xs text-slate-400 font-sans">No sentences compiled yet.</p>
            <p className="text-[10px] text-slate-500 mt-1">Spoken translations will log here.</p>
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="group flex justify-between items-start gap-4 p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:border-slate-200 hover:bg-slate-100/30 transition-all duration-150"
              id={`history-row-${item.id}`}
            >
              <div className="space-y-1 text-left flex-1" id={`history-contents-${item.id}`}>
                <p className="text-xs font-semibold text-blue-600 font-mono tracking-[0.05em]" id={`history-time-${item.id}`}>
                  {item.timestamp}
                </p>
                <p className="text-sm text-slate-700 font-sans leading-relaxed break-words" id={`history-text-${item.id}`}>
                  {item.sentence}
                </p>
              </div>

              <button
                onClick={() => handleCopy(item.sentence, item.id)}
                className="flex items-center justify-center p-2 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
                title="Copy to clipboard"
                id={`btn-copy-${item.id}`}
              >
                {copiedId === item.id ? (
                  <Check className="text-emerald-600" size={13} />
                ) : (
                  <Copy size={13} />
                )}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
