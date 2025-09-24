import React from 'react';

interface ScriptInputProps {
  value: string;
  onChange: (value: string) => void;
}

const ScriptInput: React.FC<ScriptInputProps> = ({ value, onChange }) => {
  return (
    <div className="space-y-4">
      <label htmlFor="script" className="block text-xl font-semibold text-slate-300">
        Enter your script for the presentation
      </label>
      <textarea
        id="script"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`e.g.\n\nSCENE START\n\nINT. FUTURISTIC LIBRARY - DAY\n\nA vast, circular library with holographic books floating in the air. A young historian, ELARA, uses gestures to interact with a glowing star chart projection.\n\n---\n\nSCENE START\n\nA close-up on Elara's face, her eyes wide with a new discovery as she points to a previously unseen nebula on the chart.\n\n---\n\nHOW IT WORKS:\n- The AI will analyze your script and break it into scenes.\n- It generates one image and an optional narration for each scene.\n- The result is a slideshow-style presentation you can ask questions about.`}
        rows={15}
        className="w-full bg-slate-900 border-2 border-slate-600 rounded-lg p-4 text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors duration-300 placeholder:text-slate-500"
      />
    </div>
  );
};

export default ScriptInput;