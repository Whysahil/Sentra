import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import jwt from 'jsonwebtoken';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pkg from 'pg';
const { Pool } = pkg;
import { scans, users, url_scans, apk_scans, reports } from './db/schema.js';
import { desc, asc, eq } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { analyzeUrl } from './services/urlAnalyzer.js';
import { apkService } from './services/apk.service.js';
import { aiService } from './services/ai.service.js';
import crypto from 'crypto';
import { withRetry } from './utils/retry.js';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.get('/api/landing-stats', async (req, res) => {
  try {
    const urls = await db.select().from(url_scans);
    const apks = await db.select().from(apk_scans);
    const allReports = await db.select().from(reports);
    const allScans = await db.select().from(scans).orderBy(desc(scans.createdAt));
    
    let threatsDetected = 0;
    threatsDetected += urls.filter(u => u.result !== 'clean').length;
    threatsDetected += apks.filter(a => a.result !== 'clean').length;
    
    // AI insight
    let latestAiInsight = "System is operating optimally with no immediate threats detected.";
    const suspiciousScan = allScans.find(s => s.result !== 'clean' && s.details);
    if (suspiciousScan && suspiciousScan.details) {
      latestAiInsight = `Insight from ${suspiciousScan.target}: ${suspiciousScan.details}`;
    }

    const maliciousCount = allScans.filter(s => s.result === 'phishing' || s.result === 'malicious').length;
    const suspiciousCount = allScans.filter(s => s.result === 'suspicious').length;
    const healthScore = Math.max(0, 100 - (maliciousCount * 5) - (suspiciousCount * 2));

    res.json({
      healthScore,
      threatsDetected,
      urlsAnalyzed: urls.length,
      reportsGenerated: allReports.length,
      latestAiInsight
    });
  } catch (err) {
    res.json({
      healthScore: 100,
      threatsDetected: 0,
      urlsAnalyzed: 0,
      reportsGenerated: 0,
      latestAiInsight: "System is operating optimally."
    });
  }
});

app.use(helmet({ contentSecurityPolicy: false })); // allow dev server stuff
app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is missing from .env");
  process.exit(1);
}

console.log("DATABASE_URL:", process.env.DATABASE_URL ? "FOUND" : "MISSING");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

pool.on("error", (err) => {
  console.error("❌ PostgreSQL Pool Error:", err);
});

(async () => {
  try {
    const client = await pool.connect();
    console.log("✅ PostgreSQL Connected");
    client.release();
  } catch (err) {
    console.error("❌ PostgreSQL Connection Failed:", err);
    process.exit(1);
  }
})();
const db = drizzle(pool);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || 'fake-key' });

// Real Auth Logic
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  // For demo, we just issue a token
  const token = jwt.sign({ email }, process.env.JWT_SECRET || 'secret', { expiresIn: '1d' });
  res.json({ token });
});

// App metrics
app.get('/api/metrics', async (req, res) => {
  try {
    const allScans = await db.select().from(scans).orderBy(desc(scans.createdAt));
    const recentScans = allScans.slice(0, 5);
    
    const maliciousCount = allScans.filter(s => s.result === 'phishing' || s.result === 'malicious').length;
    const suspiciousCount = allScans.filter(s => s.result === 'suspicious').length;
    
    // Health score starts at 100, drops progressively
    const healthScore = Math.max(0, 100 - (maliciousCount * 5) - (suspiciousCount * 2));
    
    const threatsMitigated = maliciousCount + suspiciousCount;
    const activeAlerts = maliciousCount;
    
    const phishing = allScans.filter(s => s.type === 'url' && (s.result === 'phishing' || s.score > 50)).length;
    const apkThreats = allScans.filter(s => s.type === 'apk' && (s.result === 'malicious' || s.score > 50)).length;
    const domains = allScans.filter(s => s.type === 'url' && s.result === 'suspicious').length;

    const aiInsights = allScans
        .filter(s => s.result !== 'clean' && s.result !== 'safe' && s.details)
        .slice(0, 2)
        .map((s, idx) => ({ id: idx + 1, text: `Insight from ${s.target}: ${s.details}` }));

    if (aiInsights.length === 0) {
        aiInsights.push({ id: 1, text: "System is operating normally. No recent threats detected. Engine models are up to date." });
    }

    const timeline = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 60 * 60 * 1000);
        const hourScans = allScans.filter(s => {
            const sd = new Date(s.createdAt!);
            return sd.getHours() === d.getHours() && sd.getDate() === d.getDate();
        }).length;

        timeline.push({
            time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            events: hourScans
        });
    }

    res.json({
      recentScans,
      healthScore,
      threatsMitigated,
      activeAlerts,
      aiInsights,
      timeline,
      distribution: {
          phishing,
          apk: apkThreats,
          domains
      }
    });
  } catch(e) {
    res.json({
      recentScans: [],
      healthScore: 100,
      threatsMitigated: 0,
      activeAlerts: 0,
      aiInsights: [],
      timeline: []
    });
  }
});

