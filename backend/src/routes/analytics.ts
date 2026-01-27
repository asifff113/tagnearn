import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get dashboard analytics for creators
router.get('/creator/dashboard', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const period = (req.query.period as string) || '30d';

    // Calculate date range
    const daysMap: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[period] || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      user,
      totalCampaigns,
      activeCampaigns,
      pendingOffers,
      recentEarnings,
      totalPosts,
      recentPosts,
      badges,
      rating,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          totalEarnings: true,
          availableBalance: true,
          pendingBalance: true,
          creatorLevel: true,
          levelPoints: true,
          completionRate: true,
          currentStreak: true,
        },
      }),
      prisma.contract.count({
        where: { creatorId: userId, status: 'COMPLETED' },
      }),
      prisma.contract.count({
        where: { creatorId: userId, status: 'ACTIVE' },
      }),
      prisma.offer.count({
        where: { creatorId: userId, status: 'PENDING' },
      }),
      prisma.walletTransaction.aggregate({
        where: {
          userId,
          type: 'CREDIT',
          createdAt: { gte: startDate },
        },
        _sum: { amount: true },
      }),
      prisma.post.count({ where: { userId } }),
      prisma.post.findMany({
        where: { userId, submittedAt: { gte: startDate } },
        include: { campaign: { select: { title: true } } },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
      prisma.userBadge.count({ where: { userId } }),
      prisma.rating.aggregate({
        where: { toUserId: userId },
        _avg: { score: true },
        _count: true,
      }),
    ]);

    // Calculate earnings trend (last 7 days)
    const earningsTrend = await prisma.walletTransaction.groupBy({
      by: ['createdAt'],
      where: {
        userId,
        type: 'CREDIT',
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
      _sum: { amount: true },
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalEarnings: user?.totalEarnings || 0,
          availableBalance: user?.availableBalance || 0,
          pendingBalance: user?.pendingBalance || 0,
          periodEarnings: recentEarnings._sum.amount || 0,
          creatorLevel: user?.creatorLevel,
          levelPoints: user?.levelPoints || 0,
          completionRate: user?.completionRate || 0,
          currentStreak: user?.currentStreak || 0,
        },
        campaigns: {
          total: totalCampaigns,
          active: activeCampaigns,
          pendingOffers,
        },
        content: {
          totalPosts,
          recentPosts,
        },
        reputation: {
          rating: rating._avg?.score || 0,
          totalRatings: rating._count,
          badges,
        },
        earningsTrend,
      },
    });
  } catch (error) {
    console.error('Creator dashboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to load dashboard' });
  }
});

// Get dashboard analytics for brands
router.get('/brand/dashboard', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const period = (req.query.period as string) || '30d';

    const daysMap: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[period] || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      totalCampaigns,
      activeCampaigns,
      totalSpent,
      periodSpent,
      totalReach,
      totalEngagement,
      activeContracts,
      pendingContent,
      topCreators,
    ] = await Promise.all([
      prisma.campaign.count({ where: { userId } }),
      prisma.campaign.count({ where: { userId, status: 'ACTIVE' } }),
      prisma.contract.aggregate({
        where: { brandId: userId, status: 'COMPLETED' },
        _sum: { agreedRate: true },
      }),
      prisma.contract.aggregate({
        where: {
          brandId: userId,
          status: 'COMPLETED',
          completedAt: { gte: startDate },
        },
        _sum: { agreedRate: true },
      }),
      prisma.post.aggregate({
        where: {
          campaign: { userId },
          status: 'VERIFIED',
        },
        _sum: { impressions: true, reach: true },
      }),
      prisma.post.aggregate({
        where: {
          campaign: { userId },
          status: 'VERIFIED',
        },
        _sum: { likes: true, comments: true, shares: true },
      }),
      prisma.contract.count({
        where: { brandId: userId, status: 'ACTIVE' },
      }),
      prisma.post.count({
        where: {
          campaign: { userId },
          status: 'PENDING_REVIEW',
        },
      }),
      prisma.contract.groupBy({
        by: ['creatorId'],
        where: { brandId: userId, status: 'COMPLETED' },
        _count: true,
        _sum: { agreedRate: true },
        orderBy: { _count: { creatorId: 'desc' } },
        take: 5,
      }),
    ]);

    // Get creator details
    const creatorIds = topCreators.map(c => c.creatorId);
    const creators = await prisma.user.findMany({
      where: { id: { in: creatorIds } },
      select: { id: true, name: true, username: true, profileImage: true },
    });

    const topCreatorsWithDetails = topCreators.map(c => ({
      ...c,
      creator: creators.find(u => u.id === c.creatorId),
    }));

    // Campaign performance
    const campaignPerformance = await prisma.campaign.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            contracts: { where: { status: 'COMPLETED' } },
            posts: { where: { status: 'VERIFIED' } },
          },
        },
        posts: {
          where: { status: 'VERIFIED' },
          select: { likes: true, comments: true, shares: true, reach: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalCampaigns,
          activeCampaigns,
          totalSpent: totalSpent._sum.agreedRate || 0,
          periodSpent: periodSpent._sum.agreedRate || 0,
          activeContracts,
          pendingContent,
        },
        reach: {
          totalImpressions: totalReach._sum.impressions || 0,
          totalReach: totalReach._sum.reach || 0,
          totalEngagement: (totalEngagement._sum.likes || 0) +
            (totalEngagement._sum.comments || 0) +
            (totalEngagement._sum.shares || 0),
        },
        topCreators: topCreatorsWithDetails,
        campaignPerformance: campaignPerformance.map(c => ({
          id: c.id,
          title: c.title,
          status: c.status,
          completedContracts: c._count.contracts,
          verifiedPosts: c._count.posts,
          totalEngagement: c.posts.reduce((sum, p) => sum + (p.likes || 0) + (p.comments || 0) + (p.shares || 0), 0),
          totalReach: c.posts.reduce((sum, p) => sum + (p.reach || 0), 0),
        })),
      },
    });
  } catch (error) {
    console.error('Brand dashboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to load dashboard' });
  }
});

