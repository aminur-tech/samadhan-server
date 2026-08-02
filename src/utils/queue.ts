export interface RetryableJob<T> {
  name: string;
  run: () => Promise<T>;
  retries?: number;
  timeoutMs?: number;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms`)), timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

export async function runWithRetry<T>({ name, run, retries = 1, timeoutMs = 60000 }: RetryableJob<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await (timeoutMs > 0 ? withTimeout(run(), timeoutMs) : run());
    } catch (error) {
      lastError = error;
      if (attempt >= retries) {
        throw new Error(`Queue job failed (${name}): ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Queue job failed (${name})`);
}
