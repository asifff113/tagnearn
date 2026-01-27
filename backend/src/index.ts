import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import campaignRoutes from './routes/campaigns.js';
import postRoutes from './routes/posts.js';
import earningRoutes from './routes/earnings.js';
import businessRoutes from './routes/business.js';
import dashboardRoutes from './routes/dashboard.js';
// New feature routes
import kycRoutes from './routes/kyc.js';
import messagesRoutes from './routes/messages.js';
import ratingsRoutes from './routes/ratings.js';
import walletRoutes from './routes/wallet.js';
import offersRoutes from './routes/offers.js';
import contractsRoutes from './routes/contracts.js';
import disputesRoutes from './routes/disputes.js';
import referralsRoutes from './routes/referrals.js';
import supportRoutes from './routes/support.js';
import analyticsRoutes from './routes/analytics.js';
import adminRoutes from './routes/admin.js';
// AI routes
import aiRoutes from './routes/ai.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: [
    'http://localhost:3000', 
    'http://localhost:3001', 
    'http://localhost:3002',
    'https://tagnearn-frontend.vercel.app',
    process.env.FRONTEND_URL || '',
  ].filter(Boolean),
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Tag&Earn API is running!', version: '2.0.0' });
});

// API Routes - Core
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/earnings', earningRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/dashboard', dashboardRoutes);

// API Routes - New Features
app.use('/api/kyc', kycRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/offers', offersRoutes);
app.use('/api/contracts', contractsRoutes);
app.use('/api/disputes', disputesRoutes);
app.use('/api/referrals', referralsRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// AI Routes
app.use('/api/ai', aiRoutes);

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

const server = app.listen(PORT, () => {
  console.log(`🚀 Tag&Earn API server running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Keep the process running
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
