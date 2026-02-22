# Testing APNs Push Notifications

## ✅ Local Test Results

The local APNs configuration test passed! Your setup is correct.

## 🧪 Test Server Configuration

### Option 1: Via Browser (Easiest)

1. **Log in** to https://roomlet.com
2. **Open browser console** (F12 or Cmd+Option+I)
3. **Check APNs configuration:**
   ```javascript
   fetch('/api/v1/test/push-notification', {
     method: 'GET',
     credentials: 'include'
   })
   .then(r => r.json())
   .then(console.log)
   ```
   
   This will show:
   - If APNs is configured
   - If key file exists and is readable
   - How many device tokens you have registered
   - Your device token details

4. **Send a test notification:**
   ```javascript
   fetch('/api/v1/test/push-notification', {
     method: 'POST',
     credentials: 'include'
   })
   .then(r => r.json())
   .then(console.log)
   ```
   
   This will send a test push notification to your registered devices.

### Option 2: Via cURL (Command Line)

1. **Get your session cookie** from browser (DevTools → Application → Cookies)
2. **Check configuration:**
   ```bash
   curl -X GET https://roomlet.com/api/v1/test/push-notification \
     -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
     | jq
   ```

3. **Send test notification:**
   ```bash
   curl -X POST https://roomlet.com/api/v1/test/push-notification \
     -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
     | jq
   ```

## 📱 Test from iOS App

1. **Build and run** the iOS app on a **physical device** (not simulator)
2. **Sign in** to your account
3. **The app will automatically:**
   - Request notification permission
   - Register device token with backend
   - Subscribe to push notifications

4. **Check if device token is registered:**
   - Use the browser test above (Option 1)
   - Look for your device token in the response

5. **Send a test notification:**
   - Use the POST endpoint above
   - You should receive a push notification on your device!

## 🔍 Verify Server Setup

**On the server, check:**

1. **APNs key file exists:**
   ```bash
   ssh root@143.198.24.72
   ls -la /var/www/codeforce/apns-key.p8
   ```

2. **Environment variables are set:**
   ```bash
   grep APNS /var/www/codeforce/.env
   ```

3. **Database has device tokens:**
   ```bash
   cd /var/www/codeforce
   npx prisma studio
   # Or check via API
   ```

## 🐛 Troubleshooting

### "No iOS devices found for user"
- Make sure you've signed in on the iOS app
- Check that device token was registered (use GET endpoint)
- Verify the app requested notification permission

### "APNs provider not available"
- Check environment variables on server
- Verify key file exists and is readable
- Check server logs for APNs errors

### "Failed to send notification"
- Check device token is valid (not expired)
- Verify APNs key is correct (production vs sandbox)
- Check server logs for specific error

## ✅ Success Indicators

You'll know it's working when:
- ✅ GET endpoint shows `apnsConfigured: true`
- ✅ GET endpoint shows `keyFileExists: true` and `keyFileReadable: true`
- ✅ GET endpoint shows `deviceTokensCount > 0`
- ✅ POST endpoint returns `success: true`
- ✅ You receive a push notification on your iOS device!


