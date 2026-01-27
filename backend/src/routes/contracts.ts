import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get contracts (for both brands and creators)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const role = req.user!.role;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status as string;

    const whereClause: any = role === 'BUSINESS'
      ? { brandId: userId }
      : { creatorId: userId };

    if (status) {
      whereClause.status = status;
    }

    const [contracts, total] = await Promise.all([
      prisma.contract.findMany({
        where: whereClause,
        include: {
          campaign: { select: { id: true, title: true, endDate: true } },
          brand: {
            select: { id: true, name: true, company: true, profileImage: true },
          },
          creator: {
            select: { id: true, name: true, username: true, profileImage: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.contract.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: {
        contracts,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get contracts error:', error);
    res.status(500).json({ success: false, error: 'Failed to get contracts' });
  }
});

// Get single contract
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const contract = await prisma.contract.findFirst({
      where: {
        id,
        OR: [{ brandId: userId }, { creatorId: userId }],
      },
      include: {
        campaign: {
          select: {
            id: true, title: true, description: true, requirements: true,
            startDate: true, endDate: true, contentTypes: true, targetPlatforms: true,
          },
        },
        brand: {
          select: { id: true, name: true, company: true, profileImage: true, email: true },
        },
        creator: {
          select: { id: true, name: true, username: true, profileImage: true, email: true, instagramHandle: true },
        },
        offer: true,
      },
    });

    if (!contract) {
      return res.status(404).json({ success: false, error: 'Contract not found' });
    }

    res.json({ success: true, data: contract });
  } catch (error) {
    console.error('Get contract error:', error);
    res.status(500).json({ success: false, error: 'Failed to get contract' });
  }
});

// Sign contract
router.post('/:id/sign', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;
    const role = req.user!.role;

    const contract = await prisma.contract.findFirst({
      where: {
        id,
        OR: [{ brandId: userId }, { creatorId: userId }],
        status: { in: ['PENDING_SIGNATURE', 'BRAND_SIGNED', 'CREATOR_SIGNED'] },
      },
      include: {
        brand: { select: { id: true, name: true } },
        creator: { select: { id: true, name: true } },
        campaign: { select: { title: true } },
      },
    });

    if (!contract) {
      return res.status(404).json({ success: false, error: 'Contract not found or already signed' });
    }

    const isBrand = contract.brandId === userId;
    let newStatus = contract.status;
    let fullyExecuted = false;

    if (isBrand) {
      if (contract.signedByBrand) {
        return res.status(400).json({ success: false, error: 'Already signed by brand' });
      }

      if (contract.status === 'CREATOR_SIGNED') {
        newStatus = 'ACTIVE';
        fullyExecuted = true;
      } else {
        newStatus = 'BRAND_SIGNED';
      }

      await prisma.contract.update({
        where: { id },
        data: { signedByBrand: true, brandSignedAt: new Date(), status: newStatus },
      });
    } else {
      if (contract.signedByCreator) {
        return res.status(400).json({ success: false, error: 'Already signed by creator' });
      }

      if (contract.status === 'BRAND_SIGNED') {
        newStatus = 'ACTIVE';
        fullyExecuted = true;
      } else {
        newStatus = 'CREATOR_SIGNED';
      }

      await prisma.contract.update({
        where: { id },
        data: { signedByCreator: true, creatorSignedAt: new Date(), status: newStatus },
      });
    }

    // Notify other party
    const otherPartyId = isBrand ? contract.creatorId : contract.brandId;
    await prisma.notification.create({
      data: {
        userId: otherPartyId,
        title: fullyExecuted ? 'Contract Fully Executed!' : 'Contract Signed',
        message: fullyExecuted
          ? `The contract for "${contract.campaign.title}" is now active!`
          : `${isBrand ? contract.brand.name : contract.creator.name} has signed the contract for "${contract.campaign.title}"`,
        type: 'CONTRACT_SIGNED',
        actionUrl: `/contracts/${id}`,
      },
    });

    res.json({
      success: true,
      message: fullyExecuted ? 'Contract fully executed!' : 'Contract signed',
      data: { status: newStatus, fullyExecuted },
    });
  } catch (error) {
    console.error('Sign contract error:', error);
    res.status(500).json({ success: false, error: 'Failed to sign contract' });
  }
});

