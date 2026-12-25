import { useState } from 'react';
import { api } from '../api.js';
import { getAiUsed } from '../helpers.js';
import { useLanguage } from '../language.jsx';
import AiAnswer from './AiAnswer.jsx';
import AiButton from './AiButton.jsx';
import LetterBox from './LetterBox.jsx';
import ReturnForm from './ReturnForm.jsx';

export default function DecisionStep({ data, onSaved }) {
  const { t } = useLanguage();
  const [summary, setSummary] = useState('');
  const [choice, setChoice] = useState(''); // approved, rejected or returned
  const appId = data.application.id;
  const cancel = () => setChoice('');

  return (
    <section className="card card-now">
      <h2>3. {t.yourDecision}</h2>
      <AiButton appId={appId} label={t.aiSummary} body={{ task: 'summary' }} onAnswer={(answer) => setSummary(answer.text)} />
      <AiAnswer text={summary} />

      <div className="decision-buttons">
        <button className="decide approve" aria-pressed={choice === 'approved'} onClick={() => setChoice('approved')}>{t.approve}</button>
        <button className="decide return" aria-pressed={choice === 'returned'} onClick={() => setChoice('returned')}>{t.returnIt}</button>
        <button className="decide reject" aria-pressed={choice === 'rejected'} onClick={() => setChoice('rejected')}>{t.reject}</button>
      </div>

      {choice === 'returned' && <ReturnForm data={data} onSaved={onSaved} onCancel={cancel} />}
      {(choice === 'approved' || choice === 'rejected') && (
        // key makes a new empty form when the choice changes
        <DecisionForm key={choice} data={data} decision={choice} onSaved={onSaved} onCancel={cancel} />
      )}
    </section>
  );
}

function DecisionForm({ data, decision, onSaved, onCancel }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState('');
  const [letter, setLetter] = useState('');
  const [aiText, setAiText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const appId = data.application.id;
  const againstRule = decision === 'approved' && !data.subsidy.eligible;
  const reasonOptional = decision === 'approved' && !againstRule;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/applications/${appId}/decision`, { decision, reason, letter, ai_used: getAiUsed(aiText, letter) });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="sub-form" onSubmit={submit}>
      {againstRule && <p className="bad">{t.againstRule}</p>}
      <label className="field">
        {t.reason} {reasonOptional && <span className="muted">({t.optional})</span>}
        <textarea rows="3" value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <LetterBox appId={appId} decision={decision} reason={reason} letter={letter} setLetter={setLetter} setAiText={setAiText} />
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <div className="buttons">
        <button className="main-button" disabled={busy}>
          {decision === 'approved' ? t.finalApprove : t.finalReject}
        </button>
        <button type="button" className="plain-button" onClick={onCancel}>{t.cancel}</button>
      </div>
    </form>
  );
}
