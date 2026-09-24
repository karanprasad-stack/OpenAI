// ═══════════════════════════════════════════════════════════
//  JARVIS VOICE UI COMPONENT
// ═══════════════════════════════════════════════════════════

export class VoiceButtonController {
    constructor(buttonEl, onTranscript = null) {
        this.btn = buttonEl;
        this.isListening = false;
        this.onTranscript = onTranscript;
        this.timer = null;

        if (this.btn) {
            this.init();
        }
    }

    init() {
        this.btn.addEventListener("click", () => this.toggle());
    }

    toggle() {
        if (this.isListening) {
            this.stop();
        } else {
            this.start();
        }
    }

    start() {
        this.isListening = true;
        this.btn.classList.add("listening");
        this.btn.setAttribute("title", "Listening to voice input... (Click to stop)");
        this.btn.innerHTML = `
            <div class="listening-wave-ring"></div>
            <span class="listening-dot"></span>
            <span class="listening-label">Listening...</span>
        `;

        // Simulate voice capture mock after a brief pause
        this.timer = setTimeout(() => {
            if (this.isListening) {
                if (typeof this.onTranscript === "function") {
                    this.onTranscript("Open Google Chrome and check system status");
                }
                this.stop();
            }
        }, 3200);
    }

    stop() {
        this.isListening = false;
        if (this.timer) clearTimeout(this.timer);
        this.btn.classList.remove("listening");
        this.btn.setAttribute("title", "Enable voice input (JARVIS Voice)");
        this.btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
        `;
    }
}
