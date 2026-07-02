// ═══════════════════════════════════════════════════════════
//  AI Chat — Application Logic
// ═══════════════════════════════════════════════════════════

const API = "/api";

// ── DOM Elements ──
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const threadList = document.getElementById("threadList");
const newChatBtn = document.getElementById("newChatBtn");

const welcomeScreen = document.getElementById("welcomeScreen");
const chatContainer = document.getElementById("chatContainer");
const chatMessages = document.getElementById("chatMessages");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const welcomeSuggestions = document.getElementById("welcomeSuggestions");

// ── State ──
let threads = [];
let activeThreadId = null;
let isLoading = false;

// ═══════════════════════════════════════════════════════════
//  INITIALIZATION
// ═══════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
    loadThreads();
    setupEventListeners();
});

function setupEventListeners() {
    // Send message
    sendBtn.addEventListener("click", handleSend);
    messageInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    // Auto-resize textarea
    messageInput.addEventListener("input", () => {
        messageInput.style.height = "auto";
        messageInput.style.height = Math.min(messageInput.scrollHeight, 200) + "px";
        sendBtn.disabled = !messageInput.value.trim();
    });

    // New chat
    newChatBtn.addEventListener("click", () => {
        activeThreadId = null;
        showWelcome();
        closeSidebar();
        setActiveThreadUI(null);
        messageInput.focus();
    });

    // Suggestion cards
    welcomeSuggestions.addEventListener("click", (e) => {
        const card = e.target.closest(".suggestion-card");
        if (card) {
            const prompt = card.dataset.prompt;
            messageInput.value = prompt;
            sendBtn.disabled = false;
            handleSend();
        }
    });

    // Mobile sidebar
    sidebarToggle.addEventListener("click", toggleSidebar);
    sidebarOverlay.addEventListener("click", closeSidebar);
}

// ═══════════════════════════════════════════════════════════
//  API CALLS
// ═══════════════════════════════════════════════════════════

async function loadThreads() {
    try {
        const res = await fetch(`${API}/threads`);
        threads = await res.json();
        renderThreadList();
    } catch (err) {
        console.error("Failed to load threads:", err);
    }
}

async function createThread(firstMessage) {
    try {
        const res = await fetch(`${API}/threads`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: "New Chat" })
        });
        const thread = await res.json();
        threads.unshift(thread);
        renderThreadList();
        return thread.threadId;
    } catch (err) {
        console.error("Failed to create thread:", err);
        return null;
    }
}

async function loadThread(threadId) {
    try {
        const res = await fetch(`${API}/threads/${threadId}`);
        const thread = await res.json();
        return thread;
    } catch (err) {
        console.error("Failed to load thread:", err);
        return null;
    }
}