// Complete contract (brand confirms deliverables received)
router.post('/:id/complete', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const contract = await prisma.contract.findFirst({
      where: { id, brandId: userId, status: 'ACTIVE' },
      include: {
        creator: { select: { id: true, availableBalance: true, totalEarnings: true } },
        campaign: { select: { title: true } },
      },
    });

    if (!contract) {
      return res.status(404).json({ success: false, error: 'Active contract not found' });
    }

    // Calculate payout (20% platform commission)
    const platformFee = contract.agreedRate * 0.2;
    const creatorPayout = contract.agreedRate - platformFee;

    await prisma.$transaction([
      // Update contract status
      prisma.contract.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          finalPayout: creatorPayout,
        },
      }),

      // Update creator balance
      prisma.user.update({
        where: { id: contract.creatorId },
        data: {
          availableBalance: { increment: creatorPayout },
          totalEarnings: { increment: creatorPayout },
        },
      }),

      // Create wallet transaction
      prisma.walletTransaction.create({
        data: {
          userId: contract.creatorId,
          amount: creatorPayout,
          balanceBefore: contract.creator.availableBalance || 0,
          balanceAfter: (contract.creator.availableBalance || 0) + creatorPayout,
          type: 'CREDIT',
          reference: contract.id,
          referenceType: 'CONTRACT_PAYOUT',
          description: `Payout for ${contract.campaign.title}`,
        },
      }),

      // Notify creator
      prisma.notification.create({
        data: {
          userId: contract.creatorId,
          title: 'Contract Completed!',
          message: `You earned ৳${creatorPayout} from "${contract.campaign.title}"!`,
          type: 'PAYOUT_PROCESSED',
          actionUrl: `/wallet`,
        },
      }),
    ]);

    res.json({
      success: true,
      message: 'Contract completed and creator paid',
      data: { payout: creatorPayout, platformFee },
    });
  } catch (error) {
    console.error('Complete contract error:', error);
    res.status(500).json({ success: false, error: 'Failed to complete contract' });
  }
});

// Cancel contract
router.post(
  '/:id/cancel',
  authenticate,
  [body('reason').isString().isLength({ min: 10 })],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const { reason } = req.body;

      const contract = await prisma.contract.findFirst({
        where: {
          id,
          OR: [{ brandId: userId }, { creatorId: userId }],
          status: { in: ['PENDING_SIGNATURE', 'BRAND_SIGNED', 'CREATOR_SIGNED', 'ACTIVE'] },
        },
        include: {
          brand: { select: { id: true, name: true } },
          creator: { select: { id: true, name: true } },
          campaign: { select: { title: true } },
        },
      });

      if (!contract) {
        return res.status(404).json({ success: false, error: 'Contract not found or cannot be cancelled' });
      }

      const cancelledByBrand = contract.brandId === userId;

      await prisma.$transaction([
        prisma.contract.update({
          where: { id },
          data: {
            status: 'CANCELLED',
            cancellationReason: reason,
            cancelledBy: userId,
          },
        }),
        prisma.notification.create({
          data: {
            userId: cancelledByBrand ? contract.creatorId : contract.brandId,
            title: 'Contract Cancelled',
            message: `${cancelledByBrand ? contract.brand.name : contract.creator.name} cancelled the contract for "${contract.campaign.title}"`,
            type: 'CONTRACT_CANCELLED',
            actionUrl: `/contracts/${id}`,
          },
        }),
      ]);

      res.json({ success: true, message: 'Contract cancelled' });
    } catch (error) {
      console.error('Cancel contract error:', error);
      res.status(500).json({ success: false, error: 'Failed to cancel contract' });
    }
  }
);

// Raise dispute
router.post(
  '/:id/dispute',
  authenticate,
  [
    body('reason').isIn(['NON_DELIVERY', 'QUALITY_ISSUE', 'LATE_DELIVERY', 'PAYMENT_ISSUE', 'OTHER']),
    body('description').isString().isLength({ min: 20 }),
    body('evidence').optional().isArray(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const { reason, description, evidence } = req.body;

      const contract = await prisma.contract.findFirst({
        where: {
          id,
          OR: [{ brandId: userId }, { creatorId: userId }],
          status: 'ACTIVE',
        },
      });

      if (!contract) {
        return res.status(404).json({ success: false, error: 'Active contract not found' });
      }

      // Check for existing open dispute
      const existingDispute = await prisma.dispute.findFirst({
        where: { contractId: id, status: { in: ['OPEN', 'UNDER_REVIEW', 'AWAITING_RESPONSE'] } },
      });

      if (existingDispute) {
        return res.status(400).json({ success: false, error: 'A dispute already exists for this contract' });
      }

      const raisedByBrand = contract.brandId === userId;

      const dispute = await prisma.dispute.create({
        data: {
          contractId: id,
          creatorId: userId,
          againstId: raisedByBrand ? contract.creatorId : contract.brandId,
          type: 'CONTRACT',
          title: reason,
          description,
          evidence: evidence || [],
          status: 'OPEN',
        },
      });

      // Update contract status
      await prisma.contract.update({
        where: { id },
        data: { status: 'DISPUTED' },
      });

      // Notify other party and admins
      await prisma.notification.createMany({
        data: [
          {
            userId: raisedByBrand ? contract.creatorId : contract.brandId,
            title: 'Dispute Raised',
            message: 'A dispute has been raised on your contract.',
            type: 'DISPUTE',
            actionUrl: `/disputes/${dispute.id}`,
          },
        ],
      });

      res.status(201).json({ success: true, data: dispute });
    } catch (error) {
      console.error('Raise dispute error:', error);
      res.status(500).json({ success: false, error: 'Failed to raise dispute' });
    }
  }
);

export default router;




