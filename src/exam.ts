import type { Domain, Question } from './data';

export type Mode = 'exam' | 'practice' | 'review';
export const examDurationSeconds = 100 * 60;

export type HistoryEntry = {
  id: string;
  questionId: number;
  correct: boolean;
  answeredAt: number;
  seconds: number;
};

export type ReviewRecord = {
  questionId: number;
  repetitions: number;
  intervalDays: number;
  dueAt: number;
  lastCorrect: boolean;
};

export const orderingTasks: Record<number, { items: string[]; correctOrder: number[] }> = {
  19: { items: ['Create the alert rule', 'Create the action group', 'Define the KQL query and threshold', 'Send resource logs to the workspace', 'Create the Log Analytics workspace'], correctOrder: [4, 3, 2, 1, 0] },
  32: { items: ['Create cloud and server endpoints', 'Register the server', 'Create a sync group', 'Deploy the Storage Sync Service'], correctOrder: [3, 2, 1, 0] },
  39: { items: ['Verify production', 'Swap staging and production', 'Validate staging', 'Deploy the new version', 'Create a staging slot'], correctOrder: [4, 3, 2, 1, 0] },
  48: { items: ['Evaluate the NIC-level NSG', 'Evaluate the subnet-level NSG'], correctOrder: [1, 0] },
  58: { items: ['Connect to the selected VM', 'Open Bastion and select the VM', 'Deploy Bastion in AzureBastionSubnet'], correctOrder: [2, 1, 0] },
  66: { items: ['Monitor backup jobs', 'Enable VM backup', 'Choose a backup policy', 'Create a Recovery Services vault'], correctOrder: [3, 2, 1, 0] },
  72: { items: ['Copy files and dismount the restore share', 'Mount the file-restore script or share', 'Choose file restore', 'Select a recovery point'], correctOrder: [3, 2, 1, 0] },
  86: { items: ['Swap staging and production', 'Create the staging slot', 'Validate staging', 'Deploy to staging'], correctOrder: [1, 3, 2, 0] },
  99: { items: ['Verify that data is arriving', 'Select logs/metrics and destination', 'Create the diagnostic setting', 'Create the destination workspace'], correctOrder: [3, 2, 1, 0] },
};

export function getStatementGroups(options: string[]) {
  const groups = new Map<string, { label: string; choices: { index: number; text: string }[] }>();
  options.forEach((option, index) => {
    const separator = option.indexOf(':');
    const label = separator > 0 ? option.slice(0, separator).trim() : `Statement ${index + 1}`;
    const group = groups.get(label) ?? { label, choices: [] };
    group.choices.push({ index, text: separator > 0 ? option.slice(separator + 1).trim() : option });
    groups.set(label, group);
  });
  return [...groups.values()];
}

export type SessionState = {
  version: 1;
  mode: Mode;
  view: 'session';
  questionIds: number[];
  index: number;
  answers: Record<number, number[]>;
  flagged: number[];
  seconds: number;
  deadlineAt?: number;
  lastSavedAt: number;
  questionSeconds: Record<number, number>;
};

export const examQuestionCounts: Record<Domain, number> = {
  'Identity & governance': 14,
  Storage: 11,
  Compute: 14,
  Networking: 12,
  Monitor: 9,
};

export function isCorrect(question: Question, answer: number[] | undefined) {
  const ordering = orderingTasks[question.id];
  if (question.type === 'Ordering' && ordering) {
    return (answer ?? []).join(',') === ordering.correctOrder.join(',');
  }
  return (answer ?? []).slice().sort((a, b) => a - b).join(',') === question.correct.slice().sort((a, b) => a - b).join(',');
}

export function scoreQuestions(questions: Question[], answers: Record<number, number[]>) {
  const domains: Record<Domain, { correct: number; answered: number; total: number }> = {
    'Identity & governance': { correct: 0, answered: 0, total: 0 },
    Storage: { correct: 0, answered: 0, total: 0 },
    Compute: { correct: 0, answered: 0, total: 0 },
    Networking: { correct: 0, answered: 0, total: 0 },
    Monitor: { correct: 0, answered: 0, total: 0 },
  };
  let correct = 0;
  let answered = 0;
  for (const question of questions) {
    const stats = domains[question.domain];
    stats.total += 1;
    if (!answers[question.id]?.length) continue;
    answered += 1;
    stats.answered += 1;
    if (isCorrect(question, answers[question.id])) {
      correct += 1;
      stats.correct += 1;
    }
  }
  return { correct, answered, total: questions.length, unanswered: questions.length - answered, percent: answered ? Math.round((correct / answered) * 100) : 0, domains };
}

