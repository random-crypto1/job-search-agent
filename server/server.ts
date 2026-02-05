import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import path from "path";
import { fileURLToPath } from "url";
import os from "os";
import fs from "fs";
import Database from "better-sqlite3";
import type { WSClient, IncomingWSMessage } from "./types.js";
import { chatStore } from "./chat-store.js";
import { Session } from "./session.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || "3001", 10);
const DB_PATH = path.join(process.cwd(), "database", "jobs.db");

// Initialize database
const db = new Database(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS job_listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id TEXT NOT NULL,
    company_name TEXT NOT NULL,
    job_title TEXT NOT NULL,
    application_link TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id TEXT NOT NULL,
    position TEXT,
    companies TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_job_listings_chat_id ON job_listings(chat_id);
`);

// Express app
const app = express();
app.use(cors({
  origin: true, // Allow all origins for network access
  credentials: true
}));
app.use(express.json());

// Get local network IP address (needed for static file serving message)
function getLocalIPAddress(): string {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    const ifaces = interfaces[name];
    if (!ifaces) continue;
    for (const iface of ifaces) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

// Serve static files - serve built files if they exist
const distPath = path.join(__dirname, "../dist");
const hasDist = fs.existsSync(distPath);

if (hasDist) {
  // Serve built files (works for both dev and production)
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  // No build found - show message to build
  app.get("/", (req, res) => {
    const localIP = getLocalIPAddress();
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Job Search Agent - Build Required</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              max-width: 600px;
              margin: 50px auto;
              padding: 20px;
              line-height: 1.6;
              background: #f5f5f5;
            }
            .container {
              background: white;
              padding: 30px;
              border-radius: 12px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            h1 { color: #333; margin-bottom: 20px; }
            .info {
              background: #e3f2fd;
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
              border-left: 4px solid #2196f3;
            }
            pre {
              background: #1e1e1e;
              color: #d4d4d4;
              padding: 15px;
              border-radius: 4px;
              margin: 15px 0;
              overflow-x: auto;
              font-family: 'Courier New', monospace;
              font-size: 14px;
            }
            .link {
              display: inline-block;
              margin: 10px 5px 0 0;
              padding: 12px 24px;
              background: #2196f3;
              color: white;
              text-decoration: none;
              border-radius: 6px;
              font-weight: 500;
            }
            .link:hover {
              background: #1976d2;
            }
            .note {
              margin-top: 20px;
              padding: 15px;
              background: #fff3cd;
              border-left: 4px solid #ffc107;
              border-radius: 4px;
              font-size: 0.9em;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🚀 Job Search Agent</h1>
            <div class="info">
              <p><strong>Build Required</strong></p>
              <p>To access the application, build the frontend first:</p>
              <pre>npm run build
npm start</pre>
              <p style="margin-top: 15px;">Then access at:</p>
              <a href="http://${localIP}:3001" class="link">http://${localIP}:3001</a>
            </div>
            <div class="note">
              <strong>📱 For phone access:</strong> After building, use <code>http://${localIP}:3001</code> from any device on your network.
            </div>
          </div>
        </body>
      </html>
    `);
  });
}

// Session management
const sessions: Map<string, Session> = new Map();

function getOrCreateSession(chatId: string): Session {
  let session = sessions.get(chatId);
  if (!session) {
    session = new Session(chatId);
    sessions.set(chatId, session);
  }
  return session;
}

// REST API: Get all chats
app.get("/api/chats", (req, res) => {
  const chats = chatStore.getAllChats();
  res.json(chats);
});

// REST API: Create new chat
app.post("/api/chats", (req, res) => {
  const chat = chatStore.createChat(req.body?.title);
  res.status(201).json(chat);
});

// REST API: Get single chat
app.get("/api/chats/:id", (req, res) => {
  const chat = chatStore.getChat(req.params.id);
  if (!chat) {
    return res.status(404).json({ error: "Chat not found" });
  }
  res.json(chat);
});

