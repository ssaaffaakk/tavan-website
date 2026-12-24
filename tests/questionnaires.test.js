import { describe, expect, test } from 'vitest';
import { QUESTIONNAIRES, scoreQuestionnaire } from '../shared/questionnaires.js';

const repeat = (value, count) => Array.from({ length: count }, () => value);

describe('questionnaire definitions', () => {
  test.each([
    ['gad7', 7],
    ['phq9', 9],
    ['wemwbs', 14],
  ])('%s has %i items, each in Bosnian and English', (id, count) => {
    const q = QUESTIONNAIRES[id];
    expect(q.items).toHaveLength(count);
    for (const item of q.items) {
      expect(item.bs).toBeTruthy();
      expect(item.en).toBeTruthy();
    }
  });
});

describe('scoreQuestionnaire', () => {
  test.each([
    [0, 'minimal'],
    [4, 'minimal'],
    [5, 'mild'],
    [9, 'mild'],
    [10, 'moderate'],
    [14, 'moderate'],
    [15, 'severe'],
    [21, 'severe'],
  ])('GAD-7 total %i is %s', (total, band) => {
    const answers = repeat(0, 7);
    for (let i = 0, left = total; left > 0; i++, left -= 3) answers[i] = Math.min(3, left);
    expect(scoreQuestionnaire('gad7', answers)).toMatchObject({ total, max: 21, band });
  });

  test.each([
    [4, 'minimal'],
    [5, 'mild'],
    [10, 'moderate'],
    [15, 'moderately_severe'],
    [19, 'moderately_severe'],
    [20, 'severe'],
  ])('PHQ-9 total %i is %s', (total, band) => {
    const answers = repeat(0, 9);
    for (let i = 0, left = total; left > 0; i++, left -= 3) answers[i] = Math.min(3, left);
    expect(scoreQuestionnaire('phq9', answers)).toMatchObject({ total, max: 27, band });
  });

  test('PHQ-9 flags any answer above zero on item 9', () => {
    const answers = repeat(0, 9);
    expect(scoreQuestionnaire('phq9', answers).flags.selfHarm).toBe(false);
    answers[8] = 1;
    expect(scoreQuestionnaire('phq9', answers).flags.selfHarm).toBe(true);
  });

  test('WEMWBS sums 14 items scored 1-5 and has no band until Tavan adds licensed bands', () => {
    expect(scoreQuestionnaire('wemwbs', repeat(3, 14))).toMatchObject({
      total: 42,
      min: 14,
      max: 70,
      band: null,
    });
  });

  test.each([
    ['unknown questionnaire', 'bdi', repeat(0, 7)],
    ['too few answers', 'gad7', repeat(0, 6)],
    ['answer above range', 'gad7', [...repeat(0, 6), 4]],
    ['answer below range', 'wemwbs', [...repeat(3, 13), 0]],
    ['non-integer answer', 'gad7', [...repeat(0, 6), 1.5]],
    ['answers not a list', 'gad7', 'all zero'],
  ])('rejects %s with a validation error', (_label, id, answers) => {
    expect(() => scoreQuestionnaire(id, answers)).toThrow(
      expect.objectContaining({ category: 'validation', retryable: false }),
    );
  });
});
