/**
 * Zero-dependency In-Memory Sliding Window Rate Limiter
 */
function createRateLimiter({ windowMs, max, keyGenerator, message }) {
  const hits = new Map(); // key -> [timestamps]

  // Periodic cleanup to avoid memory accumulation
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter(t => now - t < windowMs);
      if (valid.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, valid);
      }
    }
  }, 5 * 60 * 1000);

  // Don't keep Node process alive just for cleanup interval
  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }

  const middleware = (req, res, next) => {
    const key = keyGenerator ? keyGenerator(req) : (req.ip || req.connection?.remoteAddress || 'unknown');
    const now = Date.now();
    const timestamps = hits.get(key) || [];
    const valid = timestamps.filter(t => now - t < windowMs);

    if (valid.length >= max) {
      const oldest = valid[0];
      const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
      res.setHeader('Retry-After', retryAfterSec);
      return res.status(429).json({
        error: message || 'Too many requests, please try again later.',
        retryAfterSeconds: retryAfterSec
      });
    }

    valid.push(now);
    hits.set(key, valid);
    next();
  };

  middleware.reset = () => hits.clear();
  return middleware;
}

// 1. Auth limiter: max 15 requests per 15 minutes per IP
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyGenerator: (req) => req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'client_ip',
  message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.'
});

// 2. SOS limiter: max 5 requests per 10 minutes per user
const sosLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => (req.user && (req.user.id || req.user._id)) || req.ip || 'sos_user',
  message: 'SOS trigger limit reached (max 5 alerts per 10 minutes). Please contact BMSCE security hotline (+91 80 2662 2130) directly in an immediate emergency.'
});

function resetRateLimits() {
  authLimiter.reset();
  sosLimiter.reset();
}

module.exports = {
  createRateLimiter,
  authLimiter,
  sosLimiter,
  resetRateLimits
};
