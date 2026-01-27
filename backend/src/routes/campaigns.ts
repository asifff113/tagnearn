import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireBusiness } from '../middleware/auth.js';

const router = Router();

// Get all active campaigns (for users to browse)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10, platform, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {
      status: 'ACTIVE',
      endDate: { gte: new Date() },
      remainingBudget: { gt: 0 },
    };

    if (platform) {
      where.targetPlatforms = { has: platform as string };
    }

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        include: {
          business: {
            select: {
              companyName: true,
              logo: true,
              industry: true,
            },
          },
          _count: {
            select: { posts: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),
      prisma.campaign.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        campaigns,
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get campaigns',
    });
  }
});

// Get campaigns the user has joined (participated in)
router.get('/joined', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Find all campaigns where the user has submitted a post or has a participation
    const participations = await prisma.campaignParticipation.findMany({
      where: { userId: req.user!.id },
      include: {
        campaign: {
          include: {
            business: {
              select: {
                id: true,
                companyName: true,
                logo: true,
              },
            },
          },
        },
      },
    });

    // Also find campaigns where user has posts but might not have participation record
    const postsWithCampaigns = await prisma.post.findMany({
      where: { userId: req.user!.id },
      select: {
        campaign: {
          include: {
            business: {
              select: {
                id: true,
                companyName: true,
                logo: true,
              },
            },
          },
        },
      },
      distinct: ['campaignId'],
    });

    // Merge and deduplicate
    const campaignMap = new Map();
    
    participations.forEach((p) => {
      if (p.campaign) {
        campaignMap.set(p.campaign.id, {
          ...p.campaign,
          business: p.campaign.business ? { name: p.campaign.business.companyName, ...p.campaign.business } : null,
        });
      }
    });

    postsWithCampaigns.forEach((p) => {
      if (p.campaign && !campaignMap.has(p.campaign.id)) {
        campaignMap.set(p.campaign.id, {
          ...p.campaign,
          business: p.campaign.business ? { name: p.campaign.business.companyName, ...p.campaign.business } : null,
        });
      }
    });

    const campaigns = Array.from(campaignMap.values());

    res.json({
      success: true,
      data: campaigns,
    });
  } catch (error) {
    console.error('Get joined campaigns error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get joined campaigns',
    });
  }
});

// Get campaign by ID
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        business: {
          select: {
            companyName: true,
            logo: true,
            industry: true,
            description: true,
            website: true,
          },
        },
        _count: {
          select: { posts: true },
        },
      },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        error: 'Campaign not found',
      });
    }

    // Check if user has already participated
    const existingPost = await prisma.post.findFirst({
      where: {
        campaignId: id,
        userId: req.user!.id,
      },
    });

    res.json({
      success: true,
      data: {
        ...campaign,
        hasParticipated: !!existingPost,
        userPost: existingPost,
      },
    });
  } catch (error) {
    console.error('Get campaign error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get campaign',
    });
  }
});

// Create campaign (business only)
router.post(
  '/',
  authenticate,
  requireBusiness,
  [
    body('title').trim().isLength({ min: 5, max: 100 }),
    body('description').trim().isLength({ min: 20 }),
    body('requirements').trim().isLength({ min: 10 }),
    body('hashtags').isArray({ min: 1 }),
    body('targetPlatforms').isArray({ min: 1 }),
    body('budget').isFloat({ min: 100 }),
    body('paymentPerPost').isFloat({ min: 1 }),
    body('minFollowers').optional().isInt({ min: 2000 }),
    body('maxFollowers').optional().isInt({ min: 2000 }),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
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

      // Get business
      const business = await prisma.business.findUnique({
        where: { userId: req.user!.id },
      });

      if (!business) {
        return res.status(400).json({
          success: false,
          error: 'Business profile not found. Please create a business profile first.',
        });
      }

      const {
        title,
        description,
        requirements,
        hashtags,
        targetPlatforms,
        budget,
        paymentPerPost,
        minFollowers = 2000,
        maxFollowers,
        startDate,
        endDate,
        imageUrl,
      } = req.body;

      const campaign = await prisma.campaign.create({
        data: {
          businessId: business.id,
          userId: req.user!.id,
          title,
          description,
          requirements,
          hashtags,
          targetPlatforms,
          budget,
          remainingBudget: budget,
          paymentPerPost,
          minFollowers,
          maxFollowers,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          imageUrl,
          status: 'ACTIVE',
        },
      });

      res.status(201).json({
        success: true,
        data: campaign,
        message: 'Campaign created successfully',
      });
    } catch (error) {
      console.error('Create campaign error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create campaign',
      });
    }
  }
);

// Update campaign (business only)
router.put('/:id', authenticate, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;

    // Verify ownership
    const campaign = await prisma.campaign.findFirst({
      where: {
        id,
        business: { userId: req.user!.id },
      },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        error: 'Campaign not found or access denied',
      });
    }

    const updatedCampaign = await prisma.campaign.update({
      where: { id },
      data: req.body,
    });

    res.json({
      success: true,
      data: updatedCampaign,
      message: 'Campaign updated successfully',
    });
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update campaign',
    });
  }
});

// Get business campaigns
router.get('/business/my-campaigns', authenticate, requireBusiness, async (req: AuthRequest, res) => {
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

    const campaigns = await prisma.campaign.findMany({
      where: { businessId: business.id },
      include: {
        _count: {
          select: { posts: true },
        },
        posts: {
          select: {
            status: true,
            likes: true,
            comments: true,
            shares: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: campaigns,
    });
  } catch (error) {
    console.error('Get business campaigns error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get campaigns',
    });
  }
});

// Join a campaign (creator)
router.post('/:id/join', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if campaign exists and is active
    const campaign = await prisma.campaign.findUnique({
      where: { id: id as string },
      include: {
        _count: {
          select: { participations: true },
        },
      },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        error: 'Campaign not found',
      });
    }

    if (campaign.status !== 'ACTIVE') {
      return res.status(400).json({
        success: false,
        error: 'This campaign is not accepting new participants',
      });
    }

    // Check if campaign has ended
    if (new Date(campaign.endDate) < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'This campaign has ended',
      });
    }

    // Check if user has already joined
    const existingParticipation = await prisma.campaignParticipation.findFirst({
      where: {
        campaignId: id as string,
        userId,
      },
    });

    if (existingParticipation) {
      return res.status(400).json({
        success: false,
        error: 'You have already joined this campaign',
      });
    }

    // Check user's follower count
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (user && campaign.minFollowers && user.followerCount < campaign.minFollowers) {
      return res.status(400).json({
        success: false,
        error: `You need at least ${campaign.minFollowers.toLocaleString()} followers to join this campaign`,
      });
    }

    // Create participation
    const participation = await prisma.campaignParticipation.create({
      data: {
        campaignId: id as string,
        userId,
        status: 'ACTIVE',
      },
    });

    res.json({
      success: true,
      data: participation,
      message: 'Successfully joined the campaign! Now post on social media and submit your post.',
    });
  } catch (error) {
    console.error('Join campaign error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to join campaign',
    });
  }
});

// Check participation status
router.get('/:id/participation', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const participation = await prisma.campaignParticipation.findFirst({
      where: {
        campaignId: id as string,
        userId,
      },
    });

    res.json({
      success: true,
      data: participation,
    });
  } catch (error) {
    console.error('Check participation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check participation',
    });
  }
});

export default router;




