import React, { useState, useEffect } from 'react';
import { analyticsService } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { 
  BarChart3, 
  Sparkles, 
  Target, 
  Trash2, 
  Activity, 
  MessageSquare,
  Bookmark
} from 'lucide-react';

const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const stats = await analyticsService.get();
      setData(stats);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGesture = async (id) => {
    try {
      await analyticsService.deleteGesture(id);
      // Refresh
      fetchAnalytics();
    } catch (err) {
      console.error('Failed to delete custom gesture:', err);
    }
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-8 space-y-6">
        <div className="h-20 glass-panel rounded-2xl shimmer" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-24 glass-panel rounded-2xl shimmer" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-72 glass-panel rounded-3xl shimmer" />
          <div className="h-72 glass-panel rounded-3xl shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8">
      {/* Header */}
      <div className="flex items-center space-x-3 mb-8">
        <div className="bg-brand-500 text-white p-3 rounded-2xl">
          <BarChart3 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 font-sans">Analytics & AI Insights</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Review system predictive accuracy, session analytics, and user metrics.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 text-left">
        
        {/* Total Sessions */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-wider">Total Sessions</div>
          <div className="text-3xl font-black text-slate-800 dark:text-slate-200 mt-2">{data?.summary?.total_sessions}</div>
          <div className="absolute right-4 bottom-4 text-brand-500/10">
            <Activity className="h-12 w-12" />
          </div>
        </div>

        {/* Words Translated */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-wider">Gestures Predicted</div>
          <div className="text-3xl font-black text-slate-800 dark:text-slate-200 mt-2">{data?.summary?.total_words_translated}</div>
          <div className="absolute right-4 bottom-4 text-brand-500/10">
            <MessageSquare className="h-12 w-12" />
          </div>
        </div>

        {/* Custom Gestures */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-wider">Custom Signs Trained</div>
          <div className="text-3xl font-black text-slate-800 dark:text-slate-200 mt-2">{data?.summary?.custom_gestures_count}</div>
          <div className="absolute right-4 bottom-4 text-brand-500/10">
            <Sparkles className="h-12 w-12" />
          </div>
        </div>

        {/* Accuracy */}
        <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
          <div className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-wider">Average Accuracy</div>
          <div className="text-3xl font-black text-slate-800 dark:text-slate-200 mt-2">{data?.summary?.average_accuracy}%</div>
          <div className="absolute right-4 bottom-4 text-brand-500/10">
            <Target className="h-12 w-12" />
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        
        {/* Chart 1: Accuracy trend */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col">
          <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-200 mb-4 text-left">Daily Prediction Accuracy</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.accuracy_trend}>
                <defs>
                  <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[70, 100]} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorAcc)" name="Accuracy (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Popular phrases */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col">
          <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-200 mb-4 text-left">Most Used Phrases</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.popular_phrases} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={80} />
                <Tooltip />
                <Bar dataKey="value" fill="#6366f1" radius={[0, 6, 6, 0]} name="Translation Frequency" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Weekly Activity */}
        <div className="glass-panel p-6 rounded-3xl md:col-span-2 flex flex-col">
          <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-200 mb-4 text-left">Communication Session Activity</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.activity_data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="messages" stroke="#8b5cf6" strokeWidth={2.5} activeDot={{ r: 6 }} name="Phrases" />
                <Line type="monotone" dataKey="conversations" stroke="#ec4899" strokeWidth={1.5} name="Sessions" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Custom Gestures Inventory List */}
      <div className="glass-panel p-6 rounded-3xl">
        <div className="flex items-center space-x-2 pb-4 border-b border-slate-100 dark:border-slate-800 mb-4 text-left">
          <Bookmark className="h-5 w-5 text-brand-500" />
          <h2 className="font-bold text-lg text-slate-800 dark:text-slate-200">Custom Trained Gestures Inventory</h2>
        </div>
        
        {data?.custom_gestures?.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm">
            No custom gestures recorded yet. Create them in the live interpreter panel!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {data?.custom_gestures?.map((gesture) => (
              <div 
                key={gesture.id}
                className="flex items-center justify-between p-4 rounded-xl border border-slate-150 dark:border-slate-800/80 bg-white/40 dark:bg-slate-900/20 text-left"
              >
                <div>
                  <div className="font-bold text-sm text-slate-800 dark:text-slate-200">{gesture.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Trained: {formatDate(gesture.created_at)}</div>
                </div>
                <button
                  onClick={() => handleDeleteGesture(gesture.id)}
                  className="p-1.5 rounded-lg border border-slate-100 dark:border-slate-800 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"
                  title="Delete trained gesture"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default AnalyticsPage;
