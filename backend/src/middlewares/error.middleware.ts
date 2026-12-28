import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError';

/**
 * Middleware penanganan error terpusat (centralized error handler).
 * Wajib dipasang pada urutan paling akhir di server.ts agar semua error
 * mengembalikan format respons JSON yang seragam.
 */
export const errorMiddleware = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // 1. Penanganan AppError (error bisnis & otorisasi yang dilempar secara eksplisit)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // 2. Penanganan error validasi Zod -> 400 Bad Request dengan objek errors per-field
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of err.issues) {
      const fieldKey = issue.path.length > 0 ? issue.path.join('.') : 'general';
      // Ambil pesan error pertama untuk setiap field agar tampilan UI tetap rapi
      if (!fieldErrors[fieldKey]) {
        fieldErrors[fieldKey] = issue.message;
      }
    }

    res.status(400).json({
      success: false,
      message: 'Validasi input gagal',
      errors: fieldErrors,
    });
    return;
  }

  // 3. Penanganan error khusus dari Prisma ORM
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // P2002: Pelanggaran unique constraint (misal email atau nama kategori duplikat)
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'Data sudah terdaftar dan tidak boleh duplikat',
      });
      return;
    }

    // P2025: Record yang diminta tidak ditemukan
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        message: 'Data tidak ditemukan',
      });
      return;
    }

    // P2003: Pelanggaran foreign key constraint
    if (err.code === 'P2003') {
      res.status(400).json({
        success: false,
        message: 'Referensi data terkait tidak valid',
      });
      return;
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({
      success: false,
      message: 'Format data permintaan ke database tidak valid',
    });
    return;
  }

  // 4. Penanganan error token JWT (kedaluwarsa atau tidak valid)
  if (err instanceof TokenExpiredError || err instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.',
    });
    return;
  }

  // 5. Fallback 500 Internal Server Error untuk error tak terduga
  console.error('[Unhandled Error]:', err);

  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server',
  });
};
