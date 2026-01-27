import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Admin: Get all users
router.get('/users', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const role = req.query.role as string;
    const search = req.query.search as string;
    const kycStatus = req.query.kycStatus as string;

    const whereClause: any = {};
    if (role) whereClause.role = role;
    if (kycStatus) whereClause.kycStatus = kycStatus;
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          role: true,
          kycStatus: true,
          isActive: true,
          creatorLevel: true,
          totalEarnings: true,
          followerCount: true,
          createdAt: true,
          lastLogin: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.user.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, error: 'Failed to get users' });
  }
});

// Admin: Get single user details
router.get('/users/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        kycDocuments: true,
        _count: {
          select: {
            posts: true,
            campaigns: true,
            creatorContracts: true,
            brandContracts: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Remove sensitive data
    const { password, ...userData } = user as any;

    res.json({ success: true, data: userData });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ success: false, error: 'Failed to get user' });
  }
});

// Admin: Update user status
router.patch(
  '/users/:id/status',
  authenticate,
  requireRole('ADMIN'),
  [body('isActive').isBoolean()],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { isActive, reason } = req.body;

      await prisma.$transaction([
        prisma.user.update({
          where: { id },
          data: { isActive },
        }),
        prisma.auditLog.create({
          data: {
            userId: req.user!.id,
            action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
            entityType: 'User',
            entityId: id,
            newValue: { reason },
          },
        }),
      ]);

      res.json({ success: true, message: `User ${isActive ? 'activated' : 'deactivated'}` });
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ success: false, error: 'Failed to update user status' });
    }
  }
);

// Admin: Get feature flags
router.get('/feature-flags', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const flags = await prisma.featureFlag.findMany({
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: flags });
  } catch (error) {
    console.error('Get feature flags error:', error);
    res.status(500).json({ success: false, error: 'Failed to get feature flags' });
  }
});

// Admin: Create feature flag
router.post(
  '/feature-flags',
  authenticate,
  requireRole('ADMIN'),
  [
    body('name').isString().isLength({ min: 3 }),
    body('description').optional().isString(),
    body('isEnabled').isBoolean(),
    body('rolloutPercentage').optional().isInt({ min: 0, max: 100 }),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, description, isEnabled, rolloutPercentage, enabledForRoles } = req.body;

      const flag = await prisma.featureFlag.create({
        data: {
          name,
          description,
          isEnabled,
          rolloutPercentage: rolloutPercentage || 100,
          enabledForRoles: enabledForRoles || [],
        },
      });

      res.status(201).json({ success: true, data: flag });
    } catch (error) {
      console.error('Create feature flag error:', error);
      res.status(500).json({ success: false, error: 'Failed to create feature flag' });
    }
  }
);

// Admin: Update feature flag
router.patch(
  '/feature-flags/:id',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { isEnabled, rolloutPercentage, enabledForRoles } = req.body;

      const flag = await prisma.featureFlag.update({
        where: { id },
        data: {
          ...(isEnabled !== undefined && { isEnabled }),
          ...(rolloutPercentage !== undefined && { rolloutPercentage }),
          ...(enabledForRoles && { enabledForRoles }),
        },
      });

      // Log change
      await prisma.auditLog.create({
        data: {
          userId: req.user!.id,
          action: 'FEATURE_FLAG_UPDATED',
          entityType: 'FeatureFlag',
          entityId: id,
          newValue: { isEnabled, rolloutPercentage },
        },
      });

      res.json({ success: true, data: flag });
    } catch (error) {
      console.error('Update feature flag error:', error);
      res.status(500).json({ success: false, error: 'Failed to update feature flag' });
    }
  }
);

// Admin: Get audit logs
router.get('/audit-logs', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;
    const action = req.query.action as string;
    const entityType = req.query.entityType as string;
    const userId = req.query.userId as string;

    const whereClause: any = {};
    if (action) whereClause.action = action;
    if (entityType) whereClause.entityType = entityType;
    if (userId) whereClause.userId = userId;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: whereClause,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ success: false, error: 'Failed to get audit logs' });
  }
});

// Admin: Platform settings
router.get('/settings', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    // These would typically be stored in a settings table
    const settings = {
      platformCommission: 20, // percentage
      minWithdrawal: 100, // BDT
      withdrawalFee: 2, // percentage
      minWithdrawalFee: 10, // BDT
      referrerReward: 100, // BDT
      refereeReward: 50, // BDT
      maxFileUploadSize: 10, // MB
      supportedPlatforms: ['INSTAGRAM', 'FACEBOOK', 'TIKTOK', 'YOUTUBE'],
      kycRequired: true,
      minFollowers: 2000,
    };

    res.json({ success: true, data: settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, error: 'Failed to get settings' });
  }
});

// Admin: Campaign templates
router.get('/templates', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const templates = await prisma.campaignTemplate.findMany({
      where: { isActive: true },
      orderBy: { useCount: 'desc' },
    });

    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ success: false, error: 'Failed to get templates' });
  }
});

