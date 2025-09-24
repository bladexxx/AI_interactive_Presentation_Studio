import React, { useState, useCallback } from 'react';
import { generateImageForScene, generateNarrationScript, splitScriptIntoScenes, DetailLevel, NarrationLangs } from './services/geminiService';
import Header from './components/Header';
import ScriptInput from './components/ScriptInput';
import Loader from './components/Loader';
import PresentationPlayer from './components/VideoPlayer';

export interface Scene {
  imageSrc: string;
  narration: NarrationLangs | null;
  prompt: string;
}

const App: React.FC = () => {
  const [script, setScript] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [addNarration, setAddNarration] = useState<boolean>(true);
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('medium');
  const [error, setError] = useState<string | null>(null);

  const handleGenerateClick = useCallback(async () => {
    if (!script.trim()) {
      setError("Please enter a script before generating.");
      return;
    }

    setIsLoading(true);
    setScenes([]);
    setError(null);

    try {
      setLoadingMessage("Analyzing script and planning scenes...");
      const scenePrompts = await splitScriptIntoScenes(script, detailLevel);

      if (!scenePrompts || scenePrompts.length === 0) {
        throw new Error("Could not identify any scenes in the script.");
      }

      const generatedScenes: Scene[] = [];
      for (let i = 0; i < scenePrompts.length; i++) {
        const scenePrompt = scenePrompts[i];
        setLoadingMessage(`Generating assets for scene ${i + 1}/${scenePrompts.length}...`);
        
        const promises: [Promise<string>, Promise<NarrationLangs | null>] = [
          generateImageForScene(scenePrompt),
          addNarration ? generateNarrationScript(scenePrompt) : Promise.resolve(null)
        ];

        const [sceneImageUrl, sceneNarration] = await Promise.all(promises);
        
        generatedScenes.push({
          imageSrc: sceneImageUrl,
          narration: sceneNarration,
          prompt: scenePrompt,
        });
      }
      setScenes(generatedScenes);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(`Failed to generate presentation. ${errorMessage}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  }, [script, addNarration, detailLevel]);
  
  const isResultReady = scenes.length > 0;

  return (
    <div className="bg-slate-900 text-slate-200 min-h-screen font-sans flex flex-col">
      <Header />
      <main className="flex-grow flex flex-col items-center p-4 md:p-8">
        <div className="w-full max-w-6xl bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-10 space-y-8 border border-slate-700">
          
          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg relative" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}

          {!isLoading && !isResultReady && (
            <>
              <ScriptInput value={script} onChange={setScript} />
               <div className="flex flex-col items-center justify-center space-y-6 my-4">
                  
                  <div className="w-full max-w-md space-y-3">
                    <label className="block text-center text-slate-300 font-medium">Presentation Detail Level</label>
                    <div className="flex justify-between items-center bg-slate-900/50 p-2 rounded-lg border border-slate-700">
                      {(['low', 'medium', 'high'] as DetailLevel[]).map((level) => (
                        <div key={level} className="w-1/3">
                          <input
                            type="radio"
                            id={`detail-${level}`}
                            name="detailLevel"
                            value={level}
                            checked={detailLevel === level}
                            onChange={() => setDetailLevel(level)}
                            className="sr-only peer"
                          />
                          <label
                            htmlFor={`detail-${level}`}
                            className="block w-full text-center capitalize cursor-pointer rounded-md py-2 px-3 transition-colors duration-300 peer-checked:bg-cyan-600 peer-checked:text-white text-slate-300 hover:bg-slate-700"
                          >
                            {level}
                          </label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 text-center">"Low" creates fewer scenes to save resources, "High" creates more.</p>
                  </div>
                  
                  <div className="flex items-center space-x-3 pt-4">
                    <input
                      type="checkbox"
                      id="narration-toggle"
                      checked={addNarration}
                      onChange={(e) => setAddNarration(e.target.checked)}
                      className="h-5 w-5 rounded border-slate-500 bg-slate-700 text-cyan-500 focus:ring-offset-slate-800 focus:ring-2 focus:ring-cyan-500 cursor-pointer"
                    />
                    <label htmlFor="narration-toggle" className="text-slate-300 font-medium cursor-pointer">
                      Add AI Narration (English & Chinese)
                    </label>
                  </div>
              </div>
              <button
                onClick={handleGenerateClick}
                disabled={isLoading || !script.trim()}
                className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg text-lg transition-all duration-300 ease-in-out transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-cyan-400/50"
              >
                Generate Presentation
              </button>
            </>
          )}

          {isLoading && <Loader message={loadingMessage} />}
          
          {isResultReady && (
            <div className="space-y-6">
              <PresentationPlayer 
                scenes={scenes} 
                originalScript={script}
              />
              <button
                onClick={() => {
                  setScenes([]);
                  setScript('');
                  setError(null);
                }}
                className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-3 px-4 rounded-lg text-lg transition-colors duration-300"
              >
                Create Another Presentation
              </button>
            </div>
          )}

        </div>
        <footer className="text-center mt-8 text-slate-500 text-sm">
            <p>Powered by Gemini. Generated content is for creative demonstration.</p>
        </footer>
      </main>
    </div>
  );
};

export default App;