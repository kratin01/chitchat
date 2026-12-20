import jwt from "jsonwebtoken";
import User from "../models/user.models.js";

export default async function protectRoute(req, res, next) {
  const expired = () => res.status(401).json({ error: "Please sign in again." });
  let userId;
  try {
    userId = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET, { algorithms: ["HS256"] }).userId;
  } catch { return expired(); }
  if (!userId) return expired();
  try {
    req.user = await User.findById(userId).select("+googleSub");
    if (!req.user) return expired();
    next();
  } catch {
    res.status(503).json({ error: "Couldn’t load your account. Please retry." });
  }
}
