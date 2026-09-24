// ═══════════════════════════════════════════════════════════
//  JARVIS CAPABILITY CARDS COMPONENT
// ═══════════════════════════════════════════════════════════

export const JARVIS_CAPABILITIES = [
    {
        id: "ask-jarvis",
        title: "Ask JARVIS",
        desc: "Ask anything or brainstorm ideas",
        icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        examplePrompt: "Brainstorm 3 innovative architectural ideas for a personal AI desktop assistant.",
        badge: "🧠 Intellect"
    },
    {
        id: "control-pc",
        title: "Control My PC",
        desc: "Open apps, manage Windows and perform actions",
        icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
        examplePrompt: "Open Google Chrome and prepare my development workspace.",
        badge: "💻 Desktop"
    },
    {
        id: "work-files",
        title: "Work With Files",
        desc: "Read, analyze and manage your files",
        icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
        examplePrompt: "Analyze the file structure in my current project workspace.",
        badge: "📁 Storage"
    },
    {
        id: "search-web",
        title: "Search The Web",
        desc: "Find information and get current answers",
        icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
        examplePrompt: "Search the web for the latest advancements in AI agent frameworks.",
        badge: "🌐 Web"
    }
];

export function renderCapabilityCards(containerEl, onCardClick) {
    if (!containerEl) return;

    containerEl.innerHTML = JARVIS_CAPABILITIES.map(cap => `
        <button class="jarvis-capability-card" data-prompt="${escapeAttribute(cap.examplePrompt)}" data-id="${cap.id}">
            <div class="cap-card-top">
                <div class="cap-card-icon">${cap.icon}</div>
                <span class="cap-card-badge">${cap.badge}</span>
            </div>
            <div class="cap-card-body">
                <span class="cap-card-title">${cap.title}</span>
                <span class="cap-card-desc">${cap.desc}</span>
            </div>
            <div class="cap-card-arrow">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>
        </button>
    `).join("");

    containerEl.querySelectorAll(".jarvis-capability-card").forEach(btn => {
        btn.addEventListener("click", () => {
            const prompt = btn.getAttribute("data-prompt");
            if (typeof onCardClick === "function") {
                onCardClick(prompt);
            }
        });
    });
}

function escapeAttribute(str) {
    return String(str).replace(/"/g, "&quot;");
}
