import { useState } from 'react';
import { api } from '../api.js';
import { getAiUsed, makeSmallPhoto } from '../helpers.js';
import { useLanguage } from '../language.jsx';
import AiAnswer from './AiAnswer.jsx';
import AiButton from './AiButton.jsx';
import ReturnForm from './ReturnForm.jsx';
import VoiceButton from './VoiceButton.jsx';

// The AI answer can end with a "please check" part. That part is for the officer, not for the report.
function getReportPart(text) {
  return text.split(/సరిచూడండి:|Please check:/)[0].trim();
}

export default function VisitStep({ data, onSaved }) {
  const { t } = useLanguage();
  const app = data.application;
  // if the application was sent back, the old values are still here
  const [percent, setPercent] = useState(app.damage_percent ?? '');
  const [area, setArea] = useState(app.damaged_area ?? '');
  const [photo, setPhoto] = useState(app.photo);
  const [notes, setNotes] = useState(app.visit_notes || '');
  const [report, setReport] = useState(app.visit_report || '');
  const [aiText, setAiText] = useState('');
  const [aiReport, setAiReport] = useState('');
  const [returning, setReturning] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const values = {
    damage_percent: percent === '' ? null : Number(percent),
    damaged_area: area === '' ? null : Number(area),
    photo,
    notes,
  };

  async function choosePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    try {
      setPhoto(await makeSmallPhoto(file));
    } catch {
      setError('wrong_photo');
    }
  }

  function addSpokenText(text) {
    setNotes((old) => (old ? old + ' ' + text : text));
  }

  function useAiReport() {
    const text = getReportPart(aiText);
    setReport(text);
    setAiReport(text);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/applications/${app.id}/visit`, { ...values, report, ai_used: getAiUsed(aiReport, report) });
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card card-now">
      <h2>2. {t.steps.visit}</h2>
      <form onSubmit={submit} noValidate>
        <div className="two">
          <label className="field">
            {t.damagePercent}
            <input type="number" inputMode="numeric" min="0" max="100" value={percent} onChange={(e) => setPercent(e.target.value)} />
          </label>
          <label className="field">
            {t.damagedArea}
            <input type="number" inputMode="decimal" min="0" max={app.area} step="0.1" value={area} onChange={(e) => setArea(e.target.value)} />
          </label>
        </div>

        <div className="field">
          {t.photo}
          {photo && <img className="photo" src={photo} alt={t.photo} />}
          <label className="plain-button file-button">
            📷 {photo ? t.changePhoto : t.addPhoto}
            <input type="file" accept="image/*" capture="environment" onChange={choosePhoto} />
          </label>
        </div>

        <div className="field">
          <label htmlFor="notes">{t.visitNotes}</label>
          <span className="hint">{t.visitNotesHint}</span>
          <textarea id="notes" rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <VoiceButton onText={addSpokenText} onError={setError} />
        </div>

        <AiButton appId={app.id} label={t.aiVisit} body={{ task: 'visit', ...values }} onAnswer={(answer) => setAiText(answer.text)} />
        <AiAnswer text={aiText}>
          <button type="button" className="plain-button" onClick={useAiReport}>{t.aiUseReport}</button>
        </AiAnswer>

        <label className="field">
          {t.visitReport}
          <textarea rows="5" value={report} onChange={(e) => setReport(e.target.value)} />
        </label>

        {error && <p className="error" role="alert">{t.errors[error]}</p>}
        {!returning && (
          <div className="buttons">
            <button className="main-button" disabled={busy}>{t.sendToDecision}</button>
            <button type="button" className="plain-button" onClick={() => setReturning(true)}>{t.returnIt}</button>
          </div>
        )}
      </form>
      {returning && <ReturnForm data={data} onSaved={onSaved} onCancel={() => setReturning(false)} />}
    </section>
  );
}
