import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { googleClientId } from "../google-client.js";
import { signedIn } from "./auth.controllers.js";
import User from "../models/user.models.js";
import { profile, ownProfile, readName, validHandle } from "../profile.js";

const client = new OAuth2Client();
const cookie = { path: "/api/auth", httpOnly: true, sameSite: "strict" };

export function googleConfig(req, res) {
  const clientId = googleClientId();
  if (!clientId) return res.json({ enabled: false });
  // Avoid replacing an active browser challenge when the user opens a second tab.
  if (req.cookies.chat_nonce) {
    try {
      const current = jwt.verify(req.cookies.chat_nonce, process.env.JWT_SECRET, { algorithms: ["HS256"] });
      if (current.purpose === "chitchat-google" && current.nonce && current.exp > Date.now()/1000 + 120)
        return res.json({ enabled: true, clientId, nonce: current.nonce });
    } catch { /* Issue a fresh challenge when the previous one expired. */ }
  }
  const nonce = randomBytes(24).toString("base64url");
  const challenge = jwt.sign({ nonce, purpose: "chitchat-google" }, process.env.JWT_SECRET, { expiresIn: "30m" });
  res.cookie("chat_nonce", challenge, { ...cookie, secure: process.env.NODE_ENV === "production", maxAge: 1800000 });
  res.json({ enabled: true, clientId, nonce });
}

// Keep the subject as the sole provider identity. Never associate by email or display name.
async function verify(credential, audience) {
  const ticket = await client.verifyIdToken({ idToken: credential, audience });
  return ticket.getPayload();
}

export function googleHandler(verifyIdentity = verify) {
  return async (req, res) => {
    const clientId = googleClientId();
    const { credential, username } = req.body;
    let identity;
    try {
      const challenge = jwt.verify(req.cookies.chat_nonce, process.env.JWT_SECRET, { algorithms: ["HS256"] });
      if (challenge.purpose !== "chitchat-google" || !challenge.nonce || !clientId ||
          typeof credential !== "string" || !credential || credential.length > 8192) throw new Error();
      identity = await verifyIdentity(credential, clientId);
      if (!identity?.sub || identity.email_verified !== true || identity.nonce !== challenge.nonce) throw new Error();
    } catch {
      return res.status(401).json({ error: "Google sign-in expired or couldn’t be verified. Please retry." });
    }

    try {
      const found = await User.findOne({ googleSub: identity.sub }).select("+googleSub");
      if (req.user) {
        if (found && !found._id.equals(req.user._id))
          return res.status(409).json({ error: "That Google account already belongs to another ChitChat profile." });
        if (req.user.googleSub && req.user.googleSub !== identity.sub)
          return res.status(409).json({ error: "A Google account is already connected." });
        const linked = found || await User.findOneAndUpdate(
          { _id: req.user._id, googleSub: { $exists: false } },
          { $set: { googleSub: identity.sub } }, { new: true }
        ).select("+googleSub");
        if (!linked) return res.status(409).json({ error: "Profile changed. Reload and try again." });
        res.clearCookie("chat_nonce", cookie);
        return res.json(ownProfile(linked));
      }
      if (found) {
        res.clearCookie("chat_nonce", cookie);
        return signedIn(res, found);
      }
      // First sign-in is a preview until the user chooses a unique handle.
      if (username === undefined) return res.json({ setup: true, fullName: readName(identity.name) || "" });
      const fullName = readName(req.body.fullName);
      if (!validHandle(username) || !fullName)
        return res.status(400).json({ error: "Choose a name and a valid username." });
      const user = await User.create({
        googleSub: identity.sub, fullName, username,
        profilePic: req.body.usePhoto === true ? profile({ profilePic: identity.picture }).profilePic : "",
      });
      res.clearCookie("chat_nonce", cookie);
      signedIn(res, user, 201);
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ error: "Account or username already in use. Try signing in again or choose a different username." });
      res.status(503).json({ error: "Your profile is temporarily unavailable. Please retry." });
    }
  };
}
