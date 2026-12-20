import bcrypt from "bcryptjs";
import User from "../models/user.models.js";
import generateTokenAndSetCookie from "../utlis/generateToken.js";
import { ownProfile, readName, validHandle } from "../profile.js";

export function signedIn(res, user, code = 200) {
  generateTokenAndSetCookie(user._id, res);
  res.status(code).json(ownProfile(user));
}

export async function login(req, res) {
  try {
    const { username, password } = req.body;
    const user = typeof username === "string"
      ? await User.findOne({ username: username.trim() }).select("+password +googleSub")
      : null;
    if (!user?.password || typeof password !== "string" || !await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ error: "Check your username and password, or continue with Google." });
    }
    signedIn(res, user);
  } catch { res.status(503).json({ error: "Sign-in is unavailable. Please try again." }); }
}

export async function signup(req, res) {
  const { username, password, confirmpassword } = req.body;
  const fullName = readName(req.body.fullName);
  if (!fullName || !validHandle(username))
    return res.status(400).json({ error: "Enter a name and a username of 3–30 letters, numbers, dots, dashes or underscores." });
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ error: "Use at least 8 characters and at most 72 bytes for your password." });
  if (password !== confirmpassword) return res.status(400).json({ error: "The passwords don’t match." });
  try {
    const user = await User.create({ fullName, username, password: await bcrypt.hash(password, 11) });
    signedIn(res, user, 201);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "This username is taken. Try another." });
    res.status(503).json({ error: "Couldn’t create your account. Please retry." });
  }
}

export function logout(_req, res) {
  res.clearCookie("jwt", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
  res.clearCookie("chat_nonce", { path: "/api/auth" });
  res.json({ ok: true });
}
