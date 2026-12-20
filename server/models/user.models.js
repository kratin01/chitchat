import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: {
    type: String, select: false, minlength: 6,
    required() { return !this.googleSub; },
  },
  googleSub: { type: String, unique: true, sparse: true, select: false },
  gender: { type: String, enum: ["male", "female"] },
  profilePic: { type: String, default: "" },
  avatar: { type: Number, min: 0, max: 11 },
}, { timestamps: true });

export default mongoose.model("User", userSchema);
