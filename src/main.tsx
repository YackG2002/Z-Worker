import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { questions, type Domain, type Question } from './data';
import './styles.css';

type Mode = 'exam' | 'practice' | 'review' | 'labs';
type View = 'home' | 'session' | 'dashboard' | 'labs';
type HistoryEntry = {
  questionId: number;
  correct: boolean;
  answeredAt: number;
  seconds: number;
};
type SessionState = {
  version: 1;
  mode: Mode;
  view: 'session';
  questionIds: number[];
  index: number;
  answers: Record<number, number[]>;
  flagged: number[];
  seconds: number;
};

const STORAGE_SESSION = 'az104.session.v1';
const STORAGE_HISTORY = 'az104.history.v1';
const STORAGE_STATS = 'az104.stats.v1';
const domains: Domain[] = ['Identity & governance', 'Storage', 'Compute', 'Networking', 'Monitor'];

const labs = [
  { title: 'Management groups, subscriptions and RBAC', domain: 'Identity & governance', duration: '35 min', objective: 'Create an hierarchy, assign Reader and validate effective access.', steps: ['Create a management group', 'Add a subscription', 'Create a resource group', 'Assign Reader at RG scope', 'Use Check access'] },
  { title: 'Azure Policy deny assignment', domain: 'Identity & governance', duration: '30 min', objective: 'Enforce an approved disk SKU and prove policy effect.', steps: ['Open Policy > Definitions', 'Assign an Allowed locations policy', 'Set Enforcement mode Enabled', 'Create a resource outside scope', 'Inspect Compliance and Activity Log'] },
  { title: 'Storage private endpoint and firewall', domain: 'Storage', duration: '45 min', objective: 'Restrict Blob access to a dedicated private IP.', steps: ['Create a storage account', 'Create a private endpoint', 'Disable public network access', 'Configure private DNS', 'Test with AzCopy or Storage Explorer'] },
  { title: 'Blob lifecycle and immutability', domain: 'Storage', duration: '35 min', objective: 'Protect legal documents and automate tier transitions.', steps: ['Create a container', 'Upload a test blob', 'Add a lifecycle rule', 'Configure immutability', 'Verify cannot delete during retention'] },
  { title: 'Linux VM, NSG and availability', domain: 'Compute', duration: '50 min', objective: 'Deploy a Linux VM securely with SSH access.', steps: ['Create a resource group and VNet', 'Create a VM', 'Configure SSH key authentication', 'Add an NSG', 'Deploy a second VM in an availability set'] },
  { title: 'App Service slots and swap', domain: 'Compute', duration: '40 min', objective: 'Deploy staging and swap into production without a manual downtime window.', steps: ['Create App Service Plan', 'Deploy a Linux web app', 'Create staging slot', 'Add slot-sticky setting', 'Validate and swap'] },
  { title: 'Hub-and-spoke routing', domain: 'Networking', duration: '55 min', objective: 'Force spoke traffic through an Azure Firewall.', steps: ['Create hub and two spoke VNets', 'Peer all VNets', 'Create route tables', 'Route 0.0.0.0/0 to firewall', 'Verify with Network Watcher'] },
  { title: 'Private DNS and Private Link', domain: 'Networking', duration: '45 min', objective: 'Resolve an Azure PaaS private endpoint by its private DNS name.', steps: ['Create Private DNS zone', 'Link VNets', 'Create Private Endpoint', 'Configure zone group', 'Resolve from an Azure VM'] },
  { title: 'Backup and restore a VM', domain: 'Monitor', duration: '40 min', objective: 'Configure Recovery Services and perform file-level restore.', steps: ['Create Recovery Services vault', 'Configure backup policy', 'Enable VM backup', 'Run on-demand backup', 'Restore a test file'] },
  { title: 'Log Analytics alert', domain: 'Monitor', duration: '45 min', objective: 'Create a KQL alert with an action group.', steps: ['Create Log Analytics workspace', 'Enable resource diagnostics', 'Run a KQL query', 'Create an alert rule', 'Configure email and automation action'] },
];

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function readHistory(): HistoryEntry[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_HISTORY) ?? '[]') as HistoryEntry[]; } catch { return []; }
}

