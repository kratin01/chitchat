import { Server } from "socket.io";
import http from "http";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  allowRequest(req, done) {
    const origin = req.headers.origin;
    try {
      done(null, !origin || new URL(origin).host === req.headers.host ||
        (process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(new URL(origin).hostname)));
    } catch { done(null, false); }
  },
});
const online = new Map();

io.engine.use(cookieParser());
io.use((socket, next) => {
  try {
    const { userId, exp } = jwt.verify(socket.request.cookies.jwt, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    socket.data.expires = exp * 1000;
    if (!userId) return next(new Error("Please sign in"));
    socket.data.userId = String(userId);
    next();
  } catch {
    next(new Error("Please sign in"));
  }
});

const userRoom = userId => "user:" + userId;
io.on("connection", socket => {
  const id = socket.data.userId;
  socket.join(userRoom(id));
  online.set(id, (online.get(id) || 0) + 1);
  io.emit("getOnlineUsers", [...online.keys()]);
  const expiry = setTimeout(() => socket.disconnect(true), socket.data.expires - Date.now());
  socket.on("typing", data => {
    if (typeof data?.to !== "string" || !online.has(data.to)) return;
    socket.to(userRoom(data.to)).emit("typing", { from: id, active: data.active === true });
  });
  socket.on("disconnect", () => {
    clearTimeout(expiry);
    const remaining = online.get(id) - 1;
    if (remaining) online.set(id, remaining);
    else online.delete(id);
    io.emit("getOnlineUsers", [...online.keys()]);
  });
});
export { app, io, server, userRoom };
