import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Scene } from '../App';
import { createChat } from '../services/geminiService';
import type { Chat } from '@google/genai';
import * as JSZip from 'jszip';

// --- ICONS --- //
const PlayIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M8 5V19L19 12L8 5Z"></path></svg>);
const StopIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M6 6H18V18H6V6Z"></path></svg>);
const NextIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M5 18H7V6H5V18ZM8 6V18L19 12L8 6Z"></path></svg>);
const PrevIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M19 6H17V18H19V6ZM16 18V6L5 12L16 18Z"></path></svg>);
const MicIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M12 14C13.6569 14 15 12.6569 15 11V5C15 3.34315 13.6569 2 12 2C10.3431 2 9 3.34315 9 5V11C9 12.6569 10.3431 14 12 14ZM12 16.3C10.24 16.3 8.77 15.26 8.28 13.73H6.72C7.26 15.98 9.42 17.6 12 17.6C14.58 17.6 16.74 15.98 17.28 13.73H15.72C15.23 15.26 13.76 16.3 12 16.3ZM20 11H18V11C18 14.3137 15.3137 17 12 17C8.68629 17 6 14.3137 6 11V11H4C4 11.53 4.14 12.04 4.39 12.5H4.37C4.9 16.14 7.84 19 11.5 19V22H12.5V19C16.16 19 19.1 16.14 19.61 12.5H19.63C19.86 12.04 20 11.53 20 11Z"></path></svg>);
const SendIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M2.01 21L23 12 2.01 3 2 10L17 12 2 14L2.01 21Z"></path></svg>);
const DownloadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}><path d="M13 9V3H11V9H5L12 16L19 9H13ZM12 18V20H20V18H12Z"></path></svg>);

// --- MAIN COMPONENT --- //
interface PresentationPlayerProps {
  scenes: Scene[];
  originalScript: string;
}

interface Message {
  role: 'user' | 'model' | 'system';
  text: string;
}

type Language = 'en' | 'zh';

