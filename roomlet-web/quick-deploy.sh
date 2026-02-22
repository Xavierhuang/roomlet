#!/bin/bash

# Quick deployment script - uploads only the changed file
# Usage: ./quick-deploy.sh

SERVER="165.227.65.252"
USER="root"
PASSWORD="Hhwj65377068Hhwj"
REMOTE_DIR="/var/www/roomlet-web"

echo "🚀 Quick deployment - uploading single file fix..."
echo ""

# Upload just the verify route file
expect << EOF
set timeout 60
spawn scp -o StrictHostKeyChecking=no app/api/v1/users/verify/route.ts $USER@$SERVER:$REMOTE_DIR/app/api/v1/users/verify/route.ts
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
    exit 1
fi

echo "✅ File uploaded"
echo ""

# Restart the service
expect << 'DEPLOY_SCRIPT'
set timeout 120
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
send "pm2 restart roomlet-web\r"
expect "# "
send "sleep 2\r"
expect "# "
send "pm2 logs roomlet-web --lines 10 --nostream\r"
expect "# "
send "exit\r"
expect eof
DEPLOY_SCRIPT

if [ $? -eq 0 ]; then
    echo ""
    echo "✅✅✅ Quick deployment complete!"
    echo "🌐 Verification endpoint should now work"
else
    echo ""
    echo "❌ Deployment failed. Check the error messages above."
    exit 1
fi

