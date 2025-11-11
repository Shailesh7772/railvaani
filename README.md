# 🚄 Railvaani: A Real-Time Natural Language Translation Engine for Multilingual Railway Announcements

<div align="center">

![Railvaani Logo](https://img.shields.io/badge/Railvaani-Multilingual%20Railway%20Announcements-blue?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![Python](https://img.shields.io/badge/Python-3.8+-blue?style=for-the-badge&logo=python)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)

**Breaking language barriers in railway communication** 🌍

[Features](#-features) • [Quick Start](#-quick-start) • [Architecture](#-architecture) • [Documentation](#-documentation) • [Contributing](#-contributing)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [Supported Languages](#-supported-languages)
- [API Documentation](#-api-documentation)
- [Configuration](#-configuration)
- [Development](#-development)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

## 🎯 Overview

**Railvaani** is a comprehensive, real-time multilingual railway announcement system designed to bridge communication gaps in Indian railways. The platform provides instant translation and text-to-speech capabilities for railway announcements, supporting 25+ languages including all major Indian regional languages.

### Key Highlights

- ⚡ **Real-time Translation**: Instant translation of announcements to 25+ languages
- 🔊 **Multi-language TTS**: High-quality text-to-speech in regional languages
- 📍 **Location-aware**: Automatic station detection for passengers
- 📡 **Live Broadcasting**: Real-time announcement distribution via SSE
- 🤖 **AI Assistant**: Intelligent chatbot for passenger queries
- 📱 **Responsive Design**: Seamless experience across all devices

## ✨ Features

### For Railway Masters
- 🎤 **Create Announcements**: Easy-to-use interface for creating announcements
- 🌐 **Multi-language Preview**: Preview translations before broadcasting
- 🔊 **Audio Generation**: Generate high-quality audio in multiple languages
- 📢 **Broadcast System**: Send announcements to all connected passengers
- 📊 **Train Status Management**: Monitor and update train schedules in real-time

### For Passengers
- 🚂 **Live Train Status**: Real-time train information and updates
- 📢 **Multilingual Announcements**: Receive announcements in preferred language
- 🗣️ **Audio Playback**: Listen to announcements in native language
- 📍 **Auto Location Detection**: Automatic station detection
- 💬 **AI Chatbot**: Get instant answers to railway queries
- 🌍 **Language Switching**: Seamless language preference management

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **UI Library**: React 18
- **Styling**: Tailwind CSS 4
- **Components**: shadcn/ui (Radix UI)
- **State Management**: React Hooks & Context API
- **Real-time**: Server-Sent Events (SSE)

### Backend
- **Framework**: FastAPI (Python)
- **Translation Engines**:
  - M2M-100 (Facebook)
  - LibreTranslate
  - MyMemory API
- **Text-to-Speech**:
  - Coqui XTTS v2
  - Microsoft Edge TTS
  - Browser Speech Synthesis API
- **Speech Recognition**: OpenAI Whisper

### Infrastructure
- **Database**: SQLAlchemy ORM
- **Caching**: In-memory caching
- **Authentication**: JWT-based auth
- **API Communication**: RESTful APIs

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Passenger  │  │    Master    │  │   API Routes │     │
│  │   Dashboard │  │   Dashboard  │  │              │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│         │                  │                  │               │
│         └──────────────────┼──────────────────┘             │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  SSE Broadcast │                        │
│                    └───────┬────────┘                        │
└────────────────────────────┼─────────────────────────────────┘
                             │
                    ┌────────▼─────────┐
                    │  Python Backend  │
                    │     (FastAPI)    │
                    │                  │
                    │  ┌────────────┐  │
                    │  │ Translation│  │
                    │  │   Engine   │  │
                    │  └────────────┘  │
                    │  ┌────────────┐  │
                    │  │     TTS    │  │
                    │  │   Engine   │  │
                    │  └────────────┘  │
                    │  ┌────────────┐  │
                    │  │     ASR    │  │
                    │  │   Engine   │  │
                    │  └────────────┘  │
                    └──────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **Python** 3.8+ ([Download](https://python.org/))
- **npm** or **pnpm** package manager
- **Git** for version control

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/railvaani.git
   cd railvaani
   ```

2. **Install Frontend Dependencies**
```bash
npm install
   # or
   pnpm install
   ```

3. **Install Backend Dependencies**
   ```bash
cd python-services
   python -m venv .venv
   
   # On Windows
   .venv\Scripts\activate
   
   # On Linux/Mac
   source .venv/bin/activate
   
pip install -r requirements.txt
```

4. **Configure Environment Variables**
   
   Create `.env.local` in the root directory:
   ```env
   # Python Backend URLs
   INDIC_API_URL=http://127.0.0.1:8001
   LIBRETRANSLATE_URL=http://127.0.0.1:5000
   
   # Optional: API Keys
   IRCTC_API_KEY=your_api_key_here
   ```

### Running the Application

1. **Start Python Backend** (Terminal 1)
   ```bash
   cd python-services
   python server.py
   ```
   Backend will run on `http://127.0.0.1:8001`

2. **Start Frontend** (Terminal 2)
   ```bash
   npm run dev
   # or
   pnpm dev
   ```
   Frontend will run on `http://localhost:3000`

3. **Access the Application**
   - Open `http://localhost:3000` in your browser
   - Use demo credentials:
     - **Passenger**: `passenger@test.com` / `password123`
     - **Railway Master**: `master@test.com` / `password123`

## 📁 Project Structure

```
railvaani/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── asr/                  # Automatic Speech Recognition
│   │   ├── audio/                # Audio file serving
│   │   ├── broadcast/            # Real-time broadcasting
│   │   ├── location/             # Location detection
│   │   ├── trains/               # Train status APIs
│   │   ├── translate/            # Translation service
│   │   └── tts/                  # Text-to-Speech
│   ├── master/                   # Railway Master Dashboard
│   ├── passenger/                # Passenger Dashboard
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Home/Auth page
│
├── components/                    # React Components
│   ├── ui/                       # shadcn/ui components
│   ├── broadcast-status.tsx      # Broadcast connection status
│   ├── language-switcher.tsx     # Language selection
│   ├── train-chatbot.tsx         # AI chatbot component
│   └── translation-preview.tsx   # Translation preview
│
├── hooks/                        # Custom React Hooks
│   ├── use-broadcast.ts          # SSE broadcasting hook
│   ├── use-train-data.ts         # Train data management
│   ├── use-translation.ts        # Translation utilities
│   └── use-toast.ts              # Toast notifications
│
├── lib/                          # Core Libraries
│   ├── api-client.ts             # API client utilities
│   ├── auth.tsx                  # Authentication logic
│   ├── broadcast.ts              # Broadcast utilities
│   ├── i18n.ts                   # Internationalization
│   ├── location.ts               # Location services
│   ├── stations.ts               # Station data
│   ├── train-api.ts              # Train API client
│   ├── translation.ts            # Translation services
│   └── types.ts                  # TypeScript types
│
├── python-services/              # Python Backend
│   ├── server.py                 # Main FastAPI server
│   ├── simple_server.py          # Simplified server
│   ├── test_server.py            # Test server
│   └── requirements.txt         # Python dependencies
│
├── public/                       # Static Assets
│   ├── image.png                 # Project images
│   └── placeholder-*.{png,svg}   # Placeholder images
│
├── styles/                       # Global Styles
│   └── globals.css               # Global CSS
│
├── .gitignore                    # Git ignore rules
├── components.json               # shadcn/ui config
├── next.config.mjs               # Next.js config
├── package.json                  # Node.js dependencies
├── postcss.config.mjs            # PostCSS config
├── tsconfig.json                 # TypeScript config
└── README.md                     # This file
```

## 🌐 Supported Languages

### Indian Regional Languages
- 🇮🇳 **हिंदी** (Hindi)
- 🇮🇳 **தமிழ்** (Tamil)
- 🇮🇳 **తెలుగు** (Telugu)
- 🇮🇳 **বাংলা** (Bengali)
- 🇮🇳 **ગુજરાતી** (Gujarati)
- 🇮🇳 **मराठी** (Marathi)
- 🇮🇳 **ਪੰਜਾਬੀ** (Punjabi)
- 🇮🇳 **اردو** (Urdu)
- 🇮🇳 **ಕನ್ನಡ** (Kannada)
- 🇮🇳 **മലയാളം** (Malayalam)

### International Languages
- 🇬🇧 English | 🇪🇸 Spanish | 🇫🇷 French | 🇩🇪 German
- 🇮🇹 Italian | 🇵🇹 Portuguese | 🇷🇺 Russian | 🇹🇷 Turkish
- 🇸🇦 Arabic | 🇨🇳 Chinese | 🇯🇵 Japanese | 🇰🇷 Korean
- 🇮🇩 Indonesian | 🇹🇭 Thai | 🇻🇳 Vietnamese

**Total: 25+ Languages Supported**

## 📡 API Documentation

### Translation API
```typescript
POST /api/translate
Body: {
  text: string
  targetLanguages: string[]
}
Response: {
  success: boolean
  data: Record<string, string>  // language -> translated text
}
```

### Text-to-Speech API
```typescript
POST /api/tts
Body: {
  text: string
  language: string
}
Response: {
  success: boolean
  data: {
    audioUrl: string
  }
}
```

### Train Status API
```typescript
GET /api/trains/station/[stationCode]
Response: {
  success: boolean
  data: {
    station_code: string
    station_name: string
    trains: TrainStatus[]
  }
}
```

### Broadcast API
```typescript
GET /api/broadcast?station_code=MAS&user_id=123
// Server-Sent Events stream

POST /api/broadcast/send
Body: {
  message: string
  station_code: string
  targetLanguages: string[]
}
```

## ⚙️ Configuration

### Environment Variables

Create `.env.local` in the root directory:

```env
# Backend Services
INDIC_API_URL=http://127.0.0.1:8001
LIBRETRANSLATE_URL=http://127.0.0.1:5000

# Optional: External APIs
IRCTC_API_KEY=your_api_key_here

# Optional: Database (if using)
DATABASE_URL=postgresql://user:pass@localhost:5432/railvaani
```

### Python Backend Configuration

Edit `python-services/server.py` to configure:
- Translation model paths
- TTS model settings
- Port numbers
- CORS origins

### Frontend Configuration

Edit `next.config.mjs` for:
- Image optimization
- API rewrites
- Environment variables

## 🔧 Development

### Adding New Languages

1. **Update Language Dictionary**
   ```typescript
   // lib/i18n.ts
   export const uiText: Dict = {
     new_lang: {
       passenger_dashboard: "Translation",
       // ... other keys
     }
   }
   ```

2. **Add TTS Voice Configuration**
   ```typescript
   // lib/translation.ts
   const voicePreferences: Record<string, string[]> = {
     new_lang: ["Voice Name 1", "Voice Name 2"]
   }
   ```

3. **Update Language Selector**
   ```typescript
   // app/passenger/page.tsx
   const languages = [
     { code: "new_lang", name: "Language Name" }
   ]
   ```

### Customizing TTS

Modify voice selection in `lib/translation.ts`:
- Add preferred voices per language
- Configure BCP47 language codes
- Adjust speech rate and pitch

### Adding New Features

1. Create feature branch
   ```bash
   git checkout -b feature/new-feature
   ```

2. Make changes and test
3. Commit with descriptive messages
4. Push and create pull request

## 🚢 Deployment

### Frontend Deployment (Vercel)

1. Connect GitHub repository to Vercel
2. Configure environment variables
3. Deploy automatically on push

### Backend Deployment

**Option 1: Docker**
```bash
docker build -t railvaani-backend .
docker run -p 8001:8001 railvaani-backend
```

**Option 2: Cloud Platforms**
- Deploy to Railway, Render, or Heroku
- Configure environment variables
- Set up process managers (PM2, Supervisor)

### Production Checklist

- [ ] Set up environment variables
- [ ] Configure CORS properly
- [ ] Enable HTTPS
- [ ] Set up monitoring/logging
- [ ] Configure database (if using)
- [ ] Set up backup strategy
- [ ] Enable rate limiting
- [ ] Configure CDN for static assets

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
   - Follow code style guidelines
   - Add tests if applicable
   - Update documentation
4. **Commit your changes**
   ```bash
   git commit -m "Add amazing feature"
   ```
5. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
6. **Open a Pull Request**

### Code Style

- Use TypeScript for type safety
- Follow ESLint rules
- Write meaningful commit messages
- Add JSDoc comments for functions
- Keep components small and focused

## 🐛 Troubleshooting

### Common Issues

**Port Already in Use**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

**Python Dependencies Issues**
```bash
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

**Translation Not Working**
- Check internet connection
- Verify backend is running
- Check API endpoint URLs in `.env.local`

**TTS Audio Not Playing**
- Check browser console for errors
- Verify TTS service is running
- Check audio file permissions

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Translation Models**: Facebook M2M-100, LibreTranslate
- **TTS Engines**: Coqui XTTS, Microsoft Edge TTS
- **UI Components**: shadcn/ui, Radix UI
- **Framework**: Next.js, FastAPI

## 📞 Support

- 📧 **Email**: support@railvaani.com
- 💬 **Issues**: [GitHub Issues](https://github.com/yourusername/railvaani/issues)
- 📖 **Documentation**: [Full Documentation](./docs)

---

<div align="center">

**Made with ❤️ for Indian Railways**

[⭐ Star us on GitHub](https://github.com/yourusername/railvaani) • [🐛 Report Bug](https://github.com/yourusername/railvaani/issues) • [💡 Request Feature](https://github.com/yourusername/railvaani/issues)

</div>
