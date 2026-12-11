import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { questions, type Domain, type Question } from './data';
import {
  isCorrect,
  examDurationSeconds,
  getStatementGroups,
  makeQuestionSet,
  nextReviewRecord,
  orderingTasks,
  scoreQuestions,
  validateHistory,
  validateReviews,
  validateSession,
  type HistoryEntry,
  type Mode,
  type ReviewRecord,
  type SessionState,
} from './exam';
import { az104CertificationUrl, getAz104Resource } from './learning';
import './styles.css';

type View = 'home' | 'session' | 'dashboard' | 'labs';
type Language = 'fr' | 'en';
type Theme = 'light' | 'dark';

const translations = {
  fr: {
    dashboard: 'Tableau de maîtrise', labs: 'Labs Azure', heroEyebrow: 'MICROSOFT AZURE ADMINISTRATOR',
    heroTitle: 'Entraînez-vous avec précision.', heroSubtitle: 'Réussissez en confiance.',
    heroDescription: '100 questions, examens de 60 questions répartis par domaine, 100 minutes, corrections expliquées et révisions espacées.',
    startExam: 'Lancer un examen blanc', trainingMode: 'Mode entraînement',
    examMode: 'Examen blanc', examDescription: '60 questions par domaine, 100 minutes et correction à la fin.',
    training: 'Entraînement', trainingDescription: 'La correction apparaît après chaque réponse.',
    errorReview: 'Révision des erreurs', errorDescription: 'Rejouez les questions échouées et révisez à votre rythme.',
    guidedLabs: 'Labs Azure guidés', labsDescription: '10 parcours pratiques pour développer des réflexes opérationnels.',
    begin: 'Commencer →', practice: 'Pratiquer →', review: 'Réviser →', seeLabs: 'Voir les labs →',
    mastery: 'maîtrise globale', analyzed: 'réponses analysées', errors: 'erreurs à revoir',
    resumeSession: 'Reprendre la session en cours · question', home: 'Accueil', reset: 'Réinitialiser',
    answers: 'réponses', recentlyMastered: 'maîtrisées récemment', reviewsDue: 'révisions dues',
    averageTime: 'temps moyen', studyDays: 'jours étudiés', export: 'Exporter la progression',
    import: 'Importer', practiceDomain: 'Pratiquer ce domaine', plan: 'Plan recommandé',
    lastMastery: 'dernière maîtrise observée', studySuggestion: 'révision espacée et pratique ciblée recommandées.',
    diagnostic: 'Répondez à plusieurs questions pour générer un diagnostic personnalisé.',
    guidedLabsTitle: 'Labs Azure guidés', steps: 'Étapes', completed: 'terminées',
    openPortal: 'Ouvrir le portail Azure →', results: 'Résultats', rawScore: 'score brut',
    rawNotScaled: 'RÉSULTAT BRUT · NON SCALÉ', correctAnswers: 'réponses correctes',
    unanswered: 'question(s) sans réponse.', officialDisclaimer: 'Ce résultat ne prédit pas le score officiel Microsoft, qui utilise une échelle non linéaire et n’est pas reproduite ici.',
    correct: 'Correct', incorrect: 'Incorrect', correctAnswer: 'Réponse correcte :',
    yourAnswer: 'Votre réponse :', explanation: 'Explication :', noAnswer: 'Aucune réponse',
    singleChoice: 'Choix unique · 1 réponse', multipleChoice: 'Choix multiples',
    yesNo: 'Paires d’énoncés · 1 choix par paire', ordering: 'Classer les étapes',
    hotspot: 'Appariement · choisir une proposition complète', script: 'Commande ou code',
    easy: 'Facile', medium: 'Intermédiaire', hard: 'Difficile',
    selectExact: 'Sélectionnez exactement', answersPlural: 'réponses.',
    selectOnePerRow: 'Pour chacune des', rows: 'paires d’énoncés, sélectionnez la proposition exacte (un seul choix par paire).',
    reorder: 'Déplacez les', stepsPlural: 'étapes avec les flèches pour obtenir l’ordre demandé.',
    hotspotInstruction: 'Chaque option présente un appariement complet. Sélectionnez la proposition qui associe correctement tous les éléments.',
    answerFormat: 'Format de réponse',
    moveUp: 'Déplacer vers le haut', moveDown: 'Déplacer vers le bas',
    statementLabel: 'Paire d’énoncés',
    chooseOne: 'Sélectionnez une seule réponse.', chooseCorrect: 'sélectionnez la réponse correcte',
    complete: 'Complétez la réponse', verify: 'Vérifier ma réponse',
    question: 'Question', of: 'sur', previous: 'Précédente', next: 'Suivante',
    finish: 'Terminer', markForReview: 'Marquer pour révision', marked: 'Marquée',
    chooseLanguage: 'Choisir la langue', switchTheme: 'Basculer le thème',
    selected: 'Sélection', ofSelections: 'sur',
  },
  en: {
    dashboard: 'Mastery dashboard', labs: 'Azure labs', heroEyebrow: 'MICROSOFT AZURE ADMINISTRATOR',
    heroTitle: 'Train with precision.', heroSubtitle: 'Pass with confidence.',
    heroDescription: '100 questions, 60-question domain-balanced exams, 100 minutes, explained answers and spaced review.',
    startExam: 'Start a practice exam', trainingMode: 'Practice mode',
    examMode: 'Practice exam', examDescription: '60 domain-balanced questions, 100 minutes and answers at the end.',
    training: 'Practice', trainingDescription: 'See the explanation after each answer.',
    errorReview: 'Review mistakes', errorDescription: 'Retry missed questions and review at your own pace.',
    guidedLabs: 'Guided Azure labs', labsDescription: '10 hands-on paths to build practical Azure skills.',
    begin: 'Start →', practice: 'Practice →', review: 'Review →', seeLabs: 'Explore labs →',
    mastery: 'overall mastery', analyzed: 'answers analyzed', errors: 'items to review',
    resumeSession: 'Resume current session · question', home: 'Home', reset: 'Reset',
    answers: 'answers', recentlyMastered: 'recently mastered', reviewsDue: 'reviews due',
    averageTime: 'average time', studyDays: 'study days', export: 'Export progress',
    import: 'Import', practiceDomain: 'Practice this domain', plan: 'Recommended plan',
    lastMastery: 'most recent mastery', studySuggestion: 'spaced review and focused practice recommended.',
    diagnostic: 'Answer more questions to generate a personalized diagnostic.',
    guidedLabsTitle: 'Guided Azure labs', steps: 'Steps', completed: 'completed',
    openPortal: 'Open Azure portal →', results: 'Results', rawScore: 'raw score',
    rawNotScaled: 'RAW RESULT · NOT SCALED', correctAnswers: 'correct answers',
    unanswered: 'unanswered question(s).', officialDisclaimer: 'This result does not predict the official Microsoft score, which uses a nonlinear scale not reproduced here.',
    correct: 'Correct', incorrect: 'Incorrect', correctAnswer: 'Correct answer:',
    yourAnswer: 'Your answer:', explanation: 'Explanation:', noAnswer: 'No answer',
    singleChoice: 'Single answer · select 1', multipleChoice: 'Multiple answers',
    yesNo: 'Statement pairs · 1 choice per pair', ordering: 'Put the steps in order',
    hotspot: 'Matching · select one complete option', script: 'Command or code',
    easy: 'Easy', medium: 'Medium', hard: 'Hard',
    selectExact: 'Select exactly', answersPlural: 'answers.',
    selectOnePerRow: 'For each of the', rows: 'statement pairs, select the accurate statement (one choice per pair).',
    reorder: 'Move the', stepsPlural: 'steps with the arrows to put them in the required order.',
    hotspotInstruction: 'Each option shows a complete mapping. Select the option that correctly matches all items.',
    answerFormat: 'Answer format',
    moveUp: 'Move up', moveDown: 'Move down',
    statementLabel: 'Statement pair',
    chooseOne: 'Select one answer.', chooseCorrect: 'select the correct answer',
    complete: 'Complete your answer', verify: 'Check my answer',
    question: 'Question', of: 'of', previous: 'Previous', next: 'Next',
    finish: 'Finish', markForReview: 'Flag for review', marked: 'Flagged',
    chooseLanguage: 'Choose language', switchTheme: 'Toggle theme',
    selected: 'Selected', ofSelections: 'of',
  },
} satisfies Record<Language, Record<string, string>>;

