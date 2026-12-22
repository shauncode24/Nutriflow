import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { startSession, endSession, readSession, SESSION_COOKIE } from "../middleware/auth.js";

const WRONG_CREDENTIALS = "Wrong username or password.";
// Compared against when the username is unknown, so both failures take as long.
const DUMMY_HASH = bcrypt.hashSync("no such user", 10);

export const register = async (req, res) => {
  const { username, pass } = req.valid.body;
  const hash = await bcrypt.hash(pass, 10);

  try {
    await pool.query("INSERT INTO users (username, password_hash) VALUES ($1, $2)", [username, hash]);
  } catch (error) {
    // unique_violation
    if (error.code === "23505") return res.status(409).json({ error: "That username is already taken." });
    throw error;
  }
  res.status(201).json({ message: "User registered successfully" });
};

export const login = async (req, res) => {
  const { username, pass } = req.valid.body;
  const { rows } = await pool.query(
    "SELECT id, username, password_hash, token_version FROM users WHERE lower(username) = lower($1)",
    [username]
  );
  const user = rows[0];

  const valid = await bcrypt.compare(pass, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) return res.status(401).json({ error: WRONG_CREDENTIALS });

  startSession(res, user.id, user.token_version);
  res.json({ name: user.username });
};

export const me = async (req, res) => {
  const { rows } = await pool.query("SELECT id, username FROM users WHERE id = $1", [req.userId]);
  if (!rows[0]) {
    endSession(res);
    return res.status(401).json({ error: "Please sign in." });
  }
  res.json({ id: rows[0].id, name: rows[0].username });
};

// Ends every session of this user, so a copy of the cookie is no use afterwards.
export const logout = async (req, res) => {
  const session = readSession(req.cookies?.[SESSION_COOKIE]);
  if (session) {
    await pool.query("UPDATE users SET token_version = token_version + 1 WHERE id = $1 AND token_version = $2", [
      session.userId,
      session.version,
    ]);
  }
  endSession(res);
  res.json({ message: "Signed out" });
};

const hasPassword = async (userId, pass) => {
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id = $1", [userId]);
  return bcrypt.compare(pass, rows[0]?.password_hash ?? DUMMY_HASH);
};
// Not 401, which the app reads as an ended session.
const wrongPassword = (res) => res.status(400).json({ error: "That is not your current password.", field: "pass" });

export const changePassword = async (req, res) => {
  const { pass, newPass } = req.valid.body;
  if (!(await hasPassword(req.userId, pass))) return wrongPassword(res);

  const { rows } = await pool.query(
    "UPDATE users SET password_hash = $2, token_version = token_version + 1 WHERE id = $1 RETURNING token_version",
    [req.userId, await bcrypt.hash(newPass, 10)]
  );
  // The other devices are signed out; this one stays in.
  startSession(res, req.userId, rows[0].token_version);
  res.json({ message: "Password changed" });
};

// Everything belonging to the account goes with it.
export const deleteAccount = async (req, res) => {
  if (!(await hasPassword(req.userId, req.valid.body.pass))) return wrongPassword(res);
  await pool.query("DELETE FROM users WHERE id = $1", [req.userId]);
  endSession(res);
  res.json({ message: "Account deleted" });
};
