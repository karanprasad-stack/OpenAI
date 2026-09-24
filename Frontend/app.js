// ═══════════════════════════════════════════════════════════
//  JARVIS — MAIN CONTROLLER & APPLICATION ENTRY
// ═══════════════════════════════════════════════════════════

import { assistantService } from "./services/assistantService.js";
import { renderMarkdown, escapeHtml } from "./modules/markdownRenderer.js";
import { renderGreeting } from "./components/greeting.js";
import { renderJarvisStatus, updateJarvisStatusState } from "./components/jarvisStatus.js";
import { renderCapabilityCards } from "./components/capabilityCards.js";
import { createActionIndicator, updateActionIndicator, renderActionCard } from "./components/actionStatus.js";
import { VoiceButtonController } from "./components/voiceButton.js";
import { SettingsModalController } from "./components/settingsModal.js";

// ── Application State ──
const state = {
    user: {
        name: "Karan Prasad",
        email: "karanprasad7654@gmail.com"
    },
    conversations: [],
    activeConversationId: null,
    searchQuery: "",
    isProcessing: false,
    selectedFile: null,
    settingsModal: null,
    voiceController: null,
    activeContextMenuConv: null
};

// ── DOM References ──
const els = {
    appLayout: document.getElementById("appLayout"),
    authContainer: document.getElementById("authContainer"),
    
    // Top Bar
    activeThreadTitle: document.getElementById("activeThreadTitle"),
    jarvisStatusContainer: document.getElementById("jarvisStatusContainer"),
    sidebarToggleBtn: document.getElementById("sidebarToggleBtn"),
    headerNewChatBtn: document.getElementById("headerNewChatBtn"),
    headerSettingsBtn: document.getElementById("headerSettingsBtn"),

    // Sidebar
    sidebar: document.getElementById("sidebar"),
    sidebarOverlay: document.getElementById("sidebarOverlay"),
    newChatBtn: document.getElementById("newChatBtn"),
    sidebarSearchInput: document.getElementById("sidebarSearchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    sidebarHistory: document.getElementById("sidebarHistory"),
    sidebarNavCategories: document.getElementById("sidebarNavCategories"),

    // User Profile
    userProfileCard: document.getElementById("userProfileCard"),
    userPopupMenu: document.getElementById("userPopupMenu"),
    menuProfileBtn: document.getElementById("menuProfileBtn"),
    menuSettingsBtn: document.getElementById("menuSettingsBtn"),
    menuAppearanceBtn: document.getElementById("menuAppearanceBtn"),
    menuSignOutBtn: document.getElementById("menuSignOutBtn"),

    // Main Chat View
    chatScrollContainer: document.getElementById("chatScrollContainer"),
    welcomeScreen: document.getElementById("welcomeScreen"),
    greetingContainer: document.getElementById("greetingContainer"),
    suggestionsGrid: document.getElementById("suggestionsGrid"),
    messagesFeed: document.getElementById("messagesFeed"),

    // Floating Context Menu
    floatingContextMenu: document.getElementById("floatingContextMenu"),
    ctxRenameBtn: document.getElementById("ctxRenameBtn"),
    ctxPinBtn: document.getElementById("ctxPinBtn"),
    ctxDuplicateBtn: document.getElementById("ctxDuplicateBtn"),
    ctxDeleteBtn: document.getElementById("ctxDeleteBtn"),

    // Composer
    composerBox: document.getElementById("composerBox"),
    composerInput: document.getElementById("composerInput"),
    attachBtn: document.getElementById("attachBtn"),
    fileInput: document.getElementById("fileInput"),
    filePreviewBar: document.getElementById("filePreviewBar"),
    fileNameLabel: document.getElementById("fileNameLabel"),
    removeFileBtn: document.getElementById("removeFileBtn"),
    dictationBtn: document.getElementById("dictationBtn"),
    sendSubmitBtn: document.getElementById("sendSubmitBtn"),

    // Settings Modal
    settingsModalBackdrop: document.getElementById("settingsModalBackdrop"),
    settingsModalCloseBtn: document.getElementById("settingsModalCloseBtn")
};

// ═══════════════════════════════════════════════════════════
//  1. INITIALIZATION
// ═══════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", async () => {
    initJARVIS();
});

