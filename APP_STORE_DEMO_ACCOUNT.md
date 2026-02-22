# App Store Review - Demo Account Setup

## Overview
This document provides instructions for setting up a demo account for App Store review. The demo account will have pre-loaded content including rooms, messages, and user-generated content to help reviewers test all app features.

## Quick Setup

### Option 1: Automated Script (Recommended)
Run the automated script to create the demo account:

```bash
cd /Users/weijiahuang/Desktop/Roomlet
./create-demo-account.sh
```

This script will:
- Create a demo account with pre-loaded content
- Set up sample rooms
- Create sample conversations/messages
- Display the credentials for App Store Connect

### Option 2: Manual Setup
If you prefer to create the account manually:

1. **Create Demo Account:**
   - Email: `demo@roomlet.app`
   - Password: `DemoAccount123!`
   - Role: RENTER

2. **Pre-load Content:**
   - Use the `create-sample-data.sh` script to populate rooms and messages
   - Ensure at least 3-5 rooms are available
   - Create 2-3 active conversations with messages

## Demo Account Credentials

**For App Store Connect:**
- **Email:** `demo@roomlet.app`
- **Password:** `DemoAccount123!`

## Adding Credentials to App Store Connect

1. Log in to [App Store Connect](https://appstoreconnect.apple.com)
2. Navigate to your app
3. Go to **App Information** section
4. Scroll to **App Review Information**
5. Enter the demo account credentials:
   - **Username:** `demo@roomlet.app`
   - **Password:** `DemoAccount123!`
6. Add notes (optional):
   ```
   This is a demo account with pre-loaded content for review. 
   The account includes sample rooms, messages, and user-generated content 
   to demonstrate all app features.
   ```
7. Save and resubmit your app

## What the Demo Account Includes

The demo account will have access to:

✅ **Feed Tab:**
- Multiple room listings with images, descriptions, and details
- Search and filter functionality
- Room detail pages

✅ **Match Tab:**
- Roommate matching interface
- Swipe functionality
- Match profiles

✅ **Chat Tab:**
- Active conversations
- Sample messages
- Real-time messaging features

✅ **Profile Tab:**
- User profile information
- Settings and preferences
- Account management

## iPad Compatibility

The app has been tested on iPad Air (5th generation). Ensure:
- UI scales properly on iPad screens
- Navigation works correctly
- All features are accessible
- No layout issues on larger screens

## Troubleshooting

### If the demo account doesn't work:
1. Verify the account exists: Try signing in manually
2. Check server logs for any errors
3. Re-run the setup script
4. Ensure sample data endpoints are working

### If reviewers can't access features:
1. Verify all API endpoints are accessible
2. Check that rooms and messages are properly created
3. Ensure authentication is working correctly
4. Test the account yourself before submitting

## Security Notes

- The demo account password should be strong but easy to type
- Consider creating a separate demo environment if needed
- The demo account should have access to all features but no admin privileges
- After review, you may want to disable or reset the demo account

## Additional Notes for Reviewers

If you need to provide additional context in App Store Connect notes:

```
Demo Account Information:
- Email: demo@roomlet.app
- Password: DemoAccount123!

This account has been pre-loaded with:
- Sample room listings in various neighborhoods
- Active conversations with messages
- User profile information
- Matching preferences

All features are fully functional. The app supports both iPhone and iPad.
For iPad testing, the UI adapts to the larger screen size.

If you encounter any issues accessing features, please let us know.
```

## Support

If you have questions or need help setting up the demo account, contact the development team.


