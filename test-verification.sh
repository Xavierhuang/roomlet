#!/bin/bash

# Test script to verify the /users/verify endpoint fix

echo "🧪 Testing /users/verify endpoint..."
echo ""

# Test 1: Without auth token (should return 401)
echo "Test 1: Request without auth token"
RESPONSE1=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST https://roomlet.app/api/v1/users/verify \
  -H "Content-Type: application/json" 2>&1)
HTTP_CODE1=$(echo "$RESPONSE1" | grep "HTTP_CODE" | cut -d: -f2)
BODY1=$(echo "$RESPONSE1" | sed '/HTTP_CODE/d')

echo "  Status: $HTTP_CODE1"
echo "  Response: $BODY1"
echo ""

# Test 2: With invalid token (should return 401)
echo "Test 2: Request with invalid token"
RESPONSE2=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST https://roomlet.app/api/v1/users/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid_token_12345" 2>&1)
HTTP_CODE2=$(echo "$RESPONSE2" | grep "HTTP_CODE" | cut -d: -f2)
BODY2=$(echo "$RESPONSE2" | sed '/HTTP_CODE/d')

echo "  Status: $HTTP_CODE2"
echo "  Response: $BODY2"
echo ""

# Test 3: Check if endpoint exists (should not be 404)
echo "Test 3: Check endpoint exists"
RESPONSE3=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST https://roomlet.app/api/v1/users/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer test" 2>&1)
HTTP_CODE3=$(echo "$RESPONSE3" | grep "HTTP_CODE" | cut -d: -f2)
BODY3=$(echo "$RESPONSE3" | sed '/HTTP_CODE/d')

echo "  Status: $HTTP_CODE3"
echo "  Response: $BODY3"
echo ""

# Summary
echo "📊 Summary:"
if [ "$HTTP_CODE3" = "401" ]; then
    echo "  ✅ Endpoint exists (401 = authentication required, not 404)"
    echo "  ✅ Endpoint is checking authentication (this is good!)"
    echo ""
    echo "  ℹ️  To fully test, you need a valid auth token from your iOS app"
    echo "  ℹ️  The fix should allow valid tokens to work now"
elif [ "$HTTP_CODE3" = "404" ]; then
    echo "  ❌ Endpoint not found (404)"
    echo "  ⚠️  The route file might not be deployed correctly"
else
    echo "  Status: $HTTP_CODE3 (unexpected)"
fi

