import { useState } from 'react';
import { api } from '../api.js';
import { useLanguage } from '../language.jsx';

export default function FarmerStep({ data, onSaved }) {
  const { t } = useLanguage();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/applications/${data.application.id}/resubmit`, { note });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card card-now">
      <h2>{t.withFarmer}</h2>
      <p>{t.farmerStepText}</p>
      <form onSubmit={submit}>
        <label className="field">
          {t.noteLabel} <span className="muted">({t.optional})</span>
          <textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{t.errors[error]}</p>}
        <button className="main-button" disabled={busy}>{t.farmerCame}</button>
      </form>
    </section>
  );
}