async function sendMessage(threadId, message) {
    const res = await fetch(`${API}/threads/${threadId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
    });
    if (!res.ok) throw new Error("Failed to send message");
    return await res.json();
}

async function deleteThread(threadId) {
    try {
        await fetch(`${API}/threads/${threadId}`, { method: "DELETE" });
        threads = threads.filter(t => t.threadId !== threadId);
        renderThreadList();
        if (activeThreadId === threadId) {
            activeThreadId = null;
            showWelcome();
        }
    } catch (err) {
        console.error("Failed to delete thread:", err);
    }
}

// ═══════════════════════════════════════════════════════════
//  THREAD LIST (Sidebar)
// ═══════════════════════════════════════════════════════════

function renderThreadList() {
    threadList.innerHTML = "";

    if (threads.length === 0) {
        threadList.innerHTML = `
            <div style="padding: 16px 12px; color: var(--text-tertiary); font-size: 13px; text-align: center;">
                No conversations yet
            </div>
        `;
        return;
    }

    threads.forEach(thread => {
        const item = document.createElement("div");
        item.className = `thread-item${thread.threadId === activeThreadId ? " active" : ""}`;
        item.dataset.threadId = thread.threadId;

        item.innerHTML = `
            <span class="thread-item-text">${escapeHtml(thread.title)}</span>
            <button class="thread-item-delete" title="Delete chat" data-delete="${thread.threadId}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
            </button>
        `;

        item.addEventListener("click", (e) => {
            if (e.target.closest(".thread-item-delete")) {
                e.stopPropagation();
                deleteThread(thread.threadId);
                return;
            }
            openThread(thread.threadId);
            closeSidebar();
        });

        threadList.appendChild(item);
    });
}

function setActiveThreadUI(threadId) {
    document.querySelectorAll(".thread-item").forEach(item => {
        item.classList.toggle("active", item.dataset.threadId === threadId);
    });
}

// ═══════════════════════════════════════════════════════════
//  CHAT INTERFACE
// ═══════════════════════════════════════════════════════════

function showWelcome() {
    welcomeScreen.style.display = "flex";
    chatContainer.style.display = "none";
}

function showChat() {
    welcomeScreen.style.display = "none";
    chatContainer.style.display = "flex";
}

async function openThread(threadId) {
    activeThreadId = threadId;
    setActiveThreadUI(threadId);
    showChat();
    chatMessages.innerHTML = "";

    const thread = await loadThread(threadId);
    if (!thread) return;

    thread.messages.forEach(msg => {
        appendMessage(msg.role, msg.content, false);
    });

    scrollToBottom();
    messageInput.focus();
}

async function handleSend() {
    const text = messageInput.value.trim();
    if (!text || isLoading) return;

    isLoading = true;
    sendBtn.disabled = true;
    messageInput.value = "";
    messageInput.style.height = "auto";

    // If no active thread, create one
    if (!activeThreadId) {
        showChat();
        const threadId = await createThread(text);
        if (!threadId) {
            isLoading = false;
            return;
        }
        activeThreadId = threadId;
        setActiveThreadUI(threadId);
    }

    // Show user message immediately
    appendMessage("user", text);

    // Show typing indicator
    const typingEl = showTypingIndicator();

    try {
        const response = await sendMessage(activeThreadId, text);

        // Remove typing indicator
        typingEl.remove();

        // Show assistant message
        appendMessage("assistant", response.assistantMessage.content);

        // Update thread title in sidebar
        await loadThreads();
        setActiveThreadUI(activeThreadId);
    } catch (err) {
        typingEl.remove();
        appendMessage("assistant", "⚠️ Something went wrong. Please check your API key and try again.");
        console.error("Send error:", err);
    }

    isLoading = false;
    sendBtn.disabled = !messageInput.value.trim();
    messageInput.focus();
}

// ═══════════════════════════════════════════════════════════
//  MESSAGE RENDERING
// ═══════════════════════════════════════════════════════════

function appendMessage(role, content, animate = true) {
    const msg = document.createElement("div");
    msg.className = `message ${role}`;
    if (!animate) msg.style.animation = "none";

    const avatarLabel = role === "user" ? "You" : "AI";
    const formattedContent = formatMessage(content);

    msg.innerHTML = `
        <div class="message-avatar">${avatarLabel === "You" ? "Y" : "✦"}</div>
        <div class="message-content">${formattedContent}</div>
    `;

    chatMessages.appendChild(msg);
    scrollToBottom();
}

function showTypingIndicator() {
    const msg = document.createElement("div");
    msg.className = "message assistant";
    msg.innerHTML = `
        <div class="message-avatar">✦</div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    `;
    chatMessages.appendChild(msg);
    scrollToBottom();
    return msg;
}

// ═══════════════════════════════════════════════════════════
//  MESSAGE FORMATTING (Simple Markdown)
// ═══════════════════════════════════════════════════════════

function formatMessage(text) {
    if (!text) return "";

    // Escape HTML
    let html = escapeHtml(text);

    // Code blocks (```)
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
        return `<pre><code>${code.trim()}</code></pre>`;
    });

    // Inline code
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // Bold
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

    // Italic
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // Unordered list
    html = html.replace(/^[-*] (.+)$/gm, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);

    // Ordered list
    html = html.replace(/^\d+\. (.+)$/gm, "<li>$1</li>");
    // Wrap consecutive <li> from ordered lists
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => {
        if (match.includes("<ul>")) return match;
        return `<ol>${match}</ol>`;
    });

    // Paragraphs: split by double newline
    html = html.replace(/\n\n/g, "</p><p>");

    // Single newlines to <br> (but not inside pre/code)
    html = html.replace(/\n/g, "<br>");

    // Wrap in <p> if not starting with a block element
    if (!html.startsWith("<pre>") && !html.startsWith("<ul>") && !html.startsWith("<ol>")) {
        html = `<p>${html}</p>`;
    }

    return html;
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ═══════════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════════

function scrollToBottom() {
    requestAnimationFrame(() => {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    });
}

// ── Mobile sidebar ──
function toggleSidebar() {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("open");
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("open");
}
