import express from "express";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
dotenv.config();

import pool from "./db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import authHandler from "./auth.js";
import { authenticateUser } from "./utils/authHelper.js";
import verifyToken from "./middleware/verifyToken.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());

// mount Auth.js endpoints at /api/auth (e.g., POST /api/auth/signin)
app.use("/api/auth", authHandler);

const COOKIE_NAME = "token";
const COOKIE_MAX_AGE = Number(
  process.env.JWT_COOKIE_MAX_AGE_MS || 1000 * 60 * 60,
); // default 1 hour

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // set true in production (HTTPS)
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  };
}

/**
 * POST /api/register
 * body: { name, email, password }
 */
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "email and password required" });

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );
    if (existing.length)
      return res.status(409).json({ message: "Email already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name || null, email, hashed],
    );

    return res.status(201).json({ id: result.insertId, email });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /api/login
 * body: { email, password }
 * Sets HttpOnly cookie with JWT and returns user info (no token in body)
 */
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await authenticateUser(email, password);
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const payload = { id: user.id, email: user.email, name: user.name };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    });

    // Set cookie (HttpOnly) only — token not returned in body
    res.cookie(COOKIE_NAME, token, cookieOptions());

    return res.json({ user: payload });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /api/logout
 * Clears the token cookie
 */
app.post("/api/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  return res.json({ message: "Logged out" });
});

/**
 * GET /api/protected
 * Protected route example - token read from cookie automatically
 */
app.get("/api/protected", verifyToken, (req, res) => {
  res.json({ message: "You accessed a protected route", user: req.user });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log("Auth endpoints mounted at /api/auth (Auth.js)");
});
