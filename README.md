# Job Search Agent - Web Application

A full-stack web application powered by Claude AI that helps you search for job openings at major tech companies and stores the results in a database with a beautiful web interface.

## Features

- 🔍 **AI-Powered Job Search**: Uses Claude AI to intelligently search for job openings
- 📚 **Knowledge Base**: Pre-configured career pages for 20+ major tech companies
- 💬 **Interactive Chat Interface**: Real-time chat with the AI agent
- 📊 **Job Results Dashboard**: View and manage all found job listings
- 💾 **Database Storage**: SQLite database for persistent storage of job listings
- 📥 **Export Functionality**: Export job listings to CSV
- 🎨 **Modern UI**: Beautiful, responsive interface built with React and Tailwind CSS
- 🔄 **Real-time Updates**: WebSocket-based real-time communication

## Architecture

### Backend
- **Express.js** server with REST API endpoints
- **WebSocket** server for real-time chat
- **SQLite** database for job listings and search history
- **Claude Agent SDK** for AI-powered job searching

### Frontend
- **React** with TypeScript
- **Tailwind CSS** for styling
- **Vite** for fast development and building
- **WebSocket** client for real-time updates

## Prerequisites

- Node.js 18+ (or Bun)
- An Anthropic API key ([get one here](https://console.anthropic.com))

## Installation

1. **Navigate to the directory**:
```bash
cd /Users/derekchen/Public/workspace/test-agent/own-agent
```

2. **Install dependencies**:
```bash
npm install
```

3. **Set your Anthropic API key**:
```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

Or create a `.env` file:
```
ANTHROPIC_API_KEY=your-api-key-here
PORT=3001
```

## Usage

### Development Mode (Recommended)

Run both server and client in development mode with hot reload:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001` (also accessible on your network IP)
- Frontend dev server on `http://localhost:5173` (also accessible on your network IP)

Visit `http://localhost:5173` to use the application.

### Accessing from Your Phone (Same Network)

**Option 1: Development Mode (Vite on port 5173)**

1. **Make sure Vite is running**: When you run `npm run dev`, you should see:
   ```
   VITE v5.x.x  ready in xxx ms
   ➜  Local:   http://localhost:5173/
   ➜  Network: http://192.168.1.137:5173/
   ```

2. **On your phone**, open a web browser and go to:
   ```
   http://YOUR_COMPUTER_IP:5173
   ```
   (Use the Network URL shown by Vite, e.g., `http://192.168.1.137:5173`)

3. **Make sure your phone and computer are on the same Wi-Fi network**

**Option 2: Production Mode (Easier for network access)**

If you're having trouble with Vite dev server, use production mode:

1. **Build the frontend**:
   ```bash
   npm run build
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Access from phone**: `http://YOUR_COMPUTER_IP:3001`
   (The server will display your IP when starting)

**Troubleshooting Network Access:**
- Make sure both devices are on the same Wi-Fi network
- Check your firewall settings (may need to allow Node.js/Vite)
- Try accessing from your computer first: `http://192.168.1.137:5173` to verify it works
- If Vite shows "Network: http://0.0.0.0:5173", try using your computer's actual IP address

### Production Mode

1. **Build the frontend**:
```bash
npm run build
```

2. **Start the server**:
```bash
npm start
```

Visit `http://localhost:3001` or `http://YOUR_NETWORK_IP:3001` to use the application.

**For phone access in production**: Use `http://YOUR_NETWORK_IP:3001` (the server will display the IP when starting).

### CLI Mode (Original)

You can still use the original CLI version:

```bash
npm run cli
```

## Application Features

### Chat Interface
- Start a new search conversation
- Ask the agent to find jobs for specific positions and companies
- View real-time responses from the AI agent
- Multiple concurrent chat sessions

### Job Results
- View all job listings found during a search
- See company name, job title, and application link
- Click "Apply" to open the job posting
- Export results to CSV

### Knowledge Base
The agent uses a knowledge base of company career pages stored in `agent/data/company-career-pages.json`. This includes:
- Company names
- Career page URLs
- Search patterns for efficient web searches

## API Endpoints

### REST API
- `GET /api/chats` - Get all chat sessions
- `POST /api/chats` - Create a new chat session
- `GET /api/chats/:id` - Get a specific chat
- `DELETE /api/chats/:id` - Delete a chat and its data
- `GET /api/chats/:id/messages` - Get messages for a chat
- `GET /api/chats/:id/jobs` - Get job listings for a chat
- `POST /api/jobs` - Save a job listing
- `GET /api/jobs` - Get all job listings

### WebSocket
- `ws://localhost:3001/ws` - WebSocket endpoint for real-time chat

## Project Structure

```
own-agent/
├── agent/
│   ├── custom_scripts/
│   │   └── create-excel.js
│   ├── data/
│   │   ├── PROFILE.MD
│   │   └── company-career-pages.json
│   └── CLAUDE.MD
├── client/
│   ├── components/
│   │   ├── ChatList.tsx
│   │   ├── ChatWindow.tsx
│   │   └── JobResults.tsx
│   ├── App.tsx
│   ├── index.tsx
│   ├── index.html
│   └── globals.css
├── server/
│   ├── ai-client.ts
│   ├── chat-store.ts
│   ├── session.ts
│   ├── server.ts
│   └── types.ts
├── database/
│   └── jobs.db (created automatically)
├── job-search-agent.ts (CLI version)
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── README.md
```

## Database Schema

### job_listings
- `id` - Primary key
- `chat_id` - Associated chat session
- `company_name` - Company name
- `job_title` - Job position title
- `application_link` - URL to apply
- `created_at` - Timestamp

### search_history
- `id` - Primary key
- `chat_id` - Associated chat session
- `position` - Job position searched
- `companies` - Companies searched
- `created_at` - Timestamp

## Adding Companies to Knowledge Base

Edit `agent/data/company-career-pages.json` and add entries:

```json
{
  "name": "Company Name",
  "careerPageUrl": "https://company.com/careers",
  "searchPattern": "site:company.com/careers"
}
```

## Development

### Running Individual Services

- **Backend only**: `npm run dev:server`
- **Frontend only**: `npm run dev:client`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Notes

- The application uses SQLite for simplicity. For production, consider PostgreSQL or MySQL
- Job listings are stored in the database and can be exported to CSV
- The knowledge base can be extended with more companies
- WebSocket connections are automatically managed and cleaned up
- The agent uses Claude's WebSearch capability to find job openings

## Troubleshooting

1. **Port already in use**: Change the PORT in `.env` or use a different port
2. **WebSocket connection fails**: Make sure the backend server is running
3. **API key not found**: Set `ANTHROPIC_API_KEY` environment variable
4. **Database errors**: Delete `database/jobs.db` to reset the database
5. **Can't access from phone**:
   - Make sure both devices are on the same Wi-Fi network
   - Check your firewall settings (may need to allow Node.js through firewall)
   - Try using the IP address shown in the server startup message
   - On macOS: System Settings → Network → Firewall → Allow incoming connections for Node.js
   - On Windows: Windows Defender Firewall → Allow an app → Node.js
6. **WebSocket connection fails on phone**: Make sure you're using `http://` not `https://` for local network access

## License

MIT
