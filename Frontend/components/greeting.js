// ═══════════════════════════════════════════════════════════
//  DYNAMIC GREETING COMPONENT
// ═══════════════════════════════════════════════════════════

export function getDynamicGreeting(userName = "Karan") {
    const currentHour = new Date().getHours();
    let salutation = "Good morning";
    let emoji = "👋";

    if (currentHour >= 5 && currentHour < 12) {
        salutation = "Good morning";
        emoji = "👋";
    } else if (currentHour >= 12 && currentHour < 17) {
        salutation = "Good afternoon";
        emoji = "👋";
    } else if (currentHour >= 17 && currentHour < 22) {
        salutation = "Good evening";
        emoji = "👋";
    } else {
        salutation = "Good night";
        emoji = "🌙";
    }

    return {
        heading: `${salutation}, ${userName}. ${emoji}`,
        subheading: "What are we working on today?"
    };
}

export function renderGreeting(containerEl, userName = "Karan") {
    if (!containerEl) return;
    const { heading, subheading } = getDynamicGreeting(userName);
    
    containerEl.innerHTML = `
        <div class="jarvis-welcome-badge">
            <span class="pulse-ring"></span>
            <span class="badge-icon">✦</span>
            <span>JARVIS Core Active</span>
        </div>
        <h1 class="welcome-heading jarvis-heading">${heading}</h1>
        <p class="welcome-subheading jarvis-subheading">${subheading}</p>
    `;
}
