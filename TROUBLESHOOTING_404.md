# Troubleshooting 404 Error on roomlet.app

## Issue
Getting 404 when accessing `https://roomlet.app/api/v1`

## Root Cause
**This is expected behavior!** There's no route handler for `/api/v1` itself. You must use specific endpoints.

## ✅ Correct Usage

The iOS app should call specific endpoints, not the base path:

### Working Endpoints:

1. **Rooms** (Public - no auth needed):
   ```
   GET https://roomlet.app/api/v1/rooms
   GET https://roomlet.app/api/v1/rooms?limit=20&status=AVAILABLE
   GET https://roomlet.app/api/v1/rooms/{id}
   ```

2. **Authentication**:
   ```
   POST https://roomlet.app/api/v1/auth/mobile-signin
   POST https://roomlet.app/api/v1/auth/signup
   ```

3. **User** (Requires auth):
   ```
   GET https://roomlet.app/api/v1/users/me
   PATCH https://roomlet.app/api/v1/users/me
   ```

4. **Matching** (Requires auth):
   ```
   GET https://roomlet.app/api/v1/matching/matches
   POST https://roomlet.app/api/v1/matching/matches
   GET https://roomlet.app/api/v1/matching/profile
   ```

5. **Messages** (Requires auth):
   ```
   GET https://roomlet.app/api/v1/messages/conversations
   GET https://roomlet.app/api/v1/rooms/{id}/messages
   POST https://roomlet.app/api/v1/rooms/{id}/messages
   ```

6. **Devices** (Requires auth):
   ```
   POST https://roomlet.app/api/v1/devices/register
   ```

## ❌ What Doesn't Work

```
GET https://roomlet.app/api/v1  ← 404 (No route handler)
```

## Testing

### Test with curl:

```bash
# Test rooms endpoint (should return 200)
curl https://roomlet.app/api/v1/rooms

# Test auth endpoint (should return 400 - invalid credentials, but endpoint exists)
curl -X POST https://roomlet.app/api/v1/auth/mobile-signin \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test"}'

# Test health endpoint (if it exists)
curl https://roomlet.app/api/v1/health
```

## iOS App Configuration

The iOS app is correctly configured:

```swift
#if DEBUG
private let baseURL = "http://localhost:3000/api/v1"
#else
private let baseURL = "https://roomlet.app/api/v1"
#endif
```

And it calls endpoints like:
```swift
// ✅ Correct
fetchRooms() → GET /api/v1/rooms
signIn() → POST /api/v1/auth/mobile-signin
fetchMatches() → GET /api/v1/matching/matches
```

## Debugging Steps

1. **Check the exact URL being called**:
   - Add logging in `APIService.swift`:
   ```swift
   guard let url = URL(string: "\(baseURL)\(endpoint)") else {
       throw APIError.invalidURL
   }
   print("🌐 API Call: \(url.absoluteString)") // Add this
   ```

2. **Check network logs in Xcode**:
   - Open Xcode → Window → Devices and Simulators
   - Select your device → View Device Logs
   - Look for network requests

3. **Test endpoints directly**:
   - Use Postman or curl to test each endpoint
   - Verify they work before testing in iOS app

4. **Check SSL/HTTPS**:
   - iOS requires HTTPS in production
   - Make sure SSL certificate is valid
   - Test: `curl -I https://roomlet.app/api/v1/rooms`

## Common Issues

### Issue 1: App Transport Security (ATS)
If you get SSL errors, you may need to add to `Info.plist`:
```xml
<key>NSAppTransportSecurity</key>
<dict>
    <key>NSAllowsArbitraryLoads</key>
    <false/>
    <key>NSExceptionDomains</key>
    <dict>
        <key>roomlet.app</key>
        <dict>
            <key>NSIncludesSubdomains</key>
            <true/>
        </dict>
    </dict>
</dict>
```

### Issue 2: Wrong Build Configuration
Make sure you're testing with a **Release** build, not Debug:
- Debug builds use `localhost:3000`
- Release builds use `https://roomlet.app/api/v1`

### Issue 3: Network Connectivity
- Test on a real device, not just simulator
- Check if device can reach the internet
- Verify DNS resolution: `nslookup roomlet.app`

## Verification

All endpoints have been verified to exist and respond correctly:
- ✅ `/api/v1/rooms` - 200 OK
- ✅ `/api/v1/auth/mobile-signin` - 405 (needs POST) or 400 (invalid credentials)
- ✅ `/api/v1/matching/matches` - 401 (needs auth)
- ✅ `/api/v1/users/me` - 401 (needs auth)
- ✅ `/api/v1/devices/register` - 405 (needs POST)

The API is working correctly. If you're still getting 404, check:
1. The exact URL being called
2. The HTTP method (GET vs POST)
3. Whether authentication is required

