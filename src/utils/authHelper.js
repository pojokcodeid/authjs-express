import pool from "../db.js";
import bcrypt from "bcrypt";

/**
 * authenticateUser: helper to verify email + password against DB.
 * returns user object on success (without password), or null on failure.
 */
export async function authenticateUser(email, plainPassword) {
  if (!email || !plainPassword) return null;
  const [rows] = await pool.query(
    "SELECT id, name, email, password FROM users WHERE email = ?",
    [email],
  );
  const user = rows[0];
  if (!user) return null;
  const ok = await bcrypt.compare(plainPassword, user.password);
  if (!ok) return null;
  return { id: user.id, name: user.name, email: user.email };
}