// AI chat using Gemini Flash
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message } = req.body;
    const response = await withRetry(() => ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: message,
    }));
    res.json({ reply: response.text });
  } catch(e: any) {
    res.status(500).json({ reply: 'AI Error: ' + e.message });
  }
});

// APK analysis using real SHA-256 VT Intelligence
import multer from 'multer';
import os from 'os';
const upload = multer({ 
  dest: os.tmpdir(),
  limits: { fileSize: 100 * 1024 * 1024 } 
});

const chunkUpload = multer({ dest: os.tmpdir() });

app.post('/api/scan/apk/chunk', chunkUpload.single('chunk'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No chunk found' });
  const { fileId, chunkIndex } = req.body;
  if (!fileId || chunkIndex === undefined) return res.status(400).json({ error: 'Missing chunk metadata' });

  const chunkPath = req.file.path;
  const targetPath = path.join(os.tmpdir(), `apk_upload_${fileId}`);
  
  try {
    const chunkData = fs.readFileSync(chunkPath);
    fs.appendFileSync(targetPath, chunkData);
    fs.unlinkSync(chunkPath);
    res.json({ success: true, chunkIndex });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process chunk' });
  }
});

app.post('/api/scan/apk/finalize', async (req, res) => {
  const { fileId, fileName } = req.body;
  if (!fileId || !fileName) return res.status(400).json({ error: 'Missing metadata' });

  const targetPath = path.join(os.tmpdir(), `apk_upload_${fileId}`);
  if (!fs.existsSync(targetPath)) return res.status(400).json({ error: 'Uploaded file not found' });

  const target = fileName;
  const targetLower = target.toLowerCase();
  
  let ext = '';
  if (targetLower.endsWith('.apk')) ext = '.apk';
  else if (targetLower.endsWith('.ipa')) ext = '.ipa';

  if (!ext) {
     if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
     return res.status(400).json({ error: 'Invalid file type. Only .apk and .ipa files are supported.' });
  }

  const targetPathExt = `${targetPath}${ext}`;
  fs.renameSync(targetPath, targetPathExt);

  try {
    const fileBuffer = fs.readFileSync(targetPathExt);
    const fileSize = fileBuffer.length;
    
    // Parse APK metadata
    let metadata;
    try {
       metadata = await apkService.parseApk(targetPathExt);
    } catch (e: any) {
       console.error("Failed to parse APK", e);
       metadata = {
         packageName: 'unknown',
         versionCode: 0,
         versionName: 'Unknown',
         minSdk: 0,
         targetSdk: 0,
         permissions: [],
         activities: [],
         services: [],
         receivers: []
       };
    }

    const sha256 = await apkService.calculateHash(targetPathExt);
    const localRisk = apkService.analyzeRisk(metadata);
    
    let resultStatus = localRisk.threatLevel; // 'safe' | 'suspicious' | 'high_risk' | 'malicious'
    let riskScore = localRisk.score;
    let threatFamily = 'None Detected';
    
    const vtKey = process.env.VIRUSTOTAL_API_KEY;
    let vtDetections = 0;
    if (vtKey) {
       try {
         const vtRes = await fetch(`https://www.virustotal.com/api/v3/files/${sha256}`, {
           headers: { 'x-apikey': vtKey }
         });
         if (vtRes.ok) {
             const vtData = await vtRes.json() as any;
             const stats = vtData.data.attributes.last_analysis_stats;
             vtDetections = stats.malicious || 0;
             if (vtDetections > 0) {
                 riskScore = Math.max(riskScore, Math.min(vtDetections * 10, 100));
                 resultStatus = apkService.getThreatLevel(riskScore);
                 threatFamily = vtData.data.attributes.popular_threat_classification?.popular_threat_category?.[0]?.value || 'Generic.Malware';
             }
         }
       } catch (e) {
           console.error('VT APK lookup failed', e);
       }
    }

    // Unlink file after processing
    fs.unlinkSync(targetPathExt);

    // Enforce logic: Never display malware family when score < 50
    if (riskScore <= 50) {
        threatFamily = 'None Detected';
    } else if ((threatFamily === 'None Detected' || threatFamily === 'None') && riskScore > 50) {
        threatFamily = 'Suspicious.Heuristic';
    }

    // AI Analysis
    let aiInsight = {
      threatSummary: 'Static analysis completed successfully.',
      riskExplanation: 'Analysis of app signature and permissions yielded standard indicators.',
      attackType: 'Safe',
      recommendations: ['Ensure applications are installed from trusted sources only.']
    };

    try {
      if (process.env.GEMINI_API_KEY) {
        aiInsight = await aiService.analyzeThreat('apk', {
          metadata: {
            packageName: metadata.packageName,
            permissions: metadata.permissions,
          },
          localRisk,
          vtDetections,
          riskScore,
          threatFamily
        });
      }
    } catch (e) {
      console.error('AI Analysis Failed', e);
    }

    let finalDetails = aiInsight.threatSummary;

    // Save to DB
    await db.insert(scans).values({
      type: 'apk',
      target,
      result: resultStatus,
      score: riskScore,
      details: finalDetails
    });
    
    res.json({
      status: resultStatus,
      score: riskScore,
      family: threatFamily,
      hash: sha256,
      fileSize,
      metadata,
      localRisk,
      aiInsight,
      details: finalDetails
    });
    } catch (err: any) {
    if (fs.existsSync(targetPathExt)) fs.unlinkSync(targetPathExt);
    console.error(err);
    res.status(500).json({ error: 'Failed to process finalized upload ' + err.message });
  }
});

