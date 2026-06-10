import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export class VirusTotalService {
  private get apiKey() {
    return process.env.VIRUSTOTAL_API_KEY || '';
  }

  async scanUrl(url: string): Promise<{ isMalicious: boolean; maliciousVotes: number; totalVotes: number }> {
    if (!this.apiKey) {
      logger.warn('No VirusTotal API Key found, skipping VT scan');
      return { isMalicious: false, maliciousVotes: 0, totalVotes: 0 };
    }

    try {
      const encodedUrl = Buffer.from(url).toString('base64').replace(/=/g, '');
      const response = await axios.get(`https://www.virustotal.com/api/v3/urls/${encodedUrl}`, {
        headers: {
          'x-apikey': this.apiKey
        }
      });

      const stats = response.data?.data?.attributes?.last_analysis_stats;
      if (stats) {
        const maliciousVotes = (stats.malicious || 0) + (stats.suspicious || 0);
        const totalVotes = maliciousVotes + (stats.harmless || 0) + (stats.undetected || 0);
        return {
          isMalicious: maliciousVotes > 2,
          maliciousVotes,
          totalVotes
        };
      }
      return { isMalicious: false, maliciousVotes: 0, totalVotes: 0 };
    } catch (e: any) {
      // If VT fails or hasn't scanned it before, just fail silently back to heuristic
      logger.warn('VirusTotal API error', e.message);
      return { isMalicious: false, maliciousVotes: 0, totalVotes: 0 };
    }
  }
}

export const vtService = new VirusTotalService();
