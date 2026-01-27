import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../lib/prisma.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

// Get all conversations for user
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const conversations = await prisma.conversationParticipant.findMany({
      where: { userId, isArchived: false },
      include: {
        conversation: {
          include: {
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    username: true,
                    avatar: true,
                    role: true,
                  },
                },
              },
            },
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
        },
      },
      orderBy: {
        conversation: { lastMessageAt: 'desc' },
      },
    });

    const formattedConversations = conversations.map((cp) => ({
      id: cp.conversation.id,
      title: cp.conversation.title,
      isGroup: cp.conversation.isGroup,
      lastMessage: cp.conversation.messages[0] || null,
      lastMessageAt: cp.conversation.lastMessageAt,
      participants: cp.conversation.participants
        .filter((p) => p.userId !== userId)
        .map((p) => p.user),
      unreadCount: 0, // TODO: Calculate unread count
      isMuted: cp.isMuted,
    }));

    res.json({ success: true, data: formattedConversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ success: false, error: 'Failed to get conversations' });
  }
});

// Create new conversation
router.post(
  '/',
  authenticate,
  [
    body('participantIds').isArray({ min: 1 }),
    body('title').optional().isString(),
    body('message').optional().isString(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const { participantIds, title, message, campaignId } = req.body;

      // Check for existing 1-on-1 conversation
      if (participantIds.length === 1) {
        const existingConversation = await prisma.conversation.findFirst({
          where: {
            isGroup: false,
            participants: {
              every: {
                userId: { in: [userId, participantIds[0]] },
              },
            },
          },
          include: {
            participants: {
              include: {
                user: {
                  select: { id: true, name: true, username: true, avatar: true },
                },
              },
            },
          },
        });

        if (existingConversation) {
          return res.json({ success: true, data: existingConversation });
        }
      }

      // Create new conversation
      const conversation = await prisma.conversation.create({
        data: {
          title,
          isGroup: participantIds.length > 1,
          campaignId,
          participants: {
            create: [
              { userId },
              ...participantIds.map((id: string) => ({ userId: id })),
            ],
          },
        },
        include: {
          participants: {
            include: {
              user: {
                select: { id: true, name: true, username: true, avatar: true },
              },
            },
          },
        },
      });

      // Send initial message if provided
      if (message) {
        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            senderId: userId,
            content: message,
          },
        });

        await prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            lastMessage: message,
            lastMessageAt: new Date(),
          },
        });
      }

      res.status(201).json({ success: true, data: conversation });
    } catch (error) {
      console.error('Create conversation error:', error);
      res.status(500).json({ success: false, error: 'Failed to create conversation' });
    }
  }
);

// Get messages in conversation
router.get('/:conversationId/messages', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const conversationId = req.params.conversationId as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    // Verify user is participant
    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
    });

    if (!participant) {
      return res.status(403).json({ success: false, error: 'Not a participant' });
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId, isDeleted: false },
        include: {
          sender: {
            select: { id: true, name: true, username: true, avatar: true },
          },
          replyTo: {
            select: { id: true, content: true, sender: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.message.count({ where: { conversationId, isDeleted: false } }),
    ]);

    // Update last read
    await prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ success: false, error: 'Failed to get messages' });
  }
});

// Send message
router.post(
  '/:conversationId/messages',
  authenticate,
  [
    body('content').trim().isLength({ min: 1, max: 5000 }),
    body('attachmentUrl').optional().isURL(),
    body('replyToId').optional().isUUID(),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const userId = req.user!.id;
      const conversationId = req.params.conversationId as string;
      const { content, attachmentUrl, attachmentType, replyToId } = req.body;

      // Verify user is participant
      const participant = await prisma.conversationParticipant.findUnique({
        where: { conversationId_userId: { conversationId, userId } },
      });

      if (!participant) {
        return res.status(403).json({ success: false, error: 'Not a participant' });
      }

      const message = await prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          content,
          attachmentUrl,
          attachmentType,
          replyToId,
        },
        include: {
          sender: {
            select: { id: true, name: true, username: true, avatar: true },
          },
        },
      });

      // Update conversation
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessage: content.substring(0, 100),
          lastMessageAt: new Date(),
        },
      });

      // Create notifications for other participants
      const otherParticipants = await prisma.conversationParticipant.findMany({
        where: { conversationId, userId: { not: userId } },
      });

      await prisma.notification.createMany({
        data: otherParticipants.map((p) => ({
          userId: p.userId,
          title: 'New Message',
          message: `${req.user!.name || 'Someone'} sent you a message`,
          type: 'MESSAGE' as any,
          actionUrl: `/dashboard/messages/${conversationId}`,
        })),
      });

      res.status(201).json({ success: true, data: message });
    } catch (error) {
      console.error('Send message error:', error);
      res.status(500).json({ success: false, error: 'Failed to send message' });
    }
  }
);

// Delete message (soft delete)
router.delete('/:conversationId/messages/:messageId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const conversationId = req.params.conversationId as string;
    const messageId = req.params.messageId as string;

    const message = await prisma.message.findFirst({
      where: { id: messageId, conversationId, senderId: userId },
    });

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    await prisma.message.update({
      where: { id: messageId },
      data: { isDeleted: true },
    });

    res.json({ success: true, message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete message' });
  }
});

// Get message templates
router.get('/templates', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const templates = await prisma.messageTemplate.findMany({
      where: { isPublic: true },
      orderBy: { category: 'asc' },
    });

    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ success: false, error: 'Failed to get templates' });
  }
});

export default router;




