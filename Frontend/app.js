// ═══════════════════════════════════════════════════════════
//  AI ASSISTANT — MAIN APPLICATION CONTROLLER
// ═══════════════════════════════════════════════════════════

const API_BASE = "/api";

// ── Application State ──
const state = {
    user: null,
    token: localStorage.getItem("auth_token") || null,
    threads: [],
    activeThreadId: null,
    activeThreadMessages: [],
    searchQuery: "",
    isResponding: false,
    selectedFile: null,
    isRecording: false,
    recognition: null
};

// ── DOM Elements ──
const els = {
    // Containers & Views
    authContainer: document.getElementById("authContainer"),
    appLayout: document.getElementById("appLayout"),
    
    // Auth Form Elements
    loginForm: document.getElementById("loginForm"),
    registerForm: document.getElementById("registerForm"),
    authTitle: document.getElementById("authTitle"),
    authSubtitle: document.getElementById("authSubtitle"),
    authAlert: document.getElementById("authAlert"),
    showRegisterLink: document.getElementById("showRegisterLink"),
    showLoginLink: document.getElementById("showLoginLink"),
    loginSubmitBtn: document.getElementById("loginSubmitBtn"),
    registerSubmitBtn: document.getElementById("registerSubmitBtn"),

    // Sidebar Elements
    sidebar: document.getElementById("sidebar"),
    sidebarToggleBtn: document.getElementById("sidebarToggleBtn"),
    sidebarCloseMobileBtn: document.getElementById("sidebarCloseMobileBtn"),
    sidebarOverlay: document.getElementById("sidebarOverlay"),
    newChatBtn: document.getElementById("newChatBtn"),
    sidebarSearchInput: document.getElementById("sidebarSearchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    sidebarHistory: document.getElementById("sidebarHistory"),
    userProfileCard: document.getElementById("userProfileCard"),
    userAvatar: document.getElementById("userAvatar"),
    userName: document.getElementById("userName"),
    userEmail: document.getElementById("userEmail"),
    userPopupMenu: document.getElementById("userPopupMenu"),
    menuProfileBtn: document.getElementById("menuProfileBtn"),
    menuSettingsBtn: document.getElementById("menuSettingsBtn"),
    menuAppearanceBtn: document.getElementById("menuAppearanceBtn"),
    menuShortcutsBtn: document.getElementById("menuShortcutsBtn"),
    menuSignOutBtn: document.getElementById("menuSignOutBtn"),

    // Main Chat Elements
    mobileMenuBtn: document.getElementById("mobileMenuBtn"),
    activeThreadTitle: document.getElementById("activeThreadTitle"),
    modelNameLabel: document.getElementById("modelNameLabel"),
    intelBadge: document.getElementById("intelBadge"),
    headerNewChatBtn: document.getElementById("headerNewChatBtn"),
    headerSettingsBtn: document.getElementById("headerSettingsBtn"),
    chatScrollContainer: document.getElementById("chatScrollContainer"),
    welcomeScreen: document.getElementById("welcomeScreen"),
    suggestionsGrid: document.getElementById("suggestionsGrid"),
    messagesFeed: document.getElementById("messagesFeed"),

    // Composer Inputs
    composerBox: document.getElementById("composerBox"),
    composerInput: document.getElementById("composerInput"),
    attachBtn: document.getElementById("attachBtn"),
    fileInput: document.getElementById("fileInput"),
    filePreviewBar: document.getElementById("filePreviewBar"),
    fileNameLabel: document.getElementById("fileNameLabel"),
    removeFileBtn: document.getElementById("removeFileBtn"),
    dictationBtn: document.getElementById("dictationBtn"),
    sendSubmitBtn: document.getElementById("sendSubmitBtn"),

    // Settings Modal & Panes
    settingsModalBackdrop: document.getElementById("settingsModalBackdrop"),
    settingsModalCloseBtn: document.getElementById("settingsModalCloseBtn"),
    modalAvatarPreview: document.getElementById("modalAvatarPreview"),
    avatarFileInput: document.getElementById("avatarFileInput"),
    changeAvatarBtn: document.getElementById("changeAvatarBtn"),
    removeAvatarBtn: document.getElementById("removeAvatarBtn"),
    profileDetailsForm: document.getElementById("profileDetailsForm"),
    profName: document.getElementById("profName"),
    profUsername: document.getElementById("profUsername"),
    profEmail: document.getElementById("profEmail"),
    profBio: document.getElementById("profBio"),
    changePasswordForm: document.getElementById("changePasswordForm"),
    contrastSelect: document.getElementById("contrastSelect"),
    iconColorSelect: document.getElementById("iconColorSelect"),
    toggleHigherIntel: document.getElementById("toggleHigherIntel"),
    toggleDictation: document.getElementById("toggleDictation"),
    toggleEnterToSend: document.getElementById("toggleEnterToSend"),
    toggleTimestamps: document.getElementById("toggleTimestamps"),
    toggleCompactMode: document.getElementById("toggleCompactMode"),
    deleteAccountInitBtn: document.getElementById("deleteAccountInitBtn"),
    deleteConfirmModal: document.getElementById("deleteConfirmModal"),
    cancelDeleteAccountBtn: document.getElementById("cancelDeleteAccountBtn"),
    confirmDeleteAccountBtn: document.getElementById("confirmDeleteAccountBtn")
};

// ═══════════════════════════════════════════════════════════
//  1. INITIALIZATION & AUTH CHECK
// ═══════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
    initAuth();
    initSidebarState();
    setupEventListeners();
    setupDictation();
});

