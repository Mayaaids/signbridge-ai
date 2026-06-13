import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  Settings as SettingsIcon, 
  Volume2, 
  Globe, 
  Database,
  Check,
  AlertCircle
} from 'lucide-react';

const SettingsPage = () => {
  const { user } = useAuth();
  const [textSize, setTextSize] = useState(localStorage.getItem('sb_text_size') || 'normal');
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(localStorage.getItem('sb_voice') || '');
  const [speechSpeed, setSpeechSpeed] = useState(parseFloat(localStorage.getItem('sb_speech_speed') || '1.0'));
  const [saveStatus, setSaveStatus] = useState(false);

  useEffect(() => {
    // Get list of voices
    const getVoicesList = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const list = window.speechSynthesis.getVoices();
        setVoices(list);
        if (!selectedVoice && list.length > 0) {
          setSelectedVoice(list[0].name);
        }
      }
    };
    
    getVoicesList();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = getVoicesList;
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem('sb_text_size', textSize);
    localStorage.setItem('sb_voice', selectedVoice);
    localStorage.setItem('sb_speech_speed', speechSpeed.toString());
    
    // Apply text size to body or container if needed
    if (textSize === 'large') {
      document.body.classList.add('text-accessible-lg');
      document.body.classList.remove('text-accessible-xl');
    } else if (textSize === 'xlarge') {
      document.body.classList.add('text-accessible-xl');
      document.body.classList.remove('text-accessible-lg');
    } else {
      document.body.classList.remove('text-accessible-lg', 'text-accessible-xl');
    }

    setSaveStatus(true);
    setTimeout(() => setSaveStatus(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex items-center space-x-3 mb-8">
        <div className="bg-brand-500 text-white p-3 rounded-2xl">
          <SettingsIcon className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">Settings & Configurations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage accessibility preference metrics, speech parameters, and database state.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Navigation settings sidebar */}
        <div className="md:col-span-1 space-y-3">
          <div className="glass-panel p-4 rounded-2xl flex flex-col space-y-1">
            <h3 className="font-semibold text-xs text-slate-400 uppercase tracking-widest px-2 mb-2">Sections</h3>
            <button className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-xl text-left bg-brand-500 text-white font-medium text-sm">
              <User className="h-4 w-4" />
              <span>User Profile</span>
            </button>
            <button className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-300 font-medium text-sm">
              <Volume2 className="h-4 w-4" />
              <span>Speech & Voices</span>
            </button>
            <button className="flex items-center space-x-3 w-full px-3 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-300 font-medium text-sm">
              <Database className="h-4 w-4" />
              <span>Cloud & Storage</span>
            </button>
          </div>
        </div>

        {/* Form contents */}
        <div className="md:col-span-2 space-y-6">
          
          {/* User Profile */}
          <div className="glass-panel p-6 rounded-3xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <User className="h-5 w-5 text-brand-500" />
              <h2 className="font-bold text-lg text-slate-800 dark:text-slate-200">User Profile</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Display Name</label>
                <input 
                  type="text" 
                  value={user?.name || ''} 
                  disabled
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-500 cursor-not-allowed text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Email Address</label>
                <input 
                  type="email" 
                  value={user?.email || ''} 
                  disabled
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-500 cursor-not-allowed text-sm"
                />
              </div>
            </div>
          </div>

          {/* Accessibility & Speech */}
          <div className="glass-panel p-6 rounded-3xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Volume2 className="h-5 w-5 text-brand-500" />
              <h2 className="font-bold text-lg text-slate-800 dark:text-slate-200">Accessibility & Text-To-Speech</h2>
            </div>
            
            {/* Text size selector */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Interface Font Scale</label>
              <div className="grid grid-cols-3 gap-2">
                {['normal', 'large', 'xlarge'].map((size) => (
                  <button
                    key={size}
                    onClick={() => setTextSize(size)}
                    className={`py-2 px-3 border rounded-xl text-sm font-medium transition-all ${
                      textSize === size 
                        ? 'border-brand-500 bg-brand-500/5 text-brand-600 dark:text-brand-400'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {size === 'normal' && 'Standard'}
                    {size === 'large' && 'Large (20px)'}
                    {size === 'xlarge' && 'Extra Large (24px)'}
                  </button>
                ))}
              </div>
            </div>

            {/* TTS Voice selector */}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Synthesis Voice</label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 text-sm focus:border-brand-500"
              >
                {voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
                {voices.length === 0 && (
                  <option value="">Browser default voice engine</option>
                )}
              </select>
            </div>

            {/* Speech rate slider */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Speech Rate (Speed)</label>
                <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">{speechSpeed}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={speechSpeed}
                onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
              />
            </div>
          </div>

          {/* Database System info */}
          <div className="glass-panel p-6 rounded-3xl space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Database className="h-5 w-5 text-brand-500" />
              <h2 className="font-bold text-lg text-slate-800 dark:text-slate-200">Cloud Storage Connection</h2>
            </div>
            
            <div className="flex items-start space-x-3 bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-5 w-5 mt-0.5 shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-semibold">Local Fallback Sandbox Database Active</p>
                <p className="leading-relaxed">
                  SignBridge is executing in local development sandbox mode. Credentials for Firebase are currently unset. Your history, customs, and profiles are saved securely inside local JSON database files (`backend/data/*.json`).
                </p>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex justify-end items-center space-x-3 mt-6">
            {saveStatus && (
              <span className="text-xs text-emerald-500 flex items-center space-x-1 animate-pulse">
                <Check className="h-4 w-4" />
                <span>Settings saved locally</span>
              </span>
            )}
            <button
              onClick={handleSave}
              className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-brand-500/10 transition-transform active:scale-95"
            >
              Save Preferences
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
