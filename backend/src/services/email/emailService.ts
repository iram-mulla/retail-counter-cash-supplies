import { createHash, randomBytes } from 'crypto';
import { ENV } from '../../config/env';
import { Types } from 'mongoose';
import { EmailActionPurpose, EmailActionToken } from '../../models/EmailActionToken';

export interface MockEmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface TransactionalEmailMessage extends MockEmailMessage {
  idempotencyKey?: string;
}

const mockOutbox: MockEmailMessage[] = [];

export class EmailTransportUnavailableError extends Error {
  constructor() {
    super('Email delivery is not configured for this environment.');
    this.name = 'EmailTransportUnavailableError';
  }
}

export const isLocalEmailTransportAvailable = (nodeEnv: string): boolean =>
  nodeEnv === 'development' || nodeEnv === 'test';

const isValidSenderAddress = (email: string): boolean =>
  /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email);

export const isEmailTransportAvailable = (): boolean =>
  (ENV.EMAIL_PROVIDER === 'mock' && isLocalEmailTransportAvailable(ENV.NODE_ENV)) ||
  (ENV.EMAIL_PROVIDER === 'resend' &&
    isValidSenderAddress(ENV.EMAIL_FROM) &&
    !!ENV.RESEND_API_KEY) ||
  (ENV.EMAIL_PROVIDER === 'brevo' &&
    isValidSenderAddress(ENV.EMAIL_FROM) &&
    !!ENV.BREVO_API_KEY);

export const hashEmailActionToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export async function createAndSendEmailAction(
  userId: Types.ObjectId,
  email: string,
  purpose: EmailActionPurpose
): Promise<void> {
  if (!isEmailTransportAvailable()) throw new EmailTransportUnavailableError();

  const token = randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
  await EmailActionToken.updateMany(
    { userId, purpose, usedAt: null },
    { $set: { usedAt: now } }
  );
  const actionToken = await EmailActionToken.create({
    userId,
    purpose,
    tokenHash: hashEmailActionToken(token),
    expiresAt,
  });

  const webOrigin = ENV.CLIENT_URL.split(',')[0].trim();
  let webUrl: URL;
  try {
    webUrl = new URL(purpose === 'verify_email' ? '/verify-email' : '/reset-password', webOrigin);
  } catch {
    await EmailActionToken.updateOne({ _id: actionToken._id }, { $set: { usedAt: now } });
    throw new Error('CLIENT_URL must contain a valid web origin to create email links.');
  }
  if (
    ENV.NODE_ENV !== 'production' &&
    !['localhost', '127.0.0.1', '[::1]'].includes(webUrl.hostname)
  ) {
    await EmailActionToken.updateOne({ _id: actionToken._id }, { $set: { usedAt: now } });
    throw new Error('Local mock email links must use a loopback CLIENT_URL.');
  }
  webUrl.hash = new URLSearchParams({ token }).toString();

  const appPath = purpose === 'verify_email' ? 'verify-email' : 'reset-password';
  const appUrl = `retailcashsupplies:///auth/${appPath}?token=${token}`;
  const subject =
    purpose === 'verify_email' ? 'Verify your business account email' : 'Reset your account password';
  const actionLabel = purpose === 'verify_email' ? 'Verify your email address' : 'Reset your password';

  try {
    await sendTransactionalEmail({
      to: email,
      subject,
      text: [
        `Use this link to ${actionLabel.toLowerCase()}:`,
        webUrl.toString(),
        '',
        `Open in the mobile app: ${appUrl}`,
        '',
        'This one-time link expires in 30 minutes. If you did not request it, ignore this message.',
      ].join('\n'),
      idempotencyKey: actionToken._id.toString(),
    });
  } catch (error) {
    await EmailActionToken.updateOne({ _id: actionToken._id }, { $set: { usedAt: new Date() } });
    throw error;
  }
}

export async function sendTransactionalEmail(
  message: TransactionalEmailMessage,
  fetcher: typeof fetch = fetch
): Promise<void> {
  if (!isEmailTransportAvailable()) throw new EmailTransportUnavailableError();

  if (ENV.EMAIL_PROVIDER === 'mock') {
    await sendMockEmail({
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
    return;
  }

  const timeoutSignal = AbortSignal.timeout(10_000);
  let response: Response;
  try {
    if (ENV.EMAIL_PROVIDER === 'resend') {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${ENV.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      };
      if (message.idempotencyKey) headers['Idempotency-Key'] = message.idempotencyKey;
      response = await fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers,
        signal: timeoutSignal,
        body: JSON.stringify({
          from: ENV.EMAIL_FROM,
          to: message.to,
          subject: message.subject,
          text: message.text,
        }),
      });
    } else if (ENV.EMAIL_PROVIDER === 'brevo') {
      response = await fetcher('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': ENV.BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        signal: timeoutSignal,
        body: JSON.stringify({
          sender: { email: ENV.EMAIL_FROM },
          to: [{ email: message.to }],
          subject: message.subject,
          textContent: message.text,
        }),
      });
    } else {
      throw new EmailTransportUnavailableError();
    }
  } catch {
    throw new Error(`${ENV.EMAIL_PROVIDER} email delivery request failed.`);
  }

  if (!response.ok) {
    throw new Error(`${ENV.EMAIL_PROVIDER} email delivery failed (HTTP ${response.status}).`);
  }
}

export async function sendMockEmail(message: MockEmailMessage): Promise<void> {
  if (!isEmailTransportAvailable()) {
    throw new EmailTransportUnavailableError();
  }

  mockOutbox.push(message);
  if (mockOutbox.length > 100) mockOutbox.shift();
  console.info(`[MockEmail] To: ${message.to}\nSubject: ${message.subject}\n${message.text}`);
}

export function getMockEmailMessages(): readonly MockEmailMessage[] {
  return mockOutbox.map((message) => ({ ...message }));
}

export function clearMockEmailMessages(): void {
  mockOutbox.length = 0;
}