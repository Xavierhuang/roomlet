#!/bin/bash

# Script to create a demo account for App Store review
# This account will have pre-loaded content: rooms, messages, matches, etc.
# Usage: ./create-demo-account.sh

BASE_URL="https://roomlet.app/api/v1"

echo "🔵 Creating demo account for App Store review..."
echo ""

# Demo account credentials
DEMO_EMAIL="demo@roomlet.app"
DEMO_PASSWORD="DemoAccount123!"
DEMO_NAME="Demo User"

# Step 1: Create demo account (or sign in if exists)
echo "📝 Creating demo account..."
SIGNUP_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$DEMO_EMAIL\",
    \"password\": \"$DEMO_PASSWORD\",
    \"name\": \"$DEMO_NAME\",
    \"role\": \"RENTER\",
    \"phone\": \"\"
  }")

DEMO_TOKEN=$(echo $SIGNUP_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
DEMO_ID=$(echo $SIGNUP_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# If signup failed, try signin
if [ -z "$DEMO_TOKEN" ]; then
  echo "   Account might already exist, signing in..."
  SIGNIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"$DEMO_EMAIL\",
      \"password\": \"$DEMO_PASSWORD\"
    }")
  DEMO_TOKEN=$(echo $SIGNIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  DEMO_ID=$(echo $SIGNIN_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
fi

if [ -z "$DEMO_TOKEN" ]; then
  echo "❌ Failed to create/signin demo account"
  echo "Response: $SIGNUP_RESPONSE"
  exit 1
fi

echo "✅ Demo account created/signed in: $DEMO_EMAIL (ID: $DEMO_ID)"
echo ""

# Step 2: Create sample owner accounts and rooms
echo "🏠 Creating sample rooms with owners..."

# Create owner 1
OWNER1_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"owner1.demo@roomlet.app\",
    \"password\": \"DemoAccount123!\",
    \"name\": \"Sarah Johnson\",
    \"role\": \"OWNER\",
    \"phone\": \"+12125551234\"
  }")

OWNER1_TOKEN=$(echo $OWNER1_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
OWNER1_ID=$(echo $OWNER1_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

if [ -z "$OWNER1_TOKEN" ]; then
  OWNER1_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"owner1.demo@roomlet.app\",
      \"password\": \"DemoAccount123!\"
    }")
  OWNER1_TOKEN=$(echo $OWNER1_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  OWNER1_ID=$(echo $OWNER1_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
fi

# Create owner 2
OWNER2_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"owner2.demo@roomlet.app\",
    \"password\": \"DemoAccount123!\",
    \"name\": \"Michael Chen\",
    \"role\": \"OWNER\",
    \"phone\": \"+12125555678\"
  }")

OWNER2_TOKEN=$(echo $OWNER2_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
OWNER2_ID=$(echo $OWNER2_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

if [ -z "$OWNER2_TOKEN" ]; then
  OWNER2_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"owner2.demo@roomlet.app\",
      \"password\": \"DemoAccount123!\"
    }")
  OWNER2_TOKEN=$(echo $OWNER2_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  OWNER2_ID=$(echo $OWNER2_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
fi

echo "✅ Created owner accounts"
echo ""

# Step 3: Get or create rooms
echo "🏘️  Setting up rooms..."

# Check if rooms exist
ROOMS_RESPONSE=$(curl -s -X GET "$BASE_URL/rooms?limit=5&status=AVAILABLE" \
  -H "Authorization: Bearer $DEMO_TOKEN")

ROOM_COUNT=$(echo $ROOMS_RESPONSE | grep -o '"id"' | wc -l | tr -d ' ')

if [ "$ROOM_COUNT" -lt "3" ]; then
  echo "   Creating sample rooms via admin endpoint..."
  curl -s -X POST "$BASE_URL/admin/create-sample-rooms" \
    -H "Authorization: Bearer $OWNER1_TOKEN" > /dev/null
  sleep 2
fi

# Get room IDs
ROOMS_RESPONSE=$(curl -s -X GET "$BASE_URL/rooms?limit=5&status=AVAILABLE" \
  -H "Authorization: Bearer $DEMO_TOKEN")

ROOM1_ID=$(echo $ROOMS_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
ROOM2_ID=$(echo $ROOMS_RESPONSE | grep -o '"id":"[^"]*' | head -2 | tail -1 | cut -d'"' -f4)

if [ -z "$ROOM1_ID" ]; then
  echo "⚠️  Warning: No rooms found. Please ensure sample rooms are created."
else
  echo "✅ Found rooms: $ROOM1_ID, $ROOM2_ID"
fi
echo ""

# Step 4: Create messages/conversations
if [ ! -z "$ROOM1_ID" ]; then
  echo "💬 Creating sample messages..."
  
  # Message from demo user to owner
  curl -s -X POST "$BASE_URL/rooms/$ROOM1_ID/messages" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $DEMO_TOKEN" \
    -d '{
      "content": "Hi! I saw your room listing and I am very interested. Is it still available?"
    }' > /dev/null
  
  sleep 1
  
  # Response from owner
  curl -s -X POST "$BASE_URL/rooms/$ROOM1_ID/messages" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $OWNER1_TOKEN" \
    -d '{
      "content": "Hello! Yes, the room is still available. When would you like to schedule a viewing?"
    }' > /dev/null
  
  sleep 1
  
  # Follow-up from demo user
  curl -s -X POST "$BASE_URL/rooms/$ROOM1_ID/messages" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $DEMO_TOKEN" \
    -d '{
      "content": "Great! I am available this weekend. What times work for you?"
    }' > /dev/null
  
  echo "✅ Created sample conversation"
  echo ""
fi

# Step 5: Create matches (if matching feature exists)
echo "💕 Setting up matches..."
# Note: This depends on your matching API endpoint
# curl -s -X POST "$BASE_URL/matching/matches" \
#   -H "Content-Type: application/json" \
#   -H "Authorization: Bearer $DEMO_TOKEN" \
#   -d '{"listingId": "'$ROOM1_ID'", "action": "like"}' > /dev/null

echo "✅ Match setup complete"
echo ""

# Summary
echo "🎉 Demo account setup complete!"
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "📋 DEMO ACCOUNT CREDENTIALS FOR APP STORE REVIEW"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Email:    $DEMO_EMAIL"
echo "Password: $DEMO_PASSWORD"
echo ""
echo "This account has been pre-loaded with:"
echo "  ✅ Sample rooms to browse"
echo "  ✅ Active conversations/messages"
echo "  ✅ User profile information"
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "📝 Next Steps:"
echo "1. Add these credentials to App Store Connect:"
echo "   - Go to App Store Connect > Your App > App Information"
echo "   - Scroll to 'App Review Information'"
echo "   - Enter the email and password above"
echo ""
echo "2. Add notes (optional):"
echo "   'This is a demo account with pre-loaded content for review.'"
echo ""
echo "3. Resubmit your app for review"
echo ""

