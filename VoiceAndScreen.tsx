'use client';

import { useEffect, useRef, useState } from 'react';
import { Languages, Mic, MicOff, MonitorUp, ScanEye, Square, Volume2, VolumeX } from 'lucide-react';

type Props = {
  onTranscript: (text: string) => void;
  onAnalyzeScreen: (imageDataUrl: string) => void;
  latestReply: string;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: any) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceAndScreen({ onTranscript, onAnalyzeScreen, latestReply }: Props) {
  const [listening, setListening] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [language, setLanguage] = useState<'ur-PK' | 'en-US'>('ur-PK');
  const [screenMessage, setScreenMessage] = useState('');
  const [capturing, setCapturing] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => () => {
    recognition.current?.stop();
    stream.current?.getTracks().forEach(track => track.stop());
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  function toggleVoice() {
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const browser = window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Recognition) {
      setScreenMessage('Is browser mein speech recognition supported nahi. Aap message type kar sakte hain.');
      return;
    }
    const instance = new Recognition();
    instance.lang = language;
    instance.continuous = false;
    instance.interimResults = false;
    instance.onresult = event => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (typeof transcript === 'string' && transcript.trim()) onTranscript(transcript.trim());
    };
    instance.onerror = () => {
      setListening(false);
      setScreenMessage('Microphone ruk gaya. Browser microphone permission check karein.');
    };
    instance.onend = () => setListening(false);
    recognition.current = instance;
    try {
      instance.start();
      setListening(true);
      setScreenMessage(language === 'ur-PK' ? 'Sun raha hai… ab boliye.' : 'Listening… speak now.');
    } catch {
      setListening(false);
      setScreenMessage('Microphone start nahi ho saka. Permission dobara check karein.');
    }
  }

  async function toggleScreen() {
    if (sharing) {
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setSharing(false);
      setScreenMessage('Screen sharing band kar di gayi.');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenMessage('Is browser/device mein screen sharing available nahi. Android par native MediaProjection companion ki zaroorat ho sakti hai.');
      return;
    }
    try {
      const media = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      stream.current = media;
      if (videoRef.current) {
        videoRef.current.srcObject = media;
        await videoRef.current.play().catch(() => undefined);
      }
      media.getVideoTracks()[0]?.addEventListener('ended', () => {
        stream.current = null;
        setSharing(false);
        setScreenMessage('Screen sharing khatam ho gayi.');
      }, { once: true });
      setSharing(true);
      setScreenMessage('Screen share active hai. AI ko frame sirf tab bheja jayega jab aap “Analyze shared screen” dabayenge.');
    } catch {
      setScreenMessage('Screen sharing cancel hui ya permission nahi mili.');
    }
  }

  async function analyzeCurrentFrame() {
    const video = videoRef.current;
    if (!video || !sharing || !video.videoWidth || !video.videoHeight) {
      setScreenMessage('Screen preview abhi ready nahi.');
      return;
    }
    setCapturing(true);
    try {
      const maxWidth = 1280;
      const scale = Math.min(1, maxWidth / video.videoWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = canvas.toDataURL('image/jpeg', 0.72);
      onAnalyzeScreen(frame);
      setScreenMessage('Aapka selected screen frame NOVA ko analysis ke liye bhej diya gaya.');
    } catch {
      setScreenMessage('Screen frame capture nahi ho saka.');
    } finally {
      setCapturing(false);
    }
  }

  function speakLatest() {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setScreenMessage('Is browser mein voice output supported nahi.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!latestReply.trim()) return;
    const utterance = new SpeechSynthesisUtterance(latestReply);
    utterance.lang = language;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setLanguage(value => value === 'ur-PK' ? 'en-US' : 'ur-PK')} className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
          <Languages size={16}/>{language === 'ur-PK' ? 'Urdu voice' : 'English voice'}
        </button>
        <button onClick={toggleVoice} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${listening ? 'border-violet-400 bg-violet-500/20' : 'border-slate-700 bg-slate-900'}`}>
          {listening ? <MicOff size={16}/> : <Mic size={16}/>} {listening ? 'Stop listening' : 'Speak to NOVA'}
        </button>
        <button onClick={speakLatest} disabled={!latestReply.trim()} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm disabled:opacity-40 ${speaking ? 'border-violet-400 bg-violet-500/20' : 'border-slate-700 bg-slate-900'}`}>
          {speaking ? <VolumeX size={16}/> : <Volume2 size={16}/>} {speaking ? 'Stop voice' : 'Read answer aloud'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={toggleScreen} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${sharing ? 'border-rose-400 bg-rose-500/15' : 'border-slate-700 bg-slate-900'}`}>
          {sharing ? <Square size={15}/> : <MonitorUp size={16}/>} {sharing ? 'Stop sharing' : 'Share screen'}
        </button>
        <button onClick={analyzeCurrentFrame} disabled={!sharing || capturing} className="flex items-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/10 px-3 py-2 text-sm text-blue-100 disabled:opacity-40">
          <ScanEye size={16}/>{capturing ? 'Capturing…' : 'Analyze shared screen'}
        </button>
      </div>
      {screenMessage && <p aria-live="polite" className="text-xs leading-5 text-slate-400">{screenMessage}</p>}
      <video ref={videoRef} muted playsInline className={sharing ? 'w-full max-h-64 rounded-xl border border-slate-700 bg-black' : 'hidden'} />
      <p className="text-[11px] leading-5 text-slate-500">Voice input/output browser speech features par depend karte hain. Screen share aapke control mein hai; continuous recording ya background capture nahi hota. Har analysis ke liye aapka button click zaroori hai.</p>
    </div>
  );
}
