# Pass 4 TODOs

## Observability [In-flight]

### Analytics (PostHog)

- [x] Install posthog-js
- [x] Add PostHogProvider to app layout
- [ ] Track key events:
  - `signup_started`, `signup_completed`
  - `evidence_submitted`
  - `streak_achieved` (with streak count)
  - `customer_revealed`
  - `lead_added`, `lead_stage_changed`
  - `feature_unlocked` (find_customers, reddit_page)
- [x] Set up user identification (after auth)
- [ ] Consider: feature flags for gradual rollout

## Hermes - Lead Mgmt [FIXED]

- [x] Adding new potential customer: 'Failed to add potential customer: new row violates row-level security policy for table "potential_customers"'
  - **Fix:** Added RLS INSERT/UPDATE/DELETE policies for admins in migration `20251211034731_add_admin_potential_customers_policies.sql`
- "Fill in from template" functionality in Add New Customer form
  - Dropdown with template potential customers
  - Select one to fill in the form
  -

### Admin route protection (`is_hermes` check)

- [ ] Audit current implementation in hermes layout
- [ ] Verify middleware protection (not just client-side)
- [ ] Add RLS policy: `USING (auth.uid() IN (SELECT user_id FROM profiles WHERE is_hermes = true))`
- [ ] Consider: separate admin API routes with server-side checks

### File uploads - server-side validation

