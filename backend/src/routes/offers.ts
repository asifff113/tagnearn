import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get offers received (for creators)
router.get('/received', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status as string;

    const whereClause: any = { creatorId: userId };
    if (status) {
      whereClause.status = status;
    }

    const [offers, total] = await Promise.all([
      prisma.offer.findMany({
        where: whereClause,
        include: {
          campaign: {
            include: {
              user: {
                select: { id: true, name: true, company: true, profileImage: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.offer.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        offers,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get received offers error:', error);
    res.status(500).json({ success: false, error: 'Failed to get offers' });
  }
});

// Get offers sent (for brands)
router.get('/sent', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status as string;
    const campaignId = req.query.campaignId as string;

    const whereClause: any = { brandId: userId };
    if (status) whereClause.status = status;
    if (campaignId) whereClause.campaignId = campaignId;

    const [offers, total] = await Promise.all([
      prisma.offer.findMany({
        where: whereClause,
        include: {
          creator: {
            select: {
              id: true, name: true, username: true, profileImage: true,
              followerCount: true, instagramHandle: true,
            },
          },
          campaign: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.offer.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        offers,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get sent offers error:', error);
    res.status(500).json({ success: false, error: 'Failed to get offers' });
  }
});

// Create offer (brand to creator)
router.post(
  '/',
  authenticate,
  requireRole('BUSINESS'),
  [
    body('campaignId').isString(),
    body('creatorId').isString(),
    body('offeredRate').isFloat({ min: 0 }),
    body('message').optional().isString(),
    body('deliverables').optional().isArray(),
    body('expiresAt').optional().isISO8601(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const brandId = req.user!.id;
      const { campaignId, creatorId, offeredRate, message, deliverables, expiresAt } = req.body;

      // Verify campaign belongs to brand
      const campaign = await prisma.campaign.findFirst({
        where: { id: campaignId, userId: brandId },
      });

      if (!campaign) {
        return res.status(404).json({ success: false, error: 'Campaign not found' });
      }

      // Check if offer already exists
      const existingOffer = await prisma.offer.findFirst({
        where: { campaignId, creatorId, brandId, status: { in: ['PENDING', 'ACCEPTED'] } },
      });

      if (existingOffer) {
        return res.status(400).json({
          success: false,
          error: 'An active offer already exists for this creator',
        });
      }

      const offer = await prisma.offer.create({
        data: {
          campaignId,
          creatorId,
          brandId,
          offeredRate,
          message,
          deliverables: deliverables || [],
          expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: 'PENDING',
        },
        include: {
          creator: { select: { id: true, name: true, username: true } },
          campaign: { select: { id: true, title: true } },
        },
      });

      // Notify creator
      await prisma.notification.create({
        data: {
          userId: creatorId,
          title: 'New Offer Received!',
          message: `${req.user!.company || req.user!.name} sent you an offer for "${campaign.title}"`,
          type: 'OFFER_RECEIVED',
          actionUrl: `/offers/${offer.id}`,
        },
      });

      res.status(201).json({ success: true, data: offer });
    } catch (error) {
      console.error('Create offer error:', error);
      res.status(500).json({ success: false, error: 'Failed to create offer' });
    }
  }
);

// Respond to offer (creator)
router.post(
  '/:id/respond',
  authenticate,
  [
    body('action').isIn(['ACCEPT', 'REJECT', 'COUNTER']),
    body('counterRate').optional().isFloat({ min: 0 }),
    body('counterMessage').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const { action, counterRate, counterMessage } = req.body;

      const offer = await prisma.offer.findFirst({
        where: { id, creatorId: userId, status: 'PENDING' },
        include: {
          campaign: { select: { id: true, title: true } },
          brand: { select: { id: true, name: true, company: true } },
        },
      });

      if (!offer) {
        return res.status(404).json({ success: false, error: 'Offer not found or already responded' });
      }

      let updateData: any = {};
      let notificationMessage = '';

      switch (action) {
        case 'ACCEPT':
          updateData = {
            status: 'ACCEPTED',
            respondedAt: new Date(),
            acceptedRate: offer.offeredRate,
          };
          notificationMessage = `${req.user!.name} accepted your offer for "${offer.campaign.title}"`;
          
          // Create contract
          await prisma.contract.create({
            data: {
              offerId: offer.id,
              campaignId: offer.campaignId,
              brandId: offer.brandId,
              creatorId: userId,
              title: `Contract for ${offer.campaign.title}`,
              terms: 'Standard platform terms apply.',
              agreedRate: offer.offeredRate,
              deliverables: offer.deliverables,
              deadline: offer.deadline || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days default
              status: 'PENDING_SIGNATURE',
            },
          });
          break;

        case 'REJECT':
          updateData = {
            status: 'REJECTED',
            respondedAt: new Date(),
          };
          notificationMessage = `${req.user!.name} declined your offer for "${offer.campaign.title}"`;
          break;

        case 'COUNTER':
          if (!counterRate) {
            return res.status(400).json({ success: false, error: 'Counter rate required' });
          }
          updateData = {
            status: 'COUNTERED',
            respondedAt: new Date(),
            counterRate,
            counterMessage,
          };
          notificationMessage = `${req.user!.name} sent a counter offer of ৳${counterRate} for "${offer.campaign.title}"`;
          break;
      }

      await prisma.offer.update({ where: { id }, data: updateData });

      // Notify brand
      await prisma.notification.create({
        data: {
          userId: offer.brandId,
          title: action === 'ACCEPT' ? 'Offer Accepted!' : action === 'COUNTER' ? 'Counter Offer Received' : 'Offer Declined',
          message: notificationMessage,
          type: 'OFFER_RESPONSE',
          actionUrl: `/offers/${id}`,
        },
      });

      res.json({ success: true, message: `Offer ${action.toLowerCase()}ed` });
    } catch (error) {
      console.error('Respond to offer error:', error);
      res.status(500).json({ success: false, error: 'Failed to respond to offer' });
    }
  }
);

// Accept counter offer (brand)
router.post('/:id/accept-counter', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const offer = await prisma.offer.findFirst({
      where: { id, brandId: userId, status: 'COUNTERED' },
      include: {
        campaign: { select: { id: true, title: true } },
        creator: { select: { id: true, name: true } },
      },
    });

    if (!offer || !offer.counterRate) {
      return res.status(404).json({ success: false, error: 'Counter offer not found' });
    }

    await prisma.$transaction([
      prisma.offer.update({
        where: { id },
        data: {
          status: 'ACCEPTED',
          acceptedRate: offer.counterRate,
        },
      }),
      prisma.contract.create({
        data: {
          offerId: offer.id,
          campaignId: offer.campaignId,
          brandId: userId,
          creatorId: offer.creatorId,
          title: `Contract for ${offer.campaign.title}`,
          terms: 'Standard platform terms apply.',
          agreedRate: offer.counterRate,
          deliverables: offer.deliverables,
          deadline: offer.deadline || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          status: 'PENDING_SIGNATURE',
        },
      }),
      prisma.notification.create({
        data: {
          userId: offer.creatorId,
          title: 'Counter Offer Accepted!',
          message: `${req.user!.company || req.user!.name} accepted your counter offer for "${offer.campaign.title}"`,
          type: 'OFFER_RESPONSE',
          actionUrl: `/contracts`,
        },
      }),
    ]);

    res.json({ success: true, message: 'Counter offer accepted' });
  } catch (error) {
    console.error('Accept counter offer error:', error);
    res.status(500).json({ success: false, error: 'Failed to accept counter offer' });
  }
});

// Withdraw offer (brand)
router.delete('/:id', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const offer = await prisma.offer.findFirst({
      where: { id, brandId: userId, status: { in: ['PENDING', 'COUNTERED'] } },
    });

    if (!offer) {
      return res.status(404).json({ success: false, error: 'Offer not found or cannot be withdrawn' });
    }

    await prisma.offer.update({
      where: { id },
      data: { status: 'WITHDRAWN' },
    });

    res.json({ success: true, message: 'Offer withdrawn' });
  } catch (error) {
    console.error('Withdraw offer error:', error);
    res.status(500).json({ success: false, error: 'Failed to withdraw offer' });
  }
});

export default router;




