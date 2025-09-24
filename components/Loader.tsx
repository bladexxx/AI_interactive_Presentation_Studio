
import React from 'react';

interface LoaderProps {
  message: string;
}

const Loader: React.FC<LoaderProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 p-8 text-center bg-slate-900/50 rounded-lg">
      <div className="w-16 h-16 border-4 border-t-4 border-slate-600 border-t-cyan-400 rounded-full animate-spin"></div>
      <h2 className="text-xl font-semibold text-cyan-300">Generating Your Video...</h2>
      <p className="text-slate-400 max-w-md">{message}</p>
    </div>
  );
};

export default Loader;
