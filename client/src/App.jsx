import { useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import { useLanguage } from './language.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ApplicationPage from './pages/ApplicationPage.jsx';

export default function App() {
  const { t, lang, setLang } = useLanguage();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Is the user already logged in?
  useEffect(() => {
    api('/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await api('/logout', {}).catch(() => {});
    setUser(null);
  }

  const languageButton = (
    <button className="small-button" lang={lang === 'te' ? 'en' : 'te'} onClick={() => setLang(lang === 'te' ? 'en' : 'te')}>
      {t.otherLanguage}
    </button>
  );

  if (loading) return <p className="center">{t.loading}</p>;
  if (!user) return <Login onLogin={setUser} languageButton={languageButton} />;

  return (
    <>
      <header className="top">
        <div className="top-inside">
          <Link to="/" className="brand">{t.appName}</Link>
          <div className="top-user">
            <strong>{user['name_' + lang]}</strong>
            <span>{t.roles[user.role]}</span>
          </div>
          {languageButton}
          <button className="small-button" onClick={logout}>{t.logout}</button>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard onLoggedOut={() => setUser(null)} />} />
          <Route path="/application/:id" element={<ApplicationPage />} />
          <Route path="*" element={<p className="center">{t.errors.not_found}</p>} />
        </Routes>
      </main>
    </>
  );
}
