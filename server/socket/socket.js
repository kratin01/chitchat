import { Server } from "socket.io";
import http from "http";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const online = new Map();

io.engine.use(cookieParser());
io.use((socket, next) => {
  try {
    const { userId } = jwt.verify(socket.request.cookies.jwt, process.env.JWT_SECRET);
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
  socket.on("disconnect", () => {
    const remaining = online.get(id) - 1;
    if (remaining) online.set(id, remaining);
    else online.delete(id);
    io.emit("getOnlineUsers", [...online.keys()]);
  });
});
export { app, io, server, userRoom };
