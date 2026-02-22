# Local Database Setup Guide

This guide will help you set up a local PostgreSQL database for Roomlet development.

## Option 1: Install PostgreSQL with Homebrew (Recommended for macOS)

### Step 1: Install PostgreSQL

```bash
# Install PostgreSQL
brew install postgresql@16

# Start PostgreSQL service
brew services start postgresql@16

# Or if you prefer to start manually:
pg_ctl -D /opt/homebrew/var/postgresql@16 start
```

### Step 2: Create Database and User

```bash
# Connect to PostgreSQL
psql postgres

# In the PostgreSQL prompt, run:
CREATE DATABASE roomlet;
CREATE USER roomlet_user WITH PASSWORD 'roomlet_password';
GRANT ALL PRIVILEGES ON DATABASE roomlet TO roomlet_user;
\q
```

### Step 3: Update .env File

Create a `.env` file in the project root (if it doesn't exist) and add:

```env
DATABASE_URL="postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public"
```

**Note:** Adjust the port if needed. PostgreSQL 16 uses port 5432 by default, but older versions might use different ports.

### Step 4: Set Up Database Schema

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push
```

## Option 2: Use Docker (Alternative)

If you prefer Docker:

```bash
# Run PostgreSQL in Docker
docker run --name roomlet-postgres \
  -e POSTGRES_USER=roomlet_user \
  -e POSTGRES_PASSWORD=roomlet_password \
  -e POSTGRES_DB=roomlet \
  -p 5432:5432 \
  -d postgres:16

# Your DATABASE_URL will be:
# DATABASE_URL="postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public"
```

## Option 3: Use PostgreSQL.app (GUI for macOS)

1. Download from: https://postgresapp.com/
2. Install and start the app
3. Click "Initialize" to create a new server
4. Use the connection string shown in the app

## Troubleshooting

### Check if PostgreSQL is running:

```bash
# Check if PostgreSQL is running
brew services list | grep postgresql

# Or check the process
ps aux | grep postgres
```

### Find PostgreSQL port:

```bash
# Check what port PostgreSQL is using
lsof -i -P | grep LISTEN | grep postgres
```

### Common Issues:

1. **"Connection refused"**
   - Make sure PostgreSQL is running: `brew services start postgresql@16`
   - Check the port in your DATABASE_URL matches the running instance

2. **"Authentication failed"**
   - Verify username and password in DATABASE_URL
   - Make sure the user has permissions: `GRANT ALL PRIVILEGES ON DATABASE roomlet TO roomlet_user;`

3. **"Database does not exist"**
   - Create the database: `CREATE DATABASE roomlet;`

4. **Port conflicts**
   - If port 5432 is in use, either:
     - Stop the conflicting service
     - Use a different port in your DATABASE_URL

### Quick Test Connection:

```bash
# Test connection
psql "postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet"
```

If this works, your DATABASE_URL is correct!

## After Setup

Once your database is set up:

1. ✅ Create `.env` file with DATABASE_URL
2. ✅ Run `npm run db:generate`
3. ✅ Run `npm run db:push`
4. ✅ (Optional) Run `npm run db:seed` to add sample data
5. ✅ Start your dev server: `npm run dev`

## Default Connection String Format

```
postgresql://[USERNAME]:[PASSWORD]@[HOST]:[PORT]/[DATABASE]?schema=public
```

Example:
```
postgresql://roomlet_user:roomlet_password@localhost:5432/roomlet?schema=public
```

