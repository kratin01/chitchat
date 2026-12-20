import path from "path";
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

app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET" && (!req.is("application/json") || req.get("sec-fetch-site") === "cross-site"))
    return res.status(403).json({ error: "Send this request from ChitChat." });
  next();
});

// A guest can open the form even while the database wakes up.
app.get("/api/auth/me", (req, res, next) => {
  if (!req.cookies.jwt) return res.json({ signedOut: true });
  next();
});
app.use("/api", async (_req, res, next) => {
  try {
    await connectToMongoDB();
    next();
  } catch (error) {
    console.error("Database unavailable", error.code || error.name);
    res.status(503).json({ error: "Chat storage is temporarily unavailable. Please retry shortly." });
  }
});
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);

app.use("/api", (_req, res) => res.status(404).json({ error: "Unknown API route" }));
app.use(express.static(clientDir));
app.get("*", (_req, res) => res.sendFile(path.join(clientDir, "index.html")));

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
server.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});