- [ ] Current: client-side only (file type, size)
- [ ] Add Supabase Storage policies for file type restrictions
- [ ] Consider: Edge function to validate before storage write
- [ ] Validate: avatars (image/*), evidence images (image/*), max sizes

## Performance & UX

### Optimistic UI updates

- [ ] Evidence submission - show immediately, rollback on error
- [ ] Lead stage changes - update UI before DB confirms
- [ ] Customer reveal - show revealed state immediately
- [ ] Profile updates - reflect changes instantly

### Image optimization (Next.js Image)

- [ ] Audit all `<img>` tags, replace with `<Image>`
- [ ] Files to check:
  - `app/(main)/diary/page.tsx` (line 176 - uses raw img for preview)
  - Any other raw img tags
- [ ] Add blur placeholders for avatar images
- [ ] Configure next.config.js remotePatterns for Supabase storage

### Loading states [LOW PRIORITY]

- [ ] Add skeleton components for:
  - Dashboard stats
  - Lead list
  - Evidence grid
  - Profile page
- [ ] Add Suspense boundaries where appropriate

## Security & Auth

### sessionStorage for auth data

- [ ] Current: name/phone/avatar stored in sessionStorage during signup flow
- [ ] Risk: Data persists if user abandons flow, accessible to XSS
- [ ] Options:
  1. **Encrypted cookies** (httpOnly, secure) - more secure but needs API route
  2. **Server-side session** (via Supabase auth metadata) - cleanest
  3. **Clear on page unload** - quick fix, not bulletproof
- [ ] Recommendation: Store pending profile data in Supabase auth user_metadata during magic link send, retrieve in complete-profile

### Logging (Vercel-compatible, free)

- [ ] Options:
  1. **Axiom** - Vercel integration, generous free tier (1GB/month)
  2. **Logflare** - Built for Vercel, free tier available
  3. **Highlight.io** - Session replay + logs, free tier
  4. **Console + Vercel logs** - Zero config, limited retention
- [ ] Recommendation: Axiom (best Vercel integration)
- [ ] Add structured logging for:
  - Auth events (signup, signin, signout)
  - DB errors
  - File upload failures
  - Admin actions

---

## Email Notifications (via Supabase Edge Functions + Resend/SendGrid)

### Transactional Emails

- [ ] Welcome email on signup
- [ ] "You hit a 10-day streak!" congratulations email
- [ ] "You unlocked Find Customers" notification

### Re-engagement / Outreach Emails

- [ ] "You haven't updated your diary in 3 days" - streak at risk
- [ ] "Your streak expired" - encouragement to restart
- [ ] Weekly progress summary (optional, could be v2)

### Implementation Notes

- Use Supabase Edge Functions (Deno) for email triggers
- Integrate with Resend or SendGrid for delivery
- Need `email_preferences` table for opt-out handling
- Consider a `scheduled_emails` queue table for delayed sends

## In-App Notifications

### Admin Notifications

- [ ] Create `notifications` table
- [ ] Create `admin_notifications` junction table
- [ ] Trigger on: user signup, 10-day streak achieved, first customer reveal
- [ ] Add notification bell/dropdown to hermes header

### User Notifications

- [ ] Create `user_notifications` junction table (or reuse admin pattern)
- [ ] Trigger on: streak milestones, pineapple earnings, feature unlocks
- [ ] Add notification component to (main) sidebar or header

### Schema (from pass-3 notes)

```sql
-- notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message TEXT NOT NULL,
  type TEXT NOT NULL, -- 'admin', 'user', 'both'
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- junction table for recipients
CREATE TABLE notification_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id UUID REFERENCES notifications(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(notification_id, user_id)
);
```

## Bug Check

- [ ] Test full signup flow (name, phone, avatar sync)
- [ ] Test Find Customers unlock at 10-day streak
- [ ] Test customer reveal (pineapple deduction, no double-spend)
- [ ] Test lead management CRUD in hermes
- [ ] Test profile edit in (main)
- [ ] Check for console errors across all pages
- [ ] Verify RLS policies are working correctly

## Pending Migrations

- [ ] Push `20251210181611_add_phone_to_profiles.sql` via `yarn supabase db push`
- [ ] Add notifications tables (once implemented)

---

# Notes

## Email Service Options

1. **Resend** - Modern, developer-friendly, good free tier
2. **SendGrid** - Battle-tested, more features
3. **Postmark** - Great deliverability, transactional focus

## Edge Function Pattern for Emails

```typescript
// supabase/functions/send-email/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

serve(async (req) => {
  const { to, subject, template, data } = await req.json()

  // Call email provider API
  // Log to email_logs table
  // Return success/failure
})
```

## Cron Job for Re-engagement

Supabase supports pg_cron for scheduled tasks:

```sql
-- Check daily for users who haven't committed
SELECT cron.schedule(
  'check-inactive-users',
  '0 9 * * *', -- 9 AM daily
  $$
    SELECT send_reengagement_emails();
  $$
);
```

---

# Completed Fixes (Pass 4)

## Files Created

### `supabase/migrations/20251211034731_add_admin_potential_customers_policies.sql`

- Added RLS policies for `potential_customers` table:
  - `Admins can insert potential customers` - INSERT policy using `is_admin()` function
  - `Admins can update potential customers` - UPDATE policy using `is_admin()` function
  - `Admins can delete potential customers` - DELETE policy using `is_admin()` function
- **Requires `yarn supabase db push` to apply**

### `app/(main)/auth/signout/route.ts`

- Created `/auth/signout` API route for signout functionality
- Supports both GET and POST methods
- Signs out via Supabase and redirects to `/auth`

## Files Modified

### `lib/supabase/db.ts`

- Changed `addReveal()` return type from `Promise<void>` to `Promise<boolean>`
- Now returns `true` if reveal was newly inserted, `false` if already revealed (duplicate)
- Fixes issue where pineapples were deducted even for duplicate reveals

### `lib/store.ts`

- Updated `revealCustomer()` to check if reveal was actually new before deducting pineapples
- Added local state check to avoid unnecessary DB call if already revealed
- Only deducts pineapples (15) for genuinely new reveals

### `components/sidebar-nav.tsx`

- Added `useRouter` import for explicit redirect after signout
- Added `reset` from store to clear local state on signout
- `handleSignOut` now calls `reset()` and `router.push("/auth")` after successful signout

## Pending Migrations

- [x] `20251210181611_add_phone_to_profiles.sql` - Adds phone column to profiles
- [x] `20251211034731_add_admin_potential_customers_policies.sql` - Adds admin RLS policies for potential_customers

