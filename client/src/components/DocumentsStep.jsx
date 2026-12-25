import { useState } from 'react';
import { api } from '../api.js';
import { useLanguage } from '../language.jsx';
import AiAnswer from './AiAnswer.jsx';
import AiButton from './AiButton.jsx';
import ReturnForm from './ReturnForm.jsx';

export default function DocumentsStep({ data, onSaved }) {
  const { t } = useLanguage();
  const app = data.application;
  const [papers, setPapers] = useState({
    has_land: app.has_land,
    has_bank: app.has_bank,
    has_aadhaar: app.has_aadhaar,
  });
  const [note, setNote] = useState('');
  const [aiText, setAiText] = useState('');
  const [returning, setReturning] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const hasDifferences = data.problems.some((problem) => !problem.startsWith('no_'));
  const paperList = [
    { key: 'has_land', label: app.is_tenant ? t.paperTenant : t.paperLand },
    { key: 'has_bank', label: t.paperBank },
    { key: 'has_aadhaar', label: t.paperAadhaar },
  ];

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/applications/${app.id}/documents`, { ...papers, note });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card card-now">
      <h2>1. {t.steps.documents}</h2>
      <form onSubmit={submit}>
        <fieldset>
          <legend>{t.papersQuestion}</legend>
          {paperList.map((paper) => (
            <label key={paper.key} className="choice">
              <input
                type="checkbox"
                checked={papers[paper.key]}
                onChange={(e) => setPapers({ ...papers, [paper.key]: e.target.checked })}
              />
              {paper.label}
            </label>
          ))}
        </fieldset>

        <AiButton appId={app.id} label={t.aiDocuments} body={{ task: 'documents', ...papers }} onAnswer={(answer) => setAiText(answer.text)} />
        <AiAnswer text={aiText} />

        <label className="field">
          {t.noteLabel} {!hasDifferences && <span className="muted">({t.optional})</span>}
          {hasDifferences && <span className="hint">{t.noteNeededHint}</span>}
          <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        {error && <p className="error" role="alert">{t.errors[error]}</p>}
        {!returning && (
          <div className="buttons">
            <button className="main-button" disabled={busy}>{t.sendToVisit}</button>
            <button type="button" className="plain-button" onClick={() => setReturning(true)}>{t.returnIt}</button>
          </div>
        )}
      </form>
      {returning && <ReturnForm data={data} onSaved={onSaved} onCancel={() => setReturning(false)} />}
    </section>
  );
}
