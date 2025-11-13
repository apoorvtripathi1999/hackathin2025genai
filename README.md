# Meeting Minute Maker

AI-powered meeting recorder and transcription platform with automatic summarization, action item extraction, and RAG-based Q&A.

## 📋 Overview

Meeting Minute Maker is a comprehensive solution for recording, transcribing, and analyzing meeting content. The platform consists of three main components:

1. **Chrome Extension** - Records Google Meet calls with one-click functionality
2. **React Web Application** - Beautiful dashboard for viewing and managing meeting records
3. **FastAPI Backend** - API server for processing audio, transcription, and AI summarization

## 🏗️ Architecture

```
┌─────────────────────┐
│  Chrome Extension   │──── Records audio from Google Meet
└──────────┬──────────┘
           │
           │ Upload & Sync
           ▼
┌─────────────────────┐
│   React Dashboard   │──── View meetings, summaries, chat with AI
└──────────┬──────────┘
           │
           │ API Calls
           ▼
┌─────────────────────┐
│   FastAPI Backend   │──── Transcription, Summarization, RAG
└─────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.x or higher
- **Python** 3.11 or higher
- **Google Chrome** browser
- **Git**

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/apoorvtripathi1999/hackathin2025genai.git
cd hackathon2025
```

## 📦 Component Setup

### 🎨 React Dashboard

The frontend web application built with React, TypeScript, Vite, and Tailwind CSS.

#### Setup

```bash
cd react-dashboard
npm install
```

#### Development Server

```bash
npm run dev
```

The application will start at **http://localhost:5173**

#### Features

- 🔐 Authentication (Login/Signup)
- 📊 Meeting Dashboard with filters and search
- 📝 Detailed meeting views with tabs:
  - Overview
  - Decisions
  - Action Items
  - Transcript
  - AI Chat
- 🤖 RAG-powered chatbot for meeting Q&A
- 📱 Responsive dark-themed UI

#### Build for Production

```bash
npm run build
npm run preview
```

---

### 🔌 Chrome Extension

Browser extension for recording Google Meet calls with automatic upload and consent management.

#### Installation (Developer Mode)

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top right)
3. Click **"Load unpacked"**
4. Select the `chrome-extension` folder from this project

#### Features

- 🎙️ One-click recording of Google Meet calls
- ✅ Legal consent tracking and logging
- 🔄 Automatic sync with web dashboard
- 🎯 Real-time recording indicators
- 💾 Local storage backup
- 🔒 Secure authentication

#### Usage

1. Join a Google Meet call
2. Click the extension icon in Chrome toolbar
3. Sign in with the same email as your web dashboard
4. Enter meeting title and check consent box
5. Click **"Start Recording"**
6. Click **"Stop Recording"** when finished
7. Recording automatically appears in your dashboard

#### Testing

Open the test page for debugging storage sync:
```
chrome-extension://[YOUR_EXTENSION_ID]/test.html
```

See `chrome-extension/TESTING.md` for detailed testing instructions.

---

### ⚙️ FastAPI Backend

Python backend server for audio processing, transcription, and AI-powered summarization.

#### Setup

```bash
cd meeting-minute-maker/fastapi_starter
pip install fastapi uvicorn python-multipart
```

#### Development Server

```bash
uvicorn main:app --reload --port 5000
```

The API will start at **http://localhost:5000**

#### API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:5000/docs
- **ReDoc**: http://localhost:5000/redoc

#### Key Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/process` | POST | Upload and process audio file |
| `/api/meetings` | GET | List all meetings |
| `/api/meetings/{id}` | GET | Get meeting details |
| `/api/meetings/{id}/ask` | POST | Ask question about meeting (RAG) |
| `/api/users/me` | GET | Get current user profile |

#### Testing with cURL

```bash
# Upload a meeting recording
curl -X POST -F "file=@test.mp3" http://localhost:5000/api/process

# List all meetings
curl http://localhost:5000/api/meetings

# Get specific meeting
curl http://localhost:5000/api/meetings/{meeting_id}

# Ask a question
curl -X POST -H "Content-Type: application/json" \
  -d '{"question": "What was decided?"}' \
  http://localhost:5000/api/meetings/{meeting_id}/ask
```

See `meeting-minute-maker/run_tests.sh` for automated test suite.

---

## 🔄 Full System Workflow

### Recording a Meeting

1. **Start the Backend** (Terminal 1):
   ```bash
   cd meeting-minute-maker/fastapi_starter
   uvicorn main:app --reload --port 5000
   ```

