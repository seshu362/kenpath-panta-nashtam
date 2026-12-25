import { useState } from 'react';
import { api } from '../api.js';
import { useLanguage } from '../language.jsx';

// Asks the server for AI help. The answer goes to onAnswer, nothing is saved here.
export default function AiButton({ appId, body, label, onAnswer }) {
  const { t, lang } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function ask() {
    setBusy(true);
    setError('');
    try {
      onAnswer(await api(`/applications/${appId}/ai`, { ...body, lang }));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="ai-button" onClick={ask} disabled={busy}>
        <span className="ai-word">AI</span> {busy ? t.aiWorking : label}
      </button>
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
    </>
  );
}
