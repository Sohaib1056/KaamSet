import { BadRequestException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpErrorFilter } from './http-error.filter.js';

function run(exception: unknown) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const host = { switchToHttp: () => ({ getResponse: () => res }) } as unknown as ArgumentsHost;
  new HttpErrorFilter().catch(exception, host);
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}

describe('HttpErrorFilter', () => {
  it('maps validation messages to fields', () => {
    const { status, body } = run(new BadRequestException(['phone: Invalid input', 'name: Too small']));
    expect(status).toBe(400);
    expect(body).toEqual({
      error: { code: 'BAD_REQUEST', message: 'Some fields need fixing.', fields: { phone: 'Invalid input', name: 'Too small' } },
    });
  });

  it('keeps the message of other HTTP errors', () => {
    expect(run(new NotFoundException('Booking not found')).body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Booking not found' },
    });
  });

  it('replaces framework default messages with plain words', () => {
    expect(run(new UnauthorizedException()).body).toEqual({ error: { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' } });
    expect(run(new UnauthorizedException('Wrong email or password.')).body.error.message).toBe('Wrong email or password.');
  });

  it('hides details of unexpected errors', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const { status, body } = run(new Error('db password leaked in stack'));
    expect(status).toBe(500);
    expect(body.error.message).not.toContain('password');
  });
});
