/**
 * AI Routes - AI-powered features for Tag&Earn
 */

import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import prisma from '../lib/prisma.js';
import {
  generateCaption,
  suggestHashtags,
  matchCampaigns,
  analyzeContent,
  predictEngagement,
  detectFraud,
  chatWithAI,
} from '../lib/ai.js';

const router = Router();

// ==================== CAPTION GENERATOR ====================

router.post(
  '/generate-caption',
  authenticate,
  [
    body('campaignId').isUUID(),
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('tone').optional().isIn(['casual', 'professional', 'fun', 'inspirational']),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { campaignId, platform, tone, includeEmojis } = req.body;

      // Get campaign details
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: { business: true },
      });

      if (!campaign) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }

      const result = await generateCaption({
        campaignTitle: campaign.title,
        campaignDescription: campaign.description,
        brandName: campaign.business.companyName,
        platform,
        tone: tone || 'casual',
        includeEmojis: includeEmojis !== false,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Caption generation error:', error);
      res.status(500).json({ success: false, error: 'Failed to generate caption' });
    }
  }
);

// ==================== HASHTAG SUGGESTER ====================

router.post(
  '/suggest-hashtags',
  authenticate,
  [
    body('campaignId').isUUID(),
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { campaignId, platform } = req.body;

      // Get campaign details
      const campaign = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: { business: true },
      });

      if (!campaign) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }

      const result = await suggestHashtags({
        campaignTitle: campaign.title,
        campaignDescription: campaign.description,
        platform,
        niche: campaign.targetNiches?.[0] || campaign.business.industry || 'general',
        requiredHashtags: campaign.hashtags,
      });

      res.json({
        success: true,
        data: {
          ...result,
          required: campaign.hashtags, // Always include required hashtags
        },
      });
    } catch (error) {
      console.error('Hashtag suggestion error:', error);
      res.status(500).json({ success: false, error: 'Failed to suggest hashtags' });
    }
  }
);

// ==================== CAMPAIGN MATCHER ====================

router.get('/match-campaigns', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    // Get user profile with social links
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { socialLinks: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Get active campaigns
    const campaigns = await prisma.campaign.findMany({
      where: {
        status: 'ACTIVE',
        endDate: { gt: new Date() },
        minFollowers: { lte: user.followerCount },
      },
      include: { business: true },
      take: 20,
    });

    if (campaigns.length === 0) {
      return res.json({
        success: true,
        data: { matches: [], message: 'No active campaigns found' },
      });
    }

    // Calculate average engagement rate from posts
    const userPosts = await prisma.post.findMany({
      where: { userId: user.id, status: 'APPROVED' },
      select: { engagementRate: true },
      take: 10,
    });

    const avgEngagementRate =
      userPosts.length > 0
        ? userPosts.reduce((sum, p) => sum + p.engagementRate, 0) / userPosts.length
        : 3.0; // Default assumption

    const result = await matchCampaigns({
      creatorNiches: ['lifestyle'], // User can have multiple niches via social links
      creatorPlatforms: user.socialLinks.map((l) => l.platform),
      followerCount: user.followerCount,
      engagementRate: avgEngagementRate,
      campaigns: campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        targetNiches: c.targetNiches,
        targetPlatforms: c.targetPlatforms,
        minFollowers: c.minFollowers,
        paymentPerPost: c.paymentPerPost,
      })),
    });

    // Enrich matches with full campaign data
    const enrichedMatches = result.matches.map((match) => {
      const campaign = campaigns.find((c) => c.id === match.campaignId);
      return {
        ...match,
        campaign,
      };
    });

    res.json({
      success: true,
      data: {
        matches: enrichedMatches,
        totalCampaigns: campaigns.length,
      },
    });
  } catch (error) {
    console.error('Campaign matching error:', error);
    res.status(500).json({ success: false, error: 'Failed to match campaigns' });
  }
});

// ==================== CONTENT ANALYZER ====================

router.post(
  '/analyze-content',
  authenticate,
  [body('postId').isUUID()],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { postId } = req.body;

      // Get post with campaign
      const post = await prisma.post.findUnique({
        where: { id: postId },
        include: {
          campaign: {
            include: { business: true },
          },
        },
      });

      if (!post) {
        return res.status(404).json({ success: false, error: 'Post not found' });
      }

      const result = await analyzeContent({
        postUrl: post.postUrl,
        caption: post.caption || '',
        campaignRequirements: post.campaign.requirements,
        requiredHashtags: post.campaign.hashtags,
        brandName: post.campaign.business.companyName,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Content analysis error:', error);
      res.status(500).json({ success: false, error: 'Failed to analyze content' });
    }
  }
);

