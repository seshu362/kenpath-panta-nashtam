import { createContext, useContext, useEffect, useState } from 'react';
import text from './text.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('lang') === 'en' ? 'en' : 'te');

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
    document.title = text[lang].appName;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: text[lang] }}>{children}</LanguageContext.Provider>
  );
}

// t has all the words of the selected language
export function useLanguage() {
  return useContext(LanguageContext);
}
