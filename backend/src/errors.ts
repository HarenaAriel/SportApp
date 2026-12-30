/** Application errors, mapped to HTTP statuses by the error handler. */
export class AppError extends Error {
  readonly status: number = 500;
}

export class ValidationError extends AppError {
  override readonly status = 400;
}

export class NotFoundError extends AppError {
  override readonly status = 404;
}

export class ConflictError extends AppError {
  override readonly status = 409;
}

export class UnsupportedMediaTypeError extends AppError {
  override readonly status = 415;
}

export class ForbiddenError extends AppError {
  override readonly status = 403;
}
