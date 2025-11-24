# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies (using pnpm)
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run linting
pnpm lint
```

## Architecture Overview

This is a Next.js 15 field task management dashboard built with TypeScript and React 19, using the App Router pattern.

### Core Technologies
- **Framework**: Next.js 15.2.4 with App Router
- **UI Library**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS with custom theme extensions
- **Data Visualization**: Recharts
- **Form Management**: react-hook-form with zod validation
- **Data Tables**: @tanstack/react-table

### Key Architectural Patterns

1. **Component Organization**
   - `/components/ui/` - shadcn/ui primitives (Button, Card, Dialog, etc.)
   - `/components/dashboard/` - Dashboard-specific components (stat cards, charts)
   - `/components/jobs/` - Job management components (data tables)
   - `/components/layout/` - Application layout components (header, sidebar)

2. **Data Flow**
   - Currently using mock data from `/data/mock-jobs.ts`
   - Job types defined in `/types/job.ts`
   - Components receive data as props from page components

3. **Routing Structure**
   - `/` - Main dashboard with statistics and charts
   - `/dashboard/jobs` - Jobs listing with data table

4. **Styling Approach**
   - Tailwind CSS with CSS variables for theming
   - Custom color palette defined for sidebar and charts
   - Consistent use of shadcn/ui component variants

5. **Import Aliases**
   - `@/components` - Component imports
   - `@/lib` - Utility functions
   - `@/hooks` - Custom React hooks
   - `@/types` - TypeScript type definitions
   - `@/data` - Data sources

### Development Notes

- The project uses pnpm as the package manager (pnpm-lock.yaml present)
- No testing framework is currently configured
- Build configuration has ESLint and TypeScript errors disabled (see next.config.mjs)
- All UI components follow shadcn/ui patterns with consistent styling
- Charts use a custom color scheme defined in the theme configuration

## Database Setup

### Supabase (PostgreSQL)
- **Project Name**: Service Task Pro
- **Database**: PostgreSQL via Supabase
- **Connection**: Using `@supabase/supabase-js` client
- **Tables Created**:
  - `users` - User accounts (HighLevel auth integration)
  - `organizations` - Companies or personal orgs
  - `service_packages` - Price book / recurring job templates
  - `customers` - Customer records
  - `properties` - Property/location information
  - `jobs` - Individual jobs/work orders
  - `recurring_jobs` - Scheduled recurring services
  - `conversations` - Customer messaging
  - `messages` - Individual messages in conversations
  - `ghl_oauth_sessions` - HighLevel OAuth tokens

### API Routes
All CRUD operations go through Next.js API routes:
- `/api/users` - GET, POST
- `/api/users/[id]` - GET, PATCH, DELETE
- `/api/organizations` - GET, POST
- `/api/organizations/[id]` - GET, PATCH, DELETE
- `/api/service-packages` - GET, POST
- `/api/service-packages/[id]` - GET, PATCH, DELETE
- `/api/jobs` - GET, POST
- `/api/jobs/[id]` - GET, PATCH, DELETE
- `/api/customers` - GET, POST
- `/api/customers/[id]` - GET, PATCH, DELETE
- `/api/properties` - GET, POST
- `/api/properties/[id]` - GET, PATCH, DELETE
- `/api/recurring-jobs` - GET, POST
- `/api/recurring-jobs/[id]` - GET, PATCH, DELETE
- `/api/conversations` - GET, POST
- `/api/conversations/[id]` - GET, PATCH, DELETE
- `/api/conversations/[id]/messages` - GET, POST
- `/api/conversations/[id]/mark-read` - POST

### Case Conversion
- Database uses `snake_case` (PostgreSQL convention)
- TypeScript uses `camelCase`
- Automatic conversion via `/lib/case-converter.ts` in API routes

## Multi-Tenancy Architecture

### Overview
The application supports both **single users** (solo technicians/contractors) and **organizations** (companies with multiple users).

### Key Concepts

1. **Organizations**
   - Every user belongs to exactly ONE organization
   - Solo users automatically get a "Personal" organization (type: 'personal')
   - Companies use type: 'company'
   - All data is scoped to `organization_id`

2. **Users**
   - Authenticated via **HighLevel** (embedded in their app)
   - Linked to HighLevel via `highlevel_user_id` and `highlevel_location_id`
   - Roles: `owner`, `admin`, `dispatcher`, `technician`, `member`
   - Each user belongs to one organization

3. **Data Isolation**
   - ALL tables include `organization_id` field
   - Row Level Security (RLS) policies will enforce access control
   - Users can only see data from their own organization

### Service Packages (Price Book)

**Purpose**: Templates for creating recurring jobs with predefined pricing and settings

**Features**:
- Organization-specific packages
- Linked to recurring jobs via `service_package_id`
- Can be customized per customer or used as-is
- Contains default settings (duration, team, tech, pricing)

**Example Use Case**:
1. Create service package: "Monthly Generator Maintenance - $150"
2. Assign package to customer's property
3. System auto-creates recurring job from package template
4. Customize per customer if needed

### Authentication Flow (HighLevel)

**How it works**:
1. App is embedded in HighLevel
2. HighLevel provides user context (logged in/out, location ID, user ID)
3. App checks if user exists in database via `highlevel_user_id`
4. If new user:
   - Create organization (or use existing from `highlevel_location_id`)
   - Create user record
5. Set `organizationId` in all subsequent requests

### Important Notes

**When creating new records**, ALWAYS include `organizationId`:
```typescript
const newJob = {
  organizationId: currentUser.organizationId, // REQUIRED
  jobType: "Maintenance",
  // ... other fields
}
```

**RLS Policies**: Currently permissive (allow all). Will be tightened when HighLevel auth is integrated to filter by `organization_id`.

## HighLevel Contacts Integration

### How It Works

**Customers = HighLevel Contacts** (HighLevel is the source of truth)

1. **Sync from HighLevel**: Customers are synced from HighLevel contacts API
2. **Cached in Database**: Stored locally for faster reads
3. **Linked via `highlevel_contact_id`**: Each customer has a HighLevel contact ID

### Syncing Customers

**Automatic Sync (Background):**
- Runs on app initialization
- Runs every 5 minutes via background interval (client-side)
- Can also be triggered via scheduled cron (pg_cron) - see deployment guide

**Manual Sync:**
- Click "Sync from HighLevel" button on Customers page
- Fetches all contacts from HighLevel
- Creates/updates customers in local database
- Preserves local data (totalJobs, totalRevenue, etc.)

**Supabase Edge Function:**
```typescript
POST https://your-project.supabase.co/functions/v1/sync-highlevel-contacts
Headers:
  Authorization: Bearer YOUR_SUPABASE_ANON_KEY
  Content-Type: application/json
