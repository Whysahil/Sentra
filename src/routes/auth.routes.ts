import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';
import { users } from '../models/schema';
import { eq } from 'drizzle-orm';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { z } from 'zod';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().optional(),
});

authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, fullName } = registerSchema.parse(req.body);
    
    // Check if user exists
    const existingUsers = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingUsers.length > 0) {
      return res.status(409).json({ status: 'error', message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await db.insert(users).values({
      email,
      passwordHash,
      fullName,
    }).returning({ id: users.id, email: users.email });

    res.status(201).json({ status: 'success', data: newUser[0] });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
       return res.status(400).json({ status: 'error', errors: err.issues });
    }
    logger.error('Registration error', err);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
});

authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = result[0];

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      status: 'success',
      data: {
        token,
        user: { id: user.id, email: user.email, fullName: user.fullName }
      }
    });

  } catch (err: any) {
    if (err instanceof z.ZodError) {
       return res.status(400).json({ status: 'error', errors: err.issues });
    }
    logger.error('Login error', err);
    res.status(500).json({ status: 'error', message: 'Internal Server Error' });
  }
});
