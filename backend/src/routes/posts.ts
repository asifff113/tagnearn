import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireBusiness } from '../middleware/auth.js';
import { calculateDynamicEarnings, calculateEngagementRate } from '../lib/earnings.js';

const router = Router();

const COMMISSION_RATE = parseFloat(process.env.COMMISSION_RATE || '0.20');

// Submit a post for a campaign
router.post(
  '/',
  authenticate,
  [
    body('campaignId').isUUID(),
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('postUrl').isURL(),
    body('screenshotUrl').optional().isURL(),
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

      const { campaignId, platform, postUrl, screenshotUrl } = req.body;

      // Get user
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      // Check if user meets follower requirements
      if (user.followerCount < 2000) {
        return res.status(400).json({
          success: false,
          error: 'You need at least 2,000 followers to participate in campaigns',
        });
      }

      // Get campaign
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
      });

      if (!campaign) {
        return res.status(404).json({
          success: false,
          error: 'Campaign not found',
        });
      }

      // Check if campaign is active
      if (campaign.status !== 'ACTIVE') {
        return res.status(400).json({
          success: false,
          error: 'This campaign is not currently active',
        });
      }

      // Check if campaign has budget
      if (campaign.remainingBudget < campaign.paymentPerPost) {
        return res.status(400).json({
          success: false,
          error: 'This campaign has exhausted its budget',
        });
      }

      // Check if user already submitted for this campaign
      const existingPost = await prisma.post.findFirst({
        where: {
          campaignId,
          userId: req.user!.id,
        },
      });

      if (existingPost) {
        return res.status(400).json({
          success: false,
          error: 'You have already submitted a post for this campaign',
        });
      }

      // Check if platform is targeted
      if (!campaign.targetPlatforms.includes(platform)) {
        return res.status(400).json({
          success: false,
          error: 'This platform is not included in the campaign requirements',
        });
      }

      // Check follower requirements
      if (user.followerCount < campaign.minFollowers) {
        return res.status(400).json({
          success: false,
          error: `You need at least ${campaign.minFollowers} followers for this campaign`,
        });
      }

      if (campaign.maxFollowers && user.followerCount > campaign.maxFollowers) {
        return res.status(400).json({
          success: false,
          error: `This campaign targets users with maximum ${campaign.maxFollowers} followers`,
        });
      }

      // Create post
      const post = await prisma.post.create({
        data: {
          userId: req.user!.id,
          campaignId,
          platform,
          postUrl,
          screenshotUrl,
          status: 'PENDING',
        },
        include: {
          campaign: {
            select: {
              title: true,
              paymentPerPost: true,
            },
          },
        },
      });

      // Update campaign stats
      await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          totalPosts: { increment: 1 },
        },
      });

      res.status(201).json({
        success: true,
        data: post,
        message: 'Post submitted successfully! It will be reviewed shortly.',
      });
    } catch (error) {
      console.error('Submit post error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to submit post',
      });
    }
  }
);

// Get user's posts
router.get('/my-posts', authenticate, async (req: AuthRequest, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = { userId: req.user!.id };
    if (status) {
      where.status = status;
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        include: {
          campaign: {
            select: {
              title: true,
              paymentPerPost: true,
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
        take: Number(limit),
      }),
      prisma.post.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        posts,
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get posts',
    });
  }
});

// Get campaign posts (for business)
router.get('/campaign/:campaignId', authenticate, requireBusiness, async (req: AuthRequest, res) => {
  try {
    const campaignId = req.params.campaignId as string;
    const { status } = req.query;

    // Verify ownership
    const campaign = await prisma.campaign.findFirst({
      where: {
        id: campaignId,
        business: { userId: req.user!.id },
      },
    });

    if (!campaign) {
      return res.status(404).json({
        success: false,
        error: 'Campaign not found or access denied',
      });
    }

    const where: any = { campaignId };
    if (status) {
      where.status = status;
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
            followerCount: true,
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });

    res.json({
      success: true,
      data: posts,
    });
  } catch (error) {
    console.error('Get campaign posts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get posts',
    });
  }
});