async function initJARVIS() {
    // 1. Ensure user session is initialized
    try {
        await assistantService.ensureSession();
        if (assistantService.currentUser) {
            state.user.name = assistantService.currentUser.name || state.user.name;
            state.user.email = assistantService.currentUser.email || state.user.email;
        }
    } catch (err) {
        console.warn("Session init warning:", err);
    }

    // 2. Dynamic Greeting
    renderGreeting(els.greetingContainer, state.user.name.split(" ")[0]);

    // 3. Status Pill with Telemetry Popover
    const statusData = await assistantService.getStatus();
    renderJarvisStatus(els.jarvisStatusContainer, statusData);

    // 4. Capability Cards
    renderCapabilityCards(els.suggestionsGrid, (promptText) => {
        els.composerInput.value = promptText;
        autoResizeTextarea();
        handleSendMessage();
    });

    // 5. Voice Controller
    state.voiceController = new VoiceButtonController(els.dictationBtn, (transcript) => {
        els.composerInput.value = transcript;
        autoResizeTextarea();
        handleSendMessage();
    });

    // 6. Settings Modal Controller
    state.settingsModal = new SettingsModalController(els.settingsModalBackdrop, els.settingsModalCloseBtn);

    // 7. Setup Event Listeners & Load Real Conversations
    setupEventListeners();
    await loadConversations();
}

// ═══════════════════════════════════════════════════════════
//  2. EVENT LISTENERS
// ═══════════════════════════════════════════════════════════

