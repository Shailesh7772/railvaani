# Changelog

All notable changes to Railvaani will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-01-11

### Added
- Initial release of Railvaani
- Real-time multilingual translation engine
- Support for 25+ languages including Indian regional languages
- Text-to-speech (TTS) in multiple languages
- Automatic Speech Recognition (ASR) using Whisper
- Railway Master Dashboard for creating and broadcasting announcements
- Passenger Dashboard with live train status
- Real-time broadcasting system using Server-Sent Events (SSE)
- Location detection for automatic station identification
- AI chatbot for passenger queries
- Responsive design for mobile and desktop
- Authentication system with role-based access
- Train status API integration
- Translation preview functionality
- Audio playback in multiple languages

### Technical Stack
- Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS
- Backend: FastAPI (Python)
- Translation: M2M-100, LibreTranslate, MyMemory API
- TTS: Coqui XTTS v2, Microsoft Edge TTS, Browser TTS
- ASR: OpenAI Whisper

### Fixed
- API endpoint errors (IRCTC API endpoints)
- Missing translation keys across all languages
- Status display formatting issues
- Error handling improvements

### Changed
- Optimized API calls to use mock data directly
- Improved status display formatting
- Enhanced error handling and user feedback

## [Unreleased]

### Planned
- Database integration for persistent storage
- User authentication with OAuth
- Advanced analytics dashboard
- Mobile app (React Native)
- Offline mode support
- More language support
- Voice recognition for announcements
- Multi-station management

---

[1.0.0]: https://github.com/yourusername/railvaani/releases/tag/v1.0.0

