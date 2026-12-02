/**
 * debounce.ts
 * Delay a function until calls stop for `waitMs`; only the last call runs
 */
export function debounce(fn, waitMs) {
    let timer = null;
    return (...args) => {
        if (timer !== null)
            clearTimeout(timer);
        timer = setTimeout(() => {
            timer = null;
            fn(...args);
        }, waitMs);
    };
}