function writeHistory(history: HistoryEntry[]) {
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history));
}

function readSession(): SessionState | null {
  try { return JSON.parse(localStorage.getItem(STORAGE_SESSION) ?? 'null') as SessionState | null; } catch { return null; }
}

function isCorrect(question: Question, answer: number[] | undefined) {
  return (answer ?? []).slice().sort().join(',') === question.correct.slice().sort().join(',');
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeQuestionSet(mode: Mode, history: HistoryEntry[] = readHistory()) {
  if (mode === 'review') {
    const incorrect = new Set(history.filter((entry) => !entry.correct).map((entry) => entry.questionId));
    const set = questions.filter((question) => incorrect.has(question.id));
    return set.length ? set.map((question) => question.id) : shuffle(questions).slice(0, 20).map((question) => question.id);
  }
  if (mode === 'practice') return shuffle(questions).map((question) => question.id);
  return shuffle(questions).slice(0, 60).map((question) => question.id);
}

function MasteryRing({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="mastery-ring" style={{ '--percent': `${percent * 3.6}deg` } as React.CSSProperties}>
      <div><strong>{percent}%</strong><span>{label}</span></div>
    </div>
  );
}

function App() {
  const [view, setView] = useState<View>('home');
  const [mode, setMode] = useState<Mode>('exam');
  const [history, setHistory] = useState<HistoryEntry[]>(readHistory);
  const [session, setSession] = useState<SessionState | null>(readSession);
  const [index, setIndex] = useState(session?.index ?? 0);
  const [answers, setAnswers] = useState<Record<number, number[]>>(session?.answers ?? {});
  const [flagged, setFlagged] = useState<number[]>(session?.flagged ?? []);
  const [seconds, setSeconds] = useState(session?.seconds ?? 120 * 60);
  const [questionIds, setQuestionIds] = useState<number[]>(session?.questionIds ?? []);
  const [finished, setFinished] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());

  const activeQuestions = useMemo(
    () => questionIds.map((id) => questions.find((question) => question.id === id)).filter(Boolean) as Question[],
    [questionIds],
  );
  const question = activeQuestions[index];
  const selected = question ? answers[question.id] ?? [] : [];

  useEffect(() => {
    if (view !== 'session' || finished || mode === 'practice' || mode === 'review') return;
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) {
        window.clearInterval(timer);
        setFinished(true);
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [view, finished, mode]);

  useEffect(() => {
    if (view !== 'session' || !questionIds.length) return;
    const state: SessionState = { version: 1, mode, view: 'session', questionIds, index, answers, flagged, seconds };
    localStorage.setItem(STORAGE_SESSION, JSON.stringify(state));
  }, [view, mode, questionIds, index, answers, flagged, seconds]);

  const start = (nextMode: Mode) => {
    const ids = makeQuestionSet(nextMode);
    setMode(nextMode);
    setQuestionIds(ids);
    setIndex(0);
    setAnswers({});
    setFlagged([]);
    setSeconds(nextMode === 'exam' ? 120 * 60 : 0);
    setFinished(false);
    setShowExplanation(false);
    setStartedAt(Date.now());
    setView('session');
  };

  const startDomainPractice = (domain: Domain) => {
    const ids = shuffle(questions.filter((question) => question.domain === domain)).map((question) => question.id);
    setMode('practice');
    setQuestionIds(ids);
    setIndex(0);
    setAnswers({});
    setFlagged([]);
    setSeconds(0);
    setFinished(false);
    setShowExplanation(false);
    setStartedAt(Date.now());
    setView('session');
  };

  const resume = () => {
    if (!session) return;
    setMode(session.mode);
    setQuestionIds(session.questionIds);
    setIndex(session.index);
    setAnswers(session.answers);
    setFlagged(session.flagged);
    setSeconds(session.seconds);
    setFinished(false);
    setView('session');
  };

  const toggleAnswer = (optionIndex: number) => {
    if (!question) return;
    if (mode === 'practice' || mode === 'review') setShowExplanation(false);
    if (question.type === 'Single choice' || question.type === 'Ordering' || question.type === 'Hotspot' || question.type === 'Script') {
      setAnswers((current) => ({ ...current, [question.id]: [optionIndex] }));
      return;
    }
    setAnswers((current) => ({
      ...current,
      [question.id]: (current[question.id] ?? []).includes(optionIndex)
        ? (current[question.id] ?? []).filter((item) => item !== optionIndex)
        : [...(current[question.id] ?? []), optionIndex].sort(),
    }));
  };

  const recordAnswer = (nextIndex = index) => {
    if (!question || selected.length === 0) return;
    const correct = isCorrect(question, selected);
    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const nextHistory = [...history.filter((entry) => entry.questionId !== question.id), {
      questionId: question.id,
      correct,
      answeredAt: Date.now(),
      seconds: elapsed,
    }];
    setHistory(nextHistory);
    writeHistory(nextHistory);
    setShowExplanation(true);
    if (mode !== 'practice' && mode !== 'review') setStartedAt(Date.now());
    if (nextIndex === index && mode !== 'practice' && mode !== 'review') setStartedAt(Date.now());
  };

  const goTo = (nextIndex: number) => {
    setIndex(nextIndex);
    setShowExplanation(false);
    setStartedAt(Date.now());
  };

  const finishSession = () => {
    for (const item of activeQuestions) {
      const answer = answers[item.id];
      if (!answer?.length) continue;
      const elapsed = 30;
      const existing = history.find((entry) => entry.questionId === item.id);
      if (!existing || existing.answeredAt < Date.now() - 10 * 60 * 1000) {
        history.push({ questionId: item.id, correct: isCorrect(item, answer), answeredAt: Date.now(), seconds: elapsed });
      }
    }
    writeHistory(history);
    setHistory([...history]);
    setFinished(true);
  };

  const results = useMemo(() => {
    const byDomain: Record<Domain, { correct: number; total: number }> = {
      'Identity & governance': { correct: 0, total: 0 },
      Storage: { correct: 0, total: 0 },
      Compute: { correct: 0, total: 0 },
      Networking: { correct: 0, total: 0 },
      Monitor: { correct: 0, total: 0 },
    };
    let correct = 0;
    activeQuestions.forEach((item) => {
      byDomain[item.domain].total += 1;
      if (isCorrect(item, answers[item.id])) {
        correct += 1;
        byDomain[item.domain].correct += 1;
      }
    });
    const pct = activeQuestions.length ? correct / activeQuestions.length : 0;
    return { correct, byDomain, estimated: Math.round(200 + pct * 800) };
  }, [activeQuestions, answers]);

  const mastery = useMemo(() => {
    const result: Record<Domain, number> = {
      'Identity & governance': 0, Storage: 0, Compute: 0, Networking: 0, Monitor: 0,
    };
    domains.forEach((domain) => {
      const entries = history.filter((entry) => {
        const item = questions.find((question) => question.id === entry.questionId);
        return item?.domain === domain;
      });
      const correct = entries.filter((entry) => entry.correct).length;
      result[domain] = entries.length ? Math.round((correct / entries.length) * 100) : 0;
    });
    return result;
  }, [history]);

  const resetData = () => {
    if (!window.confirm('Effacer définitivement vos réponses, historiques et progression ?')) return;
    localStorage.removeItem(STORAGE_SESSION);
    localStorage.removeItem(STORAGE_HISTORY);
    localStorage.removeItem(STORAGE_STATS);
    setHistory([]);
    setSession(null);
    setFinished(false);
    setView('home');
  };

  const exportProgress = () => {
    const payload = { exportedAt: new Date().toISOString(), history, session };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'az104-progress.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importProgress = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        if (!Array.isArray(payload.history)) throw new Error('Invalid progress file');
        writeHistory(payload.history);
        setHistory(payload.history);
        if (payload.session) localStorage.setItem(STORAGE_SESSION, JSON.stringify(payload.session));
        setSession(payload.session ?? null);
        window.alert('Progression importée.');
      } catch {
        window.alert('Le fichier de progression est invalide.');
      }
    };
    reader.readAsText(file);
  };

  if (view === 'home') {
    const incorrectCount = history.filter((entry) => !entry.correct).length;
    const completedCount = history.length;
    const overall = completedCount ? Math.round((history.filter((entry) => entry.correct).length / completedCount) * 100) : 0;
    return (
      <main className="landing">
        <nav className="landing-nav">
          <div className="brand-dark">AZ-104 <span>MASTER</span></div>
          <button className="nav-button" onClick={() => setView('dashboard')}>Tableau de maîtrise</button>
          <button className="nav-button" onClick={() => setView('labs')}>Labs Azure</button>
        </nav>
        <section className="landing-hero">
          <div>
            <div className="eyebrow dark">MICROSOFT AZURE ADMINISTRATOR</div>
            <h1>Train with precision.<br /><span>Pass with confidence.</span></h1>
            <p>100 questions structurées, 120 minutes d’examen, correction immédiate et répétition des erreurs.</p>
            <div className="hero-actions">
              <button className="primary large" onClick={() => start('exam')}>Lancer un examen blanc</button>
              <button className="secondary large" onClick={() => start('practice')}>Mode entraînement</button>
            </div>
          </div>
          <div className="hero-stats">
            <MasteryRing percent={overall} label="maîtrise globale" />
            <div className="mini-stat"><strong>{completedCount}</strong><span>réponses analysées</span></div>
            <div className="mini-stat"><strong>{incorrectCount}</strong><span>erreurs à revoir</span></div>
          </div>
        </section>
        <section className="mode-grid">
          <article><span>01</span><h2>Examen blanc</h2><p>60 questions aléatoires, chronomètre de 120 minutes et correction finale.</p><button onClick={() => start('exam')}>Commencer →</button></article>
          <article><span>02</span><h2>Entraînement</h2><p>La correction apparaît immédiatement après chaque réponse.</p><button onClick={() => start('practice')}>Pratiquer →</button></article>
          <article><span>03</span><h2>Révision des erreurs</h2><p>Rejoue les questions échouées ou une sélection prioritaire.</p><button onClick={() => start('review')}>Réviser →</button></article>
          <article><span>04</span><h2>Labs Azure</h2><p>10 parcours pratiques avec objectifs et étapes vérifiables.</p><button onClick={() => setView('labs')}>Voir les labs →</button></article>
        </section>
        {session && <button className="resume" onClick={resume}>Reprendre la session en cours · question {session.index + 1}</button>}
      </main>
    );
  }

  if (view === 'dashboard') {
    const overall = history.length ? Math.round(history.filter((entry) => entry.correct).length / history.length * 100) : 0;
    const weakest = domains.map((domain) => ({ domain, percent: mastery[domain] })).sort((a, b) => a.percent - b.percent).slice(0, 3);
    const averageSeconds = history.length ? Math.round(history.reduce((sum, entry) => sum + entry.seconds, 0) / history.length) : 0;
    const streak = new Set(history.map((entry) => new Date(entry.answeredAt).toISOString().slice(0, 10))).size;
    return (
      <main className="dashboard-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← Accueil</button><h1>Tableau de maîtrise</h1><button className="danger-link" onClick={resetData}>Réinitialiser</button></header>
        <section className="dashboard-hero">
          <MasteryRing percent={overall} label="maîtrise globale" />
          <div className="dashboard-metrics">
            <div><strong>{history.length}</strong><span>réponses</span></div>
            <div><strong>{history.filter((entry) => entry.correct).length}</strong><span>réussies</span></div>
            <div><strong>{history.filter((entry) => !entry.correct).length}</strong><span>à revoir</span></div>
            <div><strong>{averageSeconds}s</strong><span>temps moyen</span></div>
            <div><strong>{streak}</strong><span>jours actifs</span></div>
          </div>
          <div className="progress-actions">
            <button className="secondary" onClick={exportProgress}>Exporter la progression</button>
            <label className="import-progress">Importer<input type="file" accept="application/json" onChange={importProgress} /></label>
          </div>
        </section>
        <section className="dashboard-grid">
          {domains.map((domain) => (
            <article className="domain-card" key={domain}>
              <h2>{domain}</h2>
              <div className="domain-card-score">{mastery[domain]}%</div>
              <div className="bar"><i style={{ width: `${mastery[domain]}%` }} /></div>
              <button onClick={() => startDomainPractice(domain)}>Pratiquer ce domaine</button>
            </article>
          ))}
        </section>
        <section className="recommendations">
          <h2>Plan recommandé</h2>
          {weakest.map((item, i) => <p key={item.domain}><strong>{i + 1}. {item.domain}</strong> — maîtrise {item.percent}% · réaliser 15 questions ciblées puis un lab associé.</p>)}
          {history.length === 0 && <p>Répondez à plusieurs questions pour générer un diagnostic personnalisé.</p>}
        </section>
      </main>
    );
  }

  if (view === 'labs') {
    return (
      <main className="labs-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← Accueil</button><h1>Labs Azure guidés</h1></header>
        <section className="lab-grid">
          {labs.map((lab, i) => (
            <article className="lab-card" key={lab.title}>
              <div className="lab-number">LAB {String(i + 1).padStart(2, '0')}</div>
              <div className="lab-meta"><span>{lab.domain}</span><span>{lab.duration}</span></div>
              <h2>{lab.title}</h2>
              <p>{lab.objective}</p>
              <details><summary>Voir les étapes</summary><ol>{lab.steps.map((step) => <li key={step}><label><input type="checkbox" /> {step}</label></li>)}</ol></details>
              <a href="https://portal.azure.com" target="_blank" rel="noreferrer">Ouvrir le portail Azure →</a>
            </article>
          ))}
        </section>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="results-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← Accueil</button><h1>Résultats</h1></header>
        <section className="result-card">
          <div className={`score-ring ${results.estimated >= 700 ? 'pass' : 'fail'}`}><strong>{results.estimated}</strong><span>/ 1000</span></div>
          <div><div className="eyebrow">SCORE ESTIMÉ</div><h2>{results.correct}/{activeQuestions.length} correctes</h2><p>La simulation utilise une échelle pédagogique, pas la conversion officielle Microsoft.</p></div>
        </section>
        <section className="domain-results">
          {domains.map((domain) => {
            const data = results.byDomain[domain];
            const percent = data.total ? Math.round(data.correct / data.total * 100) : 0;
            return <div className="domain-row" key={domain}><div><strong>{domain}</strong><span>{data.correct}/{data.total}</span></div><div className="bar"><i style={{ width: `${percent}%` }} /></div></div>;
          })}
        </section>
        <section className="review-list">
          {activeQuestions.map((item) => {
            const correct = isCorrect(item, answers[item.id]);
            return <article className={`review-item ${correct ? 'correct' : 'wrong'}`} key={item.id}>
              <h3>Question {item.id} · {item.domain} · {correct ? 'Correct' : 'Incorrect'}</h3>
              <p className="prompt">{item.prompt}</p>
              <p><strong>Réponse correcte :</strong> {item.correct.map((i) => item.options[i]).join(' | ')}</p>
              <p><strong>Explication :</strong> {item.explanation}</p>
              <ul>{item.options.map((option, i) => <li key={option}><strong>{String.fromCharCode(65 + i)}.</strong> {item.optionReasons[i] ?? option}</li>)}</ul>
              {item.command && <pre><code>{item.command}</code></pre>}
              <a href={`https://learn.microsoft.com/search/?terms=${encodeURIComponent(item.learn.replace('Microsoft Learn: ', ''))}`} target="_blank" rel="noreferrer">Microsoft Learn : {item.learn.replace('Microsoft Learn: ', '')}</a>
            </article>;
          })}
        </section>
      </main>
    );
  }

  if (!question) return <main className="landing"><button className="primary" onClick={() => setView('home')}>Retour</button></main>;

  const currentCorrect = isCorrect(question, selected);
  return (
    <main className="exam-shell">
      <header className="topbar">
        <button className="brand-button" onClick={() => setView('home')}>AZ-104 <span>{mode.toUpperCase()}</span></button>
        <div className="timer">{mode === 'exam' ? formatTime(seconds) : `${String(index + 1).padStart(2, '0')} / ${activeQuestions.length}`}</div>
        <button className="finish" onClick={finishSession}>Terminer</button>
      </header>
      <aside className="nav-panel">
        <div className="progress-label"><span>Question {index + 1} sur {activeQuestions.length}</span><strong>{Math.round((index + 1) / activeQuestions.length * 100)}%</strong></div>
        <div className="progress"><i style={{ width: `${(index + 1) / activeQuestions.length * 100}%` }} /></div>
        <div className="question-grid">{activeQuestions.map((item, i) => <button key={item.id} className={`${i === index ? 'active' : ''} ${answers[item.id]?.length ? 'answered' : ''} ${flagged.includes(item.id) ? 'flagged' : ''}`} onClick={() => goTo(i)}>{i + 1}</button>)}</div>
      </aside>
      <section className="question-card">
        <div className="meta"><span>{question.domain}</span><span>{question.type}</span><span>{question.difficulty}</span></div>
        <h1>{question.prompt}</h1>
        {question.type === 'Multiple choice' && <p className="instruction">Choisissez toutes les réponses applicables.</p>}
        <div className="options">{question.options.map((option, i) => (
          <button className={`${selected.includes(i) ? 'selected' : ''} ${showExplanation && question.correct.includes(i) ? 'option-correct' : ''} ${showExplanation && selected.includes(i) && !question.correct.includes(i) ? 'option-wrong' : ''}`} key={option} onClick={() => toggleAnswer(i)}>
            <span className="letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>
          </button>
        ))}</div>
        {(mode === 'practice' || mode === 'review') && selected.length > 0 && !showExplanation && <button className="check-answer" onClick={() => recordAnswer()}>Vérifier ma réponse</button>}
        {showExplanation && <aside className={`explanation ${currentCorrect ? 'correct' : 'wrong'}`}><strong>{currentCorrect ? 'Correct' : 'À revoir'}</strong><p>{question.explanation}</p>{question.command && <pre><code>{question.command}</code></pre>}<a href={`https://learn.microsoft.com/search/?terms=${encodeURIComponent(question.learn.replace('Microsoft Learn: ', ''))}`} target="_blank" rel="noreferrer">Revoir sur Microsoft Learn</a></aside>}
      </section>
      <footer className="question-footer">
        <button className={`flag ${flagged.includes(question.id) ? 'active' : ''}`} onClick={() => setFlagged((items) => items.includes(question.id) ? items.filter((id) => id !== question.id) : [...items, question.id])}>{flagged.includes(question.id) ? 'Marquée' : 'Marquer pour révision'}</button>
        <div><button className="secondary" disabled={index === 0} onClick={() => goTo(index - 1)}>Précédente</button><button className="primary" disabled={index === activeQuestions.length - 1} onClick={() => goTo(index + 1)}>Suivante</button></div>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
