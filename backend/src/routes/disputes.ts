import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get user's disputes
router.get('/my-disputes', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const disputes = await prisma.dispute.findMany({
      where: {
        OR: [
          { creatorId: userId },
          { againstId: userId },
        ],
      },
      include: {
        creator: {
          select: { id: true, name: true, profileImage: true },
        },
        against: {
          select: { id: true, name: true, profileImage: true },
        },
        contract: {
          select: { id: true, title: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: disputes,
    });
  } catch (error) {
    console.error('Get disputes error:', error);
    res.status(500).json({ success: false, error: 'Failed to get disputes' });
  }
});

// Get single dispute
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;

    const dispute = await prisma.dispute.findFirst({
      where: {
        id,
        OR: [
          { creatorId: userId },
          { againstId: userId },
        ],
      },
      include: {
        creator: {
          select: { id: true, name: true, email: true, profileImage: true },
        },
        against: {
          select: { id: true, name: true, email: true, profileImage: true },
        },
        contract: {
          include: {
            campaign: {
              select: { id: true, title: true },
            },
          },
        },
        resolver: {
          select: { id: true, name: true },
        },
      },
    });

    if (!dispute) {
      return res.status(404).json({
        success: false,
        error: 'Dispute not found',
      });
    }

    res.json({
      success: true,
      data: dispute,
    });
  } catch (error) {
    console.error('Get dispute error:', error);
    res.status(500).json({ success: false, error: 'Failed to get dispute' });
  }
});

// Submit response to dispute (for the other party)
router.post(
  '/:id/respond',
  authenticate,
  [body('response').isString().isLength({ min: 20 })],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const id = req.params.id as string;
      const userId = req.user!.id;
      const { response } = req.body;

      const dispute = await prisma.dispute.findFirst({
        where: { id, againstId: userId, status: 'OPEN' },
      });

      if (!dispute) {
        return res.status(404).json({
          success: false,
          error: 'Dispute not found or you cannot respond to it',
        });
      }

      const updated = await prisma.dispute.update({
        where: { id },
        data: {
          status: 'AWAITING_RESPONSE',
          description: dispute.description + '\n\n--- RESPONSE ---\n' + response,
        },
      });

      // Notify dispute creator
      await prisma.notification.create({
        data: {
          userId: dispute.creatorId,
          title: 'Response to Your Dispute',
          message: `The other party has responded to your dispute: ${dispute.title}`,
          type: 'SYSTEM',
        },
      });

      res.json({
        success: true,
        data: updated,
        message: 'Response submitted successfully',
      });
    } catch (error) {
      console.error('Respond to dispute error:', error);
      res.status(500).json({ success: false, error: 'Failed to respond to dispute' });
    }
  }
);

// Admin: Get all disputes
router.get('/admin/all', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const where: any = {};
    if (status) where.status = status;

    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        include: {
          creator: {
            select: { id: true, name: true, email: true },
          },
          against: {
            select: { id: true, name: true, email: true },
          },
          contract: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.dispute.count({ where }),
    ]);

    res.json({
      success: true,
      data: disputes,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get all disputes error:', error);
    res.status(500).json({ success: false, error: 'Failed to get disputes' });
  }
});

// Admin: Resolve dispute
router.post(
  '/admin/:id/resolve',
  authenticate,
  requireRole('ADMIN'),
  [
    body('resolution').isString().isLength({ min: 10 }),
    body('winner').optional().isIn(['creator', 'against', 'neither']),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const id = req.params.id as string;
      const adminId = req.user!.id;
      const { resolution, winner } = req.body;

      const dispute = await prisma.dispute.findUnique({
        where: { id },
        include: {
          contract: true,
        },
      });

      if (!dispute) {
        return res.status(404).json({
          success: false,
          error: 'Dispute not found',
        });
      }

      // Update dispute
      const updated = await prisma.dispute.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          resolution,
          resolvedAt: new Date(),
          resolvedBy: adminId,
        },
      });

      // If dispute was about a contract, update contract status based on resolution
      if (dispute.contractId && dispute.contract) {
        let newStatus: 'COMPLETED' | 'CANCELLED' = 'CANCELLED';
        
        if (winner === 'creator') {
          // Creator wins - mark as completed, pay creator
          newStatus = 'COMPLETED';
          await prisma.user.update({
            where: { id: dispute.contract.creatorId },
            data: {
              availableBalance: { increment: dispute.contract.agreedRate * 0.8 },
              totalEarnings: { increment: dispute.contract.agreedRate * 0.8 },
            },
          });
        }

        await prisma.contract.update({
          where: { id: dispute.contractId },
          data: { status: newStatus },
        });
      }

      // Notify both parties
      await prisma.notification.createMany({
        data: [
          {
            userId: dispute.creatorId,
            title: 'Dispute Resolved',
            message: `Your dispute "${dispute.title}" has been resolved.`,
            type: 'SYSTEM',
          },
          {
            userId: dispute.againstId,
            title: 'Dispute Resolved',
            message: `The dispute "${dispute.title}" has been resolved.`,
            type: 'SYSTEM',
          },
        ],
      });

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: adminId,
          action: 'APPROVE',
          entityType: 'DISPUTE',
          entityId: id,
          newValue: { resolution, winner, status: 'RESOLVED' },
        },
      });

      res.json({
        success: true,
        data: updated,
        message: 'Dispute resolved successfully',
      });
    } catch (error) {
      console.error('Resolve dispute error:', error);
      res.status(500).json({ success: false, error: 'Failed to resolve dispute' });
    }
  }
);

export default router;




