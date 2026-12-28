import { Router } from 'express';
import * as authController from './controllers/auth.controller';
import { authMiddleware } from './middlewares/auth.middleware';
import { authRateLimiter } from './middlewares/rateLimit.middleware';

const router = Router();

// Endpoint Autentikasi (dipasang di bawah prefix /api)
router.post('/auth/register', authRateLimiter, authController.register);
router.post('/auth/login', authRateLimiter, authController.login);
router.post('/auth/logout', authMiddleware, authController.logout);
router.get('/auth/me', authMiddleware, authController.me);

export default router;
