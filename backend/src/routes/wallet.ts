import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Get wallet balance
router.get('/balance', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        totalEarnings: true,
        availableBalance: true,
        pendingBalance: true,
      },
    });

    res.json({
      success: true,
      data: {
        totalEarnings: user?.totalEarnings || 0,
        availableBalance: user?.availableBalance || 0,
        pendingBalance: user?.pendingBalance || 0,
      },
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({ success: false, error: 'Failed to get balance' });
  }
});

// Get wallet transactions
router.get('/transactions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const type = req.query.type as string;

    const whereClause: any = { userId };
    if (type) {
      whereClause.type = type;
    }

    const [transactions, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.walletTransaction.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, error: 'Failed to get transactions' });
  }
});

// Request withdrawal
router.post(
  '/withdraw',
  authenticate,
  [
    body('amount').isFloat({ min: 100 }), // Minimum 100 BDT
    body('paymentMethod').isIn(['BKASH', 'NAGAD', 'BANK_TRANSFER', 'PAYPAL']),
    body('accountDetails').isString().isLength({ min: 5 }),
    body('accountName').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const { amount, paymentMethod, accountDetails, accountName } = req.body;

      // Check KYC status
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { kycStatus: true, availableBalance: true },
      });

      if (user?.kycStatus !== 'APPROVED') {
        return res.status(400).json({
          success: false,
          error: 'Please complete KYC verification before withdrawing',
        });
      }

      if (!user?.availableBalance || user.availableBalance < amount) {
        return res.status(400).json({
          success: false,
          error: 'Insufficient balance',
        });
      }

      // Calculate fee (2% fee, minimum 10 BDT)
      const fee = Math.max(amount * 0.02, 10);
      const netAmount = amount - fee;

      // Create withdrawal request and update balance atomically
      const [withdrawal] = await prisma.$transaction([
        prisma.withdrawal.create({
          data: {
            userId,
            amount,
            fee,
            netAmount,
            paymentMethod,
            accountDetails,
            accountName,
            status: 'PENDING',
          },
        }),
        prisma.user.update({
          where: { id: userId },
          data: {
            availableBalance: { decrement: amount },
            pendingBalance: { increment: amount },
          },
        }),
        prisma.walletTransaction.create({
          data: {
            userId,
            amount: -amount,
            balanceBefore: user.availableBalance,
            balanceAfter: user.availableBalance - amount,
            type: 'DEBIT',
            reference: uuidv4(),
            referenceType: 'WITHDRAWAL',
            description: `Withdrawal request - ${paymentMethod}`,
          },
        }),
      ]);

      res.status(201).json({
        success: true,
        data: withdrawal,
        message: 'Withdrawal request submitted successfully',
      });
    } catch (error) {
      console.error('Withdrawal error:', error);
      res.status(500).json({ success: false, error: 'Failed to process withdrawal' });
    }
  }
);

// Cancel withdrawal request
router.post('/withdraw/:id/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const id = req.params.id as string;

    const withdrawal = await prisma.withdrawal.findFirst({
      where: { id, userId, status: 'PENDING' },
    });

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        error: 'Withdrawal request not found or cannot be cancelled',
      });
    }

    await prisma.$transaction([
      prisma.withdrawal.update({
        where: { id },
        data: { status: 'CANCELLED' },
      }),
      prisma.user.update({
        where: { id: userId },
        data: {
          availableBalance: { increment: withdrawal.amount },
          pendingBalance: { decrement: withdrawal.amount },
        },
      }),
    ]);

    res.json({ success: true, message: 'Withdrawal cancelled' });
  } catch (error) {
    console.error('Cancel withdrawal error:', error);
    res.status(500).json({ success: false, error: 'Failed to cancel withdrawal' });
  }
});

// Admin: Process withdrawal
router.post(
  '/withdraw/:id/process',
  authenticate,
  requireRole('ADMIN'),
  [
    body('status').isIn(['PROCESSING', 'COMPLETED', 'FAILED']),
    body('transactionId').optional().isString(),
    body('failureReason').optional().isString(),
    body('receiptUrl').optional().isURL(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { status, transactionId, failureReason, receiptUrl } = req.body;

      const withdrawal = await prisma.withdrawal.findUnique({
        where: { id },
        include: { user: true },
      });

      if (!withdrawal) {
        return res.status(404).json({ success: false, error: 'Withdrawal not found' });
      }

      const updateData: any = {
        status,
        processedBy: req.user!.id,
      };

      if (status === 'COMPLETED') {
        updateData.processedAt = new Date();
        updateData.transactionId = transactionId;
        updateData.receiptUrl = receiptUrl;
      } else if (status === 'FAILED') {
        updateData.failureReason = failureReason;
      }

      await prisma.$transaction(async (tx) => {
        await tx.withdrawal.update({
          where: { id },
          data: updateData,
        });

        if (status === 'COMPLETED') {
          await tx.user.update({
            where: { id: withdrawal.userId },
            data: {
              pendingBalance: { decrement: withdrawal.amount },
            },
          });
        } else if (status === 'FAILED') {
          // Refund the amount
          await tx.user.update({
            where: { id: withdrawal.userId },
            data: {
              availableBalance: { increment: withdrawal.amount },
              pendingBalance: { decrement: withdrawal.amount },
            },
          });
        }

        // Create notification
        await tx.notification.create({
          data: {
            userId: withdrawal.userId,
            title: status === 'COMPLETED' ? 'Withdrawal Completed' : 'Withdrawal Update',
            message: status === 'COMPLETED'
              ? `Your withdrawal of ৳${withdrawal.netAmount} has been processed successfully.`
              : status === 'FAILED'
                ? `Your withdrawal request failed: ${failureReason}`
                : 'Your withdrawal is being processed.',
            type: 'PAYOUT_PROCESSED',
          },
        });
      });

      res.json({ success: true, message: `Withdrawal ${status.toLowerCase()}` });
    } catch (error) {
      console.error('Process withdrawal error:', error);
      res.status(500).json({ success: false, error: 'Failed to process withdrawal' });
    }
  }
);

// Admin: Get all pending withdrawals
router.get(
  '/admin/withdrawals',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      const status = req.query.status as string;

      const whereClause: any = {};
      if (status) {
        whereClause.status = status;
      }

      const [withdrawals, total, stats] = await Promise.all([
        prisma.withdrawal.findMany({
          where: whereClause,
          include: {
            user: {
              select: { id: true, name: true, email: true, username: true },
            },
          },
          orderBy: { requestedAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.withdrawal.count({ where: whereClause }),
        prisma.withdrawal.groupBy({
          by: ['status'],
          _sum: { amount: true },
          _count: true,
        }),
      ]);

      res.json({
        success: true,
        data: {
          withdrawals,
          stats: stats.reduce((acc, s) => {
            acc[s.status] = { count: s._count, total: s._sum.amount || 0 };
            return acc;
          }, {} as any),
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    } catch (error) {
      console.error('Get withdrawals error:', error);
      res.status(500).json({ success: false, error: 'Failed to get withdrawals' });
    }
  }
);

export default router;




