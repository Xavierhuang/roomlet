# Database Migration Guide

## New Models Added

Two new models have been added to the Prisma schema:

1. **SavedRoom** - For bookmarking/saving rooms
2. **ProfileView** - For tracking profile views

## Migration Steps

### Option 1: Using Prisma Migrate (Recommended)

```bash
cd roomlet-web

# Create migration
npx prisma migrate dev --name add_saved_rooms_and_profile_views

# This will:
# 1. Create a migration file
# 2. Apply it to your database
# 3. Regenerate Prisma Client
```

### Option 2: Using Prisma DB Push (For Development)

```bash
cd roomlet-web

# Push schema changes directly to database
npx prisma db push

# Regenerate Prisma Client
npx prisma generate
```

### Option 3: Manual SQL (If needed)

If you prefer to run SQL manually:

```sql
-- Create SavedRoom table
CREATE TABLE "SavedRoom" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SavedRoom_pkey" PRIMARY KEY ("id")
);

-- Create ProfileView table
CREATE TABLE "ProfileView" (
    "id" TEXT NOT NULL,
    "viewedUserId" TEXT NOT NULL,
    "viewerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProfileView_pkey" PRIMARY KEY ("id")
);

-- Add indexes
CREATE UNIQUE INDEX "SavedRoom_userId_roomId_key" ON "SavedRoom"("userId", "roomId");
CREATE INDEX "SavedRoom_userId_idx" ON "SavedRoom"("userId");
CREATE INDEX "SavedRoom_roomId_idx" ON "SavedRoom"("roomId");

CREATE UNIQUE INDEX "ProfileView_viewedUserId_viewerId_createdAt_key" ON "ProfileView"("viewedUserId", "viewerId", "createdAt");
CREATE INDEX "ProfileView_viewedUserId_idx" ON "ProfileView"("viewedUserId");
CREATE INDEX "ProfileView_viewerId_idx" ON "ProfileView"("viewerId");
CREATE INDEX "ProfileView_createdAt_idx" ON "ProfileView"("createdAt");

-- Add foreign keys
ALTER TABLE "SavedRoom" ADD CONSTRAINT "SavedRoom_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedRoom" ADD CONSTRAINT "SavedRoom_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "RoomListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProfileView" ADD CONSTRAINT "ProfileView_viewedUserId_fkey" FOREIGN KEY ("viewedUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileView" ADD CONSTRAINT "ProfileView_viewerId_fkey" FOREIGN KEY ("viewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

## Verify Migration

After migration, verify the tables exist:

```bash
# Using Prisma Studio
npx prisma studio

# Or using psql
psql $DATABASE_URL -c "\dt" | grep -E "SavedRoom|ProfileView"
```

## Rollback (If Needed)

If you need to rollback:

```bash
# Using Prisma Migrate
npx prisma migrate reset  # WARNING: This will delete all data!

# Or manually drop tables
psql $DATABASE_URL -c "DROP TABLE IF EXISTS \"SavedRoom\" CASCADE;"
psql $DATABASE_URL -c "DROP TABLE IF EXISTS \"ProfileView\" CASCADE;"
```

## Notes

- The migration is safe and won't affect existing data
- Both tables use CASCADE delete (if user/room is deleted, related records are deleted)
- Indexes are created for performance on common queries
- Unique constraints prevent duplicate saves/views

