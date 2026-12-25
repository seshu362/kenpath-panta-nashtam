import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../language.jsx';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Turns speech into text using the browser. Works in Chrome, hidden in other browsers.
export default function VoiceButton({ onText, onError }) {
  const { t, lang } = useLanguage();
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);

  // stop the microphone if the officer leaves the page
  useEffect(() => () => recognition.current?.abort(), []);

  if (!SpeechRecognition) return null;

  function start() {
    const rec = new SpeechRecognition();
    rec.lang = lang === 'te' ? 'te-IN' : 'en-IN';
    rec.onresult = (e) => onText(e.results[0][0].transcript);
    rec.onerror = (e) => {
      if (e.error !== 'aborted') onError('voice_failed');
    };
    rec.onend = () => setListening(false);
    recognition.current = rec;
    rec.start();
    setListening(true);
  }

  return (
    <button type="button" className="plain-button" onClick={listening ? () => recognition.current.stop() : start}>
      {listening ? '■ ' + t.stopSpeaking : '🎤 ' + t.speak}
    </button>
  );
}
