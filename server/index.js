import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { setupSignaling } from "./signaling.js";
import { engagementStore, summaryRoute } from "./engagement-store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

// API routes
app.get("/api/summary", summaryRoute);

// Serve built frontend in production
const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));

// SPA fallback — serve index.html for all non-API, non-static routes
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api") && !req.path.startsWith("/socket.io")) {
    res.sendFile(path.join(distPath, "index.html"));
  } else {
    next();
  }
});

// Socket.io signaling + engagement relay
setupSignaling(io, engagementStore);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