Body:
{
  "accessToken": "hl_access_token",
  "locationId": "hl_location_id",
  "organizationId": "org_id",
  "query": "optional_search_query"
}
```

**Legacy API Route (Deprecated):**
- `/app/api/customers/sync/route.ts` - still exists but use Edge Function instead

**Field Mapping:**
- HighLevel `firstName + lastName` → Customer `name`
- HighLevel `email` → Customer `email`
- HighLevel `phone` → Customer `phone`
- HighLevel `address1` → Customer `address`
- HighLevel `city` → Customer `city`
- HighLevel `state` → Customer `state`
- HighLevel `postalCode` → Customer `zipCode`
- HighLevel `companyName` present → Customer `type` = "Commercial"
- No company name → Customer `type` = "Residential"

**Files:**
- Edge Function: `/supabase/functions/sync-highlevel-contacts/index.ts`
- Client sync trigger: `/contexts/app-context.tsx` (syncCustomersFromHighLevel function)
- Database: `customers.highlevel_contact_id` field

**Deployment:**
```bash
# Deploy the edge function
supabase functions deploy sync-highlevel-contacts

# Set up scheduled sync (see /supabase/DEPLOYMENT.md for full guide)
# Option 1: pg_cron for automated background sync
# Option 2: HighLevel webhooks for real-time updates
```

### Important Notes

- Edge Function runs independently on Supabase servers (not client-dependent)
- Can be scheduled via pg_cron to run every 5 minutes automatically
- Can be triggered via HighLevel webhooks for real-time sync
- Local customer data (jobs, revenue) is preserved during sync
- New contacts from HighLevel auto-create customers
- Updates to HighLevel contacts will update local customers on next sync
- See `/supabase/DEPLOYMENT.md` for production setup instructions

## HighLevel OAuth Token Auto-Refresh

### How It Works

The app automatically refreshes HighLevel OAuth tokens without user intervention:

**Token Lifecycle** (per HighLevel OAuth 2.0 docs):
- **Access Tokens**: Expire after ~24 hours (86400 seconds)
- **Refresh Tokens**: Valid for 1 year OR until used
- Each refresh returns a NEW access token AND refresh token
- Old refresh token becomes IMMEDIATELY invalid after use

**Auto-Refresh Flow**:
1. Before any HighLevel API call, check if access token is expired or expiring soon (<5 min)
2. If expired: Automatically call HighLevel OAuth `/token` endpoint with refresh token
3. Receive new access_token + new refresh_token
4. Store BOTH new tokens in database (old refresh token is now useless)
5. Use new access token for API request

**Implementation**:
- `/lib/highlevel-token-refresh.ts` - Token refresh logic
- `getValidHighLevelToken()` - Get fresh token (auto-refreshes if needed)
- Used by: Customer creation, Auto-sync, all HighLevel API calls

**When Refresh Token Expires** (after 1 year):
- User must re-authenticate via HighLevel OAuth flow
- App redirects to HighLevel authorization screen
- New tokens issued after approval

**Files**:
- Token refresh: `/lib/highlevel-token-refresh.ts`
- Customer sync: `/app/api/customers/route.ts`
- Auto-sync: `/app/api/crm/sync/auto/route.ts`
- Test endpoint: `/app/api/auth/refresh-token/route.ts`

**Reference**: [HighLevel OAuth 2.0 Documentation - Refresh Token Usage](https://highlevel.stoplight.io/docs/integrations/authorization-oauth-2-0#6-refresh-token-usage)

## TODO: Pending Integrations

### ⚠️ HighLevel OAuth Setup (NOT YET CONFIGURED)

The HighLevel OAuth integration is fully built but **credentials are missing**. To complete:

**Step 1: Get OAuth Credentials from HighLevel**
1. Go to https://marketplace.gohighlevel.com/
2. Click **"My Apps"** → **"Create App"** (or use existing app)
3. Get your **Client ID** and **Client Secret**
4. Add redirect URI: `http://localhost:3000/api/ghl/oauth/callback`
5. Set required scopes: `contacts.readonly contacts.write conversations.readonly conversations/message.write opportunities.readonly opportunities.write calendars.readonly calendars.write`

