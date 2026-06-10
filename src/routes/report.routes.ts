import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import { pdfService } from '../services/pdf.service';
import { db } from '../config/db';
import { scanHistory, aiConversations, apkScans, smsScans, urlScans, notificationScans } from '../models/schema';
import { eq } from 'drizzle-orm';
import { logger } from '../utils/logger';

export const reportRouter = Router();

reportRouter.use(authenticateToken);

reportRouter.get('/:id/pdf', async (req: AuthRequest, res: Response) => {
  try {
    const { id: scanHistoryId } = req.params;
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

    if (history.userId !== userId) {
      return res.status(403).json({ status: 'error', message: 'Forbidden' });
    }

    // Attempt to fetch AI analysis
    const aiRecords = await db
       .select()
       .from(aiConversations)
       .where(eq(aiConversations.contextId, history.id))
       .limit(1);
       
    let aiAnalysis = {
      threatSummary: 'No AI analysis was generated for this scan.',
      riskExplanation: 'Run AI analysis on this scan to populate detailed threat metadata.',
      attackType: 'Static Flags Triggered',
      recommendations: ['Run AI Security Analyst for further details.']
    };

    if (aiRecords.length > 0 && aiRecords[0].aiResponse) {
       try {
          aiAnalysis = JSON.parse(aiRecords[0].aiResponse);
       } catch (e) {}
    }

    // Attempt to get scan details
    let target = 'Unknown content';
    if (history.scanType === 'apk') {
       const recs = await db.select().from(apkScans).where(eq(apkScans.scanHistoryId, history.id)).limit(1);
       if (recs.length > 0) target = recs[0].packageName;
    } else if (history.scanType === 'sms') {
       const recs = await db.select().from(smsScans).where(eq(smsScans.scanHistoryId, history.id)).limit(1);
       if (recs.length > 0) target = recs[0].content;
    } else if (history.scanType === 'url') {
       const recs = await db.select().from(urlScans).where(eq(urlScans.scanHistoryId, history.id)).limit(1);
       if (recs.length > 0) target = recs[0].url;
    } else if (history.scanType === 'notification') {
       const recs = await db.select().from(notificationScans).where(eq(notificationScans.scanHistoryId, history.id)).limit(1);
       if (recs.length > 0) target = recs[0].title + '\n' + recs[0].content;
    }

    const pdfBuffer = await pdfService.generateReport({
       id: history.id,
       date: history.createdAt.toISOString(),
       scanType: history.scanType,
       threatLevel: history.threatLevel || 'Unknown',
       target,
       aiAnalysis
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=FraudShield_Security_Report_${history.id.substring(0, 8)}.pdf`);
    res.status(200).send(pdfBuffer);

  } catch (err: any) {
    logger.error('PDF Generation Error:', err);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
});
