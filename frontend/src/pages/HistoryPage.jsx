import React, { useState, useEffect } from 'react';
import { historyService } from '../services/api';
import { 
  History, 
  Search, 
  Trash2, 
  Calendar, 
  Clock, 
  MessageSquare, 
  ArrowRightLeft,
  X,
  Volume2
} from 'lucide-react';

const HistoryPage = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await historyService.get();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await historyService.delete(id);
      setConversations(conversations.filter(c => c.id !== id));
      if (selectedSession?.id === id) {
        setSelectedSession(null);
      }
      setDeleteId(null);
    } catch (err) {
      console.error('Failed to delete history:', err);
    }
  };

  const playTTS = (text) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Load saved voice/rate configurations
      const savedVoice = localStorage.getItem('sb_voice');
      const savedSpeed = localStorage.getItem('sb_speech_speed');
      if (savedVoice) {
        const voice = window.speechSynthesis.getVoices().find(v => v.name === savedVoice);
        if (voice) utterance.voice = voice;
      }
      if (savedSpeed) {
        utterance.rate = parseFloat(savedSpeed);
      }
      
      window.speechSynthesis.speak(utterance);
    }
  };

  const filteredConversations = conversations.filter(c => {
    const titleMatch = c.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const transcriptMatch = c.transcript?.some(t => t.text?.toLowerCase().includes(searchQuery.toLowerCase()));
    return titleMatch || transcriptMatch;
  });

  const formatDate = (isoStr) => {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="max-w-5xl mx-auto py-8">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="flex items-center space-x-3">
          <div className="bg-brand-500 text-white p-3 rounded-2xl">
            <History className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">Conversation History</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Recall, review, and replay archived communication transcripts.</p>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search saved phrases..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* Content State */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="glass-panel h-24 rounded-2xl shimmer" />
          ))}
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl text-center flex flex-col items-center justify-center">
          <MessageSquare className="h-12 w-12 text-slate-300 dark:text-slate-700 mb-4" />
          <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300">No transcripts found</h3>
          <p className="text-sm text-slate-400 max-w-sm mt-1">
            {searchQuery ? "No logs match your current query." : "Completed conversation sessions will appear here once saved."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredConversations.map((session) => (
            <div
              key={session.id}
              onClick={() => setSelectedSession(session)}
              className="glass-panel p-6 rounded-2xl flex items-center justify-between cursor-pointer hover:border-brand-500/30 hover:shadow-lg transition-all duration-200 group"
            >
              <div className="space-y-2 text-left">
                <h3 className="font-bold text-slate-800 dark:text-slate-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {session.title || 'Untitled Conversation'}
                </h3>
                <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatDate(session.timestamp)}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{session.duration_seconds || 0} seconds</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{session.transcript?.length || 0} messages</span>
                  </span>
                </div>
              </div>

              {/* Delete trigger */}
              <div className="flex items-center space-x-2">
                {deleteId === session.id ? (
                  <div className="flex items-center space-x-1.5" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={(e) => handleDelete(session.id, e)}
                      className="px-2.5 py-1.5 bg-rose-500 text-white text-xs font-semibold rounded-lg"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setDeleteId(null)}
                      className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-500 text-xs font-semibold rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteId(session.id); }}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed Modal Dialog */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/20">
              <div className="text-left">
                <h2 className="font-extrabold text-xl text-slate-800 dark:text-slate-200">
                  {selectedSession.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1">{formatDate(selectedSession.timestamp)}</p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Chat bubbles list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {selectedSession.transcript?.map((msg, index) => {
                const isDeaf = msg.speaker === 'deaf';
                return (
                  <div
                    key={index}
                    className={`flex flex-col ${isDeaf ? 'items-start' : 'items-end'}`}
                  >
                    <div className="flex items-center space-x-1.5 mb-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        {isDeaf ? 'Deaf User (Sign)' : 'Hearing User (Speech)'}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2 max-w-[85%] group">
                      {isDeaf && (
                        <button
                          onClick={() => playTTS(msg.text)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Speak phrase"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                      
                      <div
                        className={`p-4 rounded-2xl text-sm leading-relaxed ${
                          isDeaf
                            ? 'bg-brand-500 text-white rounded-tl-none font-medium'
                            : 'bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/40 text-slate-700 dark:text-slate-300 rounded-tr-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/20 text-xs text-slate-400">
              <span className="flex items-center space-x-1">
                <Clock className="h-4 w-4" />
                <span>Session duration: {selectedSession.duration_seconds}s</span>
              </span>
              <button
                onClick={() => setSelectedSession(null)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default HistoryPage;
