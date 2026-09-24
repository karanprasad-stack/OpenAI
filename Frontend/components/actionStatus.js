// ═══════════════════════════════════════════════════════════
//  JARVIS ACTION STATUS & EXECUTION BADGES COMPONENT
// ═══════════════════════════════════════════════════════════

const ACTION_ICONS = {
    "Thinking...": "🧠",
    "Searching the web...": "🔎",
    "Reading file...": "📁",
    "Analyzing contents...": "📊",
    "Connecting to Windows System...": "🔗",
    "Executing action...": "⚙️",
    "Opening application...": "💻",
    "Synthesizing results...": "⚡",
    "Task completed": "✅"
};

export function createActionIndicator(statusText = "Thinking...") {
    const el = document.createElement("div");
    el.className = "jarvis-action-pill-state";
    const icon = ACTION_ICONS[statusText] || "✦";

    el.innerHTML = `
        <div class="action-spinner-ring"></div>
        <span class="action-icon">${icon}</span>
        <span class="action-text">${statusText}</span>
    `;
    return el;
}

export function updateActionIndicator(el, statusText) {
    if (!el) return;
    const icon = ACTION_ICONS[statusText] || "✦";
    const textSpan = el.querySelector(".action-text");
    const iconSpan = el.querySelector(".action-icon");
    const spinner = el.querySelector(".action-spinner-ring");

    if (textSpan) textSpan.textContent = statusText;
    if (iconSpan) iconSpan.textContent = icon;
    
    if (statusText === "Task completed") {
        el.classList.add("completed");
        if (spinner) spinner.style.display = "none";
    }
}

export function renderActionCard(actionData) {
    if (!actionData) return "";

    const {
        badge = "⚡ Action",
        label = "Executed task",
        icon = "⚡",
        type = "execute"
    } = actionData;

    return `
        <div class="jarvis-action-execution-card ${type}">
            <div class="action-card-badge">
                <span class="badge-dot"></span>
                <span>${badge}</span>
            </div>
            <div class="action-card-main">
                <span class="action-card-icon">${icon}</span>
                <span class="action-card-label">${label}</span>
            </div>
        </div>
    `;
}
