import { MailProviderError, type MailMessage } from '@nestjs/mail';
import { BrevoTransport } from './brevo.transport.js';

const message = {
  from: { name: 'KaamSet', address: 'sender@example.com' },
  to: [{ address: 'owner@example.com' }],
  cc: [],
  bcc: [],
  replyTo: [],
  subject: 'Your code',
  html: '<p>123456</p>',
  text: '123456',
  attachments: [],
  envelope: { from: 'sender@example.com', to: ['owner@example.com'] },
} as unknown as MailMessage;

const options = { signal: new AbortController().signal, attempt: 1 };

describe('BrevoTransport', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the email to Brevo with the API key', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ messageId: '<m1>' }), { status: 201 }));
    vi.stubGlobal('fetch', fetch);

    const result = await new BrevoTransport('test-key').send(message, options);

    expect(result).toEqual({ accepted: ['owner@example.com'], providerMessageId: '<m1>' });
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((init.headers as Record<string, string>)['api-key']).toBe('test-key');
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { email: 'sender@example.com', name: 'KaamSet' },
      to: [{ email: 'owner@example.com' }],
      subject: 'Your code',
      htmlContent: '<p>123456</p>',
      textContent: '123456',
    });
  });

  it('reports a refused request as a permanent provider error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found' }), { status: 401 })),
    );

    const error = await new BrevoTransport('bad-key').send(message, options).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(MailProviderError);
    expect(error).toMatchObject({ code: 401, permanent: true });
  });
});
