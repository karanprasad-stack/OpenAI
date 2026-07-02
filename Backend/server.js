import express from "express";
import "dotenv/config";
import cors from "cors";
import mongoose from "mongoose";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

import Thread from "./models/Thread.js";
import getAIResponse from "./utils/openai.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(cors());

// Serve Frontend static files
app.use(express.static(path.join(__dirname, "..", "Frontend")));

// ─── API Routes ───────────────────────────────────────────

// GET all threads (for sidebar)
app.get("/api/threads", async (req, res) => {
    try {
        const threads = await Thread.find()
            .select("threadId title updatedAt createdAt")
            .sort({ updatedAt: -1 });
        res.json(threads);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch threads" });
    }
});

// GET a single thread with messages
app.get("/api/threads/:threadId", async (req, res) => {
    try {
        const thread = await Thread.findOne({ threadId: req.params.threadId });
        if (!thread) return res.status(404).json({ error: "Thread not found" });
        res.json(thread);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch thread" });
    }
});

// POST create a new thread
app.post("/api/threads", async (req, res) => {
    try {
        const threadId = crypto.randomUUID();
        const thread = await Thread.create({
            threadId,
            title: req.body.title || "New Chat",
            messages: []
        });
        res.status(201).json(thread);
    } catch (err) {
        res.status(500).json({ error: "Failed to create thread" });
    }
});

// POST send a message to a thread
app.post("/api/threads/:threadId/messages", async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ error: "Message is required" });

        const thread = await Thread.findOne({ threadId: req.params.threadId });
        if (!thread) return res.status(404).json({ error: "Thread not found" });

        // Add user message
        thread.messages.push({ role: "user", content: message });

        // Generate title from the first user message
        if (thread.messages.filter(m => m.role === "user").length === 1) {
            thread.title = message.length > 40 ? message.substring(0, 40) + "..." : message;
        }

        // Get AI response
        const aiResponse = await getAIResponse(message);
        const assistantContent = aiResponse || "Sorry, I couldn't generate a response. Please check your API key.";

        // Add assistant message
        thread.messages.push({ role: "assistant", content: assistantContent });
        thread.updatedAt = Date.now();
        await thread.save();

        res.json({
            userMessage: { role: "user", content: message },
            assistantMessage: { role: "assistant", content: assistantContent }
        });
    } catch (err) {
        console.error("Message error:", err);
        res.status(500).json({ error: "Failed to process message" });
    }
});

// DELETE a thread
app.delete("/api/threads/:threadId", async (req, res) => {
    try {
        const result = await Thread.findOneAndDelete({ threadId: req.params.threadId });
        if (!result) return res.status(404).json({ error: "Thread not found" });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete thread" });
    }
});

// Fallback: serve index.html for SPA (Express 5 compatible)
app.get("/{*splat}", (req, res) => {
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