async function initAuth() {
    if (!state.token) {
        showAuthScreen("login");
        return;
    }

    try {
        const res = await apiRequest("/auth/me", "GET");
        if (res && res.user) {
            state.user = res.user;
            applyUserSettings(res.user.settings || {});
            showAppScreen();
            await loadThreads();
        } else {
            handleLogout();
        }
    } catch (err) {
        console.error("Auth check failed:", err);
        handleLogout();
    }
}

function showAuthScreen(view = "login") {
    els.appLayout.style.display = "none";
    els.authContainer.style.display = "flex";
    els.authAlert.style.display = "none";

    if (view === "login") {
        els.authTitle.textContent = "Welcome back";
        els.authSubtitle.textContent = "Continue your conversations with AI Assistant";
        els.loginForm.style.display = "flex";
        els.registerForm.style.display = "none";
    } else {
        els.authTitle.textContent = "Create account";
        els.authSubtitle.textContent = "Get started with your intelligent assistant";
        els.loginForm.style.display = "none";
        els.registerForm.style.display = "flex";
    }
}

function showAppScreen() {
    els.authContainer.style.display = "none";
    els.appLayout.style.display = "flex";

    // Update Sidebar Profile Card
    updateProfileUI();
}

function updateProfileUI() {
    if (!state.user) return;
    
    const initials = (state.user.name || "User")
        .split(" ")
        .map(n => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2);

    if (state.user.avatar) {
        els.userAvatar.innerHTML = `<img src="${state.user.avatar}" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
        els.modalAvatarPreview.innerHTML = `<img src="${state.user.avatar}" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
        els.userAvatar.textContent = initials;
        els.modalAvatarPreview.textContent = initials;
    }

    els.userName.textContent = state.user.name || "User";
    els.userEmail.textContent = state.user.email || "";

    // Fill Settings Profile Inputs
    els.profName.value = state.user.name || "";
    els.profUsername.value = state.user.username || "";
    els.profEmail.value = state.user.email || "";
    els.profBio.value = state.user.bio || "";
}

// ═══════════════════════════════════════════════════════════
//  2. API HELPER
// ═══════════════════════════════════════════════════════════

async function apiRequest(endpoint, method = "GET", body = null, _retries = 3) {
    const headers = { "Content-Type": "application/json" };
    if (state.token) {
        headers["Authorization"] = `Bearer ${state.token}`;
    }

    const config = { method, headers };
    if (body) {
        config.body = JSON.stringify(body);
    }

    const res = await fetch(`${API_BASE}${endpoint}`, config);

    // Guard against non-JSON responses (e.g. Render cold-start HTML gateway pages)
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        if (_retries > 0) {
            // Server is warming up — wait 4s and retry automatically
            await new Promise(r => setTimeout(r, 4000));
            return apiRequest(endpoint, method, body, _retries - 1);
        }
        throw new Error("Server is still warming up — please wait a moment and try again.");
    }

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || "API Request Failed");
    }

    return data;
}

// ═══════════════════════════════════════════════════════════
//  3. EVENT LISTENERS SETUP
// ═══════════════════════════════════════════════════════════