// Admin: Create campaign template
router.post(
  '/templates',
  authenticate,
  requireRole('ADMIN'),
  [
    body('name').isString().isLength({ min: 3 }),
    body('description').isString(),
    body('category').isString(),
    body('defaultBudget').optional().isFloat({ min: 0 }),
    body('suggestedRate').optional().isFloat({ min: 0 }),
    body('defaultDeliverables').optional().isArray(),
    body('defaultRequirements').optional().isString(),
    body('campaignType').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const {
        name, description, category, defaultBudget,
        suggestedRate, defaultDeliverables, defaultRequirements, campaignType,
      } = req.body;

      const template = await prisma.campaignTemplate.create({
        data: {
          name,
          description,
          category,
          campaignType: campaignType || 'CUSTOM',
          requirements: defaultRequirements || 'Standard requirements apply.',
          defaultBudget,
          suggestedRate,
          defaultDeliverables: defaultDeliverables || [],
          defaultRequirements,
          isActive: true,
        },
      });

      res.status(201).json({ success: true, data: template });
    } catch (error) {
      console.error('Create template error:', error);
      res.status(500).json({ success: false, error: 'Failed to create template' });
    }
  }
);

// Admin: Daily stats update (would typically be a cron job)
router.post('/update-stats', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      newUsers,
      activeUsers,
      newCampaigns,
      completedContracts,
      totalVolume,
      totalWithdrawals,
    ] = await Promise.all([
      prisma.user.count({ where: { createdAt: { gte: today } } }),
      prisma.user.count({ where: { lastLogin: { gte: today } } }),
      prisma.campaign.count({ where: { createdAt: { gte: today } } }),
      prisma.contract.count({
        where: { status: 'COMPLETED', completedAt: { gte: today } },
      }),
      prisma.contract.aggregate({
        where: { status: 'COMPLETED', completedAt: { gte: today } },
        _sum: { agreedRate: true },
      }),
      prisma.withdrawal.aggregate({
        where: { status: 'COMPLETED', processedAt: { gte: today } },
        _sum: { amount: true },
      }),
    ]);

    await prisma.dailyStats.upsert({
      where: { date: today },
      update: {
        newUsers,
        activeUsers,
        newCampaigns,
        completedContracts,
        totalVolume: totalVolume._sum.agreedRate || 0,
        totalWithdrawals: totalWithdrawals._sum.amount || 0,
        platformRevenue: (totalVolume._sum.agreedRate || 0) * 0.2,
      },
      create: {
        date: today,
        newUsers,
        activeUsers,
        newCampaigns,
        completedContracts,
        totalVolume: totalVolume._sum.agreedRate || 0,
        totalWithdrawals: totalWithdrawals._sum.amount || 0,
        platformRevenue: (totalVolume._sum.agreedRate || 0) * 0.2,
      },
    });

    res.json({ success: true, message: 'Stats updated' });
  } catch (error) {
    console.error('Update stats error:', error);
    res.status(500).json({ success: false, error: 'Failed to update stats' });
  }
});

// Admin: Get all pending posts for review
router.get('/posts/pending', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const status = (req.query.status as string) || 'PENDING';

    const whereClause: any = {};
    if (status !== 'ALL') {
      whereClause.status = status;
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
              followerCount: true,
              instagramHandle: true,
            },
          },
          campaign: {
            select: {
              id: true,
              title: true,
              paymentPerPost: true,
              hashtags: true,
              business: {
                select: {
                  companyName: true,
                  logo: true,
                },
              },
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.post.count({ where: whereClause }),
    ]);

    // Also get counts by status
    const statusCounts = await prisma.post.groupBy({
      by: ['status'],
      _count: true,
    });

    res.json({
      success: true,
      data: {
        posts,
        statusCounts: statusCounts.reduce((acc, s) => {
          acc[s.status] = s._count;
          return acc;
        }, {} as Record<string, number>),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get pending posts error:', error);
    res.status(500).json({ success: false, error: 'Failed to get posts' });
  }
});

// Admin: Get dashboard stats
router.get('/dashboard', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const [
      totalUsers,
      totalBusinesses,
      totalCampaigns,
      activeCampaigns,
      pendingPosts,
      totalEarnings,
      pendingWithdrawals,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.business.count(),
      prisma.campaign.count(),
      prisma.campaign.count({ where: { status: 'ACTIVE' } }),
      prisma.post.count({ where: { status: 'PENDING' } }),
      prisma.earning.aggregate({ _sum: { netAmount: true } }),
      prisma.withdrawal.count({ where: { status: 'PENDING' } }),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalBusinesses,
        totalCampaigns,
        activeCampaigns,
        pendingPosts,
        totalEarnings: totalEarnings._sum.netAmount || 0,
        pendingWithdrawals,
      },
    });
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({ success: false, error: 'Failed to get dashboard' });
  }
});

export default router;




