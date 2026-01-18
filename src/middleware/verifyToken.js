import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export default function verifyToken(req, res, next) {
  // Sekarang hanya membaca token dari cookie HttpOnly
  const token = req.cookies?.token || null;

  if (!token)
    return res.status(401).json({ message: "Missing token (cookie)" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
