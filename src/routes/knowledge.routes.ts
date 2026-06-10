import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import { knowledgeBaseService } from '../services/knowledge.service';
import { z } from 'zod';
import { logger } from '../utils/logger';

export const knowledgeRouter = Router();

const searchSchema = z.object({
  query: z.string().min(3, 'Query must be at least 3 characters long'),
  nResults: z.number().int().min(1).max(10).default(3).optional(),
});

knowledgeRouter.use(authenticateToken);

knowledgeRouter.post('/search', async (req: AuthRequest, res: Response) => {
  try {
    const { query, nResults } = searchSchema.parse(req.body);

    const results = await knowledgeBaseService.search(query, nResults);

    res.status(200).json({
      status: 'success',
      data: {
        query,
        results
      }
    });

  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ status: 'error', errors: err.issues });
    }
    
    logger.error('Knowledge Base search error:', err);
    
    if (err.message && err.message.includes('GEMINI_API_KEY')) {
      return res.status(503).json({ status: 'error', message: 'Embedding service unavailable. GEMINI_API_KEY may be missing.' });
    }

    res.status(500).json({ status: 'error', message: 'Internal Server Error during search' });
  }
});
