# App Store Review Response Guide

## Issue: Guideline 2.1 - Information Needed

**Review Date:** December 17, 2025  
**Review Device:** iPad Air (5th generation)  
**Version:** 1.0

## Problem
Apple reviewers need a demo account with pre-loaded content to test all app features, especially user-generated content precautions.

## Solution

### Step 1: Create Demo Account

Run the setup script to create a demo account with pre-loaded content:

```bash
cd /Users/weijiahuang/Desktop/Roomlet
./create-demo-account.sh
```

This will create:
- Demo account: `demo@roomlet.app` / `DemoAccount123!`
- Sample rooms
- Active conversations with messages
- User profiles

### Step 2: Add Credentials to App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Navigate to: **Your App** → **App Information**
3. Scroll to **App Review Information** section
4. Enter:
   - **Username:** `demo@roomlet.app`
   - **Password:** `DemoAccount123!`
5. Add notes:
   ```
   Demo Account Information:
   
   Email: demo@roomlet.app
   Password: DemoAccount123!
   
   This account has been pre-loaded with:
   - Multiple room listings in various NYC neighborhoods
   - Active conversations with sample messages
   - User profile information
   - Matching preferences
   
   All features are fully functional. The app has been tested on iPad Air (5th generation) and adapts properly to larger screens.
   
   If you encounter any issues accessing features, please let us know.
   ```

### Step 3: Verify Demo Account Works

Before resubmitting, test the demo account yourself:

1. Open the app
2. Sign in with: `demo@roomlet.app` / `DemoAccount123!`
3. Verify you can:
   - ✅ Browse rooms in Feed tab
   - ✅ See conversations in Chat tab
   - ✅ Access Match tab
   - ✅ View Profile tab
   - ✅ Send messages
   - ✅ View room details

### Step 4: iPad Compatibility Notes

The app has been tested on iPad Air (5th generation). SwiftUI automatically adapts layouts for iPad, but ensure:

- All UI elements are properly sized
- Navigation works correctly
- No layout issues on larger screens
- All features are accessible

If you notice any iPad-specific issues, fix them before resubmitting.

## Response Template for App Store Connect

When responding to the review, you can use this template:

```
Thank you for reviewing our app. We have created a demo account with pre-loaded content for your review.

Demo Account Credentials:
- Email: demo@roomlet.app
- Password: DemoAccount123!

This account includes:
- Sample room listings with photos and descriptions
- Active conversations with messages
- User profile information
- Matching preferences

All features are fully functional and accessible. The app has been tested on iPad Air (5th generation) and works correctly on iPad devices.

The demo account credentials have been added to the App Review Information section. Please use these credentials to access all app features.

If you encounter any issues, please let us know and we will address them immediately.
```

## Checklist Before Resubmitting

- [ ] Demo account created and tested
- [ ] Credentials added to App Store Connect
- [ ] Notes added to App Review Information
- [ ] Demo account has pre-loaded content (rooms, messages)
- [ ] App tested on iPad Air (5th generation)
- [ ] All features accessible with demo account
- [ ] No crashes or errors with demo account
- [ ] User-generated content precautions visible (reporting, blocking, etc.)

## Additional Notes

### User-Generated Content Precautions

Make sure reviewers can see:
- ✅ Report user functionality
- ✅ Block user functionality
- ✅ Content moderation features
- ✅ Terms of Service and Privacy Policy links
- ✅ Safety guidelines

These should be accessible in:
- Profile settings
- Chat conversation menus
- Room detail pages

### Testing on iPad

If you need to test on iPad:
1. Use Xcode Simulator with iPad Air (5th generation)
2. Or use a physical iPad device
3. Test all tabs and features
4. Verify layouts look correct
5. Check navigation works properly

## Troubleshooting

### If demo account doesn't work:
1. Check server is running: `https://roomlet.app/api/v1/health`
2. Verify account exists in database
3. Re-run setup script
4. Check API logs for errors

### If reviewers still can't access features:
1. Verify API endpoints are publicly accessible
2. Check authentication is working
3. Ensure CORS is configured correctly
4. Test the demo account yourself first

## Next Steps

1. ✅ Run `./create-demo-account.sh`
2. ✅ Add credentials to App Store Connect
3. ✅ Test demo account yourself
4. ✅ Fix any iPad-specific issues if found
5. ✅ Resubmit app for review

## Support

If you need help:
- Check `APP_STORE_DEMO_ACCOUNT.md` for detailed setup instructions
- Review server logs if demo account doesn't work
- Test all features before resubmitting


