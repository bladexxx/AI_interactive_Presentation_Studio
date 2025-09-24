import React from 'react';

const FilmReelIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M19.9999 4C21.1045 4 21.9999 4.89543 21.9999 6V18C21.9999 19.1046 21.1045 20 19.9999 20H3.99993C2.89536 20 1.99993 19.1046 1.99993 18V6C1.99993 4.89543 2.89536 4 3.99993 4H19.9999ZM19.9999 6H3.99993V8H19.9999V6ZM19.9999 10H16.9999V14H19.9999V10ZM6.99993 10H3.99993V14H6.99993V10ZM19.9999 16H3.99993V18H19.9999V16Z"></path>
    </svg>
);


const Header: React.FC = () => {
  return (
    <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-10">
      <div className="container mx-auto px-4 py-4 flex items-center justify-center">
        <FilmReelIcon className="w-8 h-8 mr-3 text-cyan-400" />
        <h1 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-200">
          AI Interactive Presentation Studio
        </h1>
      </div>
    </header>
  );
};

export default Header;