function shuffle<T>(values: T[], random: () => number) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function makeExamSet(bank: Question[], random: () => number = Math.random) {
  const selected: Question[] = [];
  for (const [domain, count] of Object.entries(examQuestionCounts) as [Domain, number][]) {
    const pool = shuffle(bank.filter((question) => question.domain === domain), random);
    selected.push(...pool.slice(0, Math.min(count, pool.length)));
  }
  return shuffle(selected, random).map((question) => question.id);
}

export function makeQuestionSet(
  mode: Mode,
  bank: Question[],
  history: HistoryEntry[],
  reviews: ReviewRecord[],
  now: number,
  random: () => number = Math.random,
) {
  if (mode === 'exam') return makeExamSet(bank, random);
  if (mode === 'review') {
    const dueIds = new Set(reviews.filter((record) => record.dueAt <= now).map((record) => record.questionId));
    const overdue = bank.filter((question) => dueIds.has(question.id));
    if (overdue.length) return shuffle(overdue, random).map((question) => question.id);
    const incorrect = new Set(history.filter((entry) => !entry.correct).map((entry) => entry.questionId));
    const failed = bank.filter((question) => incorrect.has(question.id));
    return shuffle(failed.length ? failed : bank, random).slice(0, failed.length || 20).map((question) => question.id);
  }
  return shuffle(bank, random).map((question) => question.id);
}

export function nextReviewRecord(previous: ReviewRecord | undefined, questionId: number, correct: boolean, now: number): ReviewRecord {
  const repetitions = correct ? (previous?.repetitions ?? 0) + 1 : 0;
  const intervalDays = correct ? Math.min(30, previous?.repetitions ? (previous.intervalDays || 1) * 2 : 1) : 1;
  return { questionId, repetitions, intervalDays, dueAt: now + intervalDays * 24 * 60 * 60 * 1000, lastCorrect: correct };
}

export function validateHistory(value: unknown, questionIds: Set<number>): value is HistoryEntry[] {
  return Array.isArray(value) && value.every((entry) =>
    entry !== null &&
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    questionIds.has(entry.questionId) &&
    typeof entry.correct === 'boolean' &&
    Number.isFinite(entry.answeredAt) &&
    Number.isFinite(entry.seconds) &&
    entry.seconds >= 0,
  );
}

export function validateReviews(value: unknown, questionIds: Set<number>): value is ReviewRecord[] {
  return Array.isArray(value) && value.every((record) =>
    record !== null &&
    typeof record === 'object' &&
    questionIds.has(record.questionId) &&
    Number.isInteger(record.repetitions) &&
    record.repetitions >= 0 &&
    Number.isInteger(record.intervalDays) &&
    record.intervalDays >= 1 &&
    Number.isFinite(record.dueAt) &&
    typeof record.lastCorrect === 'boolean',
  );
}

export function validateSession(value: unknown, questionIds: Set<number>): value is SessionState {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<SessionState>;
  return session.version === 1 &&
    ['exam', 'practice', 'review'].includes(session.mode ?? '') &&
    session.view === 'session' &&
    Array.isArray(session.questionIds) &&
    session.questionIds.length > 0 &&
    session.questionIds.every((id) => questionIds.has(id)) &&
    Number.isInteger(session.index) &&
    (session.index ?? -1) >= 0 &&
    (session.index ?? Infinity) < session.questionIds.length &&
    Number.isFinite(session.seconds) &&
    (session.seconds ?? -1) >= 0 &&
    Number.isFinite(session.lastSavedAt) &&
    Array.isArray(session.flagged) &&
    session.flagged.every((id) => questionIds.has(id)) &&
    !!session.answers &&
    Object.entries(session.answers).every(([id, answer]) => questionIds.has(Number(id)) && Array.isArray(answer) && answer.every((option) => Number.isInteger(option) && option >= 0)) &&
    !!session.questionSeconds &&
    Object.entries(session.questionSeconds).every(([id, seconds]) => questionIds.has(Number(id)) && Number.isFinite(seconds) && seconds >= 0);
}
