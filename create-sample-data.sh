#!/bin/bash

# Script to create sample accounts and messages for testing
# Usage: ./create-sample-data.sh

BASE_URL="https://roomlet.app/api/v1"

echo "🔵 Creating sample accounts and messages..."

# Create sample user 1 (RENTER)
echo ""
echo "📝 Creating/signing in user 1 (RENTER)..."
TIMESTAMP=$(date +%s)
USER1_EMAIL="alice${TIMESTAMP}@example.com"

USER1_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$USER1_EMAIL\",
    \"password\": \"TestPass123\",
    \"name\": \"Alice Johnson\",
    \"role\": \"RENTER\",
    \"phone\": \"\"
  }")

USER1_TOKEN=$(echo $USER1_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
USER1_ID=$(echo $USER1_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# If signup failed, try signin
if [ -z "$USER1_TOKEN" ]; then
  echo "   User might already exist, trying signin..."
  USER1_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"alice@example.com\",
      \"password\": \"TestPass123\"
    }")
  USER1_TOKEN=$(echo $USER1_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  USER1_ID=$(echo $USER1_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
  USER1_EMAIL="alice@example.com"
fi

if [ -z "$USER1_TOKEN" ]; then
  echo "❌ Failed to create/signin user 1"
  echo "Response: $USER1_RESPONSE"
  exit 1
fi

echo "✅ User 1: Alice Johnson ($USER1_EMAIL) - ID: $USER1_ID"

# Create sample user 2 (OWNER)
echo ""
echo "📝 Creating/signing in user 2 (OWNER)..."
USER2_EMAIL="bob${TIMESTAMP}@example.com"

USER2_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$USER2_EMAIL\",
    \"password\": \"TestPass123\",
    \"name\": \"Bob Smith\",
    \"role\": \"OWNER\",
    \"phone\": \"+1234567890\"
  }")

USER2_TOKEN=$(echo $USER2_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
USER2_ID=$(echo $USER2_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# If signup failed, try signin
if [ -z "$USER2_TOKEN" ]; then
  echo "   User might already exist, trying signin..."
  USER2_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"bob@example.com\",
      \"password\": \"TestPass123\"
    }")
  USER2_TOKEN=$(echo $USER2_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  USER2_ID=$(echo $USER2_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
  USER2_EMAIL="bob@example.com"
fi

if [ -z "$USER2_TOKEN" ]; then
  echo "❌ Failed to create/signin user 2"
  echo "Response: $USER2_RESPONSE"
  exit 1
fi

echo "✅ User 2: Bob Smith ($USER2_EMAIL) - ID: $USER2_ID"

# Create sample user 3 (RENTER)
echo ""
echo "📝 Creating/signing in user 3 (RENTER)..."
USER3_EMAIL="charlie${TIMESTAMP}@example.com"

USER3_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$USER3_EMAIL\",
    \"password\": \"TestPass123\",
    \"name\": \"Charlie Brown\",
    \"role\": \"RENTER\",
    \"phone\": \"\"
  }")

USER3_TOKEN=$(echo $USER3_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
USER3_ID=$(echo $USER3_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)

# If signup failed, try signin
if [ -z "$USER3_TOKEN" ]; then
  echo "   User might already exist, trying signin..."
  USER3_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/mobile-signin" \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"charlie@example.com\",
      \"password\": \"TestPass123\"
    }")
  USER3_TOKEN=$(echo $USER3_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  USER3_ID=$(echo $USER3_RESPONSE | grep -o '"id":"[^"]*' | cut -d'"' -f4)
  USER3_EMAIL="charlie@example.com"
fi

if [ -z "$USER3_TOKEN" ]; then
  echo "❌ Failed to create/signin user 3"
  echo "Response: $USER3_RESPONSE"
  exit 1
fi

echo "✅ User 3: Charlie Brown ($USER3_EMAIL) - ID: $USER3_ID"

# Get a room ID (use first available room)
echo ""
echo "🏠 Getting a room for messages..."
ROOMS_RESPONSE=$(curl -s -X GET "$BASE_URL/rooms?limit=1&status=AVAILABLE")
ROOM_ID=$(echo $ROOMS_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$ROOM_ID" ]; then
  echo "⚠️  No rooms found. Creating sample rooms first..."
  # Try to create sample rooms
  ROOMS_CREATE=$(curl -s -X POST "$BASE_URL/admin/create-sample-rooms" \
    -H "Authorization: Bearer $USER2_TOKEN")
  echo "Sample rooms response: $ROOMS_CREATE"
  
  # Try again to get a room
  ROOMS_RESPONSE=$(curl -s -X GET "$BASE_URL/rooms?limit=1&status=AVAILABLE")
  ROOM_ID=$(echo $ROOMS_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
fi

if [ -z "$ROOM_ID" ]; then
  echo "❌ No rooms available. Cannot create messages without a room."
  exit 1
fi

echo "✅ Using room ID: $ROOM_ID"

# Create messages between user1 and user2
echo ""
echo "💬 Creating messages between Alice and Bob..."

# Message 1: Alice to Bob
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER1_TOKEN" \
  -d '{
    "content": "Hi! I saw your room listing and I am very interested. Is it still available?"
  }' > /dev/null

sleep 1

# Message 2: Bob to Alice
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER2_TOKEN" \
  -d '{
    "content": "Hello! Yes, the room is still available. When would you like to schedule a viewing?"
  }' > /dev/null

sleep 1

# Message 3: Alice to Bob
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER1_TOKEN" \
  -d '{
    "content": "Great! I am available this weekend. What times work for you?"
  }' > /dev/null

sleep 1

# Message 4: Bob to Alice
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER2_TOKEN" \
  -d '{
    "content": "Saturday afternoon works well for me. How about 2 PM? I can send you the exact address."
  }' > /dev/null

sleep 1

# Message 5: Alice to Bob
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER1_TOKEN" \
  -d '{
    "content": "Perfect! 2 PM on Saturday works for me. I will see you then!"
  }' > /dev/null

sleep 1

# Message 6: Bob to Alice
curl -s -X POST "$BASE_URL/rooms/$ROOM_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER2_TOKEN" \
  -d '{
    "content": "Looking forward to meeting you! The room is on the second floor, and I will be there to show you around."
  }' > /dev/null

echo "✅ Created 6 messages between Alice and Bob"

# Create messages between user1 and user3 (different conversation)
echo ""
echo "💬 Creating messages between Alice and Charlie..."

# Get another room or use the same one
ROOM2_ID=$ROOM_ID

# Message 1: Charlie to Alice
curl -s -X POST "$BASE_URL/rooms/$ROOM2_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER3_TOKEN" \
  -d '{
    "content": "Hey Alice! Are you still looking for a roommate? I saw your profile and we seem to have similar interests."
  }' > /dev/null

sleep 1

# Message 2: Alice to Charlie
curl -s -X POST "$BASE_URL/rooms/$ROOM2_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER1_TOKEN" \
  -d '{
    "content": "Hi Charlie! Yes, I am still looking. What area are you interested in?"
  }' > /dev/null

sleep 1

# Message 3: Charlie to Alice
curl -s -X POST "$BASE_URL/rooms/$ROOM2_ID/messages" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER3_TOKEN" \
  -d '{
    "content": "I am looking in Brooklyn, preferably Williamsburg or Bushwick. Do you have any listings there?"
  }' > /dev/null

echo "✅ Created 3 messages between Alice and Charlie"

echo ""
echo "🎉 Sample data creation complete!"
echo ""
echo "📋 Summary:"
echo "   - User 1: Alice Johnson ($USER1_EMAIL) - RENTER"
echo "   - User 2: Bob Smith ($USER2_EMAIL) - OWNER"
echo "   - User 3: Charlie Brown ($USER3_EMAIL) - RENTER"
echo "   - Messages: 9 total messages created"
echo ""
echo "🔑 Login credentials (all use password: TestPass123):"
echo "   - $USER1_EMAIL"
echo "   - $USER2_EMAIL"
echo "   - $USER3_EMAIL"

