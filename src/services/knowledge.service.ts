import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { withRetry } from '../utils/retry.js';

export interface ThreatKnowledge {
  id: string;
  category: string;
  title: string;
  content: string;
}

export interface SearchResult {
  id: string;
  document: string;
  metadata: Record<string, any>;
  distance: number;
}

const SEED_DATA: ThreatKnowledge[] = [
  {
    id: 'threat_bt_01',
    category: 'Banking Trojans',
    title: 'Overlay Attacks',
    content: 'Banking trojans often use overlay attacks. They detect when a targeted banking app is launched and immediately draw a transparent or identical-looking window over it to capture login credentials.'
  },
  {
    id: 'threat_sp_01',
    category: 'Spyware',
    title: 'Accessibility Service Abuse',
    content: 'Advanced spyware abuses Android Accessibility Services to read screen contents, capture keystrokes, and intercept SMS messages for 2FA bypass.'
  },
  {
    id: 'threat_ad_01',
    category: 'Adware',
    title: 'Out-of-context Ads',
    content: 'Malicious adware displays full-screen advertisements even when the host application is closed, often hiding its launcher icon to prevent uninstallation.'
  },
  {
    id: 'threat_ph_01',
    category: 'Phishing',
    title: 'Homograph Attacks',
    content: 'Phishing URLs often use Internationalized Domain Name (IDN) homograph attacks, replacing Latin characters with visually identical Cyrillic characters to spoof legitimate banking domains.'
  },
  {
    id: 'threat_rw_01',
    category: 'Ransomware',
    title: 'Device Encryption',
    content: 'Mobile ransomware typically locks the device screen or encrypts user files on external storage, demanding cryptocurrency payment for decryption keys.'
  },
  {
    id: 'threat_sm_01',
    category: 'Scam Messages',
    title: 'Urgency and Link Shorteners',
    content: 'Scam SMS messages (Smishing) create artificial urgency (e.g., "Account Blocked") and use URL shorteners like bit.ly to obscure the final malicious destination.'
  }
];

export class KnowledgeBaseService {
  private aiClient: GoogleGenAI | null = null;
  private localVectorStore: Array<{ id: string, embedding: number[], metadata: any, document: string }> = [];

  constructor() {}

  private getGenAI() {
    if (!this.aiClient) {
      const key = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
      if (!key) {
         throw new Error('GEMINI_API_KEY is required for embedding generation.');
      }
      this.aiClient = new GoogleGenAI({ apiKey: key });
    }
    return this.aiClient;
  }

  async getEmbedding(text: string): Promise<number[]> {
    const ai = this.getGenAI();
    try {
      const response = await withRetry(() => ai.models.embedContent({
        model: 'text-embedding-004',
        contents: text,
      }));
      if (!response.embeddings || response.embeddings.length === 0 || !response.embeddings[0].values) {
          throw new Error('Failed to generate embedding');
      }
      return response.embeddings[0].values;
    } catch (err: any) {
      if (err.message && err.message.includes("is not found for API version v1beta")) {
         // Fallback to older embedding model if text-embedding-004 isn't available
         const response = await withRetry(() => ai.models.embedContent({
           model: 'embedding-001',
           contents: text,
         }));
         return response.embeddings![0].values!;
      }
      throw err;
    }
  }

  async initCollection() {
     await this.seedLocalStore();
  }

  private async seedLocalStore() {
    if (this.localVectorStore.length > 0) return; // Already seeded
    logger.info('Seeding in-memory vector knowledge base (ChromaDB has been removed)...');
    
    for (const data of SEED_DATA) {
      try {
        const embedding = await this.getEmbedding(data.content);
        this.localVectorStore.push({
          id: data.id,
          embedding,
          metadata: { category: data.category, title: data.title },
          document: data.content
        });
      } catch (err) {
         logger.warn('Failed to embed seed data. Ensure GEMINI_API_KEY is valid.', err);
         break;
      }
    }
    logger.info('In-memory knowledge base seeding complete.');
  }

  async search(query: string, nResults: number = 3): Promise<SearchResult[]> {
    if (this.localVectorStore.length === 0) {
      await this.initCollection();
    }
    
    let queryEmbedding: number[];
    try {
      queryEmbedding = await this.getEmbedding(query);
    } catch (e) {
      logger.warn('Using empty embedding fallback for search error', e);
      return [];
    }

    const scoredDocs = this.localVectorStore.map(doc => {
      const score = this.cosineSimilarity(queryEmbedding, doc.embedding);
      return {
        id: doc.id,
        document: doc.document,
        metadata: doc.metadata,
        distance: 1 - score // Convert similarity to distance
      };
    });

    scoredDocs.sort((a, b) => a.distance - b.distance);
    return scoredDocs.slice(0, nResults);
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const knowledgeBaseService = new KnowledgeBaseService();
