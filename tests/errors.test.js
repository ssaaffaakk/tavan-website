import { describe, expect, test } from 'vitest';
import { AppError, validationError } from '../shared/errors.js';

describe('AppError', () => {
  test.each([
    ['validation', 400, false],
    ['permission', 401, false],
    ['business', 409, false],
    ['transient', 503, true],
  ])('%s errors default to status %i, retryable %s', (category, status, retryable) => {
    const error = new AppError(category, 'Something went wrong');
    expect(error).toMatchObject({ category, status, retryable, code: category });
  });

  test('explicit status, retryable flag and code win over the defaults', () => {
    const error = new AppError('business', 'Card donations are not set up', {
      status: 503,
      retryable: false,
      code: 'payments_not_configured',
    });
    expect(error).toMatchObject({ status: 503, retryable: false, code: 'payments_not_configured' });
  });

  test('serialises to the API error shape without the stack', () => {
    const body = JSON.parse(JSON.stringify(validationError('Email is not valid', 'invalid_email')));
    expect(body).toEqual({
      error: { category: 'validation', code: 'invalid_email', message: 'Email is not valid', retryable: false },
    });
  });
});
