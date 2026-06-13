import React, { useRef, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { SignBridgeWebSocketClient } from '../services/websocket';
import { historyService } from '../services/api';
import { 
  Tv, 
  Mic, 
  MicOff, 
  Volume2, 
  Sparkles, 
  Play, 
  Square,
  Trash2, 
  Copy, 
  Save, 
  Check, 
  HelpCircle,
  Activity,
  Plus
} from 'lucide-react';
import confetti from 'canvas-confetti';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // Index
  [5, 9], [9, 10], [10, 11], [11, 12], // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17] // Palm base
];

const InterpreterPage = () => {
  const { token } = useAuth();
  
  // UI states
  const [mode, setMode] = useState('alphabet'); // 'alphabet' | 'word' | 'record'
  const [wsStatus, setWsStatus] = useState('disconnected');
  const [sentence, setSentence] = useState('');
  const [lastPrediction, setLastPrediction] = useState({ label: '', confidence: 0 });
  const [historyLog, setHistoryLog] = useState([]); // Array of {"speaker": "deaf"|"hearing", "text": str, "timestamp": str}
  const [copied, setCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  // Speech To Text (Hearing User)
  const [isListening, setIsListening] = useState(false);
  const [sttTranscript, setSttTranscript] = useState('');
  const recognitionRef = useRef(null);

  // Custom Gesture recording
  const [customLabel, setCustomLabel] = useState('');
  const [recordingFrames, setRecordingFrames] = useState(0);
  const [isRecording, setIsRecording] = useState(false);

  // Video & Canvas refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const clientRef = useRef(null);
  const cameraRef = useRef(null);
  const activeModeRef = useRef('alphabet');

  // Sync mode state ref
  useEffect(() => {
    activeModeRef.current = mode;
  }, [mode]);

  // Connect WebSocket
  useEffect(() => {
    const client = new SignBridgeWebSocketClient(token);
    clientRef.current = client;

    client.addListener((data) => {
      if (data.event === 'status') {
        setWsStatus(data.status);
      } else if (data.event === 'alphabet_prediction') {
        setSentence(data.sentence);
        setLastPrediction({ label: data.letter, confidence: data.confidence });
      } else if (data.event === 'word_prediction') {
        setSentence(data.sentence);
        setLastPrediction({ label: data.word, confidence: data.confidence });
        // Auto-speak predicted words in Word mode
        playTTS(data.word);
      } else if (data.event === 'tracking') {
        setLastPrediction({ label: data.letter, confidence: data.confidence });
      } else if (data.event === 'recording') {
        setRecordingFrames(data.frames_captured);
      } else if (data.event === 'saved_gesture') {
        setIsRecording(false);
        setRecordingFrames(0);
        setMode('word');
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.8 } });
        alert(`Successfully trained custom sign: "${data.label}"!`);
      } else if (data.event === 'cleared') {
        setSentence('');
        setLastPrediction({ label: '', confidence: 0 });
      }
    });

    client.connect();

    return () => {
      if (clientRef.current) {
        clientRef.current.disconnect();
      }
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, [token]);

  // Load MediaPipe scripts dynamically from CDN for bundling safety
  useEffect(() => {
    let handsInstance = null;
    let cameraInstance = null;

    const initMediaPipe = () => {
      if (!window.Hands || !window.Camera) {
        console.error('MediaPipe libraries did not load properly.');
        return;
      }

      handsInstance = new window.Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      handsInstance.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      handsInstance.onResults(onHandResults);

      if (videoRef.current) {
        cameraInstance = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current) {
              await handsInstance.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480
        });
        cameraRef.current = cameraInstance;
        cameraInstance.start();
      }
    };

    // Callback on Hand frames results
    const onHandResults = (results) => {
      const canvasCtx = canvasRef.current?.getContext('2d');
      if (!canvasCtx) return;

      // Clear canvas
      canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      
      const landmarks = results.multiHandLandmarks?.[0] || null;
      if (landmarks) {
        // Draw hands overlay
        drawHand(canvasCtx, landmarks);

        // Stream coordinates to backend over WebSockets if connected
        if (clientRef.current && clientRef.current.ws?.readyState === WebSocket.OPEN) {
          clientRef.current.send({
            mode: activeModeRef.current,
            landmarks: landmarks
          });
        }
      } else {
        // No hand present, send empty landmarks so backend registers hand-disappearance
        if (clientRef.current && clientRef.current.ws?.readyState === WebSocket.OPEN) {
          clientRef.current.send({
            mode: activeModeRef.current,
            landmarks: []
          });
        }
      }
    };

    // Load scripts
    const scriptHands = document.createElement('script');
    scriptHands.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js';
    scriptHands.crossOrigin = 'anonymous';
    scriptHands.async = true;

    const scriptCamera = document.createElement('script');
    scriptCamera.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js';
    scriptCamera.crossOrigin = 'anonymous';
    scriptCamera.async = true;

    document.body.appendChild(scriptHands);
    document.body.appendChild(scriptCamera);

    let loadCount = 0;
    const checkLoad = () => {
      loadCount++;
      if (loadCount === 2) {
        initMediaPipe();
      }
    };

    scriptHands.onload = checkLoad;
    scriptCamera.onload = checkLoad;

    return () => {
      if (scriptHands.parentNode) scriptHands.parentNode.removeChild(scriptHands);
      if (scriptCamera.parentNode) scriptCamera.parentNode.removeChild(scriptCamera);
    };
  }, []);

  // Canvas drawing Helper
  const drawHand = (ctx, landmarks) => {
    ctx.strokeStyle = '#8b5cf6'; // Brand purple lines
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    
    // Connections
    HAND_CONNECTIONS.forEach(([start, end]) => {
      const pt1 = landmarks[start];
      const pt2 = landmarks[end];
      if (pt1 && pt2) {
        ctx.beginPath();
        ctx.moveTo(pt1.x * ctx.canvas.width, pt1.y * ctx.canvas.height);
        ctx.lineTo(pt2.x * ctx.canvas.width, pt2.y * ctx.canvas.height);
        ctx.stroke();
      }
    });

    // Joints
    landmarks.forEach((pt) => {
      ctx.fillStyle = '#ec4899'; // Pink dots
      ctx.beginPath();
      ctx.arc(pt.x * ctx.canvas.width, pt.y * ctx.canvas.height, 5, 0, 2 * Math.PI);
      ctx.fill();
      
      // Outer glow circle
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x * ctx.canvas.width, pt.y * ctx.canvas.height, 8, 0, 2 * Math.PI);
      ctx.stroke();
    });
  };

  // Text to Speech
  const playTTS = (text) => {
    if (!text) return;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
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

  // Web Speech API - Speech to Text (Hearing user)
  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      
      // Append final speech to logs list
      if (sttTranscript) {
        setHistoryLog(prev => [
          ...prev, 
          { speaker: 'hearing', text: sttTranscript, timestamp: new Date().toISOString() }
        ]);
        setSttTranscript('');
      }
    } else {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          }
        }
        if (final) {
          setSttTranscript(final);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.start();
      recognitionRef.current = rec;
      setIsListening(true);
    }
  };

  // Copy accumulated sentence
  const copySentence = () => {
    if (!sentence) return;
    navigator.clipboard.writeText(sentence);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    
    // Add to local history log
    setHistoryLog(prev => [
      ...prev, 
      { speaker: 'deaf', text: sentence, timestamp: new Date().toISOString() }
    ]);
  };

  // Save the entire chat conversation
  const saveSessionLog = async () => {
    if (historyLog.length === 0 && !sentence) {
      alert('No dialogue accumulated to save.');
      return;
    }
    
    const finalLogs = [...historyLog];
    if (sentence && (finalLogs.length === 0 || finalLogs[finalLogs.length-1].text !== sentence)) {
      finalLogs.push({ speaker: 'deaf', text: sentence, timestamp: new Date().toISOString() });
    }

    setSaveStatus('saving');
    try {
      await historyService.create({
        title: `Conversation ${new Date().toLocaleDateString()}`,
        transcript: finalLogs,
        duration_seconds: 45 // placeholder
      });
      setSaveStatus('success');
      confetti({ particleCount: 50, spread: 40 });
      setTimeout(() => {
        setSaveStatus('');
        setSentence('');
        setHistoryLog([]);
      }, 2000);
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(''), 3000);
    }
  };

  // Custom Gesture training start
  const startRecordingGesture = () => {
    if (!customLabel.trim()) {
      alert('Please enter a gesture label first.');
      return;
    }
    setRecordingFrames(0);
    setIsRecording(true);
    setMode('record');
  };

  // Custom Gesture training save
  const saveRecordedGesture = () => {
    if (clientRef.current) {
      clientRef.current.stopRecord(customLabel.trim());
    }
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    if (clientRef.current) {
      clientRef.current.changeMode(newMode);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-4">
      
      {/* Left panel: Webcam & status (lg:col-span-7) */}
      <div className="lg:col-span-7 flex flex-col space-y-4 text-left">
        
        {/* Connection status badge */}
        <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center space-x-2">
            <span className={`h-2.5 w-2.5 rounded-full ${
              wsStatus === 'connected' ? 'bg-emerald-500 shadow-md shadow-emerald-500/20' : 
              wsStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-rose-500'
            }`} />
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              WebSocket status: <span className="uppercase text-slate-700 dark:text-slate-200">{wsStatus}</span>
            </span>
          </div>

          <div className="flex bg-slate-200/50 dark:bg-slate-950 p-1 rounded-xl">
            {['alphabet', 'word'].map((m) => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                  mode === m 
                    ? 'bg-brand-500 text-white shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {m === 'alphabet' ? 'A-Z Poses' : 'Dynamic Sign'}
              </button>
            ))}
          </div>
        </div>

        {/* Video stream box */}
        <div className="relative glass-panel rounded-3xl overflow-hidden shadow-lg border border-slate-200/50 dark:border-slate-800/20 aspect-video bg-black flex items-center justify-center">
          
          {/* Webcam Element (Hidden video, feed to canvas) */}
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
            muted
            playsInline
            style={{ opacity: 0 }}
          />

          {/* Skeletons Canvas Overlay */}
          <canvas
            ref={canvasRef}
            width={640}
            height={480}
            className="absolute inset-0 w-full h-full object-cover scale-x-[-1] z-10"
          />

          {/* Empty camera loading placeholder */}
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2 text-slate-500 -z-10">
            <Activity className="h-8 w-8 animate-pulse text-brand-500" />
            <span className="text-xs">Accessing camera stream...</span>
          </div>
          
          {/* Skeletons skeleton overlay indicator */}
          <div className="absolute bottom-4 left-4 bg-slate-900/60 backdrop-blur-md px-3 py-1.5 rounded-xl text-[10px] font-bold text-white tracking-wider z-20 flex items-center space-x-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-pink-500 animate-ping" />
            <span>AI Landmark Extraction Active</span>
          </div>
        </div>

        {/* Dynamic Custom sign training studio panel */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-150 dark:border-slate-800/80 mb-4">
            <Plus className="h-5 w-5 text-brand-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">Sign Training Studio</h3>
          </div>
          
          <div className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Record a custom sequence of hand movements to add a custom gesture word to your prediction model library.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Gesture label (e.g. Toilet, Food)"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                disabled={isRecording}
                className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:border-brand-500"
              />
              
              {!isRecording ? (
                <button
                  onClick={startRecordingGesture}
                  className="flex items-center justify-center space-x-2 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-semibold text-sm rounded-xl"
                >
                  <Play className="h-4 w-4" />
                  <span>Record Sign</span>
                </button>
              ) : (
                <button
                  onClick={saveRecordedGesture}
                  disabled={recordingFrames < 15}
                  className={`flex items-center justify-center space-x-2 px-5 py-2.5 font-semibold text-sm rounded-xl text-white ${
                    recordingFrames < 15 ? 'bg-slate-400 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600'
                  }`}
                >
                  <Square className="h-4 w-4" />
                  <span>Save ({recordingFrames}/30f)</span>
                </button>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Right panel: Dialogue transcripts & STT (lg:col-span-5) */}
      <div className="lg:col-span-5 flex flex-col space-y-6 text-left">
        
        {/* Transcript board */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col flex-1 min-h-[350px]">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div className="flex flex-col">
              <span className="font-extrabold text-sm text-slate-400 uppercase tracking-widest leading-none">DEAF USER</span>
              <span className="font-bold text-base text-slate-800 dark:text-slate-200 mt-1">Sign Translator Transcript</span>
            </div>
            
            {/* Last Prediction Confidence badge */}
            {lastPrediction.label && (
              <div className="flex items-center space-x-1 px-2.5 py-1 bg-brand-500/10 border border-brand-500/20 text-brand-600 dark:text-brand-400 rounded-lg text-xs font-bold">
                <span>{lastPrediction.label}</span>
                <span className="text-[10px] text-brand-400">({Math.round(lastPrediction.confidence * 100)}%)</span>
              </div>
            )}
          </div>

          {/* Large text displaying translated coordinates */}
          <div className="flex-1 flex items-center justify-center min-h-[160px] p-4 bg-slate-50/50 dark:bg-slate-900/40 rounded-2xl border border-slate-200/20">
            <span className={`text-center font-bold tracking-wide select-text ${
              sentence ? 'text-accessible-2xl text-slate-800 dark:text-slate-100' : 'text-sm text-slate-400 italic font-normal'
            }`}>
              {sentence || 'Perform signs in front of the webcam to begin translation...'}
            </span>
          </div>

          {/* Operations row */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <button
              onClick={() => playTTS(sentence)}
              disabled={!sentence}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Speak phrase"
            >
              <Volume2 className="h-5 w-5" />
              <span className="text-[9px] font-bold uppercase mt-1">Speak</span>
            </button>
            <button
              onClick={copySentence}
              disabled={!sentence}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Copy to clipboard"
            >
              {copied ? <Check className="h-5 w-5 text-emerald-500" /> : <Copy className="h-5 w-5" />}
              <span className="text-[9px] font-bold uppercase mt-1">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={() => clientRef.current?.clearSentence()}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors"
              title="Clear transcript"
            >
              <Trash2 className="h-5 w-5" />
              <span className="text-[9px] font-bold uppercase mt-1">Clear</span>
            </button>
            <button
              onClick={saveSessionLog}
              disabled={historyLog.length === 0 && !sentence}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Save Conversation"
            >
              <Save className="h-5 w-5" />
              <span className="text-[9px] font-bold uppercase mt-1">
                {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'success' ? 'Saved' : 'Save'}
              </span>
            </button>
          </div>
        </div>

        {/* Hearing partner Speech-to-text panel */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div className="flex flex-col">
              <span className="font-extrabold text-sm text-slate-400 uppercase tracking-widest leading-none">HEARING PARTNER</span>
              <span className="font-bold text-base text-slate-800 dark:text-slate-200 mt-1">Speech Recognition (STT)</span>
            </div>
            
            <button
              onClick={toggleListening}
              className={`p-2.5 rounded-xl flex items-center justify-center transition-all ${
                isListening 
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20 animate-pulse' 
                  : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20'
              }`}
              title={isListening ? 'Stop capturing voice' : 'Listen to hearing user'}
            >
              {isListening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </button>
          </div>

          {/* STT speech content display box */}
          <div className="flex-1 flex items-center justify-center min-h-[120px] p-4 bg-indigo-500/5 dark:bg-indigo-500/2 rounded-2xl border border-indigo-500/10">
            <span className={`text-center font-bold tracking-wide select-text ${
              sttTranscript ? 'text-accessible-lg text-indigo-600 dark:text-indigo-400' : 'text-sm text-slate-400 italic font-normal'
            }`}>
              {sttTranscript || (isListening ? 'Listening. Speak into microphone...' : 'Press Mic to transcribe spoken words...')}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};

export default InterpreterPage;
