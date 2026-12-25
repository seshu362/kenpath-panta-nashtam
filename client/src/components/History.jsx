import { formatDate } from '../helpers.js';
import { useLanguage } from '../language.jsx';

export default function History({ rows }) {
  const { t, lang } = useLanguage();

  return (
    <section className="card">
      <h2>{t.historyTitle}</h2>
      <ol className="history">
        {rows.map((row) => (
          <li key={row.id}>
            <strong>{t.actions[row.action]}</strong>
            <p className="muted">
              {formatDate(row.created_at, lang)}, {row.role ? `${row['name_' + lang]} (${t.roles[row.role]})` : t.farmerRole}
            </p>
            {row.note && <p className="history-note">{row.note}</p>}
            {row.letter && (
              <details>
                <summary>{t.showLetter}</summary>
                <p className="ai-text" lang="te">{row.letter}</p>
              </details>
            )}
            {row.ai_used === 'same' && <em className="tag tag-ai">{t.aiSameTag}</em>}
            {row.ai_used === 'edited' && <em className="tag tag-ai">{t.aiEditedTag}</em>}
          </li>
        ))}
      </ol>
    </section>
  );
}
