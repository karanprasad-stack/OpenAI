import "dotenv/config";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent";

const getAIResponse = async (message) => {

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error("GEMINI_API_KEY is not set in .env");
        return "API key is not configured.";
    }

    const options = {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: message
                }]
            }]
        })
    };

    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, options);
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

export default getAIResponse;