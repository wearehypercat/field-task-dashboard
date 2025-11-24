# HighLevel Auto-Sync Setup

Your app now automatically detects the logged-in user and syncs data from HighLevel **without requiring any manual login or parameters**.

## ✅ What Was Fixed

### Before (Manual):
```javascript
// User had to manually provide credentials
POST /api/crm/sync
{
  "locationId": "...",
  "organizationId": "...",
  "resourceId": "..."
}
```

### After (Automatic):
```javascript
// App automatically detects the user and syncs
POST /api/crm/sync/auto
// No parameters needed!
```

## 🚀 How It Works

### 1. **Automatic Session Detection**

When your app loads, the `HighLevelAuthProvider` automatically:
- ✅ Checks if user is connected to HighLevel (via OAuth)
- ✅ Loads their organization and user info
- ✅ **Automatically triggers initial sync** on first load
- ✅ Makes user info available throughout the app

### 2. **Auto-Sync on Load**

```typescript
// In contexts/highlevel-auth-context.tsx
useEffect(() => {
  if (authenticated && organization && !lastSync) {
    console.log('[HighLevel Auth] Auto-triggering initial sync...')
    triggerSync() // <-- Automatically syncs on app load
  }
}, [authenticated, organization])
```

### 3. **Background Cron Job**

Additionally, a Supabase cron job runs every 5 minutes to keep data fresh:
- Finds all connected organizations
- Syncs data for each automatically
- No user action required

## 📋 Using in Your App

### Get Current User Info

```typescript
'use client'

import { useHighLevelAuth } from '@/contexts/highlevel-auth-context'

export function MyComponent() {
  const { authenticated, organization, user, syncing, lastSync } = useHighLevelAuth()

  if (!authenticated) {
    return <div>Please connect your HighLevel account</div>
  }

  return (
    <div>
      <h1>Welcome, {user?.name || 'User'}!</h1>
      <p>Organization: {organization?.name}</p>
      <p>Location ID: {organization?.locationId}</p>
      {syncing && <p>Syncing data...</p>}
      {lastSync && <p>Last sync: {lastSync.toLocaleString()}</p>}
    </div>
  )
}
```

### Manual Sync Button

```typescript
'use client'

import { useHighLevelAuth } from '@/contexts/highlevel-auth-context'
import { Button } from '@/components/ui/button'

export function SyncButton() {
  const { triggerSync, syncing } = useHighLevelAuth()

  return (
    <Button onClick={triggerSync} disabled={syncing}>
      {syncing ? 'Syncing...' : 'Sync Now'}
    </Button>
  )
}
```

### Pre-Built Sync Status Component

```typescript
import { SyncStatus } from '@/components/highlevel/sync-status'

export function Header() {
  return (
    <header>
      <h1>My App</h1>
      <SyncStatus /> {/* Shows connection status, last sync, and sync button */}
    </header>
  )
}
```

## 🎯 Example: Adding to Dashboard Header

```typescript
// app/dashboard/layout.tsx or components/layout/header.tsx
import { SyncStatus } from '@/components/highlevel/sync-status'

export function DashboardHeader() {
  return (
    <header className="flex justify-between items-center p-4 border-b">
      <h1>Dashboard</h1>
      <SyncStatus />
    </header>
  )
}
```

The `<SyncStatus />` component shows:
- ✅ Organization name
- ✅ Last sync time
- ✅ "Sync Now" button
- ✅ Loading/syncing state

## 📊 API Endpoints

### Auto-Sync (Recommended)
```bash
# Automatically detects user and syncs
POST /api/crm/sync/auto

# No body required!
```

**Response:**
```json
{
  "success": true,
  "message": "All data synced successfully",
  "summary": {
    "contacts": 50,
    "opportunities": 12,
    "appointments": 8,
    "pipelines": 2
  },
  "organization": {
    "id": "org_abc123",
    "locationId": "xyz789"
  }
}
```

### Check Session
```bash
GET /api/auth/session
```

**Response:**
```json
{
  "authenticated": true,
  "session": {
    "locationId": "xyz789",
    "userId": "user123",
    "userType": "location",
    "resourceId": "xyz789"
  },
  "organization": {
    "id": "org_abc123",
    "name": "My Company",
    "locationId": "xyz789",
    "type": "company",
    "status": "Active"
  },
  "user": {
    "id": "user_123",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "owner"
  }
}
```

## 🔄 Sync Flow

```
App Loads
   ↓
HighLevelAuthProvider initializes
   ↓
Checks for OAuth session (/api/auth/session)
   ↓
If authenticated:
   ├─→ Loads organization info
   ├─→ Loads user info
   └─→ Auto-triggers initial sync (/api/crm/sync/auto)
        ├─→ Syncs contacts
        ├─→ Syncs opportunities
        ├─→ Syncs appointments
        └─→ Syncs pipelines
   ↓
Data appears in database
   ↓
Background cron job keeps it updated every 5 minutes
```

## 🛠️ Manual Sync Trigger

If you need to manually trigger a sync from anywhere in your app:

```typescript
import { useHighLevelAuth } from '@/contexts/highlevel-auth-context'

const { triggerSync } = useHighLevelAuth()

// Trigger sync
const result = await triggerSync()

if (result.success) {
  console.log('Synced:', result.summary)
} else {
  console.error('Sync failed:', result.message)
}
```

## ⚙️ Configuration

The auto-sync system is configured in:
- **Context**: `/contexts/highlevel-auth-context.tsx`
- **Auto-Sync API**: `/app/api/crm/sync/auto/route.ts`
- **Session API**: `/app/api/auth/session/route.ts`
- **Layout Provider**: `/app/layout.tsx`

## 🔐 Security Notes

- OAuth tokens are stored securely in Supabase
- Tokens are never exposed to the client
- All sync operations happen server-side
- User can only access their own organization's data

## 📝 Next Steps

1. **Add the SyncStatus component to your header/nav**
2. **Test OAuth flow** - Reconnect your HighLevel account
3. **Verify auto-sync** - Check browser console for sync logs
4. **Monitor syncs** - Use the queries in `/supabase/CRON_MONITORING.md`

No more manual login required! 🎉
