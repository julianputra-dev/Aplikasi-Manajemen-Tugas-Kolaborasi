/**
 * Custom error class terstandarisasi untuk seluruh aplikasi backend.
 * Mendukung HTTP statusCode, pesan error utama, dan objek error per-field opsional.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: Record<string, string>;
  public readonly isOperational: boolean;

  constructor(statusCode: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;

    // Memastikan prototype chain tetap terjaga saat dikompilasi ke JavaScript
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}
