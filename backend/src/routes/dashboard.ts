import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get user dashboard stats
router.get('/user', authenticate, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;

    const [
      user,
      postStats,
      earningStats,
      activeCampaigns,
      recentPosts,
      recentEarnings,
      monthlyEarnings,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          username: true,
          avatar: true,
          followerCount: true,
          isVerified: true,
          totalEarnings: true,
        },
      }),
      prisma.post.groupBy({
        by: ['status'],
        where: { userId },
        _count: true,
      }),
      prisma.earning.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.campaign.count({
        where: {
          status: 'ACTIVE',
          posts: { some: { userId } },
        },
      }),
      prisma.post.findMany({
        where: { userId },
        include: {
          campaign: {
            select: {
              title: true,
              business: {
                select: { companyName: true, logo: true },
              },
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
      prisma.earning.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.earning.aggregate({
        where: {
          userId,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
          type: 'POST_PAYMENT',
        },
        _sum: { amount: true },
      }),
    ]);

    const totalPosts = postStats.reduce((acc, stat) => acc + stat._count, 0);
    const approvedPosts = postStats.find(s => s.status === 'APPROVED')?._count || 0;
    const pendingPosts = postStats.find(s => s.status === 'PENDING')?._count || 0;

    // Calculate pending earnings (approved posts not yet paid out)
    const pendingEarnings = await prisma.earning.aggregate({
      where: {
        userId,
        status: 'PENDING',
        type: 'POST_PAYMENT',
      },
      _sum: { amount: true },
    });

    res.json({
      success: true,
      data: {
        user,
        stats: {
          totalEarnings: user?.totalEarnings || 0,
          pendingEarnings: pendingEarnings._sum.amount || 0,
          thisMonthEarnings: monthlyEarnings._sum.amount || 0,
          totalPosts,
          approvedPosts,
          pendingPosts,
          activeCampaigns,
          averageEngagement: 0, // Calculate based on posts
        },
        recentPosts,
        recentEarnings,
      },
    });
  } catch (error) {
    console.error('Get user dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get dashboard data',
    });
  }
});

// Get business dashboard stats
router.get('/business', authenticate, async (req: AuthRequest, res) => {
  try {
    const business = await prisma.business.findUnique({
      where: { userId: req.user!.id },
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        error: 'Business not found',
      });
    }

    const [
      campaignStats,
      postStats,
      recentCampaigns,
      pendingPosts,
      topPerformingPosts,
    ] = await Promise.all([
      prisma.campaign.aggregate({
        where: { businessId: business.id },
        _sum: {
          budget: true,
          remainingBudget: true,
          totalEngagement: true,
          totalPosts: true,
        },
        _count: true,
      }),
      prisma.post.groupBy({
        by: ['status'],
        where: {
          campaign: { businessId: business.id },
        },
        _count: true,
        _sum: {
          likes: true,
          comments: true,
          shares: true,
          views: true,
        },
      }),
      prisma.campaign.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          _count: { select: { posts: true } },
        },
      }),
      prisma.post.findMany({
        where: {
          campaign: { businessId: business.id },
          status: 'PENDING',
        },
        include: {
          user: {
            select: { name: true, username: true, avatar: true, followerCount: true },
          },
          campaign: {
            select: { title: true },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: 10,
      }),
      prisma.post.findMany({
        where: {
          campaign: { businessId: business.id },
          status: { in: ['APPROVED', 'PAID'] },
        },
        orderBy: { engagementRate: 'desc' },
        take: 5,
        include: {
          user: {
            select: { name: true, username: true, avatar: true },
          },
          campaign: {
            select: { title: true },
          },
        },
      }),
    ]);

    const activeCampaigns = await prisma.campaign.count({
      where: {
        businessId: business.id,
        status: 'ACTIVE',
      },
    });

    res.json({
      success: true,
      data: {
        business: {
          companyName: business.companyName,
          logo: business.logo,
          subscriptionTier: business.subscriptionTier,
        },
        stats: {
          totalSpent: business.totalSpent,
          totalCampaigns: campaignStats._count,
          activeCampaigns,
          totalPosts: campaignStats._sum.totalPosts || 0,
          totalEngagement: campaignStats._sum.totalEngagement || 0,
          budgetRemaining: campaignStats._sum.remainingBudget || 0,
          postsByStatus: postStats,
        },
        recentCampaigns,
        pendingPosts,
        topPerformingPosts,
      },
    });
  } catch (error) {
    console.error('Get business dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get dashboard data',
    });
  }
});

// Get notifications
router.get('/notifications', authenticate, async (req: AuthRequest, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const unreadCount = await prisma.notification.count({
      where: {
        userId: req.user!.id,
        isRead: false,
      },
    });

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
      },
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get notifications',
    });
  }
});

// Mark notification as read
router.put('/notifications/:id/read', authenticate, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;

    await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    res.json({
      success: true,
      message: 'Notification marked as read',
    });
  } catch (error) {
    console.error('Mark notification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update notification',
    });
  }
});

// Mark all notifications as read
router.put('/notifications/read-all', authenticate, async (req: AuthRequest, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });

    res.json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    console.error('Mark all notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update notifications',
    });
  }
});

export default router;




