import type { ErrorRequestHandler } from 'express';

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export const handleError: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  if (error.type === 'entity.parse.failed') {
    response.status(400).json({ error: 'Тіло запиту має бути коректним JSON.' });
    return;
  }
  if (error.type === 'entity.too.large') {
    response.status(413).json({ error: 'Тіло запиту завелике.' });
    return;
  }
  console.error(error);
  response.status(500).json({ error: 'Внутрішня помилка сервера.' });
};
