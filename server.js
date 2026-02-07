const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// ROOM MEMORY (GOD MODE)
const rooms = {};

io.on("connection", (socket) => {
  console.log("🔥 User connected:", socket.id);

  // ===============================
  // JOIN ROOM + SMART HOST TRANSFER
  // ===============================
  socket.on("join_room", (roomId) => {
    socket.join(roomId);

    if (!rooms[roomId]) {
      rooms[roomId] = { list: [], host: null };
    }

    if (!rooms[roomId].list.includes(socket.id)) {
      rooms[roomId].list.push(socket.id);
    }

    // FIRST USER = HOST
    if (!rooms[roomId].host) {
      rooms[roomId].host = socket.id;
    }

    io.to(roomId).emit("participants_update", rooms[roomId]);
  });

  // ===============================
  // VIDEO SYNC
  // ===============================
  socket.on("play_video", (data) => {
    socket.to(data.roomId).emit("play_video", data);
  });

  socket.on("pause_video", (data) => {
    socket.to(data.roomId).emit("pause_video", data);
  });

  socket.on("seek_video", (data) => {
    socket.to(data.roomId).emit("seek_video", data);
  });

  // ===============================
  // WEBRTC SIGNALING (GOD MODE)
  // ===============================
  socket.on("webrtc_offer", (data) => {
    socket.to(data.targetId).emit("webrtc_offer", {
      ...data,
      senderId: socket.id,
    });
  });

  socket.on("webrtc_answer", (data) => {
    socket.to(data.targetId).emit("webrtc_answer", {
      ...data,
      senderId: socket.id,
    });
  });

  socket.on("webrtc_ice_candidate", (data) => {
    socket.to(data.targetId).emit("webrtc_ice_candidate", {
      ...data,
      senderId: socket.id,
    });
  });

  // ===============================
  // CHAT SYSTEM
  // ===============================
  socket.on("send_message", (data) => {
    io.to(data.roomId).emit("receive_message", data);
  });

  // ===============================
  // DISCONNECT + HOST TRANSFER
  // ===============================
  socket.on("disconnect", () => {
    Object.keys(rooms).forEach((roomId) => {
      rooms[roomId].list = rooms[roomId].list.filter(
        (id) => id !== socket.id
      );

      // AUTO HOST TRANSFER (ULTIMATE MODE)
      if (rooms[roomId].host === socket.id) {
        rooms[roomId].host = rooms[roomId].list[0] || null;
      }

      io.to(roomId).emit("participants_update", rooms[roomId]);
    });

    console.log("❌ User disconnected:", socket.id);
  });
});

server.listen(5000, () => {
  console.log("🚀 WTG Server running on http://localhost:5000");
});
