import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get ratings for a user
router.get('/user/:userId', async (req, res: Response) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const [ratings, total, stats] = await Promise.all([
      prisma.rating.findMany({
        where: { toUserId: userId, isPublic: true },
        include: {
          fromUser: {
            select: { id: true, name: true, username: true, avatar: true, role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.rating.count({ where: { toUserId: userId, isPublic: true } }),
      prisma.rating.aggregate({
        where: { toUserId: userId },
        _avg: {
          score: true,
          communication: true,
          quality: true,
          timeliness: true,
          professionalism: true,
        },
        _count: true,
      }),
    ]);

    res.json({
      success: true,
      data: {
        ratings,
        stats: {
          averageScore: stats._avg.score || 0,
          totalRatings: stats._count,
          breakdown: {
            communication: stats._avg.communication || 0,
            quality: stats._avg.quality || 0,
            timeliness: stats._avg.timeliness || 0,
            professionalism: stats._avg.professionalism || 0,
          },
        },
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get ratings error:', error);
    res.status(500).json({ success: false, error: 'Failed to get ratings' });
  }
});

// Submit a rating
router.post(
  '/',
  authenticate,
  [
    body('toUserId').isUUID(),
    body('score').isInt({ min: 1, max: 5 }),
    body('review').optional().isString().isLength({ max: 1000 }),
    body('communication').optional().isInt({ min: 1, max: 5 }),
    body('quality').optional().isInt({ min: 1, max: 5 }),
    body('timeliness').optional().isInt({ min: 1, max: 5 }),
    body('professionalism').optional().isInt({ min: 1, max: 5 }),
    body('campaignId').optional().isUUID(),
    body('postId').optional().isUUID(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const fromUserId = req.user!.id;
      const { toUserId, score, review, communication, quality, timeliness, professionalism, campaignId, postId } = req.body;

      // Can't rate yourself
      if (fromUserId === toUserId) {
        return res.status(400).json({ success: false, error: 'Cannot rate yourself' });
      }

      // Check if already rated for this campaign
      if (campaignId) {
        const existingRating = await prisma.rating.findUnique({
          where: {
            fromUserId_toUserId_campaignId: { fromUserId, toUserId, campaignId },
          },
        });

        if (existingRating) {
          return res.status(400).json({
            success: false,
            error: 'You have already rated this user for this campaign',
          });
        }
      }

      const rating = await prisma.rating.create({
        data: {
          fromUserId,
          toUserId,
          campaignId,
          postId,
          score,
          review,
          communication,
          quality,
          timeliness,
          professionalism,
        },
        include: {
          fromUser: {
            select: { id: true, name: true, username: true, avatar: true },
          },
        },
      });

      // Update user's average rating
      const avgRating = await prisma.rating.aggregate({
        where: { toUserId },
        _avg: { score: true },
        _count: true,
      });

      // Check if the user is a business
      const toUser = await prisma.user.findUnique({
        where: { id: toUserId },
        include: { business: true },
      });

      if (toUser?.business) {
        await prisma.business.update({
          where: { id: toUser.business.id },
          data: {
            avgRating: avgRating._avg.score || 0,
            totalRatings: avgRating._count,
          },
        });
      }

      // Create notification
      await prisma.notification.create({
        data: {
          userId: toUserId,
          title: 'New Rating',
          message: `${req.user!.name || 'Someone'} gave you a ${score}-star rating`,
          type: 'SYSTEM',
        },
      });

      res.status(201).json({ success: true, data: rating });
    } catch (error) {
      console.error('Submit rating error:', error);
      res.status(500).json({ success: false, error: 'Failed to submit rating' });
    }
  }
);

// Get user badges
router.get('/badges/:userId', async (req, res: Response) => {
  try {
    const { userId } = req.params;

    const badges = await prisma.userBadge.findMany({
      where: { userId },
      orderBy: { earnedAt: 'desc' },
    });

    res.json({ success: true, data: badges });
  } catch (error) {
    console.error('Get badges error:', error);
    res.status(500).json({ success: false, error: 'Failed to get badges' });
  }
});

// Award badge (admin only)
router.post(
  '/badges/award',
  authenticate,
  requireRole('ADMIN'),
  [
    body('userId').isUUID(),
    body('badge').isIn([
      'RISING_STAR', 'VERIFIED_PARTNER', 'ELITE_INFLUENCER', 'TOP_PERFORMER',
      'CONSISTENT_CREATOR', 'EARLY_ADOPTER', 'REFERRAL_CHAMPION', 'PERFECT_RATING',
      'STREAK_MASTER', 'CAMPAIGN_CHAMPION',
    ]),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { userId, badge, expiresAt } = req.body;

      const userBadge = await prisma.userBadge.create({
        data: {
          userId,
          badge,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
        },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId,
          title: '🏆 New Badge Earned!',
          message: `Congratulations! You've earned the ${badge.replace(/_/g, ' ')} badge!`,
          type: 'BADGE_EARNED',
        },
      });

      res.status(201).json({ success: true, data: userBadge });
    } catch (error: any) {
      if (error.code === 'P2002') {
        return res.status(400).json({
          success: false,
          error: 'User already has this badge',
        });
      }
      console.error('Award badge error:', error);
      res.status(500).json({ success: false, error: 'Failed to award badge' });
    }
  }
);

// Get creator leaderboard
router.get('/leaderboard', async (req, res: Response) => {
  try {
    const period = req.query.period as string || 'weekly';
    const limit = parseInt(req.query.limit as string) || 10;

    let dateFilter: Date;
    const now = new Date();

    switch (period) {
      case 'daily':
        dateFilter = new Date(now.setDate(now.getDate() - 1));
        break;
      case 'weekly':
        dateFilter = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'monthly':
        dateFilter = new Date(now.setMonth(now.getMonth() - 1));
        break;
      default:
        dateFilter = new Date(now.setDate(now.getDate() - 7));
    }

    // Get top creators by earnings in period
    const leaderboard = await prisma.user.findMany({
      where: {
        role: 'USER',
        earnings: {
          some: {
            createdAt: { gte: dateFilter },
            status: 'PROCESSED',
          },
        },
      },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        creatorLevel: true,
        isVerified: true,
        _count: {
          select: {
            posts: { where: { submittedAt: { gte: dateFilter }, status: 'APPROVED' } },
          },
        },
        earnings: {
          where: {
            createdAt: { gte: dateFilter },
            status: 'PROCESSED',
          },
          select: { amount: true },
        },
      },
      take: limit,
    });

    const formattedLeaderboard = leaderboard
      .map((user) => ({
        id: user.id,
        name: user.name,
        username: user.username,
        avatar: user.avatar,
        level: user.creatorLevel,
        isVerified: user.isVerified,
        postsCount: user._count.posts,
        totalEarnings: user.earnings.reduce((sum, e) => sum + e.amount, 0),
      }))
      .sort((a, b) => b.totalEarnings - a.totalEarnings)
      .map((user, index) => ({ ...user, rank: index + 1 }));

    res.json({ success: true, data: formattedLeaderboard });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to get leaderboard' });
  }
});

export default router;




