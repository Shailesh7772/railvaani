# RailVaani - Quick Start Guide

## 🚀 Fast Setup (5 minutes)

### 1. Prerequisites
- **Node.js**: Download from [nodejs.org](https://nodejs.org/) (version 18+)
- **Python**: Download from [python.org](https://python.org/) (version 3.8+)

### 2. Installation
```bash
# 1. Extract the zip file
# 2. Open Command Prompt in the project folder

# Install frontend dependencies
npm install

# Install Python dependencies
cd python-services
pip install -r requirements.txt
```

### 3. Run the Application
```bash
# Terminal 1 - Start Python Backend
cd python-services
python server.py

# Terminal 2 - Start Frontend
cd ../
npm run dev
```

### 4. Access
Open browser → `http://localhost:3000`

## 🎯 What You'll See

- **Master Interface**: Create and broadcast announcements
- **Passenger Interface**: View train status and announcements
- **Multi-language Support**: 20+ languages including Hindi, Tamil, Telugu, etc.
- **Real-time Translation**: Automatic translation of announcements
- **Text-to-Speech**: Audio generation in multiple languages

## 🔧 Troubleshooting

### Port Issues
```bash
# If port 8001 is busy
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

### Dependencies
```bash
# If Python install fails
python -m pip install --upgrade pip
pip install -r requirements.txt

# If Node.js install fails
npm cache clean --force
npm install
```

## 📱 Usage

1. **Master Page**: Create announcements → Translate → Broadcast
2. **Passenger Page**: View live train status and announcements
3. **Language Selection**: Choose from 20+ languages
4. **Audio Playback**: Listen to translated announcements

## 🆘 Need Help?

- Make sure both servers are running (Python on 8001, Next.js on 3000)
- Check terminal for error messages
- Restart both servers if needed

**That's it! You're ready to use RailVaani! 🚄**