// Approve/Reject post (admin or business owner)
router.put('/:id/review', authenticate, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;
    const { status, rejectionReason, likes = 0, comments = 0, shares = 0, views = 0 } = req.body;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be APPROVED or REJECTED',
      });
    }

    // Get post with campaign and user
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        campaign: {
          include: {
            business: true,
          },
        },
        user: {
          select: {
            followerCount: true,
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        error: 'Post not found',
      });
    }

    // Allow admins OR the business owner to review
    const isAdmin = req.user!.role === 'ADMIN';
    const isBusinessOwner = post.campaign.business.userId === req.user!.id;
    
    if (!isAdmin && !isBusinessOwner) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Only admins can review posts.',
      });
    }

    if (post.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        error: 'This post has already been reviewed',
      });
    }

    const engagementRate = calculateEngagementRate(
      { likes, comments, shares, views },
      post.user.followerCount
    );

    if (status === 'APPROVED') {
      // Calculate dynamic earnings based on followers and engagement
      const earningsBreakdown = calculateDynamicEarnings(
        post.user.followerCount,
        { likes, comments, shares, views },
        {
          ratePerThousandFollowers: post.campaign.ratePerThousandFollowers ?? 0.50,
          ratePerLike: post.campaign.ratePerLike ?? 0.001,
          ratePerComment: post.campaign.ratePerComment ?? 0.01,
          ratePerShare: post.campaign.ratePerShare ?? 0.02,
          ratePerView: post.campaign.ratePerView ?? 0.0001,
          minPaymentPerPost: post.campaign.minPaymentPerPost,
          maxPaymentPerPost: post.campaign.maxPaymentPerPost,
          paymentPerPost: post.campaign.paymentPerPost,
        }
      );
      
      // Use dynamic earnings (with 20% commission)
      const grossAmount = earningsBreakdown.finalEarnings;
      const commission = grossAmount * COMMISSION_RATE;
      const netEarnings = grossAmount - commission;

      // Update post
      await prisma.post.update({
        where: { id },
        data: {
          status: 'APPROVED',
          likes,
          comments,
          shares,
          views,
          engagementRate,
          earnings: netEarnings,
          verifiedAt: new Date(),
        },
      });

      // Create earning record
      await prisma.earning.create({
        data: {
          userId: post.userId,
          postId: id,
          amount: grossAmount,
          fee: commission,
          netAmount: netEarnings,
          type: 'POST_PAYMENT',
          status: 'PENDING',
          description: `Payment for post in campaign: ${post.campaign.title}`,
        },
      });

      // Update user's total earnings
      await prisma.user.update({
        where: { id: post.userId },
        data: {
          totalEarnings: { increment: netEarnings },
        },
      });

      // Update campaign budget and engagement
      await prisma.campaign.update({
        where: { id: post.campaignId },
        data: {
          remainingBudget: { decrement: grossAmount },
          totalEngagement: { increment: likes + comments + shares },
        },
      });

      // Update business total spent
      await prisma.business.update({
        where: { id: post.campaign.businessId },
        data: {
          totalSpent: { increment: grossAmount },
        },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId: post.userId,
          title: 'Post Approved! 🎉',
          message: `Your post for "${post.campaign.title}" has been approved. You earned $${netEarnings.toFixed(2)}!`,
          type: 'PAYMENT',
        },
      });
    } else {
      // Rejected
      await prisma.post.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectionReason: rejectionReason || 'Does not meet campaign requirements',
          reviewedAt: new Date(),
          reviewedBy: req.user!.id,
        },
      });

      await prisma.notification.create({
        data: {
          userId: post.userId,
          title: 'Post Review Update',
          message: `Your post for "${post.campaign.title}" was not approved. Reason: ${rejectionReason || 'Does not meet campaign requirements'}`,
          type: 'POST',
        },
      });
    }

    res.json({
      success: true,
      message: `Post ${status.toLowerCase()} successfully`,
    });
  } catch (error) {
    console.error('Review post error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to review post',
    });
  }
});

export default router;




