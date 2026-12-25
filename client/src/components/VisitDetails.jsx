import { formatMoney } from '../helpers.js';
import { useLanguage } from '../language.jsx';

export default function VisitDetails({ app, subsidy }) {
  const { t } = useLanguage();
  if (!subsidy) return null;

  return (
    <section className="card">
      <h2>{t.visitDone}</h2>
      <p className="facts">
        <span>{t.damagePercent}: <b>{app.damage_percent}</b></span>
        <span>{t.damagedArea}: <b>{app.damaged_area}</b></span>
      </p>
      {app.photo && <img className="photo" src={app.photo} alt={t.photo} />}
      <p className="ai-text">{app.visit_report}</p>

      <h3>{t.subsidyTitle}</h3>
      <p className={subsidy.eligible ? 'good' : 'bad'}>
        {subsidy.eligible ? '✓ ' + t.eligible(subsidy.minDamage) : '✕ ' + t.notEligible(subsidy.minDamage)}
      </p>
      <p className="sum">
        {!subsidy.eligible && t.ifApproved} {subsidy.acres} {t.acres(subsidy.acres)} × {formatMoney(subsidy.rate)} {t.perAcre} = <b>{formatMoney(subsidy.amount)}</b>
      </p>
      <p className="muted">{t.sampleRate}</p>
    </section>
  );
}
