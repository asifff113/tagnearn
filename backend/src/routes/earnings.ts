import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get user earnings
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = { userId: req.user!.id };
    if (type) where.type = type;
    if (status) where.status = status;

    const [earnings, total] = await Promise.all([
      prisma.earning.findMany({
        where,
        include: {
          post: {
            select: {
              platform: true,
              postUrl: true,
              campaign: {
                select: {
                  title: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),
      prisma.earning.count({ where }),
    ]);

    // Get summary
    const summary = await prisma.earning.groupBy({
      by: ['status'],
      where: { userId: req.user!.id },
      _sum: { amount: true },
    });

    const totalEarnings = summary.reduce((acc, item) => acc + (item._sum.amount || 0), 0);
    const pendingEarnings = summary.find(s => s.status === 'PENDING')?._sum.amount || 0;
    const processedEarnings = summary.find(s => s.status === 'PROCESSED')?._sum.amount || 0;

    res.json({
      success: true,
      data: {
        earnings,
        summary: {
          totalEarnings,
          pendingEarnings,
          processedEarnings,
        },
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get earnings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get earnings',
    });
  }
});

// Request withdrawal
router.post(
  '/withdraw',
  authenticate,
  [
    body('amount').isFloat({ min: 10 }),
    body('paymentMethod').isIn(['BKASH', 'NAGAD', 'BANK_TRANSFER', 'PAYPAL']),
    body('accountDetails').trim().isLength({ min: 5 }),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array(),
        });
      }

      const { amount, paymentMethod, accountDetails } = req.body;

      // Get available balance
      const pendingEarnings = await prisma.earning.aggregate({
        where: {
          userId: req.user!.id,
          status: 'PENDING',
          type: { not: 'WITHDRAWAL' },
        },
        _sum: { amount: true },
      });

      const availableBalance = pendingEarnings._sum.amount || 0;

      if (amount > availableBalance) {
        return res.status(400).json({
          success: false,
          error: `Insufficient balance. Available: $${availableBalance.toFixed(2)}`,
        });
      }

      // Create withdrawal request
      const withdrawalFee = amount * 0.01; // 1% withdrawal fee
      const netAmount = amount - withdrawalFee;
      
      const withdrawal = await prisma.withdrawal.create({
        data: {
          userId: req.user!.id,
          amount,
          fee: withdrawalFee,
          netAmount,
          paymentMethod,
          accountDetails,
          status: 'PENDING',
        },
      });

      // Create earning record for withdrawal
      await prisma.earning.create({
        data: {
          userId: req.user!.id,
          amount: -amount,
          fee: 0,
          netAmount: -amount,
          type: 'WITHDRAWAL',
          status: 'PENDING',
          description: `Withdrawal request via ${paymentMethod}`,
        },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId: req.user!.id,
          title: 'Withdrawal Requested',
          message: `Your withdrawal request of $${amount.toFixed(2)} via ${paymentMethod} is being processed.`,
          type: 'PAYMENT',
        },
      });

      res.status(201).json({
        success: true,
        data: withdrawal,
        message: 'Withdrawal request submitted successfully',
      });
    } catch (error) {
      console.error('Withdrawal error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process withdrawal',
      });
    }
  }
);

// Get withdrawals
router.get('/withdrawals', authenticate, async (req: AuthRequest, res) => {
  try {
    const withdrawals = await prisma.withdrawal.findMany({
      where: { userId: req.user!.id },
      orderBy: { requestedAt: 'desc' },
    });

    res.json({
      success: true,
      data: withdrawals,
    });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get withdrawals',
    });
  }
});

export default router;