2. **Start the Frontend** (Terminal 2):
   ```bash
   cd react-dashboard
   npm run dev
   ```

3. **Load Chrome Extension**:
   - Go to `chrome://extensions/`
   - Load unpacked extension from `chrome-extension/` folder

4. **Sign In**:
   - Open http://localhost:5173/login
   - Create account or sign in
   - Use same email in Chrome extension

5. **Record Meeting**:
   - Join Google Meet call
   - Click extension icon → Sign in → Start Recording
   - Stop recording when finished

6. **View Results**:
   - Recording automatically appears in dashboard
   - View summary, action items, decisions
   - Chat with AI about meeting content

---

## 📁 Project Structure

```
hackathon2025/
├── chrome-extension/           # Chrome extension for recording
│   ├── manifest.json          # Extension configuration
│   ├── background.js          # Service worker
│   ├── popup.html/js          # Extension popup UI
│   ├── content.js             # Google Meet integration
│   ├── offscreen.html/js      # MediaRecorder handler
│   ├── options.html/js        # Settings page
│   ├── test.html              # Debug tool
│   └── icons/                 # Extension icons
│
├── react-dashboard/            # Frontend web application
│   ├── src/
│   │   ├── pages/             # Page components
│   │   ├── components/        # Reusable components
│   │   ├── lib/               # Utilities
│   │   └── App.tsx            # Main app component
│   ├── package.json
│   └── vite.config.ts
│
├── meeting-minute-maker/       # Backend API
│   ├── fastapi_starter/
│   │   ├── main.py            # FastAPI application
│   │   └── data/              # Uploaded files (gitignored)
│   ├── ts_client/             # TypeScript API client
│   ├── openapi.yaml           # API specification
│   ├── schema.sql             # Database schema
│   └── run_tests.sh           # Test harness
│
└── README.md                   # This file
```

---

## 🔧 Configuration

### Environment Variables

#### React Dashboard
Create `.env` in `react-dashboard/`:
```env
VITE_API_URL=http://localhost:5000
```

#### Chrome Extension
Configure in extension options page:
- API Endpoint: `http://localhost:5173/api`
- Sign in with your account email

#### Backend
Create `.env` in `meeting-minute-maker/fastapi_starter/`:
```env
# Future: Add API keys for OpenAI, AWS, etc.
```

---

## 🎯 Features

### ✅ Implemented
- ✓ Chrome extension with recording functionality
- ✓ React dashboard with authentication
- ✓ Meeting list with filters and search
- ✓ Detailed meeting views with multiple tabs
- ✓ RAG chatbot interface
- ✓ FastAPI backend with mock data
- ✓ Storage sync between extension and web app
- ✓ Legal consent tracking
- ✓ Dark-themed responsive UI

### 🚧 In Progress
- [ ] Real OpenAI Whisper transcription
- [ ] AI-powered summarization (GPT-4)
- [ ] Vector database integration (Pinecone/Qdrant)
- [ ] S3 audio storage
- [ ] PostgreSQL database
- [ ] Stripe payment integration
- [ ] OAuth authentication

---

## 🐛 Troubleshooting

### Chrome Extension Issues

**Recording not appearing in dashboard:**
1. Ensure same email is used in both extension and web app
2. Check host permissions include `http://localhost:5173/*`
3. Reload extension after manifest changes
4. Use test.html to verify storage sync

**"Cannot access chrome.scripting" error:**
- Reload the extension in `chrome://extensions/`

### React App Issues

**Port 5173 already in use:**
```bash
# Kill existing Vite processes
taskkill /F /IM node.exe /T
npm run dev
```

**Module not found errors:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Backend Issues

**Port 5000 already in use:**
```bash
# Use a different port
uvicorn main:app --reload --port 5001
```

---

## 📚 Documentation

- **Chrome Extension**: See `chrome-extension/README.md` and `TESTING.md`
- **API Specification**: See `meeting-minute-maker/openapi.yaml`
- **Database Schema**: See `meeting-minute-maker/schema.sql`
- **TypeScript Client**: See `meeting-minute-maker/ts_client/`

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is part of a hackathon submission.

---

## 👥 Authors

- Apoorv Tripathi - [@apoorvtripathi1999](https://github.com/apoorvtripathi1999)

---

## 🙏 Acknowledgments

- Built with React, Vite, Tailwind CSS
- Chrome Extension API
- FastAPI framework
- OpenAI Whisper (planned)
- Vector databases (planned)

---

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check the troubleshooting section above
- Review component-specific README files

---

**Happy Meeting Recording! 🎉**
