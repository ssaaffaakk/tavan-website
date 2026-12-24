import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import { AppError } from '../shared/errors.js';

/**
 * Sends plain-text email through SMTP when `smtp.host` is set; otherwise writes each
 * message as an .eml file to `outboxDir`, so development never sends real email.
 * `send` resolves to `{ delivery: 'email' | 'outbox' }` and rejects when sending fails;
 * `headers` adds header fields such as List-Unsubscribe.
 */
export function createMailer({ from, smtp = {}, outboxDir = 'outbox' }) {
  if (smtp.host) {
    const transport = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      // On other ports, refuse to continue without STARTTLS, so the password never
      // travels unencrypted when the TLS offer is missing or stripped in transit.
      requireTLS: smtp.port !== 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });
    return {
      async send({ to, subject, text, headers }) {
        await transport.sendMail({ from, to, subject, text, headers });
        return { delivery: 'email' };
      },
    };
  }

  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
  return {
    async send({ to, subject, text, headers }) {
      const { message } = await transport.sendMail({ from, to, subject, text, headers });
      await mkdir(outboxDir, { recursive: true });
      const name = `${new Date().toISOString().replaceAll(':', '-')}-${randomBytes(3).toString('hex')}.eml`;
      await writeFile(join(outboxDir, name), message);
      return { delivery: 'outbox' };
    },
  };
}

/** What to log about a failed email: never the message text, which can hold an address. */
export const mailErrorDetails = (reference, error) => ({ reference, code: error.code, responseCode: error.responseCode });

export const mailFailed = () =>
  new AppError('transient', 'The email could not be sent. Please try again in a moment.', { code: 'mail_failed' });
