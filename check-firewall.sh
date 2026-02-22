#!/bin/bash

# Script to check firewall configuration on the server
# Run this in the DigitalOcean web console terminal

echo "🔍 Checking Firewall Configuration..."
echo ""

# Check if SSH service is running
echo "1. SSH Service Status:"
systemctl status ssh --no-pager | grep -E "(Active|Loaded|Main PID)" || echo "  ⚠️  Could not check SSH status"
echo ""

# Check if SSH is listening on port 22
echo "2. SSH Port Listening:"
ss -tlnp | grep :22 || netstat -tlnp | grep :22 || echo "  ⚠️  SSH not listening on port 22"
echo ""

# Check UFW firewall status (if installed)
echo "3. UFW Firewall Status:"
if command -v ufw &> /dev/null; then
    ufw status verbose
else
    echo "  ℹ️  UFW not installed (using DigitalOcean firewall)"
fi
echo ""

# Check iptables rules (if any)
echo "4. iptables Rules for SSH (port 22):"
if command -v iptables &> /dev/null; then
    iptables -L INPUT -n -v | grep -E "(22|ssh)" || echo "  ℹ️  No iptables rules found (using DigitalOcean firewall)"
else
    echo "  ℹ️  iptables not available"
fi
echo ""

# Check if we can connect to port 22 locally
echo "5. Local Port 22 Connection Test:"
timeout 2 bash -c "</dev/tcp/localhost/22" 2>/dev/null && echo "  ✅ Port 22 is accessible locally" || echo "  ❌ Port 22 is not accessible locally"
echo ""

# Check network interfaces
echo "6. Network Interfaces:"
ip addr show | grep -E "(inet |UP)" | head -10
echo ""

# Check if DigitalOcean firewall is blocking (check logs)
echo "7. Recent SSH Connection Attempts:"
if [ -f /var/log/auth.log ]; then
    tail -20 /var/log/auth.log | grep -E "(sshd|Failed|Connection)" | tail -5
elif [ -f /var/log/secure ]; then
    tail -20 /var/log/secure | grep -E "(sshd|Failed|Connection)" | tail -5
else
    echo "  ℹ️  Auth logs not found in standard locations"
fi
echo ""

echo "📋 Summary:"
echo "  - If SSH service is 'active (running)', the service is working"
echo "  - If port 22 is listening, SSH is ready to accept connections"
echo "  - If you see 'Connection refused' in logs, the firewall is blocking"
echo "  - DigitalOcean firewall rules are managed in the web console"
echo ""
echo "🔧 To fix SSH access:"
echo "  1. Go to DigitalOcean → Your Droplet → Networking → Firewalls"
echo "  2. Add Inbound Rule: SSH (port 22) from your IP: 68.175.117.170"
echo "  3. Wait 1-2 minutes for the rule to propagate"

