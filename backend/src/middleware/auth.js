import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import pool from "../config/db.js";
import { writeLimit } from "./rateLimit.js";

export const SESSION_COOKIE = "nf_session";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
// Browsers accept Secure cookies on http://localhost, so this needs no development switch.
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };

export function startSession(res, userId, version) {
  const token = jwt.sign({ v: version }, env.jwtSecret, { subject: String(userId), expiresIn: MAX_AGE_SECONDS });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE_SECONDS * 1000 });
}

export const endSession = (res) => res.clearCookie(SESSION_COOKIE, cookieOptions);

// Who the cookie names, or null if it is forged or out of date. Cookies from before versions count as 0.
export function readSession(token) {
  try {
    const { sub, v = 0 } = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    const userId = Number(sub);
    return Number.isInteger(userId) ? { userId, version: v } : null;
  } catch {
    return null;
  }
}

export const requireAuth = async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return res.status(401).json({ error: "Please sign in." });

  const session = readSession(token);
  const user =
    session && (await pool.query("SELECT token_version FROM users WHERE id = $1", [session.userId])).rows[0];
  // Signed out, password changed or account deleted since the cookie was issued.
  if (!user || user.token_version !== session.version) {
    endSession(res);
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
  req.userId = session.userId;
  // Everything that changes data shares one allowance per person.
  if (req.method === "GET") return next();
  return writeLimit(req, res, next);
};
