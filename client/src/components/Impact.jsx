import { useLanguage } from '../language.jsx';

export default function Impact({ impact }) {
  const { t } = useLanguage();

  function show(value, sign = '') {
    return value === null ? '–' : value + sign;
  }

  return (
    <section className="impact">
      <h2>{t.impactTitle}</h2>
      <dl>
        <div><dt>{t.averageDays}</dt><dd>{show(impact.averageDays)}</dd></div>
        <div><dt>{t.onTime}</dt><dd>{show(impact.onTimePercent, '%')}</dd></div>
        <div><dt>{t.returned}</dt><dd>{show(impact.returnedPercent, '%')}</dd></div>
        <div>
          <dt>{t.aiTexts}</dt>
          <dd>{impact.aiSame + impact.aiEdited}</dd>
          <dd className="muted">{t.aiEditedCount(impact.aiEdited)}</dd>
        </div>
      </dl>
    </section>
  );
}
