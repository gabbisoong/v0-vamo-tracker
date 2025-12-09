# Completed

## Fix supabase schema issue - DONE

- Fixed migration to use `gen_random_uuid()` instead of `uuid_generate_v4()` (not in search path)
- Changed `updateUserStats` in `lib/supabase/db.ts` to use upsert (handles pre-migration users)
- Store now creates `user_stats` row on initialize if missing

## Make the countdown timer work - DONE

- `components/countdown-timer.tsx` now waits for store initialization
- Shows loading state (`--d : --h : --m : --s`) until initialized
- Uses `start_date` from `user_stats` table (set on user creation)

## Attachments - DONE

- Created `lib/supabase/storage.ts` - upload/delete/getSignedUrl functions
- Created migration `supabase/migrations/20251209113600_add_storage_policies.sql` - RLS policies for storage
- Updated `app/diary/page.tsx`:
  - Now uploads images/screenshots to Supabase Storage instead of base64
  - Stores signed URL in evidence.content
  - Shows upload progress with spinner
  - Screenshot type now also shows file picker

**Note:** Run `yarn supabase db push` to apply storage policies migration.
**Note:** Bucket "evidence" must exist in Supabase dashboard (already created per notes).

## Fix onboarding modal close button - DONE

- `components/onboarding-modal.tsx` - X button now calls `completeOnboarding()`

## Days Counter - FIXED

**Problem:** Streak was incrementing on every upload, not once per day.

**Root cause:** Date format mismatch. DB stores `last_commit_date` as DATE type ("2024-12-09"), but code was comparing with `toDateString()` which returns "Mon Dec 09 2024".

**Fix:** Changed all date comparisons to use ISO format `new Date().toISOString().split("T")[0]` which gives "YYYY-MM-DD" to match DB.

Files changed: `lib/store.ts` (initialize, addEvidence, checkAndUpdateStreak, checkDailyTask)

## Image uploads - WORKING AS INTENDED

The folder structure `evidence/{userId}/images/...` and `evidence/{userId}/screenshots/...` is correct.
The UUID IS the user ID - this is required for RLS policies to work (user can only access their own folder).

## Screenshots not displayed as images in UI - FIXED

**Problem:** Library page only rendered `<img>` for `type === "image"`, not for screenshots.

**Fix:** Updated `app/library/page.tsx` to render images for both `image` and `screenshot` types.

---

## Help button doesn't work - FIXED

**Problem:** Help button worked on homepage but not on other pages.

**Root cause:** The `OnboardingModal` component was only rendered on the homepage (`app/page.tsx`). When `reopenOnboarding()` set `hasSeenOnboarding: false`, the modal wouldn't appear on other pages because the component wasn't mounted there.

**Fix:** Moved `OnboardingModal` from `app/page.tsx` to `app/layout.tsx` so it's rendered app-wide.

## "Your Progress" section of the homepage doesn't fill in - FIXED

**Problem:** Evidence grid (heatmap) showed empty even when evidence existed.

**Root cause:** Same date format mismatch issue. Evidence dates are ISO strings ("2024-12-09T10:30:00Z") but the grid was comparing with `toDateString()` ("Mon Dec 09 2024").

**Fix:** Updated `components/evidence-grid.tsx` to use ISO format `split("T")[0]` for date comparisons, matching evidence dates.

---

# Remaining TODOs

## Capture user name during signup - DONE

- Added name input field to `app/auth/page.tsx` (optional, appears above email)
- Name is passed to `sendMagicLink()` and stored in Supabase user_metadata as `full_name`
- Updated `components/sidebar-nav.tsx` to display `user_metadata.full_name` with fallback to email prefix

## Fix remaining uses of .toDateString() - DONE

- `app/diary/page.tsx`: Changed `hasCommittedToday` check to use local date format
- `components/evidence-grid.tsx`: Already fixed - uses local date format for date comparisons. The remaining `.toDateString()` is only for tooltip display, not data comparison.

## Fix timezone bug in date handling - DONE

**Problem:** Using `toISOString().split("T")[0]` returns the UTC date, not the local date. For users in negative UTC offset timezones (like US Pacific), late at night the UTC date would be the next day.

Example: At 11pm PST on Dec 9, `toISOString()` returns `"2024-12-10T07:00:00Z"` (Dec 10 UTC), so evidence would be recorded for the wrong day.

**Fix:** Created `getLocalDateString()` helper that uses local date components (`getFullYear()`, `getMonth()`, `getDate()`) to generate `"YYYY-MM-DD"` format.

Files changed:
- `lib/store.ts`: Added `getLocalDateString()` helper, updated all date comparisons
- `app/diary/page.tsx`: Use local date for evidence date and hasCommittedToday check
- `components/evidence-grid.tsx`: Added local `getLocalDateString()` function for grid date generation

# Low Prio

## Daily Diary page - submit button

Shouldn't have the up arrow icon except for all evidence types. Should match the evidence type. Not a big deal.

## Dialog Aria

Warning: Missing `Description` or `aria-describedby={undefined}` for {DialogContent}.

## Add hidden DialogTitle

```
`DialogContent` requires a `DialogTitle` for the component to be accessible for screen reader users.

If you want to hide the `DialogTitle`, you can wrap it with our VisuallyHidden component.
```

## SEO

- Can worry about this later

##
