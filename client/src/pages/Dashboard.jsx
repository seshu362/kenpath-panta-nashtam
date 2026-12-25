import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLanguage } from '../language.jsx';
import Impact from '../components/Impact.jsx';

export default function Dashboard({ onLoggedOut }) {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('work');
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      setData(await api('/applications'));
    } catch (err) {
      if (err.message === 'login_needed') onLoggedOut();
      else setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (error) {
    return (
      <div className="center">
        <p className="error" role="alert">{t.errors[error]}</p>
        <button className="plain-button" onClick={load}>{t.tryAgain}</button>
      </div>
    );
  }
  if (!data) return <p className="center">{t.loading}</p>;

  // Applications with the farmer are not my work until the farmer comes back
  const lists = {
    work: data.applications.filter((app) => app.my_work && app.step !== 'farmer'),
    waiting: data.applications.filter((app) => app.step !== 'done' && (!app.my_work || app.step === 'farmer')),
    done: data.applications.filter((app) => app.step === 'done'),
  };
  const tabs = [
    { key: 'work', label: t.tabWork, empty: t.emptyWork },
    { key: 'waiting', label: t.tabWaiting, empty: t.emptyWaiting },
    { key: 'done', label: t.tabDone, empty: t.emptyDone },
  ];
  const current = tabs.find((item) => item.key === tab);

  return (
    <>
      <div className="tabs">
        {tabs.map((item) => (
          <button key={item.key} className={item.key === tab ? 'tab tab-on' : 'tab'} aria-pressed={item.key === tab} onClick={() => setTab(item.key)}>
            <span className="tab-count">{lists[item.key].length}</span>
            {item.label}
          </button>
        ))}
      </div>

      <h1>{tab === 'work' ? t.doFirst : current.label}</h1>
      {lists[tab].length === 0 && <p className="muted">{current.empty}</p>}
      <ul className="list">
        {lists[tab].map((app) => <ApplicationRow key={app.id} app={app} />)}
      </ul>

      <Impact impact={data.impact} />
    </>
  );
}

function ApplicationRow({ app }) {
  const { t, lang } = useLanguage();
  const { reason, daysLeft } = app.priority;

  return (
    <li>
      <Link to={'/application/' + app.id} className="row">
        {app.step === 'done' ? (
          <span className={'days days-' + app.result}>{t.results[app.result]}</span>
        ) : (
          <span className={'days days-' + (daysLeft < 0 ? 'late' : reason)}>
            <b>{Math.abs(daysLeft)}</b>
            {daysLeft < 0 ? t.daysLate : t.daysLeft}
          </span>
        )}
        <span className="row-main">
          <strong>{app['farmer_' + lang]}</strong>
          <span>{t.crops[app.crop]}, {app.area} {t.acres(app.area)}, {app['village_' + lang]}</span>
        </span>
        <span className="row-step">
          {t.steps[app.step]}
          {app.sent_back && app.step !== 'farmer' && app.step !== 'done' && <em className="tag">{t.sentBackTag}</em>}
        </span>
      </Link>
    </li>
  );
}
