import { Router, Response } from 'express';
import multer from 'multer';
import os from 'os';
import fs from 'fs/promises';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import { db } from '../config/db';
import { scanHistory, apkScans } from '../models/schema';
import { apkService } from '../services/apk.service';
import { logger } from '../utils/logger';

export const apkRouter = Router();

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
});

apkRouter.use(authenticateToken);

apkRouter.post('/analyze', upload.single('apk'), async (req: AuthRequest, res: Response) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ status: 'error', message: 'No APK file provided' });
  }

  const userId = req.user!.userId;
  const filePath = file.path;

  try {
    const hashSha256 = await apkService.calculateHash(filePath);
    const metadata = await apkService.parseApk(filePath);
    const riskAnalysis = apkService.analyzeRisk(metadata);

    const newScanHistory = await db.insert(scanHistory).values({
      userId,
      scanType: 'apk',
      status: 'completed',
      threatLevel: riskAnalysis.threatLevel,
    }).returning();

    const historyId = newScanHistory[0].id;

    const newApkScan = await db.insert(apkScans).values({
      scanHistoryId: historyId,
      packageName: metadata.packageName || 'unknown.package',
      hashSha256,
      androguardReport: {
        metadata,
        riskAnalysis
      },
      signaturesValid: true,
    }).returning();

    res.status(201).json({
      status: 'success',
      data: {
        scanHistory: newScanHistory[0],
        apkScanAnalysis: newApkScan[0]
      }
    });

  } catch (err: any) {
    logger.error('APK Scan analysis error', err);
    res.status(500).json({ status: 'error', message: 'Internal Server Error processing APK' });
  } finally {
    try {
      await fs.unlink(filePath);
    } catch (e) {
      logger.warn(`Failed to cleanup temp APK file at ${filePath}`, e);
    }
  }
});