function setupEventListeners() {
    // Auth Navigation Switches
    els.showRegisterLink.addEventListener("click", (e) => { e.preventDefault(); showAuthScreen("register"); });
    els.showLoginLink.addEventListener("click", (e) => { e.preventDefault(); showAuthScreen("login"); });

    // Password Visibility Toggles
    document.querySelectorAll(".toggle-password-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const inputId = btn.dataset.for;
            const input = document.getElementById(inputId);
            if (input) {
                input.type = input.type === "password" ? "text" : "password";
            }
        });
    });

    // Login Submission
    els.loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        setAuthLoading(els.loginSubmitBtn, true);
        hideAuthAlert();

        try {
            const data = await apiRequest("/auth/login", "POST", {
                email: document.getElementById("loginEmail").value.trim(),
                password: document.getElementById("loginPassword").value
            });

            state.token = data.token;
            localStorage.setItem("auth_token", data.token);
            state.user = data.user;
            applyUserSettings(data.user.settings || {});
            showAppScreen();
            await loadThreads();
        } catch (err) {
            showAuthAlert(err.message);
        } finally {
            setAuthLoading(els.loginSubmitBtn, false);
        }
    });

    // Register Submission
    els.registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        setAuthLoading(els.registerSubmitBtn, true);
        hideAuthAlert();

        const password = document.getElementById("regPassword").value;
        const confirmPassword = document.getElementById("regConfirmPassword").value;

        if (password !== confirmPassword) {
            showAuthAlert("Passwords do not match");
            setAuthLoading(els.registerSubmitBtn, false);
            return;
        }

        try {
            const data = await apiRequest("/auth/register", "POST", {
                name: document.getElementById("regName").value.trim(),
                email: document.getElementById("regEmail").value.trim(),
                username: document.getElementById("regUsername").value.trim(),
                password: password,
                confirmPassword: confirmPassword
            });

            state.token = data.token;
            localStorage.setItem("auth_token", data.token);
            state.user = data.user;
            applyUserSettings(data.user.settings || {});
            showAppScreen();
            await loadThreads();
        } catch (err) {
            showAuthAlert(err.message);
        } finally {
            setAuthLoading(els.registerSubmitBtn, false);
        }
    });

    // Sidebar Collapse & Mobile Drawer
    if (els.sidebarToggleBtn) {
        els.sidebarToggleBtn.addEventListener("click", toggleSidebarCollapse);
    }
    if (els.mobileMenuBtn) {
        els.mobileMenuBtn.addEventListener("click", () => {
            els.sidebar.classList.add("open");
            els.sidebarOverlay.classList.add("open");
        });
    }
    if (els.sidebarCloseMobileBtn) {
        els.sidebarCloseMobileBtn.addEventListener("click", closeMobileSidebar);
    }
    els.sidebarOverlay.addEventListener("click", closeMobileSidebar);

    // New Chat Buttons
    els.newChatBtn.addEventListener("click", createNewChat);
    els.headerNewChatBtn.addEventListener("click", createNewChat);

    // Search Box Listener
    els.sidebarSearchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        els.searchClearBtn.style.display = state.searchQuery ? "block" : "none";
        renderSidebarThreads();
    });

    els.searchClearBtn.addEventListener("click", () => {
        els.sidebarSearchInput.value = "";
        state.searchQuery = "";
        els.searchClearBtn.style.display = "none";
        renderSidebarThreads();
    });

    // User Profile Popup Menu
    els.userProfileCard.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = els.userPopupMenu.style.display === "flex";
        els.userPopupMenu.style.display = isOpen ? "none" : "flex";
    });

    document.addEventListener("click", () => {
        els.userPopupMenu.style.display = "none";
        closeAllThreadContextMenus();
    });

    // User Popup Menu Actions
    els.menuProfileBtn.addEventListener("click", () => openSettingsModal("account"));
    els.menuSettingsBtn.addEventListener("click", () => openSettingsModal("chat"));
    els.menuAppearanceBtn.addEventListener("click", () => openSettingsModal("appearance"));
    els.menuShortcutsBtn.addEventListener("click", () => openSettingsModal("shortcuts"));
    els.menuSignOutBtn.addEventListener("click", handleLogout);
    els.headerSettingsBtn.addEventListener("click", () => openSettingsModal("appearance"));

    // Suggestion Cards Click
    els.suggestionsGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".suggestion-card");
        if (card) {
            const prompt = card.dataset.prompt;
            els.composerInput.value = prompt;
            handleSendMessage();
        }
    });

    // Composer Input Events
    els.composerInput.addEventListener("input", autoResizeTextarea);
    els.composerInput.addEventListener("keydown", (e) => {
        const enterToSend = state.user?.settings?.enterToSend ?? true;
        if (enterToSend && e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    els.sendSubmitBtn.addEventListener("click", handleSendMessage);

    // File Attachment Upload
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

    // Settings Modal Tabs & Controls
    els.settingsModalCloseBtn.addEventListener("click", closeSettingsModal);
    els.settingsModalBackdrop.addEventListener("click", (e) => {
        if (e.target === els.settingsModalBackdrop) closeSettingsModal();
    });

    document.querySelectorAll(".nav-tab-item").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".nav-tab-item").forEach(t => t.classList.remove("active"));
            document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));

            tab.classList.add("active");
            const targetPane = document.getElementById(`pane${capitalize(tab.dataset.tab)}`);
            if (targetPane) targetPane.classList.add("active");
        });
    });

    // Theme Selection Options inside Appearance Modal
    document.querySelectorAll(".theme-card-option").forEach(card => {
        card.addEventListener("click", () => {
            const theme = card.dataset.theme;
            updateSettingValue("theme", theme);
        });
    });

    // Accent Color Swatches
    document.querySelectorAll(".accent-swatch-btn").forEach(swatch => {
        swatch.addEventListener("click", () => {
            const accent = swatch.dataset.accent;
            updateSettingValue("accentColor", accent);
        });
    });

    // Contrast & Icon Color selects
    els.contrastSelect.addEventListener("change", (e) => updateSettingValue("contrast", e.target.value));
    els.iconColorSelect.addEventListener("change", (e) => updateSettingValue("iconColor", e.target.value));

    // Chat Toggles
    els.toggleHigherIntel.addEventListener("change", (e) => updateSettingValue("higherIntelligence", e.target.checked));
    els.toggleDictation.addEventListener("change", (e) => updateSettingValue("dictation", e.target.checked));
    els.toggleEnterToSend.addEventListener("change", (e) => updateSettingValue("enterToSend", e.target.checked));
    els.toggleTimestamps.addEventListener("change", (e) => updateSettingValue("showTimestamps", e.target.checked));
    els.toggleCompactMode.addEventListener("change", (e) => updateSettingValue("compactMode", e.target.checked));

    // Profile Details Form Submit
    els.profileDetailsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const updated = await apiRequest("/auth/profile", "PUT", {
                name: els.profName.value.trim(),
                username: els.profUsername.value.trim(),
                bio: els.profBio.value.trim()
            });
            state.user = updated.user;
            updateProfileUI();
            alert("Profile updated successfully!");
        } catch (err) {
            alert(`Error: ${err.message}`);
        }
    });

    // Avatar Upload Handler
    els.changeAvatarBtn.addEventListener("click", () => els.avatarFileInput.click());
    els.avatarFileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async () => {
                const base64 = reader.result;
                try {
                    const updated = await apiRequest("/auth/profile", "PUT", { avatar: base64 });
                    state.user = updated.user;
                    updateProfileUI();
                } catch (err) {
                    alert("Failed to upload avatar image.");
                }
            };
            reader.readAsDataURL(file);
        }
    });

    els.removeAvatarBtn.addEventListener("click", async () => {
        try {
            const updated = await apiRequest("/auth/profile", "PUT", { avatar: "" });
            state.user = updated.user;
            updateProfileUI();
        } catch (err) {
            alert("Failed to remove avatar.");
        }
    });

    // Change Password Form
    els.changePasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const currPassword = document.getElementById("currPassword").value;
        const newPassword = document.getElementById("newPassword").value;
        const confirmNewPassword = document.getElementById("confirmNewPassword").value;

        if (newPassword !== confirmNewPassword) {
            alert("New passwords do not match.");
            return;
        }

        try {
            await apiRequest("/auth/password", "PUT", { currentPassword: currPassword, newPassword, confirmNewPassword });
            alert("Password updated successfully!");
            els.changePasswordForm.reset();
        } catch (err) {
            alert(`Error: ${err.message}`);
        }
    });

    // Delete Account Dialog
    els.deleteAccountInitBtn.addEventListener("click", () => els.deleteConfirmModal.style.display = "flex");
    els.cancelDeleteAccountBtn.addEventListener("click", () => els.deleteConfirmModal.style.display = "none");
    els.confirmDeleteAccountBtn.addEventListener("click", async () => {
        try {
            await apiRequest("/auth/account", "DELETE");
            handleLogout();
        } catch (err) {
            alert(`Failed to delete account: ${err.message}`);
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
            closeSettingsModal();
            els.deleteConfirmModal.style.display = "none";
            closeMobileSidebar();
        }
    });
}

