import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Tv, 
  Mic, 
  Volume2, 
  History, 
  TrendingUp, 
  Cpu
} from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="flex flex-col items-center text-center max-w-5xl mx-auto py-12 md:py-20">
      
      {/* Hero Badge */}
      <div className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 font-semibold text-xs mb-6 animate-pulse-slow">
        <Cpu className="h-3.5 w-3.5" />
        <span>MediaPipe & TensorFlow Powered Real-Time AI</span>
      </div>

      {/* Hero Heading */}
      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight max-w-4xl">
        Bridging the Communication Gap with{' '}
        <span className="bg-gradient-to-r from-brand-600 to-indigo-500 dark:from-brand-400 dark:to-indigo-400 bg-clip-text text-transparent">
          SignBridge AI
        </span>
      </h1>

      {/* Hero Subheading */}
      <p className="mt-6 text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl font-light">
        A real-time accessibility platform enabling natural two-way communication between deaf users signing and hearing users speaking.
      </p>

      {/* Hero Actions */}
      <div className="mt-10 flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
        <Link
          to="/interpreter"
          className="group flex items-center justify-center space-x-2 px-8 py-4 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-2xl shadow-xl shadow-brand-500/20 transition-all duration-200 hover:-translate-y-0.5"
        >
          <span>Open Live Interpreter</span>
          <ArrowRight className="h-4.5 w-4.5 group-hover:translate-x-1 transition-transform" />
        </Link>
        <Link
          to="/settings"
          className="flex items-center justify-center space-x-2 px-8 py-4 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl transition-all duration-200"
        >
          <span>Configure Settings</span>
        </Link>
      </div>

      {/* Features Grid Header */}
      <div className="mt-32 w-full text-left">
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
          Core Platform Ecosystem
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Explore the advanced accessibility modules engineered into SignBridge.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 w-full text-left">
        
        {/* Card 1: Hand Tracking */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-brand-500/10 text-brand-600 dark:text-brand-400 p-4 rounded-2xl w-fit mb-6">
            <Tv className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Real-Time Hand Tracking
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Utilizes browser-side WebAssembly MediaPipe model to map 21 coordinates per hand in 3D, keeping local latency at zero.
          </p>
        </div>

        {/* Card 2: Two-way audio */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 p-4 rounded-2xl w-fit mb-6">
            <Mic className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Two-Way Audio Synthesis
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Integrated speech-to-text captures the hearing partner's answers instantly, while text-to-speech reads predictions out loud.
          </p>
        </div>

        {/* Card 3: Custom gestures */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-pink-500/10 text-pink-600 dark:text-pink-400 p-4 rounded-2xl w-fit mb-6">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Dynamic Sign Customizer
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Record, label, and train custom signs on-the-fly. The backend learns from your coordinates to identify your vocabulary.
          </p>
        </div>

        {/* Card 4: History */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 p-4 rounded-2xl w-fit mb-6">
            <History className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Conversation History
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Save transcripts and conversations into your local profile or Firebase Firestore database to read back or save key phrases.
          </p>
        </div>

        {/* Card 5: Analytics */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-amber-500/10 text-amber-600 dark:text-amber-400 p-4 rounded-2xl w-fit mb-6">
            <TrendingUp className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Analytics Dashboard
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Get statistics on most popular words translated, daily accuracy trends, total sessions completed, and active gestures inventory.
          </p>
        </div>

        {/* Card 6: Enterprise ready */}
        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.01] transition-transform duration-200">
          <div className="bg-slate-500/10 text-slate-600 dark:text-slate-400 p-4 rounded-2xl w-fit mb-6">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
            Firebase Integration
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Easily toggle between local mock JSON storage and Firebase/Firestore auth storage via configuration variables.
          </p>
        </div>

      </div>
    </div>
  );
};

export default LandingPage;
