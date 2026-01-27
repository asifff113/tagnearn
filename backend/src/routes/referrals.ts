import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

const REFERRER_REWARD = 100; // 100 BDT for referrer
const REFERRED_REWARD = 50;  // 50 BDT for new user

// Get user's referral info
router.get('/my-referrals', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true },
    });

    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
      include: {
        referred: {
          select: { id: true, name: true, profileImage: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const stats = {
      totalReferrals: referrals.length,
      pendingRewards: referrals.filter(r => r.status === 'PENDING').length,
      completedReferrals: referrals.filter(r => r.status === 'COMPLETED').length,
      totalEarned: referrals.filter(r => r.status === 'REWARDED').reduce((sum, r) => sum + (r.rewardAmount || 0), 0),
    };

    res.json({
      success: true,
      data: {
        referralCode: user?.referralCode,
        referralLink: `${process.env.FRONTEND_URL}/register?ref=${user?.referralCode}`,
        referrals,
        stats,
      },
    });
  } catch (error) {
    console.error('Get referrals error:', error);
    res.status(500).json({ success: false, error: 'Failed to get referrals' });
  }
});

// Apply referral code (during/after registration)
router.post(
  '/apply',
  authenticate,
  [body('referralCode').isString().isLength({ min: 6, max: 20 })],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const { referralCode } = req.body;

      // Check if user already has a referrer
      const existingReferral = await prisma.referral.findFirst({
        where: { referredId: userId },
      });

      if (existingReferral) {
        return res.status(400).json({
          success: false,
          error: 'You already have a referral applied',
        });
      }

      // Find referrer
      const referrer = await prisma.user.findFirst({
        where: { referralCode, id: { not: userId } },
      });

      if (!referrer) {
        return res.status(404).json({
          success: false,
          error: 'Invalid referral code',
        });
      }

      // Create referral record
      const referral = await prisma.referral.create({
        data: {
          referrerId: referrer.id,
          referredId: userId,
          type: 'CREATOR',
          status: 'PENDING',
          rewardAmount: REFERRER_REWARD,
        },
      });

      // Update referred user's referredBy field
      await prisma.user.update({
        where: { id: userId },
        data: { referredBy: referrer.id },
      });

      res.json({
        success: true,
        message: 'Referral code applied! Complete your first campaign to unlock rewards.',
        data: referral,
      });
    } catch (error) {
      console.error('Apply referral error:', error);
      res.status(500).json({ success: false, error: 'Failed to apply referral code' });
    }
  }
);

// Mark referral as completed (internal - called when user completes first campaign)
export async function completeReferral(userId: string): Promise<void> {
  try {
    const referral = await prisma.referral.findFirst({
      where: { referredId: userId, status: 'PENDING' },
    });

    if (!referral) return;

    await prisma.$transaction([
      // Update referral status
      prisma.referral.update({
        where: { id: referral.id },
        data: {
          status: 'REWARDED',
          rewardedAt: new Date(),
        },
      }),

      // Credit referrer
      prisma.user.update({
        where: { id: referral.referrerId },
        data: {
          availableBalance: { increment: REFERRER_REWARD },
          totalEarnings: { increment: REFERRER_REWARD },
        },
      }),

      // Credit referred user
      prisma.user.update({
        where: { id: referral.referredId },
        data: {
          availableBalance: { increment: REFERRED_REWARD },
          totalEarnings: { increment: REFERRED_REWARD },
        },
      }),

      // Create wallet transactions
      prisma.walletTransaction.create({
        data: {
          userId: referral.referrerId,
          amount: REFERRER_REWARD,
          balanceBefore: 0,
          balanceAfter: REFERRER_REWARD,
          type: 'CREDIT',
          reference: referral.id,
          referenceType: 'REFERRAL_BONUS',
          description: 'Referral bonus',
        },
      }),

      prisma.walletTransaction.create({
        data: {
          userId: referral.referredId,
          amount: REFERRED_REWARD,
          balanceBefore: 0,
          balanceAfter: REFERRED_REWARD,
          type: 'CREDIT',
          reference: referral.id,
          referenceType: 'REFERRAL_BONUS',
          description: 'Welcome bonus (referral)',
        },
      }),

      // Notify both users
      prisma.notification.createMany({
        data: [
          {
            userId: referral.referrerId,
            title: 'Referral Bonus!',
            message: `Your referral completed their first campaign! You earned ৳${REFERRER_REWARD}`,
            type: 'PAYOUT_PROCESSED',
          },
          {
            userId: referral.referredId,
            title: 'Welcome Bonus!',
            message: `You earned ৳${REFERRED_REWARD} for completing your first campaign!`,
            type: 'PAYOUT_PROCESSED',
          },
        ],
      }),
    ]);
  } catch (error) {
    console.error('Complete referral error:', error);
  }
}

// Generate referral code for user
router.post('/generate-code', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true, username: true },
    });

    if (user?.referralCode) {
      return res.json({
        success: true,
        data: { referralCode: user.referralCode },
        message: 'You already have a referral code',
      });
    }

    // Generate unique code based on username
    const code = `${user?.username?.toUpperCase().slice(0, 4)}${Date.now().toString(36).toUpperCase().slice(-4)}`;

    await prisma.user.update({
      where: { id: userId },
      data: { referralCode: code },
    });

    res.json({
      success: true,
      data: { referralCode: code },
      message: 'Referral code generated successfully',
    });
  } catch (error) {
    console.error('Generate referral code error:', error);
    res.status(500).json({ success: false, error: 'Failed to generate referral code' });
  }
});

// Get referral stats (admin)
router.get('/admin/stats', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const [totalReferrals, completedReferrals, totalPaid] = await Promise.all([
      prisma.referral.count(),
      prisma.referral.count({ where: { status: 'REWARDED' } }),
      prisma.referral.aggregate({
        where: { status: 'REWARDED' },
        _sum: { rewardAmount: true },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalReferrals,
        completedReferrals,
        pendingReferrals: totalReferrals - completedReferrals,
        totalPaid: totalPaid._sum?.rewardAmount || 0,
      },
    });
  } catch (error) {
    console.error('Get referral stats error:', error);
    res.status(500).json({ success: false, error: 'Failed to get referral stats' });
  }
});

export default router;




