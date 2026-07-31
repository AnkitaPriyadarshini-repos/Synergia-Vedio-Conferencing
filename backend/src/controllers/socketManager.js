import { Server } from "socket.io";

let connections = {};
let messages = {};
let timeOnline = {};
let userMediaState = {};

export const connectToSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      allowedHeaders: ["*"],
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    console.log(`[Socket.io] Peer connected: ${socket.id}`);

    socket.on("join-call", (path, username) => {
      if (!connections[path]) {
        connections[path] = [];
      }
      if (!connections[path].includes(socket.id)) {
        connections[path].push(socket.id);
      }

      timeOnline[socket.id] = new Date();
      userMediaState[socket.id] = {
        username: username || "Guest Participant",
        audioMuted: false,
        videoMuted: false,
        handRaised: false,
        isScreenSharing: false
      };

      // Broadcast to all clients in the room
      for (let a = 0; a < connections[path].length; a++) {
        io.to(connections[path][a]).emit("user-joined", socket.id, connections[path], userMediaState);
      }

      // Send existing messages to newly joined peer
      if (messages[path]) {
        messages[path].forEach((msg) => {
          io.to(socket.id).emit(
            "chat-message",
            msg.data,
            msg.sender,
            msg["socket-id-sender"],
            msg.timestamp
          );
        });
      }
    });

    socket.on("signal", (toId, message) => {
      io.to(toId).emit("signal", socket.id, message);
    });

    socket.on("chat-message", (data, sender) => {
      const [matchingRoom, found] = Object.entries(connections).reduce(
        ([room, isFound], [roomKey, roomValue]) => {
          if (!isFound && roomValue.includes(socket.id)) {
            return [roomKey, true];
          }
          return [room, isFound];
        },
        ["", false]
      );

      if (found) {
        if (!messages[matchingRoom]) {
          messages[matchingRoom] = [];
        }

        const msgObj = {
          sender: sender || "Anonymous",
          data: data,
          "socket-id-sender": socket.id,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        messages[matchingRoom].push(msgObj);

        connections[matchingRoom].forEach((peerId) => {
          io.to(peerId).emit(
            "chat-message",
            data,
            msgObj.sender,
            socket.id,
            msgObj.timestamp
          );
        });
      }
    });

    socket.on("toggle-media", (payload) => {
      if (userMediaState[socket.id]) {
        userMediaState[socket.id] = {
          ...userMediaState[socket.id],
          ...payload
        };
      }
      const roomKey = Object.keys(connections).find((k) =>
        connections[k].includes(socket.id)
      );
      if (roomKey) {
        connections[roomKey].forEach((peerId) => {
          io.to(peerId).emit("media-state-changed", socket.id, userMediaState[socket.id]);
        });
      }
    });

    socket.on("raise-hand", (isRaised) => {
      if (userMediaState[socket.id]) {
        userMediaState[socket.id].handRaised = isRaised;
      }
      const roomKey = Object.keys(connections).find((k) =>
        connections[k].includes(socket.id)
      );
      if (roomKey) {
        connections[roomKey].forEach((peerId) => {
          io.to(peerId).emit("peer-hand-raised", socket.id, isRaised);
        });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.io] Peer disconnected: ${socket.id}`);

      for (const [roomKey, peers] of Object.entries(connections)) {
        if (peers.includes(socket.id)) {
          const index = peers.indexOf(socket.id);
          peers.splice(index, 1);

          peers.forEach((peerId) => {
            io.to(peerId).emit("user-left", socket.id);
          });

          if (peers.length === 0) {
            delete connections[roomKey];
            delete messages[roomKey];
          }
          break;
        }
      }

      delete timeOnline[socket.id];
      delete userMediaState[socket.id];
    });
  });

  return io;
};