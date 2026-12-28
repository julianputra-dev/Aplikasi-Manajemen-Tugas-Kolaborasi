import bcrypt from 'bcryptjs';
import {
  createUser,
  findUserByEmail,
  findUserById,
  SafeUser,
} from '../repositories/user.repository';
import { AppError } from '../utils/appError';
import { signToken } from '../utils/jwt';
import { LoginInput, RegisterInput } from '../validators/schemas';

const SALT_ROUNDS = 10;

export interface AuthResult {
  user: SafeUser;
  token: string;
}

/**
 * Mendaftarkan akun pengguna baru:
 * cek duplikasi email, hash password dengan bcryptjs, simpan ke database, lalu terbitkan JWT.
 */
export const register = async (input: RegisterInput): Promise<AuthResult> => {
  const existingUser = await findUserByEmail(input.email);
  if (existingUser) {
    throw new AppError(409, 'Email sudah terdaftar');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const user = await createUser({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  const token = signToken({ userId: user.id });

  return { user, token };
};

/**
 * Memverifikasi kredensial login pengguna.
 * Pesan error dibuat generik agar tidak membocorkan apakah email terdaftar atau tidak.
 */
export const login = async (input: LoginInput): Promise<AuthResult> => {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new AppError(401, 'Email atau password salah');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, 'Email atau password salah');
  }

  const token = signToken({ userId: user.id });

  // Kembalikan hanya data profil aman tanpa passwordHash
  const safeUser: SafeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };

  return { user: safeUser, token };
};

/**
 * Mengambil profil pengguna aktif berdasarkan userId hasil verifikasi JWT.
 */
export const getCurrentUser = async (userId: string): Promise<SafeUser> => {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError(401, 'Pengguna tidak ditemukan atau sesi tidak valid');
  }

  return user;
};
