import express from "express";
import protectRoute from "../middleware/protectRoute.middleware.js";
import { getUsersForSidebar, updateProfile } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/", protectRoute, getUsersForSidebar);
router.patch("/me", protectRoute, updateProfile);

export default router;