// ═══════════════════════════════════════════════════════════
//  4. THEME & SETTINGS CONTROLLER
// ═══════════════════════════════════════════════════════════

function applyUserSettings(settings) {
    const theme = settings.theme || "system";
    const accent = settings.accentColor || "default";
    const contrast = settings.contrast || "default";
    const iconColor = settings.iconColor || "default";

    // Set Theme Attribute
    if (theme === "system") {
        const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    } else {
        document.documentElement.setAttribute("data-theme", theme);
    }

    document.documentElement.setAttribute("data-accent", accent);
    document.documentElement.setAttribute("data-contrast", contrast);
    document.documentElement.setAttribute("data-icon-color", iconColor);

    // Update Modal Toggles & Controls
    document.querySelectorAll(".theme-card-option").forEach(card => {
        card.classList.toggle("active", card.dataset.theme === theme);
    });

    document.querySelectorAll(".accent-swatch-btn").forEach(swatch => {
        swatch.classList.toggle("active", swatch.dataset.accent === accent);
    });

    els.contrastSelect.value = contrast;
    els.iconColorSelect.value = iconColor;
    els.toggleHigherIntel.checked = Boolean(settings.higherIntelligence);
    els.toggleDictation.checked = settings.dictation !== false;
    els.toggleEnterToSend.checked = settings.enterToSend !== false;
    els.toggleTimestamps.checked = settings.showTimestamps !== false;
    els.toggleCompactMode.checked = Boolean(settings.compactMode);

    // Header Higher Intelligence Badge
    els.intelBadge.style.display = settings.higherIntelligence ? "inline-flex" : "none";
    
    // Dictation Button visibility
    els.dictationBtn.style.display = settings.dictation !== false ? "flex" : "none";
}