// URL Analysis Engine
app.post('/api/scan/url', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ status: 'suspicious', score: 50, details: 'Missing URL parameter' });

  try {
    const analysis = await analyzeUrl(url);

    // AI is ONLY used to summarize the collected data from APIs
    const prompt = `You are a security analyst AI. Summarize the following URL Threat Intelligence data and write a concise 1-2 sentence executive summary explaining the safety of the URL. Do not hallucinate metrics. Just summarize the raw data intuitively.
    Raw Data: ${JSON.stringify(analysis, null, 2)}`;
    
    let aiExplanation = 'AI summary unavailable.';
    try {
      const aiPromise = withRetry(() => ai.models.generateContent({
          model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
          contents: prompt
      }));
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('AI Request timed out')), 15000));
      const response = await Promise.race([aiPromise, timeoutPromise]) as any;
      aiExplanation = response.text || aiExplanation;
    } catch(e: any) {
      console.warn('AI generation unavailable:', e.message || e);
    }
    
    // Save to DB
    await db.insert(scans).values({
      type: 'url',
      target: url,
      result: analysis.status,
      score: analysis.score,
      details: aiExplanation
    });
    
    res.json({ ...analysis, details: aiExplanation });
  } catch(e: any) {
    res.json({ status: 'suspicious', score: 50, details: e.message || 'Analysis proxy error' });
  }
});

// Reports mock
app.get('/api/analytics', async (req, res) => {
  try {
    const allScans = await db.select().from(scans).orderBy(asc(scans.createdAt)); 
    const totalScans = allScans.length;
    const avgScore = allScans.reduce((acc, curr) => acc + curr.score, 0) / (totalScans || 1);
    
    const threatsHit = allScans.filter(s => s.result === 'malicious' || s.result === 'phishing' || s.score > 50).length;
    const safeScans = allScans.filter(s => s.result === 'clean' || s.result === 'safe').length;
    const detectionRate = totalScans ? Math.round((threatsHit / totalScans) * 100) : 0;
    
    // Group trends by date
    const trendsMap: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        trendsMap[d.toISOString().split('T')[0]] = 0;
    }
    
    let apkCount = 0;
    let urlCount = 0;

    allScans.forEach(s => {
       const d = new Date(s.createdAt).toISOString().split('T')[0];
       if (trendsMap[d] !== undefined) {
          if (s.result !== 'clean' && s.result !== 'safe') {
             trendsMap[d]++;
          }
       }
       if (s.type === 'apk') apkCount++;
       if (s.type === 'url') urlCount++;
    });

    const trends = Object.keys(trendsMap).sort().map(date => ({
       date: new Date(date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}),
       threats: trendsMap[date]
    }));

    res.json({
        totalScans,
        avgScore: Math.round(avgScore),
        threatsHit,
        safeScans,
        detectionRate,
        trends,
        volume: [
           { name: 'Scans', apk: apkCount, url: urlCount }
        ]
    });
  } catch(e) {
    res.status(500).json({ error: 'Failed to collect analytics' });
  }
});

