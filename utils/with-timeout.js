/**
 * with-timeout.ts
 * Resolve with a fallback when a promise takes too long (pure, no DOM or chrome.*)
 */
/**
 * Resolves with the promise's value, or with `fallback` if it has not settled after `ms`.
 * Rejections are passed through unchanged.
 */
export function withTimeout(promise, ms, fallback) {
    let timer;
    const timeout = new Promise((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
