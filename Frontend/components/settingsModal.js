// ═══════════════════════════════════════════════════════════
//  JARVIS SETTINGS MODAL CONTROLLER
// ═══════════════════════════════════════════════════════════

export class SettingsModalController {
    constructor(modalBackdropEl, closeBtnEl) {
        this.backdrop = modalBackdropEl;
        this.closeBtn = closeBtnEl;
        this.init();
    }

    init() {
        if (this.closeBtn) {
            this.closeBtn.addEventListener("click", () => this.close());
        }

        if (this.backdrop) {
            this.backdrop.addEventListener("click", (e) => {
                if (e.target === this.backdrop) this.close();
            });
        }

        // Tab switching
        document.querySelectorAll(".nav-tab-item").forEach(tab => {
            tab.addEventListener("click", () => {
                const targetTab = tab.dataset.tab;
                this.switchTab(targetTab);
            });
        });
    }

    open(tab = "appearance") {
        if (!this.backdrop) return;
        this.backdrop.style.display = "flex";
        this.switchTab(tab);
    }

    close() {
        if (!this.backdrop) return;
        this.backdrop.style.display = "none";
    }

    switchTab(tabKey) {
        document.querySelectorAll(".nav-tab-item").forEach(t => {
            t.classList.toggle("active", t.dataset.tab === tabKey);
        });

        document.querySelectorAll(".tab-pane").forEach(p => {
            p.classList.remove("active");
        });

        const targetPane = document.getElementById(`pane${this.capitalize(tabKey)}`);
        if (targetPane) {
            targetPane.classList.add("active");
        }
    }

    capitalize(str) {
        if (!str) return "";
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}
