# RailVaani Setup Guide

## Prerequisites

### 1. Node.js and npm
- Download and install Node.js (version 18 or higher) from [nodejs.org](https://nodejs.org/)
- npm comes bundled with Node.js

### 2. Python
- Download and install Python 3.8 or higher from [python.org](https://python.org/)
- Make sure to check "Add Python to PATH" during installation

### 3. Git (Optional but recommended)
- Download from [git-scm.com](https://git-scm.com/)

## Installation Steps

### Step 1: Extract the Project
1. Extract the zip file to a folder (e.g., `C:\railway-announcements`)

### Step 2: Install Frontend Dependencies
1. Open Command Prompt or PowerShell
2. Navigate to the project folder:
   ```bash
   cd C:\railway-announcements
   ```
3. Install Node.js dependencies:
   ```bash
   npm install
   ```

### Step 3: Install Python Dependencies
1. Navigate to the python-services folder:
   ```bash
   cd python-services
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Step 4: Environment Variables (Optional)
Create a `.env.local` file in the root directory with:
```
INDIC_API_URL=http://127.0.0.1:8001
LIBRETRANSLATE_URL=http://127.0.0.1:5000
```

## Running the Application

### Step 1: Start the Python Backend
1. Open a new Command Prompt/PowerShell window
2. Navigate to the python-services folder:
   ```bash
   cd C:\railway-announcements\python-services
   ```
3. Start the Python server:
   ```bash
   python server.py
   ```
   Or alternatively:
   ```bash
   uvicorn server:app --host 127.0.0.1 --port 8001
   ```

### Step 2: Start the Frontend
1. Open another Command Prompt/PowerShell window
2. Navigate to the project root:
   ```bash
   cd C:\railway-announcements
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```

### Step 3: Access the Application
1. Open your web browser
2. Go to `http://localhost:3000`
3. The application should be running!

## Troubleshooting

### Common Issues:

1. **Port already in use (8001)**:
   ```bash
   # Find process using port 8001
   netstat -ano | findstr :8001
   # Kill the process (replace PID with actual number)
   taskkill /PID <PID> /F
   ```

2. **Python dependencies fail to install**:
   ```bash
   # Try upgrading pip first
   python -m pip install --upgrade pip
   # Then install requirements
   pip install -r requirements.txt
   ```

3. **Node.js dependencies fail**:
   ```bash
   # Clear npm cache and try again
   npm cache clean --force
   npm install
   ```

4. **Translation not working**:
   - Make sure the Python server is running on port 8001
   - Check if both servers are running simultaneously

## Project Structure

```
railway-announcements/
├── app/                    # Next.js frontend pages
├── components/            # React components
├── lib/                   # Utility libraries
├── hooks/                 # Custom React hooks
├── python-services/       # Python backend
│   ├── server.py         # Main Python server
│   └── requirements.txt  # Python dependencies
├── package.json          # Node.js dependencies
└── SETUP_GUIDE.md        # This file
```

## Features

- **Multi-language Support**: 20+ languages including Indian regional languages
- **Real-time Translation**: Automatic translation of railway announcements
- **Text-to-Speech**: Audio generation in multiple languages
- **Live Train Status**: Real-time train information
- **Location Detection**: Automatic station detection
- **Broadcast System**: Real-time announcement broadcasting

## Support

If you encounter any issues:
1. Make sure both servers are running (Python on 8001, Next.js on 3000)
2. Check the terminal for error messages
3. Ensure all dependencies are properly installed
4. Try restarting both servers

## Quick Start Commands

```bash
# Terminal 1 - Python Backend
cd python-services
python server.py

# Terminal 2 - Frontend
cd railway-announcements
npm run dev
```

Then open `http://localhost:3000` in your browser!
