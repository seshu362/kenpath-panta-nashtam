import { useLanguage } from '../language.jsx';

const STEPS = ['documents', 'visit', 'decision'];

export default function StepBar({ app }) {
  const { t } = useLanguage();
  // "farmer" is not in the list, so no step is active then
  const current = app.step === 'done' ? STEPS.length : STEPS.indexOf(app.step);

  return (
    <ol className="step-bar">
      {STEPS.map((step, i) => {
        let state = '';
        if (i < current) state = 'step-done';
        if (i === current) state = 'step-now';
        return (
          <li key={step} className={state} aria-current={i === current ? 'step' : undefined}>
            <b>{i < current ? '✓' : i + 1}</b>
            {t.steps[step]}
          </li>
        );
      })}
    </ol>
  );
}