function readPreference<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored && allowed.includes(stored as T) ? stored as T : fallback;
  } catch (error) {
    console.warn(`Could not read the ${key} preference.`, error);
    return fallback;
  }
}

const STORAGE_SESSION = 'az104.session.v1';
const STORAGE_HISTORY = 'az104.history.v1';
const STORAGE_REVIEWS = 'az104.reviews.v1';
const STORAGE_LABS = 'az104.labs.v1';
const domains: Domain[] = ['Identity & governance', 'Storage', 'Compute', 'Networking', 'Monitor'];
const questionIdSet = new Set(questions.map((question) => question.id));

const labs: { title: string; domain: Domain; duration: string; objective: string; steps: string[] }[] = [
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

function formatAnswer(question: Question, indexes: number[], language: Language) {
  if (question.type === 'Yes/No') {
    return getStatementGroups(question.options).map((group) => {
      const choice = indexes.find((index) => group.choices.some((item) => item.index === index));
      const text = choice === undefined ? (language === 'fr' ? 'Sans réponse' : 'No answer') : group.choices.find((item) => item.index === choice)?.text;
      return `${group.label} : ${text}`;
    }).join(' · ');
  }
  return indexes.map((index) => `${String.fromCharCode(65 + index)}. ${question.options[index]}`).join(' · ') || (language === 'fr' ? 'Aucune réponse' : 'No answer');
}

function displayDomain(domain: Domain, language: Language) {
  if (language === 'en') return domain;
  return ({
    'Identity & governance': 'Identité et gouvernance',
    Storage: 'Stockage',
    Compute: 'Calcul',
    Networking: 'Réseau',
    Monitor: 'Supervision',
  } satisfies Record<Domain, string>)[domain];
}

function readHistory(): HistoryEntry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_HISTORY) ?? '[]');
    return validateHistory(data, questionIdSet) ? data : [];
  } catch (error) {
    console.warn('Could not read saved AZ-104 history.', error);
    return [];
  }
}

function readReviews(): ReviewRecord[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_REVIEWS) ?? '[]');
    return validateReviews(data, questionIdSet) ? data : [];
  } catch (error) {
    console.warn('Could not read saved AZ-104 review schedule.', error);
    return [];
  }
}

function readSession(): SessionState | null {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_SESSION) ?? 'null');
    if (!validateSession(data, questionIdSet)) return null;
    const seconds = data.mode === 'exam' && data.deadlineAt
      ? Math.max(0, Math.ceil((data.deadlineAt - Date.now()) / 1000))
      : data.seconds;
    return { ...data, seconds, deadlineAt: data.deadlineAt ?? Date.now() + seconds * 1000 };
  } catch (error) {
    console.warn('Could not read saved AZ-104 session.', error);
    return null;
  }
}

