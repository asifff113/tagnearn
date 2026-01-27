import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get user profile
router.get('/profile', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        socialLinks: true,
        business: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: userWithoutPassword,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get profile',
    });
  }
});

// Update user profile
router.put(
  '/profile',
  authenticate,
  [
    body('name').optional().trim().isLength({ min: 2 }),
    body('bio').optional().trim(),
    body('avatar').optional().isURL(),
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

      const { name, bio, avatar } = req.body;

      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          ...(name && { name }),
          ...(bio !== undefined && { bio }),
          ...(avatar && { avatar }),
        },
        include: {
          socialLinks: true,
        },
      });

      const { password: _, ...userWithoutPassword } = user;

      res.json({
        success: true,
        data: userWithoutPassword,
        message: 'Profile updated successfully',
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update profile',
      });
    }
  }
);

// Add social link
router.post(
  '/social-links',
  authenticate,
  [
    body('platform').isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('url').isURL(),
    body('username').trim().isLength({ min: 1 }),
    body('followers').isInt({ min: 0 }),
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

      const { platform, url, username, followers } = req.body;

      // Check if this exact account (platform + username) already linked
      const existingLink = await prisma.socialLink.findFirst({
        where: {
          userId: req.user!.id,
          platform,
          username,
        },
      });

      if (existingLink) {
        return res.status(400).json({
          success: false,
          error: 'This account is already linked. You can add multiple accounts per platform with different usernames.',
        });
      }

      const socialLink = await prisma.socialLink.create({
        data: {
          userId: req.user!.id,
          platform,
          url,
          username,
          followers,
        },
      });

      // Update user's total follower count
      const totalFollowers = await prisma.socialLink.aggregate({
        where: { userId: req.user!.id },
        _sum: { followers: true },
      });

      await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          followerCount: totalFollowers._sum.followers || 0,
          isVerified: (totalFollowers._sum.followers || 0) >= 2000,
        },
      });

      res.status(201).json({
        success: true,
        data: socialLink,
        message: 'Social link added successfully',
      });
    } catch (error) {
      console.error('Add social link error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add social link',
      });
    }
  }
);

// Update social link
router.put(
  '/social-links/:id',
  authenticate,
  [
    body('platform').optional().isIn(['INSTAGRAM', 'FACEBOOK', 'TWITTER', 'TIKTOK', 'YOUTUBE']),
    body('url').optional().isURL(),
    body('username').optional().trim().isLength({ min: 1 }),
    body('followers').optional().isInt({ min: 0 }),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const { platform, url, username, followers } = req.body;

      // Check if social link exists and belongs to user
      const existingLink = await prisma.socialLink.findFirst({
        where: {
          id: id as string,
          userId: req.user!.id,
        },
      });

      if (!existingLink) {
        return res.status(404).json({
          success: false,
          error: 'Social link not found',
        });
      }

      const socialLink = await prisma.socialLink.update({
        where: { id: id as string },
        data: {
          ...(platform && { platform }),
          ...(url && { url }),
          ...(username && { username }),
          ...(followers !== undefined && { followers }),
        },
      });

      // Update user's total follower count
      const totalFollowers = await prisma.socialLink.aggregate({
        where: { userId: req.user!.id },
        _sum: { followers: true },
      });

      await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          followerCount: totalFollowers._sum.followers || 0,
          isVerified: (totalFollowers._sum.followers || 0) >= 2000,
        },
      });

      res.json({
        success: true,
        data: socialLink,
        message: 'Social link updated successfully',
      });
    } catch (error) {
      console.error('Update social link error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update social link',
      });
    }
  }
);

// Delete social link
router.delete('/social-links/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if social link exists and belongs to user
    const existingLink = await prisma.socialLink.findFirst({
      where: {
        id: id as string,
        userId: req.user!.id,
      },
    });

    if (!existingLink) {
      return res.status(404).json({
        success: false,
        error: 'Social link not found',
      });
    }

    await prisma.socialLink.delete({
      where: { id: id as string },
    });

    // Update user's total follower count
    const totalFollowers = await prisma.socialLink.aggregate({
      where: { userId: req.user!.id },
      _sum: { followers: true },
    });

    await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        followerCount: totalFollowers._sum.followers || 0,
        isVerified: (totalFollowers._sum.followers || 0) >= 2000,
      },
    });

    res.json({
      success: true,
      message: 'Social link deleted successfully',
    });
  } catch (error) {
    console.error('Delete social link error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete social link',
    });
  }
});

// Get user by username (public profile)
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        bio: true,
        followerCount: true,
        isVerified: true,
        createdAt: true,
        socialLinks: {
          select: {
            platform: true,
            username: true,
            followers: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user',
    });
  }
});

export default router;




