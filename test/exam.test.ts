import { describe, expect, it } from 'vitest';
import { questions } from '../src/data';
import { getAz104Resource } from '../src/learning';
import {
  examDurationSeconds,
  examQuestionCounts,
  getStatementGroups,
  isCorrect,
  makeExamSet,
  makeQuestionSet,
  nextReviewRecord,
  orderingTasks,
  scoreQuestions,
  validateHistory,
  validateSession,
  type HistoryEntry,
} from '../src/exam';

describe('AZ-104 exam rules', () => {
  it('uses the published exam duration and maps every question to an official AZ-104 objective', () => {
    expect(examDurationSeconds).toBe(100 * 60);
    for (const question of questions) {
      const resource = getAz104Resource(question);
      expect(resource.url).toBe('https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104');
      expect(resource.weight).toMatch(/^\d{2}–\d{2}%$/);
      expect(resource.objective.length).toBeGreaterThan(0);
      expect(resource.topicSearchUrl).toContain('learn.microsoft.com/en-us/search/');
    }
  });

  it('has unique, well-formed question choices and answer keys', () => {
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);
    for (const question of questions) {
      expect(question.options.length).toBeGreaterThan(1);
      expect(question.optionReasons).toHaveLength(question.options.length);
      expect(question.correct.length).toBeGreaterThan(0);
      expect(question.correct.every((option) => option >= 0 && option < question.options.length)).toBe(true);
      if (question.type === 'Single choice' || question.type === 'Hotspot' || question.type === 'Script') {
        expect(question.correct).toHaveLength(1);
      }
      if (question.type === 'Multiple choice') {
        expect(question.prompt).toMatch(/(?:choose|which)\s+(two|three|four|five|six|seven|eight|nine|ten)/i);
      }
      if (question.type === 'Ordering') {
        expect(question.prompt).toMatch(/order|arrange|sequence/i);
        const task = orderingTasks[question.id];
        expect(task).toBeDefined();
        if (!task) continue;
        expect(task.items.length).toBeGreaterThan(1);
        expect(task.correctOrder).toHaveLength(task.items.length);
        expect(new Set(task.correctOrder).size).toBe(task.items.length);
        expect(task.correctOrder.every((index) => index >= 0 && index < task.items.length)).toBe(true);
      }
      if (question.type === 'Hotspot') {
        expect(question.prompt).toMatch(/match|select|map/i);
      }
    }
  });

  it('samples a 60-question exam using the published domain proportions', () => {
    const ids = makeExamSet(questions, () => 0.314159);
    expect(ids).toHaveLength(60);
    expect(new Set(ids).size).toBe(60);
    for (const [domain, expected] of Object.entries(examQuestionCounts)) {
      expect(questions.filter((question) => ids.includes(question.id) && question.domain === domain)).toHaveLength(expected);
    }
  });

  it('requires one accurate selection from every statement pair', () => {
    const yesNoQuestions = questions.filter((item) => item.type === 'Yes/No');
    expect(yesNoQuestions.length).toBeGreaterThan(0);
    for (const question of yesNoQuestions) {
      const groups = getStatementGroups(question.options);
      expect(groups.length).toBeGreaterThan(0);
      expect(groups.every((group) => group.choices.length === 2)).toBe(true);
      expect(question.correct).toHaveLength(groups.length);
      expect(isCorrect(question, question.correct)).toBe(true);
      expect(isCorrect(question, [question.correct[0]])).toBe(false);
      expect(isCorrect(question, [...question.correct, 0])).toBe(false);
    }
  });

  it('reports raw percentage and unanswered count without a fabricated scaled score', () => {
    const sample = questions.slice(0, 3);
    const result = scoreQuestions(sample, { [sample[0].id]: sample[0].correct, [sample[1].id]: [] });
    expect(result).toMatchObject({ correct: 1, answered: 1, total: 3, unanswered: 2, percent: 100 });
    expect('estimated' in result).toBe(false);
  });

  it('uses increasing review intervals after correct recall and resets after an error', () => {
    const day = 24 * 60 * 60 * 1000;
    const first = nextReviewRecord(undefined, 1, true, 0);
    const second = nextReviewRecord(first, 1, true, day);
    const failed = nextReviewRecord(second, 1, false, 3 * day);
    expect(first.dueAt).toBe(day);
    expect(second.dueAt).toBe(3 * day);
    expect(failed).toMatchObject({ repetitions: 0, intervalDays: 1, dueAt: 4 * day, lastCorrect: false });
  });

  it('selects only due reviews and validates imported history and session data', () => {
    const now = 100_000;
    const bank = questions.slice(0, 5);
    const due = makeQuestionSet('review', bank, [], [{
      questionId: bank[0].id, repetitions: 0, intervalDays: 1, dueAt: now - 1, lastCorrect: false,
    }], now, () => 0);
    expect(due).toEqual([bank[0].id]);

    const history: HistoryEntry[] = [{
      id: 'attempt-1', questionId: bank[0].id, correct: false, answeredAt: now, seconds: 12,
    }];
    expect(validateHistory(history, new Set(questions.map((question) => question.id)))).toBe(true);
    expect(validateHistory([{ ...history[0], questionId: 9999 }], new Set(questions.map((question) => question.id)))).toBe(false);
    expect(validateSession({
      version: 1, mode: 'exam', view: 'session', questionIds: [bank[0].id], index: 0,
      answers: {}, flagged: [], seconds: 100, lastSavedAt: now, questionSeconds: {},
    }, new Set(questions.map((question) => question.id)))).toBe(true);
  });
});
