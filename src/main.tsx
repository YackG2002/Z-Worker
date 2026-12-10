import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { questions } from './data';
import './styles.css';

const examQuestions = questions.slice(0, 60);
const domains = [
  'Identity & governance',
  'Storage',
  'Compute',
  'Networking',
  'Monitor',
] as const;

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function App() {
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [seconds, setSeconds] = useState(120 * 60);

  useEffect(() => {
    if (!started || finished) return;
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) {
        window.clearInterval(timer);
        setFinished(true);
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [started, finished]);

  const question = examQuestions[index];
  const selected = answers[question?.id] ?? [];

  const toggleAnswer = (optionIndex: number) => {
    if (!question) return;
    if (question.type === 'Single choice' || question.type === 'Ordering' ||
        question.type === 'Hotspot' || question.type === 'Script') {
      setAnswers((current) => ({ ...current, [question.id]: [optionIndex] }));
      return;
    }
    setAnswers((current) => ({
      ...current,
      [question.id]: selected.includes(optionIndex)
        ? selected.filter((item) => item !== optionIndex)
        : [...selected, optionIndex].sort(),
    }));
  };

  const currentCorrect = useMemo(() => {
    if (!question) return false;
    const a = [...selected].sort().join(',');
    const b = [...question.correct].sort().join(',');
    return a === b;
  }, [question, selected]);

  const results = useMemo(() => {
    let correct = 0;
    const byDomain: Record<string, { correct: number; total: number }> = {};
    examQuestions.forEach((item) => {
      byDomain[item.domain] ??= { correct: 0, total: 0 };
      byDomain[item.domain].total += 1;
      const answer = [...(answers[item.id] ?? [])].sort().join(',');
      if (answer === [...item.correct].sort().join(',')) {
        correct += 1;
        byDomain[item.domain].correct += 1;
      }
    });
    return { correct, byDomain, estimated: 200 + Math.round((correct / examQuestions.length) * 800) };
  }, [answers]);

  if (!started) {
    return (
      <main className="shell intro">
        <section className="hero">
          <div className="eyebrow">MICROSOFT CERTIFICATION PRACTICE</div>
          <h1>AZ-104<br /><span>Administrator Exam</span></h1>
          <p>60 questions · 120 minutes · English technical prompts · French explanations</p>
          <div className="exam-spec">
            <div><strong>60</strong><span>questions</span></div>
            <div><strong>120</strong><span>minutes</span></div>
            <div><strong>700</strong><span>passing score</span></div>
          </div>
          <button className="primary" onClick={() => setStarted(true)}>Commencer l’examen</button>
        </section>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="shell results">
        <section className="result-card">
          <div className={`score-ring ${results.estimated >= 700 ? 'pass' : 'fail'}`}>
            <strong>{results.estimated}</strong>
            <span>/ 1000</span>
          </div>
          <div>
            <div className="eyebrow">RÉSULTATS ESTIMÉS</div>
            <h1>{results.estimated >= 700 ? 'Objectif atteint' : 'Revoir les domaines faibles'}</h1>
            <p>{results.correct} / {examQuestions.length} réponses correctes · Microsoft-style score scale</p>
          </div>
        </section>

        <section className="domain-results">
          <h2>Résultats par domaine</h2>
          {domains.map((domain) => {
            const data = results.byDomain[domain] ?? { correct: 0, total: 0 };
            const percent = data.total ? Math.round((data.correct / data.total) * 100) : 0;
            return (
              <div className="domain-row" key={domain}>
                <div><strong>{domain}</strong><span>{data.correct}/{data.total}</span></div>
                <div className="bar"><i style={{ width: `${percent}%` }} /></div>
              </div>
            );
          })}
        </section>

        <section className="review">
          <h2>Correction détaillée</h2>
          {examQuestions.map((item) => {
            const answer = [...(answers[item.id] ?? [])].sort();
            const isCorrect = answer.join(',') === [...item.correct].sort().join(',');
            return (
              <article className={`review-item ${isCorrect ? 'correct' : 'wrong'}`} key={item.id}>
                <h3>Question {item.id} — {item.domain} — {isCorrect ? 'Correct' : 'Incorrect'}</h3>
                <p className="prompt">{item.prompt}</p>
                <p><strong>Correct answer:</strong> {item.correct.map((i) => item.options[i]).join(' | ')}</p>
                <p><strong>Explication:</strong> {item.explanation}</p>
                <ul>
                  {item.options.map((option, i) => (
                    <li key={option}><strong>{String.fromCharCode(65 + i)}.</strong> {item.optionReasons[i] || option}</li>
                  ))}
                </ul>
                {item.command && <pre><code>{item.command}</code></pre>}
                <p className="learn"><strong>Microsoft Learn:</strong> {item.learn}</p>
              </article>
            );
          })}
        </section>
      </main>
    );
  }

  return (
    <main className="exam-shell">
      <header className="topbar">
        <div className="brand">AZ-104 <span>Practice Exam</span></div>
        <div className="timer" aria-label="remaining time">{formatTime(seconds)}</div>
        <button className="finish" onClick={() => setFinished(true)}>Finish exam</button>
      </header>

      <aside className="nav-panel">
        <div className="progress-label">
          <span>Question {index + 1} of {examQuestions.length}</span>
          <strong>{Math.round(((index + 1) / examQuestions.length) * 100)}%</strong>
        </div>
        <div className="progress"><i style={{ width: `${((index + 1) / examQuestions.length) * 100}%` }} /></div>
        <div className="question-grid">
          {examQuestions.map((item, i) => (
            <button
              key={item.id}
              className={`${i === index ? 'active' : ''} ${answers[item.id]?.length ? 'answered' : ''} ${flagged.includes(item.id) ? 'flagged' : ''}`}
              onClick={() => setIndex(i)}
            >{item.id}</button>
          ))}
        </div>
      </aside>

      <section className="question-card">
        <div className="meta">
          <span>{question.domain}</span>
          <span>{question.type}</span>
          <span>{question.difficulty}</span>
        </div>
        <h1>{question.prompt}</h1>
        {question.type === 'Multiple choice' && <p className="instruction">Choose all answers that apply.</p>}
        {question.type === 'Yes/No' && <p className="instruction">Select the statements that are true.</p>}
        {question.type === 'Ordering' && <p className="instruction">Select the correct ordered sequence.</p>}
        {question.type === 'Hotspot' && <p className="instruction">Select the matching configuration.</p>}

        <div className="options">
          {question.options.map((option, i) => (
            <button
              className={selected.includes(i) ? 'selected' : ''}
              key={option}
              onClick={() => toggleAnswer(i)}
            >
              <span className="letter">{String.fromCharCode(65 + i)}</span>
              <span>{option}</span>
            </button>
          ))}
        </div>
      </section>

      <footer className="question-footer">
        <button
          className={`flag ${flagged.includes(question.id) ? 'active' : ''}`}
          onClick={() => setFlagged((items) => items.includes(question.id)
            ? items.filter((id) => id !== question.id)
            : [...items, question.id])}
        >{flagged.includes(question.id) ? 'Flagged' : 'Flag for review'}</button>
        <div>
          <button className="secondary" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>Previous</button>
          <button className="primary" disabled={index === examQuestions.length - 1} onClick={() => setIndex((value) => value + 1)}>Next</button>
        </div>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
);
