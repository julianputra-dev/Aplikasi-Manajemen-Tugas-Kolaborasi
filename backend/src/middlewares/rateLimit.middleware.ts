import rateLimit from 'express-rate-limit';

/**
 * Pembatas jumlah request khusus untuk endpoint autentikasi (login & register)
 * guna mencegah serangan brute-force dan credential stuffing.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Jendela waktu 15 menit
  max: 20, // Maksimal 20 percobaan per IP dalam 15 menit
  standardHeaders: true, // Mengirim header RateLimit-* standar
  legacyHeaders: false, // Menonaktifkan header X-RateLimit-* lama
  message: {
    success: false,
    message: 'Terlalu banyak percobaan autentikasi. Silakan coba lagi dalam 15 menit.',
  },
});
