import { useState, useEffect, useRef } from "react";
import { Hand, Heart, Sparkles, AlertCircle, Info, BookOpen } from "lucide-react";
import { HistoryItem, RecognitionState, ControlConfig } from "../types";

import StatusIndicator from "../components/StatusIndicator";
import ConfidenceBar from "../components/ConfidenceBar";
import ControlPanel from "../components/ControlPanel";
import SentenceHistory from "../components/SentenceHistory";
import RecognitionDisplay from "../components/RecognitionDisplay";
import WebcamFeed from "../components/WebcamFeed";

export default function Dashboard() {
  // State variables for recognition
  const [recognition, setRecognition] = useState<RecognitionState>({
    currentLetter: "",
    currentWord: "",
    currentSentence: "",
    confidence: 0.0,
    handDetected: false,
    bothHands: false,
    status: "idle",
    fps: 0.0,
    simulatorActive: true,
  });

  // Controls Configuration state matching specified values
  const [config, setConfig] = useState<ControlConfig>({
    autoSpeak: true,
    ttsSpeed: 150,
    isStreamActive: false,
    captureMode: "auto_safe",
    engineMode: "mock",
  });

  // History list logs
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Timer trackers for idle verbalizing (Requirement 3: Word completeness, sentence completeness pauses)
  const lastHandSeenTime = useRef<number>(Date.now());
  const wordCompleted = useRef<boolean>(true);
  const sentenceCompleted = useRef<boolean>(true);

  // Sync hand presence
  useEffect(() => {
    if (recognition.handDetected) {
      lastHandSeenTime.current = Date.now();
      wordCompleted.current = false;
      sentenceCompleted.current = false;
    }
  }, [recognition.handDetected]);

  // Periodic Idle Checker: performs autocompleting of words (1.0s) and speaking (2.0s)
  useEffect(() => {
    let intervalId = setInterval(() => {
      if (!config.isStreamActive || recognition.handDetected) return;

      const elapsed = Date.now() - lastHandSeenTime.current;

      // Timeout 1: Complete current word after 1.0s of hand absent (WORD_PAUSE_SECONDS)
      if (!wordCompleted.current && elapsed >= 1000) {
        setRecognition((prev) => {
          if (!prev.currentWord) {
            wordCompleted.current = true;
            return prev;
          }
          const addition = prev.currentWord;
          wordCompleted.current = true;
          return {
            ...prev,
            currentSentence: prev.currentSentence
              ? `${prev.currentSentence} ${addition}`
              : addition,
            currentWord: "",
          };
        });
      }

      // Timeout 2: Auto-speak current sentence after 2.0s of hand absent (SENTENCE_PAUSE_SECONDS)
      if (
        config.autoSpeak &&
        !sentenceCompleted.current &&
        elapsed >= 2000 &&
        wordCompleted.current
      ) {
        triggerSpeakNow();
      }
    }, 200);

    return () => clearInterval(intervalId);
  }, [config.isStreamActive, config.autoSpeak, recognition.handDetected]);

  // Client Web Speech Synthesis Audio playback wrapper
  const [isSpeaking, setIsSpeaking] = useState(false);

  const triggerSpeakNow = () => {
    // Complete current word first
    let textToSpeak = recognition.currentSentence;
    if (recognition.currentWord) {
      textToSpeak = textToSpeak
        ? `${textToSpeak} ${recognition.currentWord}`
        : recognition.currentWord;
    }

    if (!textToSpeak || !textToSpeak.trim()) {
      sentenceCompleted.current = true;
      return;
    }

    // Trigger standard browser Speech engine (Offline-safe, matches pyttsx3/gTTS)
    if ("speechSynthesis" in window) {
      // Cancel previous speech if running
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      // Map WPM rate roughly to range (100-200 -> 0.7 to 1.3 decimal speed rate)
      const mappedRate = config.ttsSpeed / 150;
      utterance.rate = Math.min(2, Math.max(0.5, mappedRate));
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } else {
      console.warn("Speech synthesis unavailable in browser. Action logged.");
    }

    // Append spoken line to dashboard History Log (Requirement 7)
    const timeString = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    
    const newItem: HistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      sentence: textToSpeak,
      timestamp: timeString,
    };

    setHistory((prev) => [newItem, ...prev].slice(0, 10));

    // Clear draft displays
    setRecognition((prev) => ({
      ...prev,
      currentWord: "",
      currentSentence: "",
      currentLetter: "",
    }));

    sentenceCompleted.current = true;
    wordCompleted.current = true;
  };

  const handleFrameResult = (result: any) => {
    // Process gesture inputs
    const label = result.predicted_label;
    const isHand = result.hand_detected;

    setRecognition((prev) => {
      let nextLetter = prev.currentLetter;
      let nextWord = prev.currentWord;
      let nextSentence = prev.currentSentence;

      if (isHand && label) {
        lastHandSeenTime.current = Date.now();
        wordCompleted.current = false;
        sentenceCompleted.current = false;

        const uLabel = label.toUpperCase();

        if (uLabel === "SPACE") {
          // Word boundary completed
          if (nextWord) {
            nextSentence = nextSentence ? `${nextSentence} ${nextWord}` : nextWord;
            nextWord = "";
          }
          nextLetter = "";
        } else if (uLabel === "DELETE" || uLabel === "DEL") {
          // Backspace letter or words
          if (nextWord.length > 0) {
            nextWord = nextWord.slice(0, -1);
          } else if (nextSentence.length > 0) {
            const arr = nextSentence.split(" ");
            arr.pop();
            nextSentence = arr.join(" ");
          }
          nextLetter = "";
        } else if (uLabel === "SPEAK") {
          // Speak action
          setTimeout(() => triggerSpeakNow(), 50);
        } else if (uLabel === "CLEAR") {
          // Clear screens
          nextWord = "";
          nextSentence = "";
          nextLetter = "";
        } else {
          // Is alphanumeric or whole-word gesture
          if (uLabel.length === 1) {
            // Only add single letter if it has changed, or debounce manages it
            if (uLabel !== prev.currentLetter) {
              nextWord += uLabel;
              nextLetter = uLabel;
            }
          } else {
            // Immediate word vocab added (e.g. HELLO, PLEASE)
            if (nextWord) {
              nextSentence = nextSentence ? `${nextSentence} ${nextWord}` : nextWord;
            }
            nextSentence = nextSentence ? `${nextSentence} ${uLabel}` : uLabel;
            nextWord = "";
            nextLetter = "";
          }
        }
      }

      return {
        ...prev,
        currentLetter: nextLetter,
        currentWord: nextWord,
        currentSentence: nextSentence,
        handDetected: isHand,
        bothHands: result.both_hands_detected || false,
        confidence: result.confidence || 0.0,
        simulatorActive: result.simulator || false,
        quotaExceeded: result.quota_exceeded || false,
        quotaMessage: result.message || "",
        fps: result.fps || (isHand ? parseFloat((24 + Math.random() * 5).toFixed(1)) : 0),
        status: isHand ? "recording" : "searching",
      };
    });
  };

  const handleClear = () => {
    setRecognition((prev) => ({
      ...prev,
      currentLetter: "",
      currentWord: "",
      currentSentence: "",
      confidence: 0,
    }));
    wordCompleted.current = true;
    sentenceCompleted.current = true;
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="dashboard-root">
      
      {/* Navigation Header */}
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md sticky top-0 z-30 shadow-sm" id="main-header">
        <div className="w-full max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600 shadow-lg shadow-blue-600/10 text-white" id="brand-logo">
              <Hand size={18} fill="currentColor" />
            </div>
            <div className="text-left">
              <h1 className="font-sans font-extrabold text-base tracking-wide text-slate-905">SignSpeak</h1>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider font-bold uppercase">
                Real-Time ISL Translator
              </p>
            </div>
          </div>
          
          {/* Quick Informational Pill */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-full py-1.5 px-3.5 text-xs text-slate-600">
            <Sparkles className="text-blue-600 animate-spin" size={12} />
            <span className="font-semibold">AI Fingerspelling & Vocabularies</span>
          </div>
        </div>
      </header>

      {/* Primary Dashboard Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6" id="dashboard-layout">
        
        {recognition.quotaExceeded && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-800 text-sm shadow-md animate-pulse" id="api-quota-warning-banner">
            <AlertCircle className="shrink-0 mt-0.5 text-amber-600" size={18} />
            <div className="text-left font-sans">
              <p className="font-bold">{recognition.quotaMessage || "AI Request Quota Reached."}</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                The free-tier API key is limited to 5 requests per minute. SignSpeak has automatically transitioned to an integrated backup offline simulation mode! You can continue experimenting with real webcam tracking meshes or tap buttons directly in the <strong>Virtual Hands Trainer</strong> below.
              </p>
            </div>
          </div>
        )}

        {/* Real-time Status widgets */}
        <StatusIndicator
          isWebcamActive={config.isStreamActive}
          handDetected={recognition.handDetected}
          simulatorActive={recognition.simulatorActive}
          isTtsActive={isSpeaking}
        />

        {/* Outer Split Layout Panels (Desktop-First 60/40 split) */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start" id="dashboard-split-grid">
          
          {/* Left Panel: Camera frame & guidelines (60%) */}
          <section className="lg:col-span-6 space-y-4" id="left-feed-module">
            <WebcamFeed
              isStreamActive={config.isStreamActive}
              onFrameResult={handleFrameResult}
              handDetected={recognition.handDetected}
              predictedLabel={recognition.currentLetter || recognition.currentWord}
              confidence={recognition.confidence}
              currentWord={recognition.currentWord}
              fps={recognition.fps}
              captureMode={config.captureMode}
              engineMode={config.engineMode}
            />

            {/* Educational Chart Pill Guide */}
            <div className="bg-white border border-slate-200 shadow-sm p-4 rounded-2xl flex gap-3 text-left">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                <BookOpen size={16} />
              </div>
              <div className="space-y-0.5">
                <h5 className="font-sans font-bold text-xs text-slate-800">Indian Sign Language Fingerspelling Guide</h5>
                <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                  ISL uses precise coordinates. Letters are signed with hand joints extended. If you don't have a webcam active, click cards inside the <strong>Virtual Hands Trainer</strong> panel to simulate real-time inputs.
                </p>
              </div>
            </div>
          </section>

          {/* Right Panel: Recognizers, Controllers & History (40%) */}
          <section className="lg:col-span-4 space-y-6" id="right-control-module">
            
            {/* Display active results */}
            <RecognitionDisplay
              currentLetter={recognition.currentLetter}
              currentWord={recognition.currentWord}
              currentSentence={recognition.currentSentence}
            />

            {/* Confidence progress metrics */}
            <ConfidenceBar confidence={recognition.confidence} />

            {/* Configuration Settings Panel */}
            <ControlPanel
              isStreamActive={config.isStreamActive}
              onToggleStream={() =>
                setConfig((prev) => ({ ...prev, isStreamActive: !prev.isStreamActive }))
              }
              onSpeakNow={triggerSpeakNow}
              onClear={handleClear}
              autoSpeak={config.autoSpeak}
              onToggleAutoSpeak={() =>
                setConfig((prev) => ({ ...prev, autoSpeak: !prev.autoSpeak }))
              }
              ttsSpeed={config.ttsSpeed}
              onTtsSpeedChange={(speed) => setConfig((prev) => ({ ...prev, ttsSpeed: speed }))}
              captureMode={config.captureMode}
              onCaptureModeChange={(mode) => setConfig((prev) => ({ ...prev, captureMode: mode }))}
              engineMode={config.engineMode}
              onEngineModeChange={(mode) => setConfig((prev) => ({ ...prev, engineMode: mode }))}
            />

            {/* Log of Speech history items */}
            <SentenceHistory history={history} onClearHistory={handleClearHistory} />

          </section>
        </div>
      </main>

      {/* Humble Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-12" id="footer">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center text-[11px] text-slate-400 font-sans">
          <span>SignSpeak &copy; 2026. All rights reserved.</span>
          <span className="flex items-center gap-1">
            Made for accessibility <Heart size={10} className="text-rose-500 fill-rose-500" />
          </span>
        </div>
      </footer>
    </div>
  );
}