function setupEventListeners() {
    // Single Global Sidebar Toggle
    if (els.sidebarToggleBtn) {
        els.sidebarToggleBtn.addEventListener("click", () => {
            if (window.innerWidth <= 768) {
                const isOpen = els.sidebar.classList.toggle("open");
                els.sidebarOverlay.classList.toggle("open", isOpen);
            } else {
                const isCollapsed = els.sidebar.classList.toggle("collapsed");
                localStorage.setItem("jarvis_sidebar_collapsed", isCollapsed ? "true" : "false");
            }
        });
    }

    if (localStorage.getItem("jarvis_sidebar_collapsed") === "true" && window.innerWidth > 768) {
        els.sidebar.classList.add("collapsed");
    }

    els.sidebarOverlay.addEventListener("click", closeMobileSidebar);

    // New Conversation
    els.newChatBtn.addEventListener("click", createNewChat);
    els.headerNewChatBtn.addEventListener("click", createNewChat);

    // Search Box
    els.sidebarSearchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        els.searchClearBtn.style.display = state.searchQuery ? "block" : "none";
        renderSidebarConversations();
    });

    els.searchClearBtn.addEventListener("click", () => {
        els.sidebarSearchInput.value = "";
        state.searchQuery = "";
        els.searchClearBtn.style.display = "none";
        renderSidebarConversations();
    });

    // Sidebar Category Tabs
    document.querySelectorAll(".sidebar-nav-item").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".sidebar-nav-item").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });

    // User Profile Popup
    els.userProfileCard.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = els.userPopupMenu.style.display === "flex";
        els.userPopupMenu.style.display = isOpen ? "none" : "flex";
        closeFloatingContextMenu();
    });

    document.addEventListener("click", (e) => {
        els.userPopupMenu.style.display = "none";
        if (!els.floatingContextMenu.contains(e.target)) {
            closeFloatingContextMenu();
        }
    });

    // Settings Menu Openers
    els.menuProfileBtn.addEventListener("click", () => state.settingsModal.open("assistant"));
    els.menuSettingsBtn.addEventListener("click", () => state.settingsModal.open("assistant"));
    els.menuAppearanceBtn.addEventListener("click", () => state.settingsModal.open("appearance"));
    els.headerSettingsBtn.addEventListener("click", () => state.settingsModal.open("appearance"));

    // Theme Switchers
    document.querySelectorAll(".theme-card-option").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".theme-card-option").forEach(c => c.classList.remove("active"));
            card.classList.add("active");
            const theme = card.dataset.theme;
            document.documentElement.setAttribute("data-theme", theme);
        });
    });

    // Accent Switchers
    document.querySelectorAll(".accent-swatch-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".accent-swatch-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            const accent = btn.dataset.accent;
            document.documentElement.setAttribute("data-accent", accent);
        });
    });

    // Composer Input Events
    els.composerInput.addEventListener("input", autoResizeTextarea);
    els.composerInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    els.sendSubmitBtn.addEventListener("click", handleSendMessage);

    // File Attachment
    els.attachBtn.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            state.selectedFile = file;
            els.fileNameLabel.textContent = file.name;
            els.filePreviewBar.style.display = "flex";
        }
    });

    els.removeFileBtn.addEventListener("click", () => {
        state.selectedFile = null;
        els.fileInput.value = "";
        els.filePreviewBar.style.display = "none";
    });

    // Floating Context Menu Actions
    els.ctxRenameBtn.addEventListener("click", async () => {
        if (!state.activeContextMenuConv) return;
        const conv = state.activeContextMenuConv;
        closeFloatingContextMenu();
        const newTitle = prompt("Enter new title for conversation:", conv.title);
        if (newTitle && newTitle.trim() && newTitle.trim() !== conv.title) {
            const trimmedTitle = newTitle.trim();
            const success = await assistantService.renameConversation(conv.id, trimmedTitle);
            if (success) {
                conv.title = trimmedTitle;
                if (state.activeConversationId === conv.id) {
                    els.activeThreadTitle.textContent = conv.title;
                }
                await loadConversations();
            }
        }
    });

    els.ctxPinBtn.addEventListener("click", async () => {
        if (!state.activeContextMenuConv) return;
        const conv = state.activeContextMenuConv;
        closeFloatingContextMenu();
        const newPinnedState = !conv.pinned;
        const success = await assistantService.pinConversation(conv.id, newPinnedState);
        if (success) {
            conv.pinned = newPinnedState;
            await loadConversations();
        }
    });

    els.ctxDuplicateBtn.addEventListener("click", async () => {
        if (!state.activeContextMenuConv) return;
        const conv = state.activeContextMenuConv;
        closeFloatingContextMenu();
        try {
            const threadData = await assistantService.getThread(conv.id);
            const duplicated = await assistantService.createConversation(`${conv.title} (Copy)`);
            if (duplicated) {
                // If there were messages, we open the new thread
                await loadConversations();
                openConversation(duplicated.id);
            }
        } catch (err) {
            console.error("Duplicate error:", err);
        }
    });

    els.ctxDeleteBtn.addEventListener("click", async () => {
        if (!state.activeContextMenuConv) return;
        const conv = state.activeContextMenuConv;
        closeFloatingContextMenu();
        if (confirm(`Delete conversation "${conv.title}"?`)) {
            const success = await assistantService.deleteConversation(conv.id);
            if (success) {
                state.conversations = state.conversations.filter(c => c.id !== conv.id);
                if (state.activeConversationId === conv.id) {
                    createNewChat();
                } else {
                    await loadConversations();
                }
            }
        }
    });

    // Global Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "k") {
            e.preventDefault();
            els.sidebarSearchInput.focus();
        } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "O" || e.key === "o")) {
            e.preventDefault();
            createNewChat();
        } else if (e.key === "Escape") {
            state.settingsModal.close();
            closeMobileSidebar();
            closeFloatingContextMenu();
        }
    });
}

// ═══════════════════════════════════════════════════════════
//  3. CONVERSATION MANAGEMENT & SIDEBAR
// ═══════════════════════════════════════════════════════════

async function loadConversations() {
    state.conversations = await assistantService.getConversations();
    renderSidebarConversations();
}

