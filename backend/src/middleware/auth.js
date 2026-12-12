import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const SESSION_COOKIE = "nf_session";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;
// Browsers accept Secure cookies on http://localhost, so this needs no development switch.
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };

export function startSession(res, userId) {
  const token = jwt.sign({}, env.jwtSecret, { subject: String(userId), expiresIn: MAX_AGE_SECONDS });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE_SECONDS * 1000 });
}

export const endSession = (res) => res.clearCookie(SESSION_COOKIE, cookieOptions);

export const requireAuth = (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return res.status(401).json({ error: "Please sign in." });

  try {
    const { sub } = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    const userId = Number(sub);
    if (!Number.isInteger(userId)) throw new Error("No user in token");
    req.userId = userId;
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
  next();
};
