export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3, initialDelay = 1000): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      // Check for 503 or 429
      if (attempt >= maxRetries || !error?.message?.includes('503') && !error?.message?.includes('429')) {
        throw error;
      }
      const delay = initialDelay * Math.pow(2, attempt - 1);
      console.warn(`Retry attempt ${attempt} for AI generation (delay: ${delay}ms) after error: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error('Unreachable');
}
