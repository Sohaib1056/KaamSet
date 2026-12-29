import {
  MailError,
  MailProviderError,
  MailTransport,
  type MailAddress,
  type MailMessage,
  type MailTransportResult,
  type MailTransportSendOptions,
} from '@nestjs/mail';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

const contact = ({ name, address }: MailAddress) => ({ email: address, ...(name && { name }) });

/**
 * Email through Brevo's HTTPS API. Hosts such as Railway block SMTP ports on their cheaper
 * plans, but HTTPS always goes through. Our emails are plain text and HTML, no attachments.
 */
export class BrevoTransport extends MailTransport {
  readonly #apiKey: string;

  constructor(apiKey: string) {
    super();
    this.#apiKey = apiKey;
  }

  async send(message: MailMessage, { signal }: MailTransportSendOptions): Promise<MailTransportResult> {
    if (message.attachments.length || message.calendar) {
      throw new MailError('Attachments are not sent through Brevo here.', { permanent: true });
    }
    const body = {
      sender: contact(message.from),
      to: message.to.map(contact),
      ...(message.cc.length && { cc: message.cc.map(contact) }),
      ...(message.bcc.length && { bcc: message.bcc.map(contact) }),
      ...(message.replyTo[0] && { replyTo: contact(message.replyTo[0]) }),
      subject: message.subject,
      ...(message.html !== undefined && { htmlContent: message.html }),
      ...(message.text && { textContent: message.text }),
    };
    let res: Response;
    try {
      res = await fetch(BREVO_URL, {
        method: 'POST',
        headers: { 'api-key': this.#apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
    } catch (cause) {
      if (signal.aborted) throw signal.reason;
      throw new MailError('Brevo could not be reached.', { permanent: false, cause });
    }
    const reply = (await res.json().catch(() => ({}))) as { messageId?: string; code?: string; message?: string };
    if (!res.ok) {
      throw new MailProviderError({
        provider: 'brevo',
        status: res.status,
        providerCode: reply.code,
        detail: reply.message,
      });
    }
    return { accepted: message.envelope.to, providerMessageId: reply.messageId };
  }
}
