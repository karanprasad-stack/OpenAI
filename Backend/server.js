import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.js";
import threadsRoutes from "./routes/threads.js";
import { getActiveModelInfo } from "./utils/openai.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(cors({
    origin: true,
    credentials: true
}));

// Serve Frontend static files
app.use(express.static(path.join(__dirname, "..", "Frontend")));
app.get("/favicon.ico", (req, res) => res.status(204).end());

// ─── API Routes ───────────────────────────────────────────
app.get(["/health", "/api/health"], (req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbStatusMap = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting"
    };

    res.status(200).json({
        status: "OK",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        model: getActiveModelInfo(false),
        database: {
            status: dbStatusMap[dbState] || "unknown",
            readyState: dbState
        }
    });
});

app.get("/api/model-info", (req, res) => {
    const isHighIntel = req.query.highIntel === "true";
    res.status(200).json(getActiveModelInfo(isHighIntel));
});

app.use("/api/auth", authRoutes);
app.use("/api/threads", threadsRoutes);

// Fallback: serve index.html for SPA & 404 for missing API routes (Express 5 compatible)
app.use((req, res) => {
    if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: `API endpoint ${req.originalUrl} not found` });
    }
    res.sendFile(path.join(__dirname, "..", "Frontend", "index.html"));
});

// ─── Start Server ─────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    connectDB();
});

const connectDB = async () => {
    const mongoUrl = process.env.MONGODB_URL;
    if (!mongoUrl) {
        console.error("MONGODB_URL is not set in .env");
        return;
    }
    try {
        await mongoose.connect(mongoUrl);
        console.log("Connected to Database");
    } catch (err) {
        console.error("Failed to connect to DB:", err.message);
    }
};