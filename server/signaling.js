const DISABLE_STORAGE = process.env.DISABLE_STORAGE === "true";

export function setupSignaling(io, engagementStore) {
  const room = { tutor: null, student: null };

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on("join", ({ role }) => {
      if (role !== "tutor" && role !== "student") return;

      // If someone was already in this role, disconnect them
      if (room[role] && room[role] !== socket.id) {
        const prev = io.sockets.sockets.get(room[role]);
        if (prev) prev.disconnect();
      }

      // Clear previous engagement data when a new session starts
      if (!room.tutor && !room.student) {
        engagementStore.clear();
      }

      room[role] = socket.id;
      socket.data.role = role;
      console.log(`${role} joined: ${socket.id}`);

      // Notify the other peer
      const otherRole = role === "tutor" ? "student" : "tutor";
      if (room[otherRole]) {
        io.to(room[otherRole]).emit("peer-joined", { role });
        socket.emit("peer-joined", { role: otherRole });
      }
    });

    // WebRTC signaling relay
    socket.on("offer", (data) => {
      const target = socket.data.role === "tutor" ? room.student : room.tutor;
      if (target) io.to(target).emit("offer", data);
    });

    socket.on("answer", (data) => {
      const target = socket.data.role === "student" ? room.tutor : room.student;
      if (target) io.to(target).emit("answer", data);
    });

    socket.on("ice-candidate", (data) => {
      const target = socket.data.role === "tutor" ? room.student : room.tutor;
      if (target) io.to(target).emit("ice-candidate", data);
    });

    // Engagement relay: student → server → tutor
    socket.on("engagement-update", (data) => {
      if (socket.data.role !== "student") return;

      // Relay to tutor
      if (room.tutor) {
        io.to(room.tutor).emit("engagement-update", data);
      }

      // Store (unless disabled)
      if (!DISABLE_STORAGE) {
        engagementStore.add(data);
      }
    });

    // End call
    socket.on("call-ended", () => {
      const otherRole = socket.data.role === "tutor" ? "student" : "tutor";
      if (room[otherRole]) {
        io.to(room[otherRole]).emit("call-ended");
      }
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
      if (room.tutor === socket.id) room.tutor = null;
      if (room.student === socket.id) room.student = null;
    });
  });
}
