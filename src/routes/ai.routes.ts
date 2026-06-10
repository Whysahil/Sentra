import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import { aiService } from '../services/ai.service';
import { db } from '../config/db';
import { aiConversations, scanHistory, apkScans, smsScans, urlScans, notificationScans } from '../models/schema';
import { z } from 'zod';
import { logger } from '../utils/logger';
import { eq } from 'drizzle-orm';

export const aiRouter = Router();

const aiQuerySchema = z.object({
  scanHistoryId: z.string().uuid(),
  userMessage: z.string().optional(),
});

aiRouter.use(authenticateToken);

aiRouter.post('/analyze', async (req: AuthRequest, res: Response) => {
  try {
    const { scanHistoryId, userMessage } = aiQuerySchema.parse(req.body);
    const userId = req.user!.userId;

    const historyRecords = await db
      .select()
      .from(scanHistory)
      .where(eq(scanHistory.id, scanHistoryId))
      .limit(1);
    
    const history = historyRecords[0];

    if (!history) {
      return res.status(404).json({ status: 'error', message: 'Scan history not found' });
    }

    // Verify ownership
    if (history.userId !== userId) {
      return res.status(403).json({ status: 'error', message: 'Forbidden' });
    }

    let scanData: any = null;
    
    if (history.scanType === 'apk') {
      const records = await db.select().from(apkScans).where(eq(apkScans.scanHistoryId, history.id)).limit(1);
      scanData = records[0];
    } else if (history.scanType === 'sms') {
      const records = await db.select().from(smsScans).where(eq(smsScans.scanHistoryId, history.id)).limit(1);
      scanData = records[0];
    } else if (history.scanType === 'url') {
      const records = await db.select().from(urlScans).where(eq(urlScans.scanHistoryId, history.id)).limit(1);
      scanData = records[0];
    } else if (history.scanType === 'notification') {
      const records = await db.select().from(notificationScans).where(eq(notificationScans.scanHistoryId, history.id)).limit(1);
      scanData = records[0];
    }

    if (!scanData) {
      return res.status(404).json({ status: 'error', message: 'Specific scan data not found for this history ID' });
    }

    const aiResult = await aiService.analyzeThreat(
      history.scanType as 'apk' | 'url' | 'sms' | 'notification',
      scanData,
      userMessage
    );

    const newConversation = await db.insert(aiConversations).values({
      userId,
      contextId: history.id,
      userMessage: userMessage || 'Provide a detailed threat analysis.',
      aiResponse: JSON.stringify(aiResult),
    }).returning();

    res.status(200).json({
      status: 'success',
      data: {
        conversation: newConversation[0],
        analysis: aiResult,
      },
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', errors: err.issues });
    }
    logger.error('AI Analysis Route Error:', err);
    
    if (err.message && err.message.includes('GEMINI_API_KEY')) {
       return res.status(503).json({ status: 'error', message: 'AI Service is currently misconfigured or unavailable.' });
    }

    res.status(500).json({ status: 'error', message: 'Internal Server Error during AI analysis' });
  }
});