// ==================== ENGAGEMENT PREDICTOR ====================

router.post(
  '/predict-engagement',
  authenticate,
  [
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('caption').isString().isLength({ min: 1 }),
    body('hashtags').isArray(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { platform, caption, hashtags, postType = 'POST' } = req.body;

      // Get user profile
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }

      // Calculate historical engagement
      const userPosts = await prisma.post.findMany({
        where: { userId: user.id, status: 'APPROVED' },
        select: { engagementRate: true },
        take: 20,
      });

      const historicalEngagementRate =
        userPosts.length > 0
          ? userPosts.reduce((sum, p) => sum + p.engagementRate, 0) / userPosts.length
          : 3.0;

      const result = await predictEngagement({
        platform,
        followerCount: user.followerCount,
        historicalEngagementRate,
        postType,
        caption,
        hashtags,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Engagement prediction error:', error);
      res.status(500).json({ success: false, error: 'Failed to predict engagement' });
    }
  }
);

// ==================== FRAUD DETECTOR ====================

router.post(
  '/check-fraud',
  authenticate,
  [body('userId').isUUID()],
  async (req: AuthRequest, res: Response) => {
    try {
      // Only admins can check fraud
      if (req.user!.role !== 'ADMIN') {
        return res.status(403).json({ success: false, error: 'Admin access required' });
      }

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { userId } = req.body;

      // Get user profile with posts
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          posts: {
            where: { status: 'APPROVED' },
            select: { likes: true, comments: true },
            take: 20,
          },
          socialLinks: true,
        },
      });

      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }

      // Calculate averages
      const avgLikes = user.posts.length > 0
        ? user.posts.reduce((sum, p) => sum + p.likes, 0) / user.posts.length
        : 0;
      const avgComments = user.posts.length > 0
        ? user.posts.reduce((sum, p) => sum + p.comments, 0) / user.posts.length
        : 0;

      // Calculate engagement rate
      const engagementRate = user.followerCount > 0
        ? ((avgLikes + avgComments) / user.followerCount) * 100
        : 0;

      // Account age in days
      const accountAge = Math.floor(
        (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );

      const result = await detectFraud({
        followerCount: user.followerCount,
        followingCount: 0, // We don't track this, use 0
        avgLikes,
        avgComments,
        postCount: user.posts.length,
        accountAge,
        engagementRate,
      });

      res.json({
        success: true,
        data: {
          ...result,
          user: {
            id: user.id,
            name: user.name,
            followerCount: user.followerCount,
            totalPosts: user.posts.length,
            accountAge,
          },
        },
      });
    } catch (error) {
      console.error('Fraud check error:', error);
      res.status(500).json({ success: false, error: 'Failed to check for fraud' });
    }
  }
);

// ==================== AI CHAT ASSISTANT ====================

router.post(
  '/chat',
  authenticate,
  [body('message').isString().isLength({ min: 1, max: 1000 })],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { message } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
      });

      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }

      const response = await chatWithAI(message, {
        role: user.role.toLowerCase() as 'creator' | 'business' | 'admin',
        userName: user.name,
      });

      res.json({
        success: true,
        data: {
          message: response,
        },
      });
    } catch (error) {
      console.error('AI chat error:', error);
      res.status(500).json({ success: false, error: 'Failed to get AI response' });
    }
  }
);

// ==================== QUICK CAPTION (No campaign required) ====================

router.post(
  '/quick-caption',
  authenticate,
  [
    body('product').isString().isLength({ min: 1 }),
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('tone').optional().isIn(['casual', 'professional', 'fun', 'inspirational']),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { product, brand, platform, tone } = req.body;

      const result = await generateCaption({
        campaignTitle: product,
        campaignDescription: `Promoting ${product}`,
        brandName: brand || 'the brand',
        platform,
        tone: tone || 'casual',
        includeEmojis: true,
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Quick caption error:', error);
      res.status(500).json({ success: false, error: 'Failed to generate caption' });
    }
  }
);

export default router;
