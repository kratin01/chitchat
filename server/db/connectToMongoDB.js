import mongoose from "mongoose";

let pending;
export default async function connectToMongoDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
  pending ??= mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 6500 })
    .finally(() => { pending = undefined; });
  await pending;
}
