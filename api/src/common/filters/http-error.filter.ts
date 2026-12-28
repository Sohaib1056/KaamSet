import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { SentryExceptionCaptured } from '@sentry/nestjs';
import type { Response } from 'express';

type ErrorBody = { error: { code: string; message: string; fields?: Record<string, string> } };

/** Plain words in place of the framework's default messages, which users would see as they are. */
const friendly: Record<number, string> = {
  [HttpStatus.UNAUTHORIZED]: 'Please sign in to continue.',
  [HttpStatus.FORBIDDEN]: 'You do not have access to this.',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too many tries. Please wait a few minutes and try again.',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'This file is too big. Choose a smaller one.',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'This kind of file cannot be used. Choose a JPG, PNG or WebP photo, an MP4 or WebM video, or a PDF for documents.',
};
const isDefaultMessage = (m: string) =>
  ['Unauthorized', 'Forbidden', 'Forbidden resource', 'Too Many Requests', 'ThrottlerException: Too Many Requests'].includes(m) ||
  ['File too large', 'Payload Too Large'].includes(m) || // upload limits
  m.startsWith('File type not allowed') ||
  m.startsWith('Cross-origin request'); // CSRF protection

/**
 * One error shape for the whole API:
 * { "error": { "code": "NOT_FOUND", "message": "...", "fields": { "phone": "..." } } }
 * `fields` appears only for validation errors, keyed by the field name.
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  /** Unexpected errors also go to Sentry when it is on; expected ones (400s) do not. */
  @SentryExceptionCaptured()
  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const raw = typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
      const messages = [raw ?? exception.message].flat();
      const code = (HttpStatus[status] as string | undefined) ?? 'ERROR';

      const message = messages[0] ?? exception.message;
      const result: ErrorBody = { error: { code, message: isDefaultMessage(message) ? (friendly[status] ?? message) : message } };
      if (status === HttpStatus.BAD_REQUEST && Array.isArray(raw)) {
        result.error.message = 'Some fields need fixing.';
        result.error.fields = toFields(raw);
      }
      res.status(status).json(result);
      return;
    }

    this.logger.error(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong. Please try again.' },
    } satisfies ErrorBody);
  }
}

/** Turns ["phone: Invalid input", ...] into { phone: "Invalid input" }. */
function toFields(messages: string[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const m of messages) {
    const at = m.indexOf(': ');
    const key = at > 0 ? m.slice(0, at) : '_';
    fields[key] ??= at > 0 ? m.slice(at + 2) : m;
  }
  return fields;
}
