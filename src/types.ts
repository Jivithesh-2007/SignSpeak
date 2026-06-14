export interface RecognitionState {
  currentLetter: string;
  currentWord: string;
  currentSentence: string;
  confidence: number;
  handDetected: boolean;
  bothHands: boolean;
  status: "recording" | "searching" | "idle";
  fps: number;
  simulatorActive: boolean;
  quotaExceeded?: boolean;
  quotaMessage?: string;
}

export interface HistoryItem {
  id: string;
  sentence: string;
  timestamp: string;
}

export interface ControlConfig {
  autoSpeak: boolean;
  ttsSpeed: number;
  isStreamActive: boolean;
  captureMode: "auto_safe" | "manual" | "auto_rapid";
  engineMode: "gemini" | "mock";
}
