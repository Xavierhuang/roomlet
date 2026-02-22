# Create Sample Rooms

This guide shows you how to create 10 sample rooms for testing.

## Method 1: Using Browser Console (Easiest)

1. **Sign in to your account** (must be ADMIN or OWNER role)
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

## Method 2: Using cURL

```bash
curl -X POST http://localhost:3000/api/v1/admin/create-sample-rooms \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  --cookie-jar cookies.txt
```

## Method 3: Create a Test Page

You can create a simple test page at `/test/create-rooms` that has a button to trigger this.

## Sample Rooms Created

The script will create 10 diverse rooms:

1. **Cozy Studio Apartment in Manhattan** - $1,800/month
2. **Spacious 2BR in Brooklyn Heights** - $2,500/month
3. **Modern Room in Shared Apartment** - $1,200/month
4. **Luxury 1BR with Rooftop Access** - $3,200/month
5. **Affordable Room Near Columbia University** - $850/month
6. **Charming 3BR House in Queens** - $2,800/month
7. **Bright Room in East Village** - $1,400/month
8. **Spacious 2BR in Williamsburg** - $2,200/month (RENTED status)
9. **Cozy 1BR in Upper West Side** - $1,900/month
10. **Budget-Friendly Room in Astoria** - $950/month

## Features

- **Diverse locations**: Manhattan, Brooklyn, Queens
- **Different price ranges**: $850 - $3,200
- **Various property types**: Studio, Apartment, Room, House
- **Different amenities**: WiFi, Parking, Laundry, Gym, etc.
- **Mixed statuses**: Mostly AVAILABLE, one RENTED
- **Realistic descriptions**: Each room has a detailed description

## Notes

- Rooms are created with your current user as the owner
- If sample rooms already exist, the endpoint will return an error
- You can delete existing rooms and run again if needed
- All rooms are set to be available from today

## Troubleshooting

**"Only admins and owners can create sample rooms"**
- Make sure you're signed in as ADMIN or OWNER role
- If you're a RENTER, you'll need to change your role or sign in as an admin

**"Sample rooms already exist"**
- Delete existing rooms first, or use a different account
- Check the rooms page to see existing rooms

