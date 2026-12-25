import { useState } from 'react';
import { useLanguage } from '../language.jsx';
import AiButton from './AiButton.jsx';

// The letter to the farmer. AI can write the first draft, the officer can change it.
export default function LetterBox({ appId, decision, reason, letter, setLetter, setAiText }) {
  const { t } = useLanguage();
  const [readyMade, setReadyMade] = useState(false);

  function gotLetter(answer) {
    setLetter(answer.text);
    setAiText(answer.from_ai ? answer.text : '');
    setReadyMade(!answer.from_ai);
  }

  return (
    <div className="field">
      <label htmlFor="letter">{t.letter}</label>
      <AiButton appId={appId} label={t.aiLetter} body={{ task: 'letter', decision, reason }} onAnswer={gotLetter} />
      <textarea id="letter" lang="te" rows="6" value={letter} onChange={(e) => setLetter(e.target.value)} />
      <p className="muted">{readyMade ? t.readyLetter : t.letterHint}</p>
    </div>
  );
}
