import "dotenv/config";
import OpenAI from "openai";

const DEFAULT_SYSTEM_PROMPT = `You are JARVIS, an expert personal AI assistant.
Provide helpful, accurate, well-structured, and clear responses.

Formatting guidelines:
- When asked for code, provide clean, idiomatic code blocks with the exact language identifier (e.g. \`\`\`java, \`\`\`python, \`\`\`javascript, \`\`\`bash).
- Use clear markdown structure with headers (e.g. ## Section Title, ### Subsection).
- Use bullet points (- or *) or numbered lists (1., 2.) for structured points and steps.
- Use bold (**term**) for key concepts and definitions.
- Keep explanations concise, well-spaced, and easy to follow.
- Do not fabricate search results or state that web retrieval occurred unless explicit search data is provided.`;

const getAIResponse = async (input, options = {}) => {
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const isHighIntel = Boolean(options.higherIntelligence);

    // Convert input to array of messages if string
    const messageList = Array.isArray(input)
        ? input.map(m => ({ role: m.role, content: m.content }))
        : [{ role: "user", content: input }];

    // Separate system instructions and chat messages
    const systemParts = messageList.filter(m => m.role === "system").map(m => m.content).filter(Boolean);
    if (systemParts.length === 0) {
        systemParts.push(DEFAULT_SYSTEM_PROMPT);
    }
    const combinedSystemPrompt = systemParts.join("\n\n");

    const chatMessages = messageList.filter(m => m.role !== "system");

    // Option 1: Groq API Key (High speed, Llama 3.3 70B)
    if (groqKey) {
        try {
            const client = new OpenAI({
                apiKey: groqKey,
                baseURL: "https://api.groq.com/openai/v1"
            });

            const modelName = "llama-3.3-70b-versatile";

            const groqMessages = [
                { role: "system", content: combinedSystemPrompt },
                ...chatMessages
            ];

            const completion = await client.chat.completions.create({
                model: modelName,
                messages: groqMessages,
                temperature: isHighIntel ? 0.3 : 0.7,
                max_tokens: isHighIntel ? 4096 : 2048
            });
            return completion.choices[0]?.message?.content || "No response generated.";
        } catch (err) {
            console.error("Groq API error:", err.message);
            return `Error from Groq API: ${err.message}`;
        }
    }

    // Option 2: Gemini API Key
    if (geminiKey) {
        const geminiModel = isHighIntel ? "gemini-3.6-flash" : "gemini-3.5-flash-lite";
        const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`;

        // Format multi-turn messages for Gemini API
        let rawContents = chatMessages.map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content || "" }]
        }));

        if (rawContents.length === 0) {
            rawContents = [{ role: "user", parts: [{ text: "Hello" }] }];
        }

        // Merge consecutive turns with the same role for Gemini alternating role compliance
        const contents = [];
        for (const msg of rawContents) {
            if (contents.length > 0 && contents[contents.length - 1].role === msg.role) {
                contents[contents.length - 1].parts[0].text += `\n${msg.parts[0].text}`;
            } else {
                contents.push({ role: msg.role, parts: [{ text: msg.parts[0].text }] });
            }
        }

        // Ensure first turn is user
        if (contents[0].role !== "user") {
            contents.unshift({ role: "user", parts: [{ text: "Hello" }] });
        }

        // Ensure last turn is user (Gemini cannot generate if ending in model turn)
        if (contents[contents.length - 1].role === "model") {
            contents.push({ role: "user", parts: [{ text: "Please respond." }] });
        }

        const requestBody = {
            contents,
            systemInstruction: {
                parts: [{ text: combinedSystemPrompt }]
            }
        };

        const fetchOptions = {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody)
        };

        try {
            const response = await fetch(`${GEMINI_API_URL}?key=${geminiKey}`, fetchOptions);
            const data = await response.json();
            if (data.error) {
                console.error("Gemini API error:", data.error.message);
                return `Error: ${data.error.message}`;
            }
            return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
        } catch (err) {
            console.error("Gemini API request failed:", err);
            return "Failed to get a response. Please try again.";
        }
    }

    // Option 3: OpenAI API Key
    if (openaiKey) {
        try {
            const client = new OpenAI({ apiKey: openaiKey });
            const openaiMessages = [
                { role: "system", content: combinedSystemPrompt },
                ...chatMessages
            ];

            const completion = await client.chat.completions.create({
                model: isHighIntel ? "gpt-4o" : "gpt-4o-mini",
                messages: openaiMessages
            });
            return completion.choices[0]?.message?.content || "No response generated.";
        } catch (err) {
            console.error("OpenAI API error:", err.message);
            return `Error from OpenAI API: ${err.message}`;
        }
    }

    console.error("No API key set in .env (GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY)");
    return "API key is not configured. Please set GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY in your .env file.";
};

export const generateConversationTitle = async (messages) => {
    if (!messages || messages.length === 0) return "New Chat";

    const conversationSnippet = messages
        .slice(-6)
        .map(m => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
        .join("\n\n");

    const titlePrompt = [
        {
            role: "system",
            content: "You are a title generation assistant. Create a concise, meaningful title (3 to 7 words) summarizing the overall topic/purpose of the conversation. Do NOT use quotes, prefixes like 'Title:', or unnecessary punctuation. Return ONLY the title text."
        },
        {
            role: "user",
            content: `Summarize the topic of this conversation into a 3-6 word title:\n\n${conversationSnippet}`
        }
    ];

    try {
        const rawTitle = await getAIResponse(titlePrompt, { higherIntelligence: false });
        if (rawTitle && !rawTitle.startsWith("Error") && !rawTitle.startsWith("API key")) {
            let cleaned = rawTitle.replace(/^["' `]+|["' `]+$/g, "").replace(/^Title:\s*/i, "").trim();
            if (cleaned.length > 0 && cleaned.length <= 60) {
                return cleaned;
            }
        }
    } catch (err) {
        console.error("AI Title generation error:", err);
    }

    const firstUserMsg = messages.find(m => m.role === "user")?.content || "New Chat";
    return fallbackTitle(firstUserMsg);
};

export function fallbackTitle(text) {
    if (!text || typeof text !== "string") return "New Chat";
    let cleaned = text.trim()
        .replace(/^(hi|hii|hey|hello)?\s*(jarvis)?\s*[,:-]?\s*/i, "")
        .replace(/^(can you|please|how do i|how to|what is|what are|explain|help me with|could you|give me the|give me|show me|write)\s+/i, "")
        .replace(/[^\w\s-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (!cleaned) cleaned = text.trim();

    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const words = cleaned.split(/\s+/);
    if (words.length > 5) {
        return words.slice(0, 5).join(" ");
    }
    return cleaned.length > 35 ? cleaned.substring(0, 32) + "..." : cleaned;
}

export function getActiveModelInfo(higherIntelligence = false) {
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (groqKey) {
        return {
            provider: "Groq",
            model: "Llama 3.3 70B",
            modelId: "llama-3.3-70b-versatile"
        };
    }
    if (geminiKey) {
        return {
            provider: "Google Gemini",
            model: higherIntelligence ? "Gemini 3.6 Flash" : "Gemini 3.5 Flash",
            modelId: higherIntelligence ? "gemini-3.6-flash" : "gemini-3.5-flash-lite"
        };
    }
    if (openaiKey) {
        return {
            provider: "OpenAI",
            model: higherIntelligence ? "GPT-4o" : "GPT-4o mini",
            modelId: higherIntelligence ? "gpt-4o" : "gpt-4o-mini"
        };
    }
    return {
        provider: "None",
        model: "No API Key Set",
        modelId: ""
    };
}

export default getAIResponse;