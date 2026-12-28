import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { AppError } from './utils/appError';

const app = express();

// Konfigurasi environment dasar
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware keamanan HTTP headers (Helmet)
app.use(helmet());

// Middleware CORS dengan credentials: true agar HTTP-Only Cookie dapat dikirim lintas origin
app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

// Parser body JSON dan cookie dari request klien
app.use(express.json());
app.use(cookieParser());

// Endpoint pemeriksaan kesehatan server (health check)
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server berjalan normal',
  });
});

// Daftarkan seluruh rute API utama di bawah prefix /api
app.use('/api', routes);

// Penanganan rute yang tidak terdaftar (404 Not Found)
app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, 'Endpoint tidak ditemukan'));
});

// Middleware penanganan error terpusat (wajib berada di urutan paling akhir)
app.use(errorMiddleware);

// Jalankan server hanya ketika file ini dieksekusi langsung (memudahkan pengujian Supertest)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server backend berjalan di http://localhost:${PORT}`);
  });
}

export default app;
