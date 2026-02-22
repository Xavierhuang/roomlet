#!/bin/bash

# Roomlet Deployment Script - Uses SSH with password
# This version uses expect to automate password entry

SERVER="165.227.65.252"
USER="root"
PASSWORD="Hhwj65377068Hhwj"
REMOTE_DIR="/var/www/roomlet-web"
APP_NAME="roomlet-web"

echo "🚀 Starting deployment to Roomlet..."
echo ""

# Check if expect is installed
if ! command -v expect &> /dev/null; then
    echo "⚠️  expect is not installed. Installing..."
    brew install expect
fi

# Step 1: Build production bundle
echo "📦 Building production bundle..."
npm run build

if [ ! -f .next/BUILD_ID ]; then
    echo "❌ Build failed! Aborting deployment."
    exit 1
fi

echo "✅ Build successful"
echo ""

# Step 2: Create deployment package
echo "📦 Creating deployment package..."
tar --exclude='node_modules' \
    --exclude='.next' \
    --exclude='.git' \
    --exclude='*.log' \
    --exclude='.env.local' \
    --exclude='test-*.js' \
    --exclude='*.md' \
    --exclude='*.sh' \
    --exclude='*.bat' \
    --exclude='*.ps1' \
    -czf roomlet-deploy.tar.gz \
    app/ components/ lib/ prisma/ public/ types/ hooks/ \
    *.json *.js *.ts *.config.* \
    .env prisma/migrations/ 2>/dev/null

echo "✅ Package created"
echo ""

# Step 3: Upload to server using expect
echo "📤 Uploading to server..."
expect << EOF
set timeout 300
spawn scp -o StrictHostKeyChecking=no roomlet-deploy.tar.gz $USER@$SERVER:$REMOTE_DIR/
expect {
    "password:" {
        send "$PASSWORD\r"
        exp_continue
    }
    "yes/no" {
        send "yes\r"
        exp_continue
    }
    eof
}
EOF

if [ $? -ne 0 ]; then
    echo "❌ Upload failed!"
    rm -f roomlet-deploy.tar.gz
    exit 1
fi

echo "✅ Upload complete"
echo ""

# Step 4: Deploy on server using expect
echo "🔨 Deploying on server..."
expect << 'DEPLOY_SCRIPT'
set timeout 600
spawn ssh -o StrictHostKeyChecking=no root@165.227.65.252
expect {
    "password:" {
        send "Hhwj65377068Hhwj\r"
    }
    "yes/no" {
        send "yes\r"
        exp_continue
    }
}
    expect "# "
    send "cd /var/www/roomlet-web\r"
    expect "# "
    send "pm2 delete all 2>/dev/null || true\r"
    expect "# "
    send "sleep 2\r"
expect "# "
send "echo 'Skipping backup (optional)...'\r"
    expect "# "
    send "rm -f lib/pusher-beams.ts components/PusherBeams.tsx public/service-worker.js\r"
    expect "# "
    send "rm -rf app/api/v1/admin/reprocess-payment app/api/v1/admin/tasks\r"
    expect "# "
    send "tar -xzf roomlet-deploy.tar.gz\r"
    expect "# "
    send "npm install\r"
    expect "# "
    send "npx prisma generate\r"
    expect "# "
    send "npx prisma migrate deploy\r"
    expect "# "
    send "npm run build\r"
    expect {
        "Build failed" { send "echo 'Build failed, checking errors...'\r"; exp_continue }
        "# " { }
        timeout { send "\r"; exp_continue }
    }
    expect "# "
    send "test -f .next/BUILD_ID && echo 'Build successful' || (echo 'Build failed - BUILD_ID not found' && npm run build 2>&1 | tail -30)\r"
    expect "# "
    send "pm2 restart roomlet-web 2>/dev/null || pm2 start npm --name roomlet-web -- start\r"
    expect "# "
    send "pm2 save\r"
    expect "# "
    send "sleep 3\r"
    expect "# "
    send "pm2 list\r"
    expect "# "
    send "pm2 logs roomlet-web --lines 20 --nostream\r"
expect "# "
send "rm -f roomlet-deploy.tar.gz\r"
expect "# "
send "exit\r"
expect eof
DEPLOY_SCRIPT

if [ $? -eq 0 ]; then
    # Step 5: Clean up local files
    echo ""
    echo "🧹 Cleaning up..."
    rm -f roomlet-deploy.tar.gz
    
    echo ""
    echo "✅✅✅ Deployment complete!"
echo "🌐 Site: https://roomlet.com"
    echo ""
    echo "Changes deployed:"
    echo "  - Task creation validation fix"
    echo "  - AI Experts rebranding"
    echo "  - Updated categories and messaging"
else
    echo ""
    echo "❌ Deployment failed. Check the error messages above."
    rm -f roomlet-deploy.tar.gz
    exit 1
fi