**Step 2: Update Environment Variables**
Add to `.env.local`:
```env
HIGHLEVEL_CLIENT_ID=your_actual_client_id_here
HIGHLEVEL_CLIENT_SECRET=your_actual_client_secret_here
```

**Step 3: Create OAuth Sessions Table**
Run the SQL in `/supabase/oauth-sessions-table.sql` in your Supabase SQL Editor

**Step 4: Add Connect Button**
Add `<ConnectHighLevelButton />` to your dashboard (component already created at `/components/highlevel/connect-highlevel-button.tsx`)

**Step 5: Test OAuth Flow**
1. Start app: `pnpm dev`
2. Click "Connect HighLevel Account"
3. Authorize the app
4. Token will be stored in Supabase

**What's Already Built:**
- ✅ OAuth routes: `/api/ghl/oauth/start` and `/api/ghl/oauth/callback`
- ✅ Session storage in Supabase (uses `ghl_oauth_sessions` table)
- ✅ HighLevel client library (`@gohighlevel/api-client`)
- ✅ Service functions for contacts, opportunities, calendars, SMS, workflows
- ✅ Sync functions to import HighLevel data
- ✅ React hooks: `useHighLevel`, `useHighLevelContacts`, `useHighLevelOpportunities`
- ✅ Connect button component ready to use

**Files to Reference:**
- OAuth logic: `/lib/ghl-oauth.ts`
- HighLevel client: `/lib/highlevel-client.ts`
- Sync functions: `/lib/highlevel-sync.ts`
- Hooks: `/hooks/use-highlevel.ts`