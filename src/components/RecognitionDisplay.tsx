import { MessageSquare, Type } from "lucide-react";

interface RecognitionDisplayProps {
  currentLetter: string;
  currentWord: string;
  currentSentence: string;
}

export default function RecognitionDisplay({
  currentLetter,
  currentWord,
  currentSentence,
}: RecognitionDisplayProps) {
  return (
    <div className="space-y-4" id="recognition-display-wrapper">
      {/* Top Section: Active Letter & Active Word splits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="active-digits-cards">
        {/* Massive Active Letter Card */}
        <div className="md:col-span-1 bg-white border border-slate-200/85 rounded-2xl p-5 flex flex-col items-center justify-center text-center relative overflow-hidden shadow-sm" id="card-active-letter animate-fade-in">
          <span className="text-[10px] text-slate-500 font-mono tracking-wider absolute top-4 left-4 flex items-center gap-1 font-medium">
            <Type size={10} /> ACTIVE SIGN
          </span>
          <div className="h-28 flex items-center justify-center mt-3">
            {currentLetter ? (
              <span
                key={currentLetter}
                className="text-6xl font-sans font-bold text-blue-600 select-none animate-bounce"
                id="active-letter-mesh"
              >
                {currentLetter}
              </span>
            ) : (
              <span className="text-sm font-sans font-medium text-slate-400 italic">No Hand</span>
            )}
          </div>
          <span className="text-[10px] text-slate-400 font-sans tracking-wide">Fingerspelled letter</span>
        </div>

        {/* Current Word progress card */}
        <div className="md:col-span-2 bg-white border border-slate-200/85 rounded-2xl p-5 flex flex-col justify-between shadow-sm" id="card-active-word">
          <div className="flex justify-between items-center mb-1" id="active-word-header">
            <span className="text-[10px] text-slate-500 font-mono tracking-wider font-medium">CURRENT WORD ACCUMULATION</span>
            <span className="text-[10px] text-blue-700 font-mono bg-blue-50 px-1.5 py-0.5 rounded font-bold">
              building
            </span>
          </div>

          <div className="my-auto py-4 min-h-[4rem] flex flex-wrap gap-2 items-center text-left" id="active-word-characters">
            {currentWord ? (
              currentWord.split("").map((char, index) => (
                <span
                  key={index}
                  className="inline-flex items-center justify-center min-w-[2.2rem] h-10 border border-blue-105 bg-blue-50 text-slate-800 rounded-lg text-lg font-bold font-mono shadow-sm hover:scale-105 transition-transform"
                >
                  {char}
                </span>
              ))
            ) : (
              <p className="text-slate-400 text-sm font-sans italic">
                Form letters to compile word nodes...
              </p>
            )}
          </div>

          <p className="text-[10px] text-slate-400 font-sans text-left">
            Hold sign for 1.5s for duplication. Use SPACE gesture to finalize word.
          </p>
        </div>
      </div>

      {/* Running Sentence Container */}
      <div className="bg-white border border-slate-200/85 rounded-2xl p-5 text-left shadow-sm" id="card-running-sentence">
        <div className="flex items-center gap-2 mb-3" id="running-sentence-header">
          <MessageSquare className="text-blue-650 text-blue-600" size={16} />
          <span className="text-xs font-bold text-slate-800 font-sans tracking-wide">TRANSLATED SENTENCE DRAFT</span>
        </div>

        <div className="min-h-[5.5rem] bg-slate-50 border border-slate-100 rounded-xl p-4 shadow-inner" id="running-sentence-container">
          {currentSentence ? (
            <p className="text-base text-slate-800 font-medium leading-relaxed font-sans" id="running-sentence-text">
              {currentSentence}
              <span className="inline-block w-2 h-4 bg-blue-600 ml-1.5 animate-pulse" />
            </p>
          ) : (
            <p className="text-sm text-slate-400 italic font-sans" id="running-sentence-placeholder">
              Assemble words. Total translated sentences will speak and clear into speech logs.
            </p>
          )}
        </div>
        
        <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono mt-2" id="running-sentence-guidelines font-mono">
          <span>Wave hands (CLEAR) to wipe complete screen</span>
          <span>Thumbs-down (DELETE) to backspace</span>
        </div>
      </div>
    </div>
  );
}
