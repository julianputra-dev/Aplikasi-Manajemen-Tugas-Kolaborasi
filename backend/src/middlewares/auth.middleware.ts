import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { verifyToken } from '../utils/jwt';

// Perluasan tipe Request Express agar properti req.user dikenal oleh TypeScript
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
      };
    }
  }
}

/**
 * Middleware autentikasi berbasis HTTP-Only Cookie JWT.
 * Membaca cookie `token`, memverifikasi tanda tangan JWT, lalu menyimpan
 * `userId` ke `req.user` untuk digunakan pengecekan anti-IDOR di layer berikutnya.
 */
export const authMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const token = req.cookies?.token as string | undefined;

  if (!token) {
    next(new AppError(401, 'Tidak terautentikasi. Silakan login terlebih dahulu.'));
    return;
  }

  try {
    const decoded = verifyToken(token);
    req.user = { userId: decoded.userId };
    next();
  } catch {
    next(new AppError(401, 'Token tidak valid atau sesi telah berakhir. Silakan login kembali.'));
  }
};
