import mongoose from "mongoose";
import Message from "../models/message.model.js";
import User from "../models/user.models.js";
import { userRoom, io } from "../socket/socket.js";

const validId = value => typeof value === "string" && mongoose.isObjectIdOrHexString(value);

export async function sendMessage(req, res) {
  const senderId = req.user._id;
  const receiverId = req.params.id;
  const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
  if (!validId(receiverId) || senderId.equals(receiverId)) return res.status(400).json({ error: "Choose a contact." });
  if (!message || message.length > 4000) return res.status(400).json({ error: "Send a message of 1–4,000 characters." });
  try {
    if (!await User.exists({ _id: receiverId })) return res.status(404).json({ error: "This person is no longer available." });
    const saved = await Message.create({ senderId, receiverId, message, readAt: null });
    io.to(userRoom(receiverId)).to(userRoom(senderId)).emit("newMessage", saved);
    res.status(201).json(saved);
  } catch {
    res.status(503).json({ error: "Message not sent. Your draft is still here." });
  }
}

// All generations of the app stored sender and receiver on the message itself.
// Query those records directly to keep old chats and simultaneous first sends together.
export async function getMessages(req, res) {
  const senderId = req.user._id;
  const receiverId = req.params.id;
  const { before } = req.query;
  if (!validId(receiverId) || (before !== undefined && !validId(before)))
    return res.status(400).json({ error: "Invalid conversation." });
  try {
    const messages = await Message.find({
      $or: [{ senderId, receiverId }, { senderId: receiverId, receiverId: senderId }],
      ...(before ? { _id: { $lt: before } } : {}),
    }).sort({ _id: -1 }).limit(51).lean();
    res.set("X-Has-More", String(messages.length > 50));
    res.json(messages.slice(0, 50).reverse());
  } catch {
    res.status(503).json({ error: "Couldn’t load messages. Try again." });
  }
}

export async function readMessages(req, res) {
  const senderId = req.params.id;
  const receiverId = req.user._id;
  const { through } = req.body;
  if (!validId(senderId) || !validId(through)) return res.status(400).json({ error: "Invalid message." });
  try {
    // Legacy messages have no readAt field, and should start as history.
    const { modifiedCount } = await Message.updateMany({
      senderId, receiverId, readAt: { $type: "null" }, _id: { $lte: through },
    }, { $set: { readAt: new Date() } });
    if (modifiedCount) {
      io.to(userRoom(receiverId)).to(userRoom(senderId)).emit("messagesRead", { senderId, receiverId, through });
    }
    res.json({ ok: true });
  } catch {
    res.status(503).json({ error: "Couldn’t update read status." });
  }
}
