import { CookieOptions, NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { AppError } from '../utils/appError';
import { loginSchema, registerSchema } from '../validators/schemas';

// Nama cookie wajib sama persis dengan yang dibaca di auth.middleware.ts
const AUTH_COOKIE_NAME = 'token';
const DEFAULT_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari

/**
 * Mengonversi format durasi JWT_EXPIRES_IN (misal: "7d", "12h", "30m", "3600s")
 * ke milidetik agar maxAge cookie selaras dengan masa berlaku token JWT.
 */
const parseExpiresInToMs = (expiresIn: string): number => {
  const match = /^(\d+)([smhd])$/i.exec(expiresIn.trim());
  if (!match) {
    const numericSeconds = Number(expiresIn);
    return Number.isFinite(numericSeconds) && numericSeconds > 0
      ? numericSeconds * 1000
      : DEFAULT_COOKIE_MAX_AGE_MS;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      return DEFAULT_COOKIE_MAX_AGE_MS;
  }
};

/**
 * Opsi dasar HTTP-Only Cookie yang konsisten untuk setCookie maupun clearCookie.
 */
const getBaseCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

/**
 * Menetapkan token JWT ke HTTP-Only Cookie pada respons klien.
 */
const setAuthCookie = (res: Response, token: string): void => {
  const maxAge = parseExpiresInToMs(process.env.JWT_EXPIRES_IN || '7d');
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge,
  });
};

/**
 * Menghapus HTTP-Only Cookie sesi autentikasi dengan opsi yang sama saat dibuat.
 */
const clearAuthCookie = (res: Response): void => {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
};

/**
 * POST /api/auth/register
 * Validasi payload registrasi, buat akun baru, pasang cookie JWT, dan kembalikan 201 Created.
 */
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedInput = registerSchema.parse(req.body);
    const { user, token } = await authService.register(validatedInput);

    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Registrasi akun berhasil',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Validasi payload login, verifikasi kredensial, pasang cookie JWT, dan kembalikan 200 OK.
 */
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedInput = loginSchema.parse(req.body);
    const { user, token } = await authService.login(validatedInput);

    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Login berhasil',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Menghapus cookie sesi autentikasi milik pengguna aktif.
 */
export const logout = (_req: Request, res: Response, next: NextFunction): void => {
  try {
    clearAuthCookie(res);

    res.status(200).json({
      success: true,
      message: 'Logout berhasil',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Mengembalikan data pengguna yang sedang login berdasarkan req.user.userId dari authMiddleware.
 */
export const me = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new AppError(401, 'Tidak terautentikasi. Silakan login terlebih dahulu.');
    }

    const user = await authService.getCurrentUser(userId);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
