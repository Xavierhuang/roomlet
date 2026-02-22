#!/bin/bash

# Comprehensive firewall check - run this on the server terminal

echo "🔍 Firewall Configuration Check"
echo "================================"
echo ""

# 1. Check if UFW is installed and active
echo "1. UFW Firewall Status:"
if command -v ufw &> /dev/null; then
    ufw status verbose
    if [ $? -eq 0 ]; then
        echo "  ✅ UFW is installed"
        ufw status | grep -q "Status: active" && echo "  ⚠️  UFW is ACTIVE (may block connections)" || echo "  ✅ UFW is inactive"
    fi
else
    echo "  ℹ️  UFW not installed (using DigitalOcean cloud firewall)"
fi
echo ""

# 2. Check iptables rules
echo "2. iptables Rules:"
if command -v iptables &> /dev/null; then
    echo "  INPUT chain rules:"
    iptables -L INPUT -n -v --line-numbers | head -20
    echo ""
    echo "  Rules for port 22 (SSH):"
    iptables -L INPUT -n -v | grep -E "(22|ssh|SSH)" || echo "    No specific port 22 rules found"
else
    echo "  ℹ️  iptables not available"
fi
echo ""

# 3. Check what's listening on ports
echo "3. Listening Ports:"
echo "  Port 22 (SSH):"
ss -tlnp | grep :22 || netstat -tlnp 2>/dev/null | grep :22 || echo "    ⚠️  Port 22 not found in listening ports"
echo ""

# 4. Check network interfaces
echo "4. Network Interfaces:"
ip addr show | grep -E "^[0-9]+:|inet " | head -10
echo ""

# 5. Test local port connectivity
echo "5. Local Port Connectivity Test:"
timeout 2 bash -c "</dev/tcp/localhost/22" 2>/dev/null && echo "  ✅ Can connect to port 22 locally" || echo "  ❌ Cannot connect to port 22 locally"
echo ""

# 6. Check firewall service status
echo "6. Firewall Services:"
if systemctl list-units --type=service | grep -q firewalld; then
    systemctl status firewalld --no-pager | head -5
elif systemctl list-units --type=service | grep -q ufw; then
    systemctl status ufw --no-pager | head -5
else
    echo "  ℹ️  No local firewall service running (using cloud firewall)"
fi
echo ""

# 7. Check SSH service status
echo "7. SSH Service Status:"
systemctl status ssh --no-pager | grep -E "(Active|Loaded|Main PID)" || systemctl status sshd --no-pager | grep -E "(Active|Loaded|Main PID)"
echo ""

# 8. Check recent connection attempts
echo "8. Recent Connection Attempts (from logs):"
if [ -f /var/log/auth.log ]; then
    echo "  Last 5 SSH-related log entries:"
    tail -50 /var/log/auth.log | grep -E "(sshd|Connection|refused|timeout)" | tail -5 || echo "    No recent SSH connection attempts in logs"
elif [ -f /var/log/secure ]; then
    echo "  Last 5 SSH-related log entries:"
    tail -50 /var/log/secure | grep -E "(sshd|Connection|refused|timeout)" | tail -5 || echo "    No recent SSH connection attempts in logs"
else
    echo "  ℹ️  Auth logs not found"
fi
echo ""

echo "📋 Summary:"
echo "  - If UFW is active, it may be blocking connections"
echo "  - If iptables has DROP rules, it may be blocking"
echo "  - DigitalOcean cloud firewall is managed in web console"
echo "  - If port 22 is listening, SSH service is working"
echo ""
echo "🔧 To fix SSH access:"
echo "  1. Check DigitalOcean web console → Networking → Firewalls"
echo "  2. Add Inbound Rule: SSH (port 22) from your IP"
echo "  3. If UFW is active, you may need: ufw allow 22/tcp"
echo "  4. If iptables is blocking, check rules with: iptables -L INPUT -n -v"

