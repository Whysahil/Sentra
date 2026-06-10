import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
import { withRetry } from './utils/retry.js';
dotenv.config();

async function test() {
    console.log('key:', process.env.GEMINI_API_KEY ? 'exists' : 'missing');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    try {
        const response = await withRetry(() => ai.models.generateContent({
            model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
            contents: 'hello'
        }));
        console.log('Success:', response.text);
    } catch (e: any) {
        console.error('Error:', e.message);
    }
}
test();