function renderSidebarConversations() {
    els.sidebarHistory.innerHTML = "";

    let list = state.conversations;
    if (state.searchQuery) {
        list = list.filter(c => 
            (c.title && c.title.toLowerCase().includes(state.searchQuery)) || 
            (c.preview && c.preview.toLowerCase().includes(state.searchQuery))
        );
    }

    if (list.length === 0) {
        els.sidebarHistory.innerHTML = `
            <div class="empty-history-state">
                <div class="empty-history-icon">💬</div>
                <div class="empty-history-title">No conversations yet</div>
                <div class="empty-history-sub">Start a new conversation with JARVIS.</div>
            </div>
        `;
        return;
    }

    // Dynamic Date Grouping
    const groups = {
        "Today": [],
        "Yesterday": [],
        "Previous 7 days": [],
        "Older": []
    };

    list.forEach(conv => {
        const grp = conv.group || assistantService.computeDateGroup(conv.updatedAt || conv.timestamp);
        if (groups[grp]) {
            groups[grp].push(conv);
        } else {
            groups["Older"].push(conv);
        }
    });

    Object.keys(groups).forEach(groupName => {
        const convs = groups[groupName];
        if (convs.length === 0) return;

        const headerEl = document.createElement("div");
        headerEl.className = "history-group-title";
        headerEl.textContent = groupName;
        els.sidebarHistory.appendChild(headerEl);

        convs.forEach(conv => {
            const item = document.createElement("div");
            item.className = `thread-item ${state.activeConversationId === conv.id ? "active" : ""}`;
            item.title = conv.title || "Conversation";

            item.innerHTML = `
                <span class="thread-item-title">${conv.pinned ? "📌 " : ""}${escapeHtml(conv.title || "New Chat")}</span>
                <button class="thread-item-dots" title="Conversation Options">•••</button>
            `;

            item.addEventListener("click", () => openConversation(conv.id));

            const dotsBtn = item.querySelector(".thread-item-dots");
            dotsBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                openFloatingContextMenu(conv, dotsBtn);
            });

            els.sidebarHistory.appendChild(item);
        });
    });
}

function openFloatingContextMenu(conv, triggerBtn) {
    state.activeContextMenuConv = conv;
    const rect = triggerBtn.getBoundingClientRect();
    
    // Position menu beside trigger button
    let left = rect.right + 6;
    let top = rect.top - 4;

    // Guard against viewport overflow
    if (left + 190 > window.innerWidth) {
        left = rect.left - 186;
    }
    if (top + 160 > window.innerHeight) {
        top = window.innerHeight - 170;
    }

    els.floatingContextMenu.style.left = `${left}px`;
    els.floatingContextMenu.style.top = `${top}px`;
    els.floatingContextMenu.style.display = "flex";

    // Update pin label
    els.ctxPinBtn.querySelector("span:last-child").textContent = conv.pinned ? "Unpin Chat" : "Pin Chat";
}

function closeFloatingContextMenu() {
    els.floatingContextMenu.style.display = "none";
    state.activeContextMenuConv = null;
}

async function openConversation(id) {
    state.activeConversationId = id;
    renderSidebarConversations();

    els.welcomeScreen.style.display = "none";
    els.messagesFeed.style.display = "flex";
    els.messagesFeed.innerHTML = `
        <div class="message-loading-state" style="padding: 24px; text-align: center; color: var(--text-muted);">
            <span>Loading conversation...</span>
        </div>
    `;

    closeMobileSidebar();

    try {
        const threadData = await assistantService.getThread(id);
        if (!threadData) {
            els.messagesFeed.innerHTML = `<div style="padding:24px; color:var(--text-muted);">Conversation not found.</div>`;
            return;
        }

        els.activeThreadTitle.textContent = threadData.title || "Conversation";
        els.messagesFeed.innerHTML = "";

        if (threadData.messages && threadData.messages.length > 0) {
            threadData.messages.forEach(msg => {
                appendMessageBubble(msg.role, msg.content, msg.action, false);
            });
        }

        scrollToBottom();
    } catch (err) {
        console.error("Failed to load thread:", err);
        els.messagesFeed.innerHTML = `<div style="padding:24px; color:var(--text-danger);">Failed to load messages: ${err.message}</div>`;
    }
}

function createNewChat() {
    state.activeConversationId = null;
    els.activeThreadTitle.textContent = "New Conversation";
    els.messagesFeed.innerHTML = "";
    els.messagesFeed.style.display = "none";
    els.welcomeScreen.style.display = "flex";
    renderSidebarConversations();
    closeMobileSidebar();
    els.composerInput.focus();
}

function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarOverlay.classList.remove("open");
}

// ═══════════════════════════════════════════════════════════
//  4. CHAT COMPOSER & REAL JARVIS ASSISTANT FLOW
// ═══════════════════════════════════════════════════════════