async function updateSettingValue(key, value) {
    if (!state.user) return;
    
    const newSettings = { ...state.user.settings, [key]: value };
    applyUserSettings(newSettings);
    state.user.settings = newSettings;

    try {
        await apiRequest("/auth/settings", "PUT", { [key]: value });
    } catch (err) {
        console.error("Failed to persist setting:", err);
    }
}

// ═══════════════════════════════════════════════════════════
//  5. SIDEBAR & CONVERSATION LIST (DATE GROUPING + SEARCH)
// ═══════════════════════════════════════════════════════════

async function loadThreads() {
    try {
        const data = await apiRequest("/threads", "GET");
        state.threads = data;
        renderSidebarThreads();
    } catch (err) {
        console.error("Failed to load threads:", err);
    }
}

function renderSidebarThreads() {
    els.sidebarHistory.innerHTML = "";

    const query = state.searchQuery;
    const filtered = state.threads.filter(t => 
        t.title.toLowerCase().includes(query) || 
        (t.preview && t.preview.toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        els.sidebarHistory.innerHTML = `
            <div style="padding: 24px 12px; color: var(--text-tertiary); font-size: 13px; text-align: center;">
                ${query ? "No matching conversations" : "No conversations yet<br><span style='font-size:12px;opacity:0.8;'>Start a new chat to begin.</span>"}
            </div>
        `;
        return;
    }

    // Group threads by Date (Today, Yesterday, Previous 7 Days, Older)
    const groups = groupThreadsByDate(filtered);

    for (const [groupTitle, groupThreads] of Object.entries(groups)) {
        if (groupThreads.length === 0) continue;

        const groupHeader = document.createElement("div");
        groupHeader.className = "history-group-header";
        groupHeader.textContent = groupTitle;
        els.sidebarHistory.appendChild(groupHeader);

        groupThreads.forEach(thread => {
            const item = document.createElement("div");
            item.className = `thread-item${thread.threadId === state.activeThreadId ? " active" : ""}`;
            item.dataset.threadId = thread.threadId;

            const relTime = formatRelativeTime(thread.updatedAt || thread.createdAt);
            const previewText = thread.preview || "No preview available";
            item.title = `${thread.title}${relTime ? ' • ' + relTime : ''}`;

            item.innerHTML = `
                <div class="thread-item-icon" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                </div>
                <div class="thread-item-body">
                    <div class="thread-item-top">
                        <span class="thread-item-title">${escapeHtml(thread.title)}</span>
                        ${relTime ? `<span class="thread-item-time">${escapeHtml(relTime)}</span>` : ""}
                    </div>
                    <div class="thread-item-preview">${escapeHtml(previewText)}</div>
                </div>
                <button class="thread-actions-btn" title="Options" aria-label="Conversation options">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
                </button>
            `;

            // Click to open thread
            item.addEventListener("click", (e) => {
                if (e.target.closest(".thread-actions-btn")) {
                    e.stopPropagation();
                    openThreadContextMenu(thread, item);
                    return;
                }
                openThread(thread.threadId);
                closeMobileSidebar();
            });

            els.sidebarHistory.appendChild(item);
        });
    }
}

function groupThreadsByDate(threads) {
    const groups = {
        "Today": [],
        "Yesterday": [],
        "Previous 7 Days": [],
        "Older": []
    };

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const sevenDaysStart = todayStart - (86400000 * 7);

    threads.forEach(thread => {
        const time = new Date(thread.updatedAt || thread.createdAt).getTime();
        if (time >= todayStart) {
            groups["Today"].push(thread);
        } else if (time >= yesterdayStart) {
            groups["Yesterday"].push(thread);
        } else if (time >= sevenDaysStart) {
            groups["Previous 7 Days"].push(thread);
        } else {
            groups["Older"].push(thread);
        }
    });

    return groups;
}

function openThreadContextMenu(thread, itemEl) {
    closeAllThreadContextMenus();

    const menu = document.createElement("div");
    menu.className = "thread-context-menu";
    menu.innerHTML = `
        <button class="rename-btn">✏️ Rename</button>
        <button class="delete-btn text-danger">🗑️ Delete</button>
    `;

    menu.querySelector(".rename-btn").addEventListener("click", async (e) => {
        e.stopPropagation();
        menu.remove();
        const newTitle = prompt("Enter new title for conversation:", thread.title);
        if (newTitle && newTitle.trim()) {
            await renameThread(thread.threadId, newTitle.trim());
        }
    });

    menu.querySelector(".delete-btn").addEventListener("click", async (e) => {
        e.stopPropagation();
        menu.remove();
        if (confirm(`Delete conversation "${thread.title}"?`)) {
            await deleteThread(thread.threadId);
        }
    });

    itemEl.appendChild(menu);
}

function closeAllThreadContextMenus() {
    document.querySelectorAll(".thread-context-menu").forEach(m => m.remove());
}

async function renameThread(threadId, newTitle) {
    try {
        await apiRequest(`/threads/${threadId}`, "PATCH", { title: newTitle });
        const thread = state.threads.find(t => t.threadId === threadId);
        if (thread) thread.title = newTitle;
        if (state.activeThreadId === threadId) {
            els.activeThreadTitle.textContent = newTitle;
        }
        renderSidebarThreads();
    } catch (err) {
        alert("Failed to rename thread.");
    }
}

async function deleteThread(threadId) {
    try {
        await apiRequest(`/threads/${threadId}`, "DELETE");
        state.threads = state.threads.filter(t => t.threadId !== threadId);
        renderSidebarThreads();
        if (state.activeThreadId === threadId) {
            createNewChat();
        }
    } catch (err) {
        alert("Failed to delete thread.");
    }
}

function createNewChat() {
    state.activeThreadId = null;
    state.activeThreadMessages = [];
    els.activeThreadTitle.textContent = "New Chat";
    els.messagesFeed.innerHTML = "";
    els.messagesFeed.style.display = "none";
    els.welcomeScreen.style.display = "flex";
    renderSidebarThreads();
    closeMobileSidebar();
    els.composerInput.focus();
}

async function openThread(threadId) {
    state.activeThreadId = threadId;
    renderSidebarThreads();

    els.welcomeScreen.style.display = "none";
    els.messagesFeed.style.display = "flex";
    els.messagesFeed.innerHTML = "";

    try {
        const thread = await apiRequest(`/threads/${threadId}`, "GET");
        els.activeThreadTitle.textContent = thread.title || "Chat";
        state.activeThreadMessages = thread.messages || [];

        thread.messages.forEach(msg => {
            appendMessageBubble(msg.role, msg.content, msg.timestamp, false);
        });

        scrollToBottom();
    } catch (err) {
        console.error("Failed to load thread details:", err);
    }
}

// ═══════════════════════════════════════════════════════════
//  6. CHAT COMPOSER & MESSAGE MESSAGING ENGINE
// ═══════════════════════════════════════════════════════════

async function handleSendMessage() {
    const text = els.composerInput.value.trim();
    if (!text || state.isResponding) return;

    state.isResponding = true;
    els.sendSubmitBtn.disabled = true;
    els.composerInput.value = "";
    autoResizeTextarea();

    // Hide file preview if selected
    if (state.selectedFile) {
        state.selectedFile = null;
        els.fileInput.value = "";
        els.filePreviewBar.style.display = "none";
    }

    // Create thread if none active
    if (!state.activeThreadId) {
        els.welcomeScreen.style.display = "none";
        els.messagesFeed.style.display = "flex";
        try {
            const newThread = await apiRequest("/threads", "POST", { title: text.substring(0, 36) });
            state.activeThreadId = newThread.threadId;
            state.threads.unshift(newThread);
            els.activeThreadTitle.textContent = newThread.title;
            renderSidebarThreads();
        } catch (err) {
            console.error("Failed to create new thread:", err);
            state.isResponding = false;
            return;
        }
    }

    // Append User Message Bubble
    appendMessageBubble("user", text, new Date().toISOString(), true);

    // Append Typing Indicator for Assistant
    const typingIndicatorEl = appendTypingIndicator();

    try {
        const res = await apiRequest(`/threads/${state.activeThreadId}/messages`, "POST", { message: text });
        
        // Remove typing indicator
        typingIndicatorEl.remove();

        // Append Assistant Response
        appendMessageBubble("assistant", res.assistantMessage.content, new Date().toISOString(), true);

        // Update Title & Preview if changed on backend
        if (res.threadTitle || res.threadPreview) {
            if (res.threadTitle) {
                els.activeThreadTitle.textContent = res.threadTitle;
            }
            const threadObj = state.threads.find(t => t.threadId === state.activeThreadId);
            if (threadObj) {
                if (res.threadTitle) threadObj.title = res.threadTitle;
                if (res.threadPreview) threadObj.preview = res.threadPreview;
                threadObj.updatedAt = new Date().toISOString();
            }
            renderSidebarThreads();
        }

        await loadThreads();
    } catch (err) {
        typingIndicatorEl.remove();
        appendMessageBubble("assistant", `⚠️ Failed to get AI response: ${err.message}`, new Date().toISOString(), true);
    } finally {
        state.isResponding = false;
        els.sendSubmitBtn.disabled = !els.composerInput.value.trim();
        els.composerInput.focus();
    }
}

function appendMessageBubble(role, content, timestamp, animate = true) {
    const row = document.createElement("div");
    row.className = `message-row ${role}`;
    if (!animate) row.style.animation = "none";

    const isUser = role === "user";
    const avatarContent = isUser 
        ? ((state.user?.name || "U")[0].toUpperCase())
        : "✦";

    const showTime = state.user?.settings?.showTimestamps !== false;
    const timeFormatted = timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "";

    const formattedHtml = isUser ? escapeHtml(content) : renderMarkdown(content);

    row.innerHTML = `
        <div class="msg-avatar">${avatarContent}</div>
        <div class="msg-bubble-container">
            <div class="msg-bubble">${formattedHtml}</div>
            <div class="msg-actions">
                ${showTime && timeFormatted ? `<span style="font-size:11px;color:var(--text-tertiary);margin-right:6px;">${timeFormatted}</span>` : ""}
                <button class="action-icon-btn copy-msg-btn" title="Copy message">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </button>
                ${!isUser ? `
                    <button class="action-icon-btn regen-btn" title="Regenerate response">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                    </button>
                ` : ""}
            </div>
        </div>
    `;

    // Copy message click handler
    row.querySelector(".copy-msg-btn").addEventListener("click", () => {
        navigator.clipboard.writeText(content);
        alert("Message copied to clipboard!");
    });

    // Copy code snippet buttons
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
    scrollToBottom();
}

function appendTypingIndicator() {
    const row = document.createElement("div");
    row.className = "message-row assistant";
    row.innerHTML = `
        <div class="msg-avatar">✦</div>
        <div class="msg-bubble-container">
            <div class="msg-bubble">
                <div class="typing-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        </div>
    `;
    els.messagesFeed.appendChild(row);
    scrollToBottom();
    return row;
}

// ═══════════════════════════════════════════════════════════
//  7. SPEECH DICTATION & UTILITIES
// ═══════════════════════════════════════════════════════════

function setupDictation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.log("Speech recognition not supported in browser");
        return;
    }

    state.recognition = new SpeechRecognition();
    state.recognition.continuous = true;
    state.recognition.interimResults = true;

    state.recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
        }
        els.composerInput.value = transcript;
        autoResizeTextarea();
        els.sendSubmitBtn.disabled = !transcript.trim();
    };

    state.recognition.onerror = () => {
        stopRecording();
    };

    state.recognition.onend = () => {
        stopRecording();
    };

    els.dictationBtn.addEventListener("click", () => {
        if (state.isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    });
}

