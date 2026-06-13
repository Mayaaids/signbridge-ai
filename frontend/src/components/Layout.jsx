import React from 'react';
import Navbar from './Navbar';

const Layout = ({ children }) => {
  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-dark-950 dark:text-slate-100 transition-colors duration-200 pb-8">
      {/* Dynamic Background Blur Blobs for beautiful glassmorphism aesthetic */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-brand-400/10 dark:bg-brand-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-400/10 dark:bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-[30%] right-[10%] w-[30%] h-[30%] bg-pink-400/5 dark:bg-pink-500/3 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Main navigation */}
      <Navbar />

      {/* Main page content wrapper */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 mt-4">
        {children}
      </main>

      {/* Footer */}
      <footer className="text-center mt-12 text-xs text-slate-400 dark:text-slate-600">
        <p>© 2026 SignBridge AI. Built as an AI Accessibility Communication Platform.</p>
      </footer>
    </div>
  );
};

export default Layout;
