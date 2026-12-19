import mongoose from "mongoose";

export default async function connectToMongoDB() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  await mongoose.connect(process.env.MONGO_URI);
}
