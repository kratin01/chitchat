import User from "../models/user.models.js";
import Message from "../models/message.model.js";
import { profile, ownProfile, readName } from "../profile.js";
import { io } from "../socket/socket.js";

export async function getUsersForSidebar(req, res) {
  const me = req.user._id;
  try {
    const [people, previews] = await Promise.all([
      User.find({ _id: { $ne: me } }).select("username fullName avatar profilePic").lean(),
      Message.aggregate([
        { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
        { $sort: { _id: -1 } },
        { $group: {
          _id: { $cond: [{ $eq: ["$senderId", me] }, "$receiverId", "$senderId"] },
          latest: { $first: "$$ROOT" },
          unread: { $sum: { $cond: [{ $and: [
            { $eq: ["$receiverId", me] }, { $eq: [{ $type: "$readAt" }, "null"] },
          ] }, 1, 0] } },
        } },
      ]),
    ]);
    const recent = new Map(previews.map(row => [String(row._id), row]));
    res.json(people.map(person => {
      const row = recent.get(String(person._id));
      return { ...profile(person), latest: row?.latest, unread: row?.unread || 0 };
    }));
  } catch {
    res.status(503).json({ error: "Couldn’t load your chats. Try again." });
  }
}

export async function updateProfile(req, res) {
  const { avatar } = req.body;
  const fullName = readName(req.body.fullName);
  if (!fullName || (avatar !== null && (!Number.isInteger(avatar) || avatar < 0 || avatar > 11))) {
    return res.status(400).json({ error: "Choose a display name and a valid avatar." });
  }
  try {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { fullName, avatar } }, { new: true }).select("+googleSub");
    io.emit("profileChanged", profile(user));
    res.json(ownProfile(user));
  } catch {
    res.status(503).json({ error: "Couldn’t save your profile. Try again." });
  }
}
