import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { withRetry } from '../utils/retry.js';

export interface ThreatAnalysisResponse {
  threatSummary: string;
  riskExplanation: string;
  attackType: string;
  recommendations: string[];
}

export class AIService {
  private aiClient: GoogleGenAI | null = null;

  private getModel() {
    if (!this.aiClient) {
      const key = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
      if (!key) {
        throw new Error('GEMINI_API_KEY environment variable is required for AI security analysis.');
      }
      this.aiClient = new GoogleGenAI({ apiKey: key });
    }
    return this.aiClient;
  }

  /**
   * Defines the prompt engineering strategy for FraudShield AI.
   * Leverages Structured Outputs to guarantee the correct JSON response format.
   */
  async analyzeThreat(
    contextType: 'apk' | 'url' | 'sms' | 'notification',
    data: any,
    userMessage?: string
  ): Promise<ThreatAnalysisResponse> {
    const ai = this.getModel();

    const systemInstruction = `You are FraudShield AI, a Principal Cybersecurity Architect and Mobile Security Expert.
Your task is to analyze the provided ${contextType.toUpperCase()} scan data and accurately determine the threat landscape.

Output your response strictly as a JSON object matching the requested schema. Ensure your tone is highly professional, objective, and authoritative. Provide clear and actionable security intelligence.`;

    const prompt = `
Context Type: ${contextType.toUpperCase()} Analysis
Scan Data: ${JSON.stringify(data, null, 2)}
User Query: ${userMessage || 'Provide a detailed threat analysis and extraction of indicators of compromise.'}

Analyze the provided data thoroughly and return the structured JSON response.`;

    try {
      const response = await withRetry(() => ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              threatSummary: {
                type: 'STRING',
                description: 'A concise 1-2 sentence summary of the threat.',
              },
              riskExplanation: {
                type: 'STRING',
                description: 'Detailed explanation of why this file/message/url is dangerous or safe.',
              },
              attackType: {
                type: 'STRING',
                description: 'Categorized attack vector (e.g., Phishing, Malware, Overlay Attack, Safe).',
              },
              recommendations: {
                type: 'ARRAY',
                items: {
                  type: 'STRING',
                },
                description: 'Actionable steps for the user or system administrator to mitigate the risk.',
              },
            },
            required: ['threatSummary', 'riskExplanation', 'attackType', 'recommendations'],
          },
          temperature: 0.1, // Low temperature for high precision/consistency in security analysis
        },
      }));

      return JSON.parse(response.text || '{}') as ThreatAnalysisResponse;
    } catch (error) {
      logger.error('Gemini AI analysis failed:', error);
      throw error;
    }
  }
}

export const aiService = new AIService();
