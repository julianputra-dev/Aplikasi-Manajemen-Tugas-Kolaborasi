import jwt, { SignOptions } from 'jsonwebtoken';

/**
 * Struktur payload yang disimpan di dalam token JWT.
 */
export interface JwtPayload {
  userId: string;
}

/**
 * Mengambil kunci rahasia JWT dari environment variable.
 * Melempar error sejak awal jika JWT_SECRET belum dikonfigurasi.
 */
const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Variabel lingkungan JWT_SECRET belum dikonfigurasi');
  }
  return secret;
};

/**
 * Membuat token JWT baru yang ditandatangani dengan JWT_SECRET.
 */
export const signToken = (payload: JwtPayload): string => {
  const secret = getJwtSecret();
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'];

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Memverifikasi token JWT dan mengembalikan payload userId yang valid.
 */
export const verifyToken = (token: string): JwtPayload => {
  const secret = getJwtSecret();
  const decoded = jwt.verify(token, secret);

  if (typeof decoded === 'string' || !decoded || typeof decoded.userId !== 'string') {
    throw new Error('Payload token JWT tidak valid');
  }

  return { userId: decoded.userId };
};
