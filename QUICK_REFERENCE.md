# Quick Reference Guide - SeedShare Features

## Problem & Solutions Overview

### Problem 1: Double Bookings, Late Returns, Location Issues

| Feature | What It Does | Files | Key API |
|---------|-------------|-------|---------|
| **Calendar Booking System** | Date-range picker with conflict prevention | `BookingScreen.js` | `POST /api/bookings` with startDate/endDate |
| **Real-Time Availability** | Checks overlapping bookings | `database.js:getListingAvailability()` | `GET /api/listings/:id/availability?startDate=&endDate=` |
| **Late Return Penalties** | Auto-calculates 50% daily rate penalty | `ReturnScreen.js`, `database.js:processLateReturn()` | `POST /api/bookings/:id/return` |
| **GPS Location Tracking** | Stores pickup location, calculates return distance | `LocationSetupScreen.js` | `POST /api/listings/:id/set-location` |

---

### Problem 2: Limited Internet, Low Digital Literacy

| Feature | What It Does | Files | Usage |
|---------|-------------|-------|--------|
| **Simple UI Icons** | Icon-heavy components | `SimpleComponents.js` | Import and use SimpleBadge, SimpleButton, etc. |
| **Mobile-First Design** | Touch-friendly, large buttons, minimal text | All screens | Built-in with 44px+ tap targets |
| **Offline Sync Queue** | Cache data, queue bookings, sync when online | `OfflineManager.js` | `await OfflineManager.queueBooking(booking)` |
| **SMS Notifications** | Multi-provider SMS (Twilio, Africa's Talking) | `SMSNotificationService.js` | `POST /api/notifications/*` |

---

## Quick Start: Using New Features

### 1. Calendar-Based Booking
```javascript
// BookingScreen now has:
- startDate input (YYYY-MM-DD)
- endDate input (YYYY-MM-DD)
- "Check Availability" button
- Visual feedback (✓ Available / ✗ Not Available)
```

**Endpoint**:
```bash
POST /api/bookings
{
  "listingId": 1,
  "days": 5,
  "startDate": "2026-03-21",
  "endDate": "2026-03-26",
  "agreementAccepted": true
}
```

---

### 2. Check Availability Before Booking
```bash
GET /api/listings/1/availability?startDate=2026-03-21&endDate=2026-03-26

Response:
{
  "data": {
    "available": true,
    "conflicts": []
  }
}
```

---

### 3. Process Return with Penalties
```javascript
// ReturnScreen handles:
- Return date/time input
- GPS coordinates (optional)
- Location name (optional)
- Automatic penalty calculation
```

**Endpoint**:
```bash
POST /api/bookings/:id/return
{
  "returnedAt": "2026-04-05T10:00:00Z",
  "latitude": -1.2921,
  "longitude": 36.8219,
  "location": "Central warehouse"
}

Response:
{
  "penaltyDays": 5,
  "penaltyAmount": 525,
  "returnLocation": "Central warehouse (−1.2921, 36.8219) - 4.1km from pickup"
}
```

---

### 4. Set GPS Location for Listing
```bash
POST /api/listings/:id/set-location
{
  "latitude": -1.2921,
  "longitude": 36.8219
}
```

---

### 5. Use Simple UI Components
```javascript
import { SimpleButton, SimpleBadge, SimpleStatusCard } from '../components/SimpleComponents';

// Simple status badge
<SimpleBadge icon="✓" text="Available" color="#16a34a" />

// Simple button with icon
<SimpleButton icon="📍" label="Set Location" onPress={handleSetLocation} />

// Simple status display
<SimpleStatusCard icon="🟢" status="On Time" color="#16a34a" />

// Simple rating (⭐)
<SimpleRating onRate={(rating) => setRating(rating)} currentRating={3} />

// Simple price display
<SimplePriceDisplay amount={2500} currency="KES" size="large" />
```

---

### 6. Offline Data Caching
```javascript
import OfflineManager from '../utils/OfflineManager';

// Save listing for offline viewing
await OfflineManager.saveListing(listing);

// Get cached listings
const cached = await OfflineManager.getListings();

// Queue booking to sync later
await OfflineManager.queueBooking({
  listingId: 1,
  days: 5,
  totalAmount: 2625
});

// Get all pending actions
const queue = await OfflineManager.getSyncQueue();
// queue = [
//   { type: 'booking', action: 'create', data: {...}, timestamp: '...' },
//   { type: 'message', action: 'create', data: {...}, timestamp: '...' }
// ]

// Clear queue after successful sync
await OfflineManager.clearSyncQueue();
```

---

### 7. Send SMS Notifications
```bash
# Booking confirmation
POST /api/notifications/booking-confirmed
{ "bookingId": 11 }

# Booking approved by owner
POST /api/notifications/booking-approved
{ "bookingId": 11 }

# Return due reminder
POST /api/notifications/return-due
{ "bookingId": 11 }

# Late return warning
POST /api/notifications/late-warning
{ "bookingId": 11 }

# Deposit released
POST /api/notifications/deposit-released
{ "bookingId": 11 }

# Custom SMS (admin only)
POST /api/notifications/sms/send
{
  "phoneNumber": "+254722000000",
  "message": "Your custom message here"
}
```

**Response**:
```json
{
  "message": "Notification sent",
  "data": {
    "success": true,
    "messageId": "demo-sms-1234567890",
    "provider": "demo",
    "timestamp": "2026-03-20T17:29:00.625Z"
  }
}
```

---

## Database Schema Changes

### Bookings Table - New Fields
```sql
startDate TEXT              -- ISO date (YYYY-MM-DD) when rental starts
endDate TEXT                -- ISO date (YYYY-MM-DD) when rental ends
returnDate TEXT             -- Scheduled return date
returnedAt TEXT             -- Actual return timestamp
returnLocation TEXT         -- GPS coords + distance from pickup
penaltyDays INTEGER         -- Number of days late
penaltyAmount REAL          -- Penalty amount in KES
```

### Listings Table - New Fields
```sql
latitude REAL               -- GPS latitude
longitude REAL              -- GPS longitude
```

---

## Testing Commands

```bash
# 1. Create a booking with date range
curl -X POST http://localhost:4000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"listingId":1,"days":5,"startDate":"2026-03-21","endDate":"2026-03-26","agreementAccepted":true}'

# 2. Check availability
curl "http://localhost:4000/api/listings/1/availability?startDate=2026-03-21&endDate=2026-03-26"

# 3. Set location
curl -X POST http://localhost:4000/api/listings/1/set-location \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-token-1" \
  -d '{"latitude":-1.2921,"longitude":36.8219}'

# 4. Process late return
curl -X POST http://localhost:4000/api/bookings/13/return \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-token-2" \
  -d '{"returnedAt":"2026-04-05T10:00:00Z","latitude":-1.2921,"longitude":36.8219,"location":"Warehouse"}'

# 5. Send SMS notification
curl -X POST http://localhost:4000/api/notifications/booking-confirmed \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer demo-token-1" \
  -d '{"bookingId":13}'
```

---

## Configuration

### SMS Provider Setup
```bash
# Environment variables (.env)
SMS_PROVIDER=demo              # demo | twilio | africas-talking | aws-sns
SMS_API_KEY=your_api_key       # Provider-specific API key
SMS_FROM_NUMBER=+254700000000  # Sender phone number
```

### Offline Manager Storage Keys
- `offline_listings` - Cached listings
- `offline_bookings` - Local bookings
- `sync_queue` - Pending actions
- `last_sync` - Last sync timestamp

---

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "This item is not available for the selected dates" | Overlapping bookings | Choose different dates |
| "Forbidden. You can only set location for your own listings" | Not listing owner | Use correct auth token |
| "You must accept the borrowing agreement to continue" | Agreement not checked | Accept agreement checkbox |
| "Forbidden. Only the seeker can return this booking" | Wrong user processing return | Use seeker's auth token |

---

## Performance Tips

1. **Reduce SMS Load**: Group notifications, send batches in off-peak hours
2. **Cache Listings**: Call `OfflineManager.saveListing()` on browse
3. **Sync Smart**: Only sync when WiFi connected, batch multiple items
4. **Minimal Text**: Use icons to reduce data transfer in low-bandwidth areas

---

## Files Reference

| File | Purpose | Size |
|------|---------|------|
| `src/components/SimpleComponents.js` | Icon-heavy UI library | 5.2 KB |
| `src/screens/ReturnScreen.js` | Process returns + penalties | 8.4 KB |
| `src/screens/LocationSetupScreen.js` | Set GPS for listings | 5.6 KB |
| `src/screens/BookingScreen.js` | Updated booking with dates | Modified |
| `src/utils/OfflineManager.js` | Offline cache + sync queue | 4.9 KB |
| `backend/src/services/SMSNotificationService.js` | SMS service | 6.4 KB |
| `backend/src/data/database.js` | Updated with new helpers | Modified |
| `backend/src/server.js` | New API endpoints | Modified |

---

## Support

For issues or questions:
1. Check IMPLEMENTATION_SUMMARY.md for detailed docs
2. Review test commands above
3. Check backend logs: `tail -f /tmp/backend.log`
4. Verify database schema: `PRAGMA table_info(bookings);`

