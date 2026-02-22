# How to Add Sample Rooms

## Quick Method: Using cURL

Since you're already using curl, you can create sample rooms directly:

```bash
curl -X POST https://roomlet.app/api/v1/admin/create-sample-rooms \
  -H "Content-Type: application/json"
```

**Note:** This endpoint will:
- Create 10 sample rooms if you're authenticated as ADMIN or OWNER
- Or create a demo owner and use that if you're not authenticated
- Return an error if sample rooms already exist

## Method 2: Sign In First (Recommended)

1. **Sign up or sign in** at `https://roomlet.app` with an OWNER account
2. **Open browser console** (F12 or Cmd+Option+I)
3. **Run this command:**

```javascript
fetch('/api/v1/admin/create-sample-rooms', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  credentials: 'include',
})
  .then(res => res.json())
  .then(data => console.log('Sample rooms created:', data))
  .catch(err => console.error('Error:', err))
```

## Method 3: Create Rooms via Web App

1. Go to `https://roomlet.app`
2. Sign in as an OWNER
3. Click "List Your Room" or go to `/rooms/new`
4. Fill out the form and create rooms manually

## Verify Rooms Were Created

After creating rooms, test the endpoint:

```bash
curl https://roomlet.app/api/v1/rooms
```

You should see an array of room objects instead of `[]`.

## Sample Rooms That Will Be Created

1. Cozy Studio Apartment in Manhattan - $1,800/month
2. Spacious 2BR in Brooklyn Heights - $2,500/month
3. Modern Room in Shared Apartment - $1,200/month
4. Luxury 1BR with Rooftop Access - $3,200/month
5. Affordable Room Near Columbia University - $850/month
6. Charming 3BR House in Queens - $2,800/month
7. Bright Room in East Village - $1,400/month
8. Spacious 2BR in Williamsburg - $2,200/month (RENTED)
9. Cozy 1BR in Upper West Side - $1,900/month
10. Budget-Friendly Room in Astoria - $950/month

## iOS App Behavior

The iOS app will handle the empty array correctly:
- If `rooms = []`, it will show an empty state
- Once rooms are added, they'll appear automatically
- The app calls `fetchRooms()` which will get the new data

## Next Steps

1. Create sample rooms using one of the methods above
2. Test the endpoint again: `curl https://roomlet.app/api/v1/rooms`
3. Test in your iOS app - rooms should appear