const PresentationPlayer: React.FC<PresentationPlayerProps> = ({ scenes, originalScript }) => {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState<Language>('en');
  const [isDownloading, setIsDownloading] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const recognitionRef = useRef<any>(null); // SpeechRecognition instance
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentScene = scenes[currentSceneIndex];

  // Initialize Chat
  useEffect(() => {
    const chat = createChat(originalScript);
    setChatSession(chat);
    setMessages([{role: 'system', text: 'Presentation loaded. Ask me anything about the story!'}]);
  }, [originalScript]);

  // Handle Narration
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (synth.speaking) synth.cancel();

    const narrationText = currentScene?.narration?.[activeLanguage];
    if (!narrationText) return;

    const utterance = new SpeechSynthesisUtterance(narrationText);
    utterance.lang = activeLanguage === 'en' ? 'en-US' : 'zh-CN';
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      // Auto-advance to next scene
      if (currentSceneIndex < scenes.length - 1) {
        setCurrentSceneIndex(currentSceneIndex + 1);
      }
    };
    utteranceRef.current = utterance;
    // Auto-play narration for new scene
    synth.speak(utterance);

    return () => {
      if (synth.speaking) synth.cancel();
    };
  }, [currentScene, currentSceneIndex, scenes.length, activeLanguage]);

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- DOWNLOAD LOGIC --- //
  const handleDownload = async () => {
    setIsDownloading(true);
    try {
        const zip = new JSZip();

        for (let i = 0; i < scenes.length; i++) {
            const scene = scenes[i];
            const sceneNum = i + 1;

            // Add image
            const response = await fetch(scene.imageSrc);
            const blob = await response.blob();
            zip.file(`scene-${sceneNum}.png`, blob);

            // Add narrations
            if (scene.narration) {
                zip.file(`scene-${sceneNum}-en.txt`, scene.narration.en);
                zip.file(`scene-${sceneNum}-zh.txt`, scene.narration.zh);
            }
        }

        const content = await zip.generateAsync({ type: "blob" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(content);
        link.download = "ai-presentation.zip";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

    } catch (error) {
        console.error("Failed to create zip file", error);
        alert("An error occurred while trying to download the presentation.");
    } finally {
        setIsDownloading(false);
    }
  };

  // --- CHAT & VOICE LOGIC --- //
  const handleSendMessage = useCallback(async (messageText: string) => {
    if (!messageText.trim() || !chatSession || isAnswering) return;
    
    const text = messageText.trim();
    setUserInput('');
    setMessages(prev => [...prev, { role: 'user', text }]);
    setIsAnswering(true);

    try {
      const response = await chatSession.sendMessage({ message: text });
      setMessages(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'system', text: 'Sorry, I encountered an error.' }]);
    } finally {
      setIsAnswering(false);
    }
  }, [chatSession, isAnswering]);

  const handleVoiceInput = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;
    recognitionRef.current.lang = 'en-US';
    recognitionRef.current.onstart = () => setIsRecording(true);
    recognitionRef.current.onend = () => setIsRecording(false);
    recognitionRef.current.onerror = (event: any) => console.error('Speech recognition error:', event.error);
    recognitionRef.current.onresult = (event: any) => handleSendMessage(event.results[0][0].transcript);
    recognitionRef.current.start();
  };

  const goToScene = (index: number) => {
    if (index >= 0 && index < scenes.length) {
      setCurrentSceneIndex(index);
    }
  };

  const handlePlayNarration = () => {
    if (utteranceRef.current) window.speechSynthesis.speak(utteranceRef.current);
  };
  const handleStopNarration = () => window.speechSynthesis.cancel();
  
  if (!currentScene) return null;
  const currentNarrationText = currentScene.narration?.[activeLanguage] ?? "Narration not available.";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-slate-200">
            Scene {currentSceneIndex + 1} of {scenes.length}
            </h2>
            <button onClick={handleDownload} disabled={isDownloading} className="flex items-center space-x-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:cursor-wait text-white font-bold py-2 px-4 rounded-lg transition-colors">
                <DownloadIcon className="w-5 h-5"/>
                <span>{isDownloading ? 'Packaging...' : 'Download All'}</span>
            </button>
        </div>
        <div className="aspect-video w-full bg-black rounded-lg overflow-hidden border-2 border-slate-700 shadow-lg relative">
          <img src={currentScene.imageSrc} alt={`Scene ${currentSceneIndex + 1}: ${currentScene.prompt}`} className="w-full h-full object-contain" />
          {currentScene.narration && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-4 text-center">
                <p className="text-white text-lg font-medium drop-shadow-md">{currentNarrationText}</p>
            </div>
          )}
        </div>
        <div className="flex justify-between items-center p-2 bg-slate-900/50 rounded-lg">
          <button onClick={() => goToScene(currentSceneIndex - 1)} disabled={currentSceneIndex === 0} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"><PrevIcon className="w-8 h-8" /></button>
          
          <div className="flex items-center space-x-2">
            {currentScene.narration && (
              <>
                <button onClick={handlePlayNarration} disabled={isSpeaking} className="p-2 rounded-full disabled:opacity-50 hover:bg-slate-700 transition-colors"><PlayIcon className="w-7 h-7" /></button>
                <button onClick={handleStopNarration} disabled={!isSpeaking} className="p-2 rounded-full disabled:opacity-50 hover:bg-slate-700 transition-colors"><StopIcon className="w-7 h-7" /></button>
                <div className="h-8 w-px bg-slate-600 mx-2"></div>
              </>
            )}
            {(['en', 'zh'] as Language[]).map(lang => (
                <button key={lang} onClick={() => setActiveLanguage(lang)} className={`px-4 py-1 rounded-md text-sm font-semibold transition-colors ${activeLanguage === lang ? 'bg-cyan-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-slate-300'}`}>
                    {lang === 'en' ? 'EN' : '中文'}
                </button>
            ))}
          </div>

          <button onClick={() => goToScene(currentSceneIndex + 1)} disabled={currentSceneIndex === scenes.length - 1} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"><NextIcon className="w-8 h-8" /></button>
        </div>
      </div>
      
      {/* --- CHAT INTERFACE --- */}
      <div className="lg:col-span-1 bg-slate-900/50 rounded-lg border border-slate-700 flex flex-col h-[30rem] lg:h-auto">
        <h3 className="text-lg font-semibold text-slate-300 p-4 border-b border-slate-700 text-center">Interactive Q&A</h3>
        <div className="flex-grow p-4 overflow-y-auto space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs md:max-w-sm rounded-lg px-4 py-2 ${
                msg.role === 'user' ? 'bg-cyan-800 text-white' : 
                msg.role === 'model' ? 'bg-slate-700 text-slate-200' : 
                'bg-transparent text-slate-400 text-center w-full italic text-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {isAnswering && <div className="flex justify-start"><div className="bg-slate-700 text-slate-200 rounded-lg px-4 py-2 animate-pulse">...</div></div>}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(userInput); }} className="p-4 border-t border-slate-700 flex items-center space-x-2">
          <button type="button" onClick={handleVoiceInput} className={`p-2 rounded-full transition-colors ${isRecording ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-700 hover:bg-slate-600 text-slate-200'}`} aria-label="Use voice input">
            <MicIcon className="w-6 h-6" />
          </button>
          <input 
            type="text" 
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Ask a question..."
            disabled={isAnswering}
            className="w-full bg-slate-700 border border-slate-600 rounded-full py-2 px-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-50"
          />
          <button type="submit" disabled={!userInput.trim() || isAnswering} className="p-2 rounded-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 text-white transition-colors" aria-label="Send message">
            <SendIcon className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default PresentationPlayer;