import { useLanguage } from '../language.jsx';

// Shows the form next to the e-Crop and bank records. Differences are marked.
export default function Compare({ app, problems }) {
  const { t } = useLanguage();

  function mark(problem) {
    return problems.includes(problem) ? 'different' : '';
  }

  // missing papers are shown in the paper check list, so here only the differences
  const differences = problems.filter((problem) => !problem.startsWith('no_'));

  return (
    <section className="card">
      <h2>{t.compareTitle}</h2>
      <table>
        <thead>
          <tr><td></td><th>{t.inForm}</th><th>{t.inEcrop}</th><th>{t.inBank}</th></tr>
        </thead>
        <tbody>
          <tr>
            <th>{t.name}</th>
            <td>{app.farmer_en}</td>
            <td className={mark('ecrop_name')}>{app.ecrop_name}</td>
            <td className={mark('bank_name')}>{app.bank_name}</td>
          </tr>
          <tr>
            <th>{t.crop}</th>
            <td>{t.crops[app.crop]}</td>
            <td className={mark('crop')}>{t.crops[app.ecrop_crop]}</td>
            <td>–</td>
          </tr>
          <tr>
            <th>{t.area}</th>
            <td>{app.area} {t.acres(app.area)}</td>
            <td className={mark('area')}>{app.ecrop_area} {t.acres(app.ecrop_area)}</td>
            <td>–</td>
          </tr>
        </tbody>
      </table>
      {differences.length === 0 ? (
        <p className="good">✓ {t.noProblems}</p>
      ) : (
        <ul className="problems">
          {differences.map((problem) => <li key={problem}>{t.problems[problem]}</li>)}
        </ul>
      )}
    </section>
  );
}
