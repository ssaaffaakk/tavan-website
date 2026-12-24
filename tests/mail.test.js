import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { createMailer } from '../server/mail.js';

const outboxDir = () => join(mkdtempSync(join(tmpdir(), 'tavan-outbox-')), 'outbox');

describe('createMailer without SMTP settings', () => {
  test('writes each email to the outbox and says so', async () => {
    const dir = outboxDir();
    const mailer = createMailer({ from: 'Tavan <no-reply@example.org>', outboxDir: dir });

    const result = await mailer.send({ to: 'person@example.org', subject: 'Potvrda termina', text: 'Dobar dan,\nčekamo vas.' });

    expect(result).toEqual({ delivery: 'outbox' });
    const files = readdirSync(dir);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/\.eml$/);
    const message = readFileSync(join(dir, files[0]), 'utf8');
    expect(message).toContain('To: person@example.org');
    expect(message).toContain('From: Tavan <no-reply@example.org>');
    expect(message).toMatch(/Subject: .*Potvrda termina|Subject: =\?UTF-8\?/);
  });

  test('writes extra headers into the email', async () => {
    const dir = outboxDir();
    const mailer = createMailer({ from: 'Tavan <no-reply@example.org>', outboxDir: dir });
    await mailer.send({
      to: 'person@example.org',
      subject: 'Novi tekst',
      text: 'Dobar dan.',
      headers: { 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    });
    const message = readFileSync(join(dir, readdirSync(dir)[0]), 'utf8');
    expect(message).toContain('List-Unsubscribe-Post: List-Unsubscribe=One-Click');
  });

  test('keeps every email as its own file', async () => {
    const dir = outboxDir();
    const mailer = createMailer({ from: 'no-reply@example.org', outboxDir: dir });
    await mailer.send({ to: 'a@example.org', subject: 'One', text: 'One' });
    await mailer.send({ to: 'b@example.org', subject: 'Two', text: 'Two' });
    expect(readdirSync(dir)).toHaveLength(2);
  });
});

describe('createMailer with SMTP settings', () => {
  // A fake SMTP server that never offers STARTTLS, like one whose offer was stripped in transit.
  async function plainSmtpServer() {
    const lines = [];
    const server = createServer((socket) => {
      socket.write('220 fake ESMTP\r\n');
      socket.on('data', (chunk) => {
        for (const line of chunk.toString().split('\r\n').filter(Boolean)) {
          lines.push(line);
          if (/^EHLO/i.test(line)) socket.write('250-fake\r\n250 AUTH PLAIN LOGIN\r\n');
          else if (/^QUIT/i.test(line)) socket.end('221 bye\r\n');
          else socket.write('235 ok\r\n');
        }
      });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return { port: server.address().port, lines, close: () => server.close() };
  }

  test('refuses to send the password when the server does not offer TLS', async () => {
    const smtp = await plainSmtpServer();
    try {
      const mailer = createMailer({
        from: 'no-reply@example.org',
        smtp: { host: '127.0.0.1', port: smtp.port, user: 'tavan', pass: 'not-a-real-password' },
      });
      await expect(mailer.send({ to: 'a@example.org', subject: 'S', text: 'T' })).rejects.toThrow();
      expect(smtp.lines.some((line) => /^AUTH/i.test(line))).toBe(false);
    } finally {
      smtp.close();
    }
  });
});
