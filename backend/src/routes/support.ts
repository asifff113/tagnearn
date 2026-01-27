import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get support tickets for user
router.get('/my-tickets', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [tickets, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where: { userId },
        include: {
          assignee: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.supportTicket.count({ where: { userId } }),
    ]);

    res.json({
      success: true,
      data: {
        tickets,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ success: false, error: 'Failed to get tickets' });
  }
});

// Create support ticket
router.post(
  '/',
  authenticate,
  [
    body('subject').isString().isLength({ min: 5, max: 200 }),
    body('category').isIn(['ACCOUNT', 'PAYMENT', 'CAMPAIGN', 'TECHNICAL', 'OTHER']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('description').isString().isLength({ min: 20 }),
    body('attachments').optional().isArray(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const { subject, category, priority, description, attachments } = req.body;

      // Generate ticket number
      const ticketCount = await prisma.supportTicket.count();
      const ticketNumber = `TKT-${String(ticketCount + 1).padStart(6, '0')}`;

      const ticket = await prisma.supportTicket.create({
        data: {
          ticketNumber,
          userId,
          subject,
          category,
          priority: priority || 'MEDIUM',
          description,
          attachments: attachments || [],
          status: 'OPEN',
        },
      });

      res.status(201).json({ success: true, data: ticket });
    } catch (error) {
      console.error('Create ticket error:', error);
      res.status(500).json({ success: false, error: 'Failed to create ticket' });
    }
  }
);

// Get single ticket with messages
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';

    const whereClause: any = { id };
    if (!isAdmin) {
      whereClause.userId = userId;
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: whereClause,
      include: {
        user: { select: { id: true, name: true, email: true, profileImage: true } },
        assignee: { select: { id: true, name: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found' });
    }

    res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ success: false, error: 'Failed to get ticket' });
  }
});

// Add reply to ticket
router.post(
  '/:id/reply',
  authenticate,
  [
    body('message').isString().isLength({ min: 1 }),
    body('attachments').optional().isArray(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const isAdmin = req.user!.role === 'ADMIN';
      const { message, attachments } = req.body;

      const whereClause: any = { id };
      if (!isAdmin) {
        whereClause.userId = userId;
      }

      const ticket = await prisma.supportTicket.findFirst({
        where: whereClause,
      });

      if (!ticket) {
        return res.status(404).json({ success: false, error: 'Ticket not found' });
      }

      // Create ticket message
      await prisma.ticketMessage.create({
        data: {
          ticketId: id,
          senderId: userId,
          message,
          isStaff: isAdmin,
        },
      });

      // Update ticket status
      await prisma.supportTicket.update({
        where: { id },
        data: {
          status: isAdmin ? 'IN_PROGRESS' : ticket.status,
          updatedAt: new Date(),
        },
      });

      // Notify the other party
      if (isAdmin) {
        await prisma.notification.create({
          data: {
            userId: ticket.userId,
            title: 'Support Reply',
            message: `New reply on your ticket: ${ticket.subject}`,
            type: 'SYSTEM',
            actionUrl: `/support/${id}`,
          },
        });
      }

      res.json({ success: true, message: 'Reply added' });
    } catch (error) {
      console.error('Reply to ticket error:', error);
      res.status(500).json({ success: false, error: 'Failed to add reply' });
    }
  }
);

// Close ticket (user or admin)
router.post('/:id/close', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';

    const whereClause: any = { id };
    if (!isAdmin) {
      whereClause.userId = userId;
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: whereClause,
    });

    if (!ticket) {
      return res.status(404).json({ success: false, error: 'Ticket not found' });
    }

    await prisma.supportTicket.update({
      where: { id },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
      },
    });

    res.json({ success: true, message: 'Ticket closed' });
  } catch (error) {
    console.error('Close ticket error:', error);
    res.status(500).json({ success: false, error: 'Failed to close ticket' });
  }
});

// Admin: Get all tickets
router.get(
  '/admin/all',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      const status = req.query.status as string;
      const category = req.query.category as string;
      const priority = req.query.priority as string;

      const whereClause: any = {};
      if (status) whereClause.status = status;
      if (category) whereClause.category = category;
      if (priority) whereClause.priority = priority;

      const [tickets, total, stats] = await Promise.all([
        prisma.supportTicket.findMany({
          where: whereClause,
          include: {
            user: { select: { id: true, name: true, email: true } },
            assignee: { select: { id: true, name: true } },
          },
          orderBy: [
            { priority: 'desc' },
            { createdAt: 'desc' },
          ],
          skip,
          take: limit,
        }),
        prisma.supportTicket.count({ where: whereClause }),
        prisma.supportTicket.groupBy({
          by: ['status'],
          _count: true,
        }),
      ]);

      res.json({
        success: true,
        data: {
          tickets,
          stats: stats.reduce((acc, s) => {
            acc[s.status] = s._count;
            return acc;
          }, {} as any),
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    } catch (error) {
      console.error('Get all tickets error:', error);
      res.status(500).json({ success: false, error: 'Failed to get tickets' });
    }
  }
);

// Admin: Assign ticket
router.post(
  '/:id/assign',
  authenticate,
  requireRole('ADMIN'),
  [body('assigneeId').isString()],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { assigneeId } = req.body;

      await prisma.supportTicket.update({
        where: { id },
        data: {
          assignedTo: assigneeId,
          status: 'IN_PROGRESS',
        },
      });

      res.json({ success: true, message: 'Ticket assigned' });
    } catch (error) {
      console.error('Assign ticket error:', error);
      res.status(500).json({ success: false, error: 'Failed to assign ticket' });
    }
  }
);

// Admin: Update ticket status
router.patch(
  '/:id/status',
  authenticate,
  requireRole('ADMIN'),
  [body('status').isIn(['OPEN', 'IN_PROGRESS', 'WAITING_RESPONSE', 'RESOLVED', 'CLOSED'])],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { status } = req.body;

      await prisma.supportTicket.update({
        where: { id },
        data: {
          status,
          ...(status === 'RESOLVED' || status === 'CLOSED' ? { closedAt: new Date() } : {}),
        },
      });

      res.json({ success: true, message: 'Status updated' });
    } catch (error) {
      console.error('Update ticket status error:', error);
      res.status(500).json({ success: false, error: 'Failed to update status' });
    }
  }
);

export default router;




