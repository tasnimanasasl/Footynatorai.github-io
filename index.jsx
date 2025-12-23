import React, { useState, useEffect, useRef } from 'react';
import { Trophy, Sparkles, Search, XCircle, RotateCcw, MessageSquare, BrainCircuit, Loader2 } from 'lucide-react';

// --- Configuration ---
const apiKey = ""; // Managed by environment
const modelName = "gemini-2.5-flash-preview-09-2025";

export default function App() {
  const [view, setView] = useState('start'); 
  const [history, setHistory] = useState([]); // Format: [{q: "...", a: "yes"}]
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [guess, setGuess] = useState(null);
  const [aiCommentary, setAiCommentary] = useState("I'm ready. Think of anyone from Pelé to Mudryk.");
  const [isLoading, setIsLoading] = useState(false);

  const callGemini = async (prompt, systemInstruction) => {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                nextQuestion: { type: "string" },
                isReadyToGuess: { type: "boolean" },
                potentialPlayer: { 
                  type: "OBJECT", 
                  properties: {
                    name: { type: "string" },
                    club: { type: "string" },
                    nationality: { type: "string" },
                    reasoning: { type: "string" }
                  }
                },
                commentary: { type: "string" }
              }
            }
          }
        })
      });
      const data = await response.json();
      return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text);
    } catch (error) {
      console.error("AI Error:", error);
      return null;
    }
  };

  const startNewGame = async () => {
    setView('play');
    setIsLoading(true);
    setHistory([]);
    
    const systemPrompt = `You are Footynator, the world's greatest football oracle. 
    You are playing a 20-questions style game to guess a soccer player.
    Ask the most efficient first question to narrow down billions of players.
    Return JSON.`;

    const result = await callGemini("Start the game with a broad but effective first question.", systemPrompt);
    
    if (result) {
      setCurrentQuestion(result.nextQuestion);
      setAiCommentary(result.commentary || "Let's see if you can beat me.");
    }
    setIsLoading(false);
  };

  const handleAnswer = async (answer) => {
    const newHistory = [...history, { q: currentQuestion, a: answer }];
    setHistory(newHistory);
    setIsLoading(true);

    const historyString = newHistory.map(h => `Q: ${h.q} | A: ${h.a}`).join('\n');
    
    const systemPrompt = `You are Footynator. Analyze the history to find the player.
    
    CRITICAL LOGIC RULES:
    1. AVOID PLAYER COLLISIONS: If multiple famous players fit the description (e.g., Argentinians at Atletico Madrid), DO NOT GUESS YET.
    2. DIFFERENTIATE: Ask about specific details to separate similar players: 
       - Former clubs (e.g., "Did he play in the Premier League?").
       - Physical traits (Height, Footedness).
       - Transfer fees or specific trophies.
    3. CONFIDENCE: Only guess (isReadyToGuess: true) if you have ruled out other obvious similar candidates (like choosing between Julian Alvarez and Angel Correa).
    4. Provide a witty 'commentary' about the specific player profile you're narrowing down.`;

    const result = await callGemini(`Game History:\n${historyString}`, systemPrompt);

    if (result) {
      if (result.isReadyToGuess && result.potentialPlayer) {
        setGuess(result.potentialPlayer);
        setView('guess');
      } else {
        setCurrentQuestion(result.nextQuestion);
        setAiCommentary(result.commentary);
      }
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-4 flex flex-col items-center justify-center font-sans">
      <div className="max-w-md w-full bg-[#111] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl relative">
        
        <div className="p-8 text-center bg-gradient-to-b from-blue-600/10 to-transparent">
          <h1 className="text-4xl font-black italic tracking-tighter text-blue-400 uppercase leading-none">
            Footy<span className="text-white">nator</span> AI
          </h1>
          <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/30 mt-2">Enhanced Reasoning Engine</p>
        </div>

        <div className="p-8 pt-0">
          {view === 'start' && (
            <div className="text-center space-y-8 py-6">
              <div className="w-24 h-24 bg-blue-500/10 border border-blue-500/20 rounded-full mx-auto flex items-center justify-center animate-pulse">
                <BrainCircuit size={48} className="text-blue-500" />
              </div>
              <div className="space-y-2">
                <p className="text-white font-bold text-xl uppercase tracking-tight">Advanced Deep Search</p>
                <p className="text-neutral-500 text-sm px-4">
                  I now differentiate between similar teammates by checking career history, physical traits, and transfer records.
                </p>
              </div>
              <button 
                onClick={startNewGame} 
                className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-blue-500 transition-all active:scale-95 shadow-[0_0_30px_rgba(59,130,246,0.3)]"
              >
                CHALLENGE AI
              </button>
            </div>
          )}

          {view === 'play' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center text-[10px] font-black text-neutral-500 tracking-widest uppercase">
                <span className="flex items-center gap-1">Differentiating Candidates...</span>
                <span className="text-blue-500">History: {history.length}</span>
              </div>

              <div className="bg-neutral-900 border border-white/5 rounded-3xl p-8 min-h-[180px] flex flex-col items-center justify-center text-center relative overflow-hidden">
                {isLoading ? (
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="animate-spin text-blue-500" size={32} />
                    <p className="text-sm font-bold animate-pulse text-blue-400">ANALYZING STATS...</p>
                  </div>
                ) : (
                  <h2 className="text-2xl font-bold leading-tight z-10">{currentQuestion}</h2>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button disabled={isLoading} onClick={() => handleAnswer('yes')} className="py-4 bg-white text-black hover:bg-blue-400 hover:text-white rounded-2xl font-black transition-all">YES</button>
                <button disabled={isLoading} onClick={() => handleAnswer('no')} className="py-4 bg-neutral-800 hover:bg-red-600 rounded-2xl font-black transition-all">NO</button>
                <button disabled={isLoading} onClick={() => handleAnswer('idk')} className="py-4 bg-neutral-900 text-neutral-500 rounded-2xl font-bold transition-all">NOT SURE</button>
              </div>
            </div>
          )}

          {view === 'guess' && guess && (
            <div className="text-center space-y-6 py-4">
              <div className="text-blue-500 font-black text-xs uppercase tracking-[0.4em] mb-[-20px]">Prediction Found</div>
              <div className="bg-blue-600 text-white p-10 rounded-[3rem] shadow-2xl transform scale-105 border-4 border-white/20">
                <h2 className="text-4xl font-black uppercase tracking-tighter mb-2 leading-none">{guess.name}</h2>
                <div className="text-[10px] font-black opacity-80 uppercase tracking-widest">
                  {guess.nationality} • {guess.club}
                </div>
              </div>
              
              <div className="bg-white/5 p-4 rounded-2xl text-left border border-white/10">
                <p className="text-[10px] font-bold text-blue-400 uppercase mb-1">Differentiator Reasoning:</p>
                <p className="text-xs text-neutral-400 leading-relaxed italic">"{guess.reasoning}"</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-2">
                <button onClick={() => setView('start')} className="py-4 bg-white text-black rounded-2xl font-bold">CORRECT</button>
                <button onClick={() => setView('start')} className="py-4 bg-neutral-800 rounded-2xl font-bold">WRONG</button>
              </div>
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-white/5 flex gap-3 items-start">
            <div className="p-2 bg-blue-500/10 rounded-lg shrink-0">
              <MessageSquare size={14} className="text-blue-500" />
            </div>
            <p className="text-[11px] text-neutral-500 italic leading-relaxed">
              {isLoading ? "Consulting the transfer archives..." : aiCommentary}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
