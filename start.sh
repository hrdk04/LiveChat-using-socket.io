#!/bin/bash

echo "Starting ChatBox Application..."
echo ""

echo "Installing backend dependencies..."
cd backend
npm install

echo ""
echo "Installing frontend dependencies..."
cd ../frontend
npm install

echo ""
echo "========================================"
echo "Setup complete! Starting servers..."
echo "========================================"
echo ""

# Start backend in background
cd ../backend
npm start &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 3

# Start frontend
cd ../frontend
npm start &
FRONTEND_PID=$!

echo ""
echo "Both servers are running!"
echo "Backend: http://localhost:5000"
echo "Frontend: http://localhost:3000"
echo ""

# Wait for user interrupt
wait

