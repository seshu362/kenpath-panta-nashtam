import { useLanguage } from '../language.jsx';

export default function AiAnswer({ text, children }) {
  const { t } = useLanguage();
  if (!text) return null;
  return (
    <div className="ai-answer" role="status">
      <p className="ai-text">{text}</p>
      <p className="muted">{t.aiCheck}</p>
      {children}
    </div>
  );
}
