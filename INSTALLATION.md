# Installation Guide

## Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)
- MongoDB Atlas account (or local MongoDB)

## Quick Start

### Windows Users
1. Double-click `start.bat`
2. Wait for both servers to start
3. Open browser to `http://localhost:3000`

### Linux/Mac Users
```bash
chmod +x start.sh
./start.sh
```

## Manual Installation

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 2: Install Frontend Dependencies

```bash
cd frontend
npm install
```

### Step 3: Start Backend Server

In the `backend` directory:
```bash
npm start
```

The backend will run on `http://localhost:5000`

### Step 4: Start Frontend Server

In a new terminal, in the `frontend` directory:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## First Time Setup

1. Open your browser to `http://localhost:3000`
2. Click "Sign up" to create a new account
3. Fill in the registration form:
   - First Name
   - Last Name
   - Username
   - Email
   - Password
4. Click "Sign Up" to create your account
5. You will be automatically logged in and redirected to the chat

## Using the Application

### Chatting
1. In the "Search" tab, search for other users
2. Send them a follow request
3. Once they accept, you can chat with them
4. All messages are sent and received in real-time

### Follow Requests
1. Go to the "Profile" page
2. View pending follow requests
3. Accept or reject requests
4. Check sent requests to see who you're waiting on

## Troubleshooting

### Backend won't start
- Make sure MongoDB connection is working
- Check that port 5000 is not already in use

### Frontend won't start
- Make sure port 3000 is not already in use
- Try deleting `node_modules` and running `npm install` again

### Socket.io connection issues
- Make sure the backend is running first
- Check browser console for errors
- Verify CORS settings in `backend/server.js`

### MongoDB connection errors
- The connection string is already configured in the code
- If you want to use a different database, update it in `backend/server.js` at line 34-36

## Development

For development with auto-reload:

```bash
# Backend (with nodemon)
cd backend
npm run dev

# Frontend (auto-reloads by default)
cd frontend
npm start
```

## Building for Production

### Backend
```bash
cd backend
npm start
```

### Frontend
```bash
cd frontend
npm run build
# Serve the build folder with any static server
```

## Need Help?

- Check the console logs for error messages
- Make sure all dependencies are installed
- Ensure both servers are running
- Check MongoDB connection

