import "dotenv/config";
import OpenAI from "openai";

const getAIResponse = async (input, options = {}) => {
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    const isHighIntel = Boolean(options.higherIntelligence);

    // Convert input to array of messages if string
    const messageList = Array.isArray(input)
        ? input.map(m => ({ role: m.role, content: m.content }))
        : [{ role: "user", content: input }];

    // Option 1: Groq API Key (High speed, Llama 3.3 70B)
    if (groqKey) {
        try {
            const client = new OpenAI({
                apiKey: groqKey,
                baseURL: "https://api.groq.com/openai/v1"
            });

            // Model selection based on higherIntelligence setting
            const modelName = "llama-3.3-70b-versatile";

            const completion = await client.chat.completions.create({
                model: modelName,
                messages: messageList,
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
        const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent";
        const lastMessage = messageList[messageList.length - 1]?.content || "";
        const fetchOptions = {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{ parts: [{ text: lastMessage }] }]
            })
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
            const completion = await client.chat.completions.create({
                model: isHighIntel ? "gpt-4o" : "gpt-4o-mini",
                messages: messageList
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

    const titlePrompt = [
        {
            role: "system",
            content: "You are a title generation assistant. Create a concise, meaningful title (3 to 7 words) summarizing the overall topic/purpose of the conversation. Do NOT use quotes, prefixes like 'Title:', or unnecessary punctuation. Return ONLY the title text."
        },
        ...messages.slice(-4).map(m => ({ role: m.role, content: m.content }))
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
        .replace(/^(can you|please|how do i|how to|what is|what are|explain|help me with|could you)\s+/i, "")
        .replace(/[^\w\s-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    if (!cleaned) cleaned = text;

    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const words = cleaned.split(/\s+/);
    if (words.length > 7) {
        return words.slice(0, 6).join(" ");
    }
    return cleaned.length > 40 ? cleaned.substring(0, 37) + "..." : cleaned;
}

export default getAIResponse;