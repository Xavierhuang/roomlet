#!/bin/bash

# Quick fix: Set PostgreSQL password and create database
# This will prompt you for the current postgres password (try empty or 'postgres')

echo "Setting up PostgreSQL for Roomlet..."
echo ""
echo "This script will:"
echo "1. Set password for 'postgres' user to 'postgres'"
echo "2. Create 'roomlet' database"
echo ""
echo "When prompted for password, try:"
echo "  - Press Enter (empty)"
echo "  - Or type: postgres"
echo "  - Or type: your macOS password"
echo ""
echo "Connecting..."

# Try to connect and set up
PGPASSWORD="" /usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres <<EOF 2>/dev/null || \
PGPASSWORD="postgres" /usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres <<EOF 2>/dev/null || \
/usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres <<EOF

-- Set password
ALTER USER postgres WITH PASSWORD 'postgres';

-- Create database (if using existing 'codeforce' database, skip this)
-- CREATE DATABASE roomlet;

-- Grant privileges if needed
-- GRANT ALL PRIVILEGES ON DATABASE roomlet TO postgres;

\q
EOF

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Setup complete!"
    echo ""
    echo "Your .env should have:"
    echo 'DATABASE_URL="postgresql://postgres:postgres@localhost:5432/codeforce?schema=public"'
    echo ""
    echo "Or if you created 'roomlet' database:"
    echo 'DATABASE_URL="postgresql://postgres:postgres@localhost:5432/roomlet?schema=public"'
else
    echo ""
    echo "⚠️  Could not connect automatically."
    echo ""
    echo "Try this manually:"
    echo "1. Run: /usr/local/opt/postgresql@16/bin/psql postgres"
    echo "2. When asked for password, try pressing Enter or typing 'postgres'"
    echo "3. Once connected, run:"
    echo "   ALTER USER postgres WITH PASSWORD 'postgres';"
    echo "   \\q"
fi

