import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT', 429: 'RATE_LIMIT',
};

/** Every error: { statusCode, code, error, message, ...extra } (message may be string[] for validation). */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('HTTP');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Record<string, unknown> = { message: 'Internal server error' };
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      body = typeof r === 'string' ? { message: r } : { ...(r as Record<string, unknown>) };
    } else {
      this.log.error((exception as Error)?.stack ?? String(exception));
    }
    if (status === 429 && typeof body.message === 'string' && body.message.startsWith('ThrottlerException')) body.message = 'Too many requests, slow down';
    const { statusCode: _s, error, code, ...rest } = body;
    res.status(status).json({
      statusCode: status,
      code: code ?? CODES[status] ?? (status >= 500 ? 'INTERNAL' : 'ERROR'),
      error: error ?? (HttpStatus[status] ?? 'Error').toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
      ...rest,
    });
  }
}
