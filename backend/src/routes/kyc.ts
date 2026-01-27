import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Submit KYC document
router.post(
  '/submit',
  authenticate,
  [
    body('documentType').isIn(['NID', 'PASSPORT', 'DRIVING_LICENSE', 'TRADE_LICENSE', 'BUSINESS_REGISTRATION']),
    body('documentUrl').isURL(),
    body('documentNumber').optional().isString(),
    body('expiryDate').optional().isISO8601(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const { documentType, documentUrl, documentNumber, expiryDate } = req.body;

      // Check if user has a business (for business documents)
      const businessDocs = ['TRADE_LICENSE', 'BUSINESS_REGISTRATION'];
      let businessId = null;

      if (businessDocs.includes(documentType)) {
        const business = await prisma.business.findUnique({
          where: { userId },
        });
        if (!business) {
          return res.status(400).json({
            success: false,
            error: 'Business profile required for this document type',
          });
        }
        businessId = business.id;
      }

      const document = await prisma.kYCDocument.create({
        data: {
          userId: businessId ? null : userId,
          businessId,
          documentType,
          documentUrl,
          documentNumber,
          expiryDate: expiryDate ? new Date(expiryDate) : null,
          status: 'PENDING',
        },
      });

      // Update user's KYC status
      if (!businessId) {
        await prisma.user.update({
          where: { id: userId },
          data: { kycStatus: 'PENDING' },
        });
      } else {
        await prisma.business.update({
          where: { id: businessId },
          data: { kycStatus: 'PENDING' },
        });
      }

      res.status(201).json({
        success: true,
        data: document,
        message: 'Document submitted for verification',
      });
    } catch (error) {
      console.error('KYC submission error:', error);
      res.status(500).json({ success: false, error: 'Failed to submit document' });
    }
  }
);

// Get user's KYC documents
router.get('/my-documents', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const documents = await prisma.kYCDocument.findMany({
      where: {
        OR: [
          { userId },
          { business: { userId } },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: documents });
  } catch (error) {
    console.error('Get KYC documents error:', error);
    res.status(500).json({ success: false, error: 'Failed to get documents' });
  }
});

// Admin: Get pending KYC documents
router.get(
  '/pending',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthRequest, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;

      const [documents, total] = await Promise.all([
        prisma.kYCDocument.findMany({
          where: { status: 'PENDING' },
          include: {
            user: {
              select: { id: true, name: true, email: true, username: true },
            },
            business: {
              select: { id: true, companyName: true },
            },
          },
          orderBy: { createdAt: 'asc' },
          skip,
          take: limit,
        }),
        prisma.kYCDocument.count({ where: { status: 'PENDING' } }),
      ]);

      res.json({
        success: true,
        data: {
          documents,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      });
    } catch (error) {
      console.error('Get pending KYC error:', error);
      res.status(500).json({ success: false, error: 'Failed to get documents' });
    }
  }
);

// Admin: Review KYC document
router.put(
  '/:id/review',
  authenticate,
  requireRole('ADMIN'),
  [
    body('status').isIn(['APPROVED', 'REJECTED']),
    body('rejectionReason').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id as string;
      const { status, rejectionReason } = req.body;

      if (status === 'REJECTED' && !rejectionReason) {
        return res.status(400).json({
          success: false,
          error: 'Rejection reason is required',
        });
      }

      const document = await prisma.kYCDocument.update({
        where: { id },
        data: {
          status,
          rejectionReason: status === 'REJECTED' ? rejectionReason : null,
          verifiedAt: status === 'APPROVED' ? new Date() : null,
          verifiedBy: req.user!.id,
        },
        include: {
          user: true,
          business: true,
        },
      });

      // Update user/business KYC status
      if (document.userId) {
        await prisma.user.update({
          where: { id: document.userId },
          data: { kycStatus: status },
        });
      } else if (document.businessId) {
        await prisma.business.update({
          where: { id: document.businessId },
          data: { 
            kycStatus: status,
            isVerified: status === 'APPROVED',
          },
        });
      }

      // Create notification
      const targetUserId = document.userId || document.business?.userId;
      if (targetUserId) {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            title: status === 'APPROVED' ? 'KYC Approved!' : 'KYC Rejected',
            message: status === 'APPROVED'
              ? 'Your verification documents have been approved.'
              : `Your verification was rejected: ${rejectionReason}`,
            type: 'SYSTEM',
          },
        });
      }

      res.json({
        success: true,
        data: document,
        message: `Document ${status.toLowerCase()}`,
      });
    } catch (error) {
      console.error('Review KYC error:', error);
      res.status(500).json({ success: false, error: 'Failed to review document' });
    }
  }
);

export default router;




