import { useState } from 'react';
import { api } from '../api.js';
import { getAiUsed } from '../helpers.js';
import { useLanguage } from '../language.jsx';
import LetterBox from './LetterBox.jsx';

export default function ReturnForm({ data, onSaved, onCancel }) {
  const { t } = useLanguage();
  const [to, setTo] = useState(data.return_to[0]);
  const [reason, setReason] = useState('');
  const [letter, setLetter] = useState('');
  const [aiText, setAiText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const appId = data.application.id;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const ai_used = to === 'farmer' ? getAiUsed(aiText, letter) : 'no';
      await api(`/applications/${appId}/return`, { to, reason, letter, ai_used });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="sub-form" onSubmit={submit}>
      {data.return_to.length > 1 && (
        <fieldset>
          <legend>{t.returnTo}</legend>
          {data.return_to.map((place) => (
            <label key={place} className="choice">
              <input type="radio" name="to" checked={to === place} onChange={() => setTo(place)} />
              {t.returnTargets[place]}
            </label>
          ))}
        </fieldset>
      )}
      <label className="field">
        {t.reason}
        <textarea rows="3" value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      {to === 'farmer' && (
        <LetterBox appId={appId} decision="returned" reason={reason} letter={letter} setLetter={setLetter} setAiText={setAiText} />
      )}
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <div className="buttons">
        <button className="main-button" disabled={busy}>{t.finalReturn}</button>
        <button type="button" className="plain-button" onClick={onCancel}>{t.cancel}</button>
      </div>
    </form>
  );
}
