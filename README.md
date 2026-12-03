# AI-Powered Task Management System with MCP & Google Gemini

An AI-powered Task Management System built with Node.js, TypeScript, and Google Gemini API. The project integrates the Model Context Protocol (MCP) to enable AI assistants to interact with task management operations through intelligent tools.

## 🚀 Features

- **AI Integration:** Google Gemini API integration for intelligent task assistance.
- **MCP Server:** Model Context Protocol implementation for AI-to-tool communication.
- **Task Management:** Create, update, delete, and manage tasks.
- **AI Task Creation:** Generate tasks using natural language prompts.
- **Smart Task Prioritization:** Organize tasks based on priority and urgency.
- **Task Summarization:** Generate AI-powered task summaries.
- **REST API:** Backend API integration for task operations.
- **TypeScript:** Type-safe and maintainable codebase.

## 🛠️ Technology Stack

- Node.js
- TypeScript
- Google Gemini API
- Model Context Protocol (MCP)
- Express.js (if configured)
- MongoDB (if configured)
- JavaScript / TypeScript

## 📁 Project Structure

```text
task-mcp-gemini/
│
├── src/
│   ├── mcp-server.ts
│   └── ...
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/vishwabackend123/task-mcp-gemini.git
```

### 2. Navigate to the project

```bash
cd task-mcp-gemini
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory:

```env
GEMINI_API_KEY=your_google_gemini_api_key
```

Get your API key from [Google AI Studio](https://aistudio.google.com/apikey).

### 5. Run the application

Check the available scripts in `package.json` and execute the appropriate command.

For example:

```bash
npm run dev
```

## 🤖 AI & MCP Integration

The application uses Google Gemini to provide intelligent task assistance.

MCP (Model Context Protocol) enables AI clients to communicate with the task management server through structured tools.

Potential MCP tools include:

- Create Task
- Get Tasks
- Update Task
- Delete Task
- Summarize Tasks
- Prioritize Tasks

## 🔐 Security

- Store API keys in environment variables.
- Never commit `.env` files.
- Use `.gitignore` to exclude sensitive files.
- Validate incoming requests.
- Handle API errors securely.

## 🔗 GitHub Repository

[https://github.com/vishwabackend123/task-mcp-gemini](https://github.com/vishwabackend123/task-mcp-gemini)

## 👨‍💻 Author

**Vishwa Yadav**

GitHub: [vishwabackend123](https://github.com/vishwabackend123)

---

⭐ If you find this project useful, feel free to star the repository!
