/**
 * with-timeout.ts
 * Resolve with a fallback when a promise takes too long (pure, no DOM or chrome.*)
 */

/**
 * Resolves with the promise's value, or with `fallback` if it has not settled after `ms`.
 * Rejections are passed through unchanged.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
