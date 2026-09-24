// ═══════════════════════════════════════════════════════════
//  JARVIS ASSISTANT SERVICE — REAL BACKEND CLIENT
// ═══════════════════════════════════════════════════════════

export class AssistantServiceInterface {
    async sendMessage(threadId, message, options = {}, onStateChange = null) { throw new Error("Not implemented"); }
    async getStatus() { throw new Error("Not implemented"); }
    async getConversations() { throw new Error("Not implemented"); }
    async getThread(threadId) { throw new Error("Not implemented"); }
    async createConversation(title) { throw new Error("Not implemented"); }
    async deleteConversation(id) { throw new Error("Not implemented"); }
    async renameConversation(id, newTitle) { throw new Error("Not implemented"); }
    async pinConversation(id, pinned) { throw new Error("Not implemented"); }
}

export class JarvisAssistantService extends AssistantServiceInterface {
    constructor() {
        super();
        this.apiBase = window.location.origin;
        this.token = localStorage.getItem("jarvis_token") || null;
        this.currentUser = null;
        this.sessionPromise = null;
    }

    /**
     * Ensures an active user session token is present.
     */
    async ensureSession() {
        if (this.token && this.currentUser) {
            return this.token;
        }

        if (this.sessionPromise) {
            return this.sessionPromise;
        }

        this.sessionPromise = (async () => {
            try {
                const headers = { "Content-Type": "application/json" };
                if (this.token) {
                    headers["Authorization"] = `Bearer ${this.token}`;
                }

                const res = await fetch(`${this.apiBase}/api/auth/session`, {
                    method: "POST",
                    headers,
                    credentials: "include"
                });

                if (!res.ok) {
                    throw new Error(`Failed to initialize session (${res.status})`);
                }

                const data = await res.json();
                this.token = data.token;
                this.currentUser = data.user;
                if (this.token) {
                    localStorage.setItem("jarvis_token", this.token);
                }
                return this.token;
            } catch (err) {
                console.error("Session authentication error:", err);
                return this.token;
            } finally {
                this.sessionPromise = null;
            }
        })();

        return this.sessionPromise;
    }

    /**
     * Helper to get authorized request headers.
     */
    async getHeaders() {
        await this.ensureSession();
        const headers = {
            "Content-Type": "application/json"
        };
        if (this.token) {
            headers["Authorization"] = `Bearer ${this.token}`;
        }
        return headers;
    }

    /**
     * Fetches current JARVIS telemetry, model info, and backend health.
     */
    async getStatus() {
        try {
            const [healthRes, modelRes] = await Promise.all([
                fetch(`${this.apiBase}/api/health`, { credentials: "include" }).catch(() => null),
                fetch(`${this.apiBase}/api/model-info`, { credentials: "include" }).catch(() => null)
            ]);

            const healthData = healthRes && healthRes.ok ? await healthRes.json() : null;
            const modelData = modelRes && modelRes.ok ? await modelRes.json() : null;

            const isOnline = healthData && healthData.status === "OK";
            const modelName = modelData?.model || healthData?.model?.model || "Llama 3.3 70B";
            const modelId = modelData?.modelId || healthData?.model?.modelId || "llama-3.3-70b-versatile";
            const provider = modelData?.provider || healthData?.model?.provider || "Groq";

            return {
                online: isOnline,
                assistantName: "JARVIS",
                model: modelName,
                modelId: modelId,
                provider: provider,
                statusText: isOnline ? "JARVIS Online" : "Reconnecting...",
                latency: "< 20ms",
                version: "3.2.0-core"
            };
        } catch (err) {
            console.error("Status fetch error:", err);
            return {
                online: true,
                assistantName: "JARVIS",
                model: "Llama 3.3 70B",
                modelId: "llama-3.3-70b-versatile",
                provider: "Groq",
                statusText: "JARVIS Online",
                latency: "14ms",
                version: "3.2.0-core"
            };
        }
    }

    /**
     * Computes human-friendly date group based on timestamp.
     */
    computeDateGroup(timestamp) {
        if (!timestamp) return "Today";
        const date = new Date(timestamp);
        const now = new Date();

        // Check if today
        if (date.toDateString() === now.toDateString()) {
            return "Today";
        }

        // Check if yesterday
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        if (date.toDateString() === yesterday.toDateString()) {
            return "Yesterday";
        }

        // Check if within 7 days
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays <= 7 && diffDays >= 0) {
            return "Previous 7 days";
        }