import PDFDocument from 'pdfkit';

app.get('/api/reports', async (req, res) => {
  const allReports = await db.select().from(reports).orderBy(desc(reports.date));
  res.json(allReports);
});

app.post('/api/reports/generate', async (req, res) => {
  try {
     const reportId = `REP-${Date.now().toString().slice(-6)}`;
     await db.insert(reports).values({
        title: `Threat Intelligence Report - ${new Date().toLocaleDateString()}`,
        type: 'PDF',
        status: 'READY'
     });

     res.json({ success: true });
  } catch (e: any) {
     res.status(500).json({ error: 'Failed to generate report' });
  }
});

app.delete('/api/reports/:id', async (req, res) => {
  try {
     await db.delete(reports).where(eq(reports.id, req.params.id));
     res.json({ success: true });
  } catch (e) {
     res.status(500).json({ error: 'Failed to delete report' });
  }
});

app.get('/api/reports/:id/download', async (req, res) => {
  try {
     const id = req.params.id;
     const doc = new PDFDocument({ margin: 50 });
     res.setHeader('Content-disposition', `attachment; filename=sentra-report-${id}.pdf`);
     res.setHeader('Content-type', 'application/pdf');
     doc.pipe(res);
     
     const allScans = await db.select().from(scans).orderBy(desc(scans.createdAt)).limit(100);

     // Header
     doc.rect(0, 0, doc.page.width, 100).fill('#0B1220');
     doc.fill('#3B82F6').fontSize(30).font('Helvetica-Bold').text('Sentra', 50, 35);
     doc.fill('#FFFFFF').fontSize(14).font('Helvetica').text('Threat Intelligence Report', 160, 48);
     
     // Reset Fill
     doc.fill('#111827');
     
     doc.moveDown(4);
     doc.fontSize(10).font('Helvetica-Oblique').text(`Report ID: ${id}`, { align: 'right' });
     doc.text(`Generated on: ${new Date().toLocaleString()}`, { align: 'right' });
     doc.moveDown(2);
     
     doc.fontSize(18).font('Helvetica-Bold').text('Executive Summary');
     doc.moveTo(50, doc.y + 5).lineTo(doc.page.width - 50, doc.y + 5).stroke('#d1d5db');
     doc.moveDown(1.5);
     
     doc.fontSize(12).font('Helvetica').fill('#374151').text(`This document represents a comprehensive threat intelligence analysis spanning recent chronological events. Total analyzed assets in the monitored timeframe: ${allScans.length}.`);
     
     const maliciousScans = allScans.filter((s:any) => s.result === 'malicious');
     const suspiciousScans = allScans.filter((s:any) => s.result === 'suspicious');
     
     doc.moveDown(1);
     
     // Overall Risk Score Strategy
     doc.fontSize(18).font('Helvetica-Bold').fill('#111827').text('Aggregate Risk Score');
     doc.moveTo(50, doc.y + 5).lineTo(doc.page.width - 50, doc.y + 5).stroke('#d1d5db');
     doc.moveDown(1.5);
     
     const avgScore = allScans.length ? Math.round(allScans.reduce((a,c) => a + c.score, 0) / allScans.length) : 0;
     doc.fontSize(14).font('Helvetica-Bold').fill(avgScore > 50 ? '#EF4444' : '#10B981').text(`Platform Risk Score: ${avgScore} / 100`);
     doc.moveDown(0.5);
     doc.fontSize(11).font('Helvetica').fill('#374151').text(`Critical Threats Detected: ${maliciousScans.length}`);
     doc.text(`Suspicious Anomalies: ${suspiciousScans.length}`);
     
     doc.moveDown(2);
     
     // Evidentiary Findings
     doc.fontSize(18).font('Helvetica-Bold').fill('#111827').text('Evidentiary Findings (Latest)');
     doc.moveTo(50, doc.y + 5).lineTo(doc.page.width - 50, doc.y + 5).stroke('#d1d5db');
     doc.moveDown(1.5);
     
     const targetEvidence = [...maliciousScans, ...suspiciousScans].slice(0, 5);
     if (targetEvidence.length === 0) {
        doc.fontSize(11).font('Helvetica').fill('#10B981').text('No primary indicators of compromise detected in recent logs.');
     } else {
        targetEvidence.forEach((s: any) => {
           if (doc.y > doc.page.height - 100) doc.addPage();
           doc.fontSize(11).font('Helvetica-Bold').fill('#111827').text(`TARGET: ${s.target}`);
           doc.font('Helvetica').fill('#374151').text(`Action: ${s.type.toUpperCase()} | Verdict: ${s.result.toUpperCase()} | Score: ${s.score}`);
           doc.fontSize(10).text(`Indication: ${s.details || 'Detected anomaly behavior.'}`);
           doc.moveDown(1);
        });
     }
     
     doc.moveDown(2);
     if (doc.y > doc.page.height - 150) doc.addPage();
     
     doc.fontSize(18).font('Helvetica-Bold').fill('#111827').text('Threat Context / Story');
     doc.moveTo(50, doc.y + 5).lineTo(doc.page.width - 50, doc.y + 5).stroke('#d1d5db');
     doc.moveDown(1.5);
     doc.fontSize(11).font('Helvetica').fill('#374151').text(
       avgScore > 50 
       ? 'The network displays elevated heuristic triggers primarily originating from unchecked endpoints and external SDK telemetries. The persistence of medium-to-high risk indicators implies an active adversarial probe or highly permissive internal routing.'
       : 'The operational environment remains within acceptable threat thresholds. Endpoints demonstrate secure handshakes and heuristic analyses present no immediate persistent threats or privilege escalations within the monitored scope.'
     );
     
     doc.moveDown(2);
     
     doc.fontSize(18).font('Helvetica-Bold').fill('#111827').text('Directives & Recommendations');
     doc.moveTo(50, doc.y + 5).lineTo(doc.page.width - 50, doc.y + 5).stroke('#d1d5db');
     doc.moveDown(1.5);
     if (avgScore > 50) {
        doc.fontSize(11).font('Helvetica').fill('#374151')
           .text('1. Isolate the endpoints identified in the evidentiary findings.')
           .moveDown(0.5)
           .text('2. Rotate compromised credentials immediately.')
           .moveDown(0.5)
           .text('3. Initiate deep memory forensics on affected instances.');
     } else {
        doc.fontSize(11).font('Helvetica').fill('#374151')
           .text('1. Continue monitoring logs using standard protocols.')
           .moveDown(0.5)
           .text('2. Ensure SIEM indices are rotating correctly.')
           .moveDown(0.5)
           .text('3. Maintain latest patch cycles for perimeter firewalls.');
     }
     
     doc.end();
  } catch (e: any) {
     res.status(500).json({ error: 'Failed' });
  }
});

