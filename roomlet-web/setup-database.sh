#!/bin/bash

# Quick database setup script for Roomlet
# This sets up a local PostgreSQL database for development

echo "Setting up Roomlet database..."

# Try to connect as postgres superuser first
PG_USER="postgres"
PG_PASSWORD=""

# Check if we can connect without password
if /usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres -c "SELECT 1;" > /dev/null 2>&1; then
    echo "✓ Connected to PostgreSQL as 'postgres' user"
    PG_USER="postgres"
elif /usr/local/opt/postgresql@16/bin/psql -U $(whoami) -d postgres -c "SELECT 1;" > /dev/null 2>&1; then
    echo "✓ Connected to PostgreSQL as '$(whoami)' user"
    PG_USER=$(whoami)
else
    echo "⚠️  Cannot connect without password. You'll need to:"
    echo ""
    echo "Option 1: Set a password for postgres user:"
    echo "  /usr/local/opt/postgresql@16/bin/psql postgres"
    echo "  ALTER USER postgres WITH PASSWORD 'postgres';"
    echo ""
    echo "Option 2: Or use your system user (no password needed):"
    echo "  /usr/local/opt/postgresql@16/bin/createdb roomlet"
    echo ""
    exit 1
fi

# Create database if it doesn't exist
echo "Creating database 'roomlet'..."
/usr/local/opt/postgresql@16/bin/psql -U $PG_USER -d postgres -c "SELECT 1 FROM pg_database WHERE datname = 'roomlet'" | grep -q 1
if [ $? -eq 0 ]; then
    echo "✓ Database 'roomlet' already exists"
else
    /usr/local/opt/postgresql@16/bin/psql -U $PG_USER -d postgres -c "CREATE DATABASE roomlet;"
    echo "✓ Database 'roomlet' created"
fi

# Create user if it doesn't exist
echo "Creating user 'roomlet_user'..."
/usr/local/opt/postgresql@16/bin/psql -U $PG_USER -d postgres -c "SELECT 1 FROM pg_user WHERE usename = 'roomlet_user'" | grep -q 1
if [ $? -eq 0 ]; then
    echo "✓ User 'roomlet_user' already exists"
else
    /usr/local/opt/postgresql@16/bin/psql -U $PG_USER -d postgres -c "CREATE USER roomlet_user WITH PASSWORD 'roomlet_password';"
    echo "✓ User 'roomlet_user' created"
fi

# Grant privileges
echo "Granting privileges..."
/usr/local/opt/postgresql@16/bin/psql -U $PG_USER -d postgres -c "GRANT ALL PRIVILEGES ON DATABASE roomlet TO roomlet_user;"
echo "✓ Privileges granted"

echo ""
echo "✅ Database setup complete!"
echo ""
echo "Add this to your .env file:"
echo "DATABASE_URL=\"postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public\""
echo ""
echo "Or if using system user (simpler for local dev):"
echo "DATABASE_URL=\"postgresql://$(whoami)@localhost:5432/roomlet?schema=public\""

