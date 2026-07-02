# OpenAI Chat Assistant

A clean, modern, and responsive ChatGPT-style web application powered by the **Gemini 2.0 Flash Lite API** and backed by a **Node.js/Express** server and **MongoDB**.

This project provides a premium conversational interface with persistent chat history, sleek dark-mode styling, fluid micro-animations, and full markdown rendering support.

---

## 🚀 Features

- **ChatGPT-Style Layout**: Sidebar for conversation history and main view for the active chat thread.
- **Persistent Chat History**: All conversations are stored in MongoDB and structured by threads.
- **Dynamic Welcome Suggestions**: Quick-start prompts to initiate conversation threads immediately.
- **Auto-Generated Titles**: Thread titles are automatically generated from the first user prompt.
- **Full Message Formatting**: Renders markdown elements like code blocks, inline code, bold, italics, and lists dynamically.
- **Responsive Web Design**: Fluid layout optimized for desktops, tablets, and mobile screens.
- **Typing Indicator**: Real-time feedback while the assistant generates its response.

---

## 🛠️ Tech Stack

### Frontend
- **HTML5 & Vanilla CSS**: Premium glassmorphic styling, custom scrollbars, and modern typography (Inter).
- **JavaScript (Vanilla)**: Clean, asynchronous event-driven application logic (no complex framework overhead).

### Backend
- **Node.js & Express**: High-performance REST API routing.
- **MongoDB & Mongoose**: Object modeling and persistent database storage for threads and messages.
- **Gemini API Integration**: Securely forwards requests to Google's Gemini 2.0 Flash Lite model.

---

## 📂 Project Structure

```text
OpenAI/
├── Backend/
│   ├── models/
│   │   └── Thread.js      # Mongoose Schema for Messages & Threads
│   ├── utils/
│   │   └── openai.js      # Gemini API helper
│   ├── server.js          # Express application & database connection
│   ├── package.json       # Node dependencies and npm scripts
│   └── .env.example       # Template for backend configuration
├── Frontend/
│   ├── index.html         # Main page UI structure
│   ├── style.css          # Premium modern dark-theme styles
│   └── app.js             # Client-side API fetch and UI rendering
└── README.md              # Project documentation
```

---

## ⚙️ Prerequisites & Setup

Ensure you have the following installed on your machine:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas cluster)

### 1. Clone the Repository
```bash
git clone https://github.com/karanprasad-stack/OpenAI.git
cd OpenAI
```

### 2. Configure Environment Variables
Inside the `Backend/` directory, create a `.env` file based on the environment structure:
```env
PORT=8080
MONGODB_URL=mongodb://localhost:27017/openai-chat
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Install Dependencies & Start the Backend
Navigate to the `Backend` directory, install packages, and start the server:
```bash
cd Backend
npm install

# Start in development mode (with nodemon)
npm run dev

# Or start in production mode
npm start
```
The server will boot up and listen on `http://localhost:8080`, automatically serving the frontend pages as well.

---

## 🔌 API Documentation

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/threads` | `GET` | Retrieve a list of all chat threads for the sidebar (sorted by last updated). |
| `/api/threads` | `POST` | Create a new chat thread. |
| `/api/threads/:threadId` | `GET` | Fetch all messages within a specific thread. |
| `/api/threads/:threadId/messages` | `POST` | Send a new message to a thread and get an assistant response. |
| `/api/threads/:threadId` | `DELETE` | Delete a thread and all associated messages. |

---

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