function startRecording() {
    if (!state.recognition) return;
    state.isRecording = true;
    els.dictationBtn.classList.add("recording");
    state.recognition.start();
}

function stopRecording() {
    if (!state.recognition) return;
    state.isRecording = false;
    els.dictationBtn.classList.remove("recording");
    try { state.recognition.stop(); } catch (e) {}
}

// ═══════════════════════════════════════════════════════════
//  8. MARKDOWN PARSER & FORMATTING
// ═══════════════════════════════════════════════════════════

function renderMarkdown(text) {
    if (!text) return "";

    let html = escapeHtml(text);

    // Code Blocks ```lang ... ```
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
        const languageLabel = lang || "code";
        return `
            <div class="code-block-wrapper">
                <div class="code-header">
                    <span>${languageLabel}</span>
                    <button class="copy-code-btn">Copy code</button>
                </div>
                <pre><code>${code.trim()}</code></pre>
            </div>
        `;
    });

    // Inline code `code`
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // Bold **text**
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

    // Italic *text*
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // Lists
    html = html.replace(/^[-*] (.+)$/gm, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>");

    // Paragraphs
    html = html.replace(/\n\n/g, "</p><p>");
    html = html.replace(/\n/g, "<br>");

    if (!html.startsWith("<div") && !html.startsWith("<p") && !html.startsWith("<ul")) {
        html = `<p>${html}</p>`;
    }

    return html;
}