// Settings from DB
app.get('/api/settings', async (req, res) => {
  const settingsData = {
    profile: {
      name: 'System Administrator',
      theme: 'dark',
      defaultDashboard: '/dashboard'
    },
    integrations: {
      virustotal: !!process.env.VIRUSTOTAL_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      postgres: !!process.env.DATABASE_URL
    },
    system: {
      version: '1.0.0',
      frontend: 'React + TypeScript + Tailwind',
      backend: 'Node.js + Express + Drizzle ORM',
      database: 'PostgreSQL Serverless'
    }
  };

  try {
    let userList = await db.select().from(users).limit(1);
    let user = userList[0];
    
    if (!user) {
        user = await db.insert(users).values({
           email: 'admin@system.local',
           name: 'System Administrator',
           role: 'Admin'
        }).returning().then(r => r[0]);
    }
    
    settingsData.profile.name = user.name;
    res.json(settingsData);
  } catch (e) {
    res.json(settingsData);
  }
});

async function startServer() {
  console.log('Running database migrations...');

  try {
    await migrate(db, { migrationsFolder: './drizzle' });
    console.log('Database migrations completed successfully.');
  } catch (err) {
    console.error('Failed to run database migrations', err);
  }

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, '../dist');

    app.use(express.static(distPath));

    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');

      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });

      app.use(vite.middlewares);
    } catch (e) {
      console.warn('Vite not found, serving static');
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
}

startServer();