#!/bin/bash

# Quick deployment script using sshpass to fix the verification endpoint
# Usage: ./deploy-verify-fix.sh

SERVER="165.227.65.252"
USER="root"
PASSWORD="Hhwj65377068Hhwj"
REMOTE_DIR="/var/www/roomlet"

echo "🚀 Deploying verification endpoint fix..."
echo ""

# Check if sshpass is installed
if ! command -v sshpass &> /dev/null; then
    echo "⚠️  sshpass not found. Installing..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        brew install hudochenkov/sshpass/sshpass
    else
        echo "Please install sshpass: sudo apt-get install sshpass"
        exit 1
    fi
fi

# Upload the fixed file
echo "📤 Uploading fixed verification route file..."
sshpass -p "$PASSWORD" scp -o StrictHostKeyChecking=no \
    app/api/v1/users/verify/route.ts \
    $USER@$SERVER:$REMOTE_DIR/app/api/v1/users/verify/route.ts

if [ $? -ne 0 ]; then
    echo "❌ Upload failed!"
    exit 1
fi

echo "✅ File uploaded successfully"
echo ""

# Restart PM2
echo "🔄 Restarting PM2..."
sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no $USER@$SERVER << 'EOF'
cd /var/www/roomlet
pm2 restart roomlet-web
pm2 status
pm2 logs roomlet-web --lines 5 --nostream
EOF

if [ $? -eq 0 ]; then
    echo ""
    echo "✅✅✅ Deployment complete!"
    echo "🌐 Verification endpoint should now work"
    echo ""
    echo "Test it from your iOS app - the 401 error should be fixed!"
else
    echo ""
    echo "❌ Deployment failed. Check the error messages above."
    exit 1
fi

