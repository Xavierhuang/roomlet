#!/bin/bash

# Quick setup - sets password and creates database
# Run this once to set up everything

echo "Setting up PostgreSQL for Roomlet..."
echo ""
echo "You'll be prompted for a password. You can:"
echo "1. Press Enter (no password) if it allows"
echo "2. Or set a simple password like 'postgres' or 'roomlet'"
echo ""
echo "Connecting to PostgreSQL..."

# Try to set password for postgres user (if it exists)
/usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres <<EOF
-- Set password for postgres user (if it doesn't have one)
ALTER USER postgres WITH PASSWORD 'postgres';

-- Create database
CREATE DATABASE roomlet;

-- Create user
CREATE USER roomlet_user WITH PASSWORD 'roomlet_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE roomlet TO roomlet_user;
EOF

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database setup complete!"
    echo ""
    echo "Add this to your .env file:"
    echo "DATABASE_URL=\"postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public\""
    echo ""
    echo "Or use postgres user (simpler):"
    echo "DATABASE_URL=\"postgresql://postgres:postgres@localhost:5432/roomlet?schema=public\""
else
    echo ""
    echo "⚠️  Could not connect. Try this instead:"
    echo ""
    echo "1. Connect manually:"
    echo "   /usr/local/opt/postgresql@16/bin/psql postgres"
    echo ""
    echo "2. Then run these SQL commands:"
    echo "   CREATE DATABASE roomlet;"
    echo "   CREATE USER roomlet_user WITH PASSWORD 'roomlet_password';"
    echo "   GRANT ALL PRIVILEGES ON DATABASE roomlet TO roomlet_user;"
    echo ""
    echo "3. Add to .env:"
    echo "   DATABASE_URL=\"postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public\""
fi

