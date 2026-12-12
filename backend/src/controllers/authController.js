import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { startSession, endSession } from "../middleware/auth.js";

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
  const { rows } = await pool.query("SELECT id, username, password_hash FROM users WHERE username = $1", [username]);
  const user = rows[0];

  const valid = await bcrypt.compare(pass, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) return res.status(401).json({ error: WRONG_CREDENTIALS });

  startSession(res, user.id);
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

export const logout = (req, res) => {
  endSession(res);
  res.json({ message: "Signed out" });
};