// Admin: Platform analytics
router.get('/admin/platform', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const period = (req.query.period as string) || '30d';

    const daysMap: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[period] || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      totalUsers,
      newUsers,
      totalCreators,
      totalBrands,
      totalCampaigns,
      activeCampaigns,
      totalContracts,
      completedContracts,
      totalVolume,
      periodVolume,
      platformRevenue,
      pendingWithdrawals,
      openDisputes,
      openTickets,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: startDate } } }),
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.user.count({ where: { role: 'BUSINESS' } }),
      prisma.campaign.count(),
      prisma.campaign.count({ where: { status: 'ACTIVE' } }),
      prisma.contract.count(),
      prisma.contract.count({ where: { status: 'COMPLETED' } }),
      prisma.contract.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { agreedRate: true },
      }),
      prisma.contract.aggregate({
        where: { status: 'COMPLETED', completedAt: { gte: startDate } },
        _sum: { agreedRate: true },
      }),
      prisma.contract.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { agreedRate: true },
      }),
      prisma.withdrawal.aggregate({
        where: { status: 'PENDING' },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.dispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);

    // User growth trend
    const userGrowth = await prisma.user.groupBy({
      by: ['createdAt'],
      where: { createdAt: { gte: startDate } },
      _count: true,
    });

    // Revenue trend
    const revenueTrend = await prisma.contract.groupBy({
      by: ['completedAt'],
      where: {
        status: 'COMPLETED',
        completedAt: { gte: startDate },
      },
      _sum: { agreedRate: true },
    });

    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          new: newUsers,
          creators: totalCreators,
          brands: totalBrands,
        },
        campaigns: {
          total: totalCampaigns,
          active: activeCampaigns,
        },
        contracts: {
          total: totalContracts,
          completed: completedContracts,
          completionRate: totalContracts > 0 ? ((completedContracts / totalContracts) * 100).toFixed(1) : 0,
        },
        financials: {
          totalVolume: totalVolume._sum.agreedRate || 0,
          periodVolume: periodVolume._sum.agreedRate || 0,
          platformRevenue: (platformRevenue._sum.agreedRate || 0) * 0.2, // 20% commission
          pendingWithdrawals: pendingWithdrawals._sum.amount || 0,
          pendingWithdrawalCount: pendingWithdrawals._count,
        },
        support: {
          openDisputes,
          openTickets,
        },
        trends: {
          userGrowth,
          revenueTrend,
        },
      },
    });
  } catch (error) {
    console.error('Platform analytics error:', error);
    res.status(500).json({ success: false, error: 'Failed to load analytics' });
  }
});

// Track analytics event
router.post('/event', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { event, properties, sessionId } = req.body;

    await prisma.analyticsEvent.create({
      data: {
        userId,
        event,
        properties: properties || {},
        sessionId,
        platform: req.headers['user-agent'],
      },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Track event error:', error);
    res.status(500).json({ success: false, error: 'Failed to track event' });
  }
});

export default router;




