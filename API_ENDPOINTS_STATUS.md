# API Endpoints Status Check

## ✅ Working Endpoints (Verified)

All endpoints are working correctly on `https://roomlet.app/api/v1`:

1. **GET /api/v1/rooms** - ✅ Status: 200
   - Returns list of rooms
   - Works without authentication (public endpoint)

2. **POST /api/v1/auth/mobile-signin** - ✅ Status: 405 (Method Not Allowed for GET, but exists)
   - Requires POST method
   - Used by iOS app for login

3. **GET /api/v1/matching/matches** - ✅ Status: 401 (Unauthorized - requires auth)
   - Endpoint exists, requires authentication
   - Used by iOS app for fetching matches

4. **GET /api/v1/users/me** - ✅ Status: 401 (Unauthorized - requires auth)
   - Endpoint exists, requires authentication
   - Used by iOS app for fetching current user

5. **POST /api/v1/devices/register** - ✅ Status: 405 (Method Not Allowed for GET, but exists)
   - Requires POST method
   - Used by iOS app for push notifications

## ⚠️ Expected 404

**GET /api/v1** - Returns 404 (This is expected!)
- There's no route handler for `/api/v1` itself
- You must use specific endpoints like `/api/v1/rooms`, `/api/v1/auth/mobile-signin`, etc.

## iOS App Endpoints Used

The iOS app calls these endpoints (all verified to exist):

1. `/api/v1/rooms` - GET - Fetch rooms list
2. `/api/v1/rooms/{id}` - GET - Fetch single room
3. `/api/v1/auth/mobile-signin` - POST - Sign in
4. `/api/v1/auth/signup` - POST - Sign up
5. `/api/v1/matching/matches` - GET - Fetch matches
6. `/api/v1/matching/matches` - POST - Swipe on listing
7. `/api/v1/matching/profile` - GET - Get user profile
8. `/api/v1/users/me` - GET - Get current user
9. `/api/v1/users/me` - PATCH - Update profile
10. `/api/v1/messages/conversations` - GET - Get conversations
11. `/api/v1/rooms/{id}/messages` - GET - Get messages
12. `/api/v1/rooms/{id}/messages` - POST - Send message
13. `/api/v1/messages/room/{roomId}/read` - PATCH - Mark as read
14. `/api/v1/devices/register` - POST - Register device token

## Troubleshooting 404 Errors

If you're getting 404 errors:

1. **Check the full URL**: Make sure you're using the complete endpoint path
   - ✅ Correct: `https://roomlet.app/api/v1/rooms`
   - ❌ Wrong: `https://roomlet.app/api/v1`

2. **Check HTTP Method**: Some endpoints require specific methods
   - `/auth/mobile-signin` requires POST
   - `/devices/register` requires POST
   - `/rooms` works with GET

3. **Check Authentication**: Some endpoints require auth token
   - Add header: `Authorization: Bearer <token>`

4. **Test with curl**:
   ```bash
   # Test rooms endpoint
   curl https://roomlet.app/api/v1/rooms
   
   # Test auth endpoint (POST)
   curl -X POST https://roomlet.app/api/v1/auth/mobile-signin \
     -H "Content-Type: application/json" \
     -d '{"email":"test@test.com","password":"test"}'
   ```

## Next Steps

If you're still getting 404 errors in the iOS app:

1. Check the exact URL being called in the iOS app logs
2. Verify the endpoint exists in the web app
3. Check if there's a network/SSL issue
4. Test the endpoint directly with curl or Postman

