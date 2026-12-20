import express from "express";
import { getMessages, sendMessage, readMessages } from "../controllers/message.controllers.js";
import protectRoute from "../middleware/protectRoute.middleware.js";

const router = express.Router();

router.get("/:id", protectRoute, getMessages);
router.post("/send/:id", protectRoute, sendMessage);

router.post("/:id/read", protectRoute, readMessages);
export default router;