// ═══════════════════════════════════════════════════════════
//  9. UI HELPER UTILITIES
// ═══════════════════════════════════════════════════════════

function initSidebarState() {
    const isCollapsed = localStorage.getItem("sidebar_collapsed") === "true";
    if (isCollapsed && window.innerWidth > 768) {
        els.sidebar.classList.add("collapsed");
        updateSidebarToggleTooltip(true);
    }
}

function toggleSidebarCollapse() {
    const isCollapsed = els.sidebar.classList.toggle("collapsed");
    localStorage.setItem("sidebar_collapsed", isCollapsed ? "true" : "false");
    updateSidebarToggleTooltip(isCollapsed);
}

function updateSidebarToggleTooltip(isCollapsed) {
    if (els.sidebarToggleBtn) {
        els.sidebarToggleBtn.setAttribute("title", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
        els.sidebarToggleBtn.setAttribute("aria-label", isCollapsed ? "Expand sidebar" : "Collapse sidebar");
    }
}

function formatRelativeTime(dateString) {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;
    if (diffHour < 24) return `${diffHour} ${diffHour === 1 ? "hour" : "hours"} ago`;
    if (diffDay === 1) return "Yesterday";
    if (diffDay < 7) return `${diffDay} days ago`;
    
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function closeMobileSidebar() {
    els.sidebar.classList.remove("open");
    els.sidebarOverlay.classList.remove("open");
}

function openSettingsModal(tab = "account") {
    els.settingsModalBackdrop.style.display = "flex";
    document.querySelectorAll(".nav-tab-item").forEach(t => {
        t.classList.toggle("active", t.dataset.tab === tab);
    });
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
    const pane = document.getElementById(`pane${capitalize(tab)}`);
    if (pane) pane.classList.add("active");
}

function closeSettingsModal() {
    els.settingsModalBackdrop.style.display = "none";
}

function handleLogout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem("auth_token");
    apiRequest("/auth/logout", "POST").catch(() => {});
    showAuthScreen("login");
}

function setAuthLoading(btnEl, isLoading) {
    btnEl.disabled = isLoading;
    const textEl = btnEl.querySelector(".btn-text");
    const spinnerEl = btnEl.querySelector(".spinner");
    if (textEl) textEl.style.display = isLoading ? "none" : "block";
    if (spinnerEl) spinnerEl.style.display = isLoading ? "block" : "none";
}

function showAuthAlert(msg) {
    els.authAlert.textContent = msg;
    els.authAlert.style.display = "block";
}

function hideAuthAlert() {
    els.authAlert.style.display = "none";
}

function autoResizeTextarea() {
    els.composerInput.style.height = "auto";
    els.composerInput.style.height = Math.min(els.composerInput.scrollHeight, 200) + "px";
    els.sendSubmitBtn.disabled = !els.composerInput.value.trim();
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        els.chatScrollContainer.scrollTop = els.chatScrollContainer.scrollHeight;
    });
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
