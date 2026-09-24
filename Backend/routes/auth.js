import express from "express";
import User from "../models/User.js";
import Thread from "../models/Thread.js";
import { generateToken, protect } from "../middleware/auth.js";

const router = express.Router();

const setTokenCookie = (res, token) => {
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });
};

// @route   POST /api/auth/register
// @desc    Register a new user
router.post("/register", async (req, res) => {
    try {
        const { name, email, password, confirmPassword, username } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: "Name, email, and password are required" });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }

        if (confirmPassword && password !== confirmPassword) {
            return res.status(400).json({ error: "Passwords do not match" });
        }

        // Email validation regex
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Please provide a valid email address" });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ error: "An account with this email already exists" });
        }

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            password,
            username: username ? username.toLowerCase() : email.split("@")[0]
        });

        const token = generateToken(user._id);
        setTokenCookie(res, token);

        res.status(201).json({
            user: user.toJSON(),
            token
        });
    } catch (err) {
        console.error("Register error:", err);
        res.status(500).json({ error: "Failed to register user. Please try again." });
    }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: "Please enter both email and password" });
        }

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const token = generateToken(user._id);
        setTokenCookie(res, token);

        res.json({
            user: user.toJSON(),
            token
        });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ error: "Server error during login" });
    }
});

// @route   GET /api/auth/me
// @desc    Get current user profile & settings
router.get("/me", protect, async (req, res) => {
    res.json({ user: req.user.toJSON() });
});

// @route   POST /api/auth/logout
// @desc    Logout user & clear cookie
router.post("/logout", (req, res) => {
    res.clearCookie("token");
    res.json({ success: true, message: "Logged out successfully" });
});

// @route   PUT /api/auth/profile
// @desc    Update user profile details
router.put("/profile", protect, async (req, res) => {
    try {
        const { name, username, bio, avatar } = req.body;
        const user = req.user;

        if (name) user.name = name;
        if (username) user.username = username.toLowerCase();
        if (bio !== undefined) user.bio = bio;
        if (avatar !== undefined) user.avatar = avatar;

        await user.save();
        res.json({ user: user.toJSON(), message: "Profile updated successfully" });
    } catch (err) {
        console.error("Profile update error:", err);
        res.status(500).json({ error: "Failed to update profile" });
    }
});

// @route   PUT /api/auth/password
// @desc    Update password
router.put("/password", protect, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: "Current password and new password are required" });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ error: "New password must be at least 6 characters long" });
        }

        if (confirmPassword && newPassword !== confirmPassword) {
            return res.status(400).json({ error: "New passwords do not match" });
        }

        // Fetch user with password field
        const user = await User.findById(req.userId);
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({ error: "Incorrect current password" });
        }

        user.password = newPassword;
        await user.save();

        res.json({ success: true, message: "Password updated successfully" });
    } catch (err) {
        console.error("Password update error:", err);
        res.status(500).json({ error: "Failed to update password" });
    }
});

// @route   PUT /api/auth/settings
// @desc    Update user preferences/settings
router.put("/settings", protect, async (req, res) => {
    try {
        const user = req.user;
        user.settings = { ...user.settings.toObject(), ...req.body };
        await user.save();
        res.json({ settings: user.settings, message: "Settings saved successfully" });
    } catch (err) {
        console.error("Settings update error:", err);
        res.status(500).json({ error: "Failed to update settings" });
    }
});

// @route   DELETE /api/auth/account
// @desc    Delete user account and all chat history
router.delete("/account", protect, async (req, res) => {
    try {
        const userId = req.userId;
        await Thread.deleteMany({ userId });
        await User.findByIdAndDelete(userId);
        res.clearCookie("token");
        res.json({ success: true, message: "Account and data deleted successfully" });
    } catch (err) {
        console.error("Delete account error:", err);
        res.status(500).json({ error: "Failed to delete account" });
    }
});

// @route   POST /api/auth/session
// @desc    Get or initialize default user session
router.post("/session", async (req, res) => {
    try {
        let user = null;

        // 1. Check if valid token was provided
        let token = null;
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1];
        } else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }

        if (token) {
            try {
                const JWT_SECRET = process.env.JWT_SECRET || "openai-chat-secret-key-2026-secure";
                const jwt = (await import("jsonwebtoken")).default;
                const decoded = jwt.verify(token, JWT_SECRET);
                user = await User.findById(decoded.id).select("-password");
            } catch (jwtErr) {
                // Token expired/invalid, continue to fallback
            }
        }

        // 2. If no valid user from token, fetch primary or first user
        if (!user) {
            user = await User.findOne({ email: "karanprasad7654@gmail.com" });
        }
        if (!user) {
            user = await User.findOne({});
        }

        // 3. If no user in database at all, create default profile
        if (!user) {
            user = await User.create({
                name: "Karan Prasad",
                email: "karanprasad7654@gmail.com",
                password: "password123",
                username: "karanprasad"
            });
        }

        const sessionToken = generateToken(user._id);
        setTokenCookie(res, sessionToken);

        res.json({
            user: user.toJSON ? user.toJSON() : user,
            token: sessionToken
        });
    } catch (err) {
        console.error("Session endpoint error:", err);
        res.status(500).json({ error: "Failed to initialize user session" });
    }
});

export default router;

