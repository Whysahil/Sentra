import AppInfoParser from 'app-info-parser';
import crypto from 'crypto';
import fs from 'fs';

export interface ApkMetadata {
  packageName: string;
  versionCode: number;
  versionName: string;
  minSdk: number;
  targetSdk: number;
  permissions: string[];
  activities: string[];
  services: string[];
  receivers: string[];
}

export type PermissionRiskLevel = 'Normal' | 'Dangerous' | 'Critical';

export interface PermissionDetail {
  name: string;
  riskLevel: PermissionRiskLevel;
  explanation: string;
}

export type ThreatLevel = 'safe' | 'suspicious' | 'high_risk' | 'malicious';

export interface RiskAnalysisResult {
  score: number; // 0-100
  threatLevel: ThreatLevel;
  findings: string[];
  categorizedPermissions: PermissionDetail[];
}

const CRITICAL_PERMISSIONS: Record<string, string> = {
  'android.permission.BIND_ACCESSIBILITY_SERVICE': 'Allows app to monitor user interactions, often abused by malware to steal credentials.',
  'android.permission.SYSTEM_ALERT_WINDOW': 'Allows app to draw over other apps, often used for overlay attacks.',
  'android.permission.BIND_DEVICE_ADMIN': 'Grants device administrator rights, making the app hard to uninstall.',
  'android.permission.REQUEST_INSTALL_PACKAGES': 'Allows app to install other applications without user consent.',
};

const DANGEROUS_PERMISSIONS: Record<string, string> = {
  'android.permission.SEND_SMS': 'Can send SMS messages, which could cost money.',
  'android.permission.READ_SMS': 'Can read SMS messages, potentially stealing 2FA codes.',
  'android.permission.RECEIVE_SMS': 'Can monitor incoming SMS messages.',
  'android.permission.READ_CONTACTS': 'Access to user contacts data.',
  'android.permission.READ_CALL_LOG': 'Access to call history.',
  'android.permission.RECORD_AUDIO': 'Can record microphone context.',
  'android.permission.CAMERA': 'Can access the camera.',
  'android.permission.ACCESS_FINE_LOCATION': 'Precise location tracking.',
  'android.permission.READ_EXTERNAL_STORAGE': 'Can read personal files.',
  'android.permission.WRITE_EXTERNAL_STORAGE': 'Can write/modify personal files.',
  'android.permission.INSTALL_PACKAGES': 'Can silently install packages.'
};

export class ApkService {
  async parseApk(filePath: string): Promise<ApkMetadata> {
    const parser = new AppInfoParser(filePath);
    const result = await parser.parse();

    const packageName = result.package;
    const versionCode = result.versionCode || 0;
    const versionName = result.versionName || 'Unknown';
    const minSdk = result.usesSdk ? result.usesSdk.minSdkVersion : 0;
    const targetSdk = result.usesSdk ? result.usesSdk.targetSdkVersion : 0;
    
    const permissions = result.usesPermissions ? result.usesPermissions.map((p: any) => p.name) : [];
    
    const activities: string[] = [];
    const services: string[] = [];
    const receivers: string[] = [];

    if (result.application) {
      if (result.application.activities) {
        result.application.activities.forEach((act: any) => activities.push(act.name));
      }
      if (result.application.services) {
        result.application.services.forEach((srv: any) => services.push(srv.name));
      }
      if (result.application.receivers) {
        result.application.receivers.forEach((rec: any) => receivers.push(rec.name));
      }
    }

    return {
      packageName,
      versionCode: Number(versionCode),
      versionName,
      minSdk: Number(minSdk) || 0,
      targetSdk: Number(targetSdk) || 0,
      permissions,
      activities,
      services,
      receivers
    };
  }

  async calculateHash(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      stream.on('error', err => reject(err));
      stream.on('data', chunk => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
    });
  }

  getThreatLevel(score: number): ThreatLevel {
    if (score <= 20) return 'safe';
    if (score <= 50) return 'suspicious';
    if (score <= 75) return 'high_risk';
    return 'malicious';
  }

  analyzeRisk(metadata: ApkMetadata): RiskAnalysisResult {
    let score = 0;
    const findings: string[] = [];
    const categorizedPermissions: PermissionDetail[] = [];

    metadata.permissions.forEach(p => {
      if (CRITICAL_PERMISSIONS[p]) {
        score += 25;
        categorizedPermissions.push({ name: p, riskLevel: 'Critical', explanation: CRITICAL_PERMISSIONS[p] });
      } else if (DANGEROUS_PERMISSIONS[p]) {
        score += 10;
        categorizedPermissions.push({ name: p, riskLevel: 'Dangerous', explanation: DANGEROUS_PERMISSIONS[p] });
      } else {
        categorizedPermissions.push({ name: p, riskLevel: 'Normal', explanation: 'Standard system permission.' });
      }
    });

    if (metadata.targetSdk > 0 && metadata.targetSdk < 28) {
      score += 15;
      findings.push(`Target SDK is outdated (${metadata.targetSdk}), missing modern security protections.`);
    }

    if (
      metadata.permissions.includes('android.permission.BIND_ACCESSIBILITY_SERVICE') && 
      metadata.permissions.includes('android.permission.SYSTEM_ALERT_WINDOW')
    ) {
      score += 30; // Extra penalty for overlay + accessibility combination (banking trojan pattern)
      findings.push(`Banking trojan pattern: Accessibility Services + System Alert Window Overlay detected.`);
    }

    const smsPermissions = metadata.permissions.filter(p => p.includes('SMS'));
    if (smsPermissions.length >= 2) {
      score += 20;
      findings.push(`SMS Interception capability identified.`);
    }

    score = Math.min(score, 100);

    return {
      score,
      threatLevel: this.getThreatLevel(score),
      findings,
      categorizedPermissions
    };
  }
}

export const apkService = new ApkService();

