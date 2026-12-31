import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './config/swagger';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { AppError } from './utils/appError';

export const app = express();

const PORT = Number(process.env.PORT) || 5000;
// Mendukung lebih dari satu origin (pisahkan dengan koma) dan membersihkan trailing slash
const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

// Wajib diaktifkan di balik reverse proxy (Vercel/Render) agar express-rate-limit membaca IP klien asli
app.set('trust proxy', 1);

app.use(helmet());
// credentials: true wajib agar HTTP-Only Cookie JWT bisa dikirim lintas origin
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin.replace(/\/$/, ''))) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, 'Origin tidak diizinkan oleh kebijakan CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'Server berjalan normal' });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/api', routes);

app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, 'Endpoint tidak ditemukan'));
});

app.use(errorMiddleware);

// Jangan jalankan listen saat diimpor oleh Supertest atau Vercel Serverless
if (process.env.NODE_ENV !== 'test' && require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server backend berjalan di http://localhost:${PORT}`);
  });
}

export default app;
