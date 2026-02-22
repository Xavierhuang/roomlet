#!/bin/bash

# SSH Tunnel to connect to server database
# This creates a secure tunnel without exposing PostgreSQL to the internet

SERVER="143.198.24.72"
USER="root"
LOCAL_PORT="5433"  # Use different port to avoid conflict
REMOTE_HOST="localhost"
REMOTE_PORT="5432"

echo "=== Setting up SSH tunnel to server database ==="
echo ""
echo "This will create a secure tunnel:"
echo "  Local: localhost:$LOCAL_PORT"
echo "  Server: $REMOTE_HOST:$REMOTE_PORT"
echo ""
echo "Press Ctrl+C to stop the tunnel"
echo ""

# Kill any existing tunnel on this port
lsof -ti:$LOCAL_PORT | xargs kill -9 2>/dev/null

# Create SSH tunnel
ssh -N -L $LOCAL_PORT:$REMOTE_HOST:$REMOTE_PORT $USER@$SERVER &
TUNNEL_PID=$!

echo "✅ SSH tunnel established (PID: $TUNNEL_PID)"
echo ""
echo "You can now use this DATABASE_URL in your local .env:"
echo "DATABASE_URL=\"postgresql://postgres:postgres@localhost:$LOCAL_PORT/codeforce\""
echo ""
echo "To stop the tunnel, run: kill $TUNNEL_PID"
echo "Or press Ctrl+C"

# Wait for user to stop
wait $TUNNEL_PID

