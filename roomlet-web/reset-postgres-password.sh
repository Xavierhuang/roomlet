#!/bin/bash

# Reset PostgreSQL to allow local connections without password
# This modifies pg_hba.conf to use 'trust' authentication for local connections

echo "Configuring PostgreSQL for local development (no password required)..."
echo ""

PG_DATA_DIR="/usr/local/var/postgresql@16"
PG_HBA="$PG_DATA_DIR/pg_hba.conf"

if [ ! -f "$PG_HBA" ]; then
    echo "❌ Could not find pg_hba.conf at $PG_HBA"
    echo "   PostgreSQL data directory might be in a different location"
    exit 1
fi

# Backup the original file
cp "$PG_HBA" "$PG_HBA.backup"
echo "✓ Backed up pg_hba.conf to pg_hba.conf.backup"

# Check if already configured
if grep -q "^local.*trust" "$PG_HBA" && grep -q "^host.*127.0.0.1.*trust" "$PG_HBA"; then
    echo "✓ Already configured for trust authentication"
else
    # Add trust authentication for local connections
    # Comment out existing local and host lines, add new ones
    sed -i.bak2 '/^local\|^host.*127.0.0.1\|^host.*::1/ s/^/# /' "$PG_HBA"
    
    # Add trust authentication at the top (after comments)
    {
        echo ""
        echo "# Local development - trust authentication (no password)"
        echo "local   all             all                                     trust"
        echo "host    all             all             127.0.0.1/32            trust"
        echo "host    all             all             ::1/128                 trust"
    } >> "$PG_HBA"
    
    echo "✓ Updated pg_hba.conf to allow local connections without password"
fi

# Reload PostgreSQL configuration
echo ""
echo "Reloading PostgreSQL configuration..."
/usr/local/opt/postgresql@16/bin/pg_ctl -D "$PG_DATA_DIR" reload 2>/dev/null || \
brew services restart postgresql@16 2>/dev/null || \
echo "⚠️  Please restart PostgreSQL manually: brew services restart postgresql@16"

echo ""
echo "✅ Configuration updated!"
echo ""
echo "Now try connecting:"
echo "  /usr/local/opt/postgresql@16/bin/psql postgres"
echo ""
echo "Or as postgres user:"
echo "  /usr/local/opt/postgresql@16/bin/psql -U postgres -d postgres"
echo ""
echo "Once connected, you can set a password if you want:"
echo "  ALTER USER postgres WITH PASSWORD 'postgres';"

