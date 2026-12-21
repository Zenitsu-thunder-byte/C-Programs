export function createRateLimiter() {
  const buckets = new Map();

  function consume(key, { limit, windowMs }) {
    const now = Date.now();
    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: now + windowMs };
    }
    current.count += 1;
    if (current.count > limit) return { allowed: false, remaining: 0, resetAt: current.resetAt };
    return { allowed: true, remaining: Math.max(0, limit - current.count), resetAt: current.resetAt };
  }

  function cleanup() {
    const now = Date.now();
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
  }

  return { consume, cleanup };
}
