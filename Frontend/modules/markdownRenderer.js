// ═══════════════════════════════════════════════════════════
//  MARKDOWN RENDERER MODULE
// ═══════════════════════════════════════════════════════════

export function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function renderMarkdown(rawText) {
    if (!rawText || typeof rawText !== "string") return "";

    // 1. Extract and preserve Code Blocks
    const codeBlocks = [];
    let text = rawText.replace(/```(\w*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
        const index = codeBlocks.length;
        const languageLabel = lang || "code";
        const escapedCode = escapeHtml(code.trim());
        codeBlocks.push(`
            <div class="code-block-wrapper">
                <div class="code-header">
                    <span class="code-lang">${languageLabel}</span>
                    <button class="copy-code-btn" type="button">Copy code</button>
                </div>
                <pre><code class="language-${languageLabel}">${escapedCode}</code></pre>
            </div>
        `);
        return `__CODE_BLOCK_PLACEHOLDER_${index}__`;
    });

    // 2. Escape HTML on the non-code text
    text = escapeHtml(text);

    // 3. Tables (| Header | Header |)
    text = text.replace(/((?:^|\n)\|[^\n]+\|\r?\n\|[-: |]+\|\r?\n(?:\|[^\n]+\|\r?\n?)+)/g, (tableMatch) => {
        const rows = tableMatch.trim().split(/\r?\n/).map(r => r.trim());
        if (rows.length < 2) return tableMatch;

        const headerCells = rows[0].replace(/^\||\|$/g, "").split("|").map(c => c.trim());
        const bodyRows = rows.slice(2);

        let tableHtml = '<div class="table-container"><table class="markdown-table"><thead><tr>';
        headerCells.forEach(cell => {
            tableHtml += `<th>${cell}</th>`;
        });
        tableHtml += '</tr></thead><tbody>';

        bodyRows.forEach(row => {
            if (!row.trim()) return;
            const cells = row.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
            tableHtml += '<tr>';
            cells.forEach(cell => {
                tableHtml += `<td>${cell}</td>`;
            });
            tableHtml += '</tr>';
        });

        tableHtml += '</tbody></table></div>';
        return `\n\n${tableHtml}\n\n`;
    });

    // 4. Headings
    text = text.replace(/^######\s+(.+)$/gm, '<h6 class="md-h6">$1</h6>');
    text = text.replace(/^#####\s+(.+)$/gm, '<h5 class="md-h5">$1</h5>');
    text = text.replace(/^####\s+(.+)$/gm, '<h4 class="md-h4">$1</h4>');
    text = text.replace(/^###\s+(.+)$/gm, '<h3 class="md-h3">$1</h3>');
    text = text.replace(/^##\s+(.+)$/gm, '<h2 class="md-h2">$1</h2>');
    text = text.replace(/^#\s+(.+)$/gm, '<h1 class="md-h1">$1</h1>');

    // 5. Horizontal Dividers
    text = text.replace(/^(?:---|\*\*\*|___)\s*$/gm, '<hr class="md-hr">');

    // 6. Blockquotes
    text = text.replace(/(?:^|\n)(?:&gt;|>)[ \t]?([^\n]+(?:\n(?:&gt;|>)[ \t]?[^\n]+)*)/g, (_, content) => {
        const cleanContent = content.replace(/(?:^|\n)(?:&gt;|>)[ \t]?/g, " ").trim();
        return `\n<blockquote class="md-blockquote">${cleanContent}</blockquote>\n`;
    });

    // 7. Ordered Lists
    text = text.replace(/(?:^|\n)((?:^\d+\.\s+[^\n]+(?:\n|$))+)/gm, (_, list) => {
        const items = list.trim().split(/\n/).map(item => {
            return `<li>${item.replace(/^\d+\.\s+/, "")}</li>`;
        }).join("");
        return `\n<ol class="md-ol">${items}</ol>\n`;
    });

    // 8. Unordered Lists
    text = text.replace(/(?:^|\n)((?:^[-*+]\s+[^\n]+(?:\n|$))+)/gm, (_, list) => {
        const items = list.trim().split(/\n/).map(item => {
            return `<li>${item.replace(/^[-*+]\s+/, "")}</li>`;
        }).join("");
        return `\n<ul class="md-ul">${items}</ul>\n`;
    });

    // 9. Inline code
    text = text.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');

    // 10. Links
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="md-link">$1</a>');

    // 11. Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__(.+?)__/g, '<strong>$1</strong>');

    // 12. Italic
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    text = text.replace(/_([^_]+)_/g, '<em>$1</em>');

    // 13. Strikethrough
    text = text.replace(/~~(.+?)~~/g, '<del>$1</del>');

    // 14. Paragraph splitting
    const blocks = text.split(/\n\s*\n/);
    text = blocks.map(block => {
        const trimmed = block.trim();
        if (!trimmed) return "";
        if (/^<(h[1-6]|ul|ol|blockquote|div|table|hr)/i.test(trimmed) || trimmed.startsWith("__CODE_BLOCK_PLACEHOLDER_")) {
            return trimmed;
        }
        return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
    }).filter(Boolean).join("\n");

    // 15. Restore Code Blocks
    codeBlocks.forEach((blockHtml, i) => {
        text = text.replace(`__CODE_BLOCK_PLACEHOLDER_${i}__`, blockHtml);
    });

    return text;
}
