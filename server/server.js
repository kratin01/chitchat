import path from "path";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import express from "express";
import dotenv from "dotenv";
import connectToMongoDB from "./db/connectToMongoDB.js";
import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import userRoutes from "./routes/user.routes.js";
import cookieParser from "cookie-parser";
import { app, server } from "./socket/socket.js";
dotenv.config();

const clientDir = fileURLToPath(new URL("../client/dist/", import.meta.url));

const PORT = process.env.PORT || 5000;

app.use(express.json()); //this will allow us to extract the body of the request
app.use(cookieParser()); //this will allow us to extract the cookies from the request



app.get("/api/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);

app.use("/api", (_req, res) => res.status(404).json({ error: "Unknown API route" }));
app.use(express.static(clientDir));
app.get("*", (_req, res) => res.sendFile(path.join(clientDir, "index.html")));

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
await connectToMongoDB();
server.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});
