import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLanguage } from '../language.jsx';

export default function Login({ onLogin, languageButton }) {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoPassword, setDemoPassword] = useState('');

  useEffect(() => {
    api('/demo-login')
      .then((data) => setDemoPassword(data.password))
      .catch(() => {}); // normal login still works without this
  }, []);

  function fillDemo(name) {
    setUsername(name);
    setPassword(demoPassword);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onLogin(await api('/login', { username, password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-top">
        {languageButton}
        <h1>{t.appName}</h1>
        <p>{t.appSubtitle}</p>
      </div>
      <form className="login-form" onSubmit={submit}>
        <label>
          {t.username}
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>
          {t.password}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="error" role="alert">{t.errors[error]}</p>}
        <button className="main-button" disabled={busy}>{t.login}</button>
        {demoPassword && (
          <div className="demo">
            <strong>{t.demoTitle}</strong>
            {['vaa', 'mao'].map((name) => (
              <button key={name} type="button" className="demo-button" onClick={() => fillDemo(name)}>
                <span>{t.roles[name]}</span>
                <b>{name} / {demoPassword}</b>
              </button>
            ))}
          </div>
        )}
        <p className="muted">{t.sampleNote}</p>
      </form>
    </div>
  );
}
