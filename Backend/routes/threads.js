import express from "express";
import crypto from "crypto";
import Thread from "../models/Thread.js";
import getAIResponse, { generateConversationTitle, fallbackTitle } from "../utils/openai.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Apply protect middleware to all thread routes
router.use(protect);

// GET all threads for authenticated user
router.get("/", async (req, res) => {
    try {
        const threads = await Thread.find({ userId: req.userId, archived: false })
            .select("threadId title preview pinned updatedAt createdAt")
            .sort({ pinned: -1, updatedAt: -1 });
        res.json(threads);
    } catch (err) {
        console.error("Fetch threads error:", err);
        res.status(500).json({ error: "Failed to fetch threads" });
    }
});

// GET a single thread with messages
router.get("/:threadId", async (req, res) => {
    try {
        const thread = await Thread.findOne({ threadId: req.params.threadId, userId: req.userId });
        if (!thread) return res.status(404).json({ error: "Thread not found" });
        res.json(thread);
    } catch (err) {
        console.error("Fetch thread error:", err);
        res.status(500).json({ error: "Failed to fetch thread" });
    }
});

// POST create a new thread
router.post("/", async (req, res) => {
    try {
        const threadId = crypto.randomUUID();
        const thread = await Thread.create({
            userId: req.userId,
            threadId,
            title: req.body.title || "New Chat",
            preview: "",
            pinned: req.body.pinned || false,
            messages: []
        });
        res.status(201).json(thread);
    } catch (err) {
        console.error("Create thread error:", err);
        res.status(500).json({ error: "Failed to create thread" });
    }
});

// POST send a message to a thread
router.post("/:threadId/messages", async (req, res) => {
    try {
        const { message } = req.body;
        if (!message) return res.status(400).json({ error: "Message is required" });

        const thread = await Thread.findOne({ threadId: req.params.threadId, userId: req.userId });
        if (!thread) return res.status(404).json({ error: "Thread not found" });

        // Add user message
        thread.messages.push({ role: "user", content: message });

        // Update preview text snippet
        const snippet = message.trim().replace(/\s+/g, " ");
        thread.preview = snippet.length > 90 ? snippet.substring(0, 87) + "..." : snippet;

        // Auto-generate title using AI if initial message or default title
        const userMsgs = thread.messages.filter(m => m.role === "user");
        if (userMsgs.length === 1 || thread.title === "New Chat") {
            try {
                const aiTitle = await generateConversationTitle(thread.messages);
                if (aiTitle) thread.title = aiTitle;
            } catch (titleErr) {
                console.error("Title generation fallback:", titleErr);
                thread.title = fallbackTitle(message);
            }
        }

        // Get AI response using user's higherIntelligence preference if set
        const higherIntelligence = req.user?.settings?.higherIntelligence || false;
        const aiResponse = await getAIResponse(thread.messages, { higherIntelligence });
        const assistantContent = aiResponse || "Sorry, I couldn't generate a response. Please check your API key.";

        // Add assistant message
        thread.messages.push({ role: "assistant", content: assistantContent });
        thread.updatedAt = Date.now();
        await thread.save();

        res.json({
            threadId: thread.threadId,
            userMessage: { role: "user", content: message },
            assistantMessage: { role: "assistant", content: assistantContent },
            threadTitle: thread.title,
            threadPreview: thread.preview
        });
    } catch (err) {
        console.error("Message processing error:", err);
        res.status(500).json({ error: "Failed to process message" });
    }
});

// PATCH update thread title, pinned, or archive status
router.patch("/:threadId", async (req, res) => {
    try {
        const { title, archived, pinned } = req.body;
        const thread = await Thread.findOne({ threadId: req.params.threadId, userId: req.userId });
        if (!thread) return res.status(404).json({ error: "Thread not found" });

        if (title !== undefined) thread.title = title;
        if (archived !== undefined) thread.archived = archived;
        if (pinned !== undefined) thread.pinned = pinned;
        thread.updatedAt = Date.now();
        await thread.save();

        res.json(thread);
    } catch (err) {
        console.error("Update thread error:", err);
        res.status(500).json({ error: "Failed to update thread" });
    }
});

// DELETE a thread
router.delete("/:threadId", async (req, res) => {
    try {
        const result = await Thread.findOneAndDelete({ threadId: req.params.threadId, userId: req.userId });
        if (!result) return res.status(404).json({ error: "Thread not found" });
        res.json({ success: true });
    } catch (err) {
        console.error("Delete thread error:", err);
        res.status(500).json({ error: "Failed to delete thread" });
    }
});

export default router;

