import express from "express";
import { login, logout, signup } from "../controllers/auth.controllers.js";
import { googleConfig, googleHandler } from "../controllers/google.js";
import protectRoute from "../middleware/protectRoute.middleware.js";
import { ownProfile } from "../profile.js";

const router = express.Router();
router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protectRoute, (req, res) => res.json(ownProfile(req.user)));
router.get("/google", googleConfig);
router.post("/google", googleHandler());
router.post("/google/link", protectRoute, googleHandler());
export default router;
