import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireBusiness } from '../middleware/auth.js';

const router = Router();

// Create business profile
router.post(
  '/profile',
  authenticate,
  [
    body('companyName').trim().isLength({ min: 2 }),
    body('industry').trim().isLength({ min: 2 }),
    body('description').optional().trim(),
    body('website').optional().isURL(),
    body('logo').optional().isURL(),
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

      // Check if user already has a business
      const existingBusiness = await prisma.business.findUnique({
        where: { userId: req.user!.id },
      });

      if (existingBusiness) {
        return res.status(400).json({
          success: false,
          error: 'You already have a business profile',
        });
      }

      const { companyName, industry, description, website, logo } = req.body;

      // Update user role to BUSINESS
      await prisma.user.update({
        where: { id: req.user!.id },
        data: { role: 'BUSINESS' },
      });

      const business = await prisma.business.create({
        data: {
          userId: req.user!.id,
          companyName,
          industry,
          description,
          website,
          logo,
        },
      });

      res.status(201).json({
        success: true,
        data: business,
        message: 'Business profile created successfully',
      });
    } catch (error) {
      console.error('Create business error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create business profile',
      });
    }
  }
);

// Get business profile
router.get('/profile', authenticate, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const business = await prisma.business.findUnique({
      where: { userId: req.user!.id },
      include: {
        campaigns: {
          select: {
            id: true,
            title: true,
            status: true,
            budget: true,
            remainingBudget: true,
            totalPosts: true,
            totalEngagement: true,
          },
        },
      },
    });

    if (!business) {
      return res.status(404).json({
        success: false,
        error: 'Business profile not found',
      });
    }

    res.json({
      success: true,
      data: business,
    });
  } catch (error) {
    console.error('Get business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get business profile',
    });
  }
});

// Update business profile
router.put('/profile', authenticate, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const { companyName, industry, description, website, logo } = req.body;

    const business = await prisma.business.update({
      where: { userId: req.user!.id },
      data: {
        ...(companyName && { companyName }),
        ...(industry && { industry }),
        ...(description !== undefined && { description }),
        ...(website !== undefined && { website }),
        ...(logo !== undefined && { logo }),
      },
    });

    res.json({
      success: true,
      data: business,
      message: 'Business profile updated successfully',
    });
  } catch (error) {
    console.error('Update business error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update business profile',
    });
  }
});

// Get business stats
router.get('/stats', authenticate, requireBusiness, async (req: AuthRequest, res) => {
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
      totalReach,
      activeCampaigns,
      postStats,
    ] = await Promise.all([
      prisma.campaign.aggregate({
        where: { businessId: business.id },
        _sum: {
          budget: true,
          totalEngagement: true,
          totalPosts: true,
        },
        _count: true,
      }),
      prisma.post.aggregate({
        where: {
          campaign: { businessId: business.id },
          status: { in: ['APPROVED', 'PAID'] },
        },
        _sum: { views: true },
      }),
      prisma.campaign.count({
        where: {
          businessId: business.id,
          status: 'ACTIVE',
        },
      }),
      prisma.post.groupBy({
        by: ['status'],
        where: {
          campaign: { businessId: business.id },
        },
        _count: true,
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalSpent: business.totalSpent,
        totalCampaigns: campaignStats._count,
        activeCampaigns,
        totalPosts: campaignStats._sum.totalPosts || 0,
        totalEngagement: campaignStats._sum.totalEngagement || 0,
        totalReach: totalReach._sum.views || 0,
        postsByStatus: postStats,
        averageCPC: business.totalSpent > 0 && (campaignStats._sum.totalEngagement || 0) > 0
          ? business.totalSpent / (campaignStats._sum.totalEngagement || 1)
          : 0,
      },
    });
  } catch (error) {
    console.error('Get business stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get stats',
    });
  }
});

export default router;




