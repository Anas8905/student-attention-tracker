import { io } from "socket.io-client";

// In dev, Vite proxy handles /socket.io → localhost:3000
// In production, same origin
const socket = io("/", {
  autoConnect: false,
});

export default socket;
