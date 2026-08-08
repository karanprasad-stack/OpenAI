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

export default getAIResponse;