function readLabProgress(): Record<number, boolean[]> {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_LABS) ?? '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return data as Record<number, boolean[]>;
  } catch (error) {
    console.warn('Could not read saved Azure lab progress.', error);
    return {};
  }
}

function MasteryRing({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="mastery-ring" style={{ '--percent': `${percent * 3.6}deg` } as React.CSSProperties}>
      <div><strong>{percent}%</strong><span>{label}</span></div>
    </div>
  );
}

function StudyLinks({ question, language }: { question: Question; language: Language }) {
  const resource = getAz104Resource(question);
  return (
    <div className="learning-resources">
      <p><strong>{language === 'fr' ? 'Pertinence AZ-104' : 'AZ-104 relevance'} · {resource.weight}</strong> — {language === 'fr' ? 'Cette question évalue le domaine officiel' : 'This question assesses the official objective'} « {displayDomain(question.domain, language)} ».</p>
      <a href={resource.url} target="_blank" rel="noreferrer">{language === 'fr' ? 'Objectifs et compétences du guide officiel AZ-104' : 'Official AZ-104 study guide objectives and skills'}</a>
      <a href={resource.topicSearchUrl} target="_blank" rel="noreferrer">{language === 'fr' ? 'Documentation Microsoft Learn sur le sujet :' : 'Microsoft Learn documentation for this topic:'} {question.learn.replace('Microsoft Learn: ', '')}</a>
      <a href={az104CertificationUrl} target="_blank" rel="noreferrer">{language === 'fr' ? 'Certification Azure Administrator Associate et préparation' : 'Azure Administrator Associate certification and preparation'}</a>
    </div>
  );
}

function PreferenceControls({ language, theme, onLanguageChange, onThemeChange }: {
  language: Language;
  theme: Theme;
  onLanguageChange: (language: Language) => void;
  onThemeChange: () => void;
}) {
  const t = translations[language];
  return (
    <div className="preference-controls">
      <div className="language-switch" role="group" aria-label={t.chooseLanguage}>
        {(['fr', 'en'] as const).map((value) => (
          <button key={value} type="button" className={language === value ? 'active' : ''} aria-pressed={language === value} onClick={() => onLanguageChange(value)}>{value.toUpperCase()}</button>
        ))}
      </div>
      <button className="theme-switch" type="button" onClick={onThemeChange} aria-label={`${t.switchTheme}: ${theme === 'light' ? 'dark' : 'light'}`} title={`${t.switchTheme}: ${theme === 'light' ? 'dark' : 'light'}`}>
        {theme === 'light' ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
        )}
      </button>
    </div>
  );
}

