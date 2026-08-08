# AI Assistant — Next-Gen Production Platform

A modern, feature-complete, production-grade AI Assistant web application built with **Node.js, Express, MongoDB, Vanilla JavaScript, and Tailwind-grade Vanilla CSS**. 

Powered by multi-model AI flexibility (**Groq Llama 3.3 70B**, **Google Gemini 2.0 Flash**, and **OpenAI GPT-4o**), this platform provides full JWT authentication, isolated user accounts, a 7-category settings engine, real-time theme & accent color customization, Web Speech API dictation, and intelligent date-grouped conversation search.

---

## 🌟 Key Features

### 🔐 1. Authentication & Security
- **JWT & Session Security**: Secure token-based authentication via `Authorization` headers and HTTP-only cookies.
- **User Registration & Login**: Validated forms, password hashing with `bcryptjs`, password visibility toggles, and duplicate email protection.
- **User Account Management**: Full profile customization (custom avatar picture upload, name, username, bio, change password, and permanent account deletion with confirmation).
- **Data Scoping**: User threads and settings are strictly isolated to the authenticated account.

### 🎨 2. Design System & Customization Engine
- **Collapsible Sidebar & Mobile Drawer**: 280px responsive sidebar with desktop collapse toggle and mobile drawer overlay.
- **Live Search & Date Grouping**: Dynamic `🔍 Search conversations` (with `Ctrl+K` shortcut) that automatically categorizes chats by **Today**, **Yesterday**, **Previous 7 Days**, and **Older**.
- **Themes & Accent Colors**:
  - **Themes**: System (auto OS sync), Light mode, Dark mode.
  - **Accent Colors**: Default Indigo/Emerald, Electric Blue, Royal Purple, Emerald Green, Sunset Orange, Hot Pink, Crimson Red.
  - **Contrast & Icon Modes**: High contrast mode and custom monochrome icon settings.

### 🤖 3. Multi-Model AI & Higher Intelligence Mode
- **Flexible Provider Backend**: Seamlessly supports **Groq** (`llama-3.3-70b-versatile`), **Gemini** (`gemini-2.0-flash-lite`), or **OpenAI** (`gpt-4o-mini` / `gpt-4o`).
- **Higher Intelligence Toggle**: Enable reasoning-focused inference parameters for complex math, coding, and logical analysis.
- **Conversational Context**: Pass full thread message history to the AI for true multi-turn contextual conversations.

### 🎙️ 4. Dictation & Rich Markdown Experience
- **Speech-to-Text Dictation**: Native Web Speech API integration with microphone pulse animation (`.dictation-btn.recording`).
- **Markdown & Code Block Actions**: Code blocks feature language badges and one-click `Copy code` buttons.
- **Message Controls**: Copy message text, regenerate response, and timestamp displays.

---

## 🛠️ Tech Stack

### Frontend
- **HTML5 & Vanilla CSS**: CSS Custom Property Token System, glassmorphism, responsive flex/grid, Inter & Fira Code typography.
- **JavaScript (Vanilla SPA)**: Event-driven modular client architecture, state management, Web Speech API dictation, and live search.

### Backend
- **Node.js & Express**: High-performance REST API routing.
- **MongoDB & Mongoose**: Object modeling for `User` profiles and user-scoped `Thread` message histories.
- **JWT & BcryptJS**: Token generation, middleware validation, and salted password hashing.
- **OpenAI SDK / Groq / Gemini API**: Universal provider integration in `utils/openai.js`.

---

## 📂 Project Structure

```text
OpenAI/
├── Backend/
│   ├── middleware/
│   │   └── auth.js          # JWT verification & token authorization
│   ├── models/
│   │   ├── User.js          # User schema (email, password hash, avatar, settings)
│   │   └── Thread.js        # Thread schema (userId ref, title, messages, archived)
│   ├── routes/
│   │   ├── auth.js          # Register, login, profile, password, settings, account deletion
│   │   └── threads.js       # Protected thread CRUD & message processing
│   ├── utils/
│   │   └── openai.js        # Groq/Gemini/OpenAI multi-model AI handler
│   ├── server.js            # Express application, cookie parser & database connection
│   ├── package.json         # Dependencies & scripts
│   └── .env                 # Environment variables
├── Frontend/
│   ├── index.html         # SPA view structure (Auth forms, Chat, Settings modal)
│   ├── style.css          # Design system, theme variables, accent colors & drawer
│   └── app.js             # Client SPA controller, auth manager, theme engine & dictation
└── README.md              # Project documentation
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas cluster)

### 2. Clone the Repository
```bash
git clone https://github.com/karanprasad-stack/OpenAI.git
cd OpenAI
```

### 3. Environment Configuration
Inside `Backend/.env`, configure your database URL and API keys:

```env
PORT=8080
MONGODB_URL=mongodb://127.0.0.1:27017/openai
JWT_SECRET=your_jwt_secret_key_here

# Provide at least one API Key below:
GROQ_API_KEY=gsk_your_groq_key_here
# GEMINI_API_KEY=your_gemini_key_here
# OPENAI_API_KEY=your_openai_key_here
```

### 4. Install Dependencies & Start
Navigate to the `Backend` directory and start the server:

```bash
cd Backend
npm install

# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

Open your browser and visit **`http://localhost:8080`**.

---

## 🔌 API Reference

### Auth Endpoints (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a new user account |
| `POST` | `/api/auth/login` | Authenticate user & get token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & settings |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `PUT` | `/api/auth/profile` | Update profile name, username, bio, or avatar |
| `PUT` | `/api/auth/password` | Change password |
| `PUT` | `/api/auth/settings` | Update user settings (theme, accent color, chat options) |
| `DELETE` | `/api/auth/account` | Permanently delete user account and chat history |

### Thread Endpoints (`/api/threads`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/threads` | Fetch all active chat threads for current user |
| `POST` | `/api/threads` | Create a new chat thread |
| `GET` | `/api/threads/:threadId` | Fetch single thread messages |
| `POST` | `/api/threads/:threadId/messages` | Send message and get AI assistant response |
| `PATCH` | `/api/threads/:threadId` | Rename thread title or archive thread |
| `DELETE` | `/api/threads/:threadId` | Delete thread |

---

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