async function handleSendMessage() {
    const text = els.composerInput.value.trim();
    if (!text || state.isProcessing) return;

    state.isProcessing = true;
    els.sendSubmitBtn.disabled = true;
    els.composerInput.value = "";
    autoResizeTextarea();

    // Clear file selection
    if (state.selectedFile) {
        state.selectedFile = null;
        els.fileInput.value = "";
        els.filePreviewBar.style.display = "none";
    }

    // Switch from welcome screen to messages feed
    els.welcomeScreen.style.display = "none";
    els.messagesFeed.style.display = "flex";

    // Append User Message Bubble immediately
    appendMessageBubble("user", text);
    scrollToBottom();

    // Show dynamic thinking indicator in chat
    const actionStateIndicator = createActionIndicator("Thinking...");
    els.messagesFeed.appendChild(actionStateIndicator);
    scrollToBottom();

    // Update Top Status Pill to Processing
    updateJarvisStatusState(els.jarvisStatusContainer, true);

    try {
        // 1. If starting fresh chat, create thread first
        if (!state.activeConversationId) {
            const initialTitle = text.length > 30 ? text.substring(0, 27) + "..." : text;
            const newConv = await assistantService.createConversation(initialTitle);
            state.activeConversationId = newConv.id;
            els.activeThreadTitle.textContent = newConv.title;
            state.conversations.unshift(newConv);
            renderSidebarConversations();
        }

        // 2. Send message to backend LLM
        const response = await assistantService.sendMessage(state.activeConversationId, text, {}, (stateUpdate) => {
            if (stateUpdate) {
                updateActionIndicator(actionStateIndicator, stateUpdate);
            }
        });

        // 3. Remove state indicator & show real assistant response
        actionStateIndicator.remove();
        updateJarvisStatusState(els.jarvisStatusContainer, false);

        appendMessageBubble("assistant", response.content, response.action);
        scrollToBottom();

        // 4. Update title if generated by backend
        if (response.threadTitle) {
            els.activeThreadTitle.textContent = response.threadTitle;
            const currentConv = state.conversations.find(c => c.id === state.activeConversationId);
            if (currentConv) {
                currentConv.title = response.threadTitle;
                currentConv.preview = response.threadPreview || text;
            }
        }

        // 5. Refresh sidebar conversations from DB so order & title are accurate
        await loadConversations();

    } catch (err) {
        console.error("Message send error:", err);
        actionStateIndicator.remove();
        updateJarvisStatusState(els.jarvisStatusContainer, false);
        appendMessageBubble("assistant", `I encountered an issue while generating a response: ${err.message}`);
        scrollToBottom();
    } finally {
        state.isProcessing = false;
        els.sendSubmitBtn.disabled = !els.composerInput.value.trim();
        els.composerInput.focus();
    }
}

function appendMessageBubble(role, content, actionData = null, animate = true) {
    const row = document.createElement("div");
    row.className = `message-row ${role}`;
    if (!animate) row.style.animation = "none";

    const isUser = role === "user";
    const avatarContent = isUser ? "K" : "⚡";
    const formattedHtml = isUser ? escapeHtml(content) : renderMarkdown(content);
    const actionCardHtml = actionData ? renderActionCard(actionData) : "";

    row.innerHTML = `
        <div class="msg-avatar">${avatarContent}</div>
        <div class="msg-bubble-container">
            <div class="msg-bubble">
                ${formattedHtml}
                ${actionCardHtml}
            </div>
        </div>
    `;

    // Copy code snippet buttons inside assistant responses
    row.querySelectorAll(".copy-code-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const codeBlock = btn.closest(".code-block-wrapper").querySelector("code");
            if (codeBlock) {
                navigator.clipboard.writeText(codeBlock.textContent);
                btn.textContent = "Copied!";
                setTimeout(() => btn.textContent = "Copy code", 2000);
            }
        });
    });

    els.messagesFeed.appendChild(row);
}

// ═══════════════════════════════════════════════════════════
//  5. HELPER UTILITIES
// ═══════════════════════════════════════════════════════════

function autoResizeTextarea() {
    els.composerInput.style.height = "auto";
    els.composerInput.style.height = Math.min(els.composerInput.scrollHeight, 160) + "px";
    els.sendSubmitBtn.disabled = !els.composerInput.value.trim();
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        els.chatScrollContainer.scrollTop = els.chatScrollContainer.scrollHeight;
    });
}
