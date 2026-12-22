// Counts are held in memory, so they reset on restart and are per server instance.
import { rateLimit } from "express-rate-limit";

const limiter = (minutes, limit, options = {}) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a few minutes and try again." },
    ...options,
  });

const byUser = (req) => String(req.userId);

// Only failed sign-ins count.
export const loginLimit = limiter(15, 10, { skipSuccessfulRequests: true });
export const registerLimit = limiter(60, 10);
// These need requireAuth before them.
// Only wrong passwords count, on changing a password or deleting an account.
export const passwordLimit = limiter(15, 10, { skipSuccessfulRequests: true, keyGenerator: byUser });
// The search runs while someone types, so it allows more.
export const writeLimit = limiter(1, 60, { keyGenerator: byUser });
export const searchLimit = limiter(1, 120, { keyGenerator: byUser });
export const resolveLimit = limiter(1, 30, { keyGenerator: byUser });
export const reportLimit = limiter(60, 10, { keyGenerator: byUser });
export const exerciseLimit = limiter(1, 60, { keyGenerator: byUser });
// Cached results count too.
export const insightLimit = limiter(10, 30, { keyGenerator: byUser });