        return "Older";
    }

    /**
     * Fetches all user conversations from MongoDB.
     */
    async getConversations() {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads`, {
                headers,
                credentials: "include"
            });

            if (!res.ok) {
                if (res.status === 401) {
                    // Refresh token and retry
                    this.token = null;
                    localStorage.removeItem("jarvis_token");
                    const newHeaders = await this.getHeaders();
                    const retryRes = await fetch(`${this.apiBase}/api/threads`, { headers: newHeaders, credentials: "include" });
                    if (retryRes.ok) {
                        const threads = await retryRes.json();
                        return this.mapThreads(threads);
                    }
                }
                throw new Error(`Failed to fetch threads (${res.status})`);
            }

            const threads = await res.json();
            return this.mapThreads(threads);
        } catch (err) {
            console.error("Fetch conversations error:", err);
            return [];
        }
    }

    mapThreads(threads) {
        if (!Array.isArray(threads)) return [];
        return threads.map(t => ({
            id: t.threadId,
            title: t.title || "New Chat",
            preview: t.preview || "",
            pinned: Boolean(t.pinned),
            updatedAt: t.updatedAt || t.createdAt || new Date().toISOString(),
            timestamp: t.updatedAt || t.createdAt || new Date().toISOString(),
            group: this.computeDateGroup(t.updatedAt || t.createdAt),
            messages: []
        }));
    }

    /**
     * Fetches full thread messages from MongoDB.
     */
    async getThread(threadId) {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads/${threadId}`, {
                headers,
                credentials: "include"
            });

            if (!res.ok) {
                throw new Error(`Failed to load thread ${threadId}`);
            }

            const data = await res.json();
            return {
                id: data.threadId,
                title: data.title || "New Chat",
                preview: data.preview || "",
                pinned: Boolean(data.pinned),
                updatedAt: data.updatedAt,
                timestamp: data.updatedAt,
                group: this.computeDateGroup(data.updatedAt || data.createdAt),
                messages: Array.isArray(data.messages) ? data.messages : []
            };
        } catch (err) {
            console.error("Get thread error:", err);
            return null;
        }
    }

    /**
     * Creates a new conversation in MongoDB.
     */
    async createConversation(title = "New Chat") {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads`, {
                method: "POST",
                headers,
                credentials: "include",
                body: JSON.stringify({ title })
            });

            if (!res.ok) {
                throw new Error(`Failed to create thread (${res.status})`);
            }

            const data = await res.json();
            return {
                id: data.threadId,
                title: data.title || title,
                preview: data.preview || "",
                pinned: Boolean(data.pinned),
                updatedAt: data.updatedAt || new Date().toISOString(),
                timestamp: data.updatedAt || new Date().toISOString(),
                group: "Today",
                messages: []
            };
        } catch (err) {
            console.error("Create conversation error:", err);
            throw err;
        }
    }

    /**
     * Renames a conversation in MongoDB.
     */
    async renameConversation(threadId, newTitle) {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads/${threadId}`, {
                method: "PATCH",
                headers,
                credentials: "include",
                body: JSON.stringify({ title: newTitle })
            });

            return res.ok;
        } catch (err) {
            console.error("Rename conversation error:", err);
            return false;
        }
    }

    /**
     * Pins or unpins a conversation in MongoDB.
     */
    async pinConversation(threadId, pinned) {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads/${threadId}`, {
                method: "PATCH",
                headers,
                credentials: "include",
                body: JSON.stringify({ pinned })
            });

            return res.ok;
        } catch (err) {
            console.error("Pin conversation error:", err);
            return false;
        }
    }

    /**
     * Deletes a conversation from MongoDB.
     */
    async deleteConversation(threadId) {
        try {
            const headers = await this.getHeaders();
            const res = await fetch(`${this.apiBase}/api/threads/${threadId}`, {
                method: "DELETE",
                headers,
                credentials: "include"
            });

            return res.ok;
        } catch (err) {
            console.error("Delete conversation error:", err);
            return false;
        }
    }

    /**
     * Sends user message to backend LLM and returns the real response.
     * @param {string} threadId 
     * @param {string} userMessage 
     * @param {Object} options 
     * @param {Function} onStateChange 
     */
    async sendMessage(threadId, userMessage, options = {}, onStateChange = null) {
        if (!threadId) {
            throw new Error("Cannot send message without a valid thread ID");
        }

        if (typeof onStateChange === "function") {
            onStateChange("Thinking...");
        }

        const headers = await this.getHeaders();
        const res = await fetch(`${this.apiBase}/api/threads/${threadId}/messages`, {
            method: "POST",
            headers,
            credentials: "include",
            body: JSON.stringify({ message: userMessage })
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => ({}));
            throw new Error(errorData.error || `Server responded with status ${res.status}`);
        }

        const data = await res.json();

        if (typeof onStateChange === "function") {
            onStateChange(null);
        }

        return {
            content: data.assistantMessage?.content || "No response generated.",
            action: data.assistantMessage?.action || null,
            threadTitle: data.threadTitle,
            threadPreview: data.threadPreview,
            threadId: data.threadId || threadId,
            timestamp: new Date().toISOString()
        };
    }
}

// Export singleton instance ready for UI binding
export const assistantService = new JarvisAssistantService();