function App() {
  const [language, setLanguage] = useState<Language>(() => readPreference('az104.language', ['fr', 'en'], 'fr'));
  const [theme, setTheme] = useState<Theme>(() => readPreference('az104.theme', ['light', 'dark'], window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const t = translations[language];
  const [view, setView] = useState<View>('home');
  const [mode, setMode] = useState<Mode>('exam');
  const [history, setHistory] = useState<HistoryEntry[]>(readHistory);
  const [reviews, setReviews] = useState<ReviewRecord[]>(readReviews);
  const [labProgress, setLabProgress] = useState<Record<number, boolean[]>>(readLabProgress);
  const [session, setSession] = useState<SessionState | null>(readSession);
  const [index, setIndex] = useState(session?.index ?? 0);
  const [answers, setAnswers] = useState<Record<number, number[]>>(session?.answers ?? {});
  const [flagged, setFlagged] = useState<number[]>(session?.flagged ?? []);
  const [seconds, setSeconds] = useState(session?.seconds ?? examDurationSeconds);
  const [deadlineAt, setDeadlineAt] = useState(session?.deadlineAt);
  const [questionSeconds, setQuestionSeconds] = useState<Record<number, number>>(session?.questionSeconds ?? {});
  const [questionIds, setQuestionIds] = useState<number[]>(session?.questionIds ?? []);
  const [finished, setFinished] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [storageWarning, setStorageWarning] = useState('');
  const finishSessionRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101b35' : '#f5f8ff');
    try {
      localStorage.setItem('az104.language', language);
      localStorage.setItem('az104.theme', theme);
    } catch (error) {
      console.warn('Could not save appearance preferences.', error);
    }
  }, [language, theme]);

  const activeQuestions = useMemo(
    () => questionIds.map((id) => questions.find((question) => question.id === id)).filter(Boolean) as Question[],
    [questionIds],
  );
  const question = activeQuestions[index];
  const ordering = question ? orderingTasks[question.id] : undefined;
  const statementGroups = question?.type === 'Yes/No' ? getStatementGroups(question.options) : [];
  const selected = question
    ? answers[question.id] ?? (ordering ? ordering.items.map((_, itemIndex) => itemIndex).reverse() : [])
    : [];
  const hasAnsweredCurrent = question ? Object.hasOwn(answers, question.id) : false;
  const requiredSelections = question
    ? question.type === 'Yes/No' ? statementGroups.length
      : question.type === 'Ordering' && ordering ? ordering.items.length
        : question.type === 'Multiple choice' ? question.correct.length : 1
    : 0;
  const hasCompleteAnswer = selected.length === requiredSelections;

  const formatLabel = question ? ({
    'Single choice': t.singleChoice,
    'Multiple choice': `${t.multipleChoice} · ${question.correct.length} ${language === 'fr' ? 'réponses attendues' : 'answers required'}`,
    'Yes/No': t.yesNo,
    Ordering: t.ordering,
    Hotspot: t.hotspot,
    Script: `${t.script} · ${question.correct.length} ${language === 'fr'
      ? question.correct.length === 1 ? 'réponse attendue' : 'réponses attendues'
      : question.correct.length === 1 ? 'answer required' : 'answers required'}`,
  }[question.type]) : '';
  const difficultyLabel = question ? ({
    Easy: t.easy,
    Medium: t.medium,
    Hard: t.hard,
  }[question.difficulty]) : '';

  useEffect(() => {
    if (view !== 'session' || finished || mode !== 'exam' || !deadlineAt) return;
    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((deadlineAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) finishSessionRef.current();
    };
    updateTimer();
    const timer = window.setInterval(updateTimer, 500);
    return () => window.clearInterval(timer);
  }, [view, finished, mode, deadlineAt]);

  useEffect(() => {
    if (view !== 'session' || !questionIds.length) return;
    const state: SessionState = {
      version: 1, mode, view: 'session', questionIds, index, answers, flagged, seconds,
      deadlineAt, lastSavedAt: Date.now(), questionSeconds,
    };
    try {
      localStorage.setItem(STORAGE_SESSION, JSON.stringify(state));
      setSession(state);
      setStorageWarning('');
    } catch (error) {
      console.error('Could not save AZ-104 session progress.', error);
      setStorageWarning('Impossible de sauvegarder localement. Exportez votre progression avant de fermer cette page.');
    }
  }, [view, mode, questionIds, index, answers, flagged, seconds, deadlineAt, questionSeconds]);

  const start = (nextMode: Mode) => {
    const ids = makeQuestionSet(nextMode, questions, history, reviews, Date.now());
    setMode(nextMode);
    setQuestionIds(ids);
    setIndex(0);
    setAnswers({});
    setFlagged([]);
    setSeconds(nextMode === 'exam' ? examDurationSeconds : 0);
    setDeadlineAt(nextMode === 'exam' ? Date.now() + examDurationSeconds * 1000 : undefined);
    setQuestionSeconds({});
    setFinished(false);
    setShowExplanation(false);
    setStartedAt(Date.now());
    setView('session');
  };

  const startDomainPractice = (domain: Domain) => {
    const ids = questions.filter((question) => question.domain === domain).map((question) => question.id);
    setMode('practice');
    setQuestionIds(ids);
    setIndex(0);
    setAnswers({});
    setFlagged([]);
    setSeconds(0);
    setDeadlineAt(undefined);
    setQuestionSeconds({});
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
    setDeadlineAt(session.deadlineAt);
    setQuestionSeconds(session.questionSeconds);
    setStartedAt(Date.now());
    setFinished(false);
    setView('session');
  };

  const toggleAnswer = (optionIndex: number) => {
    if (!question) return;
    if (mode === 'practice' || mode === 'review') setShowExplanation(false);
    if (question.type === 'Yes/No') {
      const group = question.options[optionIndex].split(':', 1)[0].trim();
      setAnswers((current) => ({
        ...current,
        [question.id]: [
          ...(current[question.id] ?? []).filter((item) => question.options[item].split(':', 1)[0].trim() !== group),
          optionIndex,
        ],
      }));
      return;
    }
    if (question.type !== 'Multiple choice') {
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

  const moveOrderingItem = (itemIndex: number, direction: -1 | 1) => {
    if (!question || !ordering) return;
    const currentOrder = answers[question.id] ?? ordering.items.map((_, index) => index).reverse();
    const position = currentOrder.indexOf(itemIndex);
    const nextPosition = position + direction;
    if (position < 0 || nextPosition < 0 || nextPosition >= currentOrder.length) return;
    const nextOrder = [...currentOrder];
    [nextOrder[position], nextOrder[nextPosition]] = [nextOrder[nextPosition], nextOrder[position]];
    setAnswers((current) => ({ ...current, [question.id]: nextOrder }));
    setShowExplanation(false);
  };

  const recordAnswer = (nextIndex = index) => {
    if (!question || selected.length === 0) return;
    const correct = isCorrect(question, selected);
    const now = Date.now();
    const elapsed = Math.max(1, (questionSeconds[question.id] ?? 0) + Math.round((now - startedAt) / 1000));
    const nextHistory = [...history, {
      id: `${question.id}-${now}-${Math.random().toString(36).slice(2, 8)}`,
      questionId: question.id,
      correct,
      answeredAt: now,
      seconds: elapsed,
    }];
    const nextReviews = [...reviews.filter((record) => record.questionId !== question.id),
      nextReviewRecord(reviews.find((record) => record.questionId === question.id), question.id, correct, now)];
    setHistory(nextHistory);
    setReviews(nextReviews);
    try {
      localStorage.setItem(STORAGE_HISTORY, JSON.stringify(nextHistory));
      localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(nextReviews));
      setStorageWarning('');
    } catch (error) {
      console.error('Could not save AZ-104 answer history.', error);
      setStorageWarning('La réponse est affichée, mais votre progression ne peut pas être sauvegardée sur cet appareil.');
    }
    setShowExplanation(true);
    setQuestionSeconds((current) => ({ ...current, [question.id]: elapsed }));
    setStartedAt(now);
    if (nextIndex !== index) goTo(nextIndex);
  };

  const goTo = (nextIndex: number) => {
    const now = Date.now();
    if (question) {
      const elapsed = Math.max(0, Math.round((now - startedAt) / 1000));
      setQuestionSeconds((current) => ({ ...current, [question.id]: (current[question.id] ?? 0) + elapsed }));
    }
    setIndex(nextIndex);
    setShowExplanation(false);
    setStartedAt(now);
  };

  const finishSession = () => {
    if (finished) return;
    const unanswered = activeQuestions.filter((item) => !answers[item.id]?.length).length;
    if (mode === 'exam' && seconds > 0 && unanswered > 0 &&
      !window.confirm(`Il reste ${unanswered} question(s) sans réponse. Terminer l’examen quand même ?`)) return;
    if (mode === 'exam') {
      const now = Date.now();
      const attempts = activeQuestions.flatMap((item) => {
        const answer = answers[item.id];
        if (!answer?.length) return [];
        const elapsed = (questionSeconds[item.id] ?? 0) + (item.id === question?.id ? Math.round((now - startedAt) / 1000) : 0);
        const correct = isCorrect(item, answer);
        const previous = reviews.find((record) => record.questionId === item.id);
        return [{ id: `${item.id}-${now}-${Math.random().toString(36).slice(2, 8)}`, questionId: item.id, correct, answeredAt: now, seconds: elapsed },
          { questionId: item.id, review: nextReviewRecord(previous, item.id, correct, now) }];
      });
      const nextHistory = [...history, ...attempts.filter((entry): entry is HistoryEntry => 'id' in entry)];
      const reviewUpdates = new Map(reviews.map((record) => [record.questionId, record]));
      for (const entry of attempts) {
        if ('review' in entry && entry.review) reviewUpdates.set(entry.questionId, entry.review);
      }
      const nextReviews = [...reviewUpdates.values()];
      setHistory(nextHistory);
      setReviews(nextReviews);
      try {
        localStorage.setItem(STORAGE_HISTORY, JSON.stringify(nextHistory));
        localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(nextReviews));
        setStorageWarning('');
      } catch (error) {
        console.error('Could not save AZ-104 exam results.', error);
        setStorageWarning('Résultats affichés, mais sauvegarde locale impossible.');
      }
    }
    setFinished(true);
    try {
      localStorage.removeItem(STORAGE_SESSION);
    } catch (error) {
      console.error('Could not clear the completed AZ-104 session.', error);
    }
    setSession(null);
  };
  finishSessionRef.current = finishSession;

  const results = useMemo(() => scoreQuestions(activeQuestions, answers), [activeQuestions, answers]);

  const mastery = useMemo(() => {
    const result: Record<Domain, number> = {
      'Identity & governance': 0, Storage: 0, Compute: 0, Networking: 0, Monitor: 0,
    };
    const latestByQuestion = new Map<number, HistoryEntry>();
    for (const entry of history) {
      if (!latestByQuestion.has(entry.questionId) || latestByQuestion.get(entry.questionId)!.answeredAt < entry.answeredAt) {
        latestByQuestion.set(entry.questionId, entry);
      }
    }
    domains.forEach((domain) => {
      const entries = [...latestByQuestion.values()].filter((entry) => {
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
    localStorage.removeItem(STORAGE_REVIEWS);
    localStorage.removeItem(STORAGE_LABS);
    setHistory([]);
    setReviews([]);
    setLabProgress({});
    setQuestionIds([]);
    setSession(null);
    setFinished(false);
    setView('home');
  };

  const updateLabStep = (labIndex: number, stepIndex: number, checked: boolean) => {
    const current = labProgress[labIndex] ?? labs[labIndex].steps.map(() => false);
    const next = { ...labProgress, [labIndex]: current.map((value, index) => index === stepIndex ? checked : value) };
    setLabProgress(next);
    try {
      localStorage.setItem(STORAGE_LABS, JSON.stringify(next));
      setStorageWarning('');
    } catch (error) {
      console.error('Could not save lab checklist progress.', error);
      setStorageWarning('Impossible de sauvegarder les étapes des labs sur cet appareil.');
    }
  };

  const exportProgress = () => {
    const payload = { version: 1, exportedAt: new Date().toISOString(), history, reviews, session, labProgress };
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
        if (payload.version !== 1 ||
          !validateHistory(payload.history, questionIdSet) ||
          !validateReviews(payload.reviews, questionIdSet) ||
          (payload.session !== null && payload.session !== undefined && !validateSession(payload.session, questionIdSet)) ||
          !payload.labProgress || typeof payload.labProgress !== 'object' || Array.isArray(payload.labProgress)) {
          throw new Error('Invalid progress file');
        }
        localStorage.setItem(STORAGE_HISTORY, JSON.stringify(payload.history));
        localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(payload.reviews));
        localStorage.setItem(STORAGE_LABS, JSON.stringify(payload.labProgress));
        setHistory(payload.history);
        setReviews(payload.reviews);
        setLabProgress(payload.labProgress);
        if (payload.session) localStorage.setItem(STORAGE_SESSION, JSON.stringify(payload.session));
        setSession(payload.session ?? null);
        setStorageWarning('');
        window.alert('Progression importée.');
      } catch (error) {
        console.error('Could not import AZ-104 progress.', error);
        window.alert('Fichier invalide, incompatible ou stockage local indisponible. Aucune progression importée.');
      }
    };
    reader.readAsText(file);
  };

  if (view === 'home') {
    const latestByQuestion = new Map<number, HistoryEntry>();
    for (const entry of history) if (!latestByQuestion.has(entry.questionId) || latestByQuestion.get(entry.questionId)!.answeredAt < entry.answeredAt) latestByQuestion.set(entry.questionId, entry);
    const currentAttempts = [...latestByQuestion.values()];
    const incorrectCount = currentAttempts.filter((entry) => !entry.correct).length;
    const completedCount = currentAttempts.length;
    const overall = completedCount ? Math.round((currentAttempts.filter((entry) => entry.correct).length / completedCount) * 100) : 0;
    return (
      <main className="landing">
        <nav className="landing-nav">
          <div className="brand-dark"><img src="/az104-icon.svg" alt="" />AZ-104 <span>MASTER</span></div>
          <button className="nav-button" onClick={() => setView('dashboard')}>{t.dashboard}</button>
          <button className="nav-button" onClick={() => setView('labs')}>{t.labs}</button>
          <PreferenceControls language={language} theme={theme} onLanguageChange={setLanguage} onThemeChange={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} />
        </nav>
        <section className="landing-hero">
          <div>
            <div className="eyebrow dark">{t.heroEyebrow}</div>
            <h1>{t.heroTitle}<br /><span>{t.heroSubtitle}</span></h1>
            <p>{t.heroDescription}</p>
            <div className="hero-actions">
              <button className="primary large" onClick={() => start('exam')}>{t.startExam}</button>
              <button className="secondary large" onClick={() => start('practice')}>{t.trainingMode}</button>
            </div>
          </div>
          <div className="hero-visual">
            <img className="hero-illustration" src="/az104-hero.svg" alt={language === 'fr' ? 'Illustration de préparation à la certification Azure avec réponses et indicateurs de progression' : 'Azure certification preparation illustration with answers and progress indicators'} />
            <div className="hero-stats">
              <MasteryRing percent={overall} label={t.mastery} />
              <div className="mini-stat"><strong>{completedCount}</strong><span>{t.analyzed}</span></div>
              <div className="mini-stat"><strong>{incorrectCount}</strong><span>{t.errors}</span></div>
            </div>
          </div>
        </section>
        <section className="mode-grid">
          <article><span>01</span><h2>{t.examMode}</h2><p>{t.examDescription}</p><button onClick={() => start('exam')}>{t.begin}</button></article>
          <article><span>02</span><h2>{t.training}</h2><p>{t.trainingDescription}</p><button onClick={() => start('practice')}>{t.practice}</button></article>
          <article><span>03</span><h2>{t.errorReview}</h2><p>{t.errorDescription}</p><button onClick={() => start('review')}>{t.review}</button></article>
          <article><span>04</span><h2>{t.guidedLabs}</h2><p>{t.labsDescription}</p><button onClick={() => setView('labs')}>{t.seeLabs}</button></article>
        </section>
        {session && <button className="resume" onClick={resume}>{t.resumeSession} {session.index + 1}</button>}
      </main>
    );
  }

  if (view === 'dashboard') {
    const latestByQuestion = new Map<number, HistoryEntry>();
    for (const entry of history) if (!latestByQuestion.has(entry.questionId) || latestByQuestion.get(entry.questionId)!.answeredAt < entry.answeredAt) latestByQuestion.set(entry.questionId, entry);
    const currentMastery = [...latestByQuestion.values()];
    const overall = currentMastery.length ? Math.round(currentMastery.filter((entry) => entry.correct).length / currentMastery.length * 100) : 0;
    const weakest = domains.map((domain) => ({ domain, percent: mastery[domain] })).sort((a, b) => a.percent - b.percent).slice(0, 3);
    const averageSeconds = history.length ? Math.round(history.reduce((sum, entry) => sum + entry.seconds, 0) / history.length) : 0;
    const studyDays = new Set(history.map((entry) => new Date(entry.answeredAt).toISOString().slice(0, 10))).size;
    const dueReviews = reviews.filter((record) => record.dueAt <= Date.now()).length;
    return (
      <main className="dashboard-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← {t.home}</button><h1>{t.dashboard}</h1><button className="danger-link" onClick={resetData}>{t.reset}</button><PreferenceControls language={language} theme={theme} onLanguageChange={setLanguage} onThemeChange={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} /></header>
        <section className="dashboard-hero">
          <MasteryRing percent={overall} label={t.mastery} />
          <div className="dashboard-metrics">
            <div><strong>{history.length}</strong><span>{t.answers}</span></div>
            <div><strong>{currentMastery.filter((entry) => entry.correct).length}</strong><span>{t.recentlyMastered}</span></div>
            <div><strong>{dueReviews}</strong><span>{t.reviewsDue}</span></div>
            <div><strong>{averageSeconds}s</strong><span>{t.averageTime}</span></div>
            <div><strong>{studyDays}</strong><span>{t.studyDays}</span></div>
          </div>
          <div className="progress-actions">
            <button className="secondary" onClick={exportProgress}>{t.export}</button>
            <label className="import-progress">{t.import}<input type="file" accept="application/json" onChange={importProgress} /></label>
          </div>
        </section>
        <section className="dashboard-grid">
          {domains.map((domain) => (
            <article className="domain-card" key={domain}>
              <h2>{displayDomain(domain, language)}</h2>
              <div className="domain-card-score">{mastery[domain]}%</div>
              <div className="bar"><i style={{ width: `${mastery[domain]}%` }} /></div>
              <button onClick={() => startDomainPractice(domain)}>{t.practiceDomain}</button>
            </article>
          ))}
        </section>
        <section className="recommendations">
          <h2>{t.plan}</h2>
          {weakest.map((item, i) => <p key={item.domain}><strong>{i + 1}. {displayDomain(item.domain, language)}</strong> — {t.lastMastery}: {item.percent}% · {t.studySuggestion}</p>)}
          {history.length === 0 && <p>{t.diagnostic}</p>}
        </section>
      </main>
    );
  }

  if (view === 'labs') {
    return (
      <main className="labs-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← {t.home}</button><h1>{t.guidedLabsTitle}</h1><PreferenceControls language={language} theme={theme} onLanguageChange={setLanguage} onThemeChange={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} /></header>
        <section className="lab-grid">
          {labs.map((lab, i) => (
            <article className="lab-card" key={lab.title}>
              <div className="lab-number">LAB {String(i + 1).padStart(2, '0')}</div>
              <div className="lab-meta"><span>{displayDomain(lab.domain, language)}</span><span>{lab.duration}</span></div>
              <h2>{lab.title}</h2>
              <p>{lab.objective}</p>
              <details><summary>{t.steps} · {(labProgress[i] ?? []).filter(Boolean).length}/{lab.steps.length} {t.completed}</summary><ol>{lab.steps.map((step, stepIndex) => <li key={step}><label><input type="checkbox" checked={labProgress[i]?.[stepIndex] ?? false} onChange={(event) => updateLabStep(i, stepIndex, event.target.checked)} /> {step}</label></li>)}</ol></details>
              <a href="https://portal.azure.com" target="_blank" rel="noreferrer">{t.openPortal}</a>
            </article>
          ))}
        </section>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="results-page">
        <header className="page-header"><button className="back" onClick={() => setView('home')}>← {t.home}</button><h1>{t.results}</h1><PreferenceControls language={language} theme={theme} onLanguageChange={setLanguage} onThemeChange={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} /></header>
        <section className="result-card">
          <div className="score-ring"><strong>{results.percent}%</strong><span>{t.rawScore}</span></div>
          <div><div className="eyebrow">{t.rawNotScaled}</div><h2>{results.correct}/{results.answered} {t.correctAnswers}</h2><p>{results.unanswered} {t.unanswered} {t.officialDisclaimer}</p></div>
        </section>
        <section className="domain-results">
          {domains.map((domain) => {
            const data = results.domains[domain];
            const percent = data.answered ? Math.round(data.correct / data.answered * 100) : 0;
            return <div className="domain-row" key={domain}><div><strong>{displayDomain(domain, language)}</strong><span>{data.correct}/{data.answered} {language === 'fr' ? 'répondues' : 'answered'} · {data.total} {language === 'fr' ? 'au total' : 'total'}</span></div><div className="bar"><i style={{ width: `${percent}%` }} /></div></div>;
          })}
        </section>
        <section className="review-list">
          {activeQuestions.map((item) => {
            const correct = isCorrect(item, answers[item.id]);
            return <article className={`review-item ${correct ? 'correct' : 'wrong'}`} key={item.id}>
              <h3>{t.question} {item.id} · {displayDomain(item.domain, language)} · {correct ? t.correct : t.incorrect}</h3>
              <p className="prompt">{item.prompt}</p>
              <p><strong>{t.correctAnswer}</strong> {orderingTasks[item.id]
                ? orderingTasks[item.id].correctOrder.map((i, orderIndex) => `${orderIndex + 1}. ${orderingTasks[item.id].items[i]}`).join(' → ')
                : formatAnswer(item, item.correct, language)}</p>
              <p><strong>{t.yourAnswer}</strong> {orderingTasks[item.id]
                ? (answers[item.id] ?? []).map((i, orderIndex) => `${orderIndex + 1}. ${orderingTasks[item.id].items[i]}`).join(' → ') || t.noAnswer
                : formatAnswer(item, answers[item.id] ?? [], language)}</p>
              <p><strong>{t.explanation}</strong> {item.explanation}</p>
              {item.codeSnippet && <pre><code>{item.codeSnippet}</code></pre>}
              {!ordering && <ul>{item.options.map((option, i) => {
                const label = item.type === 'Yes/No' ? option.split(':', 1)[0] : String.fromCharCode(65 + i);
                const answerText = item.type === 'Yes/No' ? option.slice(option.indexOf(':') + 1).trim() : option;
                return <li key={option}><strong>{label}. {answerText}</strong> — {item.optionReasons[i] ?? 'Aucune explication fournie.'}</li>;
              })}</ul>}
              {item.command && <pre><code>{item.command}</code></pre>}
              <StudyLinks question={item} language={language} />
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
        <button className="brand-button" onClick={() => setView('home')}><img src="/az104-icon.svg" alt="" />AZ-104 <span>{mode.toUpperCase()}</span></button>
        <div className="timer">{mode === 'exam' ? formatTime(seconds) : `${String(index + 1).padStart(2, '0')} / ${activeQuestions.length}`}</div>
        <PreferenceControls language={language} theme={theme} onLanguageChange={setLanguage} onThemeChange={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} />
        <button className="finish" onClick={finishSession}>{t.finish}</button>
      </header>
      <aside className="nav-panel">
        <div className="progress-label"><span>{t.question} {index + 1} {t.of} {activeQuestions.length}</span><strong>{Math.round((index + 1) / activeQuestions.length * 100)}%</strong></div>
        <div className="progress"><i style={{ width: `${(index + 1) / activeQuestions.length * 100}%` }} /></div>
        <div className="question-grid">        {activeQuestions.map((item, i) => <button key={item.id} aria-label={`${t.question} ${i + 1}${answers[item.id]?.length ? ' · ' + (language === 'fr' ? 'répondue' : 'answered') : ''}${flagged.includes(item.id) ? ' · ' + t.marked : ''}`} className={`${i === index ? 'active' : ''} ${answers[item.id]?.length ? 'answered' : ''} ${flagged.includes(item.id) ? 'flagged' : ''}`} onClick={() => goTo(i)}>{i + 1}</button>)}</div>
      </aside>
      <section className="question-card">
        <div className="meta"><span>{displayDomain(question.domain, language)}</span><span>{formatLabel}</span><span>{difficultyLabel}</span></div>
        <h1>{question.prompt}</h1>
        {question.codeSnippet && <pre className="question-code"><code>{question.codeSnippet}</code></pre>}
        <p className="instruction">
          <strong>{t.answerFormat}: </strong>
          {question.type === 'Multiple choice' && <>{t.selectExact} {question.correct.length} {t.answersPlural} <span className="selection-count">{t.selected}: {selected.length} {t.ofSelections} {question.correct.length}</span></>}
          {question.type === 'Yes/No' && <>{t.selectOnePerRow} {statementGroups.length} {t.rows} <span className="selection-count">{t.selected}: {selected.length} {t.ofSelections} {statementGroups.length}</span></>}
          {question.type === 'Ordering' && ordering && <>{t.reorder} {ordering.items.length} {t.stepsPlural}</>}
          {question.type === 'Hotspot' && <>{t.hotspotInstruction} <span className="selection-count">{t.selected}: {selected.length} {t.ofSelections} 1</span></>}
          {question.type === 'Script' && <>{question.correct.length === 1 ? t.chooseCorrect : `${t.selectExact} ${question.correct.length} ${t.answersPlural}`} <span className="selection-count">{t.selected}: {selected.length} {t.ofSelections} {question.correct.length}</span></>}
          {question.type === 'Single choice' && t.chooseOne}
        </p>
        {ordering ? (
          <div className="ordering-list" aria-label="Réorganisez les étapes dans le bon ordre">
            {selected.map((itemIndex, position) => (
              <div className="ordering-row" key={itemIndex}>
                <span className="order-number">{position + 1}</span>
                <span>{ordering.items[itemIndex]}</span>
                <div>
                  <button type="button" aria-label={`${t.moveUp}: ${ordering.items[itemIndex]}`} disabled={position === 0} onClick={() => moveOrderingItem(itemIndex, -1)}>↑</button>
                  <button type="button" aria-label={`${t.moveDown}: ${ordering.items[itemIndex]}`} disabled={position === selected.length - 1} onClick={() => moveOrderingItem(itemIndex, 1)}>↓</button>
                </div>
              </div>
            ))}
          </div>
        ) : question.type === 'Yes/No' ? (
          <div className="statement-groups">
            {statementGroups.map((group) => (
              <fieldset className="statement-group" key={group.label}>
                <legend>{t.statementLabel} {group.label}</legend>
                <div className="options" aria-label={`${t.statementLabel} ${group.label}`}>
                  {group.choices.map(({ index: optionIndex, text }) => (
                    <button
                      type="button"
                      aria-pressed={selected.includes(optionIndex)}
                      className={selected.includes(optionIndex) ? 'selected' : ''}
                      key={optionIndex}
                      onClick={() => toggleAnswer(optionIndex)}
                    >
                      <span className="letter">{selected.includes(optionIndex) ? '●' : '○'}</span><span>{text}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        ) : <div className="options">{question.options.map((option, i) => (
          <button type="button" aria-pressed={selected.includes(i)} className={`${selected.includes(i) ? 'selected' : ''} ${showExplanation && question.correct.includes(i) ? 'option-correct' : ''} ${showExplanation && selected.includes(i) && !question.correct.includes(i) ? 'option-wrong' : ''}`} key={option} onClick={() => toggleAnswer(i)}>
            <span className="letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>
          </button>
        ))}</div>}
        {(mode === 'practice' || mode === 'review') && hasAnsweredCurrent && !showExplanation && <button className="check-answer" disabled={!hasCompleteAnswer} onClick={() => recordAnswer()}>{hasCompleteAnswer ? t.verify : `${t.complete} (${selected.length}/${requiredSelections})`}</button>}
        {showExplanation && <aside className={`explanation ${currentCorrect ? 'correct' : 'wrong'}`}><strong>{currentCorrect ? t.correct : t.review}</strong><p>{question.explanation}</p><ul>{question.options.map((option, i) => {
          const label = question.type === 'Yes/No' ? option.split(':', 1)[0] : String.fromCharCode(65 + i);
          const answerText = question.type === 'Yes/No' ? option.slice(option.indexOf(':') + 1).trim() : option;
          return <li key={option}><strong>{selected.includes(i) ? `${language === 'fr' ? 'Votre choix' : 'Your choice'} · ` : ''}{question.correct.includes(i) ? `${t.correct} · ` : ''}{label}. {answerText}</strong> — {question.optionReasons[i]}</li>;
        })}</ul>{question.command && <pre><code>{question.command}</code></pre>}<StudyLinks question={question} language={language} /></aside>}
      </section>
      <footer className="question-footer">
        <button className={`flag ${flagged.includes(question.id) ? 'active' : ''}`} onClick={() => setFlagged((items) => items.includes(question.id) ? items.filter((id) => id !== question.id) : [...items, question.id])}>{flagged.includes(question.id) ? t.marked : t.markForReview}</button>
        <div><button className="secondary" disabled={index === 0} onClick={() => goTo(index - 1)}>{t.previous}</button><button className="primary" disabled={index === activeQuestions.length - 1} onClick={() => goTo(index + 1)}>{t.next}</button></div>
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
