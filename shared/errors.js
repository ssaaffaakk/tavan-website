// Errors that cross the API boundary. Every error says what kind of failure it is,
// whether retrying can help, and which HTTP status it maps to.

const DEFAULT_STATUS = {
  validation: 400,
  permission: 401,
  business: 409,
  transient: 503,
};

export class AppError extends Error {
  /**
   * @param {'validation'|'permission'|'business'|'transient'} category
   * @param {string} message readable message, safe to show to the visitor
   * @param {{ status?: number, retryable?: boolean, code?: string }} [options]
   */
  constructor(category, message, { status, retryable, code } = {}) {
    super(message);
    this.name = 'AppError';
    this.category = category;
    this.status = status ?? DEFAULT_STATUS[category];
    this.retryable = retryable ?? category === 'transient';
    this.code = code ?? category;
  }

  toJSON() {
    return {
      error: { category: this.category, code: this.code, message: this.message, retryable: this.retryable },
    };
  }
}

export const validationError = (message, code) => new AppError('validation', message, { code });
