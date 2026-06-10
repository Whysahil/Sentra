import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import { db } from '../config/db';
import { scanHistory, smsScans, urlScans, notificationScans } from '../models/schema';
import { z } from 'zod';
import { logger } from '../utils/logger';
import { vtService } from '../services/virustotal.service';

export const scanRouter = Router();

const scanPayloadSchema = z.object({
  scanType: z.enum(['sms', 'url', 'apk', 'notification']),
  content: z.string().min(1),
  appName: z.string().optional(),
  title: z.string().optional(),
});

scanRouter.use(authenticateToken);

scanRouter.post('/analyze', async (req: AuthRequest, res: Response) => {
  try {
    const { scanType, content, appName, title } = scanPayloadSchema.parse(req.body);
    const userId = req.user!.userId;

    let threatLevel: 'safe' | 'suspicious' | 'malicious' = 'safe';
    let isMalicious = false;
    let maliciousVotes = 0;

    // Basic heuristic risk engine for SMS/URL
    if (scanType === 'url') {
       if (content.match(/(login|secure|update|verify|account|bank|paypal|apple).*\.([a-z]{2,})\//i) || content.includes('ngrok.io')) {
          threatLevel = 'malicious';
          isMalicious = true;
       } else if (content.match(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)) {
          threatLevel = 'suspicious';
       }

       // VirusTotal Integration
       const vtResult = await vtService.scanUrl(content);
       if (vtResult.isMalicious) {
          threatLevel = 'malicious';
          isMalicious = true;
          maliciousVotes = vtResult.maliciousVotes;
       } else if (vtResult.maliciousVotes > 0) {
          threatLevel = 'suspicious';
          maliciousVotes = vtResult.maliciousVotes;
       }

    } else if (scanType === 'sms' || scanType === 'notification') {
       if (content.match(/(urgent|account restricted|verify your account|bank|click here).*https?:\/\//i) || content.match(/OTP.*(do not share|never share)/i)) {
          threatLevel = 'malicious';
          isMalicious = true;
       }
    }

    const newScanHistory = await db.insert(scanHistory).values({
      userId,
      scanType,
      status: 'completed',
      threatLevel,
    }).returning();

    const historyId = newScanHistory[0].id;
    let specificScanData = null;

    if (scanType === 'sms') {
      const urls = content.match(/https?:\/\/[^\s]+/g) || [];
      const newSmsScan = await db.insert(smsScans).values({
        scanHistoryId: historyId,
        sender: title || 'Unknown',
        content,
        extractedUrls: urls,
        isPhishing: isMalicious,
      }).returning();
      specificScanData = newSmsScan[0];
    } else if (scanType === 'notification') {
      const urls = content.match(/https?:\/\/[^\s]+/g) || [];
      const newNotificationScan = await db.insert(notificationScans).values({
        scanHistoryId: historyId,
        appName: appName || 'Unknown',
        title: title || 'Notification',
        content,
        extractedUrls: urls,
        isPhishing: isMalicious,
      }).returning();
      specificScanData = newNotificationScan[0];
    } else if (scanType === 'url') {
       let domain = 'unknown';
       try {
         domain = new URL(content).hostname;
       } catch (e) {}

       const newUrlScan = await db.insert(urlScans).values({
         scanHistoryId: historyId,
         url: content,
         domain,
         isMalicious,
         sslValid: content.startsWith('https')
       }).returning();
       specificScanData = {
          ...newUrlScan[0],
          vtMaliciousVotes: maliciousVotes
       };
    }

    res.status(201).json({
      status: 'success',
      data: {
         scanHistory: newScanHistory[0],
         specificDetails: specificScanData
      }
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
       return res.status(400).json({ status: 'error', errors: err.issues });
    }
    logger.error('Scan analysis error', err);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
});
