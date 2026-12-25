import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatDate, formatMoney } from '../helpers.js';
import { useLanguage } from '../language.jsx';
import StepBar from '../components/StepBar.jsx';
import Compare from '../components/Compare.jsx';
import DocumentsStep from '../components/DocumentsStep.jsx';
import VisitStep from '../components/VisitStep.jsx';
import VisitDetails from '../components/VisitDetails.jsx';
import DecisionStep from '../components/DecisionStep.jsx';
import FarmerStep from '../components/FarmerStep.jsx';
import History from '../components/History.jsx';

export default function ApplicationPage() {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      setData(await api('/applications/' + id));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  function stepSaved() {
    window.scrollTo(0, 0);
    load();
  }

  const backLink = <Link to="/" className="back">← {t.back}</Link>;

  if (error) return <>{backLink}<p className="error" role="alert">{t.errors[error]}</p></>;
  if (!data) return <p className="center">{t.loading}</p>;

  const app = data.application;
  const stepProps = { data, onSaved: stepSaved };

  // show the last return reason so the officer knows what to fix
  const lastReturn = data.history.filter((row) => row.action.startsWith('returned')).pop();

  return (
    <>
      {backLink}
      <div className="title">
        <h1>{app['farmer_' + lang]}</h1>
        {app.is_tenant && <em className="tag">{t.tenant}</em>}
      </div>
      <p className="facts">
        <span>{t.applicationNo} {app.id}</span>
        <span>{t.received}: {formatDate(app.created_at, lang)}</span>
        <span>{t.village}: {app['village_' + lang]}</span>
        <span>{t.surveyNo} {app.survey_no}</span>
        <span>{t.phone}: {app.phone}</span>
      </p>

      <StepBar app={app} />

      {app.sent_back && app.step !== 'done' && lastReturn && (
        <div className="notice">
          <strong>{t.whySentBack}</strong>
          <p>{lastReturn.note}</p>
        </div>
      )}
      {app.step === 'done' && (
        <div className={'notice notice-' + app.result}>
          <strong>{t.results[app.result]}</strong>
          {app.amount !== null && <p>{t.amountApproved}: {formatMoney(app.amount)}</p>}
        </div>
      )}

      {app.step === 'farmer' && <FarmerStep {...stepProps} />}
      <Compare app={app} problems={data.problems} />
      {app.step === 'documents' && <DocumentsStep {...stepProps} />}
      {app.step === 'visit' && <VisitStep {...stepProps} />}
      {['decision', 'done'].includes(app.step) && <VisitDetails app={app} subsidy={data.subsidy} />}
      {app.step === 'decision' && data.can_work && <DecisionStep {...stepProps} />}
      {app.step === 'decision' && !data.can_work && <p className="notice">{t.waitingOfficer}</p>}

      <History rows={data.history} />
    </>
  );
}