// REST API: Delete chat
app.delete("/api/chats/:id", (req, res) => {
  const deleted = chatStore.deleteChat(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: "Chat not found" });
  }
  const session = sessions.get(req.params.id);
  if (session) {
    session.close();
    sessions.delete(req.params.id);
  }
  // Delete associated job listings
  db.prepare("DELETE FROM job_listings WHERE chat_id = ?").run(req.params.id);
  db.prepare("DELETE FROM search_history WHERE chat_id = ?").run(req.params.id);
  res.json({ success: true });
});

// REST API: Get chat messages
app.get("/api/chats/:id/messages", (req, res) => {
  const messages = chatStore.getMessages(req.params.id);
  res.json(messages);
});

// REST API: Get job listings for a chat
app.get("/api/chats/:id/jobs", (req, res) => {
  const jobs = db
    .prepare("SELECT * FROM job_listings WHERE chat_id = ? ORDER BY created_at DESC")
    .all(req.params.id);
  res.json(jobs);
});

// REST API: Save job listing
app.post("/api/jobs", (req, res) => {
  const { chatId, companyName, jobTitle, applicationLink } = req.body;
  const stmt = db.prepare(
    "INSERT INTO job_listings (chat_id, company_name, job_title, application_link) VALUES (?, ?, ?, ?)"
  );
  const result = stmt.run(chatId, companyName, jobTitle, applicationLink);
  res.status(201).json({ id: result.lastInsertRowid });
});

// REST API: Get all job listings
app.get("/api/jobs", (req, res) => {
  const jobs = db
    .prepare("SELECT * FROM job_listings ORDER BY created_at DESC")
    .all();
  res.json(jobs);
});

// Create HTTP server
const server = createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (ws: WSClient) => {
  console.log("WebSocket client connected");
  ws.isAlive = true;

  ws.send(JSON.stringify({ type: "connected", message: "Connected to job search server" }));

  ws.on("pong", () => {
    ws.isAlive = true;
  });

  ws.on("message", (data) => {
    try {
      const message: IncomingWSMessage = JSON.parse(data.toString());

      switch (message.type) {
        case "subscribe": {
          const session = getOrCreateSession(message.chatId);
          session.subscribe(ws);
          console.log(`Client subscribed to chat ${message.chatId}`);

          // Send existing messages
          const messages = chatStore.getMessages(message.chatId);
          ws.send(
            JSON.stringify({
              type: "history",
              messages,
              chatId: message.chatId,
            })
          );
          break;
        }

        case "chat": {
          const session = getOrCreateSession(message.chatId);
          session.subscribe(ws);
          if (message.content) {
            session.sendMessage(message.content);
          }
          break;
        }

        default:
          console.warn("Unknown message type:", (message as any).type);
      }
    } catch (error) {
      console.error("Error handling WebSocket message:", error);
      ws.send(JSON.stringify({ type: "error", error: "Invalid message format" }));
    }
  });

  ws.on("close", () => {
    console.log("WebSocket client disconnected");
    for (const session of sessions.values()) {
      session.unsubscribe(ws);
    }
  });
});

// Heartbeat to detect dead connections
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    const client = ws as WSClient;
    if (client.isAlive === false) {
      return client.terminate();
    }
    client.isAlive = false;
    client.ping();
  });
}, 30000);

wss.on("close", () => {
  clearInterval(heartbeat);
});

// Start server
server.listen(PORT, "0.0.0.0", () => {
  const localIP = getLocalIPAddress();
  console.log(`🚀 Job Search Agent Server running:`);
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Network: http://${localIP}:${PORT}`);
  console.log(`📡 WebSocket endpoint available at ws://${localIP}:${PORT}/ws`);
  console.log(`🌐 Visit http://localhost:${PORT} or http://${localIP}:${PORT} to view the application`);
  console.log(`📱 Access from your phone: http://${localIP}:${PORT}`);
});
