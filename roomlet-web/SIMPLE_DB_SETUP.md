# Simple Database Setup (Step-by-Step)

## Option 1: Use Default Connection (No Password) - Try This First

1. **Try connecting without password:**
   ```bash
   /usr/local/opt/postgresql@16/bin/psql postgres
   ```
   
   If this works (no password prompt), you're all set! Skip to step 3.

2. **If it asks for a password**, try pressing **Enter** (empty password). If that doesn't work, use Option 2 below.

3. **Once connected, run these commands:**
   ```sql
   CREATE DATABASE roomlet;
   \q
   ```

4. **Add to your `.env` file:**
   ```env
   DATABASE_URL="postgresql://localhost:5432/roomlet?schema=public"
   ```
   (No username/password needed if using default connection)

## Option 2: Set a Password (If Option 1 Doesn't Work)

1. **Connect to PostgreSQL:**
   ```bash
   /usr/local/opt/postgresql@16/bin/psql postgres
   ```
   
   When prompted for password, try:
   - Press **Enter** (empty)
   - Or try: `postgres`
   - Or try: your macOS user password

2. **Once connected, run:**
   ```sql
   -- Set password for postgres user
   ALTER USER postgres WITH PASSWORD 'postgres';
   
   -- Create database
   CREATE DATABASE roomlet;
   
   -- Exit
   \q
   ```

3. **Add to your `.env` file:**
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/roomlet?schema=public"
   ```

## Option 3: Use Your System User (Simplest for Local Dev)

1. **Create database using your system user:**
   ```bash
   /usr/local/opt/postgresql@16/bin/createdb roomlet
   ```
   
   If it asks for password, try pressing **Enter** or your macOS password.

2. **Add to your `.env` file:**
   ```env
   DATABASE_URL="postgresql://weijiahuang@localhost:5432/roomlet?schema=public"
   ```
   (Replace `weijiahuang` with your actual username if different)

## After Setup

Once you have the DATABASE_URL in your `.env` file:

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# (Optional) Add sample data
npm run db:seed
```

## Test Your Connection

```bash
# Test if it works
npm run db:studio
```

This will open Prisma Studio where you can see your database tables.

