// ═══════════════════════════════════════════════════════════
//  JARVIS STATUS COMPONENT (STATUS PILL + TELEMETRY POPOVER)
// ═══════════════════════════════════════════════════════════

export function renderJarvisStatus(containerEl, statusData = {}) {
    if (!containerEl) return;

    const {
        online = true,
        isProcessing = false,
        model = "Llama 3.3 70B",
        latency = "14ms",
        memory = "Active (42.5%)"
    } = statusData;

    let stateClass = "online";
    let stateLabel = "Online";

    if (isProcessing) {
        stateClass = "processing";
        stateLabel = "Processing...";
    } else if (!online) {
        stateClass = "offline";
        stateLabel = "Offline";
    }

    containerEl.innerHTML = `
        <div class="status-pill-wrapper">
            <button class="jarvis-status-pill ${stateClass}" id="jarvisStatusPill" aria-label="JARVIS Telemetry Status" title="Click for telemetry status">
                <div class="status-dot-wrap">
                    <span class="status-dot"></span>
                    <span class="status-beacon"></span>
                </div>
                <span class="status-label">${stateLabel}</span>
            </button>

            <!-- Floating Telemetry Popover -->
            <div class="telemetry-popover" id="telemetryPopover" style="display: none;">
                <div class="popover-header">
                    <div class="popover-title-row">
                        <span class="popover-status-dot ${stateClass}"></span>
                        <span class="popover-title">JARVIS System Status</span>
                    </div>
                    <span class="popover-badge">${online ? "Connected" : "Disconnected"}</span>
                </div>

                <div class="popover-divider"></div>

                <div class="telemetry-grid">
                    <div class="telemetry-row">
                        <span class="telemetry-label">AI Model</span>
                        <span class="telemetry-val">${model}</span>
                    </div>
                    <div class="telemetry-row">
                        <span class="telemetry-label">Response Speed</span>
                        <span class="telemetry-val highlight">${latency}</span>
                    </div>
                    <div class="telemetry-row">
                        <span class="telemetry-label">Memory Utilization</span>
                        <span class="telemetry-val">${memory}</span>
                    </div>
                    <div class="telemetry-row">
                        <span class="telemetry-label">Architecture</span>
                        <span class="telemetry-val">Service Layer</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    const pill = containerEl.querySelector("#jarvisStatusPill");
    const popover = containerEl.querySelector("#telemetryPopover");

    if (pill && popover) {
        pill.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = popover.style.display === "block";
            popover.style.display = isOpen ? "none" : "block";
        });

        document.addEventListener("click", (e) => {
            if (!popover.contains(e.target) && e.target !== pill) {
                popover.style.display = "none";
            }
        });
    }
}

export function updateJarvisStatusState(containerEl, isProcessing = false) {
    if (!containerEl) return;
    const pill = containerEl.querySelector(".jarvis-status-pill");
    const label = containerEl.querySelector(".status-label");
    if (!pill || !label) return;

    if (isProcessing) {
        pill.className = "jarvis-status-pill processing";
        label.textContent = "Processing...";
    } else {
        pill.className = "jarvis-status-pill online";
        label.textContent = "Online";
    }